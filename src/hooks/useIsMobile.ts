import { useEffect, useState } from 'react';

const QUERY = '(max-width: 767px)';

export const isMobileViewport = () =>
  typeof window !== 'undefined' && window.matchMedia(QUERY).matches;

export const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(isMobileViewport);

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return isMobile;
};
