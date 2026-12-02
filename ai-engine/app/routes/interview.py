from typing import Literal

from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)

from pydantic import BaseModel, Field

from starlette.concurrency import run_in_threadpool

from app.dependencies import verify_service_token

from app.services.interview import (
    generate_interview_questions,
    evaluate_answer,
    evaluate_interview_session
)


router = APIRouter(
    prefix="/ai/interview",
    tags=["Mock AI Interview"]
)


# =====================================
# REQUEST SCHEMAS
# =====================================

class GenerateInterviewRequest(BaseModel):

    user_id: str = Field(
        min_length=24,
        max_length=24
    )

    target_role: str = Field(
        min_length=2,
        max_length=100
    )

    interview_type: Literal[
        "technical",
        "hr",
        "mixed"
    ]

    difficulty: Literal[
        "easy",
        "medium",
        "hard"
    ]

    question_count: int = Field(
        default=5,
        ge=3,
        le=10
    )


class EvaluateAnswerRequest(BaseModel):

    target_role: str

    difficulty: str

    question: str

    category: str

    evaluation_points: list[str]

    answer: str = Field(
        min_length=2,
        max_length=6000
    )


class SessionAnswer(BaseModel):

    question: str

    category: str

    answer: str

    score: int = Field(
        ge=0,
        le=100
    )


class EvaluateSessionRequest(BaseModel):

    target_role: str

    interview_type: str

    answers: list[SessionAnswer] = Field(
        min_length=1,
        max_length=10
    )


# =====================================
# GENERATE INTERVIEW
# =====================================

@router.post(
    "/generate",
    dependencies=[Depends(verify_service_token)]
)
async def generate_interview(
    request: GenerateInterviewRequest
):

    try:

        questions = await run_in_threadpool(
            generate_interview_questions,

            request.user_id,

            request.target_role.strip(),

            request.interview_type,

            request.difficulty,

            request.question_count
        )

        return {

            "success": True,

            "message": "Interview questions generated successfully",

            "questions": questions

        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        print(
            "Interview generation error:",
            str(error),
            flush=True
        )

        raise HTTPException(
            status_code=502,
            detail="Unable to generate interview questions"
        )


# =====================================
# EVALUATE ANSWER
# =====================================

@router.post(
    "/evaluate-answer",
    dependencies=[Depends(verify_service_token)]
)
async def evaluate_interview_answer(
    request: EvaluateAnswerRequest
):

    try:

        result = await run_in_threadpool(
            evaluate_answer,

            request.target_role,

            request.difficulty,

            request.question,

            request.category,

            request.evaluation_points,

            request.answer
        )

        return {

            "success": True,

            "evaluation": result

        }

    except Exception as error:

        print(
            "Answer evaluation error:",
            str(error),
            flush=True
        )

        raise HTTPException(
            status_code=502,
            detail="Unable to evaluate the submitted answer"
        )


# =====================================
# FINAL SESSION EVALUATION
# =====================================

@router.post(
    "/evaluate-session",
    dependencies=[Depends(verify_service_token)]
)
async def evaluate_session(
    request: EvaluateSessionRequest
):

    try:

        answers = [
            item.model_dump()
            for item in request.answers
        ]

        result = await run_in_threadpool(
            evaluate_interview_session,

            request.target_role,

            request.interview_type,

            answers
        )

        return {

            "success": True,

            "evaluation": result

        }

    except Exception as error:

        print(
            "Final evaluation error:",
            str(error),
            flush=True
        )

        raise HTTPException(
            status_code=502,
            detail="Unable to generate final interview report"
        )