/** จัดการรีวิว: กลั่นกรอง, ค้นหา, ดูคะแนนเฉลี่ย, ส่งออก CSV และลบรีวิวไม่เหมาะสม */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareText, Star, Eye, EyeOff, Trash2, Loader2 } from 'lucide-react';
import { api, type Review } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { AdminCard, AdminCardHeader, SearchBox, ExportCsvButton, ConfirmDialog, AdminEmpty, TableSkeleton, useDebouncedValue } from './ui';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

type ReviewData = {
  reviews: Review[];
  summary: { avgRating: number; approvedCount: number; pendingCount: number };
};

export function ReviewsTab() {
  const [data, setData] = useState<ReviewData | null>(null);
  const [filter, setFilter] = useState('pending');
  const [q, setQ] = useState('');
  const debouncedQ = useDebouncedValue(q);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ q: debouncedQ });
    if (filter === 'pending') params.set('approved', 'false');
    if (filter === 'approved') params.set('approved', 'true');
    api<ReviewData>(`/api/admin/reviews?${params}`, { silent: true })
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter, debouncedQ]);

  useEffect(() => { queueMicrotask(load); }, [load]);

  async function moderate(review: Review) {
    setBusyId(review.id);
    try {
      await api(`/api/admin/reviews/${review.id}`, { method: 'PATCH', body: JSON.stringify({ approved: !review.approved }) });
      toast({ title: review.approved ? 'ซ่อนรีวิวแล้ว' : 'อนุมัติรีวิวแล้ว', description: review.approved ? 'รีวิวจะไม่แสดงบนหน้าร้าน' : 'รีวิวจะแสดงบนหน้าร้านทันที' });
      load();
    } catch { /* toast จาก api() */ }
    finally { setBusyId(null); }
  }

  async function remove() {
    if (!removeId) return;
    setRemoving(true);
    try {
      await api(`/api/admin/reviews/${removeId}`, { method: 'DELETE' });
      toast({ title: 'ลบรีวิวแล้ว' });
      setRemoveId(null);
      load();
    } catch { /* toast จาก api() */ }
    finally { setRemoving(false); }
  }

  const rows = useMemo(() => (data?.reviews ?? []).map((r) => [r.name, r.user?.username ?? '', r.rating, r.gameTag ?? '', r.comment, r.approved ? 'แสดงแล้ว' : 'รอตรวจ', formatDateTime(r.createdAt)]), [data]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminCard className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300"><Star className="h-5 w-5 fill-current" /></span>
          <div><p className="text-xs text-muted-foreground">คะแนนเฉลี่ย (รีวิวที่แสดง)</p><p className="font-display text-xl font-bold">{(data?.summary.avgRating ?? 0).toFixed(1)} / 5</p></div>
        </AdminCard>
        <AdminCard className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300"><MessageSquareText className="h-5 w-5" /></span>
          <div><p className="text-xs text-muted-foreground">รีวิวที่แสดง</p><p className="font-display text-xl font-bold">{data?.summary.approvedCount ?? 0} รายการ</p></div>
        </AdminCard>
        <AdminCard className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300"><Eye className="h-5 w-5" /></span>
          <div><p className="text-xs text-muted-foreground">รอตรวจสอบ</p><p className="font-display text-xl font-bold">{data?.summary.pendingCount ?? 0} รายการ</p></div>
        </AdminCard>
      </div>

      <AdminCard>
        <AdminCardHeader title="กลั่นกรองรีวิว" description="อนุมัติให้แสดงบนหน้าร้าน หรือซ่อนรีวิวที่ไม่เหมาะสม" />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5" role="tablist" aria-label="กรองรีวิว">
            {[['pending', 'รอตรวจ'], ['approved', 'แสดงแล้ว'], ['all', 'ทั้งหมด']].map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={filter === value} onClick={() => setFilter(value)} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${filter === value ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 text-muted-foreground hover:text-foreground'}`}>{label}</button>
            ))}
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="ค้นหาชื่อ / เนื้อหารีวิว" />
          <ExportCsvButton filename="reviews.csv" headers={['ชื่อ', 'บัญชีสมาชิก', 'คะแนน', 'เกม', 'รีวิว', 'สถานะ', 'วันที่']} rows={rows} disabled={loading} />
        </div>
      </AdminCard>

      <AdminCard className="p-0">
        {loading ? <TableSkeleton rows={5} cols={5} /> : !data?.reviews.length ? (
          <AdminEmpty title="ไม่พบรีวิว" description="รีวิวจากลูกค้าจะปรากฏที่นี่ เพื่อตรวจสอบก่อนเผยแพร่" />
        ) : (
          <div className="divide-y divide-border">
            {data.reviews.map((r) => (
              <article key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold">{r.name}</span>
                    {r.user?.username && <span className="text-xs text-muted-foreground">บัญชี: {r.user.username}</span>}
                    {r.gameTag && <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">{r.gameTag}</span>}
                    <span className="ml-auto text-xs text-muted-foreground">{formatDateTime(r.createdAt)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-0.5 text-amber-300" aria-label={`${r.rating} จาก 5 ดาว`}>
                    {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? 'fill-current' : 'text-muted-foreground/30'}`} />)}
                    <span className="ml-1 text-xs text-muted-foreground">{r.rating}/5</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">{r.comment}</p>
                </div>
                <div className="flex shrink-0 gap-2 sm:justify-end">
                  <Button size="sm" variant={r.approved ? 'outline' : 'default'} disabled={busyId === r.id} onClick={() => moderate(r)}>
                    {busyId === r.id ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : r.approved ? <EyeOff className="mr-1.5 h-3.5 w-3.5" /> : <Eye className="mr-1.5 h-3.5 w-3.5" />}
                    {r.approved ? 'ซ่อน' : 'อนุมัติ'}
                  </Button>
                  <Button size="sm" variant="outline" className="border-destructive/40 text-rose-300 hover:bg-rose-500/10" onClick={() => setRemoveId(r.id)}>
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" /> ลบ
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </AdminCard>

      <ConfirmDialog open={!!removeId} onOpenChange={(v) => !v && setRemoveId(null)} title="ลบรีวิวนี้?" description="รีวิวจะถูกลบถาวรและไม่สามารถกู้คืนได้" confirmLabel="ลบรีวิว" busy={removing} onConfirm={remove} />
    </div>
  );
}
