import axios from "axios";

export const API_BASE_URL = (
  process.env.NEXT_API_URL || "https://fixmate-ucz3.onrender.com/"
).replace(/\/+$/, "");

/**
 * Shared Axios instance.
 *
 * `withCredentials` is required because BetterAuth authenticates browsers with
 * an HTTP-only session cookie. The backend allows this origin via CLIENT_URL
 * and responds with Access-Control-Allow-Credentials.
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || "");

    // A protected API call lost its session (expired, revoked, role changed).
    // AuthProvider listens for this event and clears the cached user.
    if (
      status === 401 &&
      typeof window !== "undefined" &&
      !url.startsWith("/api/auth/sign-in") &&
      !url.startsWith("/api/auth/sign-up") &&
      url !== "/api/users/me"
    ) {
      window.dispatchEvent(new Event("fixmate:unauthorized"));
    }

    return Promise.reject(error);
  },
);

type ErrorPayload = {
  message?: string;
  error?: string | { message?: string };
  errors?: { field?: string; message?: string }[];
};

/** Turn an Axios/JS error into a safe, human-friendly message. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ErrorPayload | string | undefined;

    if (typeof data === "string" && data.trim()) return data;
    if (data && typeof data === "object") {
      if (data.errors?.length && data.errors[0]?.message) {
        return data.errors[0].message;
      }
      if (typeof data.message === "string" && data.message.trim()) {
        return data.message;
      }
      if (typeof data.error === "string" && data.error.trim()) {
        return data.error;
      }
      if (data.error && typeof data.error === "object" && data.error.message) {
        return data.error.message;
      }
    }

    if (!error.response) {
      if (error.code === "ECONNABORTED") {
        return "The request timed out. Please try again.";
      }
      return `Cannot reach the FixMate API at ${API_BASE_URL}. Make sure the backend server is running.`;
    }

    return error.message || fallback;
  }

  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) return error.response?.status;
  return undefined;
}
