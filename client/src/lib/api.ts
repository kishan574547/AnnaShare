// Thin fetch wrapper: attaches the Firebase ID token to every API call.
import { auth } from "./firebase";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Not signed in");
  const token = await user.getIdToken();

  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = data?.error;
    throw new ApiError(res.status, err?.code ?? "ERROR", err?.message ?? "Request failed");
  }
  return data as T;
}

// Turn raw failures into messages a donor/NGO can act on.
export function friendlyError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return "Your session expired — please log in again.";
    if (e.status === 429) return "Too many attempts. Please wait a few minutes and try again.";
    if (e.status === 503 || e.status === 502 || e.status === 504)
      return "The server is waking up — this can take about a minute. Please retry.";
    return e.message;
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return "No internet connection. Check your network and retry.";
  return "Something went wrong. Please try again.";
}
