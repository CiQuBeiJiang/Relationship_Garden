import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { getGarden, type Garden } from './api';
import Home from './components/Home';
import Shelf from './components/Shelf';
import AddPersonDialog from './components/AddPersonDialog';
import PasteDialog from './components/PasteDialog';

type Route = { page: 'home' } | { page: 'shelf'; personId: number | null; reply?: boolean };

// Hash router: #/ (today), #/shelf, #/shelf/3 (shelf with a person open), #/shelf/3/reply (preparing a reply).
function readRoute(): Route {
  const h = window.location.hash;
  const m = h.match(/^#\/(?:shelf|people)\/(\d+)(\/reply)?/);
  if (m) return { page: 'shelf', personId: Number(m[1]), reply: Boolean(m[2]) };
  if (h.startsWith('#/shelf')) return { page: 'shelf', personId: null };
  return { page: 'home' };
}

const openPerson = (id: number) => { window.location.hash = `#/shelf/${id}`; };

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [data, setData] = useState<Garden | null>(null);
  const [error, setError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pasting, setPasting] = useState(false);

  const load = useCallback(() => {
    getGarden().then(d => { setData(d); setError(false); }).catch(() => setError(true));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const tab = (href: string, label: string, active: boolean) => (
    <a href={href} aria-current={active ? 'page' : undefined}
      className={`rounded-full border-2 border-ink px-5 py-2 text-[15px] font-bold no-underline ${active ? 'bg-ink text-white' : 'bg-white text-ink'}`}>
      {label}
    </a>
  );

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-7 px-5 py-8 sm:px-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5">
          <span className="font-display text-[34px] leading-none">关系园丁</span>
          <nav aria-label="页面" className="flex gap-2">
            {tab('#/', '今天', route.page === 'home')}
            {tab('#/shelf', '置物架', route.page === 'shelf')}
          </nav>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn bg-white" onClick={() => setAdding(true)}>
            <Plus size={18} strokeWidth={3} aria-hidden="true" /> 联系人
          </button>
          <button type="button" className="btn bg-sun" onClick={() => setPasting(true)} disabled={!data?.people.length}>
            <Plus size={18} strokeWidth={3} aria-hidden="true" /> 粘贴消息，让 AI 整理
          </button>
        </div>
      </header>

      {error && (
        <div className="sticker bg-white p-6">
          <p className="font-bold">连不上后端。</p>
          <p className="mt-1 text-sm">先在 backend 目录运行 <code className="font-mono">uvicorn main:app --reload</code>，再刷新这个页面。</p>
        </div>
      )}

      {data && route.page === 'home' && <Home data={data} onAdd={() => setAdding(true)} />}
      {data && route.page === 'shelf' && <Shelf data={data} personId={route.personId} reply={route.reply ?? false} onChanged={load} onAdd={() => setAdding(true)} />}

      {data && !data.ai_available && (
        <p className="text-sm"><span className="chip bg-sun">AI 未配置：粘贴的内容会保存，但不会自动整理</span></p>
      )}

      <AddPersonDialog open={adding} onClose={() => setAdding(false)}
        onCreated={id => { setAdding(false); load(); openPerson(id); }} />
      <PasteDialog open={pasting} people={data?.people ?? []} onClose={() => setPasting(false)}
        onSaved={id => { setPasting(false); load(); openPerson(id); }} />
    </div>
  );
}
