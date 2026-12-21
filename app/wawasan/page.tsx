import { getDashboardSummary } from '@/lib/data';
import { InsightsClient } from '@/components/InsightsClient';

export const dynamic = 'force-dynamic';

export default async function WawasanPage() {
  const summary = await getDashboardSummary();
  return <InsightsClient summary={summary} />;
}
