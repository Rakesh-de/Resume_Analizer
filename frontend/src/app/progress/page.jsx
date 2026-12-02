"use client";

import { useEffect, useState } from "react";

import {
  Activity,
  Award,
  BookOpen,
  BriefcaseBusiness,
  Brain,
  CheckCircle2,
  Code2,
  GraduationCap,
  LoaderCircle,
  RefreshCw,
  Save,
  Target,
  TrendingUp,
  AlertCircle
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from "recharts";

import api from "../../../lib/api";


const initialForm = {
  dsaSolved: 0,
  projectsCompleted: 0,
  internshipsCount: 0,
  learningHours: 0
};


export default function ProgressPage() {

  const [analytics, setAnalytics] = useState(null);

  const [prediction, setPrediction] = useState(null);

  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");


  // =====================================
  // LOAD DATA
  // =====================================

  const loadDashboard = async () => {

    setLoading(true);

    setError("");

    try {

      const analyticsResponse = await api.get(
        "/progress/analytics"
      );

      const analyticsData = analyticsResponse.data;

      setAnalytics(analyticsData);


      const metrics = analyticsData.metrics || {};

      setForm({

        dsaSolved: metrics.dsaSolved ?? 0,

        projectsCompleted:
          metrics.projectsCompleted ?? 0,

        internshipsCount:
          metrics.internshipsCount ?? 0,

        learningHours:
          metrics.learningHours ?? 0

      });


      // The analytics dashboard remains usable even if
      // the separate ML service is not available.
      try {

        const predictionResponse = await api.get(
          "/progress/placement-prediction"
        );

        setPrediction(predictionResponse.data);

      } catch (predictionError) {

        console.error(
          "Placement prediction error:",
          predictionError.response?.data ||
          predictionError.message
        );

        setPrediction(null);

      }

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to load your progress dashboard."
      );

    } finally {

      setLoading(false);

    }

  };


  useEffect(() => {

    loadDashboard();

  }, []);


  // =====================================
  // HANDLE FORM
  // =====================================

  const handleChange = (e) => {

    const {
      name,
      value
    } = e.target;

    setForm((previous) => ({

      ...previous,

      [name]: value

    }));

  };


  // =====================================
  // SAVE PROGRESS
  // =====================================

  const handleSave = async (e) => {

    e.preventDefault();

    setSaving(true);

    setError("");

    setSuccess("");


    try {

      const payload = {

        dsaSolved: Number(form.dsaSolved),

        projectsCompleted: Number(
          form.projectsCompleted
        ),

        internshipsCount: Number(
          form.internshipsCount
        ),

        learningHours: Number(
          form.learningHours
        )

      };


      await api.put(
        "/progress/metrics",
        payload
      );


      setSuccess("Your progress has been updated.");

      await loadDashboard();


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to save progress."
      );

    } finally {

      setSaving(false);

    }

  };


  // =====================================
  // HELPERS
  // =====================================

  const formatValue = (value, suffix = "") => {

    if (
      value === null ||
      value === undefined
    ) {

      return "—";

    }

    return `${value}${suffix}`;

  };


  const metrics = analytics?.metrics || {};

  const preparation = analytics?.preparation || {};

  const interviewTrend = analytics?.interviewTrend || [];

  const chartData = analytics?.chartData || [];

  const modelAvailable = prediction?.model_trained === true;

  const estimatedProbability =
    prediction?.estimated_placement_probability;


  // =====================================
  // LOADING
  // =====================================

  if (loading) {

    return (

      <div className="progress-loading">

        <LoaderCircle
          size={28}
          className="progress-spin"
        />

        <p>Loading your analytics...</p>

      </div>

    );

  }


  // =====================================
  // DASHBOARD
  // =====================================

  return (

    <div className="progress-page">


      {/* HEADER */}

      <div className="progress-header">

        <div>

          <span className="section-eyebrow">
            STUDENT PERFORMANCE
          </span>

          <h1>Progress Analytics</h1>

          <p>
            Monitor your preparation, interview performance
            and skill development.
          </p>

        </div>


        <button
          className="progress-refresh-button"
          onClick={loadDashboard}
          disabled={loading}
        >

          <RefreshCw size={16} />

          Refresh

        </button>

      </div>


      {/* MESSAGES */}

      {error && (

        <div className="progress-message error">
          <AlertCircle size={16} />
          {error}
        </div>

      )}


      {success && (

        <div className="progress-message success">
          <CheckCircle2 size={16} />
          {success}
        </div>

      )}


      {/* PREPARATION INDEX */}

      <section className="preparation-index-card">

        <div className="preparation-index-info">

          <div className="preparation-index-icon">
            <Target size={23} />
          </div>

          <div>

            <span>Preparation Index</span>

            <h2>
              {formatValue(preparation.score, "/100")}
            </h2>

            <p>
              A heuristic summary of your recorded preparation.
              It is not an employment or placement probability.
            </p>

          </div>

        </div>


        <div className="preparation-index-progress">

          <div className="preparation-index-track">

            <div
              style={{
                width: `${preparation.score ?? 0}%`
              }}
            />

          </div>

          <span>
            Data coverage: {preparation.coverage ?? 0}%
          </span>

        </div>

      </section>


      {/* METRIC CARDS */}

      <section className="progress-metric-grid">


        <div className="progress-metric-card">

          <div className="progress-metric-icon purple">
            <GraduationCap size={20} />
          </div>

          <span>CGPA</span>

          <strong>
            {formatValue(metrics.cgpa)}
            {metrics.cgpa !== null && "/10"}
          </strong>

          <small>Student profile</small>

        </div>


        <div className="progress-metric-card">

          <div className="progress-metric-icon blue">
            <BookOpen size={20} />
          </div>

          <span>Resume Score</span>

          <strong>
            {formatValue(metrics.resumeScore, "/100")}
          </strong>

          <small>Latest analyzed resume</small>

        </div>


        <div className="progress-metric-card">

          <div className="progress-metric-icon green">
            <Brain size={20} />
          </div>

          <span>Interview Average</span>

          <strong>
            {formatValue(metrics.interviewScore, "/100")}
          </strong>

          <small>
            {metrics.completedInterviewCount || 0} completed interviews
          </small>

        </div>


        <div className="progress-metric-card">

          <div className="progress-metric-icon orange">
            <Code2 size={20} />
          </div>

          <span>DSA Solved</span>

          <strong>
            {metrics.dsaSolved ?? 0}
          </strong>

          <small>Problems solved</small>

        </div>


        <div className="progress-metric-card">

          <div className="progress-metric-icon blue">
            <BriefcaseBusiness size={20} />
          </div>

          <span>Projects</span>

          <strong>
            {metrics.projectsCompleted ?? 0}
          </strong>

          <small>Completed projects</small>

        </div>


        <div className="progress-metric-card">

          <div className="progress-metric-icon green">
            <Award size={20} />
          </div>

          <span>Internships</span>

          <strong>
            {metrics.internshipsCount ?? 0}
          </strong>

          <small>Completed internships</small>

        </div>

      </section>


      {/* ML PLACEMENT PREDICTION */}

      <section className="placement-model-card">

        <div className="placement-model-header">

          <div className="placement-model-icon">
            <Activity size={22} />
          </div>

          <div>

            <h2>ML Placement Readiness Assessment</h2>

            <p>
              Random Forest model trained on historical
              placement outcomes.
            </p>

          </div>

        </div>


        {modelAvailable ? (

          <div className="placement-model-result">

            <div className="placement-probability">

              <span>Model-estimated probability</span>

              <strong>
                {estimatedProbability}%
              </strong>

              <small>
                This is a model estimate, not a placement guarantee.
              </small>

            </div>


            <div className="placement-model-details">

              <div>

                <span>Training records</span>

                <strong>
                  {prediction.dataset_rows ?? "—"}
                </strong>

              </div>

              <div>

                <span>Test accuracy</span>

                <strong>
                  {prediction.model_metrics?.accuracy !== undefined
                    ? `${(
                        prediction.model_metrics.accuracy * 100
                      ).toFixed(1)}%`
                    : "—"}
                </strong>

              </div>

              <div>

                <span>Test ROC-AUC</span>

                <strong>
                  {prediction.model_metrics?.roc_auc !== undefined
                    ? prediction.model_metrics.roc_auc.toFixed(3)
                    : "—"}
                </strong>

              </div>

            </div>


            <p className="placement-model-note">
              Model metrics describe its held-out test data.
              They do not establish how accurately it will
              predict an individual student's future outcome.
            </p>

          </div>

        ) : (

          <div className="placement-model-unavailable">

            <AlertCircle size={21} />

            <div>

              <strong>
                Trained placement model not available
              </strong>

              <p>
                Add genuine historical student outcomes and run
                the Random Forest training script to enable this
                assessment. Your analytics dashboard still works.
              </p>

            </div>

          </div>

        )}

      </section>


      {/* INTERVIEW TREND + ACTIVITY CHARTS */}

      <section className="progress-chart-grid">


        <div className="progress-chart-card">

          <div className="progress-chart-heading">

            <div>

              <h2>Interview Performance</h2>

              <p>Scores from your completed AI interviews.</p>

            </div>

            <TrendingUp size={19} />

          </div>


          {interviewTrend.length ? (

            <ResponsiveContainer
              width="100%"
              height={270}
            >

              <LineChart
                data={interviewTrend}
                margin={{
                  top: 15,
                  right: 15,
                  left: -15,
                  bottom: 5
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10 }}
                />

                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10 }}
                />

                <Tooltip />

                <Line
                  type="monotone"
                  dataKey="score"
                  name="Interview score"
                  stroke="#6653C7"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />

              </LineChart>

            </ResponsiveContainer>

          ) : (

            <div className="progress-chart-empty">

              <Brain size={27} />

              <p>
                Complete a mock interview to see your
                interview performance trend.
              </p>

            </div>

          )}

        </div>


        <div className="progress-chart-card">

          <div className="progress-chart-heading">

            <div>

              <h2>Learning Activity</h2>

              <p>Your currently recorded progress.</p>

            </div>

            <Activity size={19} />

          </div>


          <ResponsiveContainer
            width="100%"
            height={270}
          >

            <BarChart
              data={chartData}
              margin={{
                top: 15,
                right: 15,
                left: -15,
                bottom: 5
              }}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="name"
                tick={{ fontSize: 9 }}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10 }}
              />

              <Tooltip />

              <Bar
                dataKey="value"
                name="Recorded activity"
                fill="#8170D5"
                radius={[5, 5, 0, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </section>


      {/* FEATURE IMPORTANCE */}

      {modelAvailable && prediction.feature_importance && (

        <section className="progress-chart-card">

          <div className="progress-chart-heading">

            <div>

              <h2>Model Feature Importance</h2>

              <p>
                How much each input feature contributes to
                the trained Random Forest's split-based importance.
              </p>

            </div>

          </div>


          <div className="feature-importance-list">

            {Object.entries(
              prediction.feature_importance
            )

              .sort((a, b) => b[1] - a[1])

              .map(([name, value]) => (

                <div
                  className="feature-importance-row"
                  key={name}
                >

                  <span>{name.replaceAll("_", " ")}</span>

                  <div className="feature-importance-track">

                    <div
                      style={{
                        width: `${value * 100}%`
                      }}
                    />

                  </div>

                  <strong>
                    {(value * 100).toFixed(1)}%
                  </strong>

                </div>

              ))}

          </div>

          <p className="placement-model-note">
            Feature importance is not causal evidence and
            does not show whether a feature improves or
            reduces an individual's placement chances.
          </p>

        </section>

      )}


      {/* UPDATE STUDENT PROGRESS */}

      <section className="progress-update-card">

        <div className="progress-update-heading">

          <div className="progress-update-icon">
            <Target size={22} />
          </div>

          <div>

            <h2>Update Your Preparation Progress</h2>

            <p>
              Keep your DSA, projects, internships and learning
              activity updated.
            </p>

          </div>

        </div>


        <form onSubmit={handleSave}>

          <div className="progress-form-grid">


            <div>

              <label>DSA Problems Solved</label>

              <input
                type="number"
                name="dsaSolved"
                min="0"
                max="50000"
                step="1"
                value={form.dsaSolved}
                onChange={handleChange}
                required
              />

            </div>


            <div>

              <label>Completed Projects</label>

              <input
                type="number"
                name="projectsCompleted"
                min="0"
                max="1000"
                step="1"
                value={form.projectsCompleted}
                onChange={handleChange}
                required
              />

            </div>


            <div>

              <label>Internships Completed</label>

              <input
                type="number"
                name="internshipsCount"
                min="0"
                max="100"
                step="1"
                value={form.internshipsCount}
                onChange={handleChange}
                required
              />

            </div>


            <div>

              <label>Learning Hours</label>

              <input
                type="number"
                name="learningHours"
                min="0"
                max="10000"
                step="1"
                value={form.learningHours}
                onChange={handleChange}
                required
              />

            </div>

          </div>


          <button
            type="submit"
            className="progress-save-button"
            disabled={saving}
          >

            {saving ? (

              <>
                <LoaderCircle
                  size={17}
                  className="progress-spin"
                />

                Saving...

              </>

            ) : (

              <>
                <Save size={17} />

                Save Progress

              </>

            )}

          </button>

        </form>

      </section>


      {/* SKILLS */}

      <section className="progress-skills-card">

        <div className="progress-chart-heading">

          <div>

            <h2>Your Recorded Skills</h2>

            <p>
              Skills currently saved in your student profile.
            </p>

          </div>

        </div>


        {metrics.skills?.length ? (

          <div className="progress-skill-tags">

            {metrics.skills.map((skill, index) => (

              <span key={`${skill}-${index}`}>
                {skill}
              </span>

            ))}

          </div>

        ) : (

          <p className="progress-no-skills">
            No skills recorded yet. Update your skills
            in your student profile.
          </p>

        )}

      </section>


      <div className="progress-disclaimer">

        <AlertCircle size={16} />

        <p>
          Analytics are based on the data recorded in your account.
          The preparation index is a configurable heuristic.
          Any ML estimate is dependent on the quality and
          representativeness of its historical training dataset
          and should not be treated as a hiring decision.
        </p>

      </div>


    </div>

  );

}