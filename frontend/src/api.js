const apiUrl = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');

export async function api(path, { token, body, method = 'GET', signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${apiUrl}${path}`, {
    method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.errors?.join(' ') || result.message || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return result;
}
