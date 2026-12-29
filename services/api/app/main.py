from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import conversations, files, health, knowledge_spaces, users
from app.core.config import get_settings
from app.core.errors import register_exception_handlers


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version="0.3.0",
        docs_url="/docs" if settings.app_env != "production" else None,
        redoc_url=None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    )

    register_exception_handlers(app)

    app.include_router(health.router)

    v1_router = APIRouter(prefix=settings.api_v1_prefix)
    v1_router.include_router(users.router)
    v1_router.include_router(conversations.router)
    v1_router.include_router(knowledge_spaces.router)
    v1_router.include_router(files.router)
    app.include_router(v1_router)

    return app


app = create_app()
