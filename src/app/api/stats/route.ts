import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [users, products, stock, sold] = await Promise.all([
      db.user.count({ where: { role: 'USER', status: 'ACTIVE' } }),
      db.product.count({ where: { status: { not: 'HIDDEN' } } }),
      db.product.aggregate({ where: { status: 'AVAILABLE' }, _sum: { stock: true } }),
      db.product.aggregate({ _sum: { soldCount: true } }),
    ]);

    return NextResponse.json({
      users,
      products: process.env.VERCEL_ENV === 'preview' ? 0 : products,
      stock: process.env.VERCEL_ENV === 'preview' ? 0 : stock._sum.stock ?? 0,
      sold: sold._sum.soldCount ?? 0,
    }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch {
    return NextResponse.json({ error: 'ไม่สามารถโหลดสถิติได้' }, { status: 500 });
  }
}
