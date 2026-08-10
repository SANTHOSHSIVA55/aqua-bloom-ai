import React from 'react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import EmptyState from '../components/ui/EmptyState'
import { useKpis, useMonthly, useSeasonal, useCorrelations, useRecentAlerts, useGlobalAnalytics } from '../hooks/queries'
import { formatDateTime, formatNumber } from '../utils/format'

const LEVEL_BADGE = {
  low: { label: 'Nominal', cls: 'bg-white/10 text-white border-white/20' },
  medium: { label: 'Elevated', cls: 'bg-[#ff8a00]/10 text-[#ff8a00] border-[#ff8a00]/30' },
  high: { label: 'High Risk', cls: 'bg-[#E50914]/10 text-[#E50914] border-[#E50914]/30' },
  critical: { label: 'Critical', cls: 'bg-[#E50914]/10 text-[#E50914] border-[#E50914]/30' },
}

export default function Analytics() {
  const kpis = useKpis()
  const monthly = useMonthly(12)
  const seasonal = useSeasonal()
  const correlations = useCorrelations()
  const recentAlerts = useRecentAlerts(6)
  const global = useGlobalAnalytics()

  const kpiData = kpis.data

  const kpiCards = [
    { label: 'Total Predictions', value: kpiData?.total_predictions ?? null, sub: 'ML inferences stored', icon: '🧠', color: 'text-[#E50914]', bg: 'bg-[#E50914]/15', border: 'border-[#E50914]/20', glow: 'shadow-[0_0_15px_rgba(229,9,20,0.15)]' },
    { label: 'Avg Risk Score', value: kpiData ? `${kpiData.avg_bloom_probability}%` : null, sub: 'Across monitored ponds', icon: '📊', color: 'text-[#ff8a00]', bg: 'bg-[#ff8a00]/10', border: 'border-[#ff8a00]/20', glow: 'shadow-[0_0_15px_rgba(255,138,0,0.15)]' },
    { label: 'Active Alerts', value: kpiData?.active_alerts ?? null, sub: 'Unresolved incidents', icon: '🔔', color: 'text-white', bg: 'bg-white/5', border: 'border-white/10', glow: 'shadow-inner' },
    { label: 'Monitored Ponds', value: kpiData ? `${kpiData.monitored_ponds}/${kpiData.total_ponds}` : null, sub: 'Ponds with telemetry', icon: '🗺️', color: 'text-white', bg: 'bg-white/5', border: 'border-white/10', glow: 'shadow-inner' },
  ]

  const hasError = kpis.isError || monthly.isError || seasonal.isError || correlations.isError
  const anyLoading = kpis.isLoading || monthly.isLoading || seasonal.isLoading || correlations.isLoading

  const retryAll = () => {
    kpis.refetch()
    monthly.refetch()
    seasonal.refetch()
    correlations.refetch()
    recentAlerts.refetch()
  }

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6 relative z-10">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Intelligence & Analytics</h1>
        <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">
          Historical Bloom Data & Nutrient Correlations · Computed from stored telemetry
        </p>
      </motion.div>

      {global.isLoading && <Loading label="Loading global research registry..." />}
      {global.isError && <ErrorState message="Failed to load global research registry." onRetry={global.refetch} />}

      {global.data && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="glass-card p-6 sm:p-8 relative z-10 border-[#2f2f2f]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">🌍 Global Research Registry</h2>
              <p className="text-xs text-[#808080] mt-1">Verified public aquaculture datasets · counts computed live from PostgreSQL</p>
            </div>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
              {global.data.total_datasets} datasets · {formatNumber(global.data.total_locations)} locations · {formatNumber(global.data.total_observations)} observations
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-3">
              {(global.data.by_country || []).map((c) => (
                <div key={c.country_code} className="flex items-center justify-between gap-3 bg-black/40 border border-[#1f1f1f] rounded p-3">
                  <span className="text-xs font-bold text-white uppercase tracking-wide w-32 shrink-0">{c.country_name}</span>
                  <div className="flex-1 h-1.5 bg-[#2c2c2c] rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-[#E50914]" style={{ width: `${Math.max(2, (c.telemetry + c.fish + c.environmental) / Math.max(1, global.data.total_observations) * 100)}%` }} />
                  </div>
                  <span className="text-[10px] font-black text-slate-300 w-16 text-right shrink-0">{formatNumber(c.telemetry + c.fish + c.environmental)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {(global.data.by_category || []).map((cat) => (
                <div key={cat.category} className="bg-black/40 border border-[#1f1f1f] rounded p-3">
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{cat.category.replace('_', ' ')}</p>
                  <p className="text-lg font-black text-white mt-1">{formatNumber(cat.observations)}</p>
                </div>
              ))}
              <div className="bg-black/40 border border-[#1f1f1f] rounded p-3">
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Period</p>
                <p className="text-[10px] font-bold text-white mt-1 uppercase">
                  {global.data.observation_period?.start
                    ? `${formatDateTime(global.data.observation_period.start)} → ${formatDateTime(global.data.observation_period.end || global.data.observation_period.start)}`
                    : '—'}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {hasError && <ErrorState message="Failed to load analytics. Check your connection." onRetry={retryAll} />}

      {anyLoading && <Loading label="Crunching intelligence..." />}

      {!anyLoading && !hasError && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
            {kpiCards.map((k, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className={`glass-card p-6 relative overflow-hidden group hover:scale-102 transition-all duration-300 ${k.border} ${k.glow}`}>
                <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-10 transition-opacity group-hover:opacity-20 ${k.bg}`} />
                <div className={`w-10 h-10 rounded flex items-center justify-center text-xl mb-4 ${k.bg} border ${k.border}`}>{k.icon}</div>
                <p className={`text-4xl font-black tracking-tighter ${k.color} mb-1 drop-shadow-sm`}>{k.value ?? '—'}</p>
                <p className="text-xs text-slate-300 font-bold uppercase tracking-wider">{k.label}</p>
                <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">{k.sub}</p>
              </motion.div>
            ))}
          </div>

          {/* Monthly bloom trends */}
          <motion.div className="glass-card p-8 relative z-10"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div>
                <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Macro Bloom Trends</h2>
                <p className="text-xs text-[#808080] mt-1">Average bloom risk by month across monitored ponds</p>
              </div>
            </div>
            {monthly.data && monthly.data.length > 0 ? (
              <div className="h-[250px] sm:h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly.data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                    <XAxis dataKey="month" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} />
                    <YAxis stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold', color: '#fff' }} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                    <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700, paddingTop: '20px' }} iconType="circle" />
                    <Bar dataKey="avg_bloom_risk" name="Avg Bloom Risk %" fill="#E50914" radius={[2, 2, 0, 0]} animationDuration={800} />
                    <Bar dataKey="high_risk_days" name="High-Risk Readings" fill="#ff8a00" radius={[2, 2, 0, 0]} animationDuration={800} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState icon="📊" title="No monthly telemetry" message="Telemetry history will appear here as data is ingested." />
            )}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
            {/* Seasonal Pattern */}
            <motion.div className="glass-card p-8"
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
              <h2 className="text-base font-extrabold text-white tracking-wider uppercase mb-1 border-l-3 border-[#E50914] pl-3">Seasonal Distribution</h2>
              <p className="text-xs text-[#808080] mb-6 font-medium mt-1">Risk profile across monsoon and dry periods</p>

              <div className="h-[200px] sm:h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={seasonal.data || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                    <XAxis dataKey="season" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} />
                    <YAxis stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 700, color: '#fff' }} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                    <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700, paddingTop: '10px' }} iconType="circle" />
                    <Bar dataKey="avgRisk" name="Avg Risk %" fill="#ff8a00" radius={[2, 2, 0, 0]} barSize={20} />
                    <Bar dataKey="maxRisk" name="Peak Risk %" fill="#E50914" radius={[2, 2, 0, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Nutrient Correlation */}
            <motion.div className="glass-card p-8"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
              <h2 className="text-base font-extrabold text-white tracking-wider uppercase mb-1 border-l-3 border-[#E50914] pl-3">Causal Correlation</h2>
              <p className="text-xs text-[#808080] mb-6 font-medium mt-1">Nitrate concentration impact on bloom probability</p>

              <div className="h-[200px] sm:h-[250px] w-full">
                {correlations.data && correlations.data.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 20, left: -20, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                      <XAxis dataKey="nitrate" type="number" name="Nitrate" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10}
                        label={{ value: 'Nitrate (mg/L)', fill: '#808080', fontSize: 10, fontWeight: 700, position: 'bottom', dy: 5 }} />
                      <YAxis dataKey="bloomProb" type="number" name="Bloom Prob" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false}
                        label={{ value: 'Probability (%)', fill: '#808080', fontSize: 10, fontWeight: 700, angle: -90, position: 'insideLeft', dx: -5 }} />
                      <Tooltip cursor={{ strokeDasharray: '3 3', stroke: '#555' }} contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold', color: '#fff' }} />
                      <Scatter data={correlations.data} fill="#E50914" fillOpacity={0.75} shape="circle" />
                    </ScatterChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState icon="🧪" title="No correlation data" message="Scatter data builds as telemetry and predictions accumulate." />
                )}
              </div>
            </motion.div>
          </div>

          {/* Historical Log Database */}
          <motion.div className="glass-card p-8 relative z-10"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <h2 className="text-base font-extrabold text-white tracking-wider uppercase mb-6 border-l-3 border-[#E50914] pl-3">Recent Alert Log</h2>
            <div className="overflow-x-auto rounded border border-[#2f2f2f] custom-scrollbar">
              <table className="w-full text-xs text-left">
                <thead className="bg-black text-[#808080] uppercase font-bold tracking-wider">
                  <tr>
                    {['Timestamp', 'Pond', 'Level', 'Alert Type', 'Message'].map((h) => (
                      <th key={h} className="px-6 py-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2f2f2f] bg-black/20 text-[#e5e5e5] font-semibold">
                  {(recentAlerts.data || []).map((row) => {
                    const badge = LEVEL_BADGE[row.level] || LEVEL_BADGE.low
                    return (
                      <tr key={row.id} className="hover:bg-[#202020] transition-colors group">
                        <td className="px-6 py-4 whitespace-nowrap text-[#808080] group-hover:text-white transition-colors font-mono">{formatDateTime(row.created_at)}</td>
                        <td className="px-6 py-4 font-extrabold text-white">{row.pond_id ?? 'Global'}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded border text-[9px] font-bold uppercase tracking-wider ${badge.cls}`}>{badge.label}</span>
                        </td>
                        <td className="px-6 py-4 font-mono text-[#808080]">{row.alert_type}</td>
                        <td className="px-6 py-4">{row.message}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {(!recentAlerts.data || recentAlerts.data.length === 0) && (
                <div className="py-12">
                  <EmptyState icon="🛡️" title="No alerts recorded" message="Alert history will appear here as events are detected." />
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}
