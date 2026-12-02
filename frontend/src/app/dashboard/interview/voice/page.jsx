"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Bot,
  User,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ArrowLeft,
  RotateCcw
} from "lucide-react";

import Link from "next/link";

import api from "../../../../lib/api";


export default function VoiceInterviewPage() {

  // =====================================
  // SETTINGS
  // =====================================

  const [targetRole, setTargetRole] = useState(
    "Java Backend Developer"
  );

  const [interviewType, setInterviewType] = useState(
    "technical"
  );

  const [difficulty, setDifficulty] = useState(
    "medium"
  );

  const [language, setLanguage] = useState("en");

  const [maxQuestions, setMaxQuestions] = useState(8);


  // =====================================
  // INTERVIEW STATE
  // =====================================

  const [started, setStarted] = useState(false);

  const [completed, setCompleted] = useState(false);

  const [loading, setLoading] = useState(false);

  const [recording, setRecording] = useState(false);

  const [speaking, setSpeaking] = useState(false);

  const [muted, setMuted] = useState(false);

  const [error, setError] = useState("");

  const [status, setStatus] = useState("Ready to start");

  const [messages, setMessages] = useState([]);

  const [transcript, setTranscript] = useState("");

  const [sessionId, setSessionId] = useState(null);

  const [questionsAsked, setQuestionsAsked] = useState(0);

  const [followUpStreak, setFollowUpStreak] = useState(0);

  const [averageScore, setAverageScore] = useState(0);


  // =====================================
  // REFERENCES
  // =====================================

  const recorderRef = useRef(null);

  const streamRef = useRef(null);

  const chunksRef = useRef([]);


  // =====================================
  // TEXT TO SPEECH
  // =====================================

  const speak = (text) => {

    return new Promise((resolve) => {

      if (
        muted ||
        typeof window === "undefined" ||
        !window.speechSynthesis
      ) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      utterance.lang =
        language === "hi"
          ? "hi-IN"
          : language === "hinglish"
            ? "en-IN"
            : "en-US";

      utterance.rate = 0.95;
      utterance.pitch = 1;

      utterance.onstart = () => {
        setSpeaking(true);
        setStatus("AI interviewer is speaking...");
      };

      utterance.onend = () => {
        setSpeaking(false);
        setStatus("Your turn. Speak your answer.");
        resolve();
      };

      utterance.onerror = () => {
        setSpeaking(false);
        setStatus("Your turn. Speak your answer.");
        resolve();
      };

      window.speechSynthesis.speak(utterance);

    });

  };


  // =====================================
  // CALL AI INTERVIEWER
  // =====================================

  const callInterviewer = async (
    conversation,
    currentQuestions,
    currentFollowUps,
    currentSessionId
  ) => {

    const response = await api.post(
      "/voice-interviews/turn",
      {
        sessionId: currentSessionId,

        targetRole,

        interviewType,

        difficulty,

        language,

        messages: conversation,

        questionsAsked: currentQuestions,

        maxQuestions,

        followUpStreak: currentFollowUps
      }
    );

    const result = response.data.result;

    setSessionId(response.data.sessionId);

    setAverageScore(
      response.data.session.averageScore || 0
    );

    const updatedConversation = [
      ...conversation,
      {
        role: "interviewer",
        content: result.speech
      }
    ];

    setMessages(updatedConversation);

    let nextQuestionCount = currentQuestions;
    let nextFollowUpCount = currentFollowUps;

    if (result.action === "next_question") {

      nextQuestionCount += 1;
      nextFollowUpCount = 0;

    } else if (result.action === "follow_up") {

      nextFollowUpCount += 1;

    }

    setQuestionsAsked(nextQuestionCount);

    setFollowUpStreak(nextFollowUpCount);

    if (result.action === "complete") {

      setCompleted(true);
      setStatus("Interview completed");
      setAverageScore(
        response.data.session.averageScore || 0
      );

    }

    await speak(result.speech);

    return result;
  };


  // =====================================
  // START INTERVIEW
  // =====================================

  const startInterview = async () => {

    if (!targetRole.trim()) {
      setError("Please enter your target job role.");
      return;
    }

    setLoading(true);
    setError("");
    setMessages([]);
    setQuestionsAsked(0);
    setFollowUpStreak(0);
    setSessionId(null);
    setAverageScore(0);
    setTranscript("");
    setCompleted(false);

    try {

      setStarted(true);
      setStatus("Connecting to AI interviewer...");

      await callInterviewer(
        [],
        0,
        0,
        null
      );

    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Could not start voice interview."
      );

      setStarted(false);

      setStatus("Failed to start");

    } finally {

      setLoading(false);

    }

  };


  // =====================================
  // MICROPHONE RECORDING
  // =====================================

  const startRecording = async () => {

    if (loading || speaking || completed || !started) {
      return;
    }

    try {

      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      ) {
        throw new Error(
          "Your browser does not support audio recording."
        );
      }

      setError("");
      setTranscript("");

      window.speechSynthesis?.cancel();

      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });

      streamRef.current = stream;

      const mimeType =
        MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {

        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }

      };

      recorder.onstop = async () => {

        const blob = new Blob(
          chunksRef.current,
          {
            type: recorder.mimeType || "audio/webm"
          }
        );

        stream.getTracks().forEach(
          (track) => track.stop()
        );

        streamRef.current = null;

        recorderRef.current = null;

        chunksRef.current = [];

        await processRecording(blob);

      };

      recorder.start();

      setRecording(true);

      setStatus("Listening... speak your answer");

    } catch (err) {

      setError(err.message || "Microphone permission denied.");

    }

  };


  const stopRecording = () => {

    if (
      recorderRef.current &&
      recorderRef.current.state !== "inactive"
    ) {

      recorderRef.current.stop();

      setRecording(false);

      setLoading(true);

      setStatus("Processing your spoken answer...");

    }

  };


  // =====================================
  // AUDIO -> TEXT -> NEXT AI TURN
  // =====================================

  const processRecording = async (blob) => {

    try {

      if (!blob || blob.size === 0) {
        throw new Error("No audio was recorded.");
      }

      const formData = new FormData();

      const extension =
        blob.type.includes("mp4") ? "mp4" : "webm";

      formData.append(
        "file",
        blob,
        `answer.${extension}`
      );

      formData.append("language", language);

      const transcriptionResponse = await api.post(
        "/voice-interviews/transcribe",
        formData
      );

      const recognizedText =
        transcriptionResponse.data.transcript?.trim();

      if (!recognizedText) {
        throw new Error("Speech could not be recognized.");
      }

      setTranscript(recognizedText);

      const conversation = [
        ...messages,
        {
          role: "candidate",
          content: recognizedText
        }
      ];

      setMessages(conversation);

      setStatus("AI is evaluating your answer...");

      await callInterviewer(
        conversation,
        questionsAsked,
        followUpStreak,
        sessionId
      );

    } catch (err) {

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to process your answer."
      );

      setStatus("Please record your answer again.");

    } finally {

      setLoading(false);

    }

  };


  // =====================================
  // RESET
  // =====================================

  const resetInterview = () => {

    window.speechSynthesis?.cancel();

    if (recorderRef.current) {
      recorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(
        (track) => track.stop()
      );
    }

    setStarted(false);
    setCompleted(false);
    setRecording(false);
    setSpeaking(false);
    setLoading(false);
    setError("");
    setMessages([]);
    setTranscript("");
    setSessionId(null);
    setQuestionsAsked(0);
    setFollowUpStreak(0);
    setAverageScore(0);
    setStatus("Ready to start");

  };


  // =====================================
  // CLEANUP
  // =====================================

  useEffect(() => {

    return () => {

      window.speechSynthesis?.cancel();

      if (recorderRef.current?.state !== "inactive") {
        recorderRef.current?.stop();
      }

      streamRef.current?.getTracks().forEach(
        (track) => track.stop()
      );

    };

  }, []);


  // =====================================
  // RENDER
  // =====================================

  return (

    <main
      style={{
        maxWidth: 950,
        margin: "0 auto",
        padding: 24,
        color: "var(--foreground)"
      }}
    >

      <Link
        href="/dashboard/interview"
        style={{
          display: "inline-flex",
          gap: 8,
          alignItems: "center",
          marginBottom: 24
        }}
      >
        <ArrowLeft size={17} />
        Back to Mock Interview
      </Link>


      {/* HEADER */}

      <header style={{ marginBottom: 25 }}>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 10
        }}>
          <Sparkles size={23} color="#8558DC" />

          <span style={{
            color: "#8558DC",
            fontWeight: 700,
            letterSpacing: 1
          }}>
            CAREERPILOT AI
          </span>
        </div>

        <h1 style={{ fontSize: 30, margin: "12px 0 5px" }}>
          Adaptive Voice Interview
        </h1>

        <p style={{ color: "var(--secondary-foreground, #777)" }}>
          Talk naturally with your AI interviewer. No typing required.
        </p>

      </header>


      {/* SETUP */}

      {!started && (

        <section style={{
          border: "1px solid var(--border, #ddd)",
          borderRadius: 18,
          padding: 24,
          display: "grid",
          gap: 18
        }}>

          <h2>Configure your interview</h2>

          <label>
            Target Job Role

            <input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Java Backend Developer"
              maxLength={100}
              style={inputStyle}
            />
          </label>


          <label>
            Interview Type

            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
              style={inputStyle}
            >
              <option value="technical">Technical</option>
              <option value="hr">HR</option>
              <option value="mixed">Mixed</option>
            </select>
          </label>


          <label>
            Difficulty

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              style={inputStyle}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>


          <label>
            Interview language

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={inputStyle}
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
              <option value="auto">Automatic language recognition</option>
            </select>
          </label>


          <label>
            Maximum main questions

            <select
              value={maxQuestions}
              onChange={(e) => setMaxQuestions(Number(e.target.value))}
              style={inputStyle}
            >
              <option value={5}>5 Questions</option>
              <option value={8}>8 Questions</option>
              <option value={10}>10 Questions</option>
              <option value={12}>12 Questions</option>
            </select>
          </label>


          <button
            onClick={startInterview}
            disabled={loading}
            style={primaryButton}
          >
            {loading ? (
              <LoaderCircle className="animate-spin" size={18} />
            ) : (
              <Mic size={19} />
            )}

            Start Voice Interview
          </button>

        </section>

      )}


      {/* ACTIVE INTERVIEW */}

      {started && (

        <section style={{
          border: "1px solid var(--border, #ddd)",
          borderRadius: 18,
          padding: 22
        }}>

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 20
          }}>

            <div>
              <strong>{targetRole}</strong>

              <p style={{
                margin: "5px 0",
                color: "var(--secondary-foreground, #777)",
                fontSize: 13
              }}>
                {interviewType} · {difficulty}
              </p>
            </div>

            <span style={{
              background: "#eee7ff",
              color: "#7044BC",
              padding: "7px 12px",
              borderRadius: 30,
              fontSize: 12,
              fontWeight: 700
            }}>
              Question {questionsAsked}/{maxQuestions}
            </span>

          </div>


          {/* STATUS */}

          <div style={{
            textAlign: "center",
            padding: "35px 15px",
            background: "var(--surface-secondary, #f8f7fb)",
            borderRadius: 16,
            marginBottom: 20
          }}>

            <div style={{
              width: 85,
              height: 85,
              borderRadius: "50%",
              margin: "0 auto 15px",
              display: "grid",
              placeItems: "center",
              background: recording ? "#fee2e2" : "#eee7ff"
            }}>

              {recording ? (
                <Mic size={35} color="#DC2626" />
              ) : speaking ? (
                <Volume2 size={35} color="#8056CE" />
              ) : loading ? (
                <LoaderCircle
                  size={35}
                  color="#8056CE"
                  className="animate-spin"
                />
              ) : completed ? (
                <CheckCircle2 size={35} color="green" />
              ) : (
                <Bot size={35} color="#8056CE" />
              )}

            </div>

            <h2 style={{ margin: "0 0 8px" }}>
              {completed
                ? "Interview completed!"
                : speaking
                  ? "AI Interviewer is speaking"
                  : recording
                    ? "Listening to you..."
                    : loading
                      ? "Processing..."
                      : "Your turn to speak"}
            </h2>

            <p style={{
              color: "var(--secondary-foreground, #777)",
              margin: 0
            }}>
              {status}
            </p>

          </div>


          {/* CONVERSATION */}

          <div style={{
            display: "grid",
            gap: 14,
            marginBottom: 22
          }}>

            {messages.map((message, index) => (

              <div
                key={index}
                style={{
                  display: "flex",
                  justifyContent:
                    message.role === "candidate"
                      ? "flex-end"
                      : "flex-start"
                }}
              >

                <div style={{
                  maxWidth: "85%",
                  padding: 14,
                  borderRadius: 14,
                  background:
                    message.role === "candidate"
                      ? "#eee7ff"
                      : "var(--surface-secondary, #f5f5f5)",
                  color:
                    message.role === "candidate"
                      ? "#3e2c61"
                      : "var(--foreground)"
                }}>

                  <strong style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 12,
                    marginBottom: 8
                  }}>

                    {message.role === "candidate" ? (
                      <User size={15} />
                    ) : (
                      <Bot size={15} />
                    )}

                    {message.role === "candidate"
                      ? "You"
                      : "AI Interviewer"}

                  </strong>

                  <p style={{
                    margin: 0,
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.6
                  }}>
                    {message.content}
                  </p>

                </div>

              </div>

            ))}

          </div>


          {/* TRANSCRIPT */}

          {transcript && (
            <div style={{
              padding: 13,
              border: "1px solid var(--border, #ddd)",
              borderRadius: 12,
              marginBottom: 18
            }}>
              <strong style={{ fontSize: 13 }}>
                Latest recognized answer
              </strong>

              <p style={{ marginBottom: 0 }}>
                {transcript}
              </p>
            </div>
          )}


          {/* MIC CONTROLS */}

          {!completed && (

            <div style={{
              display: "grid",
              gap: 12
            }}>

              {!recording ? (

                <button
                  onClick={startRecording}
                  disabled={loading || speaking}
                  style={primaryButton}
                >
                  <Mic size={20} />
                  Start Speaking
                </button>

              ) : (

                <button
                  onClick={stopRecording}
                  style={{
                    ...primaryButton,
                    background: "#DC2626"
                  }}
                >
                  <MicOff size={20} />
                  Stop & Submit Answer
                </button>

              )}

              <button
                onClick={() => {
                  setMuted(!muted);
                  window.speechSynthesis?.cancel();
                  setSpeaking(false);
                }}
                style={secondaryButton}
                disabled={recording || loading}
              >
                {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                {muted ? "Enable AI Voice" : "Mute AI Voice"}
              </button>

            </div>

          )}


          {/* FINAL RESULT */}

          {completed && (

            <div style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: 15,
              padding: 22,
              textAlign: "center"
            }}>

              <CheckCircle2
                size={38}
                color="#16A34A"
              />

              <h2>Voice interview completed</h2>

              <p>
                Your average answer score:
              </p>

              <strong style={{ fontSize: 38, color: "#15803D" }}>
                {averageScore}/100
              </strong>

              <button
                onClick={resetInterview}
                style={{
                  ...primaryButton,
                  marginTop: 20
                }}
              >
                <RotateCcw size={17} />
                Start New Interview
              </button>

            </div>

          )}

        </section>

      )}


      {/* ERROR */}

      {error && (

        <div style={{
          marginTop: 18,
          padding: 14,
          background: "#fee2e2",
          color: "#991b1b",
          borderRadius: 10,
          display: "flex",
          gap: 9
        }}>
          <AlertCircle size={19} />
          {error}
        </div>

      )}

    </main>

  );

}


// =====================================
// INLINE STYLES
// =====================================

const inputStyle = {
  display: "block",
  width: "100%",
  marginTop: 8,
  padding: 12,
  border: "1px solid var(--border, #ddd)",
  borderRadius: 9,
  background: "var(--background, white)",
  color: "var(--foreground, black)",
  fontSize: 15
};


const primaryButton = {
  width: "100%",
  padding: 14,
  border: "none",
  borderRadius: 10,
  background: "#8056CE",
  color: "white",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
  fontWeight: 700,
  fontSize: 15
};


const secondaryButton = {
  width: "100%",
  padding: 12,
  border: "1px solid var(--border, #ddd)",
  borderRadius: 10,
  background: "transparent",
  color: "var(--foreground)",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 9
};