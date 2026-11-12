import { useEffect, useState } from 'react';

export type Route =
  | { name: 'menu' }
  | { name: 'dish'; id: string }
  | { name: 'ar'; id: string };

const NAV_EVENT = 'tavola:navigate';

function parse(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const [section, id] = clean.split('/');
  if ((section === 'prato' || section === 'ar') && id) {
    return { name: section === 'prato' ? 'dish' : 'ar', id: decodeURIComponent(id) };
  }
  return { name: 'menu' };
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? { name: 'menu' } : parse(window.location.hash),
  );

  useEffect(() => {
    const sync = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return route;
}

export function navigate(path: string, replace = false): void {
  const hash = path ? `#/${path}` : '#/';
  if (replace) {
    window.history.replaceState({ tavola: true }, '', hash);
  } else {
    window.history.pushState({ tavola: true }, '', hash);
  }
  window.dispatchEvent(new Event(NAV_EVENT));
}

export function canGoBackInternal(): boolean {
  return Boolean((window.history.state as { tavola?: boolean } | null)?.tavola);
}
