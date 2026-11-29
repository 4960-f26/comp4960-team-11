import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from backend.access_control import (
    Role,
    SignedInUser,
    StaffUser,
    require_roles,
)
from backend.access_control import (
    router as auth_router,
)
from backend.database import (
    ReferralAlreadyExistsError,
    ReferralNotFoundError,
    ReferralPersistenceError,
    ReferralRepository,
    get_referral_repository,
    initialize_database,
)
from backend.models import (
    DuplicateReferralWarning,
    Referral,
    ReferralCreate,
    ReferralStatusUpdate,
    ReferralSubmission,
    StatusHistoryEntry,
    WorkflowStatus,
)
from backend.notifications import (
    DiscordReferralNotifier,
    ReferralNotificationEvent,
)


def frontend_origins() -> list[str]:
    configured_origins = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    return [
        origin.strip() for origin in configured_origins.split(",") if origin.strip()
    ]


class ApiRequestProtection:
    def __init__(self, app: ASGIApp, allowed_origins: list[str]) -> None:
        self.app = app
        self.allowed_origins = allowed_origins

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or not scope["path"].startswith("/api/"):
            await self.app(scope, receive, send)
            return

        request = Request(scope)
        origin = request.headers.get("origin")
        own_origin = f"{request.url.scheme}://{request.url.netloc}"
        if (
            request.method in {"POST", "PUT", "PATCH", "DELETE"}
            and origin is not None
            and origin != own_origin
            and origin not in self.allowed_origins
        ):
            response = JSONResponse(
                {"detail": "Request origin is not allowed."}, status_code=403
            )
            response.headers["Cache-Control"] = "no-store"
            await response(scope, receive, send)
            return

        async def prevent_caching(message: Message) -> None:
            if message["type"] == "http.response.start":
                MutableHeaders(scope=message)["Cache-Control"] = "no-store"
            await send(message)

        await self.app(scope, receive, prevent_caching)


async def get_referral_notifier() -> DiscordReferralNotifier:
    return DiscordReferralNotifier(
        os.getenv("DISCORD_BOT_TOKEN"), os.getenv("DISCORD_CHANNEL_ID")
    )


async def notify_submission_issue(
    notifier: DiscordReferralNotifier,
    referral: ReferralCreate,
    event: ReferralNotificationEvent,
    *,
    matching_referral_id: str | None = None,
) -> None:
    notification_referral = referral.model_copy(
        update={"possible_match_referral_id": matching_referral_id}
    )
    await notifier.notify(notification_referral, event=event)


