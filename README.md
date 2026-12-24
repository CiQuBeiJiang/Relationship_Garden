# 关系园丁 Relationship Garden

把你在意的人种成一座小花园。每个人是一株植物，它长成什么样只看你们往来的节奏：

| 植物 | 什么时候 |
|---|---|
| 新芽 | 刚认识，往来少于 3 次 |
| 含苞 | 你回了，正在等 TA |
| 盛放 | 往来很稳 |
| 缺水 | TA 来信后你超过 7 天没回 |
| 休眠 | 30 天以上没有往来 |

不用填表。收到信或消息时粘贴进来，AI 会记下 TA 的近况、TA 问你的问题、你答应过的事和下次可以聊的话题；见面或打电话之后随手记一句也行。原文默认不保存，只留摘要。

## 运行

后端（Python 3.10+）：

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python seed.py        # 可选：放几个虚构的人进去看看效果
uvicorn main:app --reload
```

AI 整理用的是 Claude（默认 `claude-opus-5-6`，可以用环境变量 `RG_MODEL` 换）。登录方式：

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

没配置也能用，只是粘贴的内容不会自动整理。

前端：

```bash
cd frontend
npm install
npm run dev           # http://localhost:5173
```

后端地址可以用 `VITE_API_URL` 改，数据库位置可以用 `RG_DATABASE_URL` 改（默认 `backend/garden.db`）。

## 测试

```bash
cd backend && pytest
```
