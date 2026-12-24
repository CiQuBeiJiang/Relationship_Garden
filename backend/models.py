"""Database models for 关系园丁 (Relationship Garden).

A person is a plant. Every exchange with them (a letter or message they sent,
one you sent, or a quick note you jotted down) is an Entry. The AI pulls
follow-ups out of each entry: questions they asked you, things you promised,
topics worth bringing up, and facts about them.
"""
import os
from datetime import date, datetime, timezone

from sqlalchemy import (inspect, text, Boolean, Column, Date, DateTime, ForeignKey, Integer,
                        String, Text, create_engine)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

Base = declarative_base()


def _now():
    return datetime.now(timezone.utc)

# Plant rules, in days.
THIRSTY_AFTER = 7    # they wrote last and you have not replied for a week
DORMANT_AFTER = 30   # nothing in either direction for a month
SPROUT_UNTIL = 3     # fewer entries than this and it's still a new friendship


class Person(Base):
    __tablename__ = "people"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    circle = Column(String, nullable=True)      # e.g. 笔友, 同学, 家人, 同事
    location = Column(String, nullable=True)
    birthday = Column(Date, nullable=True)
    likes = Column(Text, nullable=True)         # comma separated
    note = Column(Text, nullable=True)
    archived = Column(Boolean, default=False)
    created_at = Column(DateTime, default=_now)

    entries = relationship("Entry", back_populates="person", cascade="all, delete-orphan",
                           order_by="Entry.date.desc()")
    items = relationship("FollowUp", back_populates="person", cascade="all, delete-orphan")

    @property
    def last_entry(self):
        return self.entries[0] if self.entries else None

    @property
    def last_exchange(self):
        """Latest letter or message in either direction; quick notes don't count."""
        return next((e for e in self.entries if e.direction in ("in", "out")), None)

    @property
    def days_since_last(self) -> int | None:
        """Days since any contact, notes included (a note usually means you met or called)."""
        last = self.last_entry
        return (date.today() - last.date).days if last else None

    @property
    def days_since_last_exchange(self) -> int | None:
        last = self.last_exchange
        return (date.today() - last.date).days if last else None

    @property
    def first_open_question(self) -> str | None:
        return next((i.text for i in self.items if i.kind == "question" and not i.done), None)

    @property
    def plant_state(self) -> str:
        """sprout | bud | bloom | thirsty | dormant, from the rhythm of exchanges only."""
        if self.last_entry is None:
            return "sprout"
        if self.days_since_last >= DORMANT_AFTER:
            return "dormant"
        last = self.last_exchange
        if last is None:
            return "sprout"
        if last.direction == "in" and self.days_since_last_exchange >= THIRSTY_AFTER:
            return "thirsty"
        exchanges = [e for e in self.entries if e.direction in ("in", "out")]
        if len(exchanges) < SPROUT_UNTIL:
            return "sprout"
        if last.direction == "out":
            return "bud"
        return "bloom"

    @property
    def days_to_birthday(self) -> int | None:
        if not self.birthday:
            return None
        today = date.today()
        for year in (today.year, today.year + 1):
            try:
                nxt = self.birthday.replace(year=year)
            except ValueError:  # 29 Feb
                nxt = date(year, 3, 1)
            if nxt >= today:
                return (nxt - today).days
        return None


class Entry(Base):
    __tablename__ = "entries"

    id = Column(Integer, primary_key=True, index=True)
    person_id = Column(Integer, ForeignKey("people.id"), nullable=False)
    direction = Column(String, nullable=False)   # in (they wrote) | out (you wrote) | note
    date = Column(Date, nullable=False, default=date.today)
    summary = Column(Text, nullable=True)
    raw_text = Column(Text, nullable=True)       # only kept when the user opts in
    created_at = Column(DateTime, default=_now)

    person = relationship("Person", back_populates="entries")


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    person_id = Column(Integer, ForeignKey("people.id"), nullable=False)
    entry_id = Column(Integer, ForeignKey("entries.id"), nullable=True)
    kind = Column(String, nullable=False)        # question | promise | topic
    text = Column(Text, nullable=False)
    done = Column(Boolean, default=False)
    # The outgoing letter that answered this question or kept this promise, if any.
    resolved_by_entry_id = Column(Integer, ForeignKey("entries.id"), nullable=True)
    created_at = Column(DateTime, default=_now)

    person = relationship("Person", back_populates="items")


DATABASE_URL = os.environ.get("RG_DATABASE_URL", "sqlite:///./garden.db")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False}
                       if DATABASE_URL.startswith("sqlite") else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db():
    """Create missing tables and columns. Never drops existing data."""
    Base.metadata.create_all(bind=engine)
    # create_all doesn't add columns to tables that already exist, so add new ones by hand.
    cols = {c["name"] for c in inspect(engine).get_columns("follow_ups")}
    if "resolved_by_entry_id" not in cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE follow_ups ADD COLUMN resolved_by_entry_id INTEGER REFERENCES entries(id)"))
