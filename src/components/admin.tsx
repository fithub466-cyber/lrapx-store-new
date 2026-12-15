/** หลังบ้าน Admin: สถิติ, คำสั่งซื้อ, เติมเงิน, สินค้า, หมวดหมู่, สมาชิก, ตั้งค่าร้าน */
'use client';

import { useEffect, useState } from 'react';
import { navigate } from '@/lib/router';
import { useApp } from '@/lib/store';
import { api, type Order, type Deposit, type AdminUserRow, type AdminUserDetail, type Product, type Category, type TopupPackage, type Settings } from '@/lib/client';
import { formatTHB, formatDateTime, ORDER_STATUS } from '@/lib/format';
import { SafeImage, MultiImageUpload, SingleImageUpload } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import {
  LayoutDashboard, ReceiptText, CircleDollarSign, Package, FolderTree, Users, Settings2,
  Search, TrendingUp, ShieldCheck, KeyRound, Plus, Pencil, Trash2, Loader2,
  MessageCircle, Phone, Mail, Clock, Landmark, Megaphone, Ban, CheckCircle2, XCircle, Zap,
  MessageSquareText, Store, ExternalLink, PanelLeftClose, PanelLeftOpen,
  Command, Palette, Bell, Sparkles, ChevronDown, Check, SearchCode, Gauge,
} from 'lucide-react';
import { OverviewTab as OverviewTabNew } from '@/components/admin/overview';
import { OrdersTab as OrdersTabNew } from '@/components/admin/orders';
import { DepositsTab as DepositsTabNew } from '@/components/admin/deposits';
import { ReviewsTab } from '@/components/admin/reviews';
import { CountBadge, SearchBox as AdminSearchBox, ExportCsvButton, BulkBar, RowCheckbox } from '@/components/admin/ui';
import { AdminWorkspace } from '@/components/admin/workspace';

export function AdminPage() {
  const { user, authLoading } = useApp();

  if (authLoading) {
    return <div className="mx-auto max-w-7xl px-4 py-24"><div className="h-64 rounded-2xl bg-secondary/30 animate-pulse" /></div>;
  }
  if (!user) {
    return (
      <div className="page-enter mx-auto max-w-md px-4 py-24 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-[#f0b429]" />
        <h1 className="mt-4 font-display text-xl font-bold">เข้าสู่ระบบด้วยบัญชีแอดมิน</h1>
        <p className="mt-1 text-sm text-muted-foreground">สิทธิ์ Admin ตรวจสอบจาก Backend ทุกคำขอ ไม่สามารถปลอมผ่านหน้าเว็บได้</p>
        <Button className="mt-6 btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" onClick={() => navigate('/login')}>ไปหน้าเข้าสู่ระบบ</Button>
      </div>
    );
  }
  if (user.role !== 'ADMIN') {
    return (
      <div className="page-enter mx-auto max-w-md px-4 py-24 text-center">
        <Ban className="mx-auto h-12 w-12 text-destructive" />
        <h1 className="mt-4 font-display text-xl font-bold">ไม่มีสิทธิ์เข้าถึง</h1>
        <p className="mt-1 text-sm text-muted-foreground">หน้านี้สำหรับเจ้าของร้านเท่านั้น (สิทธิ์ตรวจสอบจาก Backend)</p>
        <Button variant="outline" className="mt-6" onClick={() => navigate('/')}>กลับหน้าหลัก</Button>
      </div>
    );
  }
  return <AdminDashboard />;
}

