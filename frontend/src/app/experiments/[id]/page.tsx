import { ExperimentResultsPage } from '@/components/experiments/ExperimentResultsPage';

export const instant = false;

export default async function ExperimentResults({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ExperimentResultsPage experimentId={id} />;
}
