import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { deleteEntry, deletePerson, getPerson, updatePerson, type PersonDetail } from '../api';
import Plant from './Plant';
import { STATE_LABEL, petalFor } from '../plants';
import FollowUpCard from './FollowUpCard';
import Composer from './Composer';

const DIR_LABEL = { in: 'TA', out: '你', note: '记' } as const;
const STAMP_BG = { in: 'bg-pink', out: 'bg-white', note: 'bg-sun' } as const;

function statusLine(p: PersonDetail): string {
  const d = p.days_since_last;
  switch (p.plant_state) {
    case 'thirsty': return `已经等了 ${d} 天啦`;
    case 'bud': return d ? `${d} 天前回了，等 TA 的消息` : '今天回了，等 TA 的消息';
    case 'dormant': return `${d} 天没有往来了`;
    case 'bloom': return '往来很稳';
    default: return p.entry_count ? '刚开始熟悉' : '还没有往来记录';
  }
}

export default function PersonPage({ id }: { id: number }) {
  const [p, setP] = useState<PersonDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    getPerson(id).then(setP).catch(() => setMissing(true));
  }, [id]);
  useEffect(load, [load]);

  if (missing) return <p className="font-bold">找不到这个人。<a href="#/" className="underline">回花园</a></p>;
  if (!p) return <p className="font-bold" role="status">正在走进花园…</p>;

  const latest = p.entries.find(e => e.direction === 'in') ?? p.entries[0];
  const likes = (p.likes ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const byKind = (k: string) => p.items.filter(i => i.kind === k);

  const onSaved = (aiUsed: boolean) => {
    setToast(aiUsed ? '已收进花园，AI 整理好了要点' : '已收进花园（AI 未配置，只保存了开头）');
    setTimeout(() => setToast(null), 4000);
    load();
  };

  const remove = async () => {
    if (!window.confirm(`确定把 ${p.name} 从花园里移走吗？所有记录都会删除。`)) return;
    await deletePerson(p.id);
    window.location.hash = '#/';
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <a href="#/" className="inline-flex items-center gap-1.5 font-bold text-ink no-underline"><ArrowLeft size={18} aria-hidden="true" /> 回花园</a>
        <div className="flex gap-3">
          <button type="button" className="btn bg-white" onClick={() => setEditing(v => !v)}><Pencil size={16} aria-hidden="true" /> 编辑</button>
          <button type="button" className="btn bg-white" onClick={remove} aria-label={`删除 ${p.name}`}><Trash2 size={16} aria-hidden="true" /></button>
        </div>
      </div>

      {toast && <div role="status" className="sticker bg-leaf px-5 py-3 font-bold">{toast}</div>}

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="flex flex-col gap-3.5 rounded-[28px] border-2 border-ink bg-pink p-6 shadow-hard-lg lg:w-[300px] lg:shrink-0 lg:self-start">
          <div className="flex h-[190px] items-end justify-center overflow-hidden rounded-[20px] border-2 border-ink bg-sky-deep">
            <Plant state={p.plant_state} petal={petalFor(p.id)} size={120} />
          </div>
          <h1 className="font-display text-[44px] leading-none">{p.name}</h1>
          <p className="text-[15px] font-bold">{[p.circle, p.location].filter(Boolean).join(' · ') || '　'}</p>
          <p className="text-sm"><span className="chip mr-2">{STATE_LABEL[p.plant_state]}</span>{statusLine(p)}</p>
          {(likes.length > 0 || p.birthday) && (
            <div className="flex flex-wrap gap-2">
              {likes.map(l => <span key={l} className="chip">{l}</span>)}
              {p.birthday && <span className="chip bg-sun">生日 {p.birthday.slice(5).replace('-', '/')}</span>}
            </div>
          )}
          {editing && <EditForm p={p} onDone={() => { setEditing(false); load(); }} />}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-[18px]">
          {latest ? (
            <article className="sticker flex flex-col gap-2.5 bg-white px-6 py-5">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-ink px-2.5 py-1 text-xs font-bold text-white">
                  {latest.date.slice(5).replace('-', '/')} {latest.direction === 'in' ? '来信' : latest.direction === 'out' ? '你写的' : '随手记'}
                </span>
                {p.plant_state === 'thirsty' && <span className="text-[13px] font-bold text-alert">{statusLine(p)}</span>}
              </div>
              <p className="text-[15px] leading-loose">{latest.summary || '（没有摘要）'}</p>
            </article>
          ) : (
            <article className="sticker bg-white px-6 py-5">
              <p className="font-display text-2xl">还没有往来</p>
              <p className="mt-1 text-[15px]">在下面粘贴一封信或消息，或者随手记一句。</p>
            </article>
          )}

          <div className="grid gap-[18px] md:grid-cols-2">
            <FollowUpCard personId={p.id} kind="question" title="TA 问你" bg="bg-sun" items={byKind('question')} onChange={load} />
            <FollowUpCard personId={p.id} kind="promise" title="你答应过" bg="bg-peri" items={byKind('promise')} onChange={load} />
          </div>
          <FollowUpCard personId={p.id} kind="topic" title="下次可以聊" bg="bg-white" items={byKind('topic')} onChange={load} />

          <Composer personId={p.id} name={p.name} onSaved={onSaved} />
        </section>

        <aside className="flex flex-col gap-3 lg:w-[230px] lg:shrink-0" aria-label="往来记录">
          <h2 className="text-base font-black">邮票墙 · {p.entries.length}</h2>
          <ul className="grid grid-cols-2 gap-3">
            {p.entries.map(e => (
              <li key={e.id} className={`group relative flex min-h-[108px] flex-col justify-between gap-2 rounded-md border-2 border-dashed border-ink p-2.5 ${STAMP_BG[e.direction]}`}>
                <span className="text-xs font-black">{e.date.slice(5).replace('-', '/')} {DIR_LABEL[e.direction]}</span>
                <span className="line-clamp-3 text-[13px] font-medium leading-snug">{e.summary || '—'}</span>
                <button type="button" aria-label="删除这条记录"
                  onClick={async () => { if (window.confirm('删除这条记录？')) { await deleteEntry(e.id); load(); } }}
                  className="absolute right-1 top-1 rounded p-0.5 opacity-0 group-hover:opacity-100 focus:opacity-100">
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

function EditForm({ p, onDone }: { p: PersonDetail; onDone: () => void }) {
  const [form, setForm] = useState({
    name: p.name, circle: p.circle ?? '', location: p.location ?? '',
    birthday: p.birthday ?? '', likes: p.likes ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePerson(p.id, {
      name: form.name.trim() || p.name, circle: form.circle || null, location: form.location || null,
      birthday: form.birthday || null, likes: form.likes || null,
    });
    onDone();
  };
  const row = 'flex flex-col gap-1 text-[13px] font-bold';
  return (
    <form onSubmit={save} className="mt-2 flex flex-col gap-2.5 rounded-2xl border-2 border-ink bg-white p-4">
      <label className={row}>名字<input className="field py-2" value={form.name} onChange={set('name')} /></label>
      <label className={row}>关系<input className="field py-2" value={form.circle} onChange={set('circle')} /></label>
      <label className={row}>所在<input className="field py-2" value={form.location} onChange={set('location')} /></label>
      <label className={row}>生日<input type="date" className="field py-2" value={form.birthday} onChange={set('birthday')} /></label>
      <label className={row}>喜欢（逗号分隔）<input className="field py-2" value={form.likes} onChange={set('likes')} /></label>
      <button type="submit" className="btn bg-leaf mt-1">保存</button>
    </form>
  );
}
