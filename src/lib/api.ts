import type { ApiResponse } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function fetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) {
    throw new ApiError(`HTTP ${res.status}`, res.status);
  }
  return (await res.json()) as T;
}

export async function fetchApiData<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const payload = await fetchJson<ApiResponse<T>>(input, init);
  if (payload.code !== 0) {
    throw new ApiError(payload.message);
  }
  return payload.data;
}

