from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.database.session import check_database_health
from app.schemas.api import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    db_status = await check_database_health()
    overall = "ok" if db_status in {"connected", "unconfigured"} else "degraded"
    return HealthResponse(
        status=overall,
        environment=settings.app_env,
        database=db_status,
        auth_configured=settings.is_supabase_configured,
    )
