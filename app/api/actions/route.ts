import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { actions, items } from '@/db/schema';

const actionSchema = z.object({
  item_id: z.number().int().positive(),
  type: z.enum(['dipakai', 'diskon_diterapkan', 'diolah', 'dikomposkan', 'dibuang']),
  quantity: z.number().int().positive(),
  discount_percent: z.number().min(0).max(100).nullable().optional(),
  reduce_stock: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data tindakan tidak valid' }, { status: 400 });
    }

    const { item_id, type, quantity, discount_percent, reduce_stock } = parsed.data;
    const [item] = await db.select().from(items).where(eq(items.id, item_id));
    if (!item) {
      return NextResponse.json({ error: 'Barang tidak ditemukan' }, { status: 404 });
    }

    const [createdAction] = await db
      .insert(actions)
      .values({
        item_id,
        type,
        quantity,
        discount_percent: discount_percent ?? null,
        created_at: new Date().toISOString(),
      })
      .returning();

    let updatedItem = item;
    if (reduce_stock && type !== 'diskon_diterapkan') {
      const newStock = Math.max(0, item.stock - quantity);
      const [res] = await db
        .update(items)
        .set({
          stock: newStock,
          status: newStock === 0 ? 'selesai' : item.status,
        })
        .where(eq(items.id, item_id))
        .returning();
      if (res) updatedItem = res;
    }

    return NextResponse.json({ action: createdAction, item: updatedItem }, { status: 201 });
  } catch (err) {
    console.error('POST /api/actions error:', err);
    return NextResponse.json({ error: 'Gagal mencatat tindakan' }, { status: 500 });
  }
}
