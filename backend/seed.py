"""Fill an empty database with a few made-up people so the garden isn't bare.

Run: python seed.py
"""
from datetime import date, timedelta

import models

T = date.today()


def d(days_ago: int) -> date:
    return T - timedelta(days=days_ago)


DEMO = [
    dict(name="Lena", circle="笔友", location="德国 柏林", birthday=date(2000, 3, 14),
         likes="胶片相机,酸面包,北欧推理小说",
         entries=[("in", 9, "她刚搬到运河边的新公寓，圣诞前在面包店兼职，每天五点起床。"),
                  ("out", 21, "讲了第一场雪和期末周。"), ("in", 33, "柏林的圣诞市集开了。")],
         items=[("question", "你冬天最喜欢吃的一道菜是什么？"), ("question", "你那边跨年会放烟花吗？"),
                ("promise", "下封信附一张你拍的雪景"), ("topic", "问问面包店的早班辛不辛苦")]),
    dict(name="小满", circle="笔友", location="台北",
         entries=[("out", 1, "聊了最近在学的吉他。"), ("in", 6, "她在准备毕业展。"), ("out", 15, "推荐了两部电影。")],
         items=[("promise", "下次寄一张明信片")]),
    dict(name="阿杰", circle="大学室友", location="杭州", birthday=(T + timedelta(days=5)).replace(year=2000),
         likes="羽毛球,咖啡",
         entries=[("in", 2, "他换了新工作，周末约了打球。"), ("out", 4, "约了元旦一起吃饭。"),
                  ("in", 10, "问你最近怎么样。"), ("out", 12, "随便聊了聊。")]),
    dict(name="妈妈", circle="家人", location="老家",
         entries=[("note", 3, "电话里说腰不太舒服，提醒她去复查。"), ("out", 3, "打了电话。"), ("in", 5, "发来家里猫的照片。"), ("out", 8, "视频聊了半小时。")],
         items=[("promise", "下周末再打个电话问复查结果")]),
    dict(name="Tomás", circle="笔友", location="智利 圣地亚哥",
         entries=[("out", 47, "讲了自己的家乡。"), ("in", 60, "聊了他在学中文。")]),
    dict(name="王老师", circle="导师", location="学校",
         entries=[("in", 1, "让你寒假前把开题报告发给她。")],
         items=[("promise", "寒假前发开题报告")]),
]


def main():
    models.init_db()
    with models.SessionLocal() as db:
        if db.query(models.Person).count():
            print("Database already has people; not seeding.")
            return
        for spec in DEMO:
            entries, items = spec.pop("entries"), spec.pop("items", [])
            person = models.Person(**spec)
            db.add(person)
            db.flush()
            for direction, ago, summary in entries:
                db.add(models.Entry(person_id=person.id, direction=direction, date=d(ago), summary=summary))
            for kind, text in items:
                db.add(models.FollowUp(person_id=person.id, kind=kind, text=text))
        db.commit()
        print(f"Seeded {len(DEMO)} people.")


if __name__ == "__main__":
    main()
