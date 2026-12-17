/**
 * LrapX Store — SPA Shell (ทุกหน้าทำงานภายใต้ route / ด้วย hash router)
 * /#/ => หน้าแรก, /#/game-ids, /#/topup, /#/profile ... เป็นต้น
 */
'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useHashRoute, navigate } from '@/lib/router';
import { useApp } from '@/lib/store';
import { api } from '@/lib/client';
import { Header, Footer } from '@/components/shell';
import { PopupOverlay } from '@/components/popup';
import { HomePage } from '@/components/home';
import { GameIdsPage, ProductListPage, ProductDetailPage } from '@/components/shop';
import { TopupHubPage, GameTopupPage, GiftPassPage } from '@/components/topup';
import { LoginPage, RegisterPage, ForgotPasswordPage } from '@/components/auth-view';
import { ProfilePage, WalletPage, DepositPage, OrdersPage } from '@/components/account';
import { AdminPage } from '@/components/admin';
import { HowToPage, ContactPage, SearchPage } from '@/components/misc';
import { Button } from '@/components/ui/button';
import { Gamepad2, Volume2, VolumeX } from 'lucide-react';

function PointerGlow() {
  const glowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' && event.buttons === 0) return;
      glow.style.left = event.clientX + 'px';
      glow.style.top = event.clientY + 'px';
      glow.style.opacity = '1';
      glow.style.transform = 'translate(-50%, -50%) scale(1)';
      if (event.pointerType === 'touch') {
        if (hideTimer) clearTimeout(hideTimer);
        if (event.buttons === 0) hideTimer = setTimeout(() => { glow.style.opacity = '0'; }, 850);
      }
    };
    const down = (event: PointerEvent) => {
      if (hideTimer) clearTimeout(hideTimer);
      glow.style.left = event.clientX + 'px';
      glow.style.top = event.clientY + 'px';
      glow.style.opacity = '1';
      glow.style.transform = 'translate(-50%, -50%) scale(.78)';
    };
    const up = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => { glow.style.opacity = '0'; }, 850);
      } else glow.style.transform = 'translate(-50%, -50%) scale(1)';
    };
    const leave = () => { glow.style.opacity = '0'; };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    window.addEventListener('pointercancel', up, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.removeEventListener('pointerleave', leave);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);
  return <div ref={glowRef} aria-hidden="true" className="lrapx-pointer-glow" />;
}

function NotFound() {
  return (
    <div className="page-enter mx-auto max-w-md px-4 py-24 text-center">
      <Gamepad2 className="mx-auto h-12 w-12 text-muted-foreground/50" />
      <h1 className="mt-4 font-display text-2xl font-bold">ไม่พบหน้าที่คุณกำลังหา</h1>
      <p className="mt-1 text-sm text-muted-foreground">ลิงก์อาจผิดพลาดหรือหน้าถูกย้ายไปแล้ว</p>
      <Button className="mt-6 btn-neon bg-gradient-to-r from-[#8f603d] to-[#c89565] text-white" onClick={() => navigate('/')}>กลับหน้าหลัก</Button>
    </div>
  );
}

function Router({ path }: { path: string }) {
  const [pathname, queryString] = path.split('?');
  const query = new URLSearchParams(queryString ?? '');
  const segments = pathname.split('/').filter(Boolean);

  // หน้าแรก
  if (segments.length === 0) return <HomePage />;

  switch (segments[0]) {
    case 'game-ids': {
      if (segments.length === 1) return <GameIdsPage />;
      // รองรับหมวดไอดีที่เพิ่มจากหลังบ้าน โดยใช้ slug ของหมวดโดยตรง
      const categorySlug = segments[1] === 'freefire' ? 'freefire-id' : segments[1] === 'roblox' ? 'roblox-id' : segments[1];
      return <ProductListPage slug={categorySlug} />;
    }
    case 'product':
      return segments[1] ? <ProductDetailPage id={segments[1]} /> : <NotFound />;
    case 'topup': {
      if (segments.length === 1) return <TopupHubPage />;
      if (segments[1] === 'gift-pass') return <GiftPassPage />;
      if (segments[1] === 'freefire') return <GameTopupPage slug="freefire-topup" />;
      if (segments[1] === 'roblox') return <GameTopupPage slug="robux" />;
      if (segments[1] === 'freefire-topup' || segments[1] === 'roblox-topup' || segments[1] === 'robux') return <GameTopupPage slug={segments[1]} />;
      return <NotFound />;
    }
    case 'login':
      return <LoginPage />;
    case 'register':
      return <RegisterPage />;
    case 'forgot':
      return <ForgotPasswordPage />;
    case 'profile':
      return <ProfilePage />;
    case 'wallet':
      return <WalletPage />;
    case 'deposit':
      return <DepositPage />;
    case 'orders':
      return <OrdersPage />;
    case 'admin':
      return <AdminPage />;
    case 'how-to':
      return <HowToPage />;
    case 'contact':
      return <ContactPage />;
    case 'search':
      return <SearchPage initialQuery={query.get('q') ?? ''} />;
    default:
      return <NotFound />;
  }
}

