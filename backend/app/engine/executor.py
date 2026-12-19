import uuid
import time
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.experiment import Experiment, ExperimentResult, ExperimentStatus, ResultStatus
from app.providers import get_provider
from app.providers.base import ProviderRequest
from app.evaluators import get_evaluator
from app.evaluators.base import EvaluationInput
import structlog

logger = structlog.get_logger()


def _format_prompt(template: str, variables: dict) -> str:
    try:
        return template.format(**variables)
    except KeyError:
        return template


def run_experiment(experiment_id: uuid.UUID, db: Session) -> None:
    experiment = db.get(Experiment, experiment_id)
    if not experiment:
        raise ValueError(f"Experiment {experiment_id} not found")

    experiment.status = ExperimentStatus.running
    experiment.started_at = datetime.now(timezone.utc)
    db.commit()

    log = logger.bind(experiment_id=str(experiment_id))

    try:
        provider = get_provider(experiment.provider)
        snapshot = experiment.dataset_snapshot or {}
        cases = snapshot.get("test_cases", [])
        prompt_snap = experiment.prompt_snapshot or {}

        if not cases:
            raise ValueError("Dataset snapshot contains no test cases")

        results = []
        success_count = 0
        error_count = 0

        for case in cases:
            case_start = time.time()
            variables = {"input": case.get("input", "")}
            if case.get("metadata_"):
                variables.update(case["metadata_"])

            user_message = _format_prompt(
                prompt_snap.get("user_message_template", "{input}"),
                variables,
            )

            gen_params = experiment.generation_params or {}
            request = ProviderRequest(
                system_message=prompt_snap.get("system_message"),
                user_message=user_message,
                model=experiment.model,
                temperature=gen_params.get("temperature", 0.7),
                max_tokens=gen_params.get("max_tokens", 1024),
            )

            provider_response = provider.complete(request)
            latency_ms = (time.time() - case_start) * 1000

            if provider_response.error:
                result_status = ResultStatus.error
                actual_output = None
                error_message = provider_response.error
                evaluator_results = []
                overall_score = 0.0
                error_count += 1
                log.warning("provider_error", case_id=case.get("case_id"), error=provider_response.error)
            else:
                result_status = ResultStatus.success
                actual_output = provider_response.content
                error_message = None

                eval_results = []
                scores = []
                for ev_config in (experiment.evaluator_configs or []):
                    if isinstance(ev_config, dict):
                        ev_type = ev_config.get("type", "")
                        ev_cfg = ev_config.get("config", {})
                    else:
                        ev_type = ev_config.type
                        ev_cfg = ev_config.config

                    try:
                        evaluator = get_evaluator(ev_type)
                        ev_input = EvaluationInput(
                            input=case.get("input", ""),
                            expected_output=case.get("expected_output"),
                            actual_output=actual_output,
                            reference_context=case.get("reference_context"),
                            expected_schema=case.get("expected_schema"),
                        )
                        ev_result = evaluator.evaluate(ev_input, ev_cfg)
                        eval_results.append({
                            "evaluator_type": ev_result.evaluator_type,
                            "score": ev_result.score,
                            "passed": ev_result.passed,
                            "reasoning": ev_result.reasoning,
                            "metadata": ev_result.metadata,
                        })
                        scores.append(ev_result.score)
                    except Exception as e:
                        log.error("evaluator_error", evaluator=ev_type, error=str(e))
                        eval_results.append({
                            "evaluator_type": ev_type,
                            "score": 0.0,
                            "passed": False,
                            "reasoning": f"Evaluator error: {e}",
                            "metadata": {},
                        })
                        scores.append(0.0)

                evaluator_results = eval_results
                overall_score = sum(scores) / len(scores) if scores else None
                success_count += 1

            tc_id = None
            if case.get("id"):
                try:
                    tc_id = uuid.UUID(case["id"])
                except (ValueError, AttributeError):
                    pass

            result = ExperimentResult(
                experiment_id=experiment_id,
                test_case_id=tc_id,
                case_snapshot=case,
                input=case.get("input", ""),
                expected_output=case.get("expected_output"),
                actual_output=actual_output,
                provider_response=provider_response.raw_response,
                latency_ms=provider_response.latency_ms or latency_ms,
                input_tokens=provider_response.input_tokens,
                output_tokens=provider_response.output_tokens,
                total_tokens=provider_response.total_tokens,
                evaluator_results=evaluator_results,
                overall_score=overall_score,
                status=result_status,
                error_message=error_message,
            )
            db.add(result)
            results.append(result)

        db.flush()

        total = len(cases)
        passed_count = sum(
            1 for r in results
            if r.status == ResultStatus.success and r.overall_score is not None and r.overall_score >= 0.5
        )
        scored_results = [r for r in results if r.overall_score is not None]
        avg_score = sum(r.overall_score for r in scored_results) / len(scored_results) if scored_results else 0.0
        avg_latency = sum(r.latency_ms for r in results if r.latency_ms) / max(total, 1)
        total_tokens = sum(r.total_tokens for r in results if r.total_tokens)

        experiment.aggregate_metrics = {
            "total_cases": total,
            "success_count": success_count,
            "error_count": error_count,
            "passed_count": passed_count,
            "failed_count": success_count - passed_count,
            "average_score": round(avg_score, 4),
            "average_latency_ms": round(avg_latency, 2),
            "total_tokens": total_tokens,
        }

        if error_count > 0 and success_count > 0:
            experiment.status = ExperimentStatus.partially_completed
        elif error_count == total:
            experiment.status = ExperimentStatus.failed
        else:
            experiment.status = ExperimentStatus.completed

        experiment.completed_at = datetime.now(timezone.utc)
        db.commit()
        log.info("experiment_completed", status=experiment.status, metrics=experiment.aggregate_metrics)

    except Exception as e:
        db.rollback()
        experiment = db.get(Experiment, experiment_id)
        if experiment:
            experiment.status = ExperimentStatus.failed
            experiment.error_message = str(e)
            experiment.completed_at = datetime.now(timezone.utc)
            db.commit()
        log.error("experiment_failed", error=str(e))
        raise
