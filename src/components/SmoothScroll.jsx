import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const LenisContext = createContext(null);

export function useLenis() {
  return useContext(LenisContext);
}

/* Lenis momentum for mouse wheels. Touch screens keep native scrolling, which runs off the main thread and is smoother. */
export function SmoothScrollProvider({ children }) {
  const [lenis, setLenis] = useState(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) return undefined;
    const instance = new Lenis({ lerp: 0.08, smoothWheel: true, autoRaf: true, allowNestedScroll: true, anchors: { offset: -150 } });
    setLenis(instance);
    return () => {
      instance.destroy();
      setLenis(null);
    };
  }, []);

  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname, lenis]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
