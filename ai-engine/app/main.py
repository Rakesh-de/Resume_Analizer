from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Depends

from app.dependencies import verify_service_token

from app.routes.resume import router as resume_router

from app.routes.rag import router as rag_router

from app.routes.agents import router as agents_router

from app.routes.jobs import router as jobs_router

from app.routes.interview import router as interview_router


from app.routes.voice_interview import router as voice_interview_router

app = FastAPI(

    title="CareerPilot AI Engine",

    description=(
        "Resume Analysis, RAG, Agentic AI, "
        "Machine Learning and Mock Interviews"
    ),

    version="1.0.0"

)


# Resume Analyzer
app.include_router(resume_router)


# RAG Career Assistant
app.include_router(rag_router)


# Agentic AI
app.include_router(agents_router)


# ML Job Recommendations
app.include_router(jobs_router)


# Mock AI Interview
app.include_router(interview_router)

app.include_router(voice_interview_router)

@app.get("/")
async def root():

    return {
        "success": True,
        "message": "CareerPilot AI Engine is running"
    }


@app.get("/health")
async def health():

    return {
        "success": True,
        "service": "FastAPI",
        "status": "healthy"
    }


@app.get(
    "/internal/ping",
    dependencies=[Depends(verify_service_token)]
)
async def internal_ping():

    return {
        "success": True,
        "message": "Express connected to AI Engine"
    }