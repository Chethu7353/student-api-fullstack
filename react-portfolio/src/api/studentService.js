const API_BASE = import.meta.env.VITE_API_URL || '';

function getAuthHeaders(token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseResponse(res) {
  if (res.status === 204) {
    return { success: true };
  }
  const data = await res.json().catch(() => ({
    success: false,
    message: `Request failed with status ${res.status}`
  }));
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return parseResponse(res);
}

export async function getAllStudents({ page = 1, limit = 10, search = '', sort = '-enrolledAt' } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort
  });
  if (search.trim()) {
    params.set('search', search.trim());
  }
  const res = await fetch(`${API_BASE}/api/students?${params.toString()}`);
  return parseResponse(res);
}

export async function createStudent(data) {
  const res = await fetch(`${API_BASE}/api/students`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  return parseResponse(res);
}

export async function updateStudent(id, data, token) {
  const res = await fetch(`${API_BASE}/api/students/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(token),
    body: JSON.stringify(data)
  });
  return parseResponse(res);
}

export async function patchStudent(id, data, token) {
  const res = await fetch(`${API_BASE}/api/students/${id}`, {
    method: 'PATCH',
    headers: getAuthHeaders(token),
    body: JSON.stringify(data)
  });
  return parseResponse(res);
}

export async function deleteStudent(id, token) {
  const res = await fetch(`${API_BASE}/api/students/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(token)
  });
  return parseResponse(res);
}

export async function registerUser(payload) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  });
  return parseResponse(res);
}

export async function loginUser(credentials) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(credentials)
  });
  return parseResponse(res);
}

export async function refreshAuthToken(refreshToken) {
  const res = await fetch(`${API_BASE}/api/auth/refresh`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ refreshToken })
  });
  return parseResponse(res);
}
