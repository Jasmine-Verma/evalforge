export interface Project {
  id: string;
  name: string;
  description: string | null;
  use_case_category: string | null;
  created_at: string;
  updated_at: string;
}

export interface Dataset {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  test_case_count: number;
}

export interface TestCase {
  id: string;
  dataset_id: string;
  case_id: string;
  input: string;
  expected_output: string | null;
  reference_context: string | null;
  expected_schema: Record<string, unknown> | null;
  tags: string[] | null;
  metadata_: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface Prompt {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  system_message: string | null;
  user_message_template: string;
  variables: string[] | null;
  version: number;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

export type ExperimentStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'partially_completed'
  | 'failed';

export type ResultStatus = 'success' | 'failed' | 'error';

export interface AggregateMetrics {
  total_cases: number;
  success_count: number;
  error_count: number;
  passed_count: number;
  failed_count: number;
  average_score: number;
  average_latency_ms: number;
  total_tokens: number;
}

export interface Experiment {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  dataset_id: string;
  prompt_id: string;
  provider: string;
  model: string;
  generation_params: Record<string, unknown> | null;
  evaluator_configs: Array<{ type: string; config: Record<string, unknown> }> | null;
  status: ExperimentStatus;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  aggregate_metrics: AggregateMetrics | null;
  created_at: string;
  updated_at: string;
}

export interface EvaluatorResult {
  evaluator_type: string;
  score: number;
  passed: boolean;
  reasoning: string | null;
  metadata: Record<string, unknown>;
}

export interface ExperimentResult {
  id: string;
  experiment_id: string;
  test_case_id: string | null;
  case_snapshot: Record<string, unknown> | null;
  input: string;
  expected_output: string | null;
  actual_output: string | null;
  provider_response: Record<string, unknown> | null;
  latency_ms: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
  estimated_cost: number | null;
  evaluator_results: EvaluatorResult[] | null;
  overall_score: number | null;
  status: ResultStatus;
  error_message: string | null;
  created_at: string;
}

export interface EvaluatorConfig {
  type: string;
  config: Record<string, unknown>;
}

export interface ExperimentCreate {
  project_id: string;
  name: string;
  description?: string;
  dataset_id: string;
  prompt_id: string;
  provider: string;
  model: string;
  generation_params?: Record<string, unknown>;
  evaluator_configs?: EvaluatorConfig[];
}
