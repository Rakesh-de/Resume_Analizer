import axios from "axios";

const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000/api/v1",

  withCredentials: true,

  headers: {
    Accept: "application/json"
  },

  timeout: 120000
});

export default api;