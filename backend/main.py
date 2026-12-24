from datetime import date

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import extract
import models
import schemas

models.init_db()

app = FastAPI(title="Relationship Garden API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = models.SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_person(db: Session, person_id: int) -> models.Person:
    person = db.get(models.Person, person_id)
    if not person:
        raise HTTPException(status_code=404, detail="Person not found")
    return person


def summarize(p: models.Person) -> dict:
    last = p.last_entry
    return dict(
        id=p.id, name=p.name, circle=p.circle, location=p.location, birthday=p.birthday,
        likes=p.likes, note=p.note, archived=p.archived, plant_state=p.plant_state,
        days_since_last=p.days_since_last, days_to_birthday=p.days_to_birthday,
        last_direction=last.direction if last else None,
        last_exchange_direction=p.last_exchange.direction if p.last_exchange else None,
        days_since_last_exchange=p.days_since_last_exchange,
        first_open_question=p.first_open_question,
        entry_count=len([e for e in p.entries if e.direction in ("in", "out")]),
        open_questions=len([i for i in p.items if i.kind == "question" and not i.done]),
    )


def detail(p: models.Person) -> schemas.PersonDetail:
    return schemas.PersonDetail(
        **summarize(p),
        entries=[schemas.EntryOut.model_validate(e) for e in p.entries],
        items=[schemas.FollowUpOut.model_validate(i) for i in p.items],
    )


def today_items(people: list[models.Person]) -> list[schemas.TodayItem]:
    """One card per person, in the group that matters most for them right now.

    Priority: birthday within 7 days, then a reply you owe, then birthday within
    30 days, then gone quiet, then waiting on them. A nearby birthday rides
    along as a tag on whatever card the person ends up in.
    """
    out = []
    for p in people:
        s, bday = p.plant_state, p.days_to_birthday
        bday_text = None if bday is None else ("今天生日" if bday == 0 else f"{bday} 天后生日")
        owes = p.last_exchange is not None and p.last_exchange.direction == "in" and s in ("thirsty", "sprout")
        d = p.days_since_last_exchange
        q = p.first_open_question

        def card(kind, title, detail, rank, tag=None):
            return (rank, schemas.TodayItem(kind=kind, person_id=p.id, person_name=p.name,
                                            title=title, detail=detail, tag=tag))

        if bday is not None and bday <= 7:
            out.append(card("birthday", f"{p.name} {bday_text}", "可以写几句祝福", 0))
        elif owes:
            title = f"和 {p.name} 已 {d} 天没有继续聊" if s == "thirsty" else f"{p.name} 发来了消息"
            detail = f"TA 问：{q}" if q else ("今天收到" if not d else f"{d} 天前收到")
            out.append(card("water" if s == "thirsty" else "sprout", title, detail, 1,
                            bday_text if bday is not None and bday <= 30 else None))
        elif bday is not None and bday <= 30:
            out.append(card("birthday", f"{p.name} {bday_text}", "提前准备一下", 2))
        elif s == "dormant":
            out.append(card("dormant", f"想起 {p.name} 了吗", f"{p.days_since_last} 天没有往来", 3))
        elif s == "bud":
            out.append(card("waiting", f"等 {p.name} 回复", "今天回的" if not d else f"{d} 天前回的", 4))
    out.sort(key=lambda r: (r[0], r[1].person_name))
    return [item for _, item in out]


# --- Garden ---

@app.get("/api/garden", response_model=schemas.GardenOut)
def garden(db: Session = Depends(get_db)):
    people = db.query(models.Person).filter(models.Person.archived.is_(False)).all()
    return schemas.GardenOut(
        people=[schemas.PersonSummary(**summarize(p)) for p in people],
        today=today_items(people),
        ai_available=extract.available(),
    )


# --- People ---

@app.get("/api/people", response_model=list[schemas.PersonSummary])
def list_people(db: Session = Depends(get_db)):
    return [schemas.PersonSummary(**summarize(p)) for p in db.query(models.Person).all()]


@app.post("/api/people", response_model=schemas.PersonDetail)
def create_person(body: schemas.PersonCreate, db: Session = Depends(get_db)):
    person = models.Person(**body.model_dump())
    db.add(person)
    db.commit()
    db.refresh(person)
    return detail(person)


@app.get("/api/people/{person_id}", response_model=schemas.PersonDetail)
def read_person(person_id: int, db: Session = Depends(get_db)):
    return detail(get_person(db, person_id))


@app.patch("/api/people/{person_id}", response_model=schemas.PersonDetail)
def update_person(person_id: int, body: schemas.PersonUpdate, db: Session = Depends(get_db)):
    person = get_person(db, person_id)
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(person, key, value)
    db.commit()
    db.refresh(person)
    return detail(person)


@app.delete("/api/people/{person_id}")
def delete_person(person_id: int, db: Session = Depends(get_db)):
    db.delete(get_person(db, person_id))
    db.commit()
    return {"status": "deleted"}


# --- Entries: paste a letter / message, or jot a note ---

@app.post("/api/people/{person_id}/entries", response_model=schemas.EntryResult)
def add_entry(person_id: int, body: schemas.EntryCreate, db: Session = Depends(get_db)):
    person = get_person(db, person_id)
    text = body.text.strip()
    result = extract.extract(text, body.direction, person.name) if text else None

    entry = models.Entry(
        person_id=person.id, direction=body.direction, date=body.date or date.today(),
        summary=result.summary if result else (text[:120] or None),
        raw_text=text if body.keep_original else None,
    )
    db.add(entry)
    db.flush()

    if result:
        for kind, texts in (("question", result.questions), ("promise", result.promises),
                            ("topic", result.topics)):
            for t in texts:
                db.add(models.FollowUp(person_id=person.id, entry_id=entry.id, kind=kind, text=t))
        if result.likes:
            known = [x.strip() for x in (person.likes or "").split(",") if x.strip()]
            person.likes = ",".join(known + [x for x in result.likes if x not in known])
        if result.birthday and not person.birthday:
            try:
                month, day = (int(x) for x in result.birthday.split("-"))
                person.birthday = date(2000, month, day)
            except ValueError:
                pass
    # An outgoing letter closes only what the user says it answered or kept.
    if body.direction == "out" and body.resolves:
        wanted = set(body.resolves)
        for item in person.items:
            if item.id in wanted and not item.done:
                item.done = True
                item.resolved_by_entry_id = entry.id

    db.commit()
    db.refresh(person)
    return schemas.EntryResult(entry=schemas.EntryOut.model_validate(entry),
                               person=detail(person), ai_used=result is not None)


@app.delete("/api/entries/{entry_id}")
def delete_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(models.Entry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    # Deleting a letter reopens what it had answered.
    for item in db.query(models.FollowUp).filter(models.FollowUp.resolved_by_entry_id == entry.id):
        item.done = False
        item.resolved_by_entry_id = None
    db.delete(entry)
    db.commit()
    return {"status": "deleted"}


# --- Follow-ups ---

@app.post("/api/people/{person_id}/items", response_model=schemas.FollowUpOut)
def add_item(person_id: int, body: schemas.FollowUpCreate, db: Session = Depends(get_db)):
    get_person(db, person_id)
    item = models.FollowUp(person_id=person_id, kind=body.kind, text=body.text)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.patch("/api/items/{item_id}", response_model=schemas.FollowUpOut)
def update_item(item_id: int, body: schemas.FollowUpUpdate, db: Session = Depends(get_db)):
    item = db.get(models.FollowUp, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/items/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.get(models.FollowUp, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(item)
    db.commit()
    return {"status": "deleted"}
