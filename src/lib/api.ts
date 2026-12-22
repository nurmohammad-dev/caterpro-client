import { authClient } from "@/lib/auth-client";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const buildQueryString = (
  params: Record<string, string | number | boolean | undefined | null>
): string => {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      searchParams.set(key, String(value));
    }
  }
  const query = searchParams.toString();
  return query ? `?${query}` : "";
};

const parseResponseBody = async (res: Response): Promise<unknown> => {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  const text = await res.text();
  return text ? { message: text } : null;
};

const request = async <T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(options.headers);

  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...options,
    headers,
  });

  const payload = await parseResponseBody(response);

  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof (payload as { message?: unknown }).message === "string"
        ? (payload as { message: string }).message
        : `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
};

// Retrieve a fresh Better Auth JWT from /api/auth/token for Express API requests
export const getJwtToken = async (): Promise<string> => {
  const { data, error } = await authClient.token();
  if (error || !data?.token) {
    throw new ApiError(
      error?.message || "Your session has expired. Please sign in again.",
      401
    );
  }
  return data.token;
};

// Public API request (e.g., categories, available packages, testimonials, AI recommender)
export const apiFetch = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  return request<T>(path, options);
};

// Protected API request that automatically attaches Better Auth Bearer JWT
export const apiAuthFetch = async <T>(
  path: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = await getJwtToken();
  return request<T>(path, options, token);
};