'use client';

import { useEffect, useMemo, useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowUpRight, Bell, Check, ChevronDown, Command, ExternalLink, Gauge, Keyboard,
  LayoutGrid, PanelLeftClose, PanelLeftOpen, Palette, Search, SearchCode, ShieldCheck, Sparkles, Store, X,
} from 'lucide-react';
import { navigate } from '@/lib/router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { CountBadge } from './ui';

export type AdminNavItem = {
  value: string;
  label: string;
  group: string;
  icon: LucideIcon;
  count?: number;
};

type AdminPreferences = {
  accent: 'plasma' | 'bronze' | 'ice' | 'violet' | 'mint';
  density: 'comfortable' | 'compact';
  motion: boolean;
  collapsed: boolean;
  glow: boolean;
};

const DEFAULT_PREFERENCES: AdminPreferences = {
  accent: 'plasma', density: 'comfortable', motion: true, collapsed: false, glow: true,
};

const ACCENTS: { id: AdminPreferences['accent']; label: string; color: string; description: string }[] = [
  { id: 'plasma', label: 'Plasma', color: '#c47aff', description: 'Synthwave · ม่วงนีออนเข้ากับหน้าร้าน' },
  { id: 'bronze', label: 'Bronze', color: '#d9aa70', description: 'ทองแดง · เอกลักษณ์ LrapX' },
  { id: 'ice', label: 'Arctic', color: '#62d9e8', description: 'ฟ้าเย็น · คมชัด' },
  { id: 'violet', label: 'Nebula', color: '#b79bff', description: 'ม่วง · ลึกลับ' },
  { id: 'mint', label: 'Mint', color: '#69d9a5', description: 'เขียวมิ้นต์ · สบายตา' },
];

const GROUPS = ['หน้าหลัก', 'การขาย', 'แคตตาล็อก', 'ดูแลลูกค้า', 'ระบบ'];
const PREFS_KEY = 'lrapx-admin-preferences-v2';

