import { notFound } from 'next/navigation';
import { getEnrichedItemById } from '@/lib/data';
import { ItemDetailClient } from '@/components/ItemDetailClient';

export const dynamic = 'force-dynamic';

export default async function DetailBarangPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) notFound();

  const item = await getEnrichedItemById(numId);
  if (!item) notFound();

  return <ItemDetailClient item={item} />;
}