function AdminDashboard() {
  const [counts, setCounts] = useState({ deposits: 0, orders: 0, reviews: 0 });
  const sections = [
    { value: 'overview', label: 'ภาพรวม', icon: LayoutDashboard, group: 'หน้าหลัก' },
    { value: 'orders', label: 'คำสั่งซื้อ', icon: ReceiptText, group: 'การขาย', count: counts.orders },
    { value: 'deposits', label: 'เติมเงิน', icon: CircleDollarSign, group: 'การขาย', count: counts.deposits },
    { value: 'products', label: 'สินค้า', icon: Package, group: 'แคตตาล็อก' },
    { value: 'packages', label: 'แพ็กเกจเกม', icon: Zap, group: 'แคตตาล็อก' },
    { value: 'categories', label: 'หมวดหมู่', icon: FolderTree, group: 'แคตตาล็อก' },
    { value: 'users', label: 'สมาชิก', icon: Users, group: 'ดูแลลูกค้า' },
    { value: 'reviews', label: 'รีวิว', icon: MessageSquareText, group: 'ดูแลลูกค้า', count: counts.reviews },
    { value: 'settings', label: 'ตั้งค่าร้าน', icon: Settings2, group: 'ระบบ' },
  ];

  useEffect(() => {
    const refreshCounts = () => {
      Promise.all([
        api<{ stats: { depositPending: number; pendingOrders: number } }>('/api/admin/stats', { silent: true }),
        api<{ summary: { pendingCount: number } }>('/api/admin/reviews?approved=false', { silent: true }),
      ]).then(([stats, reviews]) => setCounts({
        deposits: stats.stats.depositPending,
        orders: stats.stats.pendingOrders,
        reviews: reviews.summary.pendingCount,
      })).catch(() => {});
    };
    queueMicrotask(refreshCounts);
    const timer = window.setInterval(refreshCounts, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <AdminWorkspace
      sections={sections}
      renderActive={(active, setActive) => {
        switch (active) {
          case 'overview': return <OverviewTabNew goTab={setActive} />;
          case 'orders': return <OrdersTabNew />;
          case 'deposits': return <DepositsTabNew />;
          case 'products': return <ProductsTab />;
          case 'packages': return <PackagesTab />;
          case 'categories': return <CategoriesTab />;
          case 'users': return <UsersTab />;
          case 'reviews': return <ReviewsTab />;
          case 'settings': return <SettingsTab />;
          default: return null;
        }
      }}
    />
  );
}

// ================= สินค้า =================

function ProductsTab() {
  const [products, setProducts] = useState<(Product & { _count?: { orderItems: number } })[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [filterCat, setFilterCat] = useState('ALL');
  const [productQuery, setProductQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<'new' | 'edit' | null>(null);
  const [form, setForm] = useState({
    id: '', code: '', title: '', description: '', categoryId: '', price: '', stock: '1', privateDelivery: '', credentialText: '',
    images: ['/images/prod-ff-1.png', '/images/prod-ff-2.png'] as string[],
    status: 'AVAILABLE', featured: false,
    detailsText: 'เลเวล: 60\nสกินทั้งหมด: 20 สกิน',
  });
  const [saving, setSaving] = useState(false);

  const load = () => api<{ products: Product[] }>('/api/admin/products', { silent: true })
    .then((d) => setProducts(d.products as never)).finally(() => setLoading(false));
  useEffect(() => {
    load();
    api<{ categories: Category[] }>('/api/admin/categories', { silent: true }).then((d) => setCats(d.categories)).catch(() => {});
  }, []);

  function openNew() {
    setForm({ id: '', code: `ID-${Date.now().toString().slice(-6)}`, title: '', description: '', categoryId: cats.find((c) => c.type === 'GAME_ID')?.id ?? '', price: '', stock: '1', privateDelivery: '', credentialText: '', images: ['/images/prod-ff-1.png'], status: 'AVAILABLE', featured: false, detailsText: '' });
    setDialog('new');
  }
  function openEdit(p: Product) {
    setForm({
      id: p.id, code: p.code, title: p.title, description: p.description, categoryId: p.categoryId, price: String(p.price), stock: String(p.status === 'SOLD' ? 0 : (p.stock ?? 1)), privateDelivery: p.privateDelivery ?? '', credentialText: (p.credentials ?? []).map((c) => `${c.username}:${c.password}`).join('\n'),
      images: p.images.length > 0 ? p.images : ['/images/prod-ff-1.png'], status: p.status, featured: p.featured,
      detailsText: p.details.map((d) => `${d.label}: ${d.value}`).join('\n'),
    });
    setDialog('edit');
  }

  async function save() {
    const selectedCategory = cats.find((c) => c.id === form.categoryId && c.type === 'GAME_ID');
    if (!selectedCategory) {
      toast({ title: 'กรุณาเลือกหมวดไอดีเกมให้ถูกต้อง', description: 'เลือกหมวด Free Fire หรือหมวดไอดีเกมที่ต้องการก่อนบันทึก', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const images = form.images.map((s) => s.trim()).filter(Boolean);
      if (images.length === 0) {
        toast({ title: 'กรุณาเพิ่มรูปสินค้าอย่างน้อย 1 รูป', variant: 'destructive' });
        setSaving(false);
        return;
      }
      const details = form.detailsText.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const idx = l.indexOf(':');
        return { label: idx > 0 ? l.slice(0, idx).trim() : 'รายละเอียด', value: idx > 0 ? l.slice(idx + 1).trim() : l };
      });
      const credentials = form.credentialText.split('\n').map((line) => {
        const index = line.indexOf(':');
        return index > 0 ? { username: line.slice(0, index).trim(), password: line.slice(index + 1).trim() } : null;
      }).filter((item): item is { username: string; password: string } => !!item && !!item.username && !!item.password);
      const body = JSON.stringify({
        code: form.code, title: form.title, description: form.description, categoryId: form.categoryId,
        price: parseFloat(form.price), stock: selectedCategory.deliveryMode === 'ACCOUNT' ? credentials.length : 1,
        credentials, privateDelivery: form.privateDelivery.trim() || null, images, details, status: form.status, featured: form.featured,
      });
      if (dialog === 'new') await api('/api/admin/products', { method: 'POST', body });
      else await api(`/api/admin/products/${form.id}`, { method: 'PATCH', body });
      toast({ title: dialog === 'new' ? 'เพิ่มสินค้าใหม่สำเร็จ' : 'บันทึกสินค้าสำเร็จ', description: 'เว็บหน้าหลักอัปเดตทันทีที่บันทึก' });
      setDialog(null);
      load();
    } catch {
      // toast จาก api()
    } finally {
      setSaving(false);
    }
  }

  async function remove(p: Product) {
    if (!confirm(`ลบสินค้า ${p.code}? หากมีประวัติการซื้อ ระบบจะซ่อนแทนการลบ`)) return;
    try {
      const res = await api<{ message?: string }>(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      toast({ title: res.message || 'ลบสินค้าสำเร็จ' });
      load();
    } catch {
      // toast จาก api()
    }
  }

  const visibleProducts = products.filter((p) =>
    (filterCat === 'ALL' || p.categoryId === filterCat)
    && (!productQuery.trim() || `${p.code} ${p.title} ${p.category?.name ?? ''}`.toLowerCase().includes(productQuery.trim().toLowerCase())),
  );

  async function duplicateProduct(p: Product) {
    try {
      await api(`/api/admin/products/${p.id}/duplicate`, { method: 'POST', body: '{}' });
      toast({ title: 'ทำสำเนาสินค้าแล้ว', description: 'สำเนาถูกตั้งเป็นซ่อน เพื่อให้ตรวจสอบก่อนเผยแพร่' });
      load();
    } catch { /* toast จาก api() */ }
  }

  async function runProductBulk(action: 'hide' | 'show' | 'featured' | 'unfeatured') {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    try {
      const result = await api<{ done: number }>('/api/admin/products/bulk', {
        method: 'POST', body: JSON.stringify({ ids: [...selectedIds], action }),
      });
      toast({ title: `ดำเนินการกับสินค้า ${result.done} รายการสำเร็จ` });
      setSelectedIds(new Set());
      load();
    } catch { /* toast จาก api() */ }
    finally { setBulkBusy(false); }
  }

  const toggleProduct = (id: string, checked: boolean) => setSelectedIds((previous) => {
    const next = new Set(previous);
    if (checked) next.add(id); else next.delete(id);
    return next;
  });
  const allVisibleSelected = visibleProducts.length > 0 && visibleProducts.every((p) => selectedIds.has(p.id));
  const csvRows = visibleProducts.map((p) => [p.code, p.title, p.category?.name ?? '', p.price, p.stock, p.status, p.soldCount]);

  return (
    <div className="space-y-4">
      <div className="admin-card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <AdminSearchBox value={productQuery} onChange={(value) => { setProductQuery(value); setSelectedIds(new Set()); }} placeholder="ค้นหารหัส / ชื่อสินค้า" />
          <Select value={filterCat} onValueChange={(value) => { setFilterCat(value); setSelectedIds(new Set()); }}>
            <SelectTrigger className="w-56 bg-secondary/60" aria-label="กรองตามหมวดหมู่"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">ทุกหมวดหมู่</SelectItem>
              {cats.filter((c) => c.type === 'GAME_ID').map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <ExportCsvButton filename="products.csv" headers={['รหัส', 'ชื่อ', 'หมวด', 'ราคา', 'สต็อก', 'สถานะ', 'ขายแล้ว']} rows={csvRows} disabled={loading} />
          <Button className="btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" onClick={openNew}><Plus className="mr-1.5 h-4 w-4" /> เพิ่มสินค้าใหม่</Button>
        </div>
        <p className="text-xs text-muted-foreground">พบ {visibleProducts.length} รายการ · เพิ่ม/แก้ไขจะแสดงบนเว็บหลักทันที · ทำสำเนาแล้วสำเนาจะถูกซ่อนเพื่อให้ตรวจสอบก่อนเผยแพร่</p>
      </div>
      <div className="rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-muted-foreground sticky top-0">
              <tr>
                <th className="w-10 px-3 py-3"><RowCheckbox checked={allVisibleSelected} onChange={(checked) => setSelectedIds(checked ? new Set(visibleProducts.map((p) => p.id)) : new Set())} label="เลือกสินค้าทั้งหมด" /></th>
                <th className="px-4 py-3 text-left font-medium">รหัส</th>
                <th className="px-4 py-3 text-left font-medium">ภาพ</th>
                <th className="px-4 py-3 text-left font-medium">ชื่อสินค้า</th>
                <th className="px-4 py-3 text-left font-medium hidden lg:table-cell">หมวด</th>
                <th className="px-4 py-3 text-right font-medium">ราคา</th>
                <th className="px-4 py-3 text-center font-medium">สต็อก</th>
                <th className="px-4 py-3 text-center font-medium">สถานะ</th>
                <th className="px-4 py-3 text-right font-medium">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">กำลังโหลด...</td></tr>
              ) : visibleProducts.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">ไม่พบสินค้า — ลองปรับคำค้นหาหรือตัวกรอง</td></tr>
              ) : (
                visibleProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-secondary/30">
                    <td className="px-3 py-3"><RowCheckbox checked={selectedIds.has(p.id)} onChange={(checked) => toggleProduct(p.id, checked)} label={`เลือก ${p.title}`} /></td>
                    <td className="px-4 py-3 font-mono text-xs">{p.code}</td>
                    <td className="px-4 py-3"><SafeImage src={p.images[0]} alt={p.title} className="h-10 w-14 rounded object-cover border border-border" /></td>
                    <td className="px-4 py-3 max-w-56"><span className="line-clamp-1">{p.title}</span>{p.featured && <span className="text-[10px] text-[#f0b429]">แนะนำ</span>}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{p.category?.name}</td>
                    <td className="px-4 py-3 text-right price-gold">{formatTHB(p.price)}</td>
                    <td className="px-4 py-3 text-center font-mono">{p.stock ?? 1}</td>
                    <td className="px-4 py-3 text-center">{p.status === 'SOLD' || p.stock <= 0 ? <span className="rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300">หมดสต็อก</span> : p.status === 'HIDDEN' ? <span className="text-xs text-zinc-400">ซ่อน</span> : <span className="text-xs text-emerald-300">พร้อมขาย</span>}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button size="sm" variant="outline" className="mr-1.5" onClick={() => openEdit(p)}><Pencil className="mr-1 h-3.5 w-3.5" /> แก้ไข</Button>
                      <Button size="sm" variant="outline" className="mr-1.5" onClick={() => duplicateProduct(p)}>ทำสำเนา</Button>
                      <Button size="sm" variant="outline" className="border-destructive/40 text-rose-300 hover:bg-rose-500/10 hover:text-rose-300" onClick={() => remove(p)}><Trash2 className="mr-1 h-3.5 w-3.5" /> ลบ</Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <BulkBar count={selectedIds.size} onClear={() => setSelectedIds(new Set())}>
        <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => runProductBulk('show')}>แสดง</Button>
        <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => runProductBulk('hide')}>ซ่อน</Button>
        <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => runProductBulk('featured')}>ตั้งแนะนำ</Button>
        <Button size="sm" variant="outline" disabled={bulkBusy} onClick={() => runProductBulk('unfeatured')}>ยกเลิกแนะนำ</Button>
      </BulkBar>

      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="sm:max-w-2xl bg-card border-border max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{dialog === 'new' ? 'เพิ่มสินค้าใหม่' : 'แก้ไขสินค้า'}</DialogTitle>
            <DialogDescription>ตั้งราคา รูปภาพ และรายละเอียดไอดี (ห้ามใส่รหัสผ่านจริงในช่องข้อมูลสาธารณะ)</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>รหัสสินค้า</Label><Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} className="bg-secondary/60 font-mono" /></div>
            <div className="space-y-1.5"><Label>ราคา (บาท)</Label><Input value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value.replace(/[^\d.]/g, '') }))} inputMode="decimal" className="bg-secondary/60" /></div>
            <div className="space-y-1.5"><Label>สต็อกสินค้า</Label><Input value={cats.find((c) => c.id === form.categoryId)?.deliveryMode === 'ACCOUNT' ? String(form.credentialText.split('\n').filter((line) => line.includes(':') && line.split(':')[0].trim() && line.split(':').slice(1).join(':').trim()).length) : '1'} readOnly className="bg-secondary/60" /><p className="text-[11px] text-muted-foreground">{cats.find((c) => c.id === form.categoryId)?.deliveryMode === 'ACCOUNT' ? 'นับจากจำนวน User:Pass ที่เพิ่มด้านล่างอัตโนมัติ' : 'หมวดทักเพจมีสต็อก 1 ชิ้นต่อสินค้า'}</p></div>
            <div className="space-y-1.5 sm:col-span-2"><Label>ชื่อสินค้า</Label><Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="bg-secondary/60" /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label>รายละเอียดสินค้า</Label><Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="bg-secondary/60 min-h-20" /></div>
            <div className="space-y-1.5">
              <Label>หมวดหมู่</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger className="bg-secondary/60"><SelectValue placeholder="เลือกหมวด" /></SelectTrigger>
                <SelectContent>
                  {cats.filter((c) => c.type === 'GAME_ID').map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>สถานะ</Label>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                <SelectTrigger className="bg-secondary/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">พร้อมขาย</SelectItem>
                  <SelectItem value="SOLD">ขายแล้ว</SelectItem>
                  <SelectItem value="HIDDEN">ซ่อน</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>รูปสินค้า (อัปโหลดจากเครื่อง หรือวางลิงก์)</Label>
              <MultiImageUpload images={form.images} onChange={(urls) => setForm((f) => ({ ...f, images: urls }))} />
            </div>
            {cats.find((c) => c.id === form.categoryId)?.deliveryMode === 'ACCOUNT' && <div className="space-y-1.5 sm:col-span-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3"><Label>สต็อกบัญชี (User:Pass) — เพิ่ม 1 บรรทัดต่อ 1 บัญชี</Label><Textarea value={form.credentialText} onChange={(e) => setForm((f) => ({ ...f, credentialText: e.target.value }))} placeholder={'user1:pass1\nuser2:pass2'} className="bg-secondary/60 min-h-28 font-mono text-xs" /><p className="text-[11px] text-muted-foreground">จำนวนสต็อกคำนวณจากจำนวนบรรทัด User:Pass และระบบจะตัดออก 1 ชุดเมื่อลูกค้าซื้อสำเร็จ ข้อมูลจะไม่แสดงต่อสาธารณะ</p></div>}
            <div className="space-y-1.5 sm:col-span-2">
              <Label>รายละเอียดไอดี (บรรทัดละรายการ รูปแบบ "หัวข้อ: ค่า")</Label>
              <Textarea value={form.detailsText} onChange={(e) => setForm((f) => ({ ...f, detailsText: e.target.value }))} className="bg-secondary/60 min-h-24 font-mono text-xs" />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Switch checked={form.featured} onCheckedChange={(v) => setForm((f) => ({ ...f, featured: v }))} id="feat" />
              <Label htmlFor="feat">ตั้งเป็นสินค้าแนะนำ (แสดงหน้าแรก)</Label>
            </div>
          </div>
          <Button className="w-full h-11 btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" onClick={save} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกสินค้า
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ================= แพ็กเกจเติมเกม =================

function PackagesTab() {
  const [cats, setCats] = useState<Category[]>([]);
  const [catId, setCatId] = useState('');
  const [pkgs, setPkgs] = useState<TopupPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<'new' | 'edit' | null>(null);
  const [form, setForm] = useState({ id: '', name: '', amount: '', price: '', badge: '', sortOrder: '0', active: true });
  const [saving, setSaving] = useState(false);

  const topupCats = cats.filter((c) => c.type === 'TOPUP');

  useEffect(() => {
    api<{ categories: Category[] }>('/api/admin/categories', { silent: true })
      .then((d) => {
        setCats(d.categories);
        const first = d.categories.find((c) => c.type === 'TOPUP');
        if (first) setCatId(first.id);
      })
      .finally(() => setLoading(false));
  }, []);

  const loadPkgs = () => {
    if (!catId) { setPkgs([]); return; }
    api<{ packages: TopupPackage[] }>(`/api/admin/packages?categoryId=${catId}`, { silent: true })
      .then((d) => setPkgs(d.packages))
      .catch(() => setPkgs([]));
  };
  useEffect(() => { queueMicrotask(loadPkgs); }, [catId]);

  function openNew() {
    setForm({ id: '', name: '', amount: '', price: '', badge: '', sortOrder: String(pkgs.length), active: true });
    setDialog('new');
  }
  function openEdit(p: TopupPackage) {
    setForm({ id: p.id, name: p.name, amount: p.amount != null ? String(p.amount) : '', price: String(p.price), badge: p.badge ?? '', sortOrder: String(p.sortOrder ?? 0), active: p.active ?? true });
    setDialog('edit');
  }

  async function save() {
    setSaving(true);
    try {
      const body = JSON.stringify({
        name: form.name,
        amount: form.amount.trim() ? parseInt(form.amount, 10) : null,
        price: parseFloat(form.price),
        badge: form.badge.trim() || null,
        sortOrder: parseInt(form.sortOrder, 10) || 0,
        active: form.active,
      });
      if (dialog === 'new') await api('/api/admin/packages', { method: 'POST', body: JSON.stringify({ ...JSON.parse(body), categoryId: catId }) });
      else await api(`/api/admin/packages/${form.id}`, { method: 'PATCH', body });
      toast({ title: dialog === 'new' ? 'เพิ่มแพ็กเกจสำเร็จ' : 'บันทึกแพ็กเกจสำเร็จ', description: 'ลูกค้าจะเห็นแพ็กเกจนี้ในหน้าเติมเกมทันที' });
      setDialog(null);
      loadPkgs();
    } catch {
      // toast จาก api()
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(p: TopupPackage) {
    try {
      await api(`/api/admin/packages/${p.id}`, { method: 'PATCH', body: JSON.stringify({ active: !(p.active ?? true) }) });
      toast({ title: (p.active ?? true) ? 'ปิดแสดงแพ็กเกจแล้ว' : 'เปิดแสดงแพ็กเกจแล้ว' });
      loadPkgs();
    } catch {
      // toast จาก api()
    }
  }

  async function remove(p: TopupPackage) {
    if (!confirm(`ลบแพ็กเกจ "${p.name}" ?`)) return;
    try {
      await api(`/api/admin/packages/${p.id}`, { method: 'DELETE' });
      toast({ title: 'ลบแพ็กเกจสำเร็จ' });
      loadPkgs();
    } catch {
      // toast จาก api()
    }
  }

  const currentCat = topupCats.find((c) => c.id === catId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">แพ็กเกจเติมเกม (เช่น เพชร, Robux) แสดงในหมวด «หมวดหมู่เติมเกม» ของเว็บหลักทันทีเมื่อบันทึก</p>
        <div className="flex items-center gap-2">
          <Select value={catId} onValueChange={setCatId}>
            <SelectTrigger className="w-56 bg-secondary/60" aria-label="เลือกหมวดเติมเกม"><SelectValue placeholder="เลือกหมวด" /></SelectTrigger>
            <SelectContent>
              {topupCats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button className="btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" disabled={!catId} onClick={openNew}><Plus className="mr-1.5 h-4 w-4" /> เพิ่มแพ็กเกจ</Button>
        </div>
      </div>

      <div className="rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-muted-foreground sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left font-medium">แพ็กเกจ</th>
                <th className="px-4 py-3 text-right font-medium">จำนวน</th>
                <th className="px-4 py-3 text-right font-medium">ราคา</th>
                <th className="px-4 py-3 text-left font-medium hidden md:table-cell">ป้ายกำกับ</th>
                <th className="px-4 py-3 text-center font-medium">ลำดับ</th>
                <th className="px-4 py-3 text-center font-medium">แสดง</th>
                <th className="px-4 py-3 text-right font-medium">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">กำลังโหลด...</td></tr>
              ) : !currentCat ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">ยังไม่มีหมวดประเภท «เติมเกม» — เพิ่มได้ในแท็บหมวดหมู่</td></tr>
              ) : pkgs.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">ยังไม่มีแพ็กเกจในหมวดนี้ — กด «เพิ่มแพ็กเกจ» เพื่อเริ่ม</td></tr>
              ) : (
                pkgs.map((p) => (
                  <tr key={p.id} className="hover:bg-secondary/30">
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground">{p.amount != null ? p.amount.toLocaleString('th-TH') : '-'}</td>
                    <td className="px-4 py-3 text-right price-gold">{formatTHB(p.price)}</td>
                    <td className="px-4 py-3 hidden md:table-cell">{p.badge ? <span className="rounded-md bg-primary/15 border border-primary/30 px-2 py-0.5 text-[11px] text-primary">{p.badge}</span> : <span className="text-muted-foreground text-xs">-</span>}</td>
                    <td className="px-4 py-3 text-center">{p.sortOrder ?? 0}</td>
                    <td className="px-4 py-3 text-center"><Switch checked={p.active ?? true} onCheckedChange={() => toggleActive(p)} aria-label={`สลับการแสดง ${p.name}`} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button size="sm" variant="outline" className="mr-1.5" onClick={() => openEdit(p)}><Pencil className="mr-1 h-3.5 w-3.5" /> แก้ไข</Button>
                      <Button size="sm" variant="outline" className="border-destructive/40 text-rose-300 hover:bg-rose-500/10 hover:text-rose-300" onClick={() => remove(p)}><Trash2 className="mr-1 h-3.5 w-3.5" /> ลบ</Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="sm:max-w-lg bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">{dialog === 'new' ? `เพิ่มแพ็กเกจใน ${currentCat?.name ?? ''}` : 'แก้ไขแพ็กเกจ'}</DialogTitle>
            <DialogDescription>ตั้งชื่อ จำนวน (เพชร/Robux) ราคา และป้ายกำกับ เช่น ยอดนิยม / คุ้มสุด</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2"><Label>ชื่อแพ็กเกจ *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="เช่น 520 เพชร" className="bg-secondary/60" /></div>
            <div className="space-y-1.5"><Label>จำนวน (เช่น 520 — เว้นว่างได้)</Label><Input value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value.replace(/[^\d]/g, '') }))} inputMode="numeric" className="bg-secondary/60" /></div>
            <div className="space-y-1.5"><Label>ราคา (บาท) *</Label><Input value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value.replace(/[^\d.]/g, '') }))} inputMode="decimal" className="bg-secondary/60" /></div>
            <div className="space-y-1.5"><Label>ป้ายกำกับ (เช่น ยอดนิยม)</Label><Input value={form.badge} onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))} className="bg-secondary/60" /></div>
            <div className="space-y-1.5"><Label>ลำดับการแสดง (0-99)</Label><Input value={form.sortOrder} onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value.replace(/[^\d]/g, '') }))} inputMode="numeric" className="bg-secondary/60" /></div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Switch checked={form.active} onCheckedChange={(v) => setForm((f) => ({ ...f, active: v }))} id="pkg-active" />
              <Label htmlFor="pkg-active">เปิดแสดงแพ็กเกจนี้ในหน้าเว็บหลัก</Label>
            </div>
          </div>
          <Button className="w-full h-11 btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" onClick={save} disabled={saving || !form.name.trim() || !parseFloat(form.price)}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกแพ็กเกจ
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ================= หมวดหมู่ =================

