import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { items } from '@/db/schema';
import { getEnrichedItemById } from '@/lib/data';

const updateItemSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  category: z
    .enum([
      'sayur_buah',
      'daging_seafood',
      'susu_telur',
      'roti_bakery',
      'minuman',
      'bahan_kering',
      'olahan',
      'lainnya',
    ])
    .optional(),
  unit_price: z.number().min(0).optional(),
  stock: z.number().int().min(0).optional(),
  unit: z.string().min(1).max(30).optional(),
  unit_weight_kg: z.number().min(0.01).optional(),
  storage_type: z.enum(['kulkas', 'freezer', 'suhu_ruang', 'rak_kering']).optional(),
  purchased_at: z.string().min(8).optional(),
  expires_at: z.string().nullable().optional(),
  physical_condition: z.enum(['baik', 'mulai_menurun', 'busuk']).optional(),
  contamination: z.enum(['tidak', 'dicurigai', 'jelas']).optional(),
  est_daily_sales: z.number().min(0).nullable().optional(),
  manual_temp_c: z.number().min(-40).max(60).nullable().optional(),
  status: z.enum(['aktif', 'habis', 'selesai']).optional(),
  food_type: z.string().nullable().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }
  const item = await getEnrichedItemById(numId);
  if (!item) {
    return NextResponse.json({ error: 'Barang tidak ditemukan' }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) {
      return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Data tidak valid', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const patch = parsed.data;
    const updatePayload: Record<string, unknown> = { ...patch };
    if (patch.stock !== undefined && patch.stock === 0 && patch.status === undefined) {
      updatePayload.status = 'habis';
    }

    const [updated] = await db
      .update(items)
      .set(updatePayload)
      .where(eq(items.id, numId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Barang tidak ditemukan' }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('PATCH /api/items/[id] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui barang' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) {
      return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
    }

    const [deleted] = await db
      .delete(items)
      .where(eq(items.id, numId))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: 'Barang tidak ditemukan' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/items/[id] error:', err);
    return NextResponse.json({ error: 'Gagal menghapus barang' }, { status: 500 });
  }
}
