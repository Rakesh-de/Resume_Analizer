import os
from functools import lru_cache
from typing import Any

from dotenv import load_dotenv
from pymongo import MongoClient
from bson import ObjectId

from pydantic import BaseModel, Field

from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser


load_dotenv()


# =====================================================
# 1. PYDANTIC OUTPUT SCHEMAS
# =====================================================

class RoleProfile(BaseModel):

    required_skills: list[str] = Field(default_factory=list)

    preferred_skills: list[str] = Field(default_factory=list)

    core_topics: list[str] = Field(default_factory=list)

    interview_focus: list[str] = Field(default_factory=list)


class LearningWeek(BaseModel):

    week: int

    goal: str

    topics: list[str] = Field(default_factory=list)

    practice_tasks: list[str] = Field(default_factory=list)


class LearningPlan(BaseModel):

    title: str

    duration_days: int

    weekly_goals: list[LearningWeek] = Field(default_factory=list)

    recommendations: list[str] = Field(default_factory=list)


class InterviewQuestion(BaseModel):

    question: str

    category: str

    difficulty: str

    evaluation_points: list[str] = Field(default_factory=list)


class InterviewPack(BaseModel):

    questions: list[InterviewQuestion] = Field(default_factory=list)


class CareerSummary(BaseModel):

    overview: str

    priority_actions: list[str] = Field(default_factory=list)


# =====================================================
# 2. DATABASE CONNECTION
# =====================================================

@lru_cache(maxsize=1)
def get_database():

    uri = os.getenv("MONGODB_URI")

    db_name = os.getenv(
        "MONGODB_DB_NAME",
        "careerpilot"
    )

    if not uri:
        raise RuntimeError("MONGODB_URI is missing")

    client = MongoClient(
        uri,
        serverSelectionTimeoutMS=10000
    )

    client.admin.command("ping")

    print("Agent system connected to MongoDB")

    return client[db_name]


def get_student_context(user_id: str) -> dict:

    if not ObjectId.is_valid(user_id):
        raise ValueError("Invalid user ID")

    db = get_database()

    object_id = ObjectId(user_id)

    user = db["users"].find_one({
        "_id": object_id
    })

    if not user:
        raise ValueError("Student account not found")

    resume = db["resumes"].find_one(
        {
            "userId": object_id,
            "status": "completed"
        },
        sort=[("createdAt", -1)]
    )

    profile = user.get("profile") or {}

    extracted = (
        resume.get("extractedData", {})
        if resume else {}
    )

    skills = set()

    for skill in profile.get("skills", []):
        if isinstance(skill, str) and skill.strip():
            skills.add(skill.strip())

    for skill in extracted.get("skills", []):
        if isinstance(skill, str) and skill.strip():
            skills.add(skill.strip())

    return {
        "student": {
            "name": user.get("name", "Student"),
            "email": user.get("email", "")
        },

        "profile": profile,

        "resume_available": resume is not None,

        "resume_id": str(resume["_id"]) if resume else None,

        "resume_summary": (
            extracted.get("summary", "")
            if resume else ""
        ),

        "resume_projects": (
            extracted.get("projects", [])
            if resume else []
        ),

        "resume_strengths": (
            resume.get("analysis", {}).get("strengths", [])
            if resume else []
        ),

        "current_skills": sorted(skills)
    }


# =====================================================
# 3. LLM INITIALIZATION
# =====================================================

@lru_cache(maxsize=1)
def get_llm():

    api_key = os.getenv("GROQ_API_KEY")

    model = os.getenv("GROQ_MODEL")

    if not api_key:
        raise RuntimeError("GROQ_API_KEY is missing")

    if not model:
        raise RuntimeError("GROQ_MODEL is missing")

    return ChatGroq(
        model=model,
        api_key=api_key,
        temperature=0
    )


# =====================================================
# 4. STRUCTURED LLM HELPER
# =====================================================

def generate_structured_output(
    schema,
    system_prompt: str,
    input_data: dict[str, Any]
):

    parser = PydanticOutputParser(
        pydantic_object=schema
    )

    prompt = ChatPromptTemplate.from_messages([

        (
            "system",
            system_prompt
            + "\n\n"
            + "{format_instructions}"
        ),

        (
            "human",
            "Analyze this input and generate the requested result:\n{input_data}"
        )

    ])

    chain = prompt | get_llm() | parser

    response = chain.invoke({

        "format_instructions":
            parser.get_format_instructions(),

        "input_data": str(input_data)

    })

    return response.model_dump()


