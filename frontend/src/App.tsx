import { useEffect, useState } from 'react';
import Garden from './components/Garden';
import PersonPage from './components/PersonPage';

// Tiny hash router: #/ for the garden, #/people/3 for a person.
function readRoute(): number | null {
  const m = window.location.hash.match(/^#\/people\/(\d+)/);
  return m ? Number(m[1]) : null;
}

export default function App() {
  const [personId, setPersonId] = useState<number | null>(readRoute);

  useEffect(() => {
    const onHash = () => { setPersonId(readRoute()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 sm:px-12">
      {personId === null ? <Garden /> : <PersonPage id={personId} />}
    </div>
  );
}
