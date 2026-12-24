import { useEffect, useRef, useState } from 'react';
import { createPerson } from '../api';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (id: number) => void;
}

export default function AddPersonDialog({ open, onClose, onCreated }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [circle, setCircle] = useState('');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const p = await createPerson({ name: name.trim(), circle: circle.trim() || null, location: location.trim() || null });
      setName(''); setCircle(''); setLocation('');
      onCreated(p.id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="add-title"
      className="m-auto w-[min(92vw,460px)] border-2 border-ink rounded-3xl bg-white p-0 shadow-hard-lg backdrop:bg-ink/30">
      <form onSubmit={submit} className="flex flex-col gap-4 p-7">
        <h2 id="add-title" className="font-display text-3xl">种下一株新植物</h2>
        <p className="text-sm">只要一个名字就够了，其他的会从往来里慢慢长出来。</p>
        <label className="flex flex-col gap-1.5 text-sm font-bold">名字
          <input className="field" value={name} onChange={e => setName(e.target.value)} required autoFocus />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">是你的什么人（可选）
          <input className="field" value={circle} onChange={e => setCircle(e.target.value)} placeholder="笔友、同学、家人、同事…" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">在哪里（可选）
          <input className="field" value={location} onChange={e => setLocation(e.target.value)} />
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn bg-white" onClick={onClose}>取消</button>
          <button type="submit" className="btn bg-leaf" disabled={saving || !name.trim()}>{saving ? '种下中…' : '种下'}</button>
        </div>
      </form>
    </dialog>
  );
}
