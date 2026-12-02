"use client";

import { useEffect, useRef, useState } from "react";

import {
  FileText,
  UploadCloud,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Trash2,
  RefreshCw
} from "lucide-react";

import api from "../../../lib/api";

export default function ResumePage() {

  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [resume, setResume] = useState(null);

  const [history, setHistory] = useState([]);

  const [historyLoading, setHistoryLoading] = useState(true);


  // Fetch resume history
  const fetchHistory = async () => {

    try {

      const response = await api.get("/resumes");

      setHistory(response.data.resumes || []);

    } catch (err) {

      console.error(
        "Could not fetch resume history",
        err.response?.data || err.message
      );

    } finally {

      setHistoryLoading(false);

    }

  };


  useEffect(() => {

    fetchHistory();

  }, []);


  // Select and validate PDF
  const handleFileChange = (e) => {

    setError("");

    setResume(null);

    const selectedFile = e.target.files?.[0];

    if (!selectedFile) return;

    if (
      selectedFile.type !== "application/pdf" ||
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {

      setError("Please select a valid PDF file.");

      e.target.value = "";

      setFile(null);

      return;

    }

    if (selectedFile.size > 5 * 1024 * 1024) {

      setError("Maximum PDF size allowed is 5 MB.");

      e.target.value = "";

      setFile(null);

      return;

    }

    if (selectedFile.size === 0) {

      setError("The selected PDF file is empty.");

      e.target.value = "";

      setFile(null);

      return;

    }

    setFile(selectedFile);

  };


  // Upload and analyze resume
  const handleUpload = async (e) => {

    e.preventDefault();

    if (!file) {

      setError("Please select your resume first.");

      return;

    }

    setLoading(true);

    setError("");

    setResume(null);

    const formData = new FormData();

    formData.append("resume", file);

    try {

      const response = await api.post(
        "/resumes/analyze",
        formData
      );

      setResume(response.data.resume);

      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await fetchHistory();

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Resume analysis failed. Please try again."
      );

      await fetchHistory();

    } finally {

      setLoading(false);

    }

  };


  // Show previous analysis
  const openResume = async (resumeId) => {

    try {

      setError("");

      const response = await api.get(
        `/resumes/${resumeId}`
      );

      setResume(response.data.resume);

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to load resume."
      );

    }

  };


  const removeSelectedFile = () => {

    setFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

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


  const analysis = resume?.analysis;

  const extracted = resume?.extractedData;

  const score = analysis?.overallScore ?? 0;


  return (

    <div className="resume-page">

      {/* HEADER */}

      <div className="resume-page-header">

        <div>

          <span className="section-eyebrow">
            RESUME INTELLIGENCE
          </span>

          <h1>AI Resume Analyzer</h1>

          <p>
            Upload your resume and discover how to
            improve your career profile.
          </p>

        </div>

        <div className="resume-header-icon">
          <FileText size={27} />
        </div>

      </div>


      {/* UPLOAD SECTION */}

      <section className="resume-upload-section">

        <div className="resume-upload-heading">

          <div>
            <h2>Upload Your Resume</h2>

            <p>
              Supported format: PDF · Maximum size: 5 MB
            </p>
          </div>

          <span className="upload-secure">
            <CheckCircle2 size={15} />
            Secure Upload
          </span>

        </div>


        <form onSubmit={handleUpload}>

          <div
            className={`resume-dropzone ${
              file ? "file-selected" : ""
            }`}
            onClick={() => {
              if (!loading) {
                fileInputRef.current?.click();
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (
                !loading &&
                (e.key === "Enter" || e.key === " ")
              ) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >

            {file ? (
              <FileText size={40} />
            ) : (
              <UploadCloud size={42} />
            )}

            <h3>
              {file
                ? file.name
                : "Drop your resume here"}
            </h3>

            <p>
              {file
                ? `${(file.size / 1024).toFixed(1)} KB`
                : "Or click to browse your PDF file"}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              hidden
              disabled={loading}
              onChange={handleFileChange}
            />

          </div>


          {file && (
            <button
              type="button"
              className="remove-resume-file"
              onClick={removeSelectedFile}
              disabled={loading}
            >
              <Trash2 size={15} />
              Remove file
            </button>
          )}


          {error && (
            <div className="resume-error">
              <AlertCircle size={17} />
              {error}
            </div>
          )}


          <button
            type="submit"
            className="resume-analyze-button"
            disabled={!file || loading}
          >

            {loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="resume-spin"
                />
                Analyzing Resume...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Analyze My Resume
              </>
            )}

          </button>

        </form>

      </section>


      {/* ANALYSIS RESULTS */}

      {resume?.status === "completed" && analysis && (

        <section className="resume-results">

          <div className="resume-results-heading">

            <div>
              <span className="section-eyebrow">
                AI ANALYSIS RESULTS
              </span>

              <h2>Your Resume Report</h2>

              <p>
                {resume.fileName}
              </p>
            </div>

            <span className="resume-success-label">
              <CheckCircle2 size={15} />
              Analysis Complete
            </span>

          </div>


          {/* SCORE CARD */}

          <div className="resume-result-grid">

            <div className="resume-score-card">

              <h3>Overall Resume Score</h3>

              <div
                className="resume-score-circle"
                style={{
                  "--score-angle": `${score * 3.6}deg`
                }}
              >
                <div className="resume-score-inner">

                  <strong>{score}</strong>
                  <span>out of 100</span>

                </div>
              </div>

              <p>
                Estimated resume quality score
              </p>

            </div>


            {/* SUMMARY */}

            <div className="resume-summary-card">

              <h3>Professional Summary</h3>

              <p>
                {extracted?.summary ||
                  "No summary available."}
              </p>

              <div className="resume-summary-meta">

                <span>
                  <FileText size={15} />
                  {resume.fileName}
                </span>

                <span>
                  {formatDate(resume.createdAt)}
                </span>

              </div>

            </div>

          </div>


          {/* SKILLS */}

          <div className="resume-result-card">

            <h3>Technical & Professional Skills</h3>

            <div className="resume-skill-tags">

              {extracted?.skills?.length > 0 ? (

                extracted.skills.map((skill, index) => (

                  <span key={`${skill}-${index}`}>
                    {skill}
                  </span>

                ))

              ) : (

                <p>No skills extracted.</p>

              )}

            </div>

          </div>


          {/* EDUCATION */}

          <div className="resume-result-card">

            <h3>Education</h3>

            {extracted?.education?.length > 0 ? (

              extracted.education.map((item, index) => (

                <div
                  className="resume-text-item"
                  key={index}
                >
                  {item}
                </div>

              ))

            ) : (

              <p className="resume-empty">
                Education information not detected.
              </p>

            )}

          </div>


          {/* EXPERIENCE AND PROJECTS */}

          <div className="resume-result-grid">

            <div className="resume-result-card">

              <h3>Experience</h3>

              {extracted?.experience?.length > 0 ? (

                extracted.experience.map((item, index) => (

                  <div
                    className="resume-text-item"
                    key={index}
                  >
                    {item}
                  </div>

                ))

              ) : (

                <p className="resume-empty">
                  No experience information detected.
                </p>

              )}

            </div>


            <div className="resume-result-card">

              <h3>Projects</h3>

              {extracted?.projects?.length > 0 ? (

                extracted.projects.map((item, index) => (

                  <div
                    className="resume-text-item"
                    key={index}
                  >
                    {item}
                  </div>

                ))

              ) : (

                <p className="resume-empty">
                  No project information detected.
                </p>

              )}

            </div>

          </div>


          {/* STRENGTHS */}

          <div className="resume-result-grid">

            <div className="resume-feedback-card strengths">

              <h3>Strengths</h3>

              {analysis.strengths?.map((item, index) => (

                <div className="resume-feedback-item" key={index}>
                  <CheckCircle2 size={16} />
                  {item}
                </div>

              ))}

            </div>


            {/* WEAKNESSES */}

            <div className="resume-feedback-card weaknesses">

              <h3>Areas to Improve</h3>

              {analysis.weaknesses?.map((item, index) => (

                <div className="resume-feedback-item" key={index}>
                  <AlertCircle size={16} />
                  {item}
                </div>

              ))}

            </div>

          </div>


          {/* SUGGESTIONS */}

          <div className="resume-result-card">

            <h3>AI Improvement Suggestions</h3>

            {analysis.suggestions?.map((item, index) => (

              <div
                className="resume-suggestion-item"
                key={index}
              >

                <span>{index + 1}</span>

                <p>{item}</p>

              </div>

            ))}

          </div>


          {/* MISSING SECTIONS */}

          <div className="resume-result-card">

            <h3>Missing Resume Sections</h3>

            {analysis.missingSections?.length > 0 ? (

              <div className="resume-skill-tags">

                {analysis.missingSections.map((item, index) => (
                  <span className="missing-tag" key={index}>
                    {item}
                  </span>
                ))}

              </div>

            ) : (

              <p className="resume-empty">
                No important missing sections were identified.
              </p>

            )}

          </div>

        </section>

      )}


      {/* RESUME HISTORY */}

      <section className="resume-history-section">

        <div className="section-heading">

          <div>
            <h2>Resume History</h2>

            <p>
              Your previously uploaded resumes.
            </p>
          </div>

          <button
            className="resume-refresh-button"
            onClick={fetchHistory}
            disabled={historyLoading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

        </div>


        {historyLoading ? (

          <p className="resume-empty">
            Loading resume history...
          </p>

        ) : history.length === 0 ? (

          <div className="resume-history-empty">
            <FileText size={28} />

            <p>No resume uploaded yet.</p>
          </div>

        ) : (

          <div className="resume-history-list">

            {history.map((item) => (

              <button
                key={item._id}
                className="resume-history-item"
                onClick={() => openResume(item._id)}
              >

                <div className="history-file-icon">
                  <FileText size={20} />
                </div>

                <div className="history-file-info">

                  <strong>{item.fileName}</strong>

                  <span>
                    {formatDate(item.createdAt)}
                  </span>

                </div>

                <div className="history-status">

                  {item.status === "completed" ? (
                    <>
                      <CheckCircle2 size={15} />
                      Completed
                    </>
                  ) : item.status === "failed" ? (
                    <>
                      <AlertCircle size={15} />
                      Failed
                    </>
                  ) : (
                    <>
                      <LoaderCircle size={15} />
                      Processing
                    </>
                  )}

                </div>

              </button>

            ))}

          </div>

        )}

      </section>

    </div>
  );


}