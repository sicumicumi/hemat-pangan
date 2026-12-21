import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { DEMO_OWNER_ID, items } from '@/db/schema';
import { getEnrichedItems } from '@/lib/data';
import { CATEGORY_TO_DEFAULT_FOOD_TYPE } from '@/lib/constants';
import type { FoodCategory } from '@/lib/fuzzy';

const createItemSchema = z.object({
  name: z.string().min(1, 'Nama barang wajib diisi').max(120),
  category: z.enum([
    'sayur_buah',
    'daging_seafood',
    'susu_telur',
    'roti_bakery',
    'minuman',
    'bahan_kering',
    'olahan',
    'lainnya',
  ]),
  unit_price: z.number().min(0).default(0),
  stock: z.number().int().min(0).default(1),
  unit: z.string().min(1).max(30).default('pcs'),
  unit_weight_kg: z.number().min(0.01).default(0.25),
  storage_type: z.enum(['kulkas', 'freezer', 'suhu_ruang', 'rak_kering']),
  purchased_at: z.string().min(8),
  expires_at: z.string().nullable().optional(),
  physical_condition: z.enum(['baik', 'mulai_menurun', 'busuk']).default('baik'),
  contamination: z.enum(['tidak', 'dicurigai', 'jelas']).default('tidak'),
  est_daily_sales: z.number().min(0).nullable().optional(),
  manual_temp_c: z.number().min(-40).max(60).nullable().optional(),
  food_type: z.string().nullable().optional(),
});

export async function GET() {
  try {
    const data = await getEnrichedItems();
    return NextResponse.json({ items: data });
  } catch (err) {
    console.error('GET /api/items error:', err);
    return NextResponse.json({ error: 'Gagal memuat inventaris' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Data tidak valid', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const [created] = await db
      .insert(items)
      .values({
        owner_id: DEMO_OWNER_ID,
        name: v.name.trim(),
        category: v.category,
        unit_price: v.unit_price,
        stock: v.stock,
        unit: v.unit.trim(),
        unit_weight_kg: v.unit_weight_kg,
        storage_type: v.storage_type,
        purchased_at: v.purchased_at,
        expires_at: v.expires_at || null,
        physical_condition: v.physical_condition,
        contamination: v.contamination,
        est_daily_sales: v.est_daily_sales ?? null,
        manual_temp_c: v.manual_temp_c ?? null,
        status: v.stock > 0 ? 'aktif' : 'habis',
        food_type:
          v.food_type || CATEGORY_TO_DEFAULT_FOOD_TYPE[v.category as FoodCategory],
      })
      .returning();

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/items error:', err);
    return NextResponse.json({ error: 'Gagal menambah barang' }, { status: 500 });
  }
}
