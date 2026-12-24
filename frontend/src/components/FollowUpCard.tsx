import { useState } from 'react';
import { X } from 'lucide-react';
import { addItem, deleteItem, updateItem, type FollowUp, type ItemKind } from '../api';

interface Props {
  personId: number;
  kind: ItemKind;
  title: string;
  bg: string;
  items: FollowUp[];
  onChange: () => void;
}

export default function FollowUpCard({ personId, kind, title, bg, items, onChange }: Props) {
  const [text, setText] = useState('');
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

  return (
    <section className={`sticker ${bg} flex flex-col gap-2.5 p-5`} aria-label={title}>
      <h3 className="text-base font-black">{title} ✦ {open.length}</h3>
      <ul className="flex flex-col gap-1.5">
        {[...open, ...done].map(item => (
          <li key={item.id} className="group flex items-start gap-2.5">
            <input id={`fu-${item.id}`} type="checkbox" checked={item.done} onChange={() => toggle(item)}
              className="mt-1 h-5 w-5 shrink-0 accent-ink" />
            <label htmlFor={`fu-${item.id}`} className={`flex-1 text-[15px] font-medium leading-relaxed ${item.done ? 'line-through text-[#4A4F6A]' : ''}`}>
              {item.text}
            </label>
            <button type="button" onClick={() => remove(item)} aria-label={`删除：${item.text}`}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1"><X size={16} aria-hidden="true" /></button>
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
