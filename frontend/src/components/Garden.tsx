import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Plus, Users } from 'lucide-react';
import { getGarden, type Garden as GardenData, type TodayItem } from '../api';
import Plant from './Plant';
import { STATES, STATE_HINT, STATE_LABEL } from '../plants';
import AddPersonDialog from './AddPersonDialog';
import PasteDialog from './PasteDialog';

const CARD: Record<TodayItem['kind'], { bg: string; label: string; action: string }> = {
  water: { bg: 'bg-pink', label: '该浇水了', action: '现在回复' },
  birthday: { bg: 'bg-sun', label: '花期快到了', action: '写几句祝福' },
  sprout: { bg: 'bg-sun', label: '新芽要照顾', action: '现在回复' },
  dormant: { bg: 'bg-white', label: '休眠中', action: '写几句问候' },
  waiting: { bg: 'bg-white', label: '在路上', action: '查看往来' },
};

const go = (id: number) => { window.location.hash = `#/people/${id}`; };

export default function Garden() {
  const [data, setData] = useState<GardenData | null>(null);
  const [error, setError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pasting, setPasting] = useState(false);

  const load = useCallback(() => {
    getGarden().then(d => { setData(d); setError(false); }).catch(() => setError(true));
  }, []);
  useEffect(load, [load]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-[40px] leading-none">我的小花园</h1>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn bg-white" onClick={() => setAdding(true)}>
            <Plus size={18} strokeWidth={3} aria-hidden="true" /> 联系人
          </button>
          <button type="button" className="btn bg-sun" onClick={() => setPasting(true)} disabled={!data?.people.length}>
            <Plus size={18} strokeWidth={3} aria-hidden="true" /> 粘贴消息，让 AI 整理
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
              <path d="M0 350 Q300 320 590 346 T1180 336 L1180 430 L0 430 Z" fill="#8CD9A8" stroke="#111" strokeWidth="2" />
            </svg>
            <img src="/illustrations/sticker-sun.png" alt="" aria-hidden="true" className="absolute right-6 top-5 w-[84px]" />

            <ul aria-label="图例" className="absolute left-5 top-5 flex flex-wrap gap-x-4 gap-y-1 rounded-2xl border-[1.5px] border-ink bg-white/85 px-3 py-2 text-[13px]">
              {STATES.map(s => (
                <li key={s}><span className="font-black">{STATE_LABEL[s]}</span> {STATE_HINT[s]}</li>
              ))}
            </ul>

            {data.people.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
                <p className="font-display text-3xl">花园还是空的</p>
                <p className="text-[15px]">先种下一个你想好好联系的人。</p>
                <button type="button" className="btn bg-sun mt-2" onClick={() => setAdding(true)}>种第一株</button>
              </div>
            ) : (
              <ul className="absolute inset-x-0 bottom-5 flex justify-around gap-2 overflow-x-auto px-5 pb-1">
                {data.people.map(p => (
                  <li key={p.id} className="shrink-0">
                    <a href={`#/people/${p.id}`} className="group flex w-[130px] flex-col items-center gap-1.5 text-ink no-underline"
                      aria-label={`${p.name}，${STATE_LABEL[p.plant_state]}`}>
                      <span className="flex h-[170px] items-end transition-transform group-hover:-translate-y-1">
                        <Plant state={p.plant_state} />
                      </span>
                      <span className="chip font-display text-[17px] font-normal">{p.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {data.today.length > 0 && (
            <section aria-label="今天可以做的事" className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-[18px]">
              {data.today.slice(0, 8).map((t, i) => (
                <button type="button" key={`${t.kind}-${t.person_id}-${i}`} onClick={() => go(t.person_id)}
                  className={`sticker ${CARD[t.kind].bg} flex flex-col gap-2 p-[22px] text-left`}>
                  <span className="text-[13px] font-black">{CARD[t.kind].label}</span>
                  <span className="text-lg font-black leading-snug">{t.title}</span>
                  {t.detail && <span className="text-sm leading-relaxed">{t.detail}</span>}
                  <span className="mt-auto inline-flex items-center gap-1 self-end pt-1 text-sm font-bold">
                    {CARD[t.kind].action} <ArrowRight size={16} aria-hidden="true" />
                  </span>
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
      <PasteDialog open={pasting} people={data?.people ?? []} onClose={() => setPasting(false)}
        onSaved={id => { setPasting(false); go(id); }} />
    </div>
  );
}
