import { getEnrichedItems } from '@/lib/data';
import { InventoryClient } from '@/components/InventoryClient';

export const dynamic = 'force-dynamic';

export default async function InventarisPage() {
  const items = await getEnrichedItems();
  return <InventoryClient items={items} />;
}
