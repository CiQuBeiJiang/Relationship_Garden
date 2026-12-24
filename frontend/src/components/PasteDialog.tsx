import { useEffect, useRef, useState } from 'react';
import type { PersonSummary } from '../api';
import Composer from './Composer';

interface Props {
  open: boolean;
  people: PersonSummary[];
  onClose: () => void;
  onSaved: (personId: number) => void;
}

/** Paste a message from the garden: pick who it's from, then the usual composer. */
export default function PasteDialog({ open, people, onClose, onSaved }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [personId, setPersonId] = useState<number | ''>('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const person = people.find(p => p.id === personId);

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="paste-title"
      className="m-auto w-[min(94vw,640px)] border-2 border-ink rounded-3xl bg-sky p-0 shadow-hard-lg backdrop:bg-ink/30">
      <div className="flex flex-col gap-4 p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="paste-title" className="font-display text-3xl">粘贴消息，让 AI 整理</h2>
          <button type="button" className="btn bg-white min-h-10 px-3" onClick={onClose}>关闭</button>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-bold">是谁的？
          <select className="field" value={personId} onChange={e => setPersonId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">选一个人…</option>
            {people.map(p => <option key={p.id} value={p.id}>{p.name}{p.circle ? `（${p.circle}）` : ''}</option>)}
          </select>
        </label>
        {person
          ? <Composer key={person.id} personId={person.id} name={person.name} onSaved={() => onSaved(person.id)} />
          : <p className="text-[15px]">还没有这个人？先关掉这个窗口，用"＋ 联系人"种下一株。</p>}
      </div>
    </dialog>
  );
}
