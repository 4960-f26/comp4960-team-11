import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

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
    ReferralSubmission,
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
    application.add_middleware(
        CORSMiddleware,
        allow_origins=frontend_origins(),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT"],
        allow_headers=["Content-Type"],
    )

    @application.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/api/referrals", response_model=list[Referral])
    async def list_referrals(
        repository: Annotated[
            ReferralRepository, Depends(get_referral_repository)
        ],
    ) -> list[Referral]:
        return await repository.list_all()

    @application.post(
        "/api/referrals",
        response_model=ReferralSubmission,
        status_code=status.HTTP_201_CREATED,
    )
    async def create_referral(
        referral: ReferralCreate,
        repository: Annotated[
            ReferralRepository, Depends(get_referral_repository)
        ],
        notifier: Annotated[
            DiscordReferralNotifier, Depends(get_referral_notifier)
        ],
        bypass_duplicate_warning: bool = False,
    ) -> ReferralSubmission:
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
        repository: Annotated[
            ReferralRepository, Depends(get_referral_repository)
        ],
    ) -> Referral:
        if referral.referral_id != referral_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The referral ID in the URL and request body must match.",
            )
        try:
            return await repository.update(referral_id, referral)
        except ReferralNotFoundError as error:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Referral {referral_id} was not found.",
            ) from error

    return application


app = create_app()
