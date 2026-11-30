/** Hash-based router — ทุกหน้าทำงานภายใต้ route / เดียว ใช้ #/... สำหรับ navigation */
import { useEffect, useState } from 'react';

export function useHashRoute() {
  const [path, setPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return window.location.hash.replace(/^#/, '') || '/';
  });

  useEffect(() => {
    const onChange = () => {
      setPath(window.location.hash.replace(/^#/, '') || '/');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return path;
}

let navigationTimer: ReturnType<typeof setTimeout> | undefined;

export function navigate(to: string) {
  const current = window.location.hash.replace(/^#/, '') || '/';
  if (current === to) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (navigationTimer) clearTimeout(navigationTimer);

  // ใช้ CSS cross-fade ที่รองรับทั้ง Chrome Android และ WebView
  const root = document.documentElement;
  root.classList.add('lrapx-route-leaving');

  navigationTimer = window.setTimeout(() => {
    window.location.hash = to;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    // รอให้ React แสดงเนื้อหาหน้าใหม่ก่อนเริ่ม fade-in
    navigationTimer = window.setTimeout(() => {
      root.classList.remove('lrapx-route-leaving');
      navigationTimer = undefined;
    }, 60);
  }, 260);
}
