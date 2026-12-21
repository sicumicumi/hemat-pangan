import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { emissionFactors, shelfLife } from '@/db/schema';
import { TestPageClient } from '@/components/TestPageClient';

export const dynamic = 'force-dynamic';

export default async function UjiPage() {
  const [shelfLifeRows, emissionRows] = await Promise.all([
    db.select().from(shelfLife).orderBy(desc(shelfLife.id)),
    db.select().from(emissionFactors).orderBy(desc(emissionFactors.id)),
  ]);
  return <TestPageClient shelfLifeRows={shelfLifeRows} emissionRows={emissionRows} />;
}
