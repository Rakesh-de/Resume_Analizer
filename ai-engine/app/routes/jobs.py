from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)

from pydantic import BaseModel, Field

from starlette.concurrency import run_in_threadpool

from app.dependencies import verify_service_token

from app.ml.predict import recommend_jobs


router = APIRouter(
    prefix="/ai/jobs",
    tags=["ML Job Recommendations"]
)


# =====================================
# REQUEST MODEL
# =====================================

class JobRecommendationRequest(BaseModel):

    user_id: str = Field(
        min_length=24,
        max_length=24
    )

    target_role: str = Field(
        default="",
        max_length=100
    )

    limit: int = Field(
        default=20,
        ge=1,
        le=50
    )


# =====================================
# RECOMMENDATION API
# =====================================

@router.post(
    "/recommend",
    dependencies=[Depends(verify_service_token)]
)
async def job_recommendation(
    request: JobRecommendationRequest
):

    try:

        result = await run_in_threadpool(

            recommend_jobs,

            request.user_id,

            request.target_role.strip(),

            request.limit

        )

        return {

            "success": True,

            **result

        }


    except ValueError as error:

        raise HTTPException(

            status_code=400,

            detail=str(error)

        )


    except Exception as error:

        print(
            "Job recommendation error:",
            str(error),
            flush=True
        )

        raise HTTPException(

            status_code=500,

            detail="Job recommendation could not be completed"

        )