import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, ReferenceLine, Legend,
} from 'recharts'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import { useCreateForecast } from '../hooks/queries'
import { toError } from '../api/client'
import { riskByProbability } from '../utils/risk'

const getRiskColor = (r) => (r < 30 ? '#ffffff' : r < 55 ? '#ff8a00' : '#E50914')

const DEFAULT_INPUTS = {
  temperature: 27,
  ph: 7.5,
  do: 6,
  nitrate: 1.5,
  phosphate: 0.25,
  turbidity: 12,
  salinity: 15,
}

export default function Forecast() {
  const [activeHorizon, setActiveHorizon] = useState(72)
  const createForecast = useCreateForecast()

  useEffect(() => {
    createForecast.mutate({ ...DEFAULT_INPUTS, horizon_hours: 72 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleHorizon = (h) => {
    setActiveHorizon(h)
    createForecast.mutate({ ...DEFAULT_INPUTS, horizon_hours: h })
  }

  const forecast = createForecast.data?.data ?? []
  const summary = createForecast.data?.summary ?? null
  const modelUsed = createForecast.data?.model_used ?? null
  const confidence = createForecast.data?.confidence ?? null
  const generatedAt = createForecast.data?.generated_at ?? null

  const displayData = useMemo(
    () => forecast.filter((_, i) => i % 2 === 0).slice(0, Math.floor(activeHorizon / 2) + 1),
    [forecast, activeHorizon],
  )

  const milestones = [0, 24, 48, 72]
    .filter((h) => h <= activeHorizon)
    .map((h) => {
      const point = forecast.find((p) => p.hour === h)
      return {
        hour: h,
        label: h === 0 ? 'Current State' : `T+${h} Hours`,
        risk: point?.bloom_risk ?? null,
      }
    })
    .filter((m) => m.risk !== null)

  const chartData = displayData.map((p) => ({
    label: p.hour === 0 ? 'Now' : `+${p.hour}h`,
    hour: p.hour,
    risk: p.bloom_risk,
    temperature: p.temperature,
    do: p.do,
    ph: p.ph,
  }))

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6 relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Predictive Projections</h1>
          <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">
            {modelUsed ? `${modelUsed} · ${activeHorizon}-Hour Horizon Matrix` : 'Generating forecast...'}
          </p>
        </div>

        <div className="flex gap-1.5 bg-black p-1.5 rounded border border-[#2f2f2f] shrink-0 w-fit">
          {[24, 48, 72].map((h) => (
            <button
              key={h}
              onClick={() => handleHorizon(h)}
              disabled={createForecast.isPending}
              className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] min-w-[44px] flex items-center justify-center disabled:opacity-50 ${
                activeHorizon === h ? 'bg-[#E50914] text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              {h}H
            </button>
          ))}
        </div>
      </motion.div>

      {createForecast.isError && (
        <ErrorState message={toError(createForecast.error).message} onRetry={() => handleHorizon(activeHorizon)} />
      )}

      {createForecast.isPending && <Loading label="Computing forecast trajectory..." />}

      {!createForecast.isPending && forecast.length > 0 && (
        <>
          {/* Milestone Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
            <AnimatePresence mode="popLayout">
              {milestones.map((m, i) => {
                const style = riskByProbability(m.risk)
                return (
                  <motion.div key={`${m.hour}-${activeHorizon}`}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.08, type: 'spring' }}
                    className={`glass-card p-6 text-center relative overflow-hidden group ${style.border} ${style.glow}`}
                  >
                    <div className={`absolute inset-0 opacity-10 transition-opacity group-hover:opacity-20 ${style.bg}`} />
                    <p className="text-slate-400 text-[10px] font-bold mb-2 uppercase tracking-widest relative z-10">{m.label}</p>
                    <div className="flex items-center justify-center gap-0.5 relative z-10">
                      <span className="text-5xl font-black tracking-tighter" style={{ color: getRiskColor(m.risk) }}>{m.risk}</span>
                      <span className="text-lg font-bold font-mono text-slate-500">%</span>
                    </div>
                    <p className="text-[9px] mt-3 font-bold tracking-widest uppercase relative z-10" style={{ color: getRiskColor(m.risk) }}>
                      {style.label}
                    </p>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          <div className="grid md:grid-cols-12 gap-8 relative z-10">
            {/* Main Forecast Chart */}
            <motion.div className="md:col-span-7 lg:col-span-8 glass-card p-8 flex flex-col"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <div className="flex justify-between items-end mb-6">
                <div>
                  <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Risk Trajectory</h2>
                  <p className="text-xs text-[#808080] mt-1 font-medium">
                    {summary ? `Peak ${summary.peak}% at T+${summary.peak_hour}h · ${confidence}% confidence` : 'Aggregated probability of significant events'}
                  </p>
                </div>
                <div className="text-right hidden sm:block">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E50914]/10 border border-[#E50914]/25 rounded-full text-[9px] text-[#E50914] font-bold uppercase tracking-widest">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E50914] animate-pulse" /> Deterministic Model
                  </span>
                </div>
              </div>
              <div className="h-[250px] sm:h-[300px] md:h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E50914" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#E50914" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                    <XAxis dataKey="label" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} interval="preserveStartEnd" minTickGap={30} axisLine={false} tickLine={false} dy={10} />
                    <YAxis stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} domain={[0, 100]} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold', color: '#fff' }} cursor={{ stroke: 'rgba(255,255,255,0.05)' }} />
                    <ReferenceLine y={30} stroke="#fff" strokeDasharray="3 3" strokeOpacity={0.4} label={{ value: 'OPTIMAL MAX', fill: '#fff', fontSize: 9, fontWeight: 850, position: 'insideTopLeft', opacity: 0.6 }} />
                    <ReferenceLine y={55} stroke="#ff8a00" strokeDasharray="3 3" strokeOpacity={0.4} label={{ value: 'ELEVATED', fill: '#ff8a00', fontSize: 9, fontWeight: 850, position: 'insideTopLeft', opacity: 0.6 }} />
                    <ReferenceLine y={75} stroke="#E50914" strokeDasharray="3 3" strokeOpacity={0.4} label={{ value: 'CRITICAL THRESHOLD', fill: '#E50914', fontSize: 9, fontWeight: 850, position: 'insideTopLeft', opacity: 0.6 }} />
                    <Area type="monotone" dataKey="risk" stroke="#E50914" fill="url(#riskGrad)" strokeWidth={3} dot={false} activeDot={{ r: 5, fill: '#E50914', stroke: '#fff', strokeWidth: 1.5 }} name="Risk Score %" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Multi-parameter drivers */}
            <motion.div className="md:col-span-5 lg:col-span-4 glass-card p-8 flex flex-col"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
              <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Drivers</h2>
              <p className="text-xs text-[#808080] mt-1 mb-6 font-medium">Environmental parameters</p>

              <div className="flex-1 min-h-[220px] sm:min-h-[300px] w-full h-[220px] sm:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                    <XAxis dataKey="label" stroke="#555" tick={{ fontSize: 9, fontWeight: 700 }} interval="preserveStartEnd" minTickGap={40} axisLine={false} tickLine={false} dy={10} />
                    <YAxis stroke="#555" tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold' }} />
                    <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700, paddingTop: '20px' }} iconType="circle" />
                    <Line type="monotone" dataKey="temperature" stroke="#ff8a00" strokeWidth={2.5} dot={false} name="Temp (°C)" />
                    <Line type="monotone" dataKey="do" stroke="#ffffff" strokeWidth={2.5} dot={false} name="DO (mg/L)" />
                    <Line type="monotone" dataKey="ph" stroke="#3b82f6" strokeWidth={2.5} dot={false} name="pH" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* Risk Timeline Matrix */}
          <motion.div className="glass-card p-8 relative z-10"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Intensity Matrix</h2>
              <p className="text-[9px] font-bold text-[#808080] uppercase tracking-widest">Generated {generatedAt ? new Date(generatedAt).toLocaleString() : ''}</p>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-6 custom-scrollbar items-end h-[160px] pt-12">
              {chartData.map((point, i) => (
                <div key={i} className="flex flex-col items-center flex-shrink-0 group relative">
                  <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 border border-[#2f2f2f] rounded px-2 py-1 text-[9px] whitespace-nowrap z-20 pointer-events-none">
                    <span className="font-bold text-white">{point.label}</span>: <span style={{ color: getRiskColor(point.risk) }}>{point.risk}%</span>
                  </div>
                  <div
                    className="w-5 rounded-t-sm transition-all duration-300 group-hover:opacity-100 cursor-pointer"
                    style={{
                      height: `${Math.max(10, point.risk)}px`,
                      backgroundColor: getRiskColor(point.risk),
                      opacity: 0.65,
                      boxShadow: point.risk >= 55 ? '0 -5px 12px rgba(229,9,20,0.3)' : 'none',
                    }}
                  />
                  {i % 6 === 0 && (
                    <span className="text-[10px] font-bold text-slate-500 mt-2 rotate-45 origin-left w-6">{point.label}</span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-6 mt-2 pt-6 border-t border-[#2f2f2f] text-[9px] font-bold uppercase tracking-widest text-[#808080]">
              <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-white inline-block shadow-sm" /> Optimal Range (&lt;30%)</span>
              <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-[#ff8a00] inline-block shadow-[0_0_8px_rgba(255,138,0,0.4)]" /> Elevated Risk (30-55%)</span>
              <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-[#E50914] inline-block shadow-[0_0_8px_rgba(229,9,20,0.4)] animate-pulse" /> Critical Threat (&gt;55%)</span>
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}
