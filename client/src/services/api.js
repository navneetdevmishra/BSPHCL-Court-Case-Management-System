import axios from 'axios';

const TOKEN_STORAGE_KEY = 'bsphcl_ccms_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isLoginEndpoint = error?.config?.url?.includes('/auth/login');
    if (status === 401 && !isLoginEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = 'An unexpected error occurred') {
  return error?.response?.data?.message || error?.message || fallback;
}

// Health
export async function getHealth() {
  const { data } = await api.get('/health');
  return data;
}

// Auth
export async function loginRequest(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data.user;
}

// Dashboard
export async function getDashboard() {
  const { data } = await api.get('/dashboard');
  return data;
}

// Master Data (Courts & Categories)
export async function getMasterItems(includeInactive = false) {
  const { data } = await api.get('/master', {
    params: includeInactive ? { includeInactive: 'true' } : {},
  });
  return data;
}

export async function createMasterItem(payload) {
  const { data } = await api.post('/master', payload);
  return data.item;
}

export async function updateMasterItem(id, payload) {
  const { data } = await api.put(`/master/${id}`, payload);
  return data.item;
}

export async function toggleMasterItemStatus(id, isActive) {
  const { data } = await api.patch(`/master/${id}/status`, { isActive });
  return data.item;
}

// Cases
export async function getCases(params = {}) {
  const { data } = await api.get('/cases', { params });
  return data.cases;
}

export async function getCaseById(id) {
  const { data } = await api.get(`/cases/${id}`);
  return data.case;
}

export async function createCase(payload) {
  const { data } = await api.post('/cases', payload);
  return data.case;
}

export async function updateCase(id, payload) {
  const { data } = await api.put(`/cases/${id}`, payload);
  return data.case;
}

export async function deleteCase(id) {
  const { data } = await api.delete(`/cases/${id}`);
  return data;
}

export async function addHearing(caseId, payload) {
  const { data } = await api.post(`/cases/${caseId}/hearings`, payload);
  return data.case;
}

export async function uploadCaseDocument(caseId, { file, fileName, docType, fileUrl }) {
  if (file) {
    const formData = new FormData();
    formData.append('pdfFile', file);
    if (fileName) formData.append('fileName', fileName);
    if (docType) formData.append('docType', docType);
    const { data } = await api.post(`/cases/${caseId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.case;
  }
  const { data } = await api.post(`/cases/${caseId}/documents`, { fileName, docType, fileUrl });
  return data.case;
}

export async function getPendingDocuments(status = 'All') {
  const { data } = await api.get('/cases/documents/pending', { params: { status } });
  return data.documents;
}

export async function reviewCaseDocument(caseId, docId, payload) {
  const { data } = await api.patch(`/cases/${caseId}/documents/${docId}/review`, payload);
  return data.case;
}

// Lawyers
export async function getLawyers(params = {}) {
  const { data } = await api.get('/lawyers', { params });
  return data.lawyers;
}

export async function createLawyer(payload) {
  const { data } = await api.post('/lawyers', payload);
  return data.lawyer;
}

export async function updateLawyer(id, payload) {
  const { data } = await api.put(`/lawyers/${id}`, payload);
  return data.lawyer;
}

export async function toggleLawyerStatus(id, isActive) {
  const { data } = await api.patch(`/lawyers/${id}/status`, { isActive });
  return data.lawyer;
}

// Case Requests (User intake -> Admin approval)
export async function getCaseRequests(params = {}) {
  const { data } = await api.get('/case-requests', { params });
  return data.requests;
}

export async function submitCaseRequest(payload) {
  const { data } = await api.post('/case-requests', payload);
  return data.request;
}

export async function reviewCaseRequest(id, payload) {
  const { data } = await api.patch(`/case-requests/${id}/review`, payload);
  return data;
}

// Super Admin User & Audit Management
export async function getAdminUsers(params = {}) {
  const { data } = await api.get('/admin/users', { params });
  return data.users;
}

export async function createAdminUser(payload) {
  const { data } = await api.post('/admin/users', payload);
  return data.user;
}

export async function updateAdminUser(id, payload) {
  const { data } = await api.put(`/admin/users/${id}`, payload);
  return data.user;
}

export async function toggleAdminUserStatus(id, isActive) {
  const { data } = await api.patch(`/admin/users/${id}/status`, { isActive });
  return data.user;
}

export async function getAuditLogs(params = {}) {
  const { data } = await api.get('/admin/audit-logs', { params });
  return data.logs;
}

export default api;
