"use client";

import Link from "next/link";

import {
  FileText,
  BriefcaseBusiness,
  MessagesSquare,
  BookOpen,
  ArrowRight,
  Target,
  Sparkles,
  CircleCheck,
  Mic
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import DashboardCard from "../../components/DashboardCard";

export default function DashboardPage() {
  const { user } = useAuth();

  const firstName = user?.name?.split(" ")[0] || "Student";

  const targetRole =
    user?.profile?.targetRole || "Not selected";

  const quickActions = [
    {
      title: "Upload Resume",
      description: "Get your resume analyzed by AI.",
      icon: FileText,
      href: "/dashboard/resume"
    },
    {
      title: "Explore Jobs",
      description: "Find career opportunities matching your skills.",
      icon: BriefcaseBusiness,
      href: "/dashboard/jobs"
    },
   
    {
      title: "Build Learning Plan",
      description: "Create a personalized career roadmap.",
      icon: BookOpen,
      href: "/dashboard/roadmap"
    }
  ];

  const preparationSteps = [
    {
      title: "Complete your profile",
      description: "Add your education, skills and career goal.",
      href: "/dashboard/progress"
    },
    {
      title: "Upload your resume",
      description: "Start with AI resume analysis.",
      href: "/dashboard/resume"
    },
    {
      title: "Explore job opportunities",
      description: "Discover jobs relevant to your profile.",
      href: "/dashboard/jobs"
    },
   
  ];

  return (
    <div className="dashboard-overview">

      {/* WELCOME SECTION */}
      <section className="dashboard-welcome">
        <div className="welcome-content">

          <span className="section-eyebrow">
            STUDENT WORKSPACE
          </span>

          <h1>
            Welcome back, {firstName}!
          </h1>

          <p>
            Let's make progress towards your career goals.
            Your personalized career workspace is ready.
          </p>

          <div className="welcome-role">
            <Target size={16} />
            <span>Target Role:</span>
            <strong>{targetRole}</strong>
          </div>

        </div>

        <div className="welcome-decoration">
          <Sparkles size={48} strokeWidth={1.2} />
          <span>Build your future</span>
        </div>
      </section>


      {/* CAREER STATISTICS */}
      <section className="dashboard-section">

        <div className="section-heading">
          <div>
            <h2>Your Career Overview</h2>
            <p>Track your preparation activities.</p>
          </div>
        </div>

        <div className="dashboard-stats-grid">

          <DashboardCard
         title="Voice Interview"
         value="Start Speaking"
         description="Practice a natural AI voice interview."
         icon={Mic}
       color="purple"
       href="/dashboard/interview/voice"
       />

          <DashboardCard
            title="Resume Status"
            value="Not analyzed"
            description="Upload your resume to begin"
            icon={FileText}
            color="purple"
            href="/dashboard/resume"
          />

          <DashboardCard
            title="Job Matches"
            value="Not generated"
            description="Complete your profile first"
            icon={BriefcaseBusiness}
            color="blue"
            href="/dashboard/jobs"
          />

          <DashboardCard
            title="Mock Interviews"
            value="Not started"
            description="Start your first practice session"
            icon={MessagesSquare}
            color="orange"
            href="/dashboard/interview"
          />

          <DashboardCard
            title="Learning Roadmap"
            value="Not created"
            description="Build your personalized learning plan"
            icon={BookOpen}
            color="green"
            href="/dashboard/roadmap"
          />

        </div>
      </section>


      {/* QUICK ACTIONS */}
      <section className="dashboard-section">

        <div className="section-heading">
          <div>
            <h2>Quick Actions</h2>
            <p>Continue with your career preparation.</p>
          </div>
        </div>

        <div className="quick-action-grid">

          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.title}
                href={action.href}
                className="quick-action-card"
              >

                <div className="quick-action-icon">
                  <Icon size={22} />
                </div>

                <div className="quick-action-content">
                  <h3>{action.title}</h3>
                  <p>{action.description}</p>

                  <span>
                    Get started <ArrowRight size={15} />
                  </span>
                </div>

              </Link>
            );
          })}

        </div>
      </section>


      {/* PREPARATION CHECKLIST */}
      <section className="dashboard-bottom-grid">

        <div className="preparation-panel">

          <div className="section-heading">
            <div>
              <h2>Getting Started</h2>
              <p>Your career preparation checklist.</p>
            </div>
          </div>

          <div className="preparation-list">

            {preparationSteps.map((step, index) => (
              <div
                className="preparation-item"
                key={step.title}
              >

                <div className="step-number">
                  {index + 1}
                </div>

                <div className="step-details">
                  <h4>{step.title}</h4>
                  <p>{step.description}</p>
                  <span>Not started</span>
                </div>

                <Link
                  href={step.href}
                  className="step-action"
                  aria-label={`Open ${step.title}`}
                >
                  <ArrowRight size={19} />
                </Link>

              </div>
            ))}

          </div>
        </div>


        {/* CAREER PROFILE */}
        <div className="career-profile-panel">

          <div className="profile-panel-icon">
            <Target size={25} />
          </div>

          <span className="section-eyebrow">
            YOUR CAREER GOAL
          </span>

          <h2>Build your career profile</h2>

          <p>
            Add your skills, education and target job role
            to receive more relevant career recommendations.
          </p>

          <div className="profile-role-row">
            <span>Current target</span>
            <strong>{targetRole}</strong>
          </div>

          <Link
            href="/dashboard/progress"
            className="profile-panel-button"
          >
            Update Profile
            <ArrowRight size={16} />
          </Link>

        </div>
      </section>


      {/* FOOTER */}
      <footer className="dashboard-page-footer">
        <span>CareerPilot AI</span>

        <span>
          <CircleCheck size={14} />
          Your career journey starts here.
        </span>
      </footer>

    </div>
  );
}