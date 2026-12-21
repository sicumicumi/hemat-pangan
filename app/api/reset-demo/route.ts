import { NextResponse } from 'next/server';
import { runMigrations } from '@/db/migrate';
import { resetAndSeedDemoData } from '@/db/seed-data';

export async function POST() {
  try {
    await runMigrations();
    const stats = await resetAndSeedDemoData();
    return NextResponse.json({
      ok: true,
      message: `Data demo direset (${stats.itemsCount} barang, ${stats.salesCount} penjualan, ${stats.actionsCount} tindakan).`,
      stats,
    });
  } catch (err) {
    console.error('POST /api/reset-demo error:', err);
    return NextResponse.json({ error: 'Gagal mereset data demo' }, { status: 500 });
  }
}
