import { ArrowRight, Cake, MessageCircle, Moon, Send } from 'lucide-react';
import type { Garden, TodayItem } from '../api';
import Plant from './Plant';

const GROUPS: { key: string; kinds: TodayItem['kind'][]; title: string; empty: string; bg: string; icon: typeof Cake; action: string }[] = [
  { key: 'reply', kinds: ['water', 'sprout'], title: '等你回一句', empty: '没有欠着的回复，真好。', bg: 'bg-pink', icon: MessageCircle, action: '准备回信' },
  { key: 'birthday', kinds: ['birthday'], title: '快过生日', empty: '30 天内没有人过生日。', bg: 'bg-sun', icon: Cake, action: '写祝福' },
  { key: 'dormant', kinds: ['dormant'], title: '想起很久没联系的 TA', empty: '大家最近都有联系。', bg: 'bg-white', icon: Moon, action: '问候一下' },
  { key: 'waiting', kinds: ['waiting'], title: '在等 TA', empty: '没有在等的回复。', bg: 'bg-white', icon: Send, action: '看看' },
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export default function Home({ data, onAdd }: { data: Garden; onAdd: () => void }) {
  const today = new Date();
  const dateText = `${today.getMonth() + 1} 月 ${today.getDate()} 日 · 星期${'日一二三四五六'[today.getDay()]}`;
  const replyCount = data.today.filter(t => t.kind === 'water' || t.kind === 'sprout').length;

  if (data.people.length === 0) {
    return (
      <section className="sticker flex flex-col items-center gap-3 bg-white px-6 py-16 text-center">
        <p className="font-display text-3xl">置物架还是空的</p>
        <p className="text-[15px]">先放上一个你想好好联系的人。</p>
        <button type="button" className="btn bg-sun mt-2" onClick={onAdd}>放第一盆</button>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <section className="flex flex-col gap-1">
        <p className="text-[15px] font-bold">{dateText}</p>
        <h1 className="font-display text-[40px] leading-tight">
          {greeting()}，{replyCount ? `有 ${replyCount} 个人在等你回复` : '今天没有欠着的回复'}
        </h1>
      </section>

      <div className="grid gap-[18px] md:grid-cols-2">
        {GROUPS.map(g => {
          const items = data.today.filter(t => g.kinds.includes(t.kind));
          const Icon = g.icon;
          return (
            <section key={g.key} aria-label={g.title}
              className={`flex flex-col gap-3 rounded-3xl border-2 border-ink p-5 ${g.bg} ${items.length ? 'shadow-hard' : ''}`}>
              <h2 className="flex items-center gap-2 font-display text-[22px] font-normal">
                <Icon size={20} aria-hidden="true" /> {g.title}
                {items.length > 0 && <span className="chip ml-1 font-sans text-xs">{items.length}</span>}
              </h2>
              {items.length === 0 ? <p className="text-[15px]">{g.empty}</p> : (
                <ul className="flex flex-col gap-2">
                  {items.slice(0, 3).map(t => (
                    <li key={`${t.kind}-${t.person_id}`}>
                      <a href={g.key === 'reply' ? `#/shelf/${t.person_id}/reply` : `#/shelf/${t.person_id}`}
                        className="flex items-center gap-3 rounded-2xl border-[1.5px] border-ink bg-white/80 px-4 py-3 text-ink no-underline hover:bg-white">
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="flex flex-wrap items-center gap-2 text-[16px] font-black">{t.title}
                            {t.tag && <span className="chip bg-sun font-sans text-xs font-bold">{t.tag}</span>}
                          </span>
                          {t.detail && <span className="truncate text-sm">{t.detail}</span>}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold">{g.action} <ArrowRight size={16} aria-hidden="true" /></span>
                      </a>
                    </li>
                  ))}
                  {items.length > 3 && (
                    <li><a href="#/shelf" className="inline-flex items-center gap-1 text-sm font-bold text-ink">查看全部 {items.length} 个 <ArrowRight size={16} aria-hidden="true" /></a></li>
                  )}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <a href="#/shelf" className="group flex flex-wrap items-end justify-between gap-4 rounded-3xl border-[1.5px] border-ink bg-sky-deep px-6 pb-0 pt-4 text-ink no-underline">
        <span className="flex flex-col gap-1 self-center pb-4">
          <span className="font-display text-[22px]">置物架上的 {data.people.length} 盆植物</span>
          <span className="inline-flex items-center gap-1 text-sm font-bold">去看看每个人 <ArrowRight size={16} aria-hidden="true" /></span>
        </span>
        <span className="flex items-end gap-3 overflow-hidden">
          {data.people.slice(0, 8).map(p => (
            <span key={p.id} className="transition-transform group-hover:-translate-y-1" title={p.name}>
              <Plant state={p.plant_state} scale={70} />
            </span>
          ))}
        </span>
      </a>
    </div>
  );
}