export default function App() {
  const path = useHashRoute();
  const { refresh, setSidebarOpen } = useApp();
  const [loaderSettings, setLoaderSettings] = useState<Record<string, string>>({});
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [loaderLogoVersion, setLoaderLogoVersion] = useState(0);
  const [minimumLoaderElapsed, setMinimumLoaderElapsed] = useState(false);
  const [typedLoaderUrl, setTypedLoaderUrl] = useState('');
  const [loaderCopied, setLoaderCopied] = useState(false);
  const [enteredWebsite, setEnteredWebsite] = useState(false);
  const [leavingLoader, setLeavingLoader] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(true);
  const musicVideoId = (() => {
    const value = (loaderSettings.loader_music_youtube_url || 'https://youtu.be/TbjWsRQ6Hwk').trim();
    try {
      const url = new URL(value);
      if (url.hostname === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || '';
      if (url.hostname.endsWith('youtube.com') || url.hostname.endsWith('youtube-nocookie.com')) return url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] || '';
    } catch {}
    return '';
  })();

  // แสดงหน้าโหลดอย่างน้อย 1.2 วินาที เพื่อให้ภาพที่ตั้งค่าไว้แสดงผลจริง ไม่หายไปทันทีหลัง API ตอบกลับ
  useEffect(() => {
    const timer = window.setTimeout(() => setMinimumLoaderElapsed(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // พิมพ์ URL ทีละตัว รอ 3 วินาที แล้วลบทีละตัว วนซ้ำ
  useEffect(() => {
    const url = 'www.lrapxstore.vercel.com';
    let index = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (!deleting) {
        index += 1;
        setTypedLoaderUrl(url.slice(0, index));
        if (index >= url.length) {
          deleting = true;
          timer = setTimeout(tick, 3000);
        } else {
          timer = setTimeout(tick, 105);
        }
      } else {
        index -= 1;
        setTypedLoaderUrl(url.slice(0, index));
        if (index <= 0) {
          deleting = false;
          timer = setTimeout(tick, 450);
        } else {
          timer = setTimeout(tick, 65);
        }
      }
    };
    timer = setTimeout(tick, 500);
    return () => clearTimeout(timer);
  }, []);

  function enterWebsite() {
    if (leavingLoader || enteredWebsite) return;
    setLeavingLoader(true);
    window.setTimeout(() => setEnteredWebsite(true), 750);
  }

  async function copyLoaderUrl() {
    try {
      await navigator.clipboard.writeText('https://www.lrapxstore.vercel.com');
      setLoaderCopied(true);
      window.setTimeout(() => setLoaderCopied(false), 1800);
    } catch {
      const input = document.createElement('textarea');
      input.value = 'https://www.lrapxstore.vercel.com';
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
      setLoaderCopied(true);
      window.setTimeout(() => setLoaderCopied(false), 1800);
    }
  }

  useEffect(() => {
    api<{ settings: Record<string, string> }>('/api/data/settings', { silent: true })
      .then((d) => {
        setLoaderSettings(d.settings);
        // เปลี่ยน query ทุกครั้งที่โหลดหน้า เพื่อไม่ให้ CDN/เบราว์เซอร์แสดงไฟล์โลโก้เก่าที่ URL เดิม
        setLoaderLogoVersion(Date.now());
      })
      .catch(() => {})
      .finally(() => setSettingsLoaded(true));
  }, []);
  // true เฉพาะหลัง hydration บน client — ใช้กัน SSR/client render ไม่ตรงกัน
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  useEffect(() => {
    refresh();
  }, [refresh, path]); // รีเฟรชทุกครั้งที่เปลี่ยนหน้า — ยอดกระเป๋า/สถานะที่เพิ่งอนุมัติหลังบ้านจะอัปเดตทันที

  // ปิด sidebar เมื่อเปลี่ยนหน้า
  useEffect(() => {
    setSidebarOpen(false);
  }, [path, setSidebarOpen]);

  // ป้องกัน hydration mismatch: SSR เรนเดอร์ skeleton เดียวกับ client เฟรมแรก
  const loaderLogo = loaderSettings.loader_logo || loaderSettings.store_logo || "/images/logo.png";
  const withLoaderCacheBuster = (src: string) => {
    if (!src || src.startsWith('data:') || src.startsWith('blob:')) return src;
    const hashIndex = src.indexOf('#');
    const base = hashIndex >= 0 ? src.slice(0, hashIndex) : src;
    const hash = hashIndex >= 0 ? src.slice(hashIndex) : '';
    return `${base}${base.includes('?') ? '&' : '?'}v=${loaderLogoVersion}${hash}`;
  };
  const loaderLogoSrc = withLoaderCacheBuster(loaderLogo);
  if (!mounted || !settingsLoaded || !minimumLoaderElapsed || !enteredWebsite) {
    return (
      <div className={`store-welcome store-entry w-full text-white transition-opacity duration-700 ease-in-out ${leavingLoader ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        <button
          type="button"
          onClick={() => setMusicPlaying((playing) => !playing)}
          aria-label={musicPlaying ? "ปิดเพลง" : "เปิดเพลง"}
          title={musicPlaying ? "ปิดเพลง" : "เปิดเพลง"}
          className="fixed right-4 top-4 z-[10000] inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-lg transition hover:border-[#c89565] hover:text-[#c89565] active:scale-95"
        >
          {musicPlaying ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>

        <div className="store-welcome-stars" aria-hidden="true" />
        <div className="store-entry-brand">
          <img src={loaderLogoSrc} alt="" className="store-entry-logo" />
          <span>LRAPX STORE</span>
        </div>
        <div className="store-welcome-content">
          <p className="store-welcome-eyebrow"><span /> YOUR GAMING STORE <span /></p>
          <h1 className="store-welcome-title"><span>LRAPX</span><span>STORE</span></h1>
          <p className="store-welcome-badge"><i aria-hidden="true" /> LRAPX STORE · GAME ID &amp; TOP UP</p>
          <p className="store-welcome-description">ยินดีต้อนรับสู่ <strong>LRAPX STORE</strong><br />ไอดีเกมและบริการเติมเกม ครบในร้านเดียว</p>
          <div className="store-welcome-actions">
            <button type="button" onClick={enterWebsite}>เข้าสู่เว็บไซต์ <span aria-hidden="true">→</span></button>
          </div>
          <button type="button" onClick={copyLoaderUrl} aria-label="คัดลอกที่อยู่เว็บไซต์" className="store-entry-url">
            {typedLoaderUrl}<span aria-hidden="true">|</span>{loaderCopied && <span> คัดลอกแล้ว!</span>}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen flex-col">
      <PointerGlow />
      <Header currentPath={path.split('?')[0]} />
      <main className={`flex-1 ${path.split('?')[0].startsWith('/admin') ? '' : 'store-main'}`}>
        <Router path={path} />
      </main>
      <Footer />
      {/* หน้าต่างย่อย (popup): สมัคร/เข้าสู่ระบบ/โปรไฟล์/กระเป๋าเงิน/เติมเงิน/ประวัติ */}
      <PopupOverlay />
      {musicPlaying && musicVideoId && (
        <iframe
          title="LrapX Store background music"
          src={`https://www.youtube-nocookie.com/embed/${musicVideoId}?autoplay=1&playsinline=1&controls=0&rel=0&modestbranding=1`}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          className="pointer-events-none fixed -left-[1000px] bottom-0 h-[200px] w-[200px] opacity-0"
          tabIndex={-1}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => setMusicPlaying((playing) => !playing)}
        aria-label={musicPlaying ? "ปิดเพลง" : "เปิดเพลง"}
        title={musicPlaying ? "ปิดเพลง" : "เปิดเพลง"}
        className="fixed bottom-4 left-4 z-[10000] inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white shadow-lg backdrop-blur-md transition hover:border-[#c89565]/70 hover:text-[#c89565] active:scale-95"
      >
        {musicPlaying ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
      </button>
    </div>
  );
}
