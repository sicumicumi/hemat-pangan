import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { items, sales } from '@/db/schema';

const saleSchema = z.object({
  item_id: z.number().int().positive(),
  quantity: z.number().int().positive(),
  sold_at: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = saleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data penjualan tidak valid' }, { status: 400 });
    }

    const { item_id, quantity, sold_at } = parsed.data;
    const [item] = await db.select().from(items).where(eq(items.id, item_id));
    if (!item) {
      return NextResponse.json({ error: 'Barang tidak ditemukan' }, { status: 404 });
    }

    const actualQty = Math.min(quantity, item.stock);
    if (actualQty <= 0) {
      return NextResponse.json({ error: 'Stok barang sudah habis' }, { status: 400 });
    }

    const [sale] = await db
      .insert(sales)
      .values({
        item_id,
        quantity: actualQty,
        sold_at: sold_at || new Date().toISOString(),
      })
      .returning();

    const newStock = Math.max(0, item.stock - actualQty);
    const [updatedItem] = await db
      .update(items)
      .set({
        stock: newStock,
        status: newStock === 0 ? 'habis' : item.status,
      })
      .where(eq(items.id, item_id))
      .returning();

    return NextResponse.json({ sale, item: updatedItem }, { status: 201 });
  } catch (err) {
    console.error('POST /api/sales error:', err);
    return NextResponse.json({ error: 'Gagal mencatat penjualan' }, { status: 500 });
  }
}
