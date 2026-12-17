import { useEffect, useState } from 'react';

const read = () => {
  const [page = '', param = ''] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { page: page || 'dashboard', param };
};

export const navigate = (path) => {
  window.location.hash = `/${path}`;
};

export function useHashRoute() {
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