function CategoriesTab() {
  const [cats, setCats] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<'new' | 'edit' | null>(null);
  const [form, setForm] = useState({ id: '', slug: '', name: '', type: 'GAME_ID', game: 'freefire', deliveryMode: 'PAGE', image: '/images/cover-freefire.png', description: '', sortOrder: '6', active: true });
  const [saving, setSaving] = useState(false);

  const load = () => api<{ categories: Category[] }>('/api/admin/categories', { silent: true })
    .then((d) => setCats(d.categories)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  function openNew() {
    setForm({ id: '', slug: '', name: '', type: 'GAME_ID', game: 'freefire', deliveryMode: 'PAGE', image: '/images/cover-freefire.png', description: '', sortOrder: '6', active: true });
    setDialog('new');
  }
  function openEdit(c: Category) {
    setForm({ id: c.id, slug: c.slug, name: c.name, type: c.type, game: c.game ?? 'freefire', deliveryMode: c.deliveryMode ?? 'PAGE', image: c.image ?? '', description: c.description ?? '', sortOrder: String(c.sortOrder ?? 0), active: c.active ?? true });
    setDialog('edit');
  }

  async function save() {
    setSaving(true);
    try {
      const body = JSON.stringify({
        slug: form.slug, name: form.name, type: form.type, game: form.type === 'GAME_ID' ? form.game : null, deliveryMode: form.type === 'GAME_ID' ? form.deliveryMode : 'PAGE',
        image: form.image || null, description: form.description || null,
        sortOrder: parseInt(form.sortOrder, 10) || 0, active: form.active,
      });
      if (dialog === 'new') await api('/api/admin/categories', { method: 'POST', body });
      else await api(`/api/admin/categories/${form.id}`, { method: 'PATCH', body });
      toast({ title: dialog === 'new' ? 'เพิ่มหมวดหมู่สำเร็จ' : 'บันทึกหมวดหมู่สำเร็จ', description: 'เว็บหน้าหลักจะแสดงหมวดนี้ทันที (ปิดใช้งาน = ซ่อน)' });
      setDialog(null);
      load();
    } catch {
      // toast จาก api()
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c: Category) {
    try {
      await api(`/api/admin/categories/${c.id}`, { method: 'PATCH', body: JSON.stringify({ active: !c.active }) });
      toast({ title: c.active ? 'ปิดใช้งานหมวดแล้ว' : 'เปิดใช้งานหมวดแล้ว' });
      load();
    } catch {
      // toast จาก api()
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">หมวดหมู่ที่ «เปิดใช้งาน» เท่านั้นที่แสดงบนเว็บหลัก — แต่ละหมวดใส่รูปปก ชื่อ และคำอธิบายได้เอง</p>
        <Button className="btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" onClick={openNew}><Plus className="mr-1.5 h-4 w-4" /> เพิ่มหมวดหมู่</Button>
      </div>
      <div className="grid gap-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-border p-5 text-center text-sm text-muted-foreground">กำลังโหลดหมวดหมู่...</div>
        ) : cats.map((c) => (
          <div key={c.id} className="rounded-xl border border-border bg-card p-3 flex gap-3">
            <SafeImage src={c.image} alt={`ปก ${c.name}`} className="h-16 w-20 shrink-0 rounded-lg object-cover border border-border" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold truncate">{c.name}</div>
              <div className="text-[11px] text-muted-foreground font-mono">{c.slug}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {c.type === 'GAME_ID' ? 'ไอดีเกม' : 'เติมเกม'} · {c.type !== 'GAME_ID' ? 'แพ็กเกจเติมเกม' : c.deliveryMode === 'ACCOUNT' ? 'รับ User:Pass' : 'ทักเพจ'}
              </div>
              <div className="mt-2 flex items-center gap-3">
                <Button size="sm" variant="outline" onClick={() => openEdit(c)}><Pencil className="mr-1 h-3.5 w-3.5" /> Edit / แก้ไข</Button>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Switch checked={c.active} onCheckedChange={() => toggleActive(c)} aria-label={`สลับการใช้งาน ${c.name}`} />
                  {c.active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="hidden md:block rounded-2xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">ปก</th>
              <th className="px-4 py-3 text-left font-medium">Slug</th>
              <th className="px-4 py-3 text-left font-medium">ชื่อ</th>
              <th className="px-4 py-3 text-left font-medium">ประเภท</th>
              <th className="px-4 py-3 text-left font-medium">วิธีรับสินค้า</th>
              <th className="px-4 py-3 text-center font-medium">สินค้า</th>
              <th className="px-4 py-3 text-center font-medium">แพ็กเกจ</th>
              <th className="px-4 py-3 text-center font-medium">ใช้งาน</th>
              <th className="px-4 py-3 text-right font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">กำลังโหลด...</td></tr>
            ) : (
              cats.map((c) => (
                <tr key={c.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3"><SafeImage src={c.image} alt={`ปก ${c.name}`} className="h-9 w-16 rounded object-cover border border-border" /></td>
                  <td className="px-4 py-3 font-mono text-xs">{c.slug}</td>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">{c.type === 'GAME_ID' ? 'ไอดีเกม' : 'เติมเกม'}</td>
                  <td className="px-4 py-3">{c.type !== 'GAME_ID' ? 'เติมเกม' : c.deliveryMode === 'ACCOUNT' ? 'รับ User:Pass' : 'ทักเพจ'}</td>
                  <td className="px-4 py-3 text-center">{c._count?.products ?? 0}</td>
                  <td className="px-4 py-3 text-center">{c._count?.packages ?? 0}</td>
                  <td className="px-4 py-3 text-center"><Switch checked={c.active} onCheckedChange={() => toggleActive(c)} aria-label={`สลับการใช้งาน ${c.name}`} /></td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => openEdit(c)}><Pencil className="mr-1 h-3.5 w-3.5" /> แก้ไข</Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="sm:max-w-xl bg-card border-border max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{dialog === 'new' ? 'เพิ่มหมวดหมู่ใหม่' : `แก้ไขหมวดหมู่: ${form.name}`}</DialogTitle>
            <DialogDescription>ตั้งชื่อหมวด อัปโหลดรูปปก และเลือกประเภท (ไอดีเกม = ขายไอดี, เติมเกม = ขายแพ็กเกจเติม)</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Slug (a-z 0-9 -)</Label><Input value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))} className="bg-secondary/60 font-mono" /></div>
            <div className="space-y-1.5"><Label>ชื่อหมวด *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="เช่น ไอดี Valorant" className="bg-secondary/60" /></div>
            <div className="space-y-1.5"><Label>ลำดับการแสดงผล</Label><Input type="number" min="0" max="99" value={form.sortOrder} onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))} className="bg-secondary/60" /><p className="text-[11px] text-muted-foreground">เลขน้อยจะแสดงก่อน</p></div>
            <div className="space-y-1.5">
              <Label>ประเภท</Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger className="bg-secondary/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="GAME_ID">ไอดีเกม (ขายไอดี)</SelectItem>
                  <SelectItem value="TOPUP">เติมเกม (แพ็กเกจ)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              {form.type === 'GAME_ID' && <div className="space-y-1.5 sm:col-span-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
              <Label>วิธีรับสินค้าของหมวดนี้</Label>
              <Select value={form.deliveryMode} onValueChange={(v) => setForm((f) => ({ ...f, deliveryMode: v }))}>
                <SelectTrigger className="bg-secondary/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAGE">ทักเพจร้านเพื่อรับสินค้า (สต็อก 1 ต่อสินค้า)</SelectItem>
                  <SelectItem value="ACCOUNT">รับ User : Pass อัตโนมัติ (สต็อกจากบัญชีที่เพิ่ม)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">เปลี่ยนได้ทั้งตอนสร้างหมวดใหม่และแก้ไขหมวดเดิม</p>
            </div>}
            <Label>เกม (สำหรับไอดีเกม)</Label>
              <Select value={form.game} onValueChange={(v) => setForm((f) => ({ ...f, game: v }))} disabled={form.type !== 'GAME_ID'}>
                <SelectTrigger className="bg-secondary/60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="freefire">Free Fire</SelectItem>
                  <SelectItem value="roblox">Roblox</SelectItem>
                  <SelectItem value="giftpass">Gift Pass</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>รูปปกหมวด (อัปโหลดจากเครื่อง หรือวางลิงก์)</Label>
              <SingleImageUpload value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} label="อัปโหลดรูปปกหมวด" />
            </div>
            <div className="space-y-1.5 sm:col-span-2"><Label>คำอธิบาย</Label><Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="bg-secondary/60" /></div>
          </div>
          <Button className="w-full h-11 btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" onClick={save} disabled={saving || !form.name.trim() || !form.slug.trim()}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกหมวดหมู่
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ================= สมาชิก =================

function UsersTab() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [resets, setResets] = useState<{ id: string; code: string; expiresAt: string; user: { username: string; email: string } }[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [userFilter, setUserFilter] = useState('ALL');
  const [userDetail, setUserDetail] = useState<AdminUserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adjust, setAdjust] = useState<AdminUserRow | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [resetPw, setResetPw] = useState<AdminUserRow | null>(null);
  const [newPw, setNewPw] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([
    api<{ users: AdminUserRow[] }>('/api/admin/users', { silent: true }),
    api<{ requests: typeof resets }>('/api/admin/reset-requests', { silent: true }),
  ]).then(([u, r]) => {
    setUsers(u.users);
    setResets(r.requests);
  }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  const filteredUsers = users.filter((u) =>
    (userFilter === 'ALL' || u.status === userFilter)
    && (!userQuery.trim() || `${u.username} ${u.email}`.toLowerCase().includes(userQuery.trim().toLowerCase())),
  );
  const userCsvRows = filteredUsers.map((u) => [u.username, u.email, u.role, u.status, u.walletBalance, u.orderCount, formatDateTime(u.createdAt)]);

  async function openUserDetail(u: AdminUserRow) {
    setDetailLoading(true);
    try { setUserDetail(await api<AdminUserDetail>(`/api/admin/users/${u.id}`, { silent: true })); }
    catch { /* toast handled by caller if needed */ }
    finally { setDetailLoading(false); }
  }

  async function patch(id: string, body: Record<string, unknown>, msg: string) {
    setBusy(true);
    try {
      await api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast({ title: msg });
      load();
    } catch {
      // toast จาก api()
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {resets.length > 0 && (
        <div className="gaming-card border-[#f0b429]/40 p-5">
          <h3 className="font-display font-semibold flex items-center gap-2 text-[#f0b429] mb-2"><KeyRound className="h-4.5 w-4.5" /> คำขอรีเซ็ตรหัสผ่านที่รอให้รหัส</h3>
          <p className="text-xs text-muted-foreground mb-3">ยังไม่ได้เชื่อมผู้ให้บริการส่งอีเมล — แจ้งรหัสนี้ให้ลูกค้าผ่านช่องทางติดต่อที่ยืนยันตัวตนได้</p>
          <div className="space-y-2">
            {resets.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-secondary/40 px-4 py-2.5 text-sm">
                <span className="font-medium">{r.user.username}</span>
                <span className="text-muted-foreground text-xs">{r.user.email}</span>
                <span className="ml-auto font-mono font-bold text-lg tracking-widest text-[#f0b429]">{r.code}</span>
                <span className="text-[11px] text-muted-foreground">หมดอายุ {formatDateTime(r.expiresAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="admin-card flex flex-wrap items-center gap-2">
        <AdminSearchBox value={userQuery} onChange={setUserQuery} placeholder="ค้นหาชื่อสมาชิก / อีเมล" />
        <Select value={userFilter} onValueChange={setUserFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="ALL">ทุกสถานะ</SelectItem><SelectItem value="ACTIVE">ปกติ</SelectItem><SelectItem value="BANNED">ถูกระงับ</SelectItem></SelectContent>
        </Select>
        <ExportCsvButton filename="members.csv" headers={['ชื่อสมาชิก', 'อีเมล', 'สิทธิ์', 'สถานะ', 'ยอดกระเป๋า', 'คำสั่งซื้อ', 'สมัครเมื่อ']} rows={userCsvRows} disabled={loading} />
        <span className="text-xs text-muted-foreground">{filteredUsers.length} สมาชิก</span>
      </div>
      <div className="rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">สมาชิก</th>
                <th className="px-4 py-3 text-left font-medium hidden md:table-cell">สมัครเมื่อ</th>
                <th className="px-4 py-3 text-right font-medium">ยอดกระเป๋า</th>
                <th className="px-4 py-3 text-center font-medium">คำสั่งซื้อ</th>
                <th className="px-4 py-3 text-center font-medium">สถานะ</th>
                <th className="px-4 py-3 text-right font-medium">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">กำลังโหลด...</td></tr>
              ) : filteredUsers.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">ไม่พบสมาชิกที่ตรงกับคำค้นหา</td></tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-secondary/30">
                    <td className="px-4 py-3">
                      <button type="button" className="text-left font-medium hover:text-primary" onClick={() => openUserDetail(u)}>{u.username} {u.role === 'ADMIN' && <span className="ml-1 rounded bg-[#f0b429]/15 border border-[#f0b429]/40 px-1.5 py-0.5 text-[10px] text-[#f0b429]">ADMIN</span>}</button>
                      <div className="text-[11px] text-muted-foreground">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{formatDateTime(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right price-gold">{formatTHB(u.walletBalance)}</td>
                    <td className="px-4 py-3 text-center">{u.orderCount}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs ${u.status === 'ACTIVE' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
                        {u.status === 'ACTIVE' ? 'ปกติ' : 'ถูกระงับ'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button size="sm" variant="outline" className="mr-1.5" onClick={() => { setAdjust(u); setAmount(''); setNote(''); }}><CircleDollarSign className="mr-1 h-3.5 w-3.5" /> ปรับยอด</Button>
                      <Button size="sm" variant="outline" className="mr-1.5" onClick={() => { setResetPw(u); setNewPw(''); }}><KeyRound className="mr-1 h-3.5 w-3.5" /> รีเซ็ตรหัส</Button>
                      <Button
                        size="sm" variant="outline"
                        className={u.status === 'ACTIVE' ? 'border-destructive/40 text-rose-300 hover:bg-rose-500/10 hover:text-rose-300' : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-300'}
                        disabled={busy || u.role === 'ADMIN'}
                        onClick={() => patch(u.id, { status: u.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE' }, u.status === 'ACTIVE' ? 'ระงับบัญชีแล้ว' : 'ปลดระงับบัญชีแล้ว')}
                      >
                        <Ban className="mr-1 h-3.5 w-3.5" /> {u.status === 'ACTIVE' ? 'ระงับ' : 'ปลดระงับ'}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!adjust} onOpenChange={(v) => !v && setAdjust(null)}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">ปรับยอดกระเป๋า — {adjust?.username}</DialogTitle>
            <DialogDescription>บันทึกเป็นรายการ ADMIN_ADJUST ในประวัติกระเป๋าของสมาชิก</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>จำนวนเงิน (ใส่ลบเพื่อหัก เช่น -100)</Label><Input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.-]/g, ''))} className="bg-secondary/60" /></div>
            <div className="space-y-1.5"><Label>เหตุผล *</Label><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น คืนเงินกรณีพิเศษ" className="bg-secondary/60" /></div>
            <Button
              className="w-full h-11 btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" disabled={busy || !parseFloat(amount) || !note.trim()}
              onClick={async () => {
                await patch(adjust!.id, { adjustBalance: { amount: parseFloat(amount), note: note.trim() } }, 'ปรับยอดสำเร็จ');
                setAdjust(null);
              }}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกการปรับยอด
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resetPw} onOpenChange={(v) => !v && setResetPw(null)}>
        <DialogContent className="sm:max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display">ตั้งรหัสผ่านใหม่ให้ {resetPw?.username}</DialogTitle>
            <DialogDescription>ระบบจะเข้ารหัสรหัสผ่านใหม่ด้วย scrypt และบังคับล็อกเอาต์ทุกเครื่อง</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</Label><Input value={newPw} onChange={(e) => setNewPw(e.target.value)} className="bg-secondary/60" /></div>
            <Button
              className="w-full h-11 btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" disabled={busy || newPw.length < 8}
              onClick={async () => {
                await patch(resetPw!.id, { newPassword: newPw }, 'ตั้งรหัสผ่านใหม่สำเร็จ');
                setResetPw(null);
              }}
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกรหัสผ่านใหม่
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!userDetail || detailLoading} onOpenChange={(v) => !v && setUserDetail(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">รายละเอียดสมาชิก {userDetail?.user.username ?? ''}</DialogTitle>
            <DialogDescription>ประวัติคำสั่งซื้อและธุรกรรมกระเป๋าเงินสำหรับตรวจสอบการให้บริการ</DialogDescription>
          </DialogHeader>
          {detailLoading ? <div className="h-40 animate-pulse rounded-xl bg-secondary/40" /> : userDetail && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-xs text-muted-foreground">ยอดกระเป๋า</p><p className="mt-1 font-bold text-primary">{formatTHB(userDetail.user.walletBalance)}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-xs text-muted-foreground">คำสั่งซื้อทั้งหมด</p><p className="mt-1 font-bold">{userDetail.user.orderCount}</p></div>
                <div className="rounded-xl bg-secondary/40 p-3"><p className="text-xs text-muted-foreground">คำขอเติมเงินทั้งหมด</p><p className="mt-1 font-bold">{userDetail.user.depositCount}</p></div>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">คำสั่งซื้อล่าสุด</h3>
                {userDetail.recentOrders.length ? <div className="space-y-2">{userDetail.recentOrders.map((o) => <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm"><span><span className="font-mono text-primary">{o.orderNo}</span><span className="ml-2 text-muted-foreground">{o.items.map((i) => i.name).join(', ')}</span></span><span className="text-right"><span className="block font-semibold">{formatTHB(o.total)}</span><span className="text-xs text-muted-foreground">{ORDER_STATUS[o.status]?.label ?? o.status}</span></span></div>)}</div> : <p className="text-xs text-muted-foreground">ยังไม่มีคำสั่งซื้อ</p>}
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold">ธุรกรรมกระเป๋าเงินล่าสุด</h3>
                {userDetail.walletTx.length ? <div className="max-h-56 space-y-2 overflow-y-auto">{userDetail.walletTx.map((tx) => <div key={tx.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/30 px-3 py-2 text-sm"><span><span className="block font-medium">{tx.description}</span><span className="text-[11px] text-muted-foreground">{tx.refCode} · {formatDateTime(tx.createdAt)}</span></span><span className={`font-semibold ${tx.direction === 'IN' ? 'text-emerald-300' : 'text-rose-300'}`}>{tx.direction === 'IN' ? '+' : '−'}{formatTHB(tx.amount)}<span className="block text-right text-[10px] font-normal text-muted-foreground">คงเหลือ {formatTHB(tx.balanceAfter)}</span></span></div>)}</div> : <p className="text-xs text-muted-foreground">ยังไม่มีธุรกรรมในกระเป๋า</p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ================= ตั้งค่าร้าน =================

function SettingsTab() {
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ settings: Settings }>('/api/admin/settings', { silent: true })
      .then((d) => setSettings(d.settings))
      .finally(() => setLoading(false));
  }, []);

  const fields: { key: string; label: string; icon?: React.ComponentType<{ className?: string }>; placeholder?: string }[] = [
    { key: 'store_tagline', label: 'คำโปรยร้าน' },
    { key: 'hero_title', label: 'หัวข้อ Hero Banner' },
    { key: 'hero_subtitle', label: 'ข้อความรอง Hero Banner' },
    { key: 'home_id_title', label: 'หัวข้อหมวดหมู่ไอดีเกม (หน้าแรก)' },
    { key: 'home_id_subtitle', label: 'คำอธิบายหมวดหมู่ไอดีเกม (หน้าแรก)' },
    { key: 'home_topup_title', label: 'หัวข้อหมวดหมู่เติมเกม (หน้าแรก)' },
    { key: 'home_topup_subtitle', label: 'คำอธิบายหมวดหมู่เติมเกม (หน้าแรก)' },
    { key: 'announcement', label: 'ข้อความประกาศ (แถบบนหัวเว็บ)', icon: Megaphone },
    { key: 'contact_line', label: 'LINE ID', icon: MessageCircle },
    { key: 'contact_facebook', label: 'Facebook', icon: MessageCircle },
    { key: 'contact_phone', label: 'เบอร์โทรศัพท์', icon: Phone },
    { key: 'contact_email', label: 'อีเมล', icon: Mail },
    { key: 'contact_hours', label: 'เวลาทำการ', icon: Clock },
    { key: 'policy_delivery', label: 'นโยบายการส่งมอบ' },
    { key: 'policy_warranty', label: 'นโยบายการรับประกัน' },
  ];

  const siteTextFields = [
    { key: 'hero_badge_text', label: 'ข้อความป้ายเหนือหัวข้อหน้าแรก' },
    { key: 'hero_white_text', label: 'ข้อความสีขาวของ Hero Banner' },
    { key: 'hero_button_products', label: 'ข้อความปุ่มดูสินค้าไอดีเกม' },
    { key: 'hero_button_topup', label: 'ข้อความปุ่มเติมเกม' },
    { key: 'trust_1_title', label: 'จุดเด่น 1 — หัวข้อ' },
    { key: 'trust_1_desc', label: 'จุดเด่น 1 — คำอธิบาย' },
    { key: 'trust_2_title', label: 'จุดเด่น 2 — หัวข้อ' },
    { key: 'trust_2_desc', label: 'จุดเด่น 2 — คำอธิบาย' },
    { key: 'trust_3_title', label: 'จุดเด่น 3 — หัวข้อ' },
    { key: 'trust_3_desc', label: 'จุดเด่น 3 — คำอธิบาย' },
    { key: 'trust_4_title', label: 'จุดเด่น 4 — หัวข้อ' },
    { key: 'trust_4_desc', label: 'จุดเด่น 4 — คำอธิบาย' },
    { key: 'footer_description', label: 'คำอธิบายร้านส่วนท้ายเว็บ' },
    { key: 'loading_title', label: 'ข้อความหน้าโหลด' },
    { key: 'loading_subtitle', label: 'ข้อความรองหน้าโหลด' },
  ];
  const siteImageFields = [
    { key: 'home_background_image', label: 'รูปพื้นหลังหน้าแรก (แสดงเฉพาะหน้าหลัก)' },
    { key: 'hero_background_image', label: 'รูปภาพ Hero Banner (แสดงแทนข้อความหน้าแรก)' },
    { key: 'loader_logo', label: 'โลโก้หน้าโหลด' },
    { key: 'loader_background_image', label: 'ภาพพื้นหลังหน้าโหลด' },
    { key: 'robux_package_logo', label: 'โลโก้ Robux บนการ์ดแพ็กเกจ' },
    { key: 'announcement_image', label: 'ไอคอนภาพแถบประกาศ' },
    { key: 'trust_1_image', label: 'ภาพจุดเด่น 1' },
    { key: 'trust_2_image', label: 'ภาพจุดเด่น 2' },
    { key: 'trust_3_image', label: 'ภาพจุดเด่น 3' },
    { key: 'trust_4_image', label: 'ภาพจุดเด่น 4' },
  ];

  const themeColors = [{key:'theme_primary',label:'สีหลักของเว็บ',help:'ปุ่มหลัก ลิงก์ และจุดเน้น'},{key:'theme_background',label:'สีพื้นหลังเว็บไซต์',help:'พื้นหลังทุกหน้า'},{key:'theme_surface',label:'สีพื้นการ์ดและกล่อง',help:'การ์ดสินค้าและเมนู'},{key:'theme_text',label:'สีตัวอักษรหลัก',help:'หัวข้อและเนื้อหาหลัก'},{key:'theme_muted',label:'สีข้อความรอง',help:'คำอธิบาย'},{key:'theme_border',label:'สีเส้นขอบ',help:'กรอบและเส้นแบ่ง'},{key:'theme_icon_color',label:'สีไอคอน UI',help:'สีไอคอนทั่วไปในเมนูและส่วนประกอบ'}];
  const presetThemes = [{name:'ดำ–ทอง',v:['#c89565','#000000','#0a0a0a','#ffffff','#9e9e9e','#242424']},{name:'น้ำเงิน–ฟ้า',v:['#38bdf8','#07111f','#0d1b2d','#f8fafc','#9fb3c8','#26384d']},{name:'ม่วง–ชมพู',v:['#d879ff','#100817','#1d1028','#fff7ff','#c5a9d1','#392344']},{name:'เขียว–มิ้นต์',v:['#34d399','#06130f','#0d211a','#f0fdf4','#9ab8a9','#244234']},{name:'แดง–ดำ',v:['#fb7185','#14090b','#241216','#fff1f2','#c9aeb2','#43242b']}];
  const bankFields: { key: string; label: string; placeholder?: string }[] = [
    { key: 'bank_name', label: 'ชื่อธนาคาร', placeholder: 'เช่น ธนาคารกสิกรไทย (KBank)' },
    { key: 'bank_account_name', label: 'ชื่อบัญชีร้าน' },
    { key: 'bank_account_number', label: 'เลขบัญชี', placeholder: 'เช่น 123-4-56789-0' },
    { key: 'bank_promptpay', label: 'พร้อมเพย์ / เบอร์รับเงิน', placeholder: 'เช่น 08x-xxx-xxxx' },
  ];

  async function save() {
    const youtubeUrl = (settings.loader_music_youtube_url ?? '').trim();
    if (youtubeUrl && !/^https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)/i.test(youtubeUrl)) {
      toast({ title: 'ลิงก์ YouTube ไม่ถูกต้อง', description: 'กรุณาใส่ลิงก์ YouTube เช่น https://youtu.be/รหัสวิดีโอ', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      await api('/api/admin/settings', { method: 'PATCH', body: JSON.stringify({ settings }) });
      window.dispatchEvent(new Event('lrapx-settings-updated'));
      toast({ title: 'บันทึกตั้งค่าร้านสำเร็จ', description: 'หน้าเว็บหลักและหน้าเติมเงินจะใช้ค่าใหม่ทันที' });
    } catch {
      // toast จาก api()
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="h-64 rounded-2xl bg-secondary/30 animate-pulse" />;

  return (
    <div className="space-y-5">
      <div className="gaming-card border border-primary/40 p-6 space-y-3">
        <div>
          <h3 className="font-display font-semibold mb-1">เพลงหน้าเริ่มต้นเว็บไซต์</h3>
          <p className="text-xs text-muted-foreground">ใส่ลิงก์ YouTube เพื่อเปลี่ยนเพลงที่ปุ่มลำโพงบนหน้ากดเข้าเว็บไซต์จะเล่น รองรับลิงก์ youtu.be และ youtube.com ผู้เข้าชมต้องแตะปุ่มลำโพงเพื่อเริ่มเล่นตามข้อจำกัดของเบราว์เซอร์</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="loader-music-youtube-url">ลิงก์เพลงจาก YouTube</Label>
          <Input id="loader-music-youtube-url" type="url" value={settings.loader_music_youtube_url ?? ""} onChange={(e) => setSettings((current) => ({ ...current, loader_music_youtube_url: e.target.value }))} placeholder="https://youtu.be/xxxxxxxxxxx" className="bg-secondary/60" />
          <p className="text-xs text-muted-foreground">เว้นว่างเพื่อใช้เพลงเริ่มต้นของร้าน จากนั้นกด “บันทึกทั้งหมด”</p>
        </div>
      </div>
      <div className="sticky top-2 z-20 flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-background/95 p-3 shadow-lg backdrop-blur"><div><b className="text-sm">บันทึกการเปลี่ยนแปลง</b><p className="text-xs text-muted-foreground">แก้ไขหลายส่วนแล้วบันทึกได้จากตรงนี้</p></div><Button onClick={save} disabled={saving} className="bg-primary text-primary-foreground">{saving&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}บันทึกทั้งหมด</Button></div>
      <div className="gaming-card p-6 space-y-4">
        <div>
          <h3 className="font-display font-semibold mb-1">แบรนด์ร้านค้า</h3>
          <p className="text-xs text-muted-foreground">ตั้งชื่อร้านและอัปโหลดโลโก้ที่จะแสดงบนหัวเว็บ เมนูด้านข้าง และท้ายเว็บ</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="st-store_name">ชื่อร้าน</Label>
            <Input id="st-store_name" value={settings.store_name ?? 'LrapX Store'} onChange={(e) => setSettings((s) => ({ ...s, store_name: e.target.value }))} placeholder="ชื่อร้าน" className="bg-secondary/60" />
          </div>
          <div className="space-y-1.5">
            <Label>โลโก้ร้าน (แนะนำ PNG พื้นหลังโปร่งใส)</Label>
            <SingleImageUpload value={settings.store_logo ?? ''} onChange={(url) => setSettings((s) => ({ ...s, store_logo: url }))} label="อัปโหลดโลโก้ร้าน" aspect="aspect-square max-w-40" />
          </div>
        </div>
      </div>
      <div className="gaming-card p-6 space-y-5">
        <h3 className="font-display font-semibold text-lg">🎨 ปรับแต่งธีมและสีเว็บไซต์</h3>
        <p className="text-sm text-muted-foreground">เลือกชุดสีสำเร็จรูป หรือกดช่องสีเพื่อเลือกเอง สีจะใช้กับพื้นหลัง การ์ด ปุ่ม และตัวอักษร</p>
        <div className="flex flex-wrap gap-2">{presetThemes.map((p)=><button key={p.name} type="button" onClick={()=>setSettings((s)=>({...s,theme_primary:p.v[0],theme_background:p.v[1],theme_surface:p.v[2],theme_text:p.v[3],theme_muted:p.v[4],theme_border:p.v[5]}))} className="rounded-lg border border-border px-3 py-2 text-sm">{p.name}</button>)}</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{themeColors.map((f)=><div key={f.key} className="rounded-xl border border-border p-3"><Label htmlFor={f.key}>{f.label}</Label><p className="my-1 text-xs text-muted-foreground">{f.help}</p><div className="flex items-center gap-2"><input id={f.key} type="color" value={settings[f.key] || ({theme_primary:'#c89565',theme_background:'#000000',theme_surface:'#0a0a0a',theme_text:'#ffffff',theme_muted:'#9e9e9e',theme_border:'#242424',theme_icon_color:'#c89565'} as Record<string,string>)[f.key]} onChange={(e)=>setSettings((s)=>({...s,[f.key]:e.target.value}))} className="h-10 w-12 rounded border bg-transparent p-1"/><Input value={settings[f.key]||''} placeholder="ค่าเริ่มต้น" onChange={(e)=>setSettings((s)=>({...s,[f.key]:e.target.value}))}/></div></div>)}</div>
        <div className="max-w-md"><Label>ความหนาเส้นไอคอน</Label><select value={settings.theme_icon_weight||'2'} onChange={(e)=>setSettings((s)=>({...s,theme_icon_weight:e.target.value}))} className="mt-2 h-10 w-full rounded-md border bg-secondary px-3"><option value="1.5">บาง</option><option value="2">มาตรฐาน</option><option value="2.5">หนา</option></select><p className="mt-1 text-xs text-muted-foreground">ปรับน้ำหนักเส้นของไอคอน UI ที่ใช้ชุดไอคอน Lucide</p></div>
        <div className="grid gap-3 sm:grid-cols-2"><div><Label>ความโค้งของมุม</Label><select value={settings.theme_radius||'12'} onChange={(e)=>setSettings((s)=>({...s,theme_radius:e.target.value}))} className="mt-2 h-10 w-full rounded-md border bg-secondary px-3"><option value="6">เหลี่ยม 6px</option><option value="12">มาตรฐาน 12px</option><option value="18">โค้ง 18px</option><option value="24">โค้งมาก 24px</option></select><p className="mt-1 text-xs text-muted-foreground">กำหนดมุมโค้งของการ์ดและช่องต่าง ๆ</p></div><div><Label>พื้นผิวการ์ด</Label><select value={settings.theme_card_style||'gradient'} onChange={(e)=>setSettings((s)=>({...s,theme_card_style:e.target.value}))} className="mt-2 h-10 w-full rounded-md border bg-secondary px-3"><option value="gradient">ไล่เฉดสี</option><option value="flat">สีเรียบ</option><option value="glass">กระจกโปร่งแสง</option></select><p className="mt-1 text-xs text-muted-foreground">เปลี่ยนลักษณะพื้นหลังของการ์ด</p></div></div>
        <div className="rounded-xl border p-4" style={{backgroundColor:settings.theme_background||'#000000',color:settings.theme_text||'#ffffff'}}><b>ตัวอย่างธีม</b><div className="mt-2 rounded-lg border p-4" style={{backgroundColor:settings.theme_surface||'#0a0a0a',borderColor:settings.theme_border||'#242424'}}><b>ตัวอย่างการ์ด</b><p className="text-sm" style={{color:settings.theme_muted||'#9e9e9e'}}>คำอธิบายสินค้าและรายละเอียด</p><button type="button" className="mt-2 rounded px-4 py-2" style={{backgroundColor:settings.theme_primary||'#c89565',color:'#fff'}}>ปุ่มตัวอย่าง</button></div></div>
      </div>
      <div className="gaming-card p-6">
        <h3 className="font-display font-semibold mb-4">ข้อมูลร้านและช่องทางติดต่อ</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`st-${f.key}`} className="flex items-center gap-1.5 text-sm">
                {f.icon && <f.icon className="h-3.5 w-3.5 text-muted-foreground" />} {f.label}
              </Label>
              {f.key === 'hero_subtitle' ? (
                <Textarea
                  id={`st-${f.key}`}
                  rows={4}
                  value={settings[f.key] ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, [f.key]: e.target.value }))}
                  placeholder="คำอธิบายที่แสดงใต้หัวข้อ Hero Banner"
                  className="bg-secondary/60"
                />
              ) : (
                <Input
                  id={`st-${f.key}`}
                  value={settings[f.key] ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, [f.key]: e.target.value }))}
                  className="bg-secondary/60"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="gaming-card border border-primary/40 p-6 space-y-4">
        <div>
          <h3 className="font-display font-semibold mb-1">รูปมุมซ้ายบนของ Hero Banner</h3>
          <p className="text-xs text-muted-foreground">อัปโหลดรูปแล้วปรับขนาดให้พอดีได้ รูป PNG ที่มีพื้นหลังโปร่งใสจะแสดงโดยไม่มีพื้นสีหรือกรอบเพิ่ม</p>
        </div>
        <div className="max-w-xl">
          <SingleImageUpload
            value={settings.hero_corner_image ?? ''}
            onChange={(url) => setSettings((current) => ({ ...current, hero_corner_image: url }))}
            label="เลือกรูปมุมซ้ายบน Hero Banner"
            aspect="aspect-[3/1]"
          />
        </div>
        <div className="max-w-xl space-y-2 rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="hero-corner-width">ขนาดรูปมุมซ้ายบน</Label>
            <span className="text-sm font-semibold tabular-nums">{Math.min(100, Math.max(10, Number(settings.hero_corner_width) || 38))}%</span>
          </div>
          <input
            id="hero-corner-width"
            type="range"
            min="10"
            max="100"
            step="1"
            value={Math.min(100, Math.max(10, Number(settings.hero_corner_width) || 38))}
            onChange={(event) => setSettings((current) => ({ ...current, hero_corner_width: event.target.value }))}
            className="w-full accent-primary"
          />
          <p className="text-xs text-muted-foreground">เลื่อนเพื่อย่อหรือขยายรูป จากนั้นกด “บันทึกทั้งหมด”</p>
        </div>
        <div className="max-w-xl space-y-2 rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="hero-corner-offset-y">ตำแหน่งแนวตั้ง (ขึ้น–ลง)</Label>
            <span className="text-sm font-semibold tabular-nums">{Number(settings.hero_corner_offset_y) || 0}px</span>
          </div>
          <input
            id="hero-corner-offset-y"
            type="range"
            min="-150"
            max="300"
            step="1"
            value={Math.min(300, Math.max(-150, Number(settings.hero_corner_offset_y) || 0))}
            onChange={(event) => setSettings((current) => ({ ...current, hero_corner_offset_y: event.target.value }))}
            className="w-full accent-primary"
          />
          <p className="text-xs text-muted-foreground">เลื่อนไปทางซ้ายเพื่อขยับขึ้น และทางขวาเพื่อขยับลง จากนั้นกด “บันทึกทั้งหมด”</p>
        </div>
      </div>
      <div className="gaming-card p-6 space-y-4">
        <div>
          <h3 className="font-display font-semibold mb-1">แก้ไขข้อความในเว็บไซต์</h3>
          <p className="text-xs text-muted-foreground">แก้หัวข้อ ป้ายประกาศ ปุ่ม จุดเด่นหน้าแรก และข้อความส่วนท้ายเว็บไซต์</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {siteTextFields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label htmlFor={`st-${f.key}`}>{f.label}</Label>
              <Input id={`st-${f.key}`} value={settings[f.key] ?? ''} onChange={(e) => setSettings((s) => ({ ...s, [f.key]: e.target.value }))} className="bg-secondary/60" />
            </div>
          ))}
        </div>
      </div>
      <div className="gaming-card p-6 space-y-4">
        <div>
          <h3 className="font-display font-semibold mb-1">✨ ตั้งค่าแสงกวาดผ่านรูปภาพ</h3>
          <p className="text-xs text-muted-foreground">แสงสีขาวทองจะกวาดจากซ้ายไปขวา 1 ครั้ง แล้วเว้น 30 วินาทีก่อนกวาดครั้งถัดไป เลือกตำแหน่งที่ต้องการได้หลายรายการ</p>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
          <span className="text-sm font-medium">เปิดใช้งานเอฟเฟกต์แสง</span>
          <Switch checked={settings.motion_shine_enabled === 'true'} onCheckedChange={(v) => setSettings((s) => ({ ...s, motion_shine_enabled: String(v) }))} />
        </label>
        <div className="space-y-2">
          <Label>เลือกตำแหน่งที่ให้แสงกวาดผ่าน (เลือกได้หลายรายการ)</Label>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { key: 'hero', label: 'Hero Banner หน้าแรก' },
              { key: 'store_logo', label: 'โลโก้ร้านบนหัวเว็บ' },
              { key: 'loader_logo', label: 'โลโก้หน้าโหลด' },
              { key: 'loader_background', label: 'พื้นหลังหน้าโหลด' },
              { key: 'robux_logo', label: 'โลโก้ Robux' },
              { key: 'announcement', label: 'ภาพแถบประกาศ' },
              { key: 'trust_1', label: 'ภาพจุดเด่น 1' },
              { key: 'trust_2', label: 'ภาพจุดเด่น 2' },
              { key: 'trust_3', label: 'ภาพจุดเด่น 3' },
              { key: 'trust_4', label: 'ภาพจุดเด่น 4' },
            ].map((item) => {
              const selected = (settings.motion_shine_targets ?? 'hero,store_logo').split(',').filter(Boolean);
              return <label key={item.key} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
                <input type="checkbox" checked={selected.includes(item.key)} onChange={(e) => setSettings((s) => {
                  const current = (s.motion_shine_targets ?? 'hero,store_logo').split(',').filter(Boolean);
                  const next = e.target.checked ? [...new Set([...current, item.key])] : current.filter((key) => key !== item.key);
                  return { ...s, motion_shine_targets: next.join(',') };
                })} className="h-4 w-4 accent-primary" />
                {item.label}
              </label>;
            })}
          </div>
        </div>
        <div className="max-w-sm space-y-1.5">
          <Label>ความเร็วในการกวาดแสง</Label>
          <select value={settings.motion_shine_speed || '1200'} onChange={(e) => setSettings((s) => ({ ...s, motion_shine_speed: e.target.value }))} className="h-10 w-full rounded-md border bg-secondary px-3">
            <option value="700">เร็วมาก</option><option value="1200">ปกติ</option><option value="2000">ช้า</option>
          </select>
          <p className="text-xs text-muted-foreground">ความเร็วนี้มีผลเฉพาะช่วงที่แสงกำลังกวาด ส่วนช่วงพักยังคง 30 วินาที</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">ตัวอย่างแสงกวาด</p>
          <div className="shine-sweep shine-preview relative mt-2 h-16 overflow-hidden rounded-lg border border-primary/30 bg-gradient-to-r from-[#171717] via-[#c89565] to-[#171717]">
            <span className="shine-sweep-overlay" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="gaming-card p-6 space-y-4">
        <div>
          <h3 className="font-display font-semibold mb-1">จัดการภาพในเว็บไซต์</h3>
          <p className="text-xs text-muted-foreground">อัปโหลดหรือเปลี่ยนภาพได้จากตรงนี้ รองรับ PNG, JPG, WEBP และ GIF เคลื่อนไหว สูงสุด 8MB ต่อภาพ</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {siteImageFields.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label>{f.label}</Label>
              <SingleImageUpload value={settings[f.key] ?? ''} onChange={(url) => setSettings((s) => ({ ...s, [f.key]: url }))} label={`อัปโหลด${f.label}`} aspect="aspect-video" />
            </div>
          ))}
        </div>
      </div>
      {/* ช่องทางรับเงิน — โลโก้แสดงหน้าชื่อช่องทางในหน้าเติมเงิน */}
      <div className="gaming-card p-6 space-y-5">
        <div>
          <h3 className="font-display font-semibold mb-1">ช่องทางรับเงิน (หน้าเติมเงิน)</h3>
          <p className="text-xs text-muted-foreground">ลูกค้าจะเห็นสองช่องทางนี้ในหน้า «เติมเงินเข้ากระเป๋า» — แก้ค่าได้เลยแล้วกดบันทึก หน้าเว็บหลักจะเปลี่ยนตามทันที</p>
        </div>

        {/* TrueMoney Wallet */}
        <div className="rounded-2xl border border-border bg-secondary/30 p-4">
          <div className="flex items-center gap-3 mb-3">
            <img src={settings.truemoney_logo || '/images/payment-truemoney.svg'} alt="TrueMoney Wallet" className="h-10 w-10 object-contain" />
            <div>
              <div className="font-display font-semibold text-sm">TrueMoney Wallet</div>
              <div className="text-[11px] text-muted-foreground">ลูกค้าโอนเข้าวอลเล็ทของร้าน แนบสลิป และรอแอดมินตรวจสอบ/อนุมัติ</div>
            </div>
          </div>
          <div className="mb-3 space-y-1.5">
            <Label>โลโก้ TrueMoney Wallet ที่แสดงหน้าเติมเงิน</Label>
            <SingleImageUpload value={settings.truemoney_logo ?? ''} onChange={(url) => setSettings((s) => ({ ...s, truemoney_logo: url }))} label="อัปโหลดโลโก้ TrueMoney" aspect="aspect-square max-w-32" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-truemoney-name">ชื่อบัญชี TrueMoney Wallet</Label>
            <Input
              id="st-truemoney-name"
              value={settings.truemoney_account_name ?? ''}
              onChange={(e) => setSettings((s) => ({ ...s, truemoney_account_name: e.target.value }))}
              placeholder="ชื่อเจ้าของ Wallet ตามที่ EasySlip แสดง"
              className="bg-secondary/60"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="st-truemoney" className="flex items-center gap-1.5 text-sm"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> เบอร์ TrueMoney Wallet ของร้าน (ถ้ามี — จะแสดงให้ลูกค้าดูในหน้าเติมเงิน)</Label>
            <Input
              id="st-truemoney"
              value={settings.truemoney_phone ?? ''}
              onChange={(e) => setSettings((s) => ({ ...s, truemoney_phone: e.target.value }))}
              placeholder="เช่น 08x-xxx-xxxx" className="bg-secondary/60"
            />
          </div>
        </div>

        {/* ธนาคาร — KBank */}
        <div className="rounded-2xl border border-border bg-secondary/30 p-4">
          <div className="flex items-center gap-3 mb-3">
            <img src={settings.kbank_logo || '/images/payment-kbank.svg'} alt="ธนาคารกสิกรไทย" className="h-10 w-10 object-contain" />
            <div>
              <div className="font-display font-semibold text-sm">โอนเงินผ่านธนาคาร — {settings.bank_name || 'ธนาคารกสิกรไทย (KBank)'}</div>
              <div className="text-[11px] text-muted-foreground">ลูกค้าโอนเข้าบัญชี/สแกน QR แล้วแนบสลิป — แอดมินตรวจสลิปและกดอนุมัติ</div>
            </div>
          </div>
          <div className="mb-3 space-y-1.5">
            <Label>โลโก้ธนาคารกสิกรไทยที่แสดงหน้าเติมเงิน</Label>
            <SingleImageUpload value={settings.kbank_logo ?? ''} onChange={(url) => setSettings((s) => ({ ...s, kbank_logo: url }))} label="อัปโหลดโลโก้ธนาคารกสิกรไทย" aspect="aspect-square max-w-32" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {bankFields.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={`st-${f.key}`} className="flex items-center gap-1.5 text-sm"><Landmark className="h-3.5 w-3.5 text-muted-foreground" /> {f.label}</Label>
                <Input
                  id={`st-${f.key}`}
                  value={settings[f.key] ?? ''}
                  onChange={(e) => setSettings((s) => ({ ...s, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="bg-secondary/60"
                />
              </div>
            ))}
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="flex items-center gap-1.5 text-sm"><Landmark className="h-3.5 w-3.5 text-muted-foreground" /> QR PromptPay / QR บัญชีร้าน (แสดงในหน้าเติมเงินถ้าอัปโหลด)</Label>
              <SingleImageUpload
                value={settings.bank_qr_image ?? ''}
                onChange={(url) => setSettings((s) => ({ ...s, bank_qr_image: url }))}
                label="อัปโหลดภาพ QR สำหรับลูกค้าสแกนจ่าย"
                aspect="aspect-square max-w-52"
              />
            </div>
          </div>
        </div>

        <Button className="h-11 px-8 btn-neon bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white" onClick={save} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกตั้งค่าทั้งหมด
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        ชื่อร้านและโลโก้เปลี่ยนได้จากส่วน «แบรนด์ร้านค้า» ด้านบน แล้วกดบันทึกตั้งค่าทั้งหมด
      </p>
    </div>
  );
}
