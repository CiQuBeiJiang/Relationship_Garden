import os
from datetime import date, timedelta

os.environ["RG_DATABASE_URL"] = "sqlite:///./test_garden.db"
os.environ.pop("ANTHROPIC_API_KEY", None)

import pytest
from fastapi.testclient import TestClient

import extract
import models
from main import app


@pytest.fixture(autouse=True)
def fresh_db(monkeypatch):
    monkeypatch.setattr(extract, "available", lambda: False)
    models.Base.metadata.drop_all(bind=models.engine)
    models.init_db()
    yield


client = TestClient(app)


def new_person(name="Lena"):
    return client.post("/api/people", json={"name": name, "circle": "笔友"}).json()


def add(pid, direction, days_ago=0, text="hi"):
    day = (date.today() - timedelta(days=days_ago)).isoformat()
    return client.post(f"/api/people/{pid}/entries",
                       json={"direction": direction, "text": text, "date": day}).json()


def state(pid):
    return client.get(f"/api/people/{pid}").json()["plant_state"]


def test_new_person_is_sprout():
    assert state(new_person()["id"]) == "sprout"


def test_thirsty_when_they_wrote_a_week_ago():
    pid = new_person()["id"]
    add(pid, "in", 8)
    assert state(pid) == "thirsty"


def test_bud_while_waiting_and_bloom_after_reply():
    pid = new_person()["id"]
    add(pid, "in", 6)
    add(pid, "out", 5)
    add(pid, "in", 4)
    assert state(pid) == "bloom"
    add(pid, "out", 1)
    assert state(pid) == "bud"


def test_dormant_after_a_month():
    pid = new_person()["id"]
    add(pid, "out", 31)
    assert state(pid) == "dormant"


def test_reply_closes_only_the_questions_it_answered():
    pid = new_person()["id"]
    q1 = client.post(f"/api/people/{pid}/items", json={"kind": "question", "text": "冬天吃什么？"}).json()["id"]
    client.post(f"/api/people/{pid}/items", json={"kind": "question", "text": "最近在读什么？"})
    add(pid, "in", 2)
    add(pid, "out", 1)  # a reply that names nothing closes nothing
    assert client.get(f"/api/people/{pid}").json()["open_questions"] == 2
    day = date.today().isoformat()
    out = client.post(f"/api/people/{pid}/entries",
                      json={"direction": "out", "text": "", "date": day, "resolves": [q1]}).json()
    person = client.get(f"/api/people/{pid}").json()
    assert person["open_questions"] == 1
    item = next(i for i in person["items"] if i["id"] == q1)
    assert item["done"] and item["resolved_by_entry_id"] == out["entry"]["id"]
    # Deleting that letter reopens the question.
    client.delete(f"/api/entries/{out['entry']['id']}")
    assert client.get(f"/api/people/{pid}").json()["open_questions"] == 2


def test_entry_without_ai_keeps_no_original_by_default():
    pid = new_person()["id"]
    res = add(pid, "in", 0, text="很长的一封信" * 50)
    assert res["ai_used"] is False
    assert res["entry"]["raw_text"] is None
    assert len(res["entry"]["summary"]) <= 120


def test_garden_lists_today_items():
    pid = new_person()["id"]
    add(pid, "in", 9)
    g = client.get("/api/garden").json()
    assert g["today"][0]["kind"] == "water"
    assert g["people"][0]["plant_state"] == "thirsty"


def test_data_survives_restart():
    new_person("阿杰")
    models.init_db()
    assert len(client.get("/api/people").json()) == 1


def test_note_does_not_change_whose_turn_it_is():
    pid = new_person()["id"]
    add(pid, "in", 9)
    add(pid, "note", 1, text="见面聊了聊")
    assert state(pid) == "thirsty"


def test_one_card_per_person_birthday_first():
    p = new_person()
    soon = date.today() + timedelta(days=3)
    client.patch(f"/api/people/{p['id']}", json={"birthday": soon.replace(year=2000).isoformat()})
    add(p["id"], "in", 9)
    cards = [t for t in client.get("/api/garden").json()["today"] if t["person_id"] == p["id"]]
    assert [c["kind"] for c in cards] == ["birthday"]
