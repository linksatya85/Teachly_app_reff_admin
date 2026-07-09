const API_BASE = 'http://localhost:3001';

/**
 * Fetch wrapper that calls FastAPI backend directly on port 3001.
 */
export function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  let path: string;

  if (typeof input === 'string') {
    path = input;
  } else if (input instanceof URL) {
    path = input.pathname + input.search;
  } else {
    path = input.url;
  }

  // Strip any existing origin to get just the path
  if (path.startsWith('http')) {
    const urlObj = new URL(path);
    path = urlObj.pathname + urlObj.search;
  }

  const url = `${API_BASE}${path}`;

  return fetch(url, {
    ...init,
    credentials: 'include',
  });
}

/**
 * Convenience: GET request
 */
export async function apiGet(path: string): Promise<Response> {
  return apiFetch(path);
}

/**
 * Convenience: POST request with JSON body
 */
export async function apiPost(path: string, body?: unknown): Promise<Response> {
  return apiFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience: PUT request with JSON body
 */
export async function apiPut(path: string, body?: unknown): Promise<Response> {
  return apiFetch(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience: DELETE request
 */
export async function apiDelete(path: string): Promise<Response> {
  return apiFetch(path, { method: 'DELETE' });
}
