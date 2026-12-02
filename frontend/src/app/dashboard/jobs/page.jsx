"use client";

import { useEffect, useState } from "react";

import {
  BriefcaseBusiness,
  Search,
  Sparkles,
  MapPin,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ArrowUpRight,
  Target,
  RefreshCw
} from "lucide-react";

import api from "../../../lib/api";


export default function JobsPage() {

  const [jobs, setJobs] = useState([]);

  const [recommendations, setRecommendations] = useState([]);

  const [search, setSearch] = useState("");

  const [targetRole, setTargetRole] = useState("");

  const [profile, setProfile] = useState(null);

  const [methodology, setMethodology] = useState(null);

  const [loading, setLoading] = useState(false);

  const [searchLoading, setSearchLoading] = useState(false);

  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("recommended");

  const [hasSearched, setHasSearched] = useState(false);


  // =================================
  // FETCH ALL JOBS
  // =================================

  const loadJobs = async (searchTerm = "") => {

    setSearchLoading(true);

    try {

      const response = await api.get(
        "/jobs",
        {
          params: {
            search: searchTerm,
            page: 1
          }
        }
      );

      setJobs(response.data.jobs || []);

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to load job listings."
      );

    } finally {

      setSearchLoading(false);

    }

  };


  useEffect(() => {

    loadJobs();

  }, []);


  // =================================
  // GENERATE RECOMMENDATIONS
  // =================================

  const handleRecommendations = async (e) => {

    e.preventDefault();

    setLoading(true);

    setError("");

    setActiveTab("recommended");


    try {

      const response = await api.post(
        "/jobs/recommendations",
        {
          targetRole: targetRole.trim()
        }
      );


      setRecommendations(
        response.data.recommendations || []
      );

      setProfile(
        response.data.profile
      );

      setMethodology(
        response.data.methodology
      );

      setHasSearched(true);


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to generate job recommendations."
      );

    } finally {

      setLoading(false);

    }

  };


  // =================================
  // SEARCH JOBS
  // =================================

  const handleSearch = (e) => {

    e.preventDefault();

    loadJobs(search);

    setActiveTab("all");

  };


  // =================================
  // DISPLAY DATA
  // =================================

  const displayedJobs = (
    activeTab === "recommended" && hasSearched
  )
    ? recommendations
    : jobs;


  // =================================
  // FORMAT HELPERS
  // =================================

  const getMatchLabel = (score) => {

    if (score >= 75) return "Strong Match";

    if (score >= 50) return "Moderate Match";

    return "Skill Development Needed";

  };


  const formatScore = (score) => {

    return `${Math.round(score || 0)}%`;

  };


  const getValidApplicationUrl = (url) => {

    if (!url) return "";

    try {

      const parsed = new URL(url);

      if (
        parsed.protocol === "https:" ||
        parsed.protocol === "http:"
      ) {
        return parsed.href;
      }

    } catch {

      return "";

    }

    return "";

  };


  // =================================
  // JOB CARD
  // =================================

  const renderJobCard = (job, index, isRecommended) => {

    const validUrl = getValidApplicationUrl(
      job.applicationUrl
    );

    return (

      <article
        className="job-card"
        key={job.jobId || job._id || index}
      >

        <div className="job-card-header">

          <div className="job-company-icon">
            <BriefcaseBusiness size={22} />
          </div>


          <div className="job-company-info">

            <h3>{job.title}</h3>

            <p>{job.company}</p>

          </div>


          {isRecommended && (

            <div className="job-match-badge">

              <strong>
                {formatScore(job.matchScore)}
              </strong>

              <span>Match</span>

            </div>

          )}

        </div>


        <div className="job-meta">

          <span>
            <MapPin size={14} />
            {job.location || "Not specified"}
          </span>

          <span>
            <GraduationCap size={14} />
            {job.experienceLevel || "Entry Level"}
          </span>

          {job.source === "demo" && (
            <span className="demo-job-label">
              Demo Listing
            </span>
          )}

        </div>


        <p className="job-description">
          {job.description}
        </p>


        {isRecommended && (

          <div className="job-match-analysis">

            <div className="job-match-analysis-top">

              <span>
                {getMatchLabel(job.matchScore)}
              </span>

              <strong>
                {formatScore(job.matchScore)}
              </strong>

            </div>


            <div className="job-progress-track">

              <div
                className="job-progress-fill"
                style={{
                  width: `${Math.min(job.matchScore, 100)}%`
                }}
              />

            </div>


            <p className="job-match-method">
              Required skill match:{" "}
              {formatScore(job.requiredSkillScore)}
              {" · "}
              Semantic match:{" "}
              {formatScore(job.semanticScore)}
            </p>


            {job.cgpaEligible !== null && (

              <div className="job-eligibility">

                {job.cgpaEligible ? (
                  <>
                    <CheckCircle2 size={15} />
                    Your CGPA meets the listed minimum.
                  </>
                ) : (
                  <>
                    <AlertCircle size={15} />
                    Your CGPA is below the listed minimum.
                  </>
                )}

              </div>

            )}

          </div>

        )}


        <div className="job-skills-section">

          <h4>Required Skills</h4>

          <div className="job-skill-list">

            {job.requiredSkills?.length ? (

              job.requiredSkills.map((skill) => (

                <span key={skill}>
                  {skill}
                </span>

              ))

            ) : (

              <span>No required skills listed</span>

            )}

          </div>

        </div>


        {isRecommended && (

          <div className="job-skill-comparison">

            <div>

              <h4 className="matched-heading">
                Matched Skills
              </h4>

              <div className="job-skill-list">

                {job.matchedSkills?.length ? (

                  job.matchedSkills.map((skill) => (

                    <span
                      className="matched-skill"
                      key={skill}
                    >
                      {skill}
                    </span>

                  ))

                ) : (

                  <small>No matched skills yet</small>

                )}

              </div>

            </div>


            <div>

              <h4 className="missing-heading">
                Missing Skills
              </h4>

              <div className="job-skill-list">

                {job.missingSkills?.length ? (

                  job.missingSkills.map((skill) => (

                    <span
                      className="missing-skill"
                      key={skill}
                    >
                      {skill}
                    </span>

                  ))

                ) : (

                  <small>No missing required skills</small>

                )}

              </div>

            </div>

          </div>

        )}


        <div className="job-card-footer">

          {job.minimumCGPA !== null &&
            job.minimumCGPA !== undefined && (

              <span>
                Minimum CGPA: {job.minimumCGPA}
              </span>

            )}


          {validUrl ? (

            <a
              href={validUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="job-apply-button"
            >
              Apply Now
              <ArrowUpRight size={15} />
            </a>

          ) : (

            <span className="job-no-link">
              Application link not provided
            </span>

          )}

        </div>


      </article>

    );

  };


  return (

    <div className="jobs-page">


      {/* HEADER */}

      <div className="jobs-page-header">

        <div>

          <span className="section-eyebrow">
            INTELLIGENT CAREER DISCOVERY
          </span>

          <h1>Job Recommendations</h1>

          <p>
            Find opportunities that match your skills,
            experience and career goals.
          </p>

        </div>

        <div className="jobs-header-icon">
          <BriefcaseBusiness size={27} />
        </div>

      </div>


      {/* AI MATCH FORM */}

      <section className="job-ai-panel">

        <div className="job-ai-heading">

          <div className="job-ai-icon">
            <Sparkles size={21} />
          </div>

          <div>

            <h2>Find Jobs That Match Your Profile</h2>

            <p>
              Our ML recommendation engine analyzes
              your resume and profile skills.
            </p>

          </div>

        </div>


        <form
          className="job-search-form"
          onSubmit={handleRecommendations}
        >

          <div className="job-role-input">

            <Target size={18} />

            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Enter target role (optional)"
              maxLength={100}
              disabled={loading}
            />

          </div>


          <button
            type="submit"
            className="job-ai-button"
            disabled={loading}
          >

            {loading ? (

              <>
                <LoaderCircle
                  size={17}
                  className="job-spin"
                />
                Finding Matches...
              </>

            ) : (

              <>
                <Sparkles size={17} />
                Find My Matches
              </>

            )}

          </button>

        </form>


        <div className="job-ai-note">
          Matching uses TF-IDF, cosine similarity and skill coverage.
          Results are estimates, not hiring probabilities.
        </div>

      </section>


      {/* PROFILE INFORMATION */}

      {profile && (

        <div className="job-profile-info">

          <div>
            <strong>Your target role</strong>
            <span>{profile.targetRole || "Not specified"}</span>
          </div>

          <div>
            <strong>Skills considered</strong>
            <span>{profile.skills?.length || 0} skills</span>
          </div>

          <div>
            <strong>Resume</strong>
            <span>
              {profile.resumeAvailable
                ? "Available"
                : "Not uploaded"}
            </span>
          </div>

        </div>

      )}


      {/* ERROR */}

      {error && (

        <div className="job-error">
          <AlertCircle size={17} />
          {error}
        </div>

      )}


      {/* TABS */}

      <section className="jobs-list-section">

        <div className="jobs-list-heading">

          <div>
            <h2>Explore Opportunities</h2>
            <p>
              Browse available jobs or see your personalized matches.
            </p>
          </div>

          <button
            className="job-refresh-button"
            onClick={() => loadJobs(search)}
            disabled={searchLoading}
          >
            <RefreshCw size={14} />
            Refresh
          </button>

        </div>


        <div className="job-tabs">

          <button
            className={
              activeTab === "recommended"
                ? "job-tab active"
                : "job-tab"
            }
            onClick={() => setActiveTab("recommended")}
          >
            For You
          </button>

          <button
            className={
              activeTab === "all"
                ? "job-tab active"
                : "job-tab"
            }
            onClick={() => setActiveTab("all")}
          >
            All Jobs
          </button>

        </div>


        {/* SEARCH */}

        <form
          className="jobs-search-bar"
          onSubmit={handleSearch}
        >

          <Search size={18} />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job role, company or skills..."
          />

          <button type="submit">
            Search
          </button>

        </form>


        {/* RESULTS */}

        {(loading || searchLoading) && (

          <div className="jobs-loading">

            <LoaderCircle size={22} className="job-spin" />

            Preparing recommendations...

          </div>

        )}


        {!loading &&
          !searchLoading &&
          activeTab === "recommended" &&
          hasSearched &&
          recommendations.length === 0 && (

            <div className="jobs-empty">
              <BriefcaseBusiness size={30} />

              <h3>No matching jobs found</h3>

              <p>
                Add job listings or update your skills
                to improve recommendations.
              </p>

            </div>

          )}


        {!loading &&
          !searchLoading &&
          activeTab === "recommended" &&
          !hasSearched && (

            <div className="jobs-empty">

              <Sparkles size={30} />

              <h3>Ready to find your next opportunity?</h3>

              <p>
                Click Find My Matches to generate personalized
                job recommendations.
              </p>

            </div>

          )}


        {!loading &&
          !searchLoading &&
          activeTab === "all" &&
          jobs.length === 0 && (

            <div className="jobs-empty">

              <BriefcaseBusiness size={30} />

              <h3>No job listings available</h3>

              <p>
                Add job records to MongoDB to explore opportunities.
              </p>

            </div>

          )}


        <div className="jobs-grid">

          {!loading &&
            !searchLoading &&
            displayedJobs.map((job, index) => (

              renderJobCard(
                job,
                index,
                activeTab === "recommended" && hasSearched
              )

            ))}

        </div>

      </section>


      {/* METHODOLOGY */}

      {methodology && hasSearched && (

        <div className="job-methodology">

          <Sparkles size={17} />

          <p>
            Recommendations generated using{" "}
            <strong>{methodology.algorithm}</strong>.
            Analysed {methodology.jobsAnalyzed} active job listings.
          </p>

        </div>

      )}


    </div>

  );

}