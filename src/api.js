const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getTimetable: () => request('/timetable'),
  analyzeDisruption: (message) =>
    request('/disruptions/analyze', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  recoverDisruption: (message, interpretation = null) =>
    request('/disruptions/recover', {
      method: 'POST',
      body: JSON.stringify({ message, interpretation }),
    }),
  validateTimetable: (entries, { checkAvailability = false, activeDisruptions = [] } = {}) =>
    request('/timetable/validate', {
      method: 'POST',
      body: JSON.stringify({ entries, checkAvailability, activeDisruptions }),
    }),
  applyRecovery: ({ proposedTimetable, changes, interpretation, rawInput }) =>
    request('/timetable/apply', {
      method: 'POST',
      body: JSON.stringify({ proposedTimetable, changes, interpretation, rawInput }),
    }),
  getHistory: () => request('/history'),
  undoLastChange: () =>
    request('/timetable/undo', {
      method: 'POST',
    }),
  resetDemo: () =>
    request('/timetable/reset', {
      method: 'POST',
    }),
  getNotifications: () => request('/notifications'),
  generateNotifications: (payload = {}) =>
    request('/notifications/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
