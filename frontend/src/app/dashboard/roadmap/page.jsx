"use client";

import { useEffect, useState } from "react";

import {
  Sparkles,
  Target,
  BookOpen,
  BriefcaseBusiness,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Clock,
  RefreshCw
} from "lucide-react";

import api from "../../../lib/api";


export default function RoadmapPage() {

  const [targetRole, setTargetRole] = useState("");

  const [durationDays, setDurationDays] = useState("30");

  const [includeInterview, setIncludeInterview] = useState(true);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [report, setReport] = useState(null);

  const [roadmaps, setRoadmaps] = useState([]);


  // --------------------------------
  // FETCH PREVIOUS ROADMAPS
  // --------------------------------

  const loadRoadmaps = async () => {

    try {

      const response = await api.get("/roadmaps");

      setRoadmaps(response.data.roadmaps || []);

    } catch (err) {

      console.error(
        "Roadmap history error:",
        err.response?.data || err.message
      );

    }

  };


  useEffect(() => {

    loadRoadmaps();

  }, []);


  // --------------------------------
  // GENERATE CAREER PLAN
  // --------------------------------

  const handleGenerate = async (e) => {

    e.preventDefault();

    if (!targetRole.trim()) {

      setError("Please enter your target job role.");

      return;

    }

    setLoading(true);

    setError("");

    setReport(null);


    try {

      const response = await api.post(
        "/roadmaps/generate",
        {
          targetRole: targetRole.trim(),

          goal: `Prepare for ${targetRole} placement`,

          durationDays: Number(durationDays),

          includeInterview

        }
      );


      setReport(response.data.report);


      await loadRoadmaps();


      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to generate your career plan."
      );

    } finally {

      setLoading(false);

    }

  };


  // --------------------------------
  // OPEN PREVIOUS ROADMAP
  // --------------------------------

  const openRoadmap = async (id) => {

    try {

      setError("");

      const response = await api.get(
        `/roadmaps/${id}`
      );


      setReport(response.data.roadmap.report);

      setTargetRole(
        response.data.roadmap.targetRole
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to open career plan."
      );

    }

  };


  const skillGap = report?.skillGap;

  const learningPlan = report?.learningPlan;


  return (

    <div className="roadmap-page">


      {/* HEADER */}

      <div className="roadmap-header">

        <div>

          <span className="section-eyebrow">
            AGENTIC AI CAREER PLANNING
          </span>

          <h1>Personalized Career Roadmap</h1>

          <p>
            Let your AI agents analyze your profile,
            identify missing skills and build a career plan.
          </p>

        </div>

        <div className="roadmap-header-icon">
          <Sparkles size={27} />
        </div>

      </div>


      {/* GENERATOR FORM */}

      <section className="roadmap-generator">

        <div className="roadmap-generator-heading">

          <div className="roadmap-generator-icon">
            <Target size={22} />
          </div>

          <div>
            <h2>Build Your Career Plan</h2>

            <p>
              Select your target role and preparation duration.
            </p>
          </div>

        </div>


        <form onSubmit={handleGenerate}>

          <label>Target Job Role</label>

          <input
            type="text"
            placeholder="e.g. Java Backend Developer"
            value={targetRole}
            maxLength={100}
            onChange={(e) => setTargetRole(e.target.value)}
            required
            disabled={loading}
          />


          <label>Preparation Duration</label>

          <select
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            disabled={loading}
          >

            <option value="15">15 Days</option>

            <option value="30">30 Days</option>

            <option value="45">45 Days</option>

            <option value="60">60 Days</option>

            <option value="90">90 Days</option>

          </select>


          <label className="roadmap-checkbox">

            <input
              type="checkbox"
              checked={includeInterview}
              onChange={(e) => setIncludeInterview(e.target.checked)}
              disabled={loading}
            />

            Include personalized mock interview questions

          </label>


          {error && (

            <div className="roadmap-error">
              <AlertCircle size={16} />
              {error}
            </div>

          )}


          <button
            type="submit"
            className="roadmap-generate-button"
            disabled={loading || !targetRole.trim()}
          >

            {loading ? (

              <>
                <LoaderCircle className="roadmap-spin" size={18} />
                AI Agents Working...
              </>

            ) : (

              <>
                <Sparkles size={18} />
                Generate My Career Plan
              </>

            )}

          </button>

        </form>


        {loading && (

          <div className="roadmap-agent-progress">

            <p>
              Supervisor is coordinating the AI workflow...
            </p>

            <div>1. Resume Agent</div>
            <div>2. Job Agent</div>
            <div>3. Learning Agent</div>

            {includeInterview && (
              <div>4. Interview Agent</div>
            )}

            <div>5. Final Career Report</div>

          </div>

        )}

      </section>


      {/* RESULTS */}

      {report && (

        <section className="roadmap-results">


          {/* REPORT SUMMARY */}

          <div className="roadmap-result-heading">

            <div>

              <span className="section-eyebrow">
                MULTI-AGENT REPORT
              </span>

              <h2>{report.targetRole}</h2>

              <p>
                Personalized {report.durationDays}-day
                career preparation plan.
              </p>

            </div>

            <span className="roadmap-completed-badge">
              <CheckCircle2 size={14} />
              Completed
            </span>

          </div>


          {/* AGENT SUMMARY */}

          <div className="roadmap-overview-card">

            <div className="roadmap-overview-icon">
              <Sparkles size={21} />
            </div>

            <h3>Supervisor Agent Summary</h3>

            <p>
              {report.summary?.overview}
            </p>

          </div>


          {/* SKILL GAP */}

          <div className="roadmap-section">

            <div className="roadmap-section-title">

              <Target size={20} />

              <div>
                <h3>Skill Gap Analysis</h3>
                <p>Generated by Job Agent</p>
              </div>

            </div>


            <div className="roadmap-skill-score">

              <strong>
                {skillGap?.matchPercentage ?? 0}%
              </strong>

              <span>
                Required role skills currently matched
              </span>

            </div>


            <div className="roadmap-skill-columns">

              <div>

                <h4>Matched Skills</h4>

                <div className="roadmap-skill-tags">

                  {skillGap?.matchedSkills?.length ? (

                    skillGap.matchedSkills.map((skill) => (
                      <span key={skill} className="skill-matched">
                        {skill}
                      </span>
                    ))

                  ) : (

                    <p>No matched skills identified yet.</p>

                  )}

                </div>

              </div>


              <div>

                <h4>Skills to Improve</h4>

                <div className="roadmap-skill-tags">

                  {skillGap?.missingSkills?.length ? (

                    skillGap.missingSkills.map((skill) => (
                      <span key={skill} className="skill-missing">
                        {skill}
                      </span>
                    ))

                  ) : (

                    <p>No role skill gaps identified.</p>

                  )}

                </div>

              </div>

            </div>


            {!report.resume?.available && (

              <div className="roadmap-note">
                <AlertCircle size={16} />

                Upload your resume to receive a more personalized
                skill analysis. Current matching uses your profile skills.
              </div>

            )}

          </div>


          {/* JOB MATCHES */}

          <div className="roadmap-section">

            <div className="roadmap-section-title">

              <BriefcaseBusiness size={20} />

              <div>
                <h3>Matching Job Opportunities</h3>
                <p>Generated by Job Agent from your job database</p>
              </div>

            </div>


            {report.jobMatches?.length ? (

              report.jobMatches.map((job) => (

                <div
                  className="roadmap-job-card"
                  key={job.jobId}
                >

                  <div>

                    <h4>{job.title}</h4>

                    <p>{job.company}</p>

                    <span>{job.location}</span>

                  </div>

                  <div className="roadmap-job-score">

                    <strong>
                      {job.matchScore}%
                    </strong>

                    <span>Skill match</span>

                  </div>

                </div>

              ))

            ) : (

              <div className="roadmap-note">
                <AlertCircle size={16} />
                No matching job listings found. Add job records
                to MongoDB to enable job matching.
              </div>

            )}

          </div>


          {/* LEARNING ROADMAP */}

          <div className="roadmap-section">

            <div className="roadmap-section-title">

              <BookOpen size={20} />

              <div>
                <h3>{learningPlan?.title || "Learning Roadmap"}</h3>
                <p>Generated by Learning Agent</p>
              </div>

            </div>


            <div className="roadmap-week-list">

              {learningPlan?.weekly_goals?.map((week) => (

                <div
                  className="roadmap-week-card"
                  key={week.week}
                >

                  <div className="roadmap-week-number">
                    Week {week.week}
                  </div>

                  <div className="roadmap-week-content">

                    <h4>{week.goal}</h4>

                    <h5>Topics</h5>

                    <ul>
                      {week.topics?.map((topic, index) => (
                        <li key={index}>{topic}</li>
                      ))}
                    </ul>

                    <h5>Practice Tasks</h5>

                    <ul>
                      {week.practice_tasks?.map((task, index) => (
                        <li key={index}>{task}</li>
                      ))}
                    </ul>

                  </div>

                </div>

              ))}

            </div>


            <h4 className="roadmap-subheading">
              Additional Recommendations
            </h4>

            {learningPlan?.recommendations?.map((item, index) => (

              <div
                key={index}
                className="roadmap-recommendation"
              >

                <CheckCircle2 size={16} />
                {item}

              </div>

            ))}

          </div>


          {/* INTERVIEW QUESTIONS */}

          {report.interview?.questions?.length > 0 && (

            <div className="roadmap-section">

              <div className="roadmap-section-title">

                <MessageSquare size={20} />

                <div>
                  <h3>Mock Interview Preparation</h3>
                  <p>Generated by Interview Agent</p>
                </div>

              </div>


              {report.interview.questions.map((item, index) => (

                <div
                  className="roadmap-question-card"
                  key={index}
                >

                  <div className="roadmap-question-heading">

                    <strong>
                      Question {index + 1}
                    </strong>

                    <span>{item.difficulty}</span>

                  </div>

                  <p>{item.question}</p>

                  <small>
                    Category: {item.category}
                  </small>

                  <div className="roadmap-evaluation">

                    <strong>Evaluation points</strong>

                    <ul>
                      {item.evaluation_points?.map((point, pointIndex) => (
                        <li key={pointIndex}>{point}</li>
                      ))}
                    </ul>

                  </div>

                </div>

              ))}

            </div>

          )}


          {/* PRIORITY ACTIONS */}

          <div className="roadmap-section">

            <div className="roadmap-section-title">

              <Clock size={20} />

              <div>
                <h3>Priority Actions</h3>
                <p>Supervisor Agent recommendations</p>
              </div>

            </div>


            {report.summary?.priority_actions?.map((item, index) => (

              <div
                className="roadmap-recommendation"
                key={index}
              >

                <CheckCircle2 size={16} />

                {item}

              </div>

            ))}

          </div>


        </section>

      )}


      {/* SAVED PLANS */}

      <section className="roadmap-history">

        <div className="section-heading">

          <div>
            <h2>Previous Career Plans</h2>
            <p>Your previously generated roadmaps.</p>
          </div>

          <button
            className="resume-refresh-button"
            onClick={loadRoadmaps}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

        </div>


        {roadmaps.length === 0 ? (

          <div className="resume-history-empty">
            <BookOpen size={25} />
            <p>No saved career plans yet.</p>
          </div>

        ) : (

          roadmaps.map((item) => (

            <button
              key={item._id}
              className="roadmap-history-item"
              onClick={() => openRoadmap(item._id)}
            >

              <div>
                <strong>{item.targetRole}</strong>

                <span>
                  {item.durationDays} days ·{" "}
                  {new Date(item.createdAt).toLocaleDateString("en-IN")}
                </span>
              </div>

              <span>Open Report →</span>

            </button>

          ))

        )}

      </section>

    </div>

  );

}