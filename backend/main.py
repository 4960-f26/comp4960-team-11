import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from backend.database import (
    ReferralNotFoundError,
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
from backend.notifications import DiscordReferralNotifier


def frontend_origins() -> list[str]:
    configured_origins = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    return [
        origin.strip() for origin in configured_origins.split(",") if origin.strip()
    ]


async def get_referral_notifier() -> DiscordReferralNotifier:
    return DiscordReferralNotifier(
        os.getenv("DISCORD_BOT_TOKEN"), os.getenv("DISCORD_CHANNEL_ID")
    )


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
        duplicate = await repository.find_duplicate(referral)
        if duplicate is not None and not bypass_duplicate_warning:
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

        saved_referral = await repository.create(referral)
        notification = await notifier.notify(
            saved_referral,
            duplicate_warning_bypassed=duplicate is not None,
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
