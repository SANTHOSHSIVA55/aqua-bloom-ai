import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  alertsApi,
  analyticsApi,
  datasetsApi,
  forecastApi,
  pondsApi,
  predictionApi,
  simulationApi,
  systemApi,
  telemetryApi,
} from '../api'

export const queryKeys = {
  ponds: ['ponds'],
  pond: (id) => ['ponds', id],
  telemetry: (pondId, limit) => ['telemetry', pondId, limit],
  predictions: ['predictions'],
  forecast: ['forecast'],
  alerts: ['alerts'],
  unread: ['alerts', 'unread'],
  kpis: ['analytics', 'kpis'],
  monthly: ['analytics', 'monthly'],
  seasonal: ['analytics', 'seasonal'],
  correlations: ['analytics', 'correlations'],
  recentAlerts: ['analytics', 'recent-alerts'],
  datasets: ['datasets'],
  dataset: (id) => ['datasets', id],
  mapLocations: ['datasets', 'map-locations'],
  globalAnalytics: ['datasets', 'global-analytics'],
  health: ['system', 'health'],
}

export function usePonds() {
  return useQuery({ queryKey: queryKeys.ponds, queryFn: pondsApi.list })
}

export function usePond(pondId) {
  return useQuery({
    queryKey: queryKeys.pond(pondId),
    queryFn: () => pondsApi.get(pondId),
    enabled: Boolean(pondId),
  })
}

export function useTelemetry(pondId, limit = 100) {
  return useQuery({
    queryKey: queryKeys.telemetry(pondId, limit),
    queryFn: () => telemetryApi.stream(pondId, { limit }),
    enabled: Boolean(pondId),
    refetchInterval: 30_000,
  })
}

export function useAlerts(params = {}) {
  return useQuery({
    queryKey: [queryKeys.alerts, params],
    queryFn: () => alertsApi.list(params),
    refetchInterval: 30_000,
  })
}

export function useUnreadCount() {
  return useQuery({
    queryKey: queryKeys.unread,
    queryFn: alertsApi.unreadCount,
    refetchInterval: 30_000,
  })
}

export function useKpis() {
  return useQuery({ queryKey: queryKeys.kpis, queryFn: analyticsApi.kpis })
}

export function useMonthly(months = 12) {
  return useQuery({
    queryKey: queryKeys.monthly,
    queryFn: () => analyticsApi.monthly(months),
  })
}

export function useSeasonal() {
  return useQuery({ queryKey: queryKeys.seasonal, queryFn: analyticsApi.seasonal })
}

export function useCorrelations() {
  return useQuery({ queryKey: queryKeys.correlations, queryFn: analyticsApi.correlations })
}

export function useRecentAlerts(limit = 5) {
  return useQuery({
    queryKey: queryKeys.recentAlerts,
    queryFn: () => analyticsApi.recentAlerts(limit),
  })
}

export function useHealth() {
  return useQuery({ queryKey: queryKeys.health, queryFn: systemApi.health, staleTime: 60_000 })
}

export function useDatasets() {
  return useQuery({ queryKey: queryKeys.datasets, queryFn: datasetsApi.list })
}

export function useDataset(datasetId) {
  return useQuery({
    queryKey: queryKeys.dataset(datasetId),
    queryFn: () => datasetsApi.get(datasetId),
    enabled: Boolean(datasetId),
  })
}

export function useMapLocations() {
  return useQuery({ queryKey: queryKeys.mapLocations, queryFn: datasetsApi.mapLocations })
}

export function useGlobalAnalytics() {
  return useQuery({ queryKey: queryKeys.globalAnalytics, queryFn: datasetsApi.globalAnalytics })
}

export function usePatchAlert() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }) => alertsApi.patch(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.alerts })
      qc.invalidateQueries({ queryKey: queryKeys.unread })
      qc.invalidateQueries({ queryKey: queryKeys.kpis })
      qc.invalidateQueries({ queryKey: queryKeys.recentAlerts })
    },
  })
}

export function useDeleteAlert() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => alertsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.alerts })
      qc.invalidateQueries({ queryKey: queryKeys.unread })
    },
  })
}

export function useCreateForecast() {
  return useMutation({
    mutationFn: (payload) => forecastApi.create(payload),
  })
}

export function useRunSimulation() {
  return useMutation({
    mutationFn: (payload) => simulationApi.run(payload),
  })
}

export function useWhatIfSimulation() {
  return useMutation({
    mutationFn: ({ base, scenario }) => simulationApi.whatIf(base, scenario),
  })
}

export function usePredict() {
  return useMutation({
    mutationFn: (payload) => predictionApi.predict(payload),
  })
}
