import { Suspense } from 'react';
import { NewExperimentPage } from '@/components/experiments/NewExperimentPage';
import { PageSpinner } from '@/components/ui/Spinner';

export default function NewExperiment() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <NewExperimentPage />
    </Suspense>
  );
}
