/** จัดการคำขอเติมเงิน: กรองสถานะ, ค้นหา, ดูสลิป/ลิงก์อังเปา, อนุมัติ/ปฏิเสธทีละรายการหรือหลายรายการพร้อมกัน, ส่งออก CSV */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Loader2, ImageIcon, ExternalLink } from 'lucide-react';
import { api, type Deposit } from '@/lib/client';
import { formatTHB, formatDateTime, DEPOSIT_STATUS } from '@/lib/format';
import { DepositBadge, DepositChannelChip } from '@/components/shared';
import { AdminCard, SearchBox, ExportCsvButton, BulkBar, RowCheckbox, ConfirmDialog, ImagePreviewDialog, AdminEmpty, TableSkeleton, useDebouncedValue, CopyButton } from './ui';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';

const STATUS_TABS = [
  { value: 'ALL', label: 'ทั้งหมด' },
  { value: 'PENDING', label: 'รอตรวจ' },
  { value: 'SUCCESS', label: 'สำเร็จ' },
  { value: 'REJECTED', label: 'ไม่สำเร็จ' },
];

export function DepositsTab() {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [status, setStatus] = useState('PENDING');
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reject, setReject] = useState<Deposit | null>(null);
  const [bulkReject, setBulkReject] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [bankName, setBankName] = useState('');
  const [slip, setSlip] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ status, q: debouncedQ });
    api<{ deposits: Deposit[] }>(`/api/admin/deposits?${params}`, { silent: true })
      .then((d) => setDeposits(d.deposits))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, debouncedQ]);

  useEffect(() => { queueMicrotask(load); }, [load]);
  useEffect(() => {
    api<{ settings: Record<string, string> }>('/api/data/settings', { silent: true })
      .then((d) => setBankName(d.settings.bank_name ?? ''))
      .catch(() => {});
  }, []);

  async function approve(d: Deposit) {
    setBusy(true);
    try {
      await api(`/api/admin/deposits/${d.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'approve' }) });
      toast({ title: `อนุมัติเติมเงิน ${formatTHB(d.amount)} สำเร็จ`, description: `เงินเข้ากระเป๋าของ ${d.user?.username} แล้ว` });
      load();
    } catch {
      // toast จาก api()
    } finally {
      setBusy(false);
    }
  }

  async function doReject() {
    if (!reject) return;
    setBusy(true);
    try {
      await api(`/api/admin/deposits/${reject.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'reject', adminNote: note.trim() || 'ไม่พบรายการชำระเงิน' }) });
      toast({ title: 'ปฏิเสธคำขอเติมเงินแล้ว' });
      setReject(null);
      setNote('');
      load();
    } catch {
      // toast จาก api()
    } finally {
      setBusy(false);
    }
  }

  async function bulkApprove() {
    setBusy(true);
    try {
      const res = await api<{ done: number; failed: string[] }>('/api/admin/deposits/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: [...selected], action: 'approve' }),
      });
      toast({ title: `อนุมัติสำเร็จ ${res.done} รายการ`, description: res.failed.length > 0 ? `${res.failed.length} รายการข้าม (ถูกตรวจไปแล้ว)` : 'เงินเข้ากระเป๋าลูกค้าแล้ว' });
      setSelected(new Set());
      load();
    } catch {
      // toast จาก api()
    } finally {
      setBusy(false);
    }
  }

  async function bulkDoReject() {
    setBusy(true);
    try {
      const res = await api<{ done: number; failed: string[] }>('/api/admin/deposits/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: [...selected], action: 'reject', adminNote: note.trim() || 'ไม่พบรายการชำระเงิน' }),
      });
      toast({ title: `ปฏิเสธสำเร็จ ${res.done} รายการ` });
      setSelected(new Set());
      setBulkReject(false);
      setNote('');
      load();
    } catch {
      // toast จาก api()
    } finally {
      setBusy(false);
    }
  }

  const pending = deposits.filter((d) => d.status === 'PENDING');
  const allChecked = pending.length > 0 && pending.every((d) => selected.has(d.id));
  const toggleAll = (v: boolean) => setSelected(v ? new Set(pending.map((d) => d.id)) : new Set());
  const toggleOne = (id: string, v: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (v) next.add(id); else next.delete(id);
      return next;
    });
  };

  const exportRows = useMemo(
    () => deposits.map((d) => [d.refNo, d.user?.username ?? '', d.user?.email ?? '', d.method, d.amount, DEPOSIT_STATUS[d.status]?.label ?? d.status, formatDateTime(d.createdAt)]),
    [deposits],
  );

  return (
    <div className="space-y-4">
      <AdminCard>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="กรองตามสถานะ">
            {STATUS_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={status === t.value}
                onClick={() => { setStatus(t.value); setSelected(new Set()); }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${status === t.value ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 text-muted-foreground hover:text-foreground'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <SearchBox value={q} onChange={(value) => { setQ(value); setSelected(new Set()); }} placeholder="ค้นหาเลขอ้างอิง / ชื่อลูกค้า" />
          <ExportCsvButton filename="deposits.csv" headers={['เลขอ้างอิง', 'ลูกค้า', 'อีเมล', 'ช่องทาง', 'จำนวน (บาท)', 'สถานะ', 'วันที่']} rows={exportRows} disabled={loading} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">EasySlip ตรวจสลิปและยอดเงินก่อนสร้างคำขอแล้ว แต่แอดมินต้องตรวจสอบผู้รับและหลักฐานอีกครั้งก่อนกดอนุมัติ เงินจะเข้ากระเป๋าหลังอนุมัติเท่านั้น</p>
      </AdminCard>

      <AdminCard className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-secondary/40 text-muted-foreground">
              <tr>
                <th className="w-10 px-3 py-3"><RowCheckbox checked={allChecked} onChange={toggleAll} label="เลือกคำขอรอตรวจทั้งหมด" /></th>
                <th className="px-3 py-3 text-left font-medium">เลขอ้างอิง</th>
                <th className="px-3 py-3 text-left font-medium">สมาชิก</th>
                <th className="px-3 py-3 text-left font-medium">ช่องทาง</th>
                <th className="px-3 py-3 text-right font-medium">จำนวน</th>
                <th className="px-3 py-3 text-left font-medium">หลักฐาน</th>
                <th className="px-3 py-3 text-center font-medium">สถานะ</th>
                <th className="px-3 py-3 text-right font-medium">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={8}><TableSkeleton rows={6} cols={6} /></td></tr>
              ) : deposits.length === 0 ? (
                <tr><td colSpan={8}><AdminEmpty title="ไม่มีคำขอเติมเงิน" description="เมื่อลูกค้าส่งคำขอเติมเงิน จะปรากฏที่นี่ให้ตรวจและอนุมัติ" /></td></tr>
              ) : (
                deposits.map((d) => (
                  <tr key={d.id} className={`transition hover:bg-secondary/30 ${selected.has(d.id) ? 'bg-primary/5' : ''}`}>
                    <td className="px-3 py-3">
                      {d.status === 'PENDING' ? <RowCheckbox checked={selected.has(d.id)} onChange={(v) => toggleOne(d.id, v)} label={`เลือก ${d.refNo}`} /> : null}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-mono text-xs">{d.refNo}<CopyButton text={d.refNo} label={`คัดลอก ${d.refNo}`} /></span>
                      <div className="text-[11px] text-muted-foreground">{formatDateTime(d.createdAt)}</div>
                    </td>
                    <td className="px-3 py-3">{d.user?.username}<div className="text-[11px] text-muted-foreground">{d.user?.email}</div></td>
                    <td className="px-3 py-3"><DepositChannelChip method={d.method} bankName={bankName} /></td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-primary">{formatTHB(d.amount)}</td>
                    <td className="max-w-48 px-3 py-3">
                      <div className="flex flex-col gap-1">
                        {d.angpaoLink && (
                          <a href={d.angpaoLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary underline">
                            <ExternalLink className="h-3 w-3" /> เปิดลิงก์อังเปา
                          </a>
                        )}
                        {d.slipImage && (
                          <button type="button" onClick={() => setSlip(d.slipImage ?? null)} className="inline-flex items-center gap-1 text-xs text-primary underline">
                            <ImageIcon className="h-3 w-3" /> ดูสลิป
                          </button>
                        )}
                        {!d.angpaoLink && !d.slipImage && <span className="text-xs text-muted-foreground">-</span>}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <DepositBadge status={d.status} />
                      {d.adminNote && <div className="mt-1 line-clamp-1 text-[11px] text-muted-foreground" title={d.adminNote}>{d.adminNote}</div>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      {d.status === 'PENDING' ? (
                        <>
                          <Button size="sm" className="mr-1.5 bg-emerald-600 text-white hover:bg-emerald-500" disabled={busy} onClick={() => approve(d)}>
                            <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> อนุมัติ
                          </Button>
                          <Button size="sm" variant="outline" className="border-destructive/40 text-rose-300 hover:bg-rose-500/10 hover:text-rose-300" disabled={busy} onClick={() => { setReject(d); setNote(''); }}>
                            <XCircle className="mr-1 h-3.5 w-3.5" /> ปฏิเสธ
                          </Button>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">ตรวจแล้ว {d.reviewedAt ? formatDateTime(d.reviewedAt) : ''}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminCard>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <Button size="sm" className="bg-emerald-600 text-white hover:bg-emerald-500" disabled={busy} onClick={bulkApprove}>
          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> อนุมัติที่เลือก
        </Button>
        <Button size="sm" variant="outline" className="border-destructive/40 text-rose-300 hover:bg-rose-500/10 hover:text-rose-300" disabled={busy} onClick={() => { setBulkReject(true); setNote(''); }}>
          <XCircle className="mr-1.5 h-3.5 w-3.5" /> ปฏิเสธที่เลือก
        </Button>
      </BulkBar>

      <ConfirmDialog
        open={!!reject}
        onOpenChange={(v) => !v && setReject(null)}
        title={`ปฏิเสธคำขอ ${reject?.refNo ?? ''}`}
        description="ระบุเหตุผลเพื่อแจ้งลูกค้า (ลูกค้าเห็นข้อความนี้)"
        confirmLabel="ยืนยันปฏิเสธ"
        busy={busy}
        onConfirm={doReject}
      >
        <div className="mt-3 space-y-1.5">
          <label className="text-xs font-medium">เหตุผลที่ปฏิเสธ</label>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น ยอดเงินหรือผู้รับไม่ตรงกับรายการ" maxLength={300} />
        </div>
      </ConfirmDialog>
      <DialogBulkReject open={bulkReject} onOpenChange={setBulkReject} note={note} setNote={setNote} busy={busy} onConfirm={bulkDoReject} count={selected.size} />
      <ImagePreviewDialog src={slip} title="สลิปโอนเงิน" onClose={() => setSlip(null)} />
    </div>
  );
}

function DialogBulkReject({ open, onOpenChange, note, setNote, busy, onConfirm, count }: {
  open: boolean; onOpenChange: (v: boolean) => void; note: string; setNote: (v: string) => void; busy: boolean; onConfirm: () => void; count: number;
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`ปฏิเสธ ${count} คำขอที่เลือก`}
      description="ระบุเหตุผลเพื่อแจ้งลูกค้า (ลูกค้าเห็นข้อความนี้)"
      confirmLabel="ยืนยันปฏิเสธทั้งหมด"
      busy={busy}
      onConfirm={onConfirm}
    >
      <div className="mt-3 space-y-1.5">
        <label className="text-xs font-medium">เหตุผลที่ปฏิเสธ</label>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น ยอดเงินหรือผู้รับไม่ตรงกับรายการ" maxLength={300} />
      </div>
    </ConfirmDialog>
  );
}
