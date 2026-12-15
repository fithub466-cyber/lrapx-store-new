'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, AlertTriangle, CalendarDays,
  CheckCircle2, CircleDollarSign, Clock3, Flame, LayoutDashboard, Package,
  ReceiptText, RefreshCw, Settings2, Sparkles, TrendingUp, Users, Wallet,
} from 'lucide-react';
import { api, type AdminStats, type Order, type Deposit } from '@/lib/client';
import { formatTHB, formatDateTime, ORDER_STATUS } from '@/lib/format';
import { StatusBadge, DepositBadge } from '@/components/shared';
import { AdminCard, AdminCardHeader, CountBadge } from './ui';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type OverviewData = {
  stats: AdminStats;
  recentOrders: (Order & { user?: { username: string } })[];
  pendingDeposits: (Deposit & { user?: { username: string } })[];
  topProducts: { id: string; code: string; title: string; price: number; soldCount: number; status: string }[];
  lowStockProducts: { id: string; code: string; title: string; stock: number }[];
};

type DashboardWidget = 'kpis' | 'tasks' | 'sales' | 'statuses' | 'bestsellers' | 'stock' | 'deposits' | 'orders';
const WIDGETS: { id: DashboardWidget; label: string; help: string }[] = [
  { id: 'kpis', label: 'ตัวเลขสำคัญ', help: 'ยอดขาย · คำสั่งซื้อ · สมาชิก' },
  { id: 'tasks', label: 'งานที่ต้องทำ', help: 'รายการที่รอตรวจสอบและงานเร่งด่วน' },
  { id: 'sales', label: 'กราฟยอดขาย', help: 'ภาพรวม 7 วันล่าสุด' },
  { id: 'statuses', label: 'สถานะคำสั่งซื้อ', help: 'จำนวนออเดอร์ตามสถานะ' },
  { id: 'bestsellers', label: 'สินค้าขายดี', help: 'สินค้าที่มียอดขายสูงสุด' },
  { id: 'stock', label: 'สต็อกใกล้หมด', help: 'แจ้งเตือนบัญชีเกมที่เหลือน้อย' },
  { id: 'deposits', label: 'เติมเงินรอตรวจ', help: 'รายการคำขอล่าสุด' },
  { id: 'orders', label: 'คำสั่งซื้อล่าสุด', help: 'รายการสั่งซื้อล่าสุดจากระบบ' },
];
const DEFAULT_WIDGETS: DashboardWidget[] = WIDGETS.map((widget) => widget.id);
const WIDGET_KEY = 'lrapx-admin-dashboard-widgets-v1';

