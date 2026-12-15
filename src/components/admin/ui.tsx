/** ส่วนประกอบที่ใช้ร่วมกันในหลังบ้าน Admin — การ์ด, แถบเครื่องมือ, ค้นหา, ส่งออก CSV, ยืนยันการลบ ฯลฯ */
'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Search, Download, Copy, Check, Loader2, Inbox } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/** หน่วงเวลาค้นหา (debounce) — พิมพ์แล้วรอหยุด 350ms ค่อยยิง API */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/** การ์ดมาตรฐานของหลังบ้าน */
export function AdminCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('admin-card', className)}>{children}</div>;
}

/** หัวข้อการ์ดพร้อมปุ่มด้านขวา (เช่น ปุ่มเพิ่ม / ส่งออก) */
export function AdminCardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="font-display text-base font-semibold">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** ช่องค้นหาแบบมีไอคอน */
export function SearchBox({ value, onChange, placeholder = 'ค้นหา...' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative min-w-52 flex-1">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-9" aria-label={placeholder} />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
          aria-label="ล้างคำค้นหา"
        >
          ✕
        </button>
      )}
    </div>
  );
}

/** ปุ่มส่งออก CSV (ดาวน์โหลดไฟล์จากข้อมูลที่โหลดอยู่บนหน้าจอ) */
export function ExportCsvButton({ filename, rows, headers, disabled }: { filename: string; rows: (string | number)[][]; headers: string[]; disabled?: boolean }) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={disabled || rows.length === 0}
      onClick={() => exportCsv(filename, headers, rows)}
    >
      <Download className="mr-1.5 h-3.5 w-3.5" /> ส่งออก CSV
    </Button>
  );
}

export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    let s = String(v ?? '');
    // Neutralize spreadsheet formula injection in user-controlled labels/comments.
    if (typeof v === 'string' && /^[\u0000-\u0020]*[=+@-]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = ['﻿' + headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** ปุ่มคัดลอกข้อความ (เช่น เลขคำสั่งซื้อ / รหัส) */
export function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={label ?? 'คัดลอก'}
      aria-label={label ?? 'คัดลอก'}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch { /* clipboard ไม่พร้อมใช้งาน */ }
      }}
      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

/** สถานะว่างเปล่าแบบสวยงาม */
export function AdminEmpty({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/60 text-muted-foreground">
        <Inbox className="h-6 w-6" />
      </span>
      <p className="mt-3 font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>}
    </div>
  );
}

/** โครงกระดูกตอนโหลดตาราง */
export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2 p-4" aria-label="กำลังโหลด">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-9 flex-1 animate-pulse rounded-lg bg-secondary/50" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** แถบดำเนินการหลายรายการ (bulk action bar) — โผล่เมื่อเลือกหลายแถว */
export function BulkBar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  if (count === 0) return null;
  return (
    <div className="admin-bulkbar sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-xl px-3 py-2.5 shadow-xl">
      <span className="text-sm font-semibold">เลือก {count} รายการ</span>
      {children}
      <Button variant="ghost" size="sm" onClick={onClear} className="ml-auto">ยกเลิกการเลือก</Button>
    </div>
  );
}

/** ช่องเลือกหลายแถวในตาราง */
export function RowCheckbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Checkbox
      checked={checked}
      onCheckedChange={(v) => onChange(v === true)}
      aria-label={label}
      className="border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
    />
  );
}

/** กล่องยืนยันก่อนดำเนินการสำคัญ (ลบ / ปฏิเสธ / ระงับ ฯลฯ) แทน confirm() ของเบราว์เซอร์ */
export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel = 'ยืนยัน', onConfirm, busy, danger = true, children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  busy?: boolean;
  danger?: boolean;
  children?: ReactNode;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => { e.preventDefault(); onConfirm(); }}
            disabled={busy}
            className={danger ? 'bg-destructive text-white hover:bg-destructive/90' : undefined}
          >
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** ดูภาพสลิป/หลักฐานแบบขยาย */
export function ImagePreviewDialog({ src, title, onClose }: { src: string | null; title: string; onClose: () => void }) {
  return (
    <Dialog open={!!src} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">{title}</DialogTitle>
        </DialogHeader>
        {src && (
          <div className="max-h-[70vh] overflow-auto rounded-xl bg-secondary/30 p-2">
            <img src={src} alt={title} className="mx-auto max-h-[65vh] w-auto rounded-lg object-contain" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** ป้ายตัวเลขบนเมนู (เช่น งานรอทำ) */
export function CountBadge({ count, tone = 'amber' }: { count: number; tone?: 'amber' | 'rose' | 'gold' }) {
  if (count <= 0) return null;
  const tones: Record<string, string> = {
    amber: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    rose: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    gold: 'bg-primary/20 text-primary border-primary/40',
  };
  return (
    <span className={cn('ml-auto inline-flex min-w-5 items-center justify-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold tabular-nums', tones[tone])}>
      {count > 99 ? '99+' : count}
    </span>
  );
}
