const BASE = import.meta.env.VITE_API_BASE ?? '/api';

async function call(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}/${path}`, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  // Read the body as text first, so a non-JSON answer (PHP warning, HTML page) is shown instead of hidden.
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* not JSON */ }
  if (data === null) {
    const peek = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
    throw new Error(`The server did not return JSON (HTTP ${res.status}): ${peek || 'empty response'}`);
  }
  if (!res.ok) throw new Error(data?.error || `Something went wrong (HTTP ${res.status}).`);
  return data;
}

const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); });
  return p.toString();
};

export const api = {
  me: () => call('auth.php?action=me'),
  login: (b) => call('auth.php?action=login', { method: 'POST', body: b }),
  register: (b) => call('auth.php?action=register', { method: 'POST', body: b }),
  logout: () => call('auth.php?action=logout', { method: 'POST' }),

  companies: (o) => call(`companies.php?${qs(o)}`),
  saveCompany: (id, b) => call(id ? `companies.php?id=${id}` : 'companies.php', { method: id ? 'PUT' : 'POST', body: b }),
  deleteCompany: (id) => call(`companies.php?id=${id}`, { method: 'DELETE' }),

  applications: (o) => call(`applications.php?${qs(o)}`),
  saveApplication: (id, b) => call(id ? `applications.php?id=${id}` : 'applications.php', { method: id ? 'PUT' : 'POST', body: b }),
  deleteApplication: (id) => call(`applications.php?id=${id}`, { method: 'DELETE' }),

  interviews: (appId) => call(`interviews.php?application_id=${appId}`),
  saveInterview: (appId, id, b) => call(id ? `interviews.php?id=${id}` : `interviews.php?application_id=${appId}`, { method: id ? 'PUT' : 'POST', body: b }),
  deleteInterview: (id) => call(`interviews.php?id=${id}`, { method: 'DELETE' }),

  summary: () => call('summary.php'),
};
