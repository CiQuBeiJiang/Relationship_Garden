import { useCallback, useEffect, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { getGarden, type Garden as GardenData, type TodayItem } from '../api';
import Plant from './Plant';
import { STATE_LABEL, petalFor } from '../plants';
import AddPersonDialog from './AddPersonDialog';

const CARD_BG: Record<TodayItem['kind'], string> = {
  water: 'bg-pink',
  birthday: 'bg-peri',
  sprout: 'bg-sun',
  dormant: 'bg-white',
  waiting: 'bg-white',
};

const CARD_LABEL: Record<TodayItem['kind'], string> = {
  water: '快去浇水！',
  birthday: '花期快到了',
  sprout: '新芽要照顾',
  dormant: '休眠中',
  waiting: '在路上',
};

const go = (id: number) => { window.location.hash = `#/people/${id}`; };

export default function Garden() {
  const [data, setData] = useState<GardenData | null>(null);
  const [error, setError] = useState(false);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    getGarden().then(d => { setData(d); setError(false); }).catch(() => setError(true));
  }, []);
  useEffect(load, [load]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-[46px] leading-none">我的小花园</h1>
        <div className="flex gap-3">
          <button type="button" className="btn bg-sun" onClick={() => setAdding(true)}>
            <Plus size={18} strokeWidth={3} aria-hidden="true" /> 种一株新植物
          </button>
        </div>
      </header>

      {error && (
        <div className="sticker bg-white p-6">
          <p className="font-bold">连不上后端。</p>
          <p className="text-sm mt-1">先在 backend 目录运行 <code className="font-mono">uvicorn main:app --reload</code>，再刷新这个页面。</p>
        </div>
      )}

      {data && (
        <>
          <section aria-label="花园" className="relative h-[430px] overflow-hidden rounded-[28px] border-2 border-ink bg-sky-deep shadow-hard-lg">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1180 430" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
              <circle cx="1080" cy="70" r="36" fill="#FFD166" stroke="#111" strokeWidth="2" />
              <path d="M120 70 q20 -26 46 -8 q24 -18 44 6 q20 2 14 20 h-110 q-14 -12 6 -18 z" fill="#fff" stroke="#111" strokeWidth="2" />
              <path d="M0 350 Q300 320 590 346 T1180 336 L1180 430 L0 430 Z" fill="#8CD9A8" stroke="#111" strokeWidth="2" />
            </svg>

            {data.people.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
                <p className="font-display text-3xl">花园还是空的</p>
                <p className="text-[15px]">先种下一个你想好好联系的人。</p>
                <button type="button" className="btn bg-sun mt-2" onClick={() => setAdding(true)}>种第一株</button>
              </div>
            ) : (
              <ul className="absolute inset-x-0 bottom-5 flex gap-2 overflow-x-auto px-5 pb-1 justify-around">
                {data.people.map(p => (
                  <li key={p.id} className="shrink-0">
                    <a href={`#/people/${p.id}`} className="group flex w-[130px] flex-col items-center gap-1.5 no-underline text-ink"
                      aria-label={`${p.name}，${STATE_LABEL[p.plant_state]}`}>
                      <span className="transition-transform group-hover:-translate-y-1">
                        <Plant state={p.plant_state} petal={petalFor(p.id)} />
                      </span>
                      <span className="chip text-[15px] font-black">{p.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {data.today.length > 0 && (
            <section aria-label="今天可以做的事" className="grid gap-[18px] grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
              {data.today.slice(0, 8).map((t, i) => (
                <button type="button" key={`${t.kind}-${t.person_id}-${i}`} onClick={() => go(t.person_id)}
                  className={`sticker ${CARD_BG[t.kind]} flex flex-col gap-2 p-[22px] text-left`}>
                  <span className="text-[13px] font-black">{CARD_LABEL[t.kind]}</span>
                  <span className="text-xl font-black">{t.title}</span>
                  {t.detail && <span className="text-sm leading-relaxed">{t.detail}</span>}
                </button>
              ))}
            </section>
          )}

          <footer className="flex flex-wrap items-center gap-3 text-sm">
            <Users size={16} aria-hidden="true" /> {data.people.length} 个人
            {!data.ai_available && <span className="chip bg-sun">AI 未配置：粘贴的内容会保存，但不会自动整理</span>}
          </footer>
        </>
      )}

      <AddPersonDialog open={adding} onClose={() => setAdding(false)}
        onCreated={id => { setAdding(false); go(id); }} />
    </div>
  );
}
