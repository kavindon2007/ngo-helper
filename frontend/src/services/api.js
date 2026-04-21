import axios from 'axios'
import { apiBaseUrl } from '@/lib/config'
import { auth } from './firebase'

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30000,
})

// Attach Firebase ID token to every request
api.interceptors.request.use(async config => {
  const user = auth.currentUser
  if (user) {
    const token = await user.getIdToken()
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response error handler
api.interceptors.response.use(
  res => res.data,
  err => {
    const message = err.response?.data?.detail || err.message || 'Request failed'
    return Promise.reject(new Error(message))
  }
)

// AI endpoints
export const aiService = {
  chat: (message, context = {}) => api.post('/api/ai/chat', { message, context }),
  recommendations: (zoneId) => api.get(`/api/ai/recommendations/${zoneId}`),
  searchMemory: (query) => api.post('/api/ai/memory/search', { query }),
  storeMemory: (data) => api.post('/api/ai/memory/store', data),
  parseReport: (reportId) => api.post(`/api/ai/parse-report/${reportId}`),
  generateSummary: (zoneId) => api.post(`/api/ai/summary/${zoneId}`),
}

// Analytics endpoints  
export const analyticsService = {
  getOverview: () => api.get('/api/analytics/overview'),
  getVolunteerStats: (days = 30) => api.get(`/api/analytics/volunteers?days=${days}`),
  getZoneStats: () => api.get('/api/analytics/zones'),
  getResourceFlow: (days = 30) => api.get(`/api/analytics/resources?days=${days}`),
  getAlertTimeline: (days = 7) => api.get(`/api/analytics/alerts?days=${days}`),
  triggerBurnoutCheck: () => api.post('/api/analytics/trigger-burnout-check'),
  triggerDataGaps: () => api.post('/api/analytics/trigger-data-gaps'),
}

// Zone/volunteer/report endpoints (mirror Firestore via backend)
export const backendZonesService = {
  getAll: () => api.get('/api/zones'),
  getUnserved: () => api.get('/api/zones/unserved'),
  get: (id) => api.get(`/api/zones/${id}`),
  create: (data) => api.post('/api/zones', data),
  update: (id, data) => api.put(`/api/zones/${id}`, data),
  delete: (id) => api.delete(`/api/zones/${id}`),
  close: (id) => api.post(`/api/zones/${id}/close`),
  checkDeduplication: (id) => api.get(`/api/zones/${id}/deduplication-check`),
}

export const backendDemoService = {
  reset: () => api.post('/api/demo/reset'),
  simulateCrisis: (scenario) => api.post('/api/demo/simulate-crisis', { scenario }),
}

export const backendVolunteersService = {
  getBurnout: (id) => api.get(`/api/volunteers/${id}/burnout`),
}

export const backendReportsService = {
  getAll: () => api.get('/api/reports'),
  analyse: (id) => api.post(`/api/reports/${id}/analyse`),
  uploadVoiceReport: (formData) => api.post('/api/reports/voice', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
}

export const coreService = {
  health: () => api.get('/api/health'),
  getMapsKey: () => api.get('/api/config/maps-key'),
}

export default api
