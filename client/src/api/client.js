const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
export class ApiError extends Error {
  constructor(message, status, code) { super(message); this.name = 'ApiError'; this.status = status; this.code = code; }
}
export async function api(path, { method = 'GET', body, token = localStorage.getItem('releasewatch_token'), signal } = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, { method, signal, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  } catch (error) { if (error.name === 'AbortError') throw error; throw new ApiError('Unable to reach ReleaseWatch API. Check the server and API URL.', 0, 'NETWORK_ERROR'); }
  let payload;
  try { payload = await response.json(); } catch { payload = {}; }
  if (!response.ok || payload.success === false) {
    if (response.status === 401) window.dispatchEvent(new Event('releasewatch:unauthorized'));
    const error = new ApiError(payload.error?.message || `Request failed (${response.status})`, response.status, payload.error?.code);
    error.details = payload.error?.details;
    throw error;
  }
  return payload;
}
