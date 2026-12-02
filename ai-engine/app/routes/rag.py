from typing import Literal

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends
)

from pydantic import BaseModel, Field

from starlette.concurrency import run_in_threadpool

from app.dependencies import verify_service_token

from app.rag.pipeline import (
    ingest_pdf_document,
    answer_question
)


router = APIRouter(
    prefix="/ai/rag",
    tags=["RAG Career Assistant"]
)


# ----------------------------------
# REQUEST SCHEMAS
# ----------------------------------

class ChatHistoryItem(BaseModel):

    role: Literal["user", "assistant"]

    content: str = Field(
        min_length=1,
        max_length=2000
    )


class RAGChatRequest(BaseModel):

    user_id: str

    question: str = Field(
        min_length=2,
        max_length=2000
    )

    history: list[ChatHistoryItem] = Field(
        default_factory=list,
        max_length=10
    )


# ----------------------------------
# DOCUMENT INGESTION
# ----------------------------------

@router.post(
    "/ingest",
    dependencies=[Depends(verify_service_token)]
)
async def ingest_document(

    file: UploadFile = File(...),

    user_id: str = Form(...),

    document_id: str = Form(...)

):

    if not user_id.strip() or not document_id.strip():

        raise HTTPException(
            status_code=400,
            detail="User ID and Document ID are required"
        )

    contents = await file.read()

    if not contents:

        raise HTTPException(
            status_code=400,
            detail="Uploaded PDF is empty"
        )

    if len(contents) > 5 * 1024 * 1024:

        raise HTTPException(
            status_code=413,
            detail="Maximum PDF size is 5 MB"
        )

    if contents[:5] != b"%PDF-":

        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file"
        )

    try:

        result = await run_in_threadpool(
            ingest_pdf_document,

            contents,

            user_id,

            document_id,

            file.filename or "document.pdf"
        )

        return {
            "success": True,

            "message": "Document ingested successfully",

            **result
        }

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception as error:

        print(
            "Document ingestion error:",
            str(error),
            flush=True
        )

        raise HTTPException(
            status_code=502,
            detail="Document ingestion failed. Check MongoDB Vector Search configuration."
        )

    finally:

        await file.close()


# ----------------------------------
# RAG CHAT
# ----------------------------------

@router.post(
    "/chat",
    dependencies=[Depends(verify_service_token)]
)
async def rag_chat(request: RAGChatRequest):

    question = request.question.strip()

    if not question:

        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    try:

        result = await run_in_threadpool(
            answer_question,

            question,

            request.user_id,

            [
                item.model_dump()
                for item in request.history
            ]
        )

        return {
            "success": True,

            "answer": result["answer"],

            "sources": result["sources"]
        }

    except Exception as error:

        print(
            "RAG chat error:",
            str(error),
            flush=True
        )

        raise HTTPException(
            status_code=502,
            detail="Unable to generate AI response. Check vector database and Groq configuration."
        )