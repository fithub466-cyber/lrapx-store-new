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

export function navigate(to: string) {
  const current = window.location.hash.replace(/^#/, '') || '/';
  if (current === to) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const changeRoute = () => {
    window.location.hash = to;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // ใช้ View Transitions API ให้หน้าเดิมค่อย ๆ จาง แล้วหน้าใหม่ค่อย ๆ ปรากฏ
  if (typeof document !== 'undefined' && 'startViewTransition' in document) {
    (document as Document & { startViewTransition: (callback: () => void) => unknown })
      .startViewTransition(changeRoute);
  } else {
    changeRoute();
  }
}


