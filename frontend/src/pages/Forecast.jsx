import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, ReferenceLine, Legend
} from 'recharts'

const generateForecast = () => {
  const now = new Date()
  return Array.from({ length: 73 }, (_, i) => {
    const t = new Date(now.getTime() + i * 3600000)
    const label = i === 0 ? 'Now' : `+${i}h`
    const baseRisk = 25 + Math.sin(i / 8) * 20
    const trend = i > 36 ? (i - 36) * 0.5 : 0
    const risk = Math.max(5, Math.min(95, baseRisk + trend + (Math.random() - 0.5) * 10))
    return {
      label,
      hour: i,
      risk: Math.round(risk),
      temperature: +(26 + Math.sin(i / 6) * 3 + (Math.random() - 0.5)).toFixed(1),
      do: +(6 + Math.sin(i / 5) * 2 - i * 0.02 + (Math.random() - 0.5) * 0.5).toFixed(1),
      ph: +(7.5 + Math.sin(i / 7) * 0.5 + (Math.random() - 0.5) * 0.1).toFixed(2),
    }
  })
}

const forecast = generateForecast()

const milestones = [
  { hour: 0, label: 'Current State', risk: forecast[0].risk },
  { hour: 24, label: 'T+24 Hours', risk: forecast[24].risk },
  { hour: 48, label: 'T+48 Hours', risk: forecast[48].risk },
  { hour: 72, label: 'T+72 Hours', risk: forecast[72].risk },
]

const getRiskColor = (r) => r < 30 ? '#ffffff' : r < 65 ? '#ff8a00' : '#E50914'
const getRiskGlow = (r) => r < 30 ? 'shadow-inner' : r < 65 ? 'shadow-[0_0_15px_rgba(255,138,0,0.25)]' : 'shadow-[0_0_15px_rgba(229,9,20,0.25)]'
const getRiskBorder = (r) => r < 30 ? 'border-[#2f2f2f]' : r < 65 ? 'border-[#ff8a00]/30' : 'border-[#E50914]/30'
const getRiskBg = (r) => r < 30 ? 'bg-white/5' : r < 65 ? 'bg-[#ff8a00]/10' : 'bg-[#E50914]/15'

export default function Forecast() {
  const [activeHorizon, setActiveHorizon] = useState(72)
  const displayData = forecast.filter((_, i) => i % 2 === 0).slice(0, activeHorizon / 2 + 1)

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6 relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Predictive Projections</h1>
          <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">LSTM Neural Network · 72-Hour Horizon Matrix</p>
        </div>

        {/* Horizon Selector */}
        <div className="flex gap-1.5 bg-black p-1.5 rounded border border-[#2f2f2f] shrink-0 w-fit">
          {[24, 48, 72].map(h => (
            <button key={h}
              onClick={() => setActiveHorizon(h)}
              className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] min-w-[44px] flex items-center justify-center ${
                activeHorizon === h ? 'bg-[#E50914] text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              {h}H
            </button>
          ))}
        </div>
      </motion.div>

      {/* Milestone Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
        <AnimatePresence mode="popLayout">
          {milestones.filter(m => m.hour <= activeHorizon).map((m, i) => (
            <motion.div key={i}
              layout
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.08, type: 'spring' }}
              className={`glass-card p-6 text-center relative overflow-hidden group ${getRiskBorder(m.risk)} ${getRiskGlow(m.risk)}`}
            >
              <div className={`absolute inset-0 opacity-10 transition-opacity group-hover:opacity-20 ${getRiskBg(m.risk)}`} />

              <p className="text-slate-400 text-[10px] font-bold mb-2 uppercase tracking-widest relative z-10">{m.label}</p>
              <div className="flex items-center justify-center gap-0.5 relative z-10">
                <span className="text-5xl font-black tracking-tighter" style={{ color: getRiskColor(m.risk) }}>
                  {m.risk}
                </span>
                <span className="text-lg font-bold font-mono text-slate-500">%</span>
              </div>
              <p className="text-[9px] mt-3 font-bold tracking-widest uppercase relative z-10" style={{ color: getRiskColor(m.risk) }}>
                {m.risk < 30 ? 'OPT Status' : m.risk < 65 ? 'ELEV Status' : 'CRIT Status'}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="grid md:grid-cols-12 gap-8 relative z-10">
        {/* Main Forecast Chart */}
        <motion.div className="md:col-span-7 lg:col-span-8 glass-card p-8 flex flex-col"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="flex justify-between items-end mb-6">
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Risk Trajectory</h2>
              <p className="text-xs text-[#808080] mt-1 font-medium">Aggregated probability of significant events</p>
            </div>
            <div className="text-right hidden sm:block">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E50914]/10 border border-[#E50914]/25 rounded-full text-[9px] text-[#E50914] font-bold uppercase tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E50914] animate-pulse" /> Live Model
              </span>
            </div>
          </div>
          <div className="h-[250px] sm:h-[300px] md:h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E50914" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#E50914" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="label" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} interval={5} axisLine={false} tickLine={false} dy={10} />
                <YAxis stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} domain={[0, 100]} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold', color: '#fff' }} cursor={{ stroke: 'rgba(255,255,255,0.05)' }} />
                <ReferenceLine y={30} stroke="#fff" strokeDasharray="3 3" strokeOpacity={0.4} label={{ value: 'OPTIMAL MAX', fill: '#fff', fontSize: 9, fontWeight: 850, position: 'insideTopLeft', opacity: 0.6 }} />
                <ReferenceLine y={65} stroke="#E50914" strokeDasharray="3 3" strokeOpacity={0.4} label={{ value: 'CRITICAL THRESHOLD', fill: '#E50914', fontSize: 9, fontWeight: 850, position: 'insideTopLeft', opacity: 0.6 }} />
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
              <LineChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="label" stroke="#555" tick={{ fontSize: 9, fontWeight: 700 }} interval={10} axisLine={false} tickLine={false} dy={10} />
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
        <h2 className="text-base font-extrabold text-white tracking-wider uppercase mb-6 border-l-3 border-[#E50914] pl-3">Intensity Matrix</h2>
        <div className="flex gap-1.5 overflow-x-auto pb-6 custom-scrollbar items-end h-[160px] pt-12">
          {forecast.filter((_, i) => i % 2 === 0).map((point, i) => (
            <div key={i} className="flex flex-col items-center flex-shrink-0 group relative">

              {/* Tooltip on hover */}
              <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 border border-[#2f2f2f] rounded px-2 py-1 text-[9px] whitespace-nowrap z-20 pointer-events-none">
                <span className="font-bold text-white">{point.label}</span>: <span style={{ color: getRiskColor(point.risk) }}>{point.risk}%</span>
              </div>

              <div
                className="w-5 rounded-t-sm transition-all duration-300 group-hover:opacity-100 cursor-pointer"
                style={{
                  height: `${Math.max(10, point.risk)}px`,
                  backgroundColor: getRiskColor(point.risk),
                  opacity: 0.65,
                  boxShadow: point.risk >= 65 ? '0 -5px 12px rgba(229,9,20,0.3)' : 'none'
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
          <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-[#ff8a00] inline-block shadow-[0_0_8px_rgba(255,138,0,0.4)]" /> Elevated Risk (30-65%)</span>
          <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-[#E50914] inline-block shadow-[0_0_8px_rgba(229,9,20,0.4)] animate-pulse" /> Critical Threat (&gt;65%)</span>
        </div>
      </motion.div>
    </div>
  )
}
