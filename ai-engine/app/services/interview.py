import os

from functools import lru_cache
from typing import Literal

from dotenv import load_dotenv
from pydantic import BaseModel, Field

from pymongo import MongoClient
from bson import ObjectId

from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage


load_dotenv()


# =====================================
# PYDANTIC OUTPUT MODELS
# =====================================

class InterviewQuestion(BaseModel):

    question: str

    category: Literal[
        "technical",
        "hr",
        "behavioral",
        "problem-solving"
    ]

    difficulty: Literal[
        "easy",
        "medium",
        "hard"
    ]

    evaluation_points: list[str] = Field(
        min_length=2,
        max_length=6
    )


class InterviewQuestionSet(BaseModel):

    questions: list[InterviewQuestion]


class AnswerEvaluation(BaseModel):

    score: int = Field(
        ge=0,
        le=100
    )

    feedback: str

    strengths: list[str]

    improvements: list[str]


class SessionEvaluation(BaseModel):

    overall_feedback: str

    strengths: list[str]

    improvements: list[str]

    recommendations: list[str]


# =====================================
# MONGODB CONNECTION
# =====================================

@lru_cache(maxsize=1)
def get_database():

    uri = os.getenv("MONGODB_URI")

    database_name = os.getenv(
        "MONGODB_DB_NAME",
        "careerpilot"
    )

    if not uri:
        raise RuntimeError(
            "MONGODB_URI is not configured"
        )

    client = MongoClient(
        uri,
        serverSelectionTimeoutMS=10000
    )

    client.admin.command("ping")

    return client[database_name]


# =====================================
# GROQ LLM
# =====================================

@lru_cache(maxsize=1)
def get_llm():

    api_key = os.getenv("GROQ_API_KEY")

    model_name = os.getenv("GROQ_MODEL")

    if not api_key:
        raise RuntimeError(
            "GROQ_API_KEY is missing"
        )

    if not model_name:
        raise RuntimeError(
            "GROQ_MODEL is missing"
        )

    return ChatGroq(
        model=model_name,
        api_key=api_key,
        temperature=0
    )


def generate_structured(schema, system_prompt, user_prompt):

    structured_model = get_llm().with_structured_output(
        schema,
        method="function_calling"
    )

    result = structured_model.invoke([
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_prompt)
    ])

    if isinstance(result, BaseModel):
        return result.model_dump()

    return schema.model_validate(result).model_dump()


# =====================================
# GET STUDENT PROFILE
# =====================================

def get_student_context(user_id: str):

    if not ObjectId.is_valid(user_id):
        raise ValueError("Invalid user ID")

    db = get_database()

    object_id = ObjectId(user_id)

    user = db["users"].find_one({
        "_id": object_id
    })

    if not user:
        raise ValueError("Student not found")

    profile = user.get("profile") or {}

    resume = db["resumes"].find_one(
        {
            "userId": object_id,
            "status": "completed"
        },
        sort=[("createdAt", -1)]
    )

    resume_data = (
        resume.get("extractedData") or {}
        if resume else {}
    )

    skills = set()

    for skill in profile.get("skills") or []:

        if isinstance(skill, str):
            skills.add(skill.strip())

    for skill in resume_data.get("skills") or []:

        if isinstance(skill, str):
            skills.add(skill.strip())

    return {

        "name": user.get("name", "Student"),

        "branch": profile.get("branch", ""),

        "skills": sorted(skills),

        "resume_summary": resume_data.get(
            "summary",
            ""
        ),

        "projects": resume_data.get(
            "projects",
            []
        ),

        "experience": resume_data.get(
            "experience",
            []
        )

    }


# =====================================
# GENERATE INTERVIEW QUESTIONS
# =====================================

def generate_interview_questions(
    user_id: str,
    target_role: str,
    interview_type: str,
    difficulty: str,
    question_count: int
):

    student = get_student_context(user_id)

    system_prompt = """
You are CareerPilot AI's professional mock interviewer.

Generate realistic interview practice questions for students.

Follow these rules:

1. Generate exactly the requested number of questions.
2. Follow the requested job role.
3. Follow the requested interview type.
4. Follow the selected difficulty.
5. Personalize questions using the student's skills,
   projects and experience when available.
6. Technical questions should test actual understanding.
7. Behavioral questions should assess communication,
   teamwork and problem solving.
8. Do not claim questions are from any real company.
9. Every question must have 2 to 6 evaluation points.
10. Avoid duplicate or nearly duplicate questions.

For technical interviews, focus on technical concepts.
For HR interviews, focus on communication and behavior.
For mixed interviews, include both.
"""

    user_prompt = f"""
STUDENT DETAILS:

Name: {student['name']}

Branch: {student['branch']}

Skills: {student['skills']}

Resume Summary: {student['resume_summary']}

Projects: {student['projects']}

Experience: {student['experience']}


INTERVIEW SETTINGS:

Target Role: {target_role}

Interview Type: {interview_type}

Difficulty: {difficulty}

Number of Questions: {question_count}

Generate exactly {question_count} interview questions.
"""

    result = generate_structured(
        InterviewQuestionSet,
        system_prompt,
        user_prompt
    )

    questions = result["questions"]

    if len(questions) != question_count:
        raise RuntimeError(
            f"Expected {question_count} questions but received {len(questions)}"
        )

    return questions


# =====================================
# EVALUATE ONE ANSWER
# =====================================

def evaluate_answer(
    target_role: str,
    difficulty: str,
    question: str,
    category: str,
    evaluation_points: list[str],
    answer: str
):

    system_prompt = """
You are an experienced technical and HR interviewer.

Evaluate the student's interview answer objectively.

Use these criteria:

1. Technical correctness.
2. Relevance to the question.
3. Conceptual understanding.
4. Explanation clarity.
5. Practical examples where relevant.

Score from 0 to 100.

Scoring guidance:

0-20: Incorrect or almost no relevant answer.
21-40: Very limited understanding.
41-60: Partially correct answer.
61-80: Good answer with some missing details.
81-100: Accurate, clear and comprehensive answer.

Important:

- Do not give high marks for unrelated answers.
- Do not reward merely long answers.
- A short but technically correct answer can receive
  a high score.
- Be constructive and specific.
- Do not invent facts about the student's experience.
- Provide useful strengths and improvements.
"""

    user_prompt = f"""
Target Role: {target_role}

Difficulty: {difficulty}

Question Category: {category}

Interview Question:
{question}

Expected Evaluation Points:
{evaluation_points}

Student's Answer:
{answer}

Evaluate this answer using the stated scoring criteria.
"""

    return generate_structured(
        AnswerEvaluation,
        system_prompt,
        user_prompt
    )


# =====================================
# FINAL INTERVIEW EVALUATION
# =====================================

def evaluate_interview_session(
    target_role: str,
    interview_type: str,
    answers: list
):

    system_prompt = """
You are a professional interview assessment evaluator.

Review the student's complete mock interview.

Consider:

1. Consistency across answers.
2. Technical understanding.
3. Communication and clarity.
4. Problem-solving approach.
5. Strengths and recurring weaknesses.

Give practical improvement recommendations.

Do not modify or invent individual question scores.
Do not guarantee job selection or placement.
"""

    user_prompt = f"""
Target Job Role: {target_role}

Interview Type: {interview_type}

Complete Interview Answers:

{answers}

Generate the final interview feedback report.
"""

    return generate_structured(
        SessionEvaluation,
        system_prompt,
        user_prompt
    )