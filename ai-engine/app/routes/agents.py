from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)

from pydantic import BaseModel, Field

from starlette.concurrency import run_in_threadpool

from app.dependencies import verify_service_token

from app.agents.graph import run_career_plan


router = APIRouter(
    prefix="/ai/agents",
    tags=["Agentic AI"]
)


# =====================================
# REQUEST SCHEMA
# =====================================

class CareerPlanRequest(BaseModel):

    user_id: str = Field(
        min_length=24,
        max_length=24
    )

    target_role: str = Field(
        min_length=2,
        max_length=100
    )

    goal: str = Field(
        default="Prepare for placement",
        max_length=500
    )

    duration_days: int = Field(
        default=30,
        ge=7,
        le=90
    )

    include_interview: bool = True


# =====================================
# CAREER PLAN ENDPOINT
# =====================================

@router.post(
    "/career-plan",
    dependencies=[Depends(verify_service_token)]
)
async def generate_career_plan(
    request: CareerPlanRequest
):

    try:

        report = await run_in_threadpool(

            run_career_plan,

            request.user_id,

            request.target_role.strip(),

            request.goal.strip(),

            request.duration_days,

            request.include_interview

        )


        return {

            "success": True,

            "message": "Multi-agent career plan generated successfully",

            "report": report

        }


    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


    except Exception as error:

        print(
            "Agent workflow failed:",
            str(error),
            flush=True
        )

        raise HTTPException(
            status_code=502,
            detail="Career agent workflow failed. Check MongoDB and Groq configuration."
        )