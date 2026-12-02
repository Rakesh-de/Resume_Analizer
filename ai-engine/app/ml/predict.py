import os
import re

from functools import lru_cache

from bson import ObjectId

from dotenv import load_dotenv

from pymongo import MongoClient

from sklearn.feature_extraction.text import TfidfVectorizer

from sklearn.metrics.pairwise import cosine_similarity


load_dotenv()


# =========================================
# MONGODB CONFIGURATION
# =========================================

MONGODB_URI = os.getenv("MONGODB_URI")

DATABASE_NAME = os.getenv(
    "MONGODB_DB_NAME",
    "careerpilot"
)


@lru_cache(maxsize=1)
def get_database():

    if not MONGODB_URI:

        raise RuntimeError(
            "MONGODB_URI is not configured"
        )

    client = MongoClient(
        MONGODB_URI,
        serverSelectionTimeoutMS=10000
    )

    client.admin.command("ping")

    return client[DATABASE_NAME]


# =========================================
# SKILL NORMALIZATION
# =========================================

SKILL_ALIASES = {

    "js": "javascript",

    "node": "node.js",

    "nodejs": "node.js",

    "reactjs": "react",

    "react.js": "react",

    "mongo": "mongodb",

    "mongo db": "mongodb",

    "postgres": "postgresql",

    "ml": "machine learning",

    "ai": "artificial intelligence",

    "py": "python",

    "spring": "spring boot"

}


def normalize_skill(skill):

    skill = str(skill).lower().strip()

    skill = re.sub(
        r"\s+",
        " ",
        skill
    )

    return SKILL_ALIASES.get(
        skill,
        skill
    )


def clean_skills(skills):

    if not isinstance(skills, list):
        return []

    return list(dict.fromkeys(

        normalize_skill(skill)

        for skill in skills

        if isinstance(skill, str) and skill.strip()

    ))


# =========================================
# CREATE JOB TEXT DOCUMENT
# =========================================

def build_job_text(job):

    required = " ".join(
        job.get("requiredSkills", [])
    )

    preferred = " ".join(
        job.get("preferredSkills", [])
    )

    return " ".join([

        job.get("title", ""),

        job.get("company", ""),

        job.get("description", ""),

        required,

        preferred,

        job.get("experienceLevel", "")

    ])


# =========================================
# CREATE STUDENT PROFILE TEXT
# =========================================

def build_student_text(user, resume, target_role):

    profile = user.get("profile") or {}

    resume_data = (
        resume.get("extractedData") or {}
        if resume else {}
    )

    current_skills = clean_skills(
        profile.get("skills") or []
    )

    resume_skills = clean_skills(
        resume_data.get("skills") or []
    )

    combined_skills = list(dict.fromkeys(
        current_skills + resume_skills
    ))

    summary = resume_data.get(
        "summary",
        ""
    )

    projects = resume_data.get(
        "projects",
        []
    )

    project_text = " ".join(
        str(project)
        for project in projects
    )

    student_text = " ".join([

        str(profile.get("branch", "")),

        str(profile.get("targetRole", "")),

        target_role,

        summary,

        project_text,

        " ".join(combined_skills)

    ])

    return {

        "text": student_text,

        "skills": combined_skills,

        "targetRole": (
            target_role
            or profile.get("targetRole", "")
        ),

        "resumeAvailable": resume is not None

    }


# =========================================
# SKILL MATCHING
# =========================================

def calculate_skill_match(
    student_skills,
    required_skills,
    preferred_skills
):

    student_set = set(
        clean_skills(student_skills)
    )

    required = clean_skills(
        required_skills
    )

    preferred = clean_skills(
        preferred_skills
    )

    matched = [
        skill
        for skill in required
        if skill in student_set
    ]

    missing = [
        skill
        for skill in required
        if skill not in student_set
    ]

    matched_preferred = [
        skill
        for skill in preferred
        if skill in student_set
    ]

    required_score = (

        len(matched) / len(required) * 100

        if required else 0

    )

    preferred_score = (

        len(matched_preferred) / len(preferred) * 100

        if preferred else 0

    )

    # Final skill score
    if required and preferred:

        skill_score = (
            required_score * 0.80
            + preferred_score * 0.20
        )

    elif required:

        skill_score = required_score

    elif preferred:

        skill_score = preferred_score

    else:

        skill_score = 0


    return {

        "matchedSkills": matched,

        "missingSkills": missing,

        "matchedPreferredSkills": matched_preferred,

        "requiredSkillScore": round(
            required_score,
            2
        ),

        "preferredSkillScore": round(
            preferred_score,
            2
        ),

        "skillScore": round(
            skill_score,
            2
        )

    }


# =========================================
# TF-IDF + COSINE SIMILARITY
# =========================================

