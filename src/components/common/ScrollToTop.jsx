import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Intentionally do not return a cleanup value from this effect.
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
