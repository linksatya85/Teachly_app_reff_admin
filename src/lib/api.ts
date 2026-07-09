const API_PORT = '3001';

/**
 * Fetch wrapper that routes requests to the FastAPI backend (port 3001)
 * via the gateway's XTransformPort query parameter.
 */
export function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  let url: string;

  if (typeof input === 'string') {
    url = input;
  } else if (input instanceof URL) {
    url = input.pathname + input.search;
  } else {
    url = input.url;
  }

  // Append XTransformPort to query string
  const separator = url.includes('?') ? '&' : '?';
  url = `${url}${separator}XTransformPort=${API_PORT}`;

  return fetch(url, {
    ...init,
    credentials: 'include', // Send cookies for session auth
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