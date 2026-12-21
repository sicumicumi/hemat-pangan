import { getAllReuseIdeas, getEnrichedItems } from '@/lib/data';
import { ReuseClient } from '@/components/ReuseClient';

export const dynamic = 'force-dynamic';

export default async function GunaUlangPage() {
  const [items, allIdeas] = await Promise.all([
    getEnrichedItems(),
    getAllReuseIdeas(),
  ]);
  return <ReuseClient items={items} allIdeas={allIdeas} />;
}
