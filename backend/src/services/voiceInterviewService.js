import axios from "axios";
import FormData from "form-data";

const AI_URL = (
  process.env.AI_ENGINE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

function getHeaders() {
  const token = process.env.AI_SERVICE_TOKEN;

  if (!token) {
    throw new Error("AI_SERVICE_TOKEN is not configured");
  }

  const headerName =
    process.env.AI_SERVICE_TOKEN_HEADER ||
    "X-Service-Token";

  return {
    [headerName]: token
  };
}

export async function transcribeVoice(
  buffer,
  filename,
  mimetype,
  language
) {
  const form = new FormData();

  form.append("file", buffer, {
    filename,
    contentType: mimetype
  });

  form.append("language", language);

  const response = await axios.post(
    `${AI_URL}/ai/interview/voice/transcribe`,
    form,
    {
      headers: {
        ...form.getHeaders(),
        ...getHeaders()
      },
      maxBodyLength: 20 * 1024 * 1024,
      timeout: 180000
    }
  );

  return response.data;
}

export async function generateVoiceTurn(payload) {
  const response = await axios.post(
    `${AI_URL}/ai/interview/voice/turn`,
    payload,
    {
      headers: {
        ...getHeaders(),
        "Content-Type": "application/json"
      },
      timeout: 180000
    }
  );

  return response.data;
}