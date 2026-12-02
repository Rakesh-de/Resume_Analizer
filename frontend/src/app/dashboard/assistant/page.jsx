"use client";

import { useEffect, useRef, useState } from "react";

import {
  Bot,
  UserRound,
  Send,
  Plus,
  UploadCloud,
  FileText,
  BookOpen,
  Sparkles,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  MessageCircle
} from "lucide-react";

import api from "../../../lib/api";


export default function AssistantPage() {

  const fileInputRef = useRef(null);

  const messagesEndRef = useRef(null);


  const [documents, setDocuments] = useState([]);

  const [sessions, setSessions] = useState([]);

  const [messages, setMessages] = useState([]);

  const [question, setQuestion] = useState("");

  const [sessionId, setSessionId] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);

  const [uploading, setUploading] = useState(false);

  const [sending, setSending] = useState(false);

  const [loadingDocuments, setLoadingDocuments] = useState(true);

  const [error, setError] = useState("");


  // --------------------------------
  // FETCH DOCUMENTS
  // --------------------------------

  const loadDocuments = async () => {

    try {

      const response = await api.get("/chat/documents");

      setDocuments(response.data.documents || []);

    } catch (err) {

      console.error(
        "Document loading error:",
        err.response?.data || err.message
      );

    } finally {

      setLoadingDocuments(false);

    }

  };


  // --------------------------------
  // FETCH CHAT HISTORY
  // --------------------------------

  const loadSessions = async () => {

    try {

      const response = await api.get("/chat/sessions");

      setSessions(response.data.sessions || []);

    } catch (err) {

      console.error(
        "Chat history error:",
        err.response?.data || err.message
      );

    }

  };


  useEffect(() => {

    loadDocuments();

    loadSessions();

  }, []);


  // Scroll to latest message
  useEffect(() => {

    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });

  }, [messages, sending]);


  // --------------------------------
  // FILE SELECTION
  // --------------------------------

  const handleFileChange = (e) => {

    setError("");

    const file = e.target.files?.[0];

    if (!file) return;


    if (
      file.type !== "application/pdf" ||
      !file.name.toLowerCase().endsWith(".pdf")
    ) {

      setError("Please select a valid PDF document.");

      e.target.value = "";

      return;

    }


    if (file.size > 5 * 1024 * 1024) {

      setError("File size must be 5 MB or smaller.");

      e.target.value = "";

      return;

    }


    if (file.size === 0) {

      setError("The selected PDF is empty.");

      e.target.value = "";

      return;

    }


    setSelectedFile(file);

  };


  // --------------------------------
  // UPLOAD DOCUMENT
  // --------------------------------

  const handleUpload = async (e) => {

    e.preventDefault();

    if (!selectedFile || uploading) return;


    setUploading(true);

    setError("");


    const formData = new FormData();

    formData.append(
      "document",
      selectedFile
    );


    try {

      await api.post(
        "/chat/documents",
        formData
      );


      setSelectedFile(null);


      if (fileInputRef.current) {

        fileInputRef.current.value = "";

      }


      await loadDocuments();


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Document upload failed."
      );

    } finally {

      setUploading(false);

    }

  };


  // --------------------------------
  // SEND QUESTION
  // --------------------------------

  const handleSend = async (e) => {

    e.preventDefault();

    const trimmedQuestion = question.trim();


    if (!trimmedQuestion || sending) return;


    const userMessage = {

      role: "user",

      content: trimmedQuestion,

      sources: []

    };


    setMessages((previous) => [
      ...previous,
      userMessage
    ]);

    setQuestion("");

    setSending(true);

    setError("");


    try {

      const response = await api.post(
        "/chat",
        {
          question: trimmedQuestion,

          sessionId
        }
      );


      setSessionId(response.data.sessionId);


      const assistantMessage = {

        role: "assistant",

        content: response.data.answer,

        sources: response.data.sources || []

      };


      setMessages((previous) => [
        ...previous,
        assistantMessage
      ]);


      await loadSessions();


    } catch (err) {

      const message =
        err.response?.data?.message ||
        "Unable to generate AI response.";

      setError(message);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: `I couldn't complete this request: ${message}`,
          sources: []
        }
      ]);

    } finally {

      setSending(false);

    }

  };


  // --------------------------------
  // LOAD PREVIOUS SESSION
  // --------------------------------

  const openSession = async (id) => {

    try {

      const response = await api.get(
        `/chat/sessions/${id}`
      );


      const session = response.data.session;


      setSessionId(session._id);


      setMessages(
        session.messages.map((message) => ({
          role: message.role,

          content: message.content,

          sources: message.sources || []
        }))
      );


    } catch (err) {

      setError(
        err.response?.data?.message ||
        "Unable to load conversation."
      );

    }

  };


  // --------------------------------
  // NEW CHAT
  // --------------------------------

  const startNewChat = () => {

    setSessionId(null);

    setMessages([]);

    setQuestion("");

    setError("");

  };


  const formatDate = (date) => {

    return new Date(date).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short"
      }
    );

  };


  // --------------------------------
  // CHAT MESSAGE COMPONENT
  // --------------------------------

  const renderMessage = (message, index) => {

    const isUser = message.role === "user";


    return (

      <div
        className={`chat-message ${
          isUser ? "user-message" : "ai-message"
        }`}
        key={`${index}-${message.role}`}
      >

        <div className="chat-message-avatar">

          {isUser ? (
            <UserRound size={17} />
          ) : (
            <Bot size={18} />
          )}

        </div>


        <div className="chat-message-content">

          <span className="chat-message-author">

            {isUser
              ? "You"
              : "CareerPilot AI"}

          </span>


          <div className="chat-message-text">
            {message.content}
          </div>


          {!isUser &&
            message.sources?.length > 0 && (

              <div className="chat-sources">

                <span className="chat-sources-title">
                  <BookOpen size={14} />
                  Sources
                </span>


                {message.sources.map((source, sourceIndex) => (

                  <div
                    className="chat-source-item"
                    key={`${source.documentId}-${source.pageNumber}-${sourceIndex}`}
                  >

                    <FileText size={14} />

                    <span>
                      {source.fileName}
                    </span>

                    {source.pageNumber && (
                      <small>
                        Page {source.pageNumber}
                      </small>
                    )}

                  </div>

                ))}

              </div>

            )}

        </div>

      </div>

    );

  };


  return (

    <div className="assistant-page">


      {/* PAGE HEADER */}

      <div className="assistant-page-header">

        <div>

          <span className="section-eyebrow">
            INTELLIGENT DOCUMENT ASSISTANT
          </span>

          <h1>AI Career Assistant</h1>

          <p>
            Ask questions about your uploaded documents
            and get contextual AI-powered answers.
          </p>

        </div>

        <div className="assistant-header-icon">
          <Sparkles size={25} />
        </div>

      </div>


      {/* ERROR */}

      {error && (

        <div className="assistant-error">

          <AlertCircle size={17} />

          {error}

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>

        </div>

      )}


      {/* MAIN WORKSPACE */}

      <div className="assistant-workspace">


        {/* LEFT PANEL */}

        <aside className="assistant-document-panel">

          <div className="assistant-panel-heading">

            <h3>Knowledge Base</h3>

            <span>{documents.length} Documents</span>

          </div>


          {/* UPLOAD BOX */}

          <form
            className="assistant-upload-box"
            onSubmit={handleUpload}
          >

            <UploadCloud size={28} />

            <h4>Upload PDF</h4>

            <p>
              Add resumes, notes or interview documents.
            </p>


            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              hidden
              disabled={uploading}
            />


            <button
              type="button"
              className="assistant-browse-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              Choose File
            </button>


            {selectedFile && (

              <div className="selected-document">

                <FileText size={14} />

                <span>{selectedFile.name}</span>

              </div>

            )}


            {selectedFile && (

              <button
                type="submit"
                className="assistant-upload-button"
                disabled={uploading}
              >

                {uploading
                  ? "Processing..."
                  : "Upload & Index"}

              </button>

            )}

          </form>


          {/* DOCUMENT LIST */}

          <div className="assistant-document-list">

            <h4>Uploaded Documents</h4>


            {loadingDocuments ? (

              <p className="assistant-empty-text">
                Loading documents...
              </p>

            ) : documents.length === 0 ? (

              <div className="assistant-empty-documents">

                <FileText size={26} />

                <p>No documents uploaded yet.</p>

              </div>

            ) : (

              documents.map((document) => (

                <div
                  className="assistant-document-item"
                  key={document._id}
                >

                  <div className="assistant-document-icon">
                    <FileText size={18} />
                  </div>


                  <div className="assistant-document-info">

                    <strong>
                      {document.fileName}
                    </strong>

                    <span>
                      {document.pageCount} pages ·{" "}
                      {document.chunkCount} chunks
                    </span>

                    <small className={
                      `document-status ${document.status}`
                    }>

                      {document.status}

                    </small>

                  </div>

                </div>

              ))

            )}

          </div>


          {/* CHAT HISTORY */}

          <div className="assistant-history">

            <div className="assistant-history-heading">

              <h4>Recent Chats</h4>

              <button
                type="button"
                onClick={startNewChat}
                title="New conversation"
              >
                <Plus size={17} />
              </button>

            </div>


            {sessions.length === 0 ? (

              <p className="assistant-empty-text">
                Your conversations will appear here.
              </p>

            ) : (

              sessions.map((session) => (

                <button
                  type="button"
                  className={`assistant-history-item ${
                    sessionId === session._id ? "selected" : ""
                  }`}
                  key={session._id}
                  onClick={() => openSession(session._id)}
                >

                  <MessageCircle size={15} />

                  <span>{session.title}</span>

                </button>

              ))

            )}

          </div>

        </aside>


        {/* RIGHT CHAT PANEL */}

        <section className="assistant-chat-panel">


          {/* CHAT HEADER */}

          <div className="assistant-chat-header">

            <div className="assistant-chat-heading">

              <div className="assistant-chat-avatar">
                <Bot size={21} />
              </div>

              <div>

                <h3>CareerPilot Assistant</h3>

                <span>
                  <span className="online-dot"></span>
                  Document-based AI Assistant
                </span>

              </div>

            </div>


            <button
              type="button"
              className="new-chat-button"
              onClick={startNewChat}
            >
              <Plus size={15} />
              New Chat
            </button>

          </div>


          {/* CHAT BODY */}

          <div className="assistant-chat-body">


            {/* EMPTY STATE */}

            {messages.length === 0 && (

              <div className="assistant-welcome">

                <div className="assistant-welcome-icon">
                  <Sparkles size={30} />
                </div>

                <h2>How can I help you today?</h2>

                <p>
                  Ask questions about your uploaded resumes,
                  technical notes and placement preparation documents.
                </p>


                <div className="assistant-suggestions">

                  {[
                    "Explain my uploaded resume",

                    "What are my technical skills?",

                    "Generate interview questions from my documents",

                    "Summarize my placement notes"
                  ].map((suggestion) => (

                    <button
                      type="button"
                      key={suggestion}
                      onClick={() => setQuestion(suggestion)}
                    >

                      {suggestion}

                    </button>

                  ))}

                </div>

              </div>

            )}


            {/* MESSAGES */}

            {messages.map(renderMessage)}


            {/* LOADING */}

            {sending && (

              <div className="chat-thinking">

                <LoaderCircle
                  size={17}
                  className="resume-spin"
                />

                CareerPilot AI is preparing your answer...

              </div>

            )}


            <div ref={messagesEndRef} />

          </div>


          {/* CHAT INPUT */}

          <form
            className="assistant-chat-input"
            onSubmit={handleSend}
          >

            <textarea

              value={question}

              onChange={(e) => setQuestion(e.target.value)}

              placeholder="Ask something about your documents..."

              rows={2}

              maxLength={2000}

              disabled={sending}

              onKeyDown={(e) => {

                if (
                  e.key === "Enter" &&
                  !e.shiftKey
                ) {

                  e.preventDefault();

                  handleSend(e);

                }

              }}

            />


            <div className="assistant-input-footer">

              <span>
                Answers are generated from your uploaded documents.
              </span>

              <button
                type="submit"
                disabled={!question.trim() || sending}
                aria-label="Send message"
              >

                {sending ? (
                  <LoaderCircle size={18} />
                ) : (
                  <Send size={18} />
                )}

              </button>

            </div>

          </form>


        </section>

      </div>

    </div>

  );

}