import { api } from './client'

export const pondsApi = {
  list() {
    return api.get('/ponds/').then((res) => res.data)
  },
  get(pondId) {
    return api.get(`/ponds/${pondId}`).then((res) => res.data)
  },
  create(payload) {
    return api.post('/ponds/', payload).then((res) => res.data)
  },
  update(pondId, payload) {
    return api.patch(`/ponds/${pondId}`, payload).then((res) => res.data)
  },
  remove(pondId) {
    return api.delete(`/ponds/${pondId}`)
  },
}

export const telemetryApi = {
  stream(pondId, { limit = 100, offset = 0 } = {}) {
    return api
      .get('/sensor-data/stream', { params: { pond_id: pondId, limit, offset } })
      .then((res) => res.data)
  },
  latest(pondId) {
    return api.get('/sensor-data/latest', { params: { pond_id: pondId } }).then((res) => res.data)
  },
  log(payload) {
    return api.post('/sensor-data/', payload).then((res) => res.data)
  },
  logBatch(payload) {
    return api.post('/sensor-data/batch', payload).then((res) => res.data)
  },
}

export const predictionApi = {
  predict(payload) {
    return api.post('/predictions/', payload).then((res) => res.data)
  },
  history({ pondId, limit = 50, offset = 0 } = {}) {
    return api
      .get('/predictions/', { params: { pond_id: pondId, limit, offset } })
      .then((res) => res.data)
  },
}

export const forecastApi = {
  create(payload) {
    return api.post('/forecast/', payload).then((res) => res.data)
  },
  history({ pondId, limit = 20 } = {}) {
    return api
      .get('/forecast/history', { params: { pond_id: pondId, limit } })
      .then((res) => res.data)
  },
}

export const simulationApi = {
  run(payload) {
    return api.post('/simulation/', payload).then((res) => res.data)
  },
  whatIf(base, scenario) {
    return api.post('/simulation/whatif', { base, scenario }).then((res) => res.data)
  },
}

export const alertsApi = {
  list({ pondId, unreadOnly = false, resolvedOnly = false, limit = 200, offset = 0 } = {}) {
    return api
      .get('/alerts/', {
        params: {
          pond_id: pondId,
          unread_only: unreadOnly,
          resolved_only: resolvedOnly,
          limit,
          offset,
        },
      })
      .then((res) => res.data)
  },
  unreadCount() {
    return api.get('/alerts/unread-count').then((res) => res.data)
  },
  patch(alertId, payload) {
    return api.patch(`/alerts/${alertId}`, payload).then((res) => res.data)
  },
  remove(alertId) {
    return api.delete(`/alerts/${alertId}`)
  },
}

export const analyticsApi = {
  kpis() {
    return api.get('/analytics/kpis').then((res) => res.data)
  },
  monthly(months = 12) {
    return api.get('/analytics/monthly', { params: { months } }).then((res) => res.data)
  },
  seasonal() {
    return api.get('/analytics/seasonal').then((res) => res.data)
  },
  correlations(limit = 100) {
    return api.get('/analytics/correlations', { params: { limit } }).then((res) => res.data)
  },
  recentAlerts(limit = 5) {
    return api.get('/analytics/recent-alerts', { params: { limit } }).then((res) => res.data)
  },
}

export const datasetsApi = {
  list() {
    return api.get('/datasets/').then((res) => res.data)
  },
  get(datasetId) {
    return api.get(`/datasets/${datasetId}`).then((res) => res.data)
  },
  mapLocations() {
    return api.get('/datasets/map-locations').then((res) => res.data)
  },
  globalAnalytics() {
    return api.get('/datasets/global-analytics').then((res) => res.data)
  },
}

export const systemApi = {
  health() {
    return api.get('/health/').then((res) => res.data)
  },
}
