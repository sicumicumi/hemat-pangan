import { getEnrichedItems } from '@/lib/data';
import { DiscountClient } from '@/components/DiscountClient';

export const dynamic = 'force-dynamic';

export default async function DiskonPage() {
  const items = await getEnrichedItems();
  return <DiscountClient items={items} />;
}
