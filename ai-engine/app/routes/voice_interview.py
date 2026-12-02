from typing import Literal

from fastapi import (
    APIRouter,
    HTTPException,
    Depends,
    UploadFile,
    File,
    Form
)

from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.dependencies import verify_service_token

from app.services.voice_interview import (
    transcribe_audio,
    generate_voice_interviewer_turn
)


router = APIRouter(
    prefix="/ai/interview/voice",
    tags=["Voice Interview"]
)


class ConversationMessage(BaseModel):
    role: Literal["interviewer", "candidate"]
    content: str = Field(min_length=1, max_length=6000)


class VoiceTurnRequest(BaseModel):
    target_role: str
    interview_type: Literal["technical", "hr", "mixed"]
    difficulty: Literal["easy", "medium", "hard"]
    language: Literal["auto", "en", "hi", "hinglish"]

    messages: list[ConversationMessage] = Field(default_factory=list)

    questions_asked: int = Field(default=0, ge=0, le=12)
    max_questions: int = Field(default=8, ge=3, le=12)
    follow_up_streak: int = Field(default=0, ge=0, le=2)


@router.post(
    "/transcribe",
    dependencies=[Depends(verify_service_token)]
)
async def transcribe(
    file: UploadFile = File(...),
    language: str = Form("auto")
):
    audio = await file.read()

    if not audio:
        raise HTTPException(400, "Empty audio recording")

    if len(audio) > 20 * 1024 * 1024:
        raise HTTPException(413, "Audio must be under 20 MB")

    if language not in ["auto", "en", "hi", "hinglish"]:
        raise HTTPException(400, "Unsupported language")

    whisper_language = (
        "en" if language == "en"
        else "hi" if language == "hi"
        else "auto"
    )

    try:
        transcript = await run_in_threadpool(
            transcribe_audio,
            audio,
            file.filename or "answer.webm",
            whisper_language
        )

        return {
            "success": True,
            "transcript": transcript
        }

    except ValueError as error:
        raise HTTPException(400, str(error))

    except Exception as error:
        print("Transcription error:", str(error), flush=True)
        raise HTTPException(502, "Speech transcription failed")


@router.post(
    "/turn",
    dependencies=[Depends(verify_service_token)]
)
async def interview_turn(request: VoiceTurnRequest):

    try:
        result = await run_in_threadpool(
            generate_voice_interviewer_turn,
            request.target_role,
            request.interview_type,
            request.difficulty,
            request.language,
            [message.model_dump() for message in request.messages],
            request.questions_asked,
            request.max_questions,
            request.follow_up_streak
        )

        return {
            "success": True,
            "result": result
        }

    except Exception as error:
        print("Voice interview error:", str(error), flush=True)
        raise HTTPException(502, "AI interviewer failed")