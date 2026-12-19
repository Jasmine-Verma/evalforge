from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import projects, datasets, experiments, prompts, settings
import structlog

logger = structlog.get_logger()

app = FastAPI(
    title="EvalForge API",
    description="AI Evaluation & Reliability Platform",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(projects.router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(datasets.router, prefix="/api/v1/datasets", tags=["datasets"])
app.include_router(experiments.router, prefix="/api/v1/experiments", tags=["experiments"])
app.include_router(prompts.router, prefix="/api/v1/prompts", tags=["prompts"])
app.include_router(settings.router, prefix="/api/v1/settings", tags=["settings"])


@app.get("/health")
def health():
    return {"status": "ok", "version": "0.1.0"}
