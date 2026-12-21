import { runMigrations } from './migrate';
import { resetAndSeedDemoData } from './seed-data';

async function main() {
  await runMigrations();
  const result = await resetAndSeedDemoData();
  console.log(
    `Seed selesai: ${result.itemsCount} barang, ${result.salesCount} riwayat penjualan, ${result.actionsCount} tindakan.`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('Gagal melakukan seed:', err);
  process.exit(1);
});
