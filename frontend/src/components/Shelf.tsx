import { useEffect, useMemo, useState } from 'react';
import type { Garden, PersonSummary, PlantState } from '../api';
import Plant from './Plant';
import Pot, { POT_COLORS } from './Pot';
import PersonPanel from './PersonPanel';
import { STATES, STATE_LABEL } from '../plants';

interface Props {
  data: Garden;
  personId: number | null;
  onChanged: () => void;
  onAdd: () => void;
}

const close = () => { window.location.hash = '#/shelf'; };

function PotSlot({ p, selected }: { p: PersonSummary; selected: boolean }) {
  return (
    <a href={`#/shelf/${p.id}`} aria-label={`${p.name}，${STATE_LABEL[p.plant_state]}`}
      aria-current={selected ? 'true' : undefined}
      className="group relative flex w-[132px] shrink-0 flex-col items-center text-ink no-underline">
      <span className="relative z-0 -mb-3 flex h-[150px] items-end transition-transform group-hover:-translate-y-1">
        <Plant state={p.plant_state} scale={140} />
      </span>
      <span className="relative z-10">
        <Pot color={POT_COLORS[p.id % POT_COLORS.length]} width={112} />
        <span className={`absolute left-1/2 top-[44%] max-w-[92px] -translate-x-1/2 truncate rounded-lg border-2 border-ink px-2 py-0.5 font-display text-[16px] ${selected ? 'bg-ink text-white' : 'bg-white'}`}>
          {p.name}
        </span>
      </span>
    </a>
  );
}

function Plank() {
  return (
    <div className="relative">
      <div className="h-5 rounded-md border-2 border-ink bg-[#E0A96D] shadow-hard-sm" />
      <svg className="absolute left-10 top-[18px]" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <path d="M2 2 H32 L2 32 Z" fill="#C98B52" stroke="#111" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <svg className="absolute right-10 top-[18px]" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <path d="M2 2 H32 V32 Z" fill="#C98B52" stroke="#111" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function Shelf({ data, personId, onChanged, onAdd }: Props) {
  const [filter, setFilter] = useState<PlantState | 'all'>('all');

  useEffect(() => {
    if (personId === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [personId]);

  const shelves = useMemo(() => {
    const people = data.people.filter(p => filter === 'all' || p.plant_state === filter);
    const groups = new Map<string, PersonSummary[]>();
    for (const p of people) {
      const k = p.circle?.trim() || '其他';
      groups.set(k, [...(groups.get(k) ?? []), p]);
    }
    return [...groups.entries()].sort((a, b) => (a[0] === '其他' ? 1 : b[0] === '其他' ? -1 : b[1].length - a[1].length));
  }, [data.people, filter]);

  const counts = Object.fromEntries(STATES.map(s => [s, data.people.filter(p => p.plant_state === s).length]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[40px] leading-none">置物架</h1>
        <div role="group" aria-label="按状态筛选" className="flex flex-wrap gap-2">
          {(['all', ...STATES] as const).map(s => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}
              className={`rounded-full border-2 border-ink px-3.5 py-1.5 text-sm font-bold ${filter === s ? 'bg-ink text-white' : 'bg-white'}`}>
              {s === 'all' ? `全部 ${data.people.length}` : `${STATE_LABEL[s]} ${counts[s]}`}
            </button>
          ))}
        </div>
      </div>

      {data.people.length === 0 ? (
        <section className="sticker flex flex-col items-center gap-3 bg-white px-6 py-16 text-center">
          <p className="font-display text-3xl">置物架还是空的</p>
          <button type="button" className="btn bg-sun" onClick={onAdd}>放第一盆</button>
        </section>
      ) : shelves.length === 0 ? (
        <p className="text-[15px]">没有处于这个状态的人。</p>
      ) : (
        <div className="flex flex-wrap gap-x-10 gap-y-14 rounded-[28px] border-2 border-ink bg-[#F6E7D2] px-6 pb-14 pt-6 shadow-hard-lg sm:px-10">
          {shelves.map(([circle, people]) => (
            <section key={circle} aria-label={`${circle}，${people.length} 人`} className="flex min-w-[260px] flex-[1_1_auto] flex-col">
              <h2 className="mb-1 self-start rounded-xl border-2 border-ink bg-white px-3 py-1 font-display text-[20px] font-normal">
                {circle} · {people.length}
              </h2>
              <div className="flex flex-wrap items-end gap-x-4 gap-y-6 px-4">
                {people.map(p => <PotSlot key={p.id} p={p} selected={p.id === personId} />)}
              </div>
              <Plank />
            </section>
          ))}
        </div>
      )}

      {personId !== null && (
        <>
          <button type="button" aria-label="关闭详情" onClick={close} className="fixed inset-0 z-40 cursor-default bg-ink/25" />
          <aside role="dialog" aria-modal="true" aria-label="联系人详情"
            className="fixed inset-y-0 right-0 z-50 w-full max-w-[500px] overflow-y-auto border-l-2 border-ink bg-sky shadow-[-6px_0_0_#111]">
            <PersonPanel key={personId} id={personId} onClose={close} onChanged={onChanged} />
          </aside>
        </>
      )}
    </div>
  );
}
