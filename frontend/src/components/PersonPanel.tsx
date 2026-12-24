import { useCallback, useEffect, useState } from 'react';
import { PenLine, Pencil, Trash2, X } from 'lucide-react';
import { deleteEntry, deletePerson, getPerson, updatePerson, type PersonDetail } from '../api';
import Plant from './Plant';
import { STATE_LABEL } from '../plants';
import type { Entry } from '../api';
import FollowUpCard from './FollowUpCard';
import Composer from './Composer';
import ReplyPrep from './ReplyPrep';

function statusLine(p: PersonDetail): string {
  const d = p.days_since_last;
  switch (p.plant_state) {
    case 'thirsty': return `已 ${d} 天没有继续聊`;
    case 'bud': return d ? `${d} 天前回了，等 TA 的消息` : '今天回了，等 TA 的消息';
    case 'dormant': return `${d} 天没有往来了`;
    case 'bloom': return '往来很稳';
    default: return p.entry_count ? '刚开始熟悉' : '还没有往来记录';
  }
}

interface Props {
  id: number;
  reply?: boolean;
  onClose: () => void;
  onChanged: () => void;
}

/** Everything about one person, shown in the shelf's side drawer. */
export default function PersonPanel({ id, reply = false, onClose, onChanged }: Props) {
  const [p, setP] = useState<PersonDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(() => {
    getPerson(id).then(d => { setP(d); setMissing(false); }).catch(() => setMissing(true));
  }, [id]);
  useEffect(load, [load]);

  const refresh = () => { load(); onChanged(); };

  if (missing) return <p className="p-6 font-bold">找不到这个人。</p>;
  if (!p) return <p className="p-6 font-bold" role="status">正在打开…</p>;

  const latest = p.entries.find(e => e.direction === 'in') ?? p.entries[0];
  const likes = (p.likes ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const byKind = (k: string) => p.items.filter(i => i.kind === k);

  const onSaved = (aiUsed: boolean) => {
    setToast(aiUsed ? 'AI 整理好了要点' : '已保存（AI 未配置，只保存了开头）');
    setTimeout(() => setToast(null), 4000);
    refresh();
  };

  const remove = async () => {
    if (!window.confirm(`确定把 ${p.name} 从置物架上移走吗？所有记录都会删除。`)) return;
    await deletePerson(p.id);
    onChanged();
    onClose();
  };

  if (reply) {
    return (
      <ReplyPrep p={p} onClose={onClose}
        onBack={() => { window.location.hash = `#/shelf/${p.id}`; }}
        onSent={(closed) => {
          window.location.hash = `#/shelf/${p.id}`;
          setToast(closed ? `已记下这封回信，划掉了 ${closed} 条` : '已记下这封回信');
          setTimeout(() => setToast(null), 4000);
          refresh();
        }} />
    );
  }

  return (
    <div className="flex flex-col gap-5 p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-[120px] w-[110px] shrink-0 items-end justify-center rounded-2xl border-2 border-ink bg-sky-deep pb-1">
          <Plant state={p.plant_state} scale={105} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-[36px] leading-none">{p.name}</h2>
            <div className="flex gap-1.5">
              <button type="button" className="rounded-xl border-2 border-ink bg-white p-2" onClick={() => setEditing(v => !v)} aria-label="编辑资料"><Pencil size={16} aria-hidden="true" /></button>
              <button type="button" className="rounded-xl border-2 border-ink bg-white p-2" onClick={remove} aria-label={`删除 ${p.name}`}><Trash2 size={16} aria-hidden="true" /></button>
              <button type="button" className="rounded-xl border-2 border-ink bg-white p-2" onClick={onClose} aria-label="关闭"><X size={16} aria-hidden="true" /></button>
            </div>
          </div>
          <p className="text-[15px] font-bold">{[p.circle, p.location].filter(Boolean).join(' · ') || '　'}</p>
          <p className="text-sm"><span className="chip mr-2">{STATE_LABEL[p.plant_state]}</span>{statusLine(p)}</p>
        </div>
      </div>

      {(likes.length > 0 || p.birthday) && (
        <div className="flex flex-wrap gap-2">
          {likes.map(l => <span key={l} className="chip">{l}</span>)}
          {p.birthday && <span className="chip bg-sun">生日 {p.birthday.slice(5).replace('-', '/')}</span>}
        </div>
      )}
      <a href={`#/shelf/${p.id}/reply`} className="btn bg-pink justify-center no-underline">
        <PenLine size={18} aria-hidden="true" /> 准备给 {p.name} 回信
      </a>
      {editing && <EditForm p={p} onDone={() => { setEditing(false); refresh(); }} />}
      {toast && <div role="status" className="rounded-2xl border-2 border-ink bg-leaf px-4 py-2.5 font-bold">{toast}</div>}

      <FollowUpCard personId={p.id} kind="question" title="待回复的问题" bg="bg-sun" items={byKind('question')} onChange={refresh} />
      <FollowUpCard personId={p.id} kind="promise" title="我的承诺" bg="bg-peri" items={byKind('promise')} onChange={refresh} />

      <article className="flex flex-col gap-2 rounded-3xl border-[1.5px] border-ink bg-white px-5 py-4">
        <h3 className="font-display text-xl font-normal">最近的近况</h3>
        {latest ? (
          <>
            <p className="text-[13px] font-bold">{latest.date.slice(5).replace('-', '/')} · {latest.direction === 'in' ? 'TA 发来的' : latest.direction === 'out' ? '你写的' : '随手记'}</p>
            <p className="text-[15px] leading-relaxed">{latest.summary || '（没有摘要）'}</p>
          </>
        ) : <p className="text-[15px]">还没有往来。在下面粘贴一条消息，或者随手记一句。</p>}
      </article>

      <FollowUpCard personId={p.id} kind="topic" title="回信灵感" bg="bg-white" primary={false} items={byKind('topic')} onChange={refresh} />
      <Composer personId={p.id} name={p.name} onSaved={onSaved} />
      <History entries={p.entries} onDeleted={refresh} />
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
    <form onSubmit={save} className="grid grid-cols-2 gap-2.5 rounded-2xl border-2 border-ink bg-white p-4">
      <label className={row}>名字<input className="field py-2" value={form.name} onChange={set('name')} /></label>
      <label className={row}>圈子<input className="field py-2" value={form.circle} onChange={set('circle')} placeholder="笔友、家人…" /></label>
      <label className={row}>所在<input className="field py-2" value={form.location} onChange={set('location')} /></label>
      <label className={row}>生日<input type="date" className="field py-2" value={form.birthday} onChange={set('birthday')} /></label>
      <label className={`${row} col-span-2`}>喜欢（逗号分隔）<input className="field py-2" value={form.likes} onChange={set('likes')} /></label>
      <button type="submit" className="btn bg-leaf col-span-2">保存</button>
    </form>
  );
}

const DIR_LABEL: Record<Entry['direction'], string> = { in: 'TA 发来', out: '我写出', note: '随手记' };

function History({ entries, onDeleted }: { entries: Entry[]; onDeleted: () => void }) {
  if (entries.length === 0) return null;
  const remove = async (e: Entry) => {
    await deleteEntry(e.id);
    onDeleted();
  };
  return (
    <details className="rounded-2xl border-2 border-ink bg-white px-4 py-3">
      <summary className="cursor-pointer font-display text-[18px]">最近往来（{entries.length}）</summary>
      <ul className="mt-3 flex flex-col gap-2">
        {entries.slice(0, 20).map(e => (
          <li key={e.id} className="flex items-start gap-3 border-t border-dashed border-ink/40 pt-2 text-sm">
            <span className="shrink-0 font-bold">{e.date.slice(5).replace('-', '/')} · {DIR_LABEL[e.direction]}</span>
            <span className="min-w-0 flex-1">{e.summary || '（没有摘要）'}</span>
            <button type="button" aria-label="删除这条往来" className="shrink-0 rounded-full p-1 hover:bg-rose/40" onClick={() => remove(e)}>
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
