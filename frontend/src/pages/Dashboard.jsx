import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart, Area, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import RiskGauge from '../components/charts/RiskGauge'
import PondSelector from '../components/dashboard/PondSelector'
import DataModeSelector from '../components/datasets/DataModeSelector'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import EmptyState from '../components/ui/EmptyState'
import { usePonds, useTelemetry, useRecentAlerts } from '../hooks/queries'
import { paramHealth, riskLevel, riskStyle } from '../utils/risk'
import { formatHourLabel, formatNumber, formatRelative } from '../utils/format'

const METRIC_DEFS = [
  { key: 'temperature', label: 'Temperature', icon: '🌡️', unit: '°C', decimals: 1, status: (v) => (v > 30 ? 'critical' : v >= 28 ? 'warning' : 'good') },
  { key: 'ph', label: 'pH Level', icon: '⚗️', unit: '', decimals: 2, status: (v) => (v < 6.5 || v > 9 ? 'critical' : v < 6.8 || v > 8.3 ? 'warning' : 'good') },
  { key: 'do', label: 'Dissolved O₂', icon: '💧', unit: 'mg/L', decimals: 1, status: (v) => (v < 5 ? 'critical' : v < 6 ? 'warning' : 'good') },
  { key: 'nitrate', label: 'Nitrate', icon: '🧪', unit: 'mg/L', decimals: 2, status: (v) => (v > 2.5 ? 'warning' : 'good') },
  { key: 'phosphate', label: 'Phosphate', icon: '⚡', unit: 'mg/L', decimals: 3, status: (v) => (v > 0.4 ? 'warning' : 'good') },
  { key: 'turbidity', label: 'Turbidity', icon: '👁️', unit: 'NTU', decimals: 1, status: (v) => (v > 20 ? 'warning' : 'good') },
  { key: 'salinity', label: 'Salinity', icon: '🌊', unit: '‰', decimals: 1, status: () => 'good' },
]

const chartOptions = [
  { key: 'temperature', label: 'Temp', color: '#ff8a00' },
  { key: 'ph', label: 'pH', color: '#3b82f6' },
  { key: 'do', label: 'DO', color: '#ffffff' },
  { key: 'nitrate', label: 'Nitrate', color: '#E50914' },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#181818] p-3 rounded border border-[#2f2f2f] shadow-2xl">
      <p className="text-white font-bold mb-2 text-xs">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <p className="text-[#808080] font-medium text-[10px]">
            {p.name}: <span className="font-bold text-white ml-1">{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</span>
          </p>
        </div>
      ))}
    </div>
  )
}

