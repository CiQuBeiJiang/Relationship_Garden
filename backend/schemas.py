import datetime as dt
from datetime import date
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict


class FollowUpOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    kind: str
    text: str
    done: bool
    entry_id: Optional[int] = None
    resolved_by_entry_id: Optional[int] = None


class FollowUpUpdate(BaseModel):
    done: Optional[bool] = None
    text: Optional[str] = None


class FollowUpCreate(BaseModel):
    kind: Literal["question", "promise", "topic"]
    text: str


class EntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    direction: str
    date: dt.date
    summary: Optional[str] = None
    raw_text: Optional[str] = None


class EntryCreate(BaseModel):
    direction: Literal["in", "out", "note"]
    text: str = ""
    date: Optional[dt.date] = None
    keep_original: bool = False
    # For an outgoing letter: the open questions/promises it answered or kept.
    resolves: List[int] = []


class PersonBase(BaseModel):
    name: str
    circle: Optional[str] = None
    location: Optional[str] = None
    birthday: Optional[date] = None
    likes: Optional[str] = None
    note: Optional[str] = None


class PersonCreate(PersonBase):
    pass


class PersonUpdate(BaseModel):
    name: Optional[str] = None
    circle: Optional[str] = None
    location: Optional[str] = None
    birthday: Optional[date] = None
    likes: Optional[str] = None
    note: Optional[str] = None
    archived: Optional[bool] = None


class PersonSummary(PersonBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    archived: bool
    plant_state: str
    days_since_last: Optional[int] = None
    days_to_birthday: Optional[int] = None
    last_direction: Optional[str] = None
    last_exchange_direction: Optional[str] = None
    days_since_last_exchange: Optional[int] = None
    first_open_question: Optional[str] = None
    entry_count: int = 0
    open_questions: int = 0


class PersonDetail(PersonSummary):
    entries: List[EntryOut] = []
    items: List[FollowUpOut] = []


class EntryResult(BaseModel):
    entry: EntryOut
    person: PersonDetail
    ai_used: bool


class TodayItem(BaseModel):
    kind: Literal["water", "sprout", "birthday", "waiting", "dormant"]
    person_id: int
    person_name: str
    title: str
    detail: Optional[str] = None
    tag: Optional[str] = None


class GardenOut(BaseModel):
    people: List[PersonSummary]
    today: List[TodayItem]
    ai_available: bool
