import os
import json
from functools import lru_cache

from groq import Groq
from pydantic import BaseModel, Field
from typing import Literal

from langchain_core.messages import SystemMessage, HumanMessage
from app.services.interview import get_llm


class VoiceTurnResult(BaseModel):
    action: Literal["follow_up", "next_question", "complete"]
    speech: str
    next_question: str = ""
    topic: str = ""
    answer_score: int = Field(default=0, ge=0, le=100)
    feedback: str = ""


@lru_cache(maxsize=1)
def get_groq_client():
    key = os.getenv("GROQ_API_KEY")
    if not key:
        raise RuntimeError("GROQ_API_KEY is missing")
    return Groq(api_key=key)


def transcribe_audio(audio_bytes, filename, language="auto"):

    if not audio_bytes:
        raise ValueError("Audio is empty")

    params = {
        "file": (filename or "answer.webm", audio_bytes),
        "model": os.getenv(
            "GROQ_STT_MODEL",
            "whisper-large-v3-turbo"
        ),
        "response_format": "json",
        "temperature": 0,
        "prompt": (
            "Student answering a technical or HR interview. "
            "Preserve terms like Java, Python, React, MongoDB, "
            "DSA, SQL and software engineering."
        )
    }

    if language in ("en", "hi"):
        params["language"] = language

    response = get_groq_client().audio.transcriptions.create(
        **params
    )

    text = response.text.strip()

    if not text:
        raise ValueError("No speech detected. Please try again.")

    return text


def generate_voice_interviewer_turn(
    target_role,
    interview_type,
    difficulty,
    language,
    messages,
    questions_asked,
    max_questions,
    follow_up_streak=0
):

    model = get_llm().with_structured_output(
        VoiceTurnResult,
        method="function_calling"
    )

    language_instruction = {
        "en": "Speak professional English.",
        "hi": "Speak natural Hindi.",
        "hinglish": "Speak natural Hindi-English Hinglish.",
        "auto": "Match the candidate's language. Preserve English technical terms."
    }.get(language, "Speak professional English.")

    system_prompt = f"""
You are CareerPilot AI, a professional human interviewer.

Target Role: {target_role}
Interview Type: {interview_type}
Difficulty: {difficulty}

Language: {language_instruction}

RULES:

1. Conduct a realistic job interview.
2. Ask one question at a time.
3. Remember all previous answers.
4. Do not repeat questions.
5. Ask follow-up questions when answers are incomplete.
6. Ask deeper questions when answers are good.
7. Move to another topic when appropriate.
8. Maximum two consecutive follow-up questions.
9. Never reveal the answer before the candidate responds.
10. Keep spoken responses natural and concise.
11. Do not promise employment or placement.

Questions already asked: {questions_asked}
Maximum questions: {max_questions}
Current follow-up streak: {follow_up_streak}

ACTIONS:
- follow_up: Ask a deeper question about the last answer.
- next_question: Ask a new question.
- complete: Finish the interview.

If maximum questions have been reached, choose complete.

Return a structured response:
speech = exact words spoken by interviewer.
next_question = actual next question.
answer_score = score of last candidate answer, 0-100.
feedback = brief feedback on last answer.
"""

    context = {
        "conversation": messages[-24:],
        "questions_asked": questions_asked,
        "max_questions": max_questions,
        "follow_up_streak": follow_up_streak,
        "instruction": (
            "Start with a greeting and first question."
            if not messages else
            "Evaluate the latest answer and continue the interview."
        )
    }

    result = model.invoke([
        SystemMessage(content=system_prompt),
        HumanMessage(
            content=json.dumps(context, ensure_ascii=False)
        )
    ])

    data = result.model_dump()

    if questions_asked >= max_questions:
        data["action"] = "complete"
        data["next_question"] = ""

        if not data["speech"]:
            data["speech"] = "Thank you. Your interview is complete."

    return data