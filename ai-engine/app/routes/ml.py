from fastapi import APIRouter, Depends, HTTPException

from pydantic import BaseModel, Field

from starlette.concurrency import run_in_threadpool

from app.dependencies import verify_service_token

from app.ml.predict import predict_placement


router = APIRouter(
    prefix="/ai/ml",
    tags=["Placement Readiness ML"]
)


class PlacementFeatures(BaseModel):

    cgpa: float | None = Field(
        default=None,
        ge=0,
        le=10
    )

    resume_score: float | None = Field(
        default=None,
        ge=0,
        le=100
    )

    interview_score: float | None = Field(
        default=None,
        ge=0,
        le=100
    )

    dsa_solved: int = Field(
        default=0,
        ge=0,
        le=50000
    )

    projects_completed: int = Field(
        default=0,
        ge=0,
        le=1000
    )

    internships_count: int = Field(
        default=0,
        ge=0,
        le=100
    )

    skills_count: int = Field(
        default=0,
        ge=0,
        le=500
    )


@router.post(
    "/predict",
    dependencies=[Depends(verify_service_token)]
)
async def placement_prediction(
    request: PlacementFeatures
):

    try:

        features = request.model_dump()

        result = await run_in_threadpool(
            predict_placement,
            features
        )

        return {

            "success": True,

            **result

        }

    except Exception as error:

        print(
            "Placement prediction error:",
            str(error),
            flush=True
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to calculate placement assessment"
        )