def create_app(*, initialize_schema: bool = True) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        if initialize_schema:
            await initialize_database()
        yield

    application = FastAPI(
        title="CommunityCare Referral API",
        description="API for entering and tracking CommunityCare referrals.",
        lifespan=lifespan,
    )
    application.include_router(auth_router)
    allowed_origins = frontend_origins()

    @application.exception_handler(RequestValidationError)
    async def handle_validation_error(request: Request, error: RequestValidationError):
        if request.url.path.rstrip("/") == "/api/auth/sign-in":
            return JSONResponse(
                {"detail": "Enter a valid username and password."}, status_code=422
            )
        return await request_validation_exception_handler(request, error)

    application.add_middleware(ApiRequestProtection, allowed_origins=allowed_origins)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type"],
    )

    @application.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/api/referrals", response_model=list[Referral])
    async def list_referrals(
        _: SignedInUser,
        repository: Annotated[ReferralRepository, Depends(get_referral_repository)],
    ) -> list[Referral]:
        return await repository.list_all()

    @application.post(
        "/api/referrals",
        response_model=ReferralSubmission,
        status_code=status.HTTP_201_CREATED,
    )
    async def create_referral(
        referral: ReferralCreate,
        user: Annotated[
            StaffUser, Depends(require_roles(Role.FRONT_DESK, Role.COORDINATOR))
        ],
        repository: Annotated[ReferralRepository, Depends(get_referral_repository)],
        notifier: Annotated[DiscordReferralNotifier, Depends(get_referral_notifier)],
        bypass_duplicate_warning: bool = False,
    ) -> ReferralSubmission:
        if user.role == Role.FRONT_DESK:
            intake_workflow = {
                "workflow_status": WorkflowStatus.RECEIVED,
                "assigned_coordinator": None,
                "last_follow_up_date": None,
                "days_open": 0,
                "next_action": None,
                "ready_date": None,
                "days_to_ready": None,
                "possible_match_referral_id": None,
            }
            if any(
                getattr(referral, field) != value
                for field, value in intake_workflow.items()
            ):
                raise HTTPException(
                    403, "Your role cannot set referral workflow fields."
                )
        try:
            existing_id = await repository.get_by_id(referral.referral_id)
            duplicate = (
                None
                if existing_id is not None
                else await repository.find_duplicate(referral)
            )
        except ReferralPersistenceError as error:
            await notify_submission_issue(
                notifier,
                referral,
                ReferralNotificationEvent.SUBMISSION_FAILED,
            )
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    "The referral could not be checked or saved. "
                    "Please try again or contact a coordinator."
                ),
            ) from error

        if existing_id is not None:
            await notify_submission_issue(
                notifier,
                referral,
                ReferralNotificationEvent.DUPLICATE_BLOCKED,
                matching_referral_id=existing_id.referral_id,
            )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Referral ID {referral.referral_id} already exists. "
                    "Enter a unique Referral ID."
                ),
            )

        if duplicate is not None and not bypass_duplicate_warning:
            await notify_submission_issue(
                notifier,
                referral,
                ReferralNotificationEvent.DUPLICATE_BLOCKED,
                matching_referral_id=duplicate.referral_id,
            )
            warning = DuplicateReferralWarning(
                matching_referral_id=duplicate.referral_id
            )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=warning.model_dump(),
            )
        if duplicate is not None:
            referral = referral.model_copy(
                update={
                    "suspected_duplicate_at_intake": True,
                    "possible_match_referral_id": duplicate.referral_id,
                }
            )

        try:
            saved_referral = await repository.create(referral)
        except ReferralAlreadyExistsError as error:
            await notify_submission_issue(
                notifier,
                referral,
                ReferralNotificationEvent.DUPLICATE_BLOCKED,
                matching_referral_id=referral.referral_id,
            )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Referral ID {referral.referral_id} already exists. "
                    "Enter a unique Referral ID."
                ),
            ) from error
        except ReferralPersistenceError as error:
            await notify_submission_issue(
                notifier,
                referral,
                ReferralNotificationEvent.SUBMISSION_FAILED,
            )
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    "The referral could not be saved. "
                    "Please try again or contact a coordinator."
                ),
            ) from error

        notification = await notifier.notify(
            saved_referral,
            event=(
                ReferralNotificationEvent.DUPLICATE_BYPASSED
                if duplicate is not None
                else ReferralNotificationEvent.RECEIVED
            ),
        )
        return ReferralSubmission(
            **saved_referral.model_dump(),
            notification_status=notification.status,
            notification_message=notification.message,
        )

    @application.put("/api/referrals/{referral_id}", response_model=Referral)
    async def update_referral(
        referral_id: str,
        referral: ReferralCreate,
        user: Annotated[StaffUser, Depends(require_roles(Role.COORDINATOR))],
        repository: Annotated[ReferralRepository, Depends(get_referral_repository)],
    ) -> Referral:
        if referral.referral_id != referral_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The referral ID in the URL and request body must match.",
            )
        try:
            return await repository.update(referral_id, referral, actor_id=user.user_id)
        except ReferralNotFoundError as error:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Referral {referral_id} was not found.",
            ) from error

    @application.patch("/api/referrals/{referral_id}/status", response_model=Referral)
    async def update_status(
        referral_id: str,
        update: ReferralStatusUpdate,
        user: Annotated[
            StaffUser, Depends(require_roles(Role.CLINICIAN, Role.COORDINATOR))
        ],
        repository: Annotated[ReferralRepository, Depends(get_referral_repository)],
    ) -> Referral:
        try:
            return await repository.update_status(
                referral_id, update.workflow_status, actor_id=user.user_id
            )
        except ReferralNotFoundError as error:
            raise HTTPException(
                404, f"Referral {referral_id} was not found."
            ) from error

    @application.get("/api/referrals/{referral_id}/history")
    async def list_history(
        referral_id: str,
        _: Annotated[
            StaffUser,
            Depends(
                require_roles(
                    Role.COORDINATOR, Role.MANAGER, Role.COMPLIANCE, Role.ADMIN
                )
            ),
        ],
        repository: Annotated[ReferralRepository, Depends(get_referral_repository)],
    ) -> list[StatusHistoryEntry]:
        try:
            return await repository.list_history(referral_id)
        except ReferralNotFoundError as error:
            raise HTTPException(
                404, f"Referral {referral_id} was not found."
            ) from error

    return application


app = create_app()
