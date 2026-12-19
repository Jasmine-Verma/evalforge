from fastapi import APIRouter
from pydantic import BaseModel
from app.providers import get_provider_status

router = APIRouter()


class ApiKeyUpdate(BaseModel):
    anthropic_api_key: str | None = None
    openai_api_key: str | None = None


@router.get("/providers")
def list_providers():
    return get_provider_status()


@router.post("/keys")
def update_keys(data: ApiKeyUpdate):
    """Write API keys to backend .env file. Keys are never returned to the client."""
    import os
    env_path = os.path.join(os.path.dirname(__file__), "../../../../.env")
    env_path = os.path.abspath(env_path)

    lines = []
    if os.path.exists(env_path):
        with open(env_path) as f:
            lines = f.readlines()

    def set_var(lines: list[str], key: str, value: str) -> list[str]:
        updated = False
        for i, line in enumerate(lines):
            if line.startswith(f"{key}="):
                lines[i] = f"{key}={value}\n"
                updated = True
                break
        if not updated:
            lines.append(f"{key}={value}\n")
        return lines

    if data.anthropic_api_key is not None:
        lines = set_var(lines, "ANTHROPIC_API_KEY", data.anthropic_api_key)
    if data.openai_api_key is not None:
        lines = set_var(lines, "OPENAI_API_KEY", data.openai_api_key)

    with open(env_path, "w") as f:
        f.writelines(lines)

    # Reload settings cache
    from app.config import get_settings
    get_settings.cache_clear()

    return {"message": "Keys saved. Restart the backend server to apply."}
