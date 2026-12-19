import { DatasetWorkspacePage } from '@/components/datasets/DatasetWorkspacePage';

export const instant = false;

export default async function DatasetDetail({ params }: { params: Promise<{ id: string; datasetId: string }> }) {
  const { id, datasetId } = await params;
  return <DatasetWorkspacePage projectId={id} datasetId={datasetId} />;
}
