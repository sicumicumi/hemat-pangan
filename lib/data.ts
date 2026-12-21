import { db } from '@/db';
import {
  DEMO_OWNER_ID,
  actions,
  emissionFactors,
  items,
  reuseIdeas,
  sales,
  settings,
  shelfLife,
  type ActionRow,
  type ItemRow,
  type ReuseIdeaRow,
  type SaleRow,
  type ShelfLifeRow,
} from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import {
  calculateDiscountTodayAndTomorrow,
  evaluateReuse,
  evaluateStorage,
  evaluateUrgency,
  type DiscountResult,
  type FoodCategory,
  type ReuseResult,
  type StorageResult,
  type StorageType,
  type UrgencyResult,
} from '@/lib/fuzzy';
import { BADGE_THRESHOLDS } from '@/lib/theme';
import { CATEGORY_LABELS, CATEGORY_TO_DEFAULT_FOOD_TYPE, SAVED_ACTION_TYPES } from './constants';
import { addDaysIso, diffDaysFromToday, parseLocalDate } from './format';

export interface EnrichedItem extends ItemRow {
  foodTypeResolved: string;
  effectiveExpiresAt: string | null;
  remainingDays: number;
  storageDays: number;
  totalShelfDays: number;
  usedShelfPercent: number;
  dailySales: number | null;
  salesSource: 'history_7d' | 'est_daily_sales' | 'missing';
  salesHistory7dTotal: number;
  urgency: UrgencyResult;
  discountToday: DiscountResult;
  discountTomorrow: DiscountResult;
  reuse: ReuseResult;
  storageInfo: StorageResult;
  shelfLifeComparison: Array<{ storage_type: StorageType; shelf_days: number; verified: boolean; source: string }>;
  matchedReuseIdeas: ReuseIdeaRow[];
  recentSales: SaleRow[];
  recentActions: ActionRow[];
  hasRecentDiscountApplied: boolean;
}

export interface DashboardSummary {
  items: EnrichedItem[];
  attentionCount: number;
  attentionItems: EnrichedItem[];
  savedKg: number;
  savedRp: number;
  co2Kg: number;
  wastedKgMonth: number;
  wastedKgPrevMonth: number;
  wastedTrendPercent: number;
  streakDays: number;
  zeroWasteDaysLast30: number;
  monthlyGoalKg: number;
  monthlyZeroWasteDaysGoal: number;
  ownerName: string;
  currentBadge: (typeof BADGE_THRESHOLDS)[number] | null;
  nextBadge: (typeof BADGE_THRESHOLDS)[number] | null;
  smartTip: {
    item: EnrichedItem;
    idea: ReuseIdeaRow;
    message: string;
    subtitle: string;
  } | null;
  inAppNotifications: Array<{
    id: string;
    severity: 'kritis' | 'kedaluwarsa' | 'segera' | 'info';
    message: string;
    href: string;
  }>;
  weeklyWasteSeries: Array<{ label: string; grams: number; isLatest: boolean }>;
  wasteByCategory: Array<{ category: FoodCategory; label: string; kg: number; percent: number }>;
  emissionFactorsMap: Record<string, { kg_co2e_per_kg: number; verified: boolean; source: string }>;
}

export async function getAllShelfLife(): Promise<ShelfLifeRow[]> {
  return db.select().from(shelfLife).orderBy(desc(shelfLife.id));
}

