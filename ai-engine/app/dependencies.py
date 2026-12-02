import os
import secrets

from fastapi import Header, HTTPException
from dotenv import load_dotenv

load_dotenv()


def verify_service_token(
    x_service_token: str | None = Header(default=None)
):
    expected_token = os.getenv("AI_SERVICE_TOKEN")

    if not expected_token:
        raise HTTPException(
            status_code=503,
            detail="AI service authentication is not configured"
        )

    if (
        not x_service_token
        or not secrets.compare_digest(
            x_service_token,
            expected_token
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid service authentication"
        )

    return True