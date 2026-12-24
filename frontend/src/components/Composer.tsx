import { useState } from 'react';
import { addEntry, type Direction } from '../api';

const MODES: { value: Direction; label: string; hint: string }[] = [
  { value: 'in', label: 'TA 发来的', hint: '把对方的信或消息粘贴进来。AI 会记下近况、TA 问你的问题和可以聊的话题。' },
  { value: 'out', label: '我写出的', hint: '粘贴你寄出的信，或者留空直接记一笔"已回复"。想勾掉这封信回答了的问题，用上面的「准备回信」。' },
  { value: 'note', label: '随手记一句', hint: '见面、打电话之后写一句话就好，比如"她下个月搬去上海"。' },
];

interface Props {
  personId: number;
  name: string;
  onSaved: (aiUsed: boolean) => void;
}

export default function Composer({ personId, name, onSaved }: Props) {
  const [mode, setMode] = useState<Direction>('in');
  const [text, setText] = useState('');
  const [keep, setKeep] = useState(false);
  const [saving, setSaving] = useState(false);
  const hint = MODES.find(m => m.value === mode)!.hint;
  const canSave = mode === 'out' || text.trim().length > 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      const res = await addEntry(personId, { direction: mode, text, keep_original: keep });
      setText('');
      onSaved(res.ai_used);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-3 rounded-3xl border-2 border-dashed border-ink p-5" aria-label="记录一次往来">
      <div role="radiogroup" aria-label="这是谁写的" className="flex flex-wrap gap-2">
        {MODES.map(m => (
          <label key={m.value}
            className={`cursor-pointer rounded-full border-2 border-ink px-4 py-1.5 text-sm font-bold has-[:focus-visible]:outline-3 ${mode === m.value ? 'bg-ink text-white' : 'bg-white'}`}>
            <input type="radio" name="direction" value={m.value} checked={mode === m.value}
              onChange={() => setMode(m.value)} className="sr-only" />
            {m.label}
          </label>
        ))}
      </div>
      <p className="text-sm">{hint}</p>
      <label className="sr-only" htmlFor="composer-text">内容</label>
      <textarea id="composer-text" value={text} onChange={e => setText(e.target.value)} rows={5}
        placeholder={mode === 'in' ? `粘贴 ${name} 的来信…` : mode === 'out' ? '（可选）粘贴你写的信' : '写一句话…'}
        className="field resize-y leading-relaxed" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
          <legend className="sr-only">保存什么</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="keep" checked={!keep} onChange={() => setKeep(false)} className="h-4 w-4 accent-ink" />
            只保存整理后的内容
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="keep" checked={keep} onChange={() => setKeep(true)} className="h-4 w-4 accent-ink" />
            同时保存原文
          </label>
        </fieldset>
        <button type="submit" className="btn bg-leaf" disabled={!canSave || saving}>
          {saving ? '正在整理…' : mode === 'out' && !text.trim() ? '记一笔：已回复' : mode === 'in' ? '让 AI 整理' : '收进花园'}
        </button>
      </div>
    </form>
  );
}
