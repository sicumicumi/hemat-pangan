import { client } from './index';

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id TEXT NOT NULL DEFAULT 'demo-owner',
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    unit_price REAL NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'pcs',
    unit_weight_kg REAL NOT NULL DEFAULT 0.25,
    storage_type TEXT NOT NULL,
    purchased_at TEXT NOT NULL,
    expires_at TEXT,
    physical_condition TEXT NOT NULL DEFAULT 'baik',
    contamination TEXT NOT NULL DEFAULT 'tidak',
    est_daily_sales REAL,
    manual_temp_c REAL,
    status TEXT NOT NULL DEFAULT 'aktif',
    food_type TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    sold_at TEXT NOT NULL,
    quantity INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    discount_percent REAL,
    created_at TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS shelf_life (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    food_type TEXT NOT NULL,
    storage_type TEXT NOT NULL,
    shelf_days INTEGER NOT NULL,
    source TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0
  );`,
  `CREATE TABLE IF NOT EXISTS reuse_ideas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    applicable_categories TEXT NOT NULL,
    idea TEXT NOT NULL,
    short_steps TEXT NOT NULL,
    safety_level TEXT NOT NULL,
    requires_not_expired INTEGER NOT NULL DEFAULT 0,
    keyword_tags TEXT NOT NULL DEFAULT ''
  );`,
  `CREATE TABLE IF NOT EXISTS emission_factors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL UNIQUE,
    kg_co2e_per_kg REAL NOT NULL,
    source TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0
  );`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );`,
];

export async function runMigrations() {
  for (const sql of SCHEMA_STATEMENTS) {
    await client.execute(sql);
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Migrasi database Hemat Pangan selesai.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Gagal menjalankan migrasi:', err);
      process.exit(1);
    });
}
