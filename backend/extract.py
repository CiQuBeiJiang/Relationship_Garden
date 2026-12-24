"""Pull follow-ups out of a pasted letter, message or note with Claude.

Works without an API key too: the entry is saved, just without the AI summary.
"""
import os
from typing import List, Optional

from pydantic import BaseModel, Field

MODEL = os.environ.get("RG_MODEL", "claude-opus-5-6")


class Extraction(BaseModel):
    summary: str = Field(description="两三句话概括这次往来里对方/你的近况，用简体中文")
    questions: List[str] = Field(description="对方在信里问你、等你回答的问题；direction 为 out 或 note 时通常为空")
    promises: List[str] = Field(description="你答应过对方要做或要讲的事")
    topics: List[str] = Field(description="下次回信可以聊的话题，最多 3 个，具体一点")
    likes: List[str] = Field(description="新发现的对方的喜好或兴趣，短词")
    birthday: Optional[str] = Field(description="信中明确提到的对方生日，格式 MM-DD，没有就为 null")


SYSTEM = (
    "你是一个帮人维护人际关系的助手。用户会粘贴一段往来文字：对方写来的信或消息（in）、"
    "用户自己写出的信（out），或者用户随手记的一句话（note）。只提取文字里真实出现的信息，"
    "不要编造。所有输出用简体中文，每条尽量短。"
)


def available() -> bool:
    return bool(os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN")
                or os.environ.get("ANTHROPIC_PROFILE")
                or os.path.isdir(os.path.expanduser("~/.config/anthropic")))


def extract(text: str, direction: str, person_name: str) -> Optional[Extraction]:
    """Return an Extraction, or None when Claude is not configured or gives no usable output."""
    if not available():
        return None
    import anthropic

    who = {"in": f"{person_name} 写给用户的", "out": f"用户写给 {person_name} 的",
           "note": f"用户关于 {person_name} 的随手记录"}[direction]
    try:
        client = anthropic.Anthropic()
        response = client.messages.parse(
            model=MODEL,
            max_tokens=16000,
            system=SYSTEM,
            output_config={"effort": "low"},
            messages=[{"role": "user", "content": f"这是{who}（direction={direction}）：\n\n{text}"}],
            output_format=Extraction,
        )
    except anthropic.APIError as err:
        print(f"[extract] Claude request failed: {err}")
        return None
    except ValueError as err:  # pydantic validation of a cut-off reply
        print(f"[extract] could not parse reply: {err}")
        return None
    if response.stop_reason != "end_turn":
        print(f"[extract] no usable output: {response.stop_reason}")
        return None
    return response.parsed_output