export async function getAllReuseIdeas(): Promise<ReuseIdeaRow[]> {
  return db.select().from(reuseIdeas).orderBy(desc(reuseIdeas.id));
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await db.select().from(settings);
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

function matchReuseIdeasForItem(
  item: ItemRow,
  remainingDays: number,
  reuseDecision: ReuseResult,
  allIdeas: ReuseIdeaRow[]
): ReuseIdeaRow[] {
  const nameLower = item.name.toLowerCase();
  const isExpired = remainingDays < 0;

  return allIdeas
    .filter((idea) => {
      // Hard rule keamanan: barang kedaluwarsa, busuk, atau terkontaminasi tidak pernah dapat ide konsumsi manusia
      if (isExpired && idea.requires_not_expired) return false;
      if (!reuseDecision.allowHumanConsumption && idea.safety_level === 'hijau') return false;
      if (reuseDecision.safetyLevel === 'merah' && idea.safety_level !== 'merah') return false;

      let categories: string[] = [];
      try {
        categories = JSON.parse(idea.applicable_categories);
      } catch {
        categories = [];
      }
      if (!categories.includes(item.category)) return false;

      // Untuk susu lewat tanggal, hanya cocokkan ide non-konsumsi (siraman tanaman)
      if (item.category === 'susu_telur' && isExpired && idea.safety_level !== 'kuning') {
        return false;
      }

      // Hindari menampilkan ide "pembuangan jamur parah" untuk barang yang aman & bersih
      if (reuseDecision.safetyLevel !== 'merah' && idea.safety_level === 'merah') {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      // Prioritaskan kecocokan kata kunci nama barang
      const aTags = a.keyword_tags.split(',').filter(Boolean);
      const bTags = b.keyword_tags.split(',').filter(Boolean);
      const aHits = aTags.filter((t) => nameLower.includes(t.trim().toLowerCase())).length;
      const bHits = bTags.filter((t) => nameLower.includes(t.trim().toLowerCase())).length;
      return bHits - aHits;
    });
}

function buildEnrichedItems(
  itemRows: ItemRow[],
  saleRows: SaleRow[],
  actionRows: ActionRow[],
  shelfLifeRows: ShelfLifeRow[],
  reuseIdeaRows: ReuseIdeaRow[]
): EnrichedItem[] {
  const salesByItem = new Map<number, SaleRow[]>();
  for (const s of saleRows) {
    const arr = salesByItem.get(s.item_id) ?? [];
    arr.push(s);
    salesByItem.set(s.item_id, arr);
  }

  const actionsByItem = new Map<number, ActionRow[]>();
  for (const a of actionRows) {
    const arr = actionsByItem.get(a.item_id) ?? [];
    arr.push(a);
    actionsByItem.set(a.item_id, arr);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  return itemRows.map((item) => {
    const foodTypeResolved =
      item.food_type || CATEGORY_TO_DEFAULT_FOOD_TYPE[item.category as FoodCategory];

    const shelfLifeComparison = shelfLifeRows
      .filter((sl) => sl.food_type === foodTypeResolved)
      .map((sl) => ({
        storage_type: sl.storage_type as StorageType,
        shelf_days: sl.shelf_days,
        verified: sl.verified,
        source: sl.source,
      }));

    const matchedShelf = shelfLifeComparison.find(
      (sl) => sl.storage_type === item.storage_type
    );

    const effectiveExpiresAt =
      item.expires_at ??
      (matchedShelf ? addDaysIso(item.purchased_at, matchedShelf.shelf_days) : null);

    const remainingDays = effectiveExpiresAt
      ? diffDaysFromToday(effectiveExpiresAt)
      : 0;

    const storageDays = Math.max(0, -diffDaysFromToday(item.purchased_at));
    const maxShelfDays = matchedShelf
      ? matchedShelf.shelf_days
      : effectiveExpiresAt
        ? Math.max(1, storageDays + Math.max(0, remainingDays))
        : null;

    const totalShelfDays = Math.max(1, maxShelfDays ?? Math.max(1, storageDays + Math.max(0, remainingDays)));
    const usedShelfPercent = Math.min(
      100,
      Math.max(0, Math.round((storageDays / totalShelfDays) * 100))
    );

    const itemSales = salesByItem.get(item.id) ?? [];
    const sales7d = itemSales.filter((s) => parseLocalDate(s.sold_at) >= sevenDaysAgo);
    const salesHistory7dTotal = sales7d.reduce((sum, s) => sum + s.quantity, 0);

    let dailySales: number | null = null;
    let salesSource: EnrichedItem['salesSource'] = 'missing';
    if (sales7d.length > 0) {
      dailySales = Math.round((salesHistory7dTotal / 7) * 100) / 100;
      salesSource = 'history_7d';
    } else if (item.est_daily_sales !== null && item.est_daily_sales !== undefined) {
      dailySales = item.est_daily_sales;
      salesSource = 'est_daily_sales';
    }

    const urgency = evaluateUrgency(remainingDays);
    const { today: discountToday, tomorrow: discountTomorrow } =
      calculateDiscountTodayAndTomorrow({
        remainingDays,
        stock: item.stock,
        dailySales,
        status: item.status,
        contamination: item.contamination,
        physicalCondition: item.physical_condition,
      });

    const reuse = evaluateReuse({
      category: item.category as FoodCategory,
      remainingDays,
      physicalCondition: item.physical_condition,
      contamination: item.contamination,
    });

    const storageInfo = evaluateStorage({
      storageType: item.storage_type as StorageType,
      manualTempC: item.manual_temp_c,
      storageDays,
      maxShelfDays,
    });

    const matchedReuseIdeas = matchReuseIdeasForItem(
      item,
      remainingDays,
      reuse,
      reuseIdeaRows
    );

    const itemActions = actionsByItem.get(item.id) ?? [];
    const hasRecentDiscountApplied = itemActions.some(
      (a) =>
        a.type === 'diskon_diterapkan' &&
        parseLocalDate(a.created_at) >= new Date(today.getTime() - 24 * 60 * 60 * 1000)
    );

    return {
      ...item,
      foodTypeResolved,
      effectiveExpiresAt,
      remainingDays,
      storageDays,
      totalShelfDays,
      usedShelfPercent,
      dailySales,
      salesSource,
      salesHistory7dTotal,
      urgency,
      discountToday,
      discountTomorrow,
      reuse,
      storageInfo,
      shelfLifeComparison,
      matchedReuseIdeas,
      recentSales: itemSales.slice(0, 14),
      recentActions: itemActions.slice(0, 10),
      hasRecentDiscountApplied,
    };
  });
}

export async function getEnrichedItems(): Promise<EnrichedItem[]> {
  const [itemRows, saleRows, actionRows, shelfLifeRows, reuseIdeaRows] = await Promise.all([
    db.select().from(items).where(eq(items.owner_id, DEMO_OWNER_ID)),
    db.select().from(sales).orderBy(desc(sales.id)),
    db.select().from(actions).orderBy(desc(actions.id)),
    db.select().from(shelfLife),
    db.select().from(reuseIdeas),
  ]);

  const enriched = buildEnrichedItems(
    itemRows,
    saleRows,
    actionRows,
    shelfLifeRows,
    reuseIdeaRows
  );

  // Urutkan dari data terbaru ke terlama (ID terbesar lebih dulu)
  return enriched.sort((a, b) => b.id - a.id);
}

export async function getEnrichedItemById(id: number): Promise<EnrichedItem | null> {
  const all = await getEnrichedItems();
  return all.find((it) => it.id === id) ?? null;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [itemRows, saleRows, actionRows, shelfLifeRows, reuseIdeaRows, emissionRows, settingsMap] =
    await Promise.all([
      db.select().from(items).where(eq(items.owner_id, DEMO_OWNER_ID)),
      db.select().from(sales).orderBy(desc(sales.id)),
      db.select().from(actions).orderBy(desc(actions.id)),
      db.select().from(shelfLife),
      db.select().from(reuseIdeas),
      db.select().from(emissionFactors),
      getSettingsMap(),
    ]);

  const enriched = buildEnrichedItems(
    itemRows,
    saleRows,
    actionRows,
    shelfLifeRows,
    reuseIdeaRows
  ).sort((a, b) => b.id - a.id);

  const activeItems = enriched.filter((it) => it.status === 'aktif');
  const attentionItems = activeItems.filter(
    (it) =>
      it.urgency.status === 'kedaluwarsa' ||
      it.urgency.status === 'kritis' ||
      (it.discountToday.eligible && it.discountToday.recommendedPercent >= 5)
  );

  const itemMap = new Map(itemRows.map((i) => [i.id, i]));
  const emissionMap: DashboardSummary['emissionFactorsMap'] = {};
  for (const ef of emissionRows) {
    emissionMap[ef.category] = {
      kg_co2e_per_kg: ef.kg_co2e_per_kg,
      verified: ef.verified,
      source: ef.source,
    };
  }

  // Hitung angka dampak dari actions yang dikonfirmasi pengguna
  let savedKg = 0;
  let savedRp = 0;
  let co2Kg = 0;
  let wastedKgMonth = 0;
  let wastedKgPrevMonth = 0;

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const sixtyDaysAgo = new Date(now);
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

  const wasteDaysSet = new Set<string>();
  const wasteCategoryTotals = new Map<FoodCategory, number>();

  for (const act of actionRows) {
    const it = itemMap.get(act.item_id);
    if (!it) continue;
    const weight = act.quantity * it.unit_weight_kg;
    const actDate = parseLocalDate(act.created_at);
    const actDayKey = `${actDate.getFullYear()}-${String(actDate.getMonth() + 1).padStart(2, '0')}-${String(actDate.getDate()).padStart(2, '0')}`;

    if ((SAVED_ACTION_TYPES as readonly string[]).includes(act.type)) {
      savedKg += weight;
      const ef = emissionMap[it.category]?.kg_co2e_per_kg ?? 2.0;
      co2Kg += weight * ef;

      if (act.type === 'diskon_diterapkan' && act.discount_percent) {
        savedRp += it.unit_price * act.quantity * (1 - act.discount_percent / 100);
      } else {
        savedRp += it.unit_price * act.quantity;
      }
    } else if (act.type === 'dibuang') {
      wasteDaysSet.add(actDayKey);
      if (actDate >= thirtyDaysAgo) {
        wastedKgMonth += weight;
        wasteCategoryTotals.set(
          it.category as FoodCategory,
          (wasteCategoryTotals.get(it.category as FoodCategory) ?? 0) + weight
        );
      } else if (actDate >= sixtyDaysAgo) {
        wastedKgPrevMonth += weight;
      }
    }
  }

  // Runtun hari tanpa sisa (dihitung mundur dari hari ini sampai ketemu tindakan "dibuang")
  let streakDays = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (wasteDaysSet.has(key)) break;
    streakDays++;
  }

  let zeroWasteDaysLast30 = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!wasteDaysSet.has(key)) zeroWasteDaysLast30++;
  }

  // Lencana bertingkat berdasarkan total kg diselamatkan
  let currentBadge: DashboardSummary['currentBadge'] = null;
  let nextBadge: DashboardSummary['nextBadge'] = null;
  for (const b of BADGE_THRESHOLDS) {
    if (savedKg >= b.minKg) {
      currentBadge = b;
    } else if (!nextBadge) {
      nextBadge = b;
    }
  }

  // Tren mingguan 7 minggu terakhir, ditampilkan dari terbaru ke terlama
  const weeklyWasteSeries: DashboardSummary['weeklyWasteSeries'] = [];
  for (let w = 0; w <= 6; w++) {
    const end = new Date(now);
    end.setDate(end.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    let grams = 0;
    for (const act of actionRows) {
      if (act.type !== 'dibuang') continue;
      const it = itemMap.get(act.item_id);
      if (!it) continue;
      const actDate = parseLocalDate(act.created_at);
      actDate.setHours(0, 0, 0, 0);
      if (actDate >= start && actDate <= end) {
        grams += act.quantity * it.unit_weight_kg * 1000;
      }
    }
    weeklyWasteSeries.push({
      label: `M${7 - w}`,
      grams: Math.round(grams),
      isLatest: w === 0,
    });
  }

  const totalCategoryWaste = Array.from(wasteCategoryTotals.values()).reduce(
    (sum, v) => sum + v,
    0
  );
  const wasteByCategory = Array.from(wasteCategoryTotals.entries())
    .map(([cat, kg]) => ({
      category: cat,
      label: CATEGORY_LABELS[cat],
      kg: Math.round(kg * 100) / 100,
      percent: totalCategoryWaste > 0 ? Math.round((kg / totalCategoryWaste) * 100) : 0,
    }))
    .sort((a, b) => b.kg - a.kg);

  const wastedTrendPercent =
    wastedKgPrevMonth > 0
      ? Math.round(((wastedKgMonth - wastedKgPrevMonth) / wastedKgPrevMonth) * 100)
      : 0;

  // Kartu Hemat Cerdas: barang urgensi tinggi yang AMAN untuk diolah (tidak lewat tanggal, tidak busuk, tidak terkontaminasi)
  const smartCandidate = activeItems.find(
    (it) =>
      it.remainingDays >= 0 &&
      it.remainingDays <= 3 &&
      it.reuse.allowHumanConsumption &&
      it.matchedReuseIdeas.some((idea) => idea.safety_level === 'hijau')
  );
  let smartTip: DashboardSummary['smartTip'] = null;
  if (smartCandidate) {
    const idea = smartCandidate.matchedReuseIdeas.find(
      (i) => i.safety_level === 'hijau'
    )!;
    const dayLabel =
      smartCandidate.remainingDays === 0
        ? 'habis hari ini'
        : `tersisa ${smartCandidate.remainingDays} hari`;
    smartTip = {
      item: smartCandidate,
      idea,
      message: `${smartCandidate.name} ${dayLabel}`,
      subtitle: `Mau mengolahnya menjadi ${idea.idea.toLowerCase()}?`,
    };
  }

  // Notifikasi dalam aplikasi (bukan push!)
  const inAppNotifications: DashboardSummary['inAppNotifications'] = [];
  for (const it of activeItems) {
    if (it.contamination === 'jelas' || it.physical_condition === 'busuk') {
      inAppNotifications.push({
        id: `contam-${it.id}`,
        severity: 'kedaluwarsa',
        message: `${it.name} perlu segera diperiksa dan dibuang sesuai prosedur karena kondisi tidak layak.`,
        href: `/inventaris/${it.id}`,
      });
    } else if (it.remainingDays < 0) {
      inAppNotifications.push({
        id: `exp-${it.id}`,
        severity: 'kedaluwarsa',
        message: `${it.name} sudah lewat ${Math.abs(it.remainingDays)} hari. Cek opsi non-konsumsi atau buang di Guna Ulang.`,
        href: '/guna-ulang',
      });
    } else if (it.remainingDays <= 1 && it.reuse.allowHumanConsumption) {
      const idea = it.matchedReuseIdeas.find((i) => i.safety_level === 'hijau');
      inAppNotifications.push({
        id: `crit-${it.id}`,
        severity: 'kritis',
        message: idea
          ? `${it.name} tersisa ${it.remainingDays} hari. Mau mengolahnya jadi ${idea.idea.toLowerCase()}?`
          : `${it.name} tersisa ${it.remainingDays} hari. Pertimbangkan dipakai atau diskon hari ini.`,
        href: `/inventaris/${it.id}`,
      });
    } else if (it.storageInfo.decision === 'periksa_keamanan') {
      inAppNotifications.push({
        id: `temp-${it.id}`,
        severity: 'segera',
        message: `Suhu atau durasi simpan ${it.name} menyimpang dari panduan (${it.storageInfo.usedTempC}°C). Mohon diperiksa.`,
        href: `/inventaris/${it.id}`,
      });
    }
  }

  return {
    items: enriched,
    attentionCount: attentionItems.length,
    attentionItems,
    savedKg: Math.round(savedKg * 10) / 10,
    savedRp: Math.round(savedRp),
    co2Kg: Math.round(co2Kg * 10) / 10,
    wastedKgMonth: Math.round(wastedKgMonth * 10) / 10,
    wastedKgPrevMonth: Math.round(wastedKgPrevMonth * 10) / 10,
    wastedTrendPercent,
    streakDays,
    zeroWasteDaysLast30,
    monthlyGoalKg: Number(settingsMap.monthly_goal_kg || 15),
    monthlyZeroWasteDaysGoal: Number(settingsMap.monthly_zero_waste_days_goal || 20),
    ownerName: settingsMap.owner_name || 'Pemilik Warung',
    currentBadge,
    nextBadge,
    smartTip,
    inAppNotifications: inAppNotifications.slice(0, 8),
    weeklyWasteSeries,
    wasteByCategory,
    emissionFactorsMap: emissionMap,
  };
}
