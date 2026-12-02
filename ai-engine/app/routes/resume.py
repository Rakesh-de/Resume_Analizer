from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends
)

from starlette.concurrency import run_in_threadpool

from app.dependencies import verify_service_token

from app.services.resume import process_resume


router = APIRouter(
    prefix="/ai/resume",
    tags=["Resume Analyzer"]
)


@router.post("/analyze")
async def resume_analyze(
    file: UploadFile = File(...),
    user_id: str = Form(...),
    authenticated: bool = Depends(verify_service_token)
):

    if not user_id.strip():
        raise HTTPException(
            status_code=400,
            detail="User ID is required"
        )

    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )

    contents = await file.read()

    if len(contents) == 0:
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
            process_resume,
            contents
        )

        return {
            "success": True,
            "message": "Resume analyzed successfully",
            **result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception:
        # Do not expose API keys or internal provider errors
        print("Resume analysis failed", flush=True)

        raise HTTPException(
            status_code=502,
            detail="AI resume analysis failed. Check Groq configuration and model availability."
        )

    finally:
        await file.close()