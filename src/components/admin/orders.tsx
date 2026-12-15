/** จัดการคำสั่งซื้อ: ค้นหา/กรองสถานะ+ประเภท+ช่วงเวลา, เลือกหลายรายการเปลี่ยนสถานะพร้อมกัน, ดูรายละเอียด, ส่งออก CSV */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Loader2, Eye, ImageIcon } from 'lucide-react';
import { api, type Order } from '@/lib/client';
import { formatTHB, formatDateTime, ORDER_STATUS, ORDER_TYPE, PAYMENT_METHOD } from '@/lib/format';
import { StatusBadge } from '@/components/shared';
import { AdminCard, SearchBox, ExportCsvButton, BulkBar, RowCheckbox, ConfirmDialog, ImagePreviewDialog, AdminEmpty, TableSkeleton, useDebouncedValue, CopyButton } from './ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';

export function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState('ALL');
  const [type, setType] = useState('ALL');
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [limit, setLimit] = useState(100);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState('PROCESSING');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [edit, setEdit] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState('');
  const [saving, setSaving] = useState(false);
  const [slip, setSlip] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ status, type, q: debouncedQ, limit: String(limit) });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    api<{ orders: Order[] }>(`/api/admin/orders?${params}`, { silent: true })
      .then((d) => setOrders(d.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, type, debouncedQ, from, to, limit]);

  useEffect(() => { queueMicrotask(load); }, [load]);

  function openEdit(o: Order) {
    setEdit(o);
    setNewStatus(o.status);
    setAdminNote(o.adminNote ?? '');
    setDeliveryInfo('');
  }

  async function save() {
    if (!edit) return;
    setSaving(true);
    try {
      await api(`/api/admin/orders/${edit.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus !== edit.status ? newStatus : undefined,
          adminNote,
          ...(deliveryInfo.trim() ? { deliveryInfo: deliveryInfo.trim() } : {}),
        }),
      });
      toast({ title: 'อัปเดตคำสั่งซื้อสำเร็จ' });
      setEdit(null);
      load();
    } catch {
      // toast จาก api()
    } finally {
      setSaving(false);
    }
  }

  const allChecked = orders.length > 0 && orders.every((o) => selected.has(o.id));
  const toggleAll = (v: boolean) => setSelected(v ? new Set(orders.map((o) => o.id)) : new Set());
  const toggleOne = (id: string, v: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (v) next.add(id); else next.delete(id);
      return next;
    });
  };

  async function applyBulk() {
    setBulkBusy(true);
    try {
      const res = await api<{ done: number; failed: string[] }>('/api/admin/orders/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: [...selected], status: bulkStatus }),
      });
      toast({
        title: `เปลี่ยนสถานะสำเร็จ ${res.done} รายการ`,
        description: res.failed.length > 0 ? `${res.failed.length} รายการไม่สำเร็จ (อาจถูกเปลี่ยนไปแล้ว)` : 'ระบบคืนเงิน/คืนสินค้าให้อัตโนมัติเมื่อยกเลิกหรือคืนเงิน',
      });
      setSelected(new Set());
      load();
    } catch {
      // toast จาก api()
    } finally {
      setBulkBusy(false);
    }
  }

  const exportRows = useMemo(
    () => orders.map((o) => [o.orderNo, o.user?.username ?? '', o.user?.email ?? '', ORDER_TYPE[o.type] ?? o.type, o.items.map((i) => i.name).join(' | '), o.total, PAYMENT_METHOD[o.paymentMethod] ?? o.paymentMethod, ORDER_STATUS[o.status]?.label ?? o.status, formatDateTime(o.createdAt)]),
    [orders],
  );

  return (
    <div className="space-y-4">
      <AdminCard>
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchBox value={q} onChange={(value) => { setQ(value); setSelected(new Set()); }} placeholder="ค้นหาเลขคำสั่งซื้อ / ชื่อลูกค้า" />
          <Select value={status} onValueChange={(value) => { setStatus(value); setSelected(new Set()); }}>
            <SelectTrigger className="w-44" aria-label="กรองตามสถานะ"><SelectValue placeholder="สถานะ" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">ทุกสถานะ</SelectItem>
              {Object.keys(ORDER_STATUS).map((s) => <SelectItem key={s} value={s}>{ORDER_STATUS[s].label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={(value) => { setType(value); setSelected(new Set()); }}>
            <SelectTrigger className="w-40" aria-label="กรองตามประเภท"><SelectValue placeholder="ประเภท" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">ทุกประเภท</SelectItem>
              {Object.keys(ORDER_TYPE).map((t) => <SelectItem key={t} value={t}>{ORDER_TYPE[t]}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1.5">
            <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setSelected(new Set()); }} className="w-36" aria-label="วันที่เริ่มต้น" />
            <span className="text-xs text-muted-foreground">ถึง</span>
            <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setSelected(new Set()); }} className="w-36" aria-label="วันที่สิ้นสุด" />
          </div>
          <ExportCsvButton filename="orders.csv" headers={['เลขคำสั่งซื้อ', 'ลูกค้า', 'อีเมล', 'ประเภท', 'รายการ', 'ยอด (บาท)', 'ชำระผ่าน', 'สถานะ', 'วันที่']} rows={exportRows} disabled={loading} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">แสดง {orders.length} รายการ · เลือกหลายรายการเพื่อเปลี่ยนสถานะพร้อมกัน (ยกเลิก/คืนเงินจะคืนเข้ากระเป๋าและคืนสินค้าไอดีอัตโนมัติ)</p>
      </AdminCard>

      <AdminCard className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-secondary/40 text-muted-foreground">
              <tr>
                <th className="w-10 px-3 py-3"><RowCheckbox checked={allChecked} onChange={toggleAll} label="เลือกคำสั่งซื้อทั้งหมด" /></th>
                <th className="px-3 py-3 text-left font-medium">เลขคำสั่งซื้อ</th>
                <th className="px-3 py-3 text-left font-medium">ลูกค้า</th>
                <th className="px-3 py-3 text-left font-medium">รายการ</th>
                <th className="px-3 py-3 text-right font-medium">ยอด</th>
                <th className="hidden px-3 py-3 text-left font-medium lg:table-cell">ชำระผ่าน</th>
                <th className="px-3 py-3 text-center font-medium">สถานะ</th>
                <th className="px-3 py-3 text-right font-medium">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={8}><TableSkeleton rows={6} cols={6} /></td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={8}><AdminEmpty title="ไม่พบคำสั่งซื้อ" description="ลองเปลี่ยนคำค้นหาหรือตัวกรอง หรือเพิ่มช่วงวันที่ให้กว้างขึ้น" /></td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className={`transition hover:bg-secondary/30 ${selected.has(o.id) ? 'bg-primary/5' : ''}`}>
                    <td className="px-3 py-3"><RowCheckbox checked={selected.has(o.id)} onChange={(v) => toggleOne(o.id, v)} label={`เลือก ${o.orderNo}`} /></td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-primary">{o.orderNo}<CopyButton text={o.orderNo} label={`คัดลอก ${o.orderNo}`} /></span>
                      <div className="text-[11px] text-muted-foreground">{formatDateTime(o.createdAt)}</div>
                    </td>
                    <td className="px-3 py-3">{o.user?.username}<div className="text-[11px] text-muted-foreground">{o.user?.email}</div></td>
                    <td className="max-w-56 px-3 py-3"><span className="line-clamp-1">{o.items.map((i) => i.name).join(', ')}</span><span className="text-[11px] text-muted-foreground">{ORDER_TYPE[o.type]}</span></td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-primary">{formatTHB(o.total)}</td>
                    <td className="hidden px-3 py-3 lg:table-cell">
                      {PAYMENT_METHOD[o.paymentMethod]}
                      {o.slipImage && (
                        <button type="button" onClick={() => setSlip(o.slipImage ?? null)} className="mt-0.5 flex items-center gap-1 text-[11px] text-primary underline">
                          <ImageIcon className="h-3 w-3" /> ดูสลิป
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center"><StatusBadge status={o.status} /></td>
                    <td className="px-3 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => openEdit(o)}><Eye className="mr-1 h-3.5 w-3.5" /> ดู / จัดการ</Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {orders.length >= limit && (
        <div className="text-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + 100)}>แสดงเพิ่มอีก 100 รายการ</Button>
        </div>
      )}

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <Select value={bulkStatus} onValueChange={setBulkStatus}>
          <SelectTrigger className="h-8 w-44 bg-background" aria-label="สถานะที่จะเปลี่ยนเป็น"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.keys(ORDER_STATUS).map((s) => <SelectItem key={s} value={s}>{ORDER_STATUS[s].label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" disabled={bulkBusy} onClick={applyBulk}>
          {bulkBusy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />} เปลี่ยนสถานะที่เลือก
        </Button>
      </BulkBar>

      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">จัดการคำสั่งซื้อ {edit?.orderNo}</DialogTitle>
            <DialogDescription>เปลี่ยนสถานะ ใส่ข้อความถึงลูกค้า และส่งข้อมูลการจัดส่ง (ลูกค้าเห็นเฉพาะของตัวเอง)</DialogDescription>
          </DialogHeader>
          {edit && (
            <div className="space-y-4">
              <div className="space-y-1 rounded-xl bg-secondary/40 p-4 text-sm">
                {edit.items.map((i) => (
                  <div key={i.id} className="flex justify-between gap-3"><span className="line-clamp-1">{i.name} × {i.quantity}</span><span className="font-semibold text-primary">{formatTHB(i.price * i.quantity)}</span></div>
                ))}
                <div className="flex justify-between border-t border-border pt-1.5 font-semibold"><span>รวม</span><span className="text-primary">{formatTHB(edit.total)}</span></div>
                <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
                  <span>{PAYMENT_METHOD[edit.paymentMethod]}</span>
                  {edit.slipImage && <button type="button" onClick={() => setSlip(edit.slipImage ?? null)} className="flex items-center gap-1 text-primary underline"><ImageIcon className="h-3 w-3" /> ดูสลิปโอนเงิน</button>}
                </div>
                {edit.paymentMethod === 'WALLET' && <p className="text-xs text-muted-foreground">* ยกเลิก/คืนเงินระบบจะคืนยอดเข้ากระเป๋าลูกค้าอัตโนมัติ</p>}
              </div>
              {edit.contactInfo && (
                <div className="space-y-2 rounded-xl border border-border bg-secondary/30 p-4">
                  <Label>ข้อมูลลูกค้าสำหรับดำเนินการเติมเกม</Label>
                  <div className="space-y-1 text-sm">
                    {(() => {
                      try {
                        const info = JSON.parse(edit.contactInfo) as Record<string, unknown>;
                        const labels: Record<string, string> = { playerId: 'Player ID', robloxUsername: 'Username Roblox', note: 'หมายเหตุ / วิธีรับบริการ' };
                        const rows = Object.entries(info).filter(([key, value]) => value != null && value !== '' && !/pass(word)?|otp|token|secret/i.test(key));
                        return rows.map(([key, value]) => (
                          <div key={key} className="break-words">
                            <span className="text-muted-foreground">{labels[key] ?? key}: </span>
                            <span className="whitespace-pre-wrap">{String(value)}</span>
                          </div>
                        ));
                      } catch {
                        return <p className="whitespace-pre-wrap break-words">{edit.contactInfo}</p>;
                      }
                    })()}
                  </div>
                  <p className="text-xs text-muted-foreground">ข้อมูลส่วนนี้แสดงเฉพาะในหลังบ้านแอดมินที่ได้รับอนุญาต</p>
                </div>
              )}
              {edit.adminNote && (
                <div className="rounded-xl border border-border p-3 text-sm">
                  <span className="text-xs text-muted-foreground">ข้อความเดิมถึงลูกค้า: </span>{edit.adminNote}
                </div>
              )}
              <div className="space-y-1.5">
                <Label>เปลี่ยนสถานะ</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.keys(ORDER_STATUS).map((s) => <SelectItem key={s} value={s}>{ORDER_STATUS[s].label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>ข้อความจากแอดมินถึงลูกค้า</Label>
                <Textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="เช่น กำลังจัดเตรียมของ ขออภัยในความล่าช้า" />
              </div>
              <div className="space-y-1.5">
                <Label>ข้อมูลการส่งมอบ (ลูกค้าเห็นเฉพาะของตัวเอง)</Label>
                <Textarea value={deliveryInfo} onChange={(e) => setDeliveryInfo(e.target.value)} placeholder="เช่น ไอดี: xxx / รหัสผ่าน: yyy (ควรส่งข้อมูลจริงทางช่องทางปลอดภัย)" />
              </div>
              <Button className="h-11 w-full" onClick={save} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกการเปลี่ยนแปลง
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ImagePreviewDialog src={slip} title="สลิปโอนเงิน" onClose={() => setSlip(null)} />
    </div>
  );
}