# =====================================================
# 5. HELPER FUNCTIONS
# =====================================================

def normalize_skill(skill: str) -> str:

    return " ".join(
        str(skill).lower().strip().split()
    )


def match_job_skills(
    student_skills: list[str],
    required_skills: list[str],
    preferred_skills: list[str]
):

    student_set = {
        normalize_skill(skill)
        for skill in student_skills
    }

    required = list(dict.fromkeys(
        str(skill).strip()
        for skill in required_skills
        if str(skill).strip()
    ))

    preferred = list(dict.fromkeys(
        str(skill).strip()
        for skill in preferred_skills
        if str(skill).strip()
    ))

    matched = [
        skill for skill in required
        if normalize_skill(skill) in student_set
    ]

    missing = [
        skill for skill in required
        if normalize_skill(skill) not in student_set
    ]

    matched_preferred = [
        skill for skill in preferred
        if normalize_skill(skill) in student_set
    ]

    required_score = (
        len(matched) / len(required) * 75
        if required else 0
    )

    preferred_score = (
        len(matched_preferred) / len(preferred) * 25
        if preferred else 0
    )

    score = round(
        required_score + preferred_score
    )

    if not preferred:
        score = round(
            len(matched) / len(required) * 100
        ) if required else 0

    return {
        "matchScore": min(score, 100),
        "matchedSkills": matched,
        "missingSkills": missing
    }


# =====================================================
# 6. SUPERVISOR AGENT
# =====================================================

def supervisor_agent(state: dict):

    target_role = state.get("target_role", "").strip()

    if not target_role:
        raise ValueError("Target job role is required")

    tasks = [
        "Analyze student profile and resume",
        "Identify target role requirements",
        "Find available job matches",
        "Generate personalized learning roadmap"
    ]

    if state.get("include_interview", True):
        tasks.append(
            "Generate personalized mock interview questions"
        )

    return {
        "execution_plan": tasks,
        "workflow_status": "started"
    }


# =====================================================
# 7. RESUME AGENT
# =====================================================

def resume_agent(state: dict):

    context = get_student_context(
        state["user_id"]
    )

    return {

        "student": context["student"],

        "profile": context["profile"],

        "resume_available": context["resume_available"],

        "source_resume_id": context["resume_id"],

        "resume_summary": context["resume_summary"],

        "resume_projects": context["resume_projects"],

        "resume_strengths": context["resume_strengths"],

        "current_skills": context["current_skills"]

    }


# =====================================================
# 8. JOB AGENT
# =====================================================

def job_agent(state: dict):

    target_role = state["target_role"]

    current_skills = state.get(
        "current_skills",
        []
    )

    role_profile = generate_structured_output(

        RoleProfile,

        """
You are the Job Agent of CareerPilot AI.

Analyze the target job role and identify:

1. Essential technical skills.
2. Preferred skills.
3. Important technical topics.
4. Likely interview focus areas.

Do not assume that the student already knows these skills.

Return realistic skills relevant to the requested role.
Return the result only in the requested structured format.
""",

        {
            "target_role": target_role,

            "student_branch": (
                state.get("profile", {}).get("branch", "")
            ),

            "student_skills": current_skills,

            "goal": state.get("goal", "")
        }

    )

    # Find available jobs from MongoDB
    db = get_database()

    job_cursor = db["jobs"].find(
        {
            "isActive": {"$ne": False}
        }
    ).limit(100)

    job_matches = []

    for job in job_cursor:

        required = job.get(
            "requiredSkills", []
        )

        preferred = job.get(
            "preferredSkills", []
        )

        if not required:
            continue

        match = match_job_skills(
            current_skills,
            required,
            preferred
        )

        if match["matchScore"] > 0:

            job_matches.append({

                "jobId": str(job["_id"]),

                "title": job.get("title", "Untitled Role"),

                "company": job.get("company", "Not specified"),

                "location": job.get("location", ""),

                **match

            })

    job_matches.sort(
        key=lambda item: item["matchScore"],
        reverse=True
    )

    # Match student against role-level requirements
    role_match = match_job_skills(
        current_skills,
        role_profile["required_skills"],
        role_profile["preferred_skills"]
    )

    return {

        "role_profile": role_profile,

        "job_matches": job_matches[:5],

        "matched_skills": role_match["matchedSkills"],

        "missing_skills": role_match["missingSkills"],

        "skill_match_percentage": role_match["matchScore"],

        "job_listings_found": len(job_matches)

    }


