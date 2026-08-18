const BASE_URL = 'https://trackfolio-backend-k2qq.onrender.com';

// const BASE_URL = 'http://localhost:5000';

// Generic request helper - attaches Authorization header if a token exists
async function request(path, options = {}) {
  const token = localStorage.getItem('trackfolio_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  return data;
}

export const api = {
  // Auth
  signup: (payload) => request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  // Drives
  getDrives: () => request('/drives'),
  createDrive: (payload) => request('/drives', { method: 'POST', body: JSON.stringify(payload) }),
  updateDrive: (id, payload) => request(`/drives/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteDrive: (id) => request(`/drives/${id}`, { method: 'DELETE' }),

  // Notes
  getNotes: (driveId) => request(`/drives/${driveId}/notes`),
  addNote: (driveId, payload) => request(`/drives/${driveId}/notes`, { method: 'POST', body: JSON.stringify(payload) }),

  // Checklist
  getChecklist: (driveId) => request(`/drives/${driveId}/checklist`),
  addChecklistItem: (driveId, payload) => request(`/drives/${driveId}/checklist`, { method: 'POST', body: JSON.stringify(payload) }),
  updateChecklistItem: (driveId, itemId, payload) =>
    request(`/drives/${driveId}/checklist/${itemId}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // JD
  getJD: (driveId) => request(`/drives/${driveId}/jd`),
  uploadJD: (driveId, payload) => request(`/drives/${driveId}/jd`, { method: 'POST', body: JSON.stringify(payload) }),

  // Skills
  getSkills: () => request('/skills'),
  addSkill: (payload) => request('/skills', { method: 'POST', body: JSON.stringify(payload) }),

  // AI Guidance
  getAIGuidance: (driveId) => request(`/drives/${driveId}/ai-guidance`, { method: 'POST' }),

  // Roadmap
  getRoadmap: (driveId) => request(`/drives/${driveId}/roadmap`),
  generateRoadmap: (driveId) => request(`/drives/${driveId}/roadmap/generate`, { method: 'POST' }),
  toggleRoadmapTask: (driveId, taskId, isDone) =>
    request(`/drives/${driveId}/roadmap/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify({ is_done: isDone }),
    }),

  // Learning Resources
  getResources: (skill) => request(`/resources?skill=${encodeURIComponent(skill)}`),
};