def calculate_semantic_similarity(
    student_text,
    job_texts
):

    if not job_texts:
        return []

    documents = [

        student_text or "student career profile"

    ] + job_texts


    try:

        vectorizer = TfidfVectorizer(

            lowercase=True,

            stop_words="english",

            ngram_range=(1, 2),

            max_features=5000,

            token_pattern=r"(?u)\b[\w][\w+#.]*\b"

        )


        matrix = vectorizer.fit_transform(documents)


        if matrix.nnz == 0:
            return [0.0] * len(job_texts)


        similarities = cosine_similarity(

            matrix[0:1],

            matrix[1:]

        )[0]


        return [

            round(
                max(0.0, min(float(score), 1.0)) * 100,
                2
            )

            for score in similarities

        ]


    except ValueError:

        # Empty vocabulary or insufficient usable text
        return [0.0] * len(job_texts)


# =========================================
# JOB RECOMMENDATION ENGINE
# =========================================

def recommend_jobs(
    user_id: str,
    target_role: str = "",
    limit: int = 20
):

    if not ObjectId.is_valid(user_id):

        raise ValueError("Invalid user ID")


    if not 1 <= limit <= 50:

        raise ValueError(
            "Limit must be between 1 and 50"
        )


    db = get_database()

    user_object_id = ObjectId(user_id)


    # Fetch current student
    user = db["users"].find_one({

        "_id": user_object_id

    })


    if not user:

        raise ValueError(
            "Student account not found"
        )


    # Fetch latest completed resume
    resume = db["resumes"].find_one(

        {

            "userId": user_object_id,

            "status": "completed"

        },

        sort=[
            ("createdAt", -1)
        ]

    )


    student = build_student_text(

        user,

        resume,

        target_role

    )


    if not student["skills"] and not student["text"].strip():

        raise ValueError(
            "Please complete your profile or upload your resume first"
        )


    # Fetch actual job records
    jobs = list(

        db["jobs"].find({

            "isActive": True

        })

        .limit(200)

    )


    if not jobs:

        return {

            "recommendations": [],

            "profile": {

                "targetRole": student["targetRole"],

                "skills": student["skills"],

                "resumeAvailable": student["resumeAvailable"]

            },

            "methodology": {

                "algorithm": "TF-IDF + Cosine Similarity + Skill Matching",

                "jobsAnalyzed": 0,

                "message": "No active job listings found."

            }

        }


    # Prepare job text
    job_texts = [

        build_job_text(job)

        for job in jobs

    ]


    # Calculate TF-IDF cosine similarity
    semantic_scores = calculate_semantic_similarity(

        student["text"],

        job_texts

    )


    # Combine semantic matching and skill matching
    recommendations = []


    for job, semantic_score in zip(
        jobs,
        semantic_scores
    ):

        skill_match = calculate_skill_match(

            student["skills"],

            job.get("requiredSkills", []),

            job.get("preferredSkills", [])

        )


        # Hybrid ranking formula
        final_score = round(

            0.65 * skill_match["skillScore"]

            + 0.20 * semantic_score

            + 0.15 * skill_match["preferredSkillScore"],

            2

        ) if job.get("requiredSkills") else round(
            0.85 * skill_match["preferredSkillScore"]
            + 0.15 * semantic_score,
            2
        )


        minimum_cgpa = job.get("minimumCGPA")

        student_cgpa = (
            (user.get("profile") or {}).get("cgpa")
        )

        cgpa_eligibility = None

        if minimum_cgpa is not None and student_cgpa is not None:

            cgpa_eligibility = student_cgpa >= minimum_cgpa


        recommendations.append({

            "jobId": str(job["_id"]),

            "title": job.get("title", ""),

            "company": job.get("company", ""),

            "description": job.get("description", ""),

            "location": job.get("location", ""),

            "experienceLevel": job.get(
                "experienceLevel",
                ""
            ),

            "minimumCGPA": minimum_cgpa,

            "cgpaEligible": cgpa_eligibility,

            "applicationUrl": job.get(
                "applicationUrl",
                ""
            ),

            "requiredSkills": job.get(
                "requiredSkills",
                []
            ),

            "preferredSkills": job.get(
                "preferredSkills",
                []
            ),

            "matchScore": min(
                100,
                max(0, final_score)
            ),

            "semanticScore": semantic_score,

            **skill_match

        })


    recommendations.sort(

        key=lambda item: item["matchScore"],

        reverse=True

    )


    return {

        "recommendations": recommendations[:limit],

        "profile": {

            "targetRole": student["targetRole"],

            "skills": student["skills"],

            "resumeAvailable": student["resumeAvailable"]

        },

        "methodology": {

            "algorithm": "TF-IDF + Cosine Similarity + Skill Matching",

            "jobsAnalyzed": len(jobs),

            "weights": {

                "requiredAndPreferredSkills": 0.65,

                "semanticSimilarity": 0.20,

                "preferredSkillBonus": 0.15

            }

        }

    }