export function OverviewTab({ goTab }: { goTab: (tab: string) => void }) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState<DashboardWidget[]>(DEFAULT_WIDGETS);
  const [dateLabel, setDateLabel] = useState('');

  const load = () => {
    setLoading(true);
    api<OverviewData>('/api/admin/stats', { silent: true })
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    queueMicrotask(load);
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(WIDGET_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as DashboardWidget[];
          setVisibleWidgets(DEFAULT_WIDGETS.filter((widget) => parsed.includes(widget)));
        }
      } catch { /* ใช้ widget ตั้งต้น */ }
      setDateLabel(new Intl.DateTimeFormat('th-TH', { dateStyle: 'full' }).format(new Date()));
    });
  }, []);

  const updateWidgets = (widget: DashboardWidget, checked: boolean) => {
    setVisibleWidgets((current) => {
      const next = checked ? [...current, widget] : current.filter((item) => item !== widget);
      try { localStorage.setItem(WIDGET_KEY, JSON.stringify(next)); } catch { /* storage ปิดอยู่ */ }
      return next;
    });
  };
  const visible = (widget: DashboardWidget) => visibleWidgets.includes(widget);

  if (loading && !data) {
    return <div className="space-y-4"><div className="h-44 animate-pulse rounded-3xl bg-secondary/40" /><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-secondary/40" />)}</div><div className="h-72 animate-pulse rounded-3xl bg-secondary/40" /></div>;
  }
  if (!data) return <AdminCard className="text-center"><p className="py-8 text-sm text-muted-foreground">โหลดข้อมูลภาพรวมไม่สำเร็จ</p><Button variant="outline" onClick={load}><RefreshCw className="mr-2 h-4 w-4" /> ลองโหลดใหม่</Button></AdminCard>;

  const { stats } = data;
  const maxDay = Math.max(...stats.salesByDay.map((day) => day.total), 1);
  const maxSold = Math.max(...data.topProducts.map((product) => product.soldCount), 1);
  const tasks = [
    { icon: CircleDollarSign, label: 'คำขอเติมเงิน', count: stats.depositPending, tab: 'deposits', tone: 'amber' as const, detail: 'ตรวจหลักฐานแล้วอนุมัติยอดให้ลูกค้า' },
    { icon: ReceiptText, label: 'ออเดอร์รอดำเนินการ', count: stats.pendingOrders, tab: 'orders', tone: 'gold' as const, detail: 'ติดตามตั้งแต่ตรวจสอบจนถึงส่งมอบ' },
    { icon: AlertTriangle, label: 'สต็อกใกล้หมด', count: data.lowStockProducts.length, tab: 'products', tone: 'rose' as const, detail: 'บัญชีเกมที่มีสินค้าเหลือไม่เกิน 2' },
    { icon: Package, label: 'พร้อมจำหน่าย', count: stats.productsAvailable, tab: 'products', tone: 'gold' as const, detail: `${stats.productsSold} ชิ้นขายไปแล้ว` },
  ];
  const kpis = [
    { icon: CircleDollarSign, eyebrow: 'REVENUE · TODAY', label: 'ยอดขายวันนี้', value: formatTHB(stats.revenueToday), foot: `เดือนนี้ ${formatTHB(stats.revenueMonth)}`, tab: 'orders', color: 'amber' },
    { icon: ReceiptText, eyebrow: 'ORDERS · TOTAL', label: 'คำสั่งซื้อทั้งหมด', value: `${stats.orderCount}`, foot: `มี ${stats.pendingOrders} รายการรอดำเนินการ`, tab: 'orders', color: 'violet' },
    { icon: Users, eyebrow: 'COMMUNITY · MEMBERS', label: 'สมาชิกในร้าน', value: `${stats.userCount}`, foot: `สมาชิกใหม่ 7 วัน ${stats.newUsersWeek} คน`, tab: 'users', color: 'cyan' },
    { icon: Wallet, eyebrow: 'AVERAGE · ORDER', label: 'ยอดต่อบิลเฉลี่ย', value: formatTHB(stats.avgOrderValue), foot: `รายได้สำเร็จ ${formatTHB(stats.revenue)}`, tab: 'orders', color: 'mint' },
  ];

  return (
    <div className="admin-overview space-y-5">
      <section className="admin-welcome-hero">
        <div className="admin-hero-grid" aria-hidden="true" />
        <div className="admin-hero-orb admin-hero-orb-a" aria-hidden="true" />
        <div className="admin-hero-orb admin-hero-orb-b" aria-hidden="true" />
        <div className="admin-hero-content">
          <div className="admin-hero-main">
            <div className="admin-hero-copy">
              <div className="admin-hero-kicker"><span className="admin-hero-kicker-icon"><Sparkles className="h-3.5 w-3.5" /></span> LRAPX / MERCHANT INTELLIGENCE <span className="admin-hero-line" /></div>
              <h2>คุมทุกจังหวะ<br /><span>ของร้านคุณ</span></h2>
              <p>ยอดขาย งานสำคัญ และสินค้า — มองเห็นได้ในที่เดียว</p>
              <div className="admin-hero-meta"><span><CalendarDays className="h-3.5 w-3.5" /> {dateLabel || 'วันนี้'}</span><span className="admin-hero-meta-divider" /><span><Activity className="h-3.5 w-3.5" /> ข้อมูลสดจากระบบ</span></div>
            </div>
            <div className="admin-hero-actions">
              <Button className="admin-hero-primary" onClick={() => goTab('orders')}><ReceiptText className="mr-2 h-4 w-4" /> ดูคำสั่งซื้อ <ArrowRight className="ml-2 h-4 w-4" /></Button>
              <Button variant="outline" className="admin-hero-secondary" onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> รีเฟรช</Button>
            </div>
          </div>
          <div className="admin-hero-live" aria-label={`ยอดขายวันนี้ ${formatTHB(stats.revenueToday)}`}>
            <div className="admin-hero-live-top"><span><i /> TODAY / GROSS SALES</span><span className="admin-hero-live-index">LX—01</span></div>
            <strong>{formatTHB(stats.revenueToday)}</strong>
            <div className="admin-hero-live-foot"><span>ยอดวันนี้</span><b>7 DAY SIGNAL</b></div>
            <div className="admin-hero-sparkline" aria-label="ยอดขายรายวัน 7 วันที่ผ่านมา">{stats.salesByDay.map((day, index) => <span key={day.day} title={`${day.day} · ${formatTHB(day.total)}`} style={{ height: `${Math.max(day.total / maxDay * 100, day.total > 0 ? 9 : 3)}%`, animationDelay: `${index * 70}ms` }} />)}</div>
            <div className="admin-hero-live-total"><span>7 วันล่าสุด</span><b>{formatTHB(stats.revenueWeek)}</b></div>
          </div>
        </div>
        <div className="admin-hero-watermark" aria-hidden="true">LX</div>
        <span className="admin-hero-corner" aria-hidden="true">STORE SIGNAL / 001</span>
      </section>

      <div className="admin-overview-toolbar"><span><span className="admin-live-dot" /> LIVE STORE SNAPSHOT <span className="admin-overview-toolbar-date">อัปเดต {new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}</span></span><Button variant="outline" size="sm" className="admin-widget-button" onClick={() => setCustomizeOpen(true)}><Settings2 className="mr-1.5 h-3.5 w-3.5" /> ปรับหน้าแดชบอร์ด</Button></div>

      {visible('kpis') && <div className="admin-kpi-grid">{kpis.map(({ icon: Icon, eyebrow, label, value, foot, tab, color }, index) => <button key={label} type="button" onClick={() => goTab(tab)} className={`admin-kpi-card admin-kpi-${color}`} style={{ animationDelay: `${index * 60}ms` }}><span className="admin-kpi-icon"><Icon className="h-[18px] w-[18px]" /></span><span className="admin-kpi-text"><span className="admin-kpi-eyebrow">{eyebrow}</span><span className="admin-kpi-label">{label}</span><strong>{value}</strong><small>{foot}</small></span><span className="admin-kpi-arrow"><ArrowUpRight className="h-4 w-4" /></span><span className="admin-kpi-shine" /></button>)}</div>}

      {visible('tasks') && <AdminCard className="admin-ops-card"><AdminCardHeader title="ศูนย์งานที่ต้องทำ" description="รายการรอจัดการจะพาคุณไปยังหน้าที่เกี่ยวข้องทันที" action={<span className="admin-ops-total"><span className="admin-live-dot" /> {tasks.reduce((sum, task) => sum + task.count, 0)} OPEN</span>} /><div className="admin-task-grid">{tasks.map(({ icon: Icon, label, count, tab, tone, detail }, index) => <button key={label} type="button" onClick={() => goTab(tab)} className={`admin-task-card admin-task-${tone}`}><span className="admin-task-index">0{index + 1}</span><span className="admin-task-icon"><Icon className="h-[18px] w-[18px]" /></span><span className="admin-task-info"><b>{label}</b><small>{detail}</small></span><span className="admin-task-count">{count}</span><ArrowRight className="admin-task-arrow h-4 w-4" /></button>)}</div></AdminCard>}

      <div className="admin-analytics-grid">
        {visible('sales') && <AdminCard className="admin-analytics-panel admin-sales-panel"><AdminCardHeader title="จังหวะการขาย" description={`7 วันที่ผ่านมา · ${formatTHB(stats.revenueWeek)} · เทียบรายได้ที่ชำระสำเร็จ`} action={<span className="admin-chart-range">LAST 7 DAYS <ChevronChart /></span>} /><div className="admin-chart-legend"><span><i /> ยอดขาย</span><span className="admin-chart-legend-muted">แท่งกราฟแสดงยอดต่อวัน</span></div><div className="admin-sales-chart">{stats.salesByDay.map((day, index) => <div key={day.day} className="admin-chart-column" title={`${day.day} · ${formatTHB(day.total)} · ${day.count} รายการ`}><span className="admin-chart-value">{day.total ? formatTHB(day.total) : '—'}</span><div className="admin-chart-track"><div className="admin-chart-bar" style={{ height: `${Math.max(day.total / maxDay * 100, day.total > 0 ? 5 : 1)}%`, animationDelay: `${index * 75}ms` }} /></div><span className="admin-chart-date">{new Date(`${day.day}T12:00:00`).toLocaleDateString('th-TH', { weekday: 'short' })}<b>{day.day.slice(8)}</b></span></div>)}</div><div className="admin-chart-foot"><span><TrendingUp className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />ยอดขายเฉลี่ยต่อวัน</span><b>{formatTHB(stats.revenueWeek / 7)}</b></div></AdminCard>}
        {visible('statuses') && <AdminCard className="admin-analytics-panel admin-status-panel"><AdminCardHeader title="ภาพรวมคำสั่งซื้อ" description="ดูจำนวนงานในแต่ละขั้นตอน" action={<span className="admin-status-total">{stats.orderCount} <small>ORDERS</small></span>} /><div className="admin-status-list">{Object.keys(ORDER_STATUS).map((status, index) => { const value = stats.statuses?.[status] ?? 0; const ratio = stats.orderCount ? value / stats.orderCount * 100 : 0; return <button type="button" key={status} onClick={() => goTab('orders')} className="admin-status-row"><span className="admin-status-index">0{index + 1}</span><span className="admin-status-content"><span className="admin-status-label"><StatusBadge status={status} /><b>{value}</b></span><span className="admin-status-track"><i style={{ width: `${ratio}%` }} /></span></span></button>; })}</div></AdminCard>}
      </div>

      <div className="admin-insights-grid">
        {visible('bestsellers') && <AdminCard className="admin-insight-panel"><AdminCardHeader title="สินค้าขายดี" description="ตัวสร้างยอดขายของร้าน" action={<span className="admin-insight-icon admin-insight-fire"><Flame className="h-4 w-4" /></span>} />{data.topProducts.length ? <div className="admin-bestseller-list">{data.topProducts.map((product, index) => <button type="button" key={product.id} onClick={() => goTab('products')} className="admin-bestseller-row"><span className={`admin-rank rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span><span className="admin-bestseller-info"><b>{product.title}</b><small>{product.code} · {formatTHB(product.price)}</small><i><span style={{ width: `${product.soldCount / maxSold * 100}%` }} /></i></span><strong>{product.soldCount}<small>ขายแล้ว</small></strong></button>)}</div> : <EmptyInsight text="ยังไม่มีประวัติการขาย" />}</AdminCard>}
        {visible('stock') && <AdminCard className="admin-insight-panel"><AdminCardHeader title="สัญญาณสต็อก" description="เติมบัญชีก่อนสินค้าจะหมด" action={<span className="admin-insight-icon admin-insight-alert"><AlertTriangle className="h-4 w-4" /></span>} />{data.lowStockProducts.length ? <div className="admin-stock-list">{data.lowStockProducts.slice(0, 5).map((product) => <button type="button" key={product.id} onClick={() => goTab('products')} className="admin-stock-row"><span className="admin-stock-pulse" /><span className="min-w-0 flex-1"><b>{product.title}</b><small>{product.code}</small></span><span className="admin-stock-remaining">{product.stock}<small>เหลือ</small></span></button>)}</div> : <div className="admin-stock-clear"><span><CheckCircle2 className="h-5 w-5" /></span><b>สต็อกพร้อมขายดี</b><small>ยังไม่มีสินค้าที่อยู่ในระดับเตือน</small></div>}</AdminCard>}
        {visible('deposits') && <AdminCard className="admin-insight-panel"><AdminCardHeader title="เติมเงินล่าสุด" description="รายการที่ต้องตรวจสอบ" action={<Button variant="ghost" size="sm" className="admin-inline-action" onClick={() => goTab('deposits')}>ดูทั้งหมด <ArrowRight className="ml-1 h-3.5 w-3.5" /></Button>} />{data.pendingDeposits.length ? <div className="admin-deposit-list">{data.pendingDeposits.map((deposit) => <button type="button" key={deposit.id} onClick={() => goTab('deposits')} className="admin-deposit-row"><span className="admin-deposit-avatar"><Wallet className="h-4 w-4" /></span><span className="min-w-0 flex-1"><b>{deposit.user?.username}</b><small><Clock3 className="mr-1 inline h-3 w-3" />{formatDateTime(deposit.createdAt)}</small></span><span className="admin-deposit-amount">{formatTHB(deposit.amount)}<DepositBadge status={deposit.status} /></span></button>)}</div> : <EmptyInsight text="ไม่มีคำขอเติมเงินรอตรวจ" />}</AdminCard>}
      </div>

      {visible('orders') && <AdminCard className="admin-recent-panel"><AdminCardHeader title="รายการเคลื่อนไหวล่าสุด" description="คำสั่งซื้อที่เข้ามาในร้าน" action={<Button variant="outline" size="sm" className="admin-view-all" onClick={() => goTab('orders')}>จัดการทั้งหมด <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Button>} /><div className="admin-table-wrap"><table className="admin-orders-table"><thead><tr><th>หมายเลขออเดอร์</th><th>ลูกค้า</th><th>รายการ</th><th>ยอดรวม</th><th>สถานะ</th><th>วันเวลา</th></tr></thead><tbody>{data.recentOrders.map((order) => <tr key={order.id}><td><span className="admin-order-reference"><span className="admin-order-reference-dot" />{order.orderNo}</span></td><td><span className="admin-customer-cell"><span className="admin-customer-avatar">{(order.user?.username ?? '?').slice(0, 1).toUpperCase()}</span>{order.user?.username}</span></td><td className="admin-order-items"><span>{order.items.map((item) => item.name).join(', ')}</span></td><td className="admin-order-total">{formatTHB(order.total)}</td><td><StatusBadge status={order.status} /></td><td className="admin-order-date">{formatDateTime(order.createdAt)}</td></tr>)}</tbody></table></div></AdminCard>}

      <div className="admin-overview-footnote"><CheckCircle2 className="h-4 w-4" /> ยอดขายนับจากคำสั่งซื้อสถานะสำเร็จ · สถิติอัปเดตเมื่อกดรีเฟรช</div>

      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}><DialogContent className="admin-widget-dialog sm:max-w-md"><DialogHeader><div className="admin-settings-title-icon"><LayoutDashboard className="h-5 w-5" /></div><DialogTitle className="font-display text-xl">จัดหน้าแดชบอร์ด</DialogTitle><DialogDescription>เลือกเฉพาะข้อมูลที่คุณอยากเห็น ปรับเปลี่ยนได้ทุกเมื่อ</DialogDescription></DialogHeader><div className="admin-widget-settings">{WIDGETS.map((widget) => <div key={widget.id} className="admin-widget-setting"><div><Label htmlFor={`widget-${widget.id}`} className="font-medium">{widget.label}</Label><p>{widget.help}</p></div><Switch id={`widget-${widget.id}`} checked={visible(widget.id)} onCheckedChange={(checked) => updateWidgets(widget.id, checked)} /></div>)}</div><div className="admin-widget-footer"><Button variant="ghost" size="sm" onClick={() => { setVisibleWidgets(DEFAULT_WIDGETS); try { localStorage.removeItem(WIDGET_KEY); } catch {} }}>คืนค่าเริ่มต้น</Button><Button size="sm" onClick={() => setCustomizeOpen(false)}>บันทึกหน้าจอ</Button></div></DialogContent></Dialog>
    </div>
  );
}

function EmptyInsight({ text }: { text: string }) {
  return <div className="admin-insight-empty"><span><CheckCircle2 className="h-5 w-5" /></span>{text}</div>;
}

function ChevronChart() {
  return <ArrowDownRight className="ml-1 inline h-3 w-3 rotate-[-45deg]" />;
}
