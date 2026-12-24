import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Plus, Send, X } from 'lucide-react';
import { addEntry, type FollowUp, type PersonDetail } from '../api';

interface Props {
  p: PersonDetail;
  onBack: () => void;
  onClose: () => void;
  /** Called after the letter is recorded, with how many questions/promises it closed. */
  onSent: (closed: number) => void;
}

const outlineKey = (id: number) => `rg-outline-${id}`;
const fmt = (d: string) => d.slice(5).replace('-', '/');

/**
 * Getting ready to write back: what they asked, what you promised, what they told you since
 * your last letter, and a scratch outline. The letter itself is written wherever you write letters.
 */
export default function ReplyPrep({ p, onBack, onClose, onSent }: Props) {
  const [outline, setOutline] = useState(() => localStorage.getItem(outlineKey(p.id)) ?? '');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [sending, setSending] = useState(false);
  const [letter, setLetter] = useState('');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  // The outline is a draft that survives closing the drawer, kept only in this browser.
  useEffect(() => {
    if (outline) localStorage.setItem(outlineKey(p.id), outline);
    else localStorage.removeItem(outlineKey(p.id));
  }, [outline, p.id]);

  const open = (k: FollowUp['kind']) => p.items.filter(i => i.kind === k && !i.done);
  const questions = open('question');
  const promises = open('promise');
  const topics = open('topic');
  const likes = (p.likes ?? '').split(',').map(s => s.trim()).filter(Boolean);

  const lastOut = p.entries.find(e => e.direction === 'out');
  const since = p.entries.filter(e => e.direction !== 'out' && (!lastOut || e.date >= lastOut.date) && e.id !== lastOut?.id);

  const toggle = (id: number) => setPicked(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const addLine = (text: string) => setOutline(o => (o.trim() ? `${o.replace(/\s+$/, '')}\n- ${text}` : `- ${text}`));

  const copy = async () => {
    await navigator.clipboard.writeText(outline);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addEntry(p.id, { direction: 'out', text: letter, resolves: [...picked] });
      setOutline('');
      onSent(picked.size);
    } finally {
      setSaving(false);
    }
  };

  const itemRow = (item: FollowUp) => (
    <li key={item.id} className="flex items-start gap-3">
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
        <input type="checkbox" checked={picked.has(item.id)} onChange={() => toggle(item.id)}
          className="mt-1 h-[18px] w-[18px] shrink-0 accent-ink" />
        <span className={`text-[15px] leading-snug ${picked.has(item.id) ? 'line-through opacity-60' : ''}`}>{item.text}</span>
      </label>
      <button type="button" onClick={() => addLine(item.text)} aria-label={`把“${item.text}”加进提纲`}
        className="shrink-0 rounded-full border-[1.5px] border-ink bg-white p-1 hover:bg-sun"><Plus size={14} aria-hidden="true" /></button>
    </li>
  );

  return (
    <div className="flex flex-col gap-5 p-6">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-bold">
          <ArrowLeft size={16} aria-hidden="true" /> {p.name} 的详情
        </button>
        <button type="button" className="rounded-xl border-2 border-ink bg-white p-2" onClick={onClose} aria-label="关闭"><X size={16} aria-hidden="true" /></button>
      </div>
      <h2 className="font-display text-[32px] leading-none">给 {p.name} 回信</h2>

      {since.length > 0 && (
        <section className="flex flex-col gap-2 rounded-3xl border-[1.5px] border-ink bg-white px-5 py-4">
          <h3 className="font-display text-xl font-normal">{lastOut ? '上次回信后，TA 说了' : 'TA 说过的'}</h3>
          <ul className="flex flex-col gap-1.5">
            {since.slice(0, 4).map(e => (
              <li key={e.id} className="text-[15px] leading-relaxed"><span className="mr-2 text-[13px] font-bold">{fmt(e.date)}</span>{e.summary || '（没有摘要）'}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3 rounded-3xl border-2 border-ink bg-sun px-5 py-4 shadow-hard">
        <h3 className="font-display text-xl font-normal">TA 问你的</h3>
        {questions.length ? <ul className="flex flex-col gap-2.5">{questions.map(itemRow)}</ul>
          : <p className="text-[15px]">没有等你回答的问题。</p>}
        <h3 className="mt-1 font-display text-xl font-normal">你答应过的</h3>
        {promises.length ? <ul className="flex flex-col gap-2.5">{promises.map(itemRow)}</ul>
          : <p className="text-[15px]">没有欠着的承诺。</p>}
        <p className="text-[13px]">写到了就勾上，寄出时会一起划掉。没勾的会留着下次。</p>
      </section>

      {(topics.length > 0 || likes.length > 0) && (
        <section className="flex flex-col gap-2">
          <h3 className="font-display text-xl font-normal">可以聊的</h3>
          <div className="flex flex-wrap gap-2">
            {[...topics.map(t => t.text), ...likes.map(l => `聊聊${l}`)].map(t => (
              <button key={t} type="button" onClick={() => addLine(t)} className="chip inline-flex items-center gap-1 hover:bg-sun">
                <Plus size={12} aria-hidden="true" /> {t}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor="outline" className="font-display text-xl">提纲</label>
          <button type="button" onClick={copy} disabled={!outline.trim()} className="inline-flex items-center gap-1 text-sm font-bold disabled:opacity-40">
            {copied ? <><Check size={15} aria-hidden="true" /> 已复制</> : <><Copy size={15} aria-hidden="true" /> 复制提纲</>}
          </button>
        </div>
        <textarea id="outline" value={outline} onChange={e => setOutline(e.target.value)} rows={6}
          placeholder="点上面的 ＋ 把问题和话题放进来，再补几句想说的。只存在这台电脑的浏览器里。"
          className="field resize-y leading-relaxed" />
      </section>

      {!sending ? (
        <button type="button" className="btn bg-leaf justify-center" onClick={() => setSending(true)}>
          <Send size={18} aria-hidden="true" /> 写好了，标记已寄出
        </button>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-3 rounded-3xl border-2 border-dashed border-ink p-5">
          <label htmlFor="sent-letter" className="text-sm font-bold">（可选）把寄出的信贴进来，AI 会记下你答应的事。不贴也可以，只记一笔“已回信”。</label>
          <textarea id="sent-letter" value={letter} onChange={e => setLetter(e.target.value)} rows={4} className="field resize-y leading-relaxed" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm">{picked.size ? `会划掉 ${picked.size} 条` : '没有勾选，问题都会留着'}</span>
            <div className="flex gap-2">
              <button type="button" className="btn bg-white" onClick={() => setSending(false)}>取消</button>
              <button type="submit" className="btn bg-leaf" disabled={saving}>{saving ? '保存中…' : '确认寄出'}</button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
