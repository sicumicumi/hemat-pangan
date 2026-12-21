import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const DEMO_OWNER_ID = 'demo-owner';

export const items = sqliteTable('items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  owner_id: text('owner_id').notNull().default(DEMO_OWNER_ID),
  name: text('name').notNull(),
  category: text('category', {
    enum: [
      'sayur_buah',
      'daging_seafood',
      'susu_telur',
      'roti_bakery',
      'minuman',
      'bahan_kering',
      'olahan',
      'lainnya',
    ],
  }).notNull(),
  unit_price: real('unit_price').notNull().default(0),
  stock: integer('stock').notNull().default(0),
  unit: text('unit').notNull().default('pcs'),
  unit_weight_kg: real('unit_weight_kg').notNull().default(0.25),
  storage_type: text('storage_type', {
    enum: ['kulkas', 'freezer', 'suhu_ruang', 'rak_kering'],
  }).notNull(),
  purchased_at: text('purchased_at').notNull(),
  expires_at: text('expires_at'),
  physical_condition: text('physical_condition', {
    enum: ['baik', 'mulai_menurun', 'busuk'],
  })
    .notNull()
    .default('baik'),
  contamination: text('contamination', {
    enum: ['tidak', 'dicurigai', 'jelas'],
  })
    .notNull()
    .default('tidak'),
  est_daily_sales: real('est_daily_sales'),
  manual_temp_c: real('manual_temp_c'),
  status: text('status', {
    enum: ['aktif', 'habis', 'selesai'],
  })
    .notNull()
    .default('aktif'),
  food_type: text('food_type'),
});

export const sales = sqliteTable('sales', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  item_id: integer('item_id')
    .notNull()
    .references(() => items.id, { onDelete: 'cascade' }),
  sold_at: text('sold_at').notNull(),
  quantity: integer('quantity').notNull(),
});

export const actions = sqliteTable('actions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  item_id: integer('item_id')
    .notNull()
    .references(() => items.id, { onDelete: 'cascade' }),
  type: text('type', {
    enum: ['dipakai', 'diskon_diterapkan', 'diolah', 'dikomposkan', 'dibuang'],
  }).notNull(),
  quantity: integer('quantity').notNull(),
  discount_percent: real('discount_percent'),
  created_at: text('created_at').notNull(),
});

export const shelfLife = sqliteTable('shelf_life', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  food_type: text('food_type').notNull(),
  storage_type: text('storage_type', {
    enum: ['kulkas', 'freezer', 'suhu_ruang', 'rak_kering'],
  }).notNull(),
  shelf_days: integer('shelf_days').notNull(),
  source: text('source').notNull(),
  verified: integer('verified', { mode: 'boolean' }).notNull().default(false),
});

export const reuseIdeas = sqliteTable('reuse_ideas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  applicable_categories: text('applicable_categories').notNull(), // JSON array kategori
  idea: text('idea').notNull(),
  short_steps: text('short_steps').notNull(),
  safety_level: text('safety_level', {
    enum: ['hijau', 'kuning', 'merah'],
  }).notNull(),
  requires_not_expired: integer('requires_not_expired', { mode: 'boolean' }).notNull().default(false),
  keyword_tags: text('keyword_tags').notNull().default(''),
});

export const emissionFactors = sqliteTable('emission_factors', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  category: text('category').notNull().unique(),
  kg_co2e_per_kg: real('kg_co2e_per_kg').notNull(),
  source: text('source').notNull(),
  verified: integer('verified', { mode: 'boolean' }).notNull().default(false),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type ItemRow = typeof items.$inferSelect;
export type NewItemRow = typeof items.$inferInsert;
export type SaleRow = typeof sales.$inferSelect;
export type ActionRow = typeof actions.$inferSelect;
export type ShelfLifeRow = typeof shelfLife.$inferSelect;
export type ReuseIdeaRow = typeof reuseIdeas.$inferSelect;
export type EmissionFactorRow = typeof emissionFactors.$inferSelect;
