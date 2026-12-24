import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { addItem, deleteItem, updateItem, type FollowUp, type ItemKind } from '../api';

interface Props {
  personId: number;
  kind: ItemKind;
  title: string;
  bg: string;
  primary?: boolean;
  items: FollowUp[];
  onChange: () => void;
}

export default function FollowUpCard({ personId, kind, title, bg, primary = true, items, onChange }: Props) {
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const open = items.filter(i => !i.done);
  const done = items.filter(i => i.done).slice(-3);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await addItem(personId, { kind, text: text.trim() });
    setText('');
    onChange();
  };
  const toggle = async (item: FollowUp) => { await updateItem(item.id, { done: !item.done }); onChange(); };
  const remove = async (item: FollowUp) => { await deleteItem(item.id); onChange(); };
  const saveEdit = async (e: React.FormEvent, item: FollowUp) => {
    e.preventDefault();
    if (draft.trim() && draft.trim() !== item.text) await updateItem(item.id, { text: draft.trim() });
    setEditing(null);
    onChange();
  };

  const frame = primary ? 'border-2 border-ink shadow-hard' : 'border-[1.5px] border-ink';

  return (
    <section className={`${frame} ${bg} flex flex-col gap-2.5 rounded-3xl p-5`} aria-label={title}>
      <h3 className="font-display text-xl font-normal">{title} · {open.length}</h3>
      <ul className="flex flex-col gap-2">
        {[...open, ...done].map(item => (
          <li key={item.id} className="flex flex-col gap-1">
            {editing === item.id ? (
              <form onSubmit={e => saveEdit(e, item)} className="flex gap-2">
                <label className="sr-only" htmlFor={`edit-${item.id}`}>修改</label>
                <input id={`edit-${item.id}`} value={draft} onChange={e => setDraft(e.target.value)} autoFocus
                  className="min-w-0 flex-1 rounded-xl border-2 border-ink bg-white px-3 py-2 text-[15px]" />
                <button type="submit" className="rounded-xl border-2 border-ink bg-white px-3 text-sm font-bold">好</button>
              </form>
            ) : (
              <div className="flex items-start gap-2.5">
                <input id={`fu-${item.id}`} type="checkbox" checked={item.done} onChange={() => toggle(item)}
                  className="mt-1 h-5 w-5 shrink-0 accent-ink" />
                <label htmlFor={`fu-${item.id}`} className={`flex-1 text-[15px] font-medium leading-relaxed ${item.done ? 'line-through text-[#3F4560]' : ''}`}>
                  {item.text}
                </label>
              </div>
            )}
            {!item.done && editing !== item.id && (
              <div className="ml-[30px] flex gap-3 text-[13px]">
                <button type="button" className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
                  onClick={() => { setEditing(item.id); setDraft(item.text); }}>
                  <Pencil size={12} aria-hidden="true" /> 编辑
                </button>
                <button type="button" className="underline-offset-2 hover:underline" onClick={() => remove(item)}>不是这个</button>
              </div>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="text-sm">还没有。</li>}
      </ul>
      <form onSubmit={add} className="mt-1 flex gap-2">
        <label className="sr-only" htmlFor={`add-${kind}`}>添加到{title}</label>
        <input id={`add-${kind}`} value={text} onChange={e => setText(e.target.value)} placeholder="手动加一条…"
          className="min-w-0 flex-1 rounded-xl border-2 border-ink bg-white/80 px-3 py-2 text-sm placeholder:text-[#4A4F6A]" />
        <button type="submit" className="rounded-xl border-2 border-ink bg-white px-3 text-sm font-bold" disabled={!text.trim()}>加</button>
      </form>
    </section>
  );
}