# =====================================================
# 9. LEARNING AGENT
# =====================================================

def learning_agent(state: dict):

    payload = {

        "student_name": (
            state.get("student", {}).get("name", "Student")
        ),

        "target_role": state["target_role"],

        "duration_days": state["duration_days"],

        "current_skills": state.get("current_skills", []),

        "required_skills": (
            state.get("role_profile", {})
            .get("required_skills", [])
        ),

        "missing_skills": state.get("missing_skills", []),

        "interview_focus": (
            state.get("role_profile", {})
            .get("interview_focus", [])
        )

    }

    result = generate_structured_output(

        LearningPlan,

        """
You are the Learning Agent of CareerPilot AI.

Generate a realistic learning roadmap.

Requirements:

1. Follow the requested duration.
2. Give weekly goals in chronological order.
3. Focus on the missing technical skills.
4. Include practical coding and project activities.
5. Include revision and interview preparation.
6. Do not assume the student has unlimited study time.
7. Give actionable tasks, not vague advice.
8. Do not promise guaranteed placement.

Return a structured learning plan.
""",

        payload

    )

    return {
        "learning_plan": result
    }


# =====================================================
# 10. INTERVIEW AGENT
# =====================================================

def interview_agent(state: dict):

    payload = {

        "target_role": state["target_role"],

        "current_skills": state.get("current_skills", []),

        "missing_skills": state.get("missing_skills", []),

        "technical_topics": (
            state.get("role_profile", {})
            .get("core_topics", [])
        ),

        "interview_focus": (
            state.get("role_profile", {})
            .get("interview_focus", [])
        )

    }

    result = generate_structured_output(

        InterviewPack,

        """
You are the Interview Agent of CareerPilot AI.

Create exactly 8 personalized interview questions.

Include:
- Technical questions
- Practical scenario questions
- Problem-solving questions
- HR and behavioral questions

Cover the target job role and identified skill gaps.

For every question include:
1. Question text
2. Category
3. Difficulty
4. Evaluation points

Do not provide fabricated company-specific interview questions.
These are practice questions, not verified past interview questions.
""",

        payload

    )

    return {
        "interview_questions": result["questions"]
    }


# =====================================================
# 11. FINAL SUPERVISOR AGENT
# =====================================================

def final_supervisor_agent(state: dict):

    payload = {

        "target_role": state["target_role"],

        "duration_days": state["duration_days"],

        "current_skills": state.get("current_skills", []),

        "missing_skills": state.get("missing_skills", []),

        "job_matches": state.get("job_matches", []),

        "has_resume": state.get("resume_available", False),

        "learning_plan": state.get("learning_plan", {})

    }

    result = generate_structured_output(

        CareerSummary,

        """
You are the final Career Supervisor Agent.

Summarize all agent results into a practical career
preparation report.

Give:
1. A short overall assessment.
2. The most important next actions in priority order.

Be honest about missing resume information and
unavailable job listings.

Do not invent placement outcomes or guarantee employment.
""",

        payload

    )

    include_interview = state.get(
        "include_interview",
        True
    )

    report = {

        "student": state.get("student", {}),

        "targetRole": state["target_role"],

        "durationDays": state["duration_days"],

        "goal": state.get("goal", ""),

        "resume": {

            "available": state.get("resume_available", False),

            "resumeId": state.get("source_resume_id"),

            "summary": state.get("resume_summary", ""),

            "projects": state.get("resume_projects", []),

            "strengths": state.get("resume_strengths", [])

        },

        "currentSkills": state.get("current_skills", []),

        "roleProfile": state.get("role_profile", {}),

        "skillGap": {

            "matchedSkills": state.get("matched_skills", []),

            "missingSkills": state.get("missing_skills", []),

            "matchPercentage": state.get("skill_match_percentage", 0)

        },

        "jobMatches": state.get("job_matches", []),

        "jobListingsFound": state.get("job_listings_found", 0),

        "learningPlan": state.get("learning_plan", {}),

        "interview": {

            "questions": state.get("interview_questions", [])

        } if include_interview else None,

        "summary": result,

        "executionPlan": state.get("execution_plan", [])

    }

    return {

        "final_report": report,

        "workflow_status": "completed"

    }