const ALERT_LEVEL_MAP = {
  critical: { level: 'high', icon: '🚨' },
  high: { level: 'high', icon: '🚨' },
  medium: { level: 'medium', icon: '⚠️' },
  low: { level: 'low', icon: '✅' },
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [pondId, setPondId] = useState(null)
  const [selectedChart, setSelectedChart] = useState('temperature')
  const [dataMode, setDataMode] = useState('global_research')

  const { data: ponds, isLoading: pondsLoading, isError: pondsError, error: pondsErr, refetch: refetchPonds } = usePonds()
  const activePondId = pondId ?? ponds?.[0]?.id ?? null
  const { data: telemetry, isLoading: telemetryLoading, isError: telemetryError, error: telemetryErr, refetch: refetchTelemetry } = useTelemetry(activePondId, 100)
  const { data: recentAlerts, isLoading: alertsLoading, isError: alertsError } = useRecentAlerts(5)

  const activePond = ponds?.find((p) => p.id === activePondId) || null
  const isResearch = activePond?.data_type === 'public_research'
  const bloomRisk = isResearch ? null : (activePond?.bloom_probability ?? 0)
  const bloomLevel = riskLevel(bloomRisk ?? 0)
  const bloomStyle = riskStyle(bloomLevel)

  const chartData = useMemo(() => {
    if (!telemetry?.readings?.length) return []
    return [...telemetry.readings]
      .reverse()
      .map((r) => ({ ...r, time: formatHourLabel(r.timestamp) }))
  }, [telemetry])

  const latest = chartData[chartData.length - 1] || null
  const latestParams = useMemo(() => {
    if (!latest?.parameters?.length) return {}
    return Object.fromEntries(latest.parameters.map((p) => [p.parameter, p]))
  }, [latest])

  const trends = useMemo(() => {
    const out = {}
    if (chartData.length >= 2) {
      const first = chartData[0]
      const last = chartData[chartData.length - 1]
      METRIC_DEFS.forEach(({ key }) => {
        const base = Math.abs(first[key])
        if (base === 0 || base == null) {
          out[key] = 0
          return
        }
        const change = ((last[key] - first[key]) / base) * 100
        out[key] = Math.max(-99, Math.min(99, Number(change.toFixed(1))))
      })
    }
    return out
  }, [chartData])

  const metrics = METRIC_DEFS.map((def) => {
    const value = latest ? latest[def.key] : null
    return {
      ...def,
      value: value === null || value === undefined ? null : value.toFixed(def.decimals),
      status: value === null ? 'good' : def.status(value),
      trend: trends[def.key] ?? null,
      unit: isResearch && latestParams[def.key]?.unit ? latestParams[def.key].unit : def.unit,
    }
  })

  const radarData = latest
    ? METRIC_DEFS.filter((def) => (isResearch ? latestParams[def.key] : true)).map((def) => ({
        metric: def.label,
        value: latest[def.key] == null ? 0 : paramHealth({ key: def.key, value: latest[def.key] }),
      }))
    : []

  const selected = chartOptions.find((c) => c.key === selectedChart)

  const streamEvents = (recentAlerts || []).map((alert) => {
    const cfg = ALERT_LEVEL_MAP[alert.level] || { level: 'low', icon: 'ℹ️' }
    return {
      level: cfg.level,
      icon: cfg.icon,
      msg: alert.message,
      time: formatRelative(alert.created_at),
      pond: alert.pond_id,
    }
  })

  if (pondsLoading) return <PageFrame><Loading label="Loading mission control..." /></PageFrame>
  if (pondsError) return <PageFrame><ErrorState message={pondsErr.message} onRetry={refetchPonds} /></PageFrame>

  return (
    <div className="p-4 sm:p-8 md:p-12 max-w-[1600px] mx-auto space-y-8 sm:space-y-10 pt-24 font-sans bg-[#141414]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#2f2f2f] pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Mission Control</h1>
          <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">Live Telemetry · ML Risk · Alert Network</p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <DataModeSelector value={dataMode} onChange={setDataMode} />
          {ponds?.length > 0 && <PondSelector value={activePondId} onChange={setPondId} />}
        </div>
      </div>

      {dataMode === 'live_sensors' && (
        <div className="flex items-center gap-3 bg-black/40 border border-[#2f2f2f] rounded p-4">
          <span className="text-2xl">📡</span>
          <div>
            <p className="text-xs font-extrabold text-white uppercase tracking-wider">No live sensors connected</p>
            <p className="text-[10px] text-slate-400 mt-1 font-medium">
              The ponds below are demo/simulated telemetry. Connect real sensor streams to see live data here.
            </p>
          </div>
        </div>
      )}

      {!activePond && ponds?.length === 0 ? (
        <EmptyState icon="📡" title="No ponds connected" message="Create a pond or connect sensor telemetry to begin monitoring." />
      ) : !latest ? (
        <EmptyState
          icon="📡"
          title="No observations recorded"
          message={isResearch
            ? 'This research pond has no timestamped observations in its dataset.'
            : 'This pond has no sensor readings yet. Ingest telemetry via POST /sensor-data.'}
        />
      ) : (
        <>
          {/* Netflix Billboard Style Banner */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-lg overflow-hidden p-6 sm:p-8 md:p-12 bg-gradient-to-r from-black via-black/80 to-transparent border border-[#2f2f2f] shadow-2xl min-h-[220px] flex flex-col justify-center"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_right,_#2b0305_0%,_transparent_60%)] opacity-35 pointer-events-none" />

            <div className="relative z-10 space-y-4 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="w-4 h-5.5 bg-[#E50914] text-white font-black text-center text-xs flex items-center justify-center rounded-sm leading-none">A</span>
                <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Active Site Monitor</span>
              </div>

              <h1 className="text-[clamp(1.8rem,4vw,3rem)] font-black text-white uppercase tracking-tighter filter drop-shadow-md leading-none">
                {activePond.name}:{' '}
                <span className={isResearch ? 'text-yellow-400' : bloomStyle.text}>
                  {isResearch ? 'Historical Observations' : 'Bloom Matrix'}
                </span>
              </h1>

              <p className="text-slate-300 text-xs sm:text-sm md:text-base leading-relaxed max-w-xl font-medium">
                {isResearch ? (
                  <>
                    Historical research observations from{' '}
                    <span className="text-white font-bold">{activePond.dataset_name || 'a public dataset'}</span>{' '}
                    at {activePond.location || 'a research site'}. Shown exactly as recorded in the published
                    dataset — no live bloom risk is computed for historical data.
                  </>
                ) : (
                  <>
                    Live telemetry stream from {activePond.location || 'deployed'} sensor arrays. Risk score{' '}
                    {bloomRisk}% ({bloomStyle.label}) computed from real model inference.
                  </>
                )}
              </p>

              <div className="flex flex-row flex-wrap gap-3 pt-2">
                <button
                  onClick={() => navigate('/simulation')}
                  className="px-5 sm:px-6 py-2 bg-white hover:bg-white/80 text-black font-extrabold text-[10px] sm:text-xs rounded uppercase tracking-wider flex items-center gap-2 transition-transform hover:scale-105 min-h-[44px]"
                >
                  ▶ Launch Digital Twin
                </button>
                <button
                  onClick={() => navigate('/prediction')}
                  className="px-5 sm:px-6 py-2 bg-[#5a5a5a]/70 hover:bg-[#5a5a5a]/50 text-white font-extrabold text-[10px] sm:text-xs rounded uppercase tracking-wider flex items-center gap-2 transition-transform hover:scale-105 min-h-[44px]"
                >
                  🧠 AI Diagnostic
                </button>
              </div>
            </div>
          </motion.div>

          {/* Netflix Horizontal Row Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-l-4 border-[#E50914] pl-4">
              <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white">
                {isResearch ? 'Historical Observation Streams' : 'Live Telemetry Streams'}
              </h2>
              <span className="text-[10px] font-bold text-[#808080] uppercase">Scroll Row →</span>
            </div>

            <div className="netflix-row">
              {metrics.map((m, i) => (
                <motion.div
                  key={m.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className={`flex-shrink-0 w-[180px] sm:w-[200px] glass-card p-4 sm:p-5 cursor-pointer hover:scale-105 hover:border-[#E50914]/50 transition-all duration-300 ${
                    m.status === 'critical' ? 'border-[#E50914]/60 shadow-[0_0_15px_rgba(229,9,20,0.2)] bg-[#E50914]/5'
                    : m.status === 'warning' ? 'border-[#ff8a00]/60 shadow-[0_0_15px_rgba(255,138,0,0.2)] bg-[#ff8a00]/5'
                    : 'border-[#2f2f2f]'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3 sm:mb-4">
                    <span className="text-xl sm:text-2xl">{m.icon}</span>
                    {m.trend !== null && (
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        m.trend > 0 ? 'bg-white/10 text-white' : 'bg-[#E50914]/20 text-[#E50914]'
                      }`}>
                        {m.trend > 0 ? '+' : ''}{m.trend}%
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-[#808080] text-[9px] sm:text-[10px] font-bold uppercase tracking-wider mb-1">{m.label}</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl sm:text-2xl font-black text-white tracking-tighter">{m.value ?? '—'}</span>
                      <span className="text-[10px] sm:text-xs font-bold text-slate-500">{m.unit}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
            {/* Threat Level Panel */}
            <motion.div
              className="md:col-span-5 lg:col-span-4 glass-card p-6 sm:p-8 flex flex-col items-center justify-center relative overflow-hidden"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <div className="absolute top-0 right-0 p-6 opacity-5">
                <span className="text-9xl font-black italic">{bloomRisk}</span>
              </div>

              <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase absolute top-6 sm:top-8 left-6 sm:left-8 border-l-3 border-[#E50914] pl-3">
                {isResearch ? 'Risk Assessment' : 'Threat Level'}
              </h2>

              {isResearch ? (
                <div className="flex flex-col items-center justify-center gap-4 py-8">
                  <div className="w-[220px] h-[220px] rounded-full border-4 border-dashed border-yellow-500/40 flex flex-col items-center justify-center text-center bg-yellow-500/5">
                    <span className="text-4xl mb-2">🕰️</span>
                    <p className="text-[10px] font-extrabold text-yellow-400 uppercase tracking-widest px-6">
                      Historical Data
                    </p>
                    <p className="text-[9px] text-slate-400 font-medium mt-1 px-6">
                      No live bloom score — this pond's record is static research data
                    </p>
                  </div>
                  <div className="mt-2 px-5 py-3 rounded border border-yellow-500/40 bg-yellow-500/10 w-full text-center">
                    <p className="font-extrabold text-xs sm:text-sm tracking-widest uppercase text-yellow-300">
                      Not risk-scored
                    </p>
                    <p className="text-[10px] mt-1 font-bold text-slate-400">
                      Charts below show observations exactly as recorded in the source dataset.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-8 scale-100 w-full flex items-center justify-center">
                    <RiskGauge probability={bloomRisk} size={220} />
                  </div>

                  <div className={`mt-6 px-5 py-3 rounded border w-full text-center shadow-lg transition-all ${bloomStyle.border} ${bloomStyle.bg}`}>
                    <p className={`font-extrabold text-xs sm:text-sm tracking-widest uppercase ${bloomStyle.text}`}>
                      {bloomStyle.label}
                    </p>
                    <p className="text-[10px] mt-1 font-bold opacity-80">
                      {bloomLevel === 'low' ? 'No immediate action required'
                        : bloomLevel === 'medium' ? 'Increase aeration suggested'
                        : 'Activate mitigation protocol'}
                    </p>
                  </div>
                </>
              )}
            </motion.div>

            {/* Telemetry History Chart */}
            <motion.div
              className="md:col-span-7 lg:col-span-8 glass-card p-6 sm:p-8 flex flex-col"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">
                    Telemetry History
                  </h2>
                  <p className="text-[10px] text-[#808080] font-medium mt-1">
                    {isResearch
                      ? `Historical observation record · ${formatNumber(telemetry?.total ?? 0)} observations available`
                      : `Recent sensor datalog · ${telemetry?.total ?? 0} points available`}
                  </p>
                </div>
                <div className="flex gap-1 bg-black p-1 rounded border border-[#2f2f2f] flex-wrap w-fit">
                  {chartOptions.map((c) => (
                    <button
                      key={c.key}
                      onClick={() => setSelectedChart(c.key)}
                      className={`px-3 py-1.5 rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all min-h-[32px] ${
                        selectedChart === c.key ? 'bg-[#E50914] text-white shadow-md' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {telemetryLoading ? (
                <Loading label="Streaming telemetry..." />
              ) : telemetryError ? (
                <ErrorState message={telemetryErr.message} onRetry={refetchTelemetry} compact />
              ) : (
                <div className="flex-1 w-full h-[250px] sm:h-[300px] md:h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={selected.color} stopOpacity={0.4} />
                          <stop offset="100%" stopColor={selected.color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                      <XAxis dataKey="time" stroke="#555" tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} interval="preserveStartEnd" minTickGap={40} />
                      <YAxis stroke="#555" tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} cursor={{ stroke: selected.color, strokeWidth: 1.5, strokeDasharray: '3 3' }} />
                      <Area
                        type="monotone"
                        dataKey={selectedChart}
                        stroke={selected.color}
                        fill="url(#areaGrad)"
                        strokeWidth={2.5}
                        dot={{ r: 0 }}
                        activeDot={{ r: 4, fill: selected.color, stroke: '#fff', strokeWidth: 1.5 }}
                        name={selected.label}
                        animationDuration={500}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </motion.div>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
            {/* Radar Chart */}
            <motion.div
              className="md:col-span-5 glass-card p-6 sm:p-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase mb-6 border-l-3 border-[#E50914] pl-3">
                Multivariate Health
              </h2>
              <div className="h-[280px]">
                {latest ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                      <PolarGrid stroke="#222" />
                      <PolarAngleAxis dataKey="metric" tick={{ fill: '#808080', fontSize: 9, fontWeight: 700 }} />
                      <Radar
                        name="Current"
                        dataKey="value"
                        stroke="#E50914"
                        fill="#E50914"
                        fillOpacity={0.15}
                        strokeWidth={2}
                        activeDot={{ r: 4, fill: '#fff' }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-slate-500 text-xs">No telemetry to render.</p>
                )}
              </div>
            </motion.div>

            {/* Live Event Stream */}
            <motion.div
              className="md:col-span-7 glass-card p-6 sm:p-8 flex flex-col"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <div className="flex items-center gap-3 mb-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E50914] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E50914]"></span>
                </span>
                <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">
                  Event Stream
                </h2>
              </div>

              {alertsLoading ? (
                <Loading label="Fetching events..." compact />
              ) : streamEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <span className="text-4xl mb-3 opacity-50">🛡️</span>
                  <p className="text-[#808080] text-xs font-bold uppercase tracking-widest">No recent alert events</p>
                </div>
              ) : (
                <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                  {streamEvents.map((alert, i) => (
                    <motion.div
                      key={i}
                      className={`relative flex items-center gap-4 p-4 rounded border bg-black/40 transition-all hover:bg-black/60 ${
                        alert.level === 'high' ? 'border-[#E50914]/30 hover:shadow-[0_0_12px_rgba(229,9,20,0.15)]'
                        : alert.level === 'medium' ? 'border-[#ff8a00]/30 hover:shadow-[0_0_12px_rgba(255,138,0,0.15)]'
                        : 'border-white/5 hover:border-white/10'
                      }`}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + i * 0.08 }}
                    >
                      <div className={`w-10 h-10 rounded flex items-center justify-center text-lg shrink-0 ${
                        alert.level === 'high' ? 'bg-[#E50914]/15' : alert.level === 'medium' ? 'bg-[#ff8a00]/15' : 'bg-white/10'
                      }`}>
                        {alert.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-[13px] font-bold text-white leading-tight mb-1 truncate">{alert.msg}</p>
                        <p className="text-[9px] text-[#808080] font-bold uppercase tracking-wider">{alert.time}</p>
                      </div>

                      {alert.level === 'high' && (
                        <button
                          onClick={() => navigate('/alerts')}
                          className="hidden sm:block px-3 py-1.5 bg-[#E50914] hover:bg-[#ff0f1b] text-white text-[9px] font-extrabold rounded uppercase tracking-wider transition-colors min-h-[32px]"
                        >
                          Investigate
                        </button>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </div>
  )
}

function PageFrame({ children }) {
  return (
    <div className="p-4 sm:p-8 md:p-12 max-w-[1600px] mx-auto pt-24 font-sans bg-[#141414] min-h-screen">
      {children}
    </div>
  )
}