export function AdminWorkspace({
  sections,
  renderActive,
}: {
  sections: AdminNavItem[];
  renderActive: (activeTab: string, setActive: (tab: string) => void) => ReactNode;
}) {
  const [active, setActive] = useState('overview');
  const [preferences, setPreferences] = useState<AdminPreferences>(DEFAULT_PREFERENCES);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(PREFS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<AdminPreferences>;
          setPreferences({ ...DEFAULT_PREFERENCES, ...parsed });
          setCollapsed(Boolean(parsed.collapsed));
        }
      } catch { /* หาก storage เสีย ใช้ค่าตั้งต้น */ }
      setPreferencesReady(true);
    });
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...preferences, collapsed })); } catch { /* storage เต็ม/ปิดอยู่ */ }
  }, [preferences, collapsed, preferencesReady]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === 'Escape') {
        setCommandOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const current = sections.find((section) => section.value === active) ?? sections[0];
  const filteredSections = useMemo(() => {
    const query = commandQuery.trim().toLocaleLowerCase();
    return sections.filter((section) => !query || `${section.label} ${section.group}`.toLocaleLowerCase().includes(query));
  }, [sections, commandQuery]);
  const openSection = (tab: string) => {
    setActive(tab);
    setCommandOpen(false);
    setCommandQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const style = {
    '--admin-accent': ACCENTS.find((accent) => accent.id === preferences.accent)?.color ?? '#c47aff',
  } as CSSProperties;

  const taskCount = sections.filter((section) => ['orders', 'deposits', 'reviews'].includes(section.value)).reduce((sum, section) => sum + (section.count ?? 0), 0);

  const renderNavigation = (mobile = false) => GROUPS.map((group) => {
    const items = sections.filter((section) => section.group === group);
    if (!items.length) return null;
    return (
      <div key={group} className={mobile ? 'admin-mobile-group' : 'admin-nav-group'}>
        {!mobile && <p className="admin-nav-caption">{group}</p>}
        {items.map(({ value, label, icon: Icon, count }) => (
          <button
            key={value}
            type="button"
            onClick={() => openSection(value)}
            aria-current={active === value ? 'page' : undefined}
            title={collapsed && !mobile ? label : undefined}
            className={`admin-side-link ${active === value ? 'is-active' : ''} ${mobile ? 'admin-side-link-mobile' : ''} ${collapsed && !mobile ? 'is-collapsed' : ''}`}
          >
            <Icon className="h-[17px] w-[17px] shrink-0" />
            {(!collapsed || mobile) && <span className="min-w-0 flex-1 truncate">{label}</span>}
            {(!collapsed || mobile) && count ? <CountBadge count={count} tone={value === 'deposits' ? 'amber' : value === 'orders' ? 'gold' : 'rose'} /> : null}
            {collapsed && !mobile && count ? <span className="admin-nav-dot" /> : null}
          </button>
        ))}
      </div>
    );
  });

  return (
    <div className={`lrapx-admin admin-workspace ${preferences.density === 'compact' ? 'admin-density-compact' : ''} ${preferences.motion ? '' : 'admin-no-motion'} ${preferences.glow ? '' : 'admin-no-glow'} ${collapsed ? 'admin-sidebar-collapsed' : ''}`} style={style}>
      <div className="admin-atmosphere" aria-hidden="true"><span /><span /><span /></div>
      <aside className="admin-sidebar hidden lg:flex">
        <div className="admin-brand-row">
          <button type="button" className="admin-brand" onClick={() => openSection('overview')} aria-label="LrapX Store หน้าภาพรวม">
            <span className="admin-brand-mark"><Store className="h-[19px] w-[19px]" /></span>
            {!collapsed && <span className="min-w-0 text-left"><span className="block truncate font-display text-sm font-bold tracking-wide">LRAPX <span className="text-[var(--admin-accent)]">STORE</span></span><span className="block text-[9px] font-medium tracking-[.17em] text-muted-foreground">MERCHANT STUDIO</span></span>}
          </button>
          <button type="button" className="admin-collapse-btn" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'ขยายเมนู' : 'ย่อเมนู'} title={collapsed ? 'ขยายเมนู' : 'ย่อเมนู'}>
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {!collapsed && <div className="admin-shop-status"><span className="admin-live-dot" /><span className="min-w-0 flex-1"><b>ร้านพร้อมให้บริการ</b><small>ระบบออนไลน์ · เชื่อมต่อแล้ว</small></span><span className="admin-status-menu"><ChevronDown className="h-3 w-3" /></span></div>}
        <nav className="admin-side-nav">{renderNavigation()}</nav>

        <div className="admin-sidebar-bottom">
          <button type="button" className={`admin-preferences-shortcut ${collapsed ? 'justify-center' : ''}`} onClick={() => setSettingsOpen(true)} title="ปรับแต่งหน้าหลังบ้าน">
            <span className="admin-preferences-icon"><Palette className="h-4 w-4" /></span>
            {!collapsed && <span className="min-w-0 flex-1 text-left"><b>ปรับแต่งสตูดิโอ</b><small>สี · เอฟเฟกต์ · ความหนาแน่น</small></span>}
            {!collapsed && <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />}
          </button>
          {!collapsed && <div className="admin-operator-card"><span className="admin-operator-avatar"><ShieldCheck className="h-4 w-4" /></span><span className="min-w-0 flex-1"><b>Store operator</b><small>สิทธิ์ผู้ดูแลระบบ</small></span><span className="admin-online-pill" title="online" /></div>}
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <div className="admin-breadcrumb"><span>LRAPX</span><span className="admin-breadcrumb-slash">/</span><span>CONTROL ROOM</span></div>
            <div className="flex items-center gap-2">
              <h1 className="admin-current-title">{current?.label ?? 'ภาพรวม'}</h1>
              <span className="admin-section-tag">{current?.group}</span>
            </div>
          </div>
          <div className="admin-topbar-actions">
            <button type="button" className="admin-command-trigger" onClick={() => setCommandOpen(true)} aria-label="ค้นหาเมนูและคำสั่ง">
              <Search className="h-4 w-4" /><span>ค้นหาเมนู...</span><kbd><Command className="h-3 w-3" /> K</kbd>
            </button>
            <button type="button" className={`admin-icon-button ${taskCount > 0 ? 'has-notification' : ''}`} onClick={() => setNotificationsOpen(true)} aria-label={`แจ้งเตือนงาน ${taskCount} รายการ`}>
              <Bell className="h-[17px] w-[17px]" />{taskCount > 0 && <span className="admin-notification-ping" />}
            </button>
            <span className="admin-topbar-divider" />
            <button type="button" className="admin-profile-pill" onClick={() => setSettingsOpen(true)}>
              <span className="admin-profile-avatar"><ShieldCheck className="h-4 w-4" /></span>
              <span className="hidden text-left sm:block"><b>ผู้ดูแลร้าน</b><small>Administrator</small></span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" />
            </button>
            <Button variant="outline" size="sm" className="admin-store-link hidden md:inline-flex" onClick={() => navigate('/')}><ExternalLink className="mr-1.5 h-3.5 w-3.5" /> หน้าร้าน</Button>
          </div>
        </header>

        <div className="admin-mobile-nav lg:hidden"><nav>{renderNavigation(true)}</nav></div>
        <section className="admin-page-content">
          <div className="admin-page-heading">
            <div><div className="admin-page-overline"><span className="admin-live-dot" /> MERCHANT WORKSPACE <span className="admin-overline-divider">·</span> {current?.group}</div><h2>{current?.label}</h2><p>จัดการร้านค้าและติดตามการดำเนินงานได้จากที่เดียว</p></div>
            <div className="admin-heading-tools">
              <span className="admin-secure-label"><ShieldCheck className="h-3.5 w-3.5" /> Secure session</span>
              <button type="button" className="admin-customize-btn" onClick={() => setSettingsOpen(true)}><Sparkles className="h-3.5 w-3.5" /> ปรับแต่ง</button>
            </div>
          </div>
          <div key={active} className="admin-page-transition">{renderActive(active, openSection)}</div>
        </section>
        <footer className="admin-footer"><span>LRAPX MERCHANT STUDIO <span>·</span> PRIVATE WORKSPACE</span><span><span className="admin-live-dot" /> ALL SYSTEMS OPERATIONAL</span></footer>
      </main>

      <Dialog open={commandOpen} onOpenChange={(open) => { setCommandOpen(open); if (!open) setCommandQuery(''); }}>
        <DialogContent className="admin-command-dialog sm:max-w-xl">
          <DialogHeader className="sr-only"><DialogTitle>ค้นหาเมนูหลังบ้าน</DialogTitle><DialogDescription>ค้นหาและไปยังหน้าจัดการอย่างรวดเร็ว</DialogDescription></DialogHeader>
          <div className="admin-command-input-wrap"><SearchCode className="h-5 w-5 text-[var(--admin-accent)]" /><Input autoFocus value={commandQuery} onChange={(event) => setCommandQuery(event.target.value)} placeholder="พิมพ์ชื่อเมนูหรือส่วนที่ต้องการ..." className="admin-command-input" /><kbd>ESC</kbd></div>
          <div className="admin-command-results">
            <p className="admin-command-caption">เมนูจัดการ</p>
            {filteredSections.length ? filteredSections.map(({ value, label, group, icon: Icon, count }) => (
              <button type="button" key={value} onClick={() => openSection(value)} className={`admin-command-item ${active === value ? 'is-current' : ''}`}>
                <span className="admin-command-icon"><Icon className="h-4 w-4" /></span><span className="min-w-0 flex-1 text-left"><b>{label}</b><small>{group}</small></span>{count ? <CountBadge count={count} /> : null}<ArrowUpRight className="h-4 w-4 opacity-45" />
              </button>
            )) : <p className="px-3 py-8 text-center text-sm text-muted-foreground">ไม่พบเมนูที่ตรงกัน</p>}
          </div>
          <div className="admin-command-footer"><span><Keyboard className="mr-1 inline h-3 w-3" /> กด <kbd>⌘ K</kbd> เพื่อเปิดได้ทุกเมื่อ</span><span>LRAPX SEARCH</span></div>
        </DialogContent>
      </Dialog>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="admin-preferences-dialog sm:max-w-xl">
          <DialogHeader>
            <div className="admin-settings-title-icon"><Palette className="h-5 w-5" /></div>
            <DialogTitle className="font-display text-xl">ปรับแต่งสตูดิโอ</DialogTitle>
            <DialogDescription>จัดหน้าหลังบ้านให้เข้ากับจังหวะการทำงานของคุณ · บันทึกการตั้งค่าไว้ในอุปกรณ์นี้</DialogDescription>
          </DialogHeader>
          <div className="admin-preferences-content">
            <div className="admin-preference-block"><div className="admin-preference-heading"><span><b>โทนสีของพื้นที่จัดการ</b><small>เลือกสีแสงนำสายตาและจุดเน้น</small></span><span className="admin-accent-preview" style={{ backgroundColor: style['--admin-accent'] as string }} /></div>
              <div className="admin-accent-options">{ACCENTS.map((accent) => <button key={accent.id} type="button" onClick={() => setPreferences((value) => ({ ...value, accent: accent.id }))} className={`admin-accent-option ${preferences.accent === accent.id ? 'selected' : ''}`}><span className="admin-accent-swatch" style={{ backgroundColor: accent.color, boxShadow: `0 0 15px ${accent.color}44` }}>{preferences.accent === accent.id && <Check className="h-3.5 w-3.5 text-black" />}</span><span><b>{accent.label}</b><small>{accent.description}</small></span></button>)}</div>
            </div>
            <div className="admin-preference-block"><div className="admin-preference-heading"><span><b>ความหนาแน่นของหน้าจอ</b><small>เลือกพื้นที่หายใจหรือแสดงข้อมูลให้มากขึ้น</small></span></div>
              <div className="admin-density-options">{([{ id: 'comfortable', label: 'Comfort', icon: LayoutGrid, hint: 'โปร่ง อ่านง่าย' }, { id: 'compact', label: 'Compact', icon: Gauge, hint: 'กระชับ เห็นข้อมูลมาก' }] as const).map(({ id, label, icon: Icon, hint }) => <button type="button" key={id} onClick={() => setPreferences((value) => ({ ...value, density: id }))} className={`admin-density-option ${preferences.density === id ? 'selected' : ''}`}><Icon className="h-4 w-4" /><span><b>{label}</b><small>{hint}</small></span>{preferences.density === id && <Check className="ml-auto h-4 w-4 text-[var(--admin-accent)]" />}</button>)}</div>
            </div>
            <div className="admin-preference-toggles">
              <PreferenceToggle id="admin-motion" label="Motion effects" hint="การเคลื่อนไหวตอนเปลี่ยนหน้าและ hover" checked={preferences.motion} onCheckedChange={(motion) => setPreferences((value) => ({ ...value, motion }))} />
              <PreferenceToggle id="admin-glow" label="Ambient glow" hint="แสงเรืองและพื้นหลังแบบ atmospheric" checked={preferences.glow} onCheckedChange={(glow) => setPreferences((value) => ({ ...value, glow }))} />
            </div>
          </div>
          <div className="admin-preference-footer"><span><ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-[var(--admin-accent)]" /> ตั้งค่าเฉพาะเบราว์เซอร์นี้ ไม่กระทบหน้าร้าน</span><Button onClick={() => setSettingsOpen(false)}>เรียบร้อย</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <DialogContent className="admin-notifications-dialog sm:max-w-md">
          <DialogHeader><DialogTitle className="font-display">ศูนย์แจ้งเตือนงาน</DialogTitle><DialogDescription>{taskCount ? `มี ${taskCount} งานที่อาจต้องตรวจสอบ` : 'ขณะนี้ไม่มีงานด่วน ทุกอย่างเรียบร้อยดี'}</DialogDescription></DialogHeader>
          <div className="admin-notification-list">{sections.filter((section) => (section.count ?? 0) > 0).map(({ value, label, count, icon: Icon }) => <button key={value} type="button" onClick={() => { openSection(value); setNotificationsOpen(false); }} className="admin-notification-item"><span className="admin-notification-icon"><Icon className="h-4 w-4" /></span><span className="flex-1 text-left"><b>{label}</b><small>มีรายการรอดำเนินการในระบบ</small></span><CountBadge count={count ?? 0} /><ArrowUpRight className="h-4 w-4 text-muted-foreground" /></button>)}{!taskCount && <div className="admin-notification-clear"><span><Check className="h-4 w-4" /></span><b>Inbox zero</b><small>งานที่ต้องทำจะปรากฏที่นี่</small></div>}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PreferenceToggle({ id, label, hint, checked, onCheckedChange }: { id: string; label: string; hint: string; checked: boolean; onCheckedChange: (value: boolean) => void }) {
  return <div className="admin-preference-toggle"><div><Label htmlFor={id} className="font-medium">{label}</Label><p>{hint}</p></div><Switch id={id} checked={checked} onCheckedChange={onCheckedChange} /></div>;
}
