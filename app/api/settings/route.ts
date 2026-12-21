import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { settings } from '@/db/schema';

const settingSchema = z.object({
  key: z.enum(['monthly_goal_kg', 'monthly_zero_waste_days_goal', 'owner_name']),
  value: z.string().min(1).max(80),
});

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = settingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Pengaturan tidak valid' }, { status: 400 });
    }

    const { key, value } = parsed.data;
    await db
      .insert(settings)
      .values({ key, value: value.trim() })
      .onConflictDoUpdate({ target: settings.key, set: { value: value.trim() } });

    return NextResponse.json({ ok: true, key, value: value.trim() });
  } catch (err) {
    console.error('PATCH /api/settings error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan' }, { status: 500 });
  }
}
