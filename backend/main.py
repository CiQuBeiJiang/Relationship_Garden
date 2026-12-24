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
    out = []
    for p in people:
        s, days = p.plant_state, p.days_since_last
        first_q = next((i.text for i in p.items if i.kind == "question" and not i.done), None)
        if s == "thirsty":
            out.append(schemas.TodayItem(kind="water", person_id=p.id, person_name=p.name,
                                         title=f"和 {p.name} 已 {days} 天没有继续聊", detail=first_q and f"TA 问：{first_q}"))
        elif s == "sprout" and p.last_entry and p.last_entry.direction == "in":
            out.append(schemas.TodayItem(kind="sprout", person_id=p.id, person_name=p.name,
                                         title=f"回 {p.name}", detail=f"{days} 天前来信" if days else "今天来信"))
        elif s == "dormant":
            out.append(schemas.TodayItem(kind="dormant", person_id=p.id, person_name=p.name,
                                         title=f"问候一下 {p.name}", detail=f"{days} 天没有往来"))
        elif s == "bud":
            out.append(schemas.TodayItem(kind="waiting", person_id=p.id, person_name=p.name,
                                         title=f"等 {p.name} 回复", detail=f"{days} 天前寄出" if days else "今天寄出"))
        if p.days_to_birthday is not None and p.days_to_birthday <= 30:
            out.append(schemas.TodayItem(kind="birthday", person_id=p.id, person_name=p.name,
                                         title=f"{p.name} 生日", detail="就是今天" if p.days_to_birthday == 0
                                         else f"还有 {p.days_to_birthday} 天"))
    order = {"water": 0, "birthday": 1, "sprout": 2, "dormant": 3, "waiting": 4}
    return sorted(out, key=lambda t: order[t.kind])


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
    # A reply answers their open questions.
    if body.direction == "out":
        for item in person.items:
            if item.kind == "question" and not item.done:
                item.done = True

    db.commit()
    db.refresh(person)
    return schemas.EntryResult(entry=schemas.EntryOut.model_validate(entry),
                               person=detail(person), ai_used=result is not None)


@app.delete("/api/entries/{entry_id}")
def delete_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(models.Entry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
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
