from typing import TypedDict, Any

from functools import lru_cache

from langgraph.graph import (
    StateGraph,
    START,
    END
)

from app.agents.agents import (
    supervisor_agent,
    resume_agent,
    job_agent,
    learning_agent,
    interview_agent,
    final_supervisor_agent
)


# =====================================
# SHARED AGENT STATE
# =====================================

class CareerState(TypedDict, total=False):

    user_id: str

    target_role: str

    goal: str

    duration_days: int

    include_interview: bool

    execution_plan: list[str]

    workflow_status: str

    student: dict[str, Any]

    profile: dict[str, Any]

    resume_available: bool

    source_resume_id: str | None

    resume_summary: str

    resume_projects: list[Any]

    resume_strengths: list[str]

    current_skills: list[str]

    role_profile: dict[str, Any]

    job_matches: list[dict[str, Any]]

    job_listings_found: int

    matched_skills: list[str]

    missing_skills: list[str]

    skill_match_percentage: int

    learning_plan: dict[str, Any]

    interview_questions: list[dict[str, Any]]

    final_report: dict[str, Any]


# =====================================
# CONDITIONAL ROUTING
# =====================================

def route_after_learning(state: CareerState) -> str:

    if state.get("include_interview", True):
        return "interview"

    return "finalize"


# =====================================
# CREATE GRAPH
# =====================================

@lru_cache(maxsize=1)
def get_career_graph():

    workflow = StateGraph(CareerState)

    # Add agent nodes
    workflow.add_node(
        "supervisor",
        supervisor_agent
    )

    workflow.add_node(
        "resume_agent",
        resume_agent
    )

    workflow.add_node(
        "job_agent",
        job_agent
    )

    workflow.add_node(
        "learning_agent",
        learning_agent
    )

    workflow.add_node(
        "interview_agent",
        interview_agent
    )

    workflow.add_node(
        "final_supervisor",
        final_supervisor_agent
    )


    # Workflow entry point
    workflow.add_edge(
        START,
        "supervisor"
    )


    # Resume analysis
    workflow.add_edge(
        "supervisor",
        "resume_agent"
    )


    # Job analysis
    workflow.add_edge(
        "resume_agent",
        "job_agent"
    )


    # Learning plan
    workflow.add_edge(
        "job_agent",
        "learning_agent"
    )


    # Conditional interview preparation
    workflow.add_conditional_edges(

        "learning_agent",

        route_after_learning,

        {
            "interview": "interview_agent",

            "finalize": "final_supervisor"
        }

    )


    # Interview completion
    workflow.add_edge(
        "interview_agent",
        "final_supervisor"
    )


    # Finish
    workflow.add_edge(
        "final_supervisor",
        END
    )


    return workflow.compile()


# =====================================
# RUN CAREER PLAN
# =====================================

def run_career_plan(
    user_id: str,
    target_role: str,
    goal: str,
    duration_days: int,
    include_interview: bool = True
):

    graph = get_career_graph()

    initial_state: CareerState = {

        "user_id": user_id,

        "target_role": target_role,

        "goal": goal,

        "duration_days": duration_days,

        "include_interview": include_interview

    }


    result = graph.invoke(initial_state)


    if not result.get("final_report"):

        raise RuntimeError(
            "Career workflow did not generate a final report"
        )


    return result["final_report"]