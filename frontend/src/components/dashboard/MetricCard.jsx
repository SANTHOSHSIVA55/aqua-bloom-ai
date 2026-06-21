import React from 'react'
import { motion } from 'framer-motion'

export default function MetricCard({ icon, label, value, unit, status, trend, color = 'cyan' }) {
  const colorMap = {
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
    teal: 'text-teal-400 bg-teal-500/10 border-teal-500/30',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    yellow: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    red: 'text-red-400 bg-red-500/10 border-red-500/30',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    orange: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  }

  const glowMap = {
    cyan: 'shadow-[0_0_15px_rgba(6,182,212,0.15)] group-hover:shadow-[0_0_25px_rgba(6,182,212,0.3)]',
    teal: 'shadow-[0_0_15px_rgba(20,184,166,0.15)] group-hover:shadow-[0_0_25px_rgba(20,184,166,0.3)]',
    emerald: 'shadow-[0_0_15px_rgba(16,185,129,0.15)] group-hover:shadow-[0_0_25px_rgba(16,185,129,0.3)]',
    yellow: 'shadow-[0_0_15px_rgba(245,158,11,0.15)] group-hover:shadow-[0_0_25px_rgba(245,158,11,0.3)]',
    red: 'shadow-[0_0_15px_rgba(239,68,68,0.15)] group-hover:shadow-[0_0_25px_rgba(239,68,68,0.3)]',
    purple: 'shadow-[0_0_15px_rgba(168,85,247,0.15)] group-hover:shadow-[0_0_25px_rgba(168,85,247,0.3)]',
    orange: 'shadow-[0_0_15px_rgba(249,115,22,0.15)] group-hover:shadow-[0_0_25px_rgba(249,115,22,0.3)]',
  }

  const riskColor = status === 'good' ? 'text-emerald-400' : status === 'warning' ? 'text-amber-400' : 'text-red-400'
  const riskBg = status === 'good' ? 'bg-emerald-500' : status === 'warning' ? 'bg-amber-500' : 'bg-red-500'
  const riskGlow = status === 'good' ? 'shadow-[0_0_8px_rgba(16,185,129,0.8)]' : status === 'warning' ? 'shadow-[0_0_8px_rgba(245,158,11,0.8)]' : 'shadow-[0_0_8px_rgba(239,68,68,0.8)]'

  return (
    <motion.div
      className={`relative overflow-hidden bg-slate-900/60 backdrop-blur-xl border rounded-3xl p-6 group transition-all duration-300 ${colorMap[color].split(' ').slice(1).join(' ')} ${glowMap[color]}`}
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      {/* Decorative gradient blur */}
      <div className={`absolute -right-10 -top-10 w-32 h-32 rounded-full blur-[40px] opacity-20 transition-opacity duration-300 group-hover:opacity-40 bg-${color}-500`} />

      <div className="flex items-center justify-between mb-4 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-xl shadow-inner group-hover:scale-110 transition-transform duration-300">
            {icon}
          </div>
          <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{label}</span>
        </div>
        {status && (
          <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-full border border-white/5">
            <span className={`w-1.5 h-1.5 rounded-full ${riskBg} ${riskGlow} animate-pulse`} />
            <span className={`text-[9px] font-black uppercase tracking-widest ${riskColor}`}>
              {status === 'good' ? 'Nominal' : status === 'warning' ? 'Warning' : 'Critical'}
            </span>
          </div>
        )}
      </div>
      
      <div className="flex items-baseline gap-1.5 relative z-10">
        <span className={`text-4xl font-black tracking-tighter drop-shadow-md ${colorMap[color].split(' ')[0]}`}>{value}</span>
        <span className="text-slate-500 text-sm font-bold tracking-wide uppercase">{unit}</span>
      </div>

      {trend !== undefined && (
        <div className={`mt-3 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest bg-black/20 px-2.5 py-1 w-max rounded-lg border border-white/5 ${trend > 0 ? (status === 'good' ? 'text-emerald-400' : 'text-red-400') : (status === 'good' ? 'text-red-400' : 'text-emerald-400')}`}>
          <span className="text-sm leading-none">{trend > 0 ? '▲' : '▼'}</span>
          <span>{Math.abs(trend)}% vs last hr</span>
        </div>
      )}
    </motion.div>
  )
}
