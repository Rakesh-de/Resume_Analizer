import os

import fitz

from dotenv import load_dotenv
from pydantic import BaseModel, Field

from langchain_groq import ChatGroq

load_dotenv()


# Expected AI output structure
class ResumeAnalysis(BaseModel):
    summary: str = Field(
        description="A short factual summary of the resume"
    )

    skills: list[str] = Field(
        description="Technical and professional skills explicitly supported by the resume"
    )

    education: list[str] = Field(
        description="Education details including degree and institution when available"
    )

    experience: list[str] = Field(
        description="Work experience, internships and relevant responsibilities"
    )

    projects: list[str] = Field(
        description="Projects and their technologies or contributions"
    )

    overall_score: int = Field(
        ge=0,
        le=100,
        description="Estimated resume quality score from 0 to 100"
    )

    strengths: list[str] = Field(
        description="Strong aspects of the resume"
    )

    weaknesses: list[str] = Field(
        description="Areas where the resume can improve"
    )

    suggestions: list[str] = Field(
        description="Actionable improvements for the student"
    )

    missing_sections: list[str] = Field(
        description="Important resume sections that appear to be missing"
    )


# Extract text from PDF
def extract_pdf_text(pdf_bytes: bytes) -> str:

    try:
        with fitz.open(
            stream=pdf_bytes,
            filetype="pdf"
        ) as document:

            if len(document) == 0:
                raise ValueError("PDF contains no pages")

            if len(document) > 30:
                raise ValueError(
                    "Resume PDF must contain 30 pages or fewer"
                )

            pages = []

            for page in document:
                pages.append(
                    page.get_text("text")
                )

        extracted_text = "\n".join(pages).strip()

        if len(extracted_text) < 50:
            raise ValueError(
                "No sufficient selectable text found. "
                "Scanned/image-only PDFs are not supported yet."
            )

        return extracted_text[:30000]

    except ValueError:
        raise

    except Exception as error:
        raise ValueError(
            f"Could not read PDF: {error}"
        ) from error


# Analyze resume using Groq and LangChain
def analyze_resume(resume_text: str) -> dict:

    api_key = os.getenv("GROQ_API_KEY")
    model_name = os.getenv("GROQ_MODEL")

    if not api_key:
        raise RuntimeError(
            "GROQ_API_KEY is not configured"
        )

    if not model_name or model_name.startswith("YOUR_"):
        raise RuntimeError(
            "GROQ_MODEL is not configured"
        )

    llm = ChatGroq(
        model=model_name,
        api_key=api_key,
        temperature=0
    )

    structured_llm = llm.with_structured_output(
        ResumeAnalysis,
        method="json_schema",
        strict=True
    )

    system_prompt = """
You are an experienced technical resume reviewer.

Analyze the supplied student resume carefully.

Rules:

1. Only extract information supported by the document.
2. Never invent skills, degrees, experience or projects.
3. Keep the summary short and factual.
4. Identify technical skills accurately.
5. Suggest practical resume improvements.
6. Report missing sections only when they are not evident.
7. Estimate resume quality based on structure, clarity,
   relevance, completeness and presentation.
8. Do not treat this score as a guaranteed ATS score
   or a prediction of placement success.
9. Return all fields according to the required schema.
"""

    response = structured_llm.invoke([
        ("system", system_prompt),
        (
            "human",
            f"Analyze this resume:\n\n{resume_text}"
        )
    ])

    if isinstance(response, ResumeAnalysis):
        result = response.model_dump()
    else:
        result = ResumeAnalysis.model_validate(response).model_dump()

    return {
        "extractedData": {
            "summary": result["summary"],
            "skills": result["skills"],
            "education": result["education"],
            "experience": result["experience"],
            "projects": result["projects"]
        },

        "analysis": {
            "overallScore": result["overall_score"],
            "strengths": result["strengths"],
            "weaknesses": result["weaknesses"],
            "suggestions": result["suggestions"],
            "missingSections": result["missing_sections"]
        }
    }


# Complete processing pipeline
def process_resume(pdf_bytes: bytes) -> dict:

    resume_text = extract_pdf_text(pdf_bytes)

    result = analyze_resume(resume_text)

    return result