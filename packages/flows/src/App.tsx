import { useEffect, useState } from 'react';
import { StartPage } from './shared/StartPage';
import { lookById } from './looks/registry';

// Hash routing: "#/" is the start page, "#/gpt", "#/grok-bot" and "#/muse" open a look.
function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? '';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function App() {
  const route = useHashRoute();
  if (!route) return <StartPage />;
  const look = lookById(route);
  if (!look) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-sm">
        <p>There is no look called “{route}”.</p>
        <a href="#/" className="underline">
          Back to all looks
        </a>
      </main>
    );
  }
  const Look = look.Component;
  return <Look lang="en" />;
}
