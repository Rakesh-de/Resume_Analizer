"use client";

import { useEffect, useState } from "react";

import {
  Sparkles,
  Mic,
  Brain,
  BriefcaseBusiness,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  Trophy,
  Target,
  Lightbulb,
  RotateCcw,
  MessageSquare,
  BookOpen
} from "lucide-react";

import api from "../../../lib/api";


export default function InterviewPage() {

  // =================================
  // APPLICATION STATE
  // =================================

  const [view, setView] = useState("setup");

  const [targetRole, setTargetRole] = useState(
    "Java Backend Developer"
  );

  const [interviewType, setInterviewType] = useState(
    "technical"
  );

  const [difficulty, setDifficulty] = useState(
    "medium"
  );

  const [questionCount, setQuestionCount] = useState("5");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [history, setHistory] = useState([]);

  const [interview, setInterview] = useState(null);

  const [currentIndex, setCurrentIndex] = useState(0);

  const [answer, setAnswer] = useState("");

  const [evaluation, setEvaluation] = useState(null);

  const [completedInterview, setCompletedInterview] = useState(null);


  const currentQuestion =
    interview?.questions?.[currentIndex];

  const answeredCount =
    interview?.answeredQuestions || 0;

  const totalQuestions =
    interview?.totalQuestions || 0;


  // =================================
  // LOAD INTERVIEW HISTORY
  // =================================

  const loadHistory = async () => {

    try {

      const response = await api.get("/interviews");

      setHistory(
        response.data.interviews || []
      );

    } catch (err) {

      console.error(
        "Interview history error:",
        err.response?.data || err.message
      );

    }

  };


  useEffect(() => {

    loadHistory();

  }, []);


  // =================================
  // START NEW INTERVIEW
  // =================================

  const handleStartInterview = async (e) => {

    e.preventDefault();

    if (!targetRole.trim()) {

      setError("Please enter your target job role.");

      return;

    }


    setLoading(true);

    setError("");

    setEvaluation(null);

    setCompletedInterview(null);


    try {

      const response = await api.post(

        "/interviews/start",

        {
          targetRole: targetRole.trim(),

          interviewType,

          difficulty,

          questionCount: Number(questionCount)
        },

        {
          timeout: 180000
        }

      );


      setInterview(response.data.interview);

      setCurrentIndex(0);

      setAnswer("");

      setEvaluation(null);

      setView("active");


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to start interview. Please try again."
      );

    } finally {

      setLoading(false);

    }

  };


  // =================================
  // SUBMIT CURRENT ANSWER
  // =================================

  const handleSubmitAnswer = async (e) => {

    e.preventDefault();

    if (!answer.trim() || !currentQuestion || loading) {

      setError("Please enter your answer.");

      return;

    }


    setLoading(true);

    setError("");


    try {

      const response = await api.post(

        `/interviews/${interview._id}/answer`,

        {
          questionId: currentQuestion._id,

          answer: answer.trim()

        },

        {
          timeout: 120000
        }

      );


      const evaluatedQuestion = response.data.question;


      const updatedQuestions = interview.questions.map(
        (question) =>

          question._id === evaluatedQuestion._id
            ? evaluatedQuestion
            : question

      );


      setInterview((previous) => ({

        ...previous,

        questions: updatedQuestions,

        answeredQuestions: response.data.progress.answered

      }));


      setEvaluation(evaluatedQuestion);

      setAnswer("");


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Answer evaluation failed."
      );

    } finally {

      setLoading(false);

    }

  };


  // =================================
  // MOVE NEXT QUESTION
  // =================================

  const handleNextQuestion = () => {

    if (
      currentIndex < totalQuestions - 1
    ) {

      setCurrentIndex((previous) => previous + 1);

      setAnswer("");

      setEvaluation(null);

      setError("");

    }

  };


  // =================================
  // COMPLETE INTERVIEW
  // =================================

  const handleCompleteInterview = async () => {

    setLoading(true);

    setError("");


    try {

      const response = await api.post(

        `/interviews/${interview._id}/submit`,

        {},

        {
          timeout: 120000
        }

      );


      setCompletedInterview(
        response.data.interview
      );

      setInterview(
        response.data.interview
      );

      setView("completed");

      await loadHistory();


      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to complete interview."
      );

    } finally {

      setLoading(false);

    }

  };


  // =================================
  // OPEN PREVIOUS INTERVIEW
  // =================================

  const openInterview = async (id) => {

    setLoading(true);

    setError("");


    try {

      const response = await api.get(
        `/interviews/${id}`
      );


      const data = response.data.interview;


      setInterview(data);

      setTargetRole(data.targetRole);

      setInterviewType(data.interviewType);

      setDifficulty(data.difficulty);


      if (data.status === "completed") {

        setCompletedInterview(data);

        setView("completed");

      } else {

        const firstPending = data.questions.findIndex(

          (question) => question.status === "pending"

        );


        setCurrentIndex(
          firstPending === -1 ? 0 : firstPending
        );

        setEvaluation(null);

        setAnswer("");

        setView("active");

      }


      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to open interview."
      );

    } finally {

      setLoading(false);

    }

  };


  // =================================
  // RESET / NEW INTERVIEW
  // =================================

  const handleNewInterview = () => {

    setView("setup");

    setInterview(null);

    setCompletedInterview(null);

    setCurrentIndex(0);

    setAnswer("");

    setEvaluation(null);

    setError("");

  };


  const formatDate = (date) => {

    return new Date(date).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }
    );

  };


  const getScoreLabel = (score) => {

    if (score >= 85) return "Excellent";

    if (score >= 70) return "Good";

    if (score >= 50) return "Needs Improvement";

    return "Keep Practicing";

  };


  // =================================
  // SETUP VIEW
  // =================================

  const renderSetup = () => (

    <>

      <div className="interview-header">

        <div>

          <span className="section-eyebrow">
            INTERVIEW PREPARATION
          </span>

          <h1>Mock AI Interview</h1>

          <p>
            Practice realistic interviews and improve
            your skills with personalized AI feedback.
          </p>

        </div>

        <div className="interview-header-icon">
          <Brain size={28} />
        </div>

      </div>


      <section className="interview-setup-card">

        <div className="interview-setup-heading">

          <div className="interview-setup-icon">
            <Sparkles size={22} />
          </div>

          <div>

            <h2>Configure Your Interview</h2>

            <p>
              Choose your preferred role and interview settings.
            </p>

          </div>

        </div>


        <form onSubmit={handleStartInterview}>

          <label>Target Job Role</label>

          <div className="interview-input-wrapper">

            <BriefcaseBusiness size={17} />

            <input
              type="text"
              value={targetRole}
              maxLength={100}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Java Backend Developer"
              required
              disabled={loading}
            />

          </div>


          <label>Interview Type</label>

          <div className="interview-option-grid">

            {[
              {
                value: "technical",
                title: "Technical",
                description: "Programming and technical concepts",
                icon: Brain
              },
              {
                value: "hr",
                title: "HR Interview",
                description: "Communication and behavior",
                icon: MessageSquare
              },
              {
                value: "mixed",
                title: "Mixed",
                description: "Technical + HR questions",
                icon: Sparkles
              }
            ].map((item) => {

              const Icon = item.icon;

              return (

                <button
                  type="button"
                  key={item.value}
                  className={
                    `interview-option ${
                      interviewType === item.value ? "selected" : ""
                    }`
                  }
                  onClick={() => setInterviewType(item.value)}
                  disabled={loading}
                >

                  <Icon size={21} />

                  <strong>{item.title}</strong>

                  <span>{item.description}</span>

                  {interviewType === item.value && (
                    <CheckCircle2 className="option-check" size={16} />
                  )}

                </button>

              );

            })}

          </div>


          <label>Difficulty Level</label>

          <div className="interview-difficulty-options">

            {["easy", "medium", "hard"].map((item) => (

              <button
                type="button"
                key={item}
                className={
                  difficulty === item ? "selected" : ""
                }
                onClick={() => setDifficulty(item)}
                disabled={loading}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>

            ))}

          </div>


          <label>Number of Questions</label>

          <select
            value={questionCount}
            onChange={(e) => setQuestionCount(e.target.value)}
            disabled={loading}
          >

            <option value="3">3 Questions – Quick Practice</option>

            <option value="5">5 Questions – Standard</option>

            <option value="8">8 Questions – Detailed Practice</option>

            <option value="10">10 Questions – Extended Practice</option>

          </select>


          {error && (

            <div className="interview-error">
              <AlertCircle size={16} />
              {error}
            </div>

          )}


          <button
            type="submit"
            className="interview-primary-button"
            disabled={loading}
          >

            {loading ? (

              <>
                <LoaderCircle size={18} className="interview-spin" />
                Preparing Interview...
              </>

            ) : (

              <>
                <Sparkles size={18} />
                Start Mock Interview
              </>

            )}

          </button>

        </form>

      </section>


      {/* HISTORY */}

      <section className="interview-history-section">

        <div className="section-heading">

          <div>
            <h2>Previous Interviews</h2>
            <p>Review your previous practice sessions.</p>
          </div>

        </div>


        {history.length === 0 ? (

          <div className="resume-history-empty">
            <MessageSquare size={27} />
            <p>No interview sessions completed or started yet.</p>
          </div>

        ) : (

          <div className="interview-history-list">

            {history.map((item) => (

              <button
                type="button"
                className="interview-history-card"
                key={item._id}
                onClick={() => openInterview(item._id)}
              >

                <div className="interview-history-icon">
                  <BriefcaseBusiness size={18} />
                </div>

                <div className="interview-history-details">

                  <strong>{item.targetRole}</strong>

                  <span>
                    {item.interviewType} · {item.difficulty} ·{" "}
                    {formatDate(item.createdAt)}
                  </span>

                </div>

                <div className="interview-history-score">

                  {item.status === "completed"
                    ? `${item.overallScore}/100`
                    : `${item.answeredQuestions}/${item.totalQuestions}`}

                </div>

              </button>

            ))}

          </div>

        )}

      </section>

    </>

  );


  // =================================
  // ACTIVE INTERVIEW VIEW
  // =================================

  const renderActiveInterview = () => {

    const progressPercentage = totalQuestions
      ? (answeredCount / totalQuestions) * 100
      : 0;


    return (

      <div className="live-interview-page">

        <div className="live-interview-header">

          <button
            className="interview-back-button"
            onClick={handleNewInterview}
          >
            <ArrowLeft size={17} />
            Exit Interview
          </button>


          <span className="live-interview-role">
            {interview.targetRole}
          </span>


          <div className="live-interview-meta">

            <span>{interview.interviewType}</span>

            <span>{interview.difficulty}</span>

          </div>

        </div>


        {/* PROGRESS */}

        <div className="interview-progress-box">

          <div className="interview-progress-top">

            <span>Interview Progress</span>

            <strong>
              {answeredCount}/{totalQuestions} completed
            </strong>

          </div>


          <div className="interview-progress-track">

            <div
              className="interview-progress-fill"
              style={{
                width: `${progressPercentage}%`
              }}
            />

          </div>


          <div className="interview-question-numbers">

            {interview.questions.map((question, index) => (

              <span
                key={question._id}
                className={
                  question.status === "answered"
                    ? "completed"
                    : index === currentIndex
                      ? "current"
                      : ""
                }
              >
                {index + 1}
              </span>

            ))}

          </div>

        </div>


        {/* CURRENT QUESTION */}

        <section className="live-question-card">

          <div className="live-question-top">

            <div>
              <span className="section-eyebrow">
                QUESTION {currentIndex + 1} OF {totalQuestions}
              </span>

              <h2>Interview Question</h2>
            </div>

            <div className="question-timer">
              <Clock size={15} />
              Self-paced
            </div>

          </div>


          <div className="live-question-meta">

            <span>{currentQuestion.category}</span>

            <span>{currentQuestion.difficulty}</span>

          </div>


          <p className="live-question-text">
            {currentQuestion.question}
          </p>


          {evaluation ? (

            <div className="answer-evaluation-card">

              <div className="answer-evaluation-heading">

                <CheckCircle2 size={20} />

                <h3>AI Answer Evaluation</h3>

                <strong>{evaluation.score}/100</strong>

              </div>


              <div className="answer-evaluation-feedback">

                <h4>Feedback</h4>

                <p>{evaluation.feedback}</p>

              </div>


              <div className="evaluation-feedback-grid">

                <div>

                  <h4>Strengths</h4>

                  {evaluation.strengths?.map((item, index) => (

                    <p key={index}>
                      <CheckCircle2 size={14} />
                      {item}
                    </p>

                  ))}

                </div>


                <div>

                  <h4>Improvements</h4>

                  {evaluation.improvements?.map((item, index) => (

                    <p key={index}>
                      <AlertCircle size={14} />
                      {item}
                    </p>

                  ))}

                </div>

              </div>


              <button
                className="interview-primary-button"
                onClick={
                  currentIndex === totalQuestions - 1
                    ? handleCompleteInterview
                    : handleNextQuestion
                }
                disabled={loading}
              >

                {loading ? (
                  <LoaderCircle size={18} className="interview-spin" />
                ) : currentIndex === totalQuestions - 1 ? (
                  <>
                    Finish Interview
                    <Trophy size={17} />
                  </>
                ) : (
                  <>
                    Next Question
                    <ArrowRight size={17} />
                  </>
                )}

              </button>

            </div>

          ) : (

            <form onSubmit={handleSubmitAnswer}>

              <label>Your Answer</label>

              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your interview answer here..."
                rows={7}
                minLength={2}
                maxLength={6000}
                disabled={loading}
              />


              <div className="answer-character-count">
                {answer.length}/6000 characters
              </div>


              {error && (

                <div className="interview-error">
                  <AlertCircle size={16} />
                  {error}
                </div>

              )}


              <button
                type="submit"
                className="interview-primary-button"
                disabled={loading || !answer.trim()}
              >

                {loading ? (

                  <>
                    <LoaderCircle
                      size={18}
                      className="interview-spin"
                    />

                    Evaluating Your Answer...

                  </>

                ) : (

                  <>
                    Submit Answer
                    <ArrowRight size={17} />
                  </>

                )}

              </button>

            </form>

          )}

        </section>


        <div className="interview-practice-tip">

          <Lightbulb size={19} />

          <p>
            <strong>Interview Tip:</strong> Explain your thinking
            clearly, use relevant examples and focus on answering
            the actual question.
          </p>

        </div>

      </div>

    );

  };


  // =================================
  // COMPLETED INTERVIEW VIEW
  // =================================

  const renderCompleted = () => {

    const data = completedInterview;

    if (!data) return null;


    const score = data.overallScore || 0;


    return (

      <div className="completed-interview-page">


        <div className="completed-interview-header">

          <div className="completed-trophy-icon">
            <Trophy size={31} />
          </div>

          <span className="section-eyebrow">
            INTERVIEW COMPLETED
          </span>

          <h1>Great Work, Interview Completed!</h1>

          <p>
            Your performance report is ready.
          </p>

        </div>


        {/* OVERALL SCORE */}

        <div className="final-score-card">

          <span>Overall Interview Score</span>

          <div className="final-score-circle">

            <strong>{score}</strong>

            <small>/100</small>

          </div>

          <h2>{getScoreLabel(score)}</h2>

          <p>
            {data.targetRole} · {data.interviewType} · {data.difficulty}
          </p>

        </div>


        {/* SUMMARY */}

        <div className="final-feedback-card">

          <div className="section-heading">
            <div>

              <h2>Interview Summary</h2>

              <p>Final evaluation from CareerPilot AI.</p>

            </div>
          </div>

          <p className="final-feedback-text">
            {data.overallFeedback}
          </p>

        </div>


        {/* PERFORMANCE BREAKDOWN */}

        <div className="final-feedback-grid">

          <div className="final-feedback-card strengths">

            <h3>
              <CheckCircle2 size={18} />
              Your Strengths
            </h3>

            {data.finalStrengths?.map((item, index) => (

              <p key={index}>
                <CheckCircle2 size={14} />
                {item}
              </p>

            ))}

          </div>


          <div className="final-feedback-card weaknesses">

            <h3>
              <AlertCircle size={18} />
              Areas to Improve
            </h3>

            {data.finalImprovements?.map((item, index) => (

              <p key={index}>
                <AlertCircle size={14} />
                {item}
              </p>

            ))}

          </div>

        </div>


        {/* RECOMMENDATIONS */}

        <div className="final-feedback-card">

          <h3>
            <Lightbulb size={18} />
            Personalized Recommendations
          </h3>

          {data.recommendations?.map((item, index) => (

            <p key={index}>
              <CheckCircle2 size={14} />
              {item}
            </p>

          ))}

        </div>


        {/* QUESTION RESULTS */}

        <div className="final-feedback-card">

          <h3>
            <BookOpen size={19} />
            Question-wise Performance
          </h3>


          {data.questions.map((question, index) => (

            <div
              className="final-question-result"
              key={question._id}
            >

              <div className="final-question-heading">

                <strong>
                  Question {index + 1}
                </strong>

                <span>{question.score}/100</span>

              </div>

              <p>{question.question}</p>

              <div className="final-answer-review">

                <strong>Your Answer</strong>

                <p>{question.answer}</p>

              </div>

              <div className="final-answer-review">

                <strong>AI Feedback</strong>

                <p>{question.feedback}</p>

              </div>

            </div>

          ))}

        </div>


        <button
          className="interview-primary-button"
          onClick={handleNewInterview}
        >

          <RotateCcw size={17} />

          Start Another Interview

        </button>

      </div>

    );

  };


  return (
    <div className="interview-page">

      {view === "setup" && (
        <a
          href="/dashboard/interview/voice"
          className="interview-primary-button"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 10,
            marginBottom: 20,
            textDecoration: "none"
          }}
        >
          <Mic size={19} />
          Start Voice Interview
        </a>
      )}

      {view === "setup" && renderSetup()}
      {view === "active" && renderActiveInterview()}
      {view === "completed" && renderCompleted()}

    </div>
  );

}