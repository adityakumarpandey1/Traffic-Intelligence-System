import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

// Attach JWT token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
}

export const trafficAPI = {
  getLive: (params) => api.get('/traffic', { params }),
  getHeatmap: () => api.get('/traffic/heatmap'),
  getSummary: () => api.get('/traffic/stats/summary'),
  getSegmentHistory: (id, hours) => api.get(`/traffic/segments/${id}/history`, { params: { hours } }),
  getIncidents: () => api.get('/traffic/incidents'),
}

export const predictionAPI = {
  getForSegment: (segmentId, horizon) => api.post('/predictions/generate', { segmentIds: [segmentId], horizon }),
  getAccuracy: () => api.get('/predictions/accuracy'),
}

export const routeAPI = {
  optimize: (data) => api.post('/routes/optimize', data),
  getAlternatives: (data) => api.post('/routes/alternatives', data),
  getCongestionMap: () => api.get('/routes/congestion-map'),
}

export const alertAPI = {
  getActive: () => api.get('/alerts/active'),
  getAll: (params) => api.get('/alerts', { params }),
}

export const analyticsAPI = {
  getTrends: (params) => api.get('/analytics/congestion-trends', { params }),
  getPeakHours: () => api.get('/analytics/peak-hours'),
  getSegmentPerformance: () => api.get('/analytics/segment-performance'),
}

export default api
