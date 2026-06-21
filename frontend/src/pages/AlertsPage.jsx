import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const initialAlerts = [
  { id: 1, level: 'critical', pond: 'Sector Epsilon-05', msg: 'Bloom probability exceeded 85% — immediate action required', time: '2m ago', read: false, action: 'Halt feeding, start aeration grid, prepare water exchange protocol.' },
  { id: 2, level: 'critical', pond: 'Sector Alpha-01', msg: 'Dissolved oxygen critically low: 3.9 mg/L detected', time: '8m ago', read: false, action: 'Increase aeration immediately to 100% capacity.' },
  { id: 3, level: 'elevated', pond: 'Sector Delta-04', msg: 'Nitrate rising: 2.8 mg/L — approaching threshold', time: '22m ago', read: false, action: 'Reduce feeding by 20%, monitor every 2 hours.' },
  { id: 4, level: 'elevated', pond: 'Sector Beta-02', msg: 'Temperature spike: 29.1°C recorded', time: '45m ago', read: true, action: 'Increase water circulation and monitor.' },
  { id: 5, level: 'nominal', pond: 'Sector Gamma-03', msg: 'pH slightly elevated: 8.1 — within acceptable range', time: '1h ago', read: true, action: 'Continue standard monitoring protocol.' },
  { id: 6, level: 'nominal', pond: 'Sector Zeta-06', msg: 'Turbidity returned to normal: 11 NTU', time: '2h ago', read: true, action: 'No action needed. System nominal.' },
  { id: 7, level: 'critical', pond: 'Global Network', msg: 'Weather forecast: Sustained high temperature expected next 48h — elevated global bloom risk', time: '3h ago', read: true, action: 'Pre-emptive global aeration increase recommended.' },
]

const levelConfig = {
  critical: { icon: '🚨', label: 'Critical Threat', border: 'border-[#E50914] text-[#E50914]', bg: 'bg-[#E50914]/15', glow: 'shadow-[0_0_15px_rgba(229,9,20,0.25)]' },
  elevated: { icon: '⚠️', label: 'Elevated Risk', border: 'border-[#ff8a00] text-[#ff8a00]', bg: 'bg-[#ff8a00]/10', glow: 'shadow-[0_0_15px_rgba(255,138,0,0.2)]' },
  nominal:  { icon: '✅', label: 'Nominal State', border: 'border-white/20 text-white', bg: 'bg-white/5', glow: 'shadow-inner' },
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState(initialAlerts)
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(null)

  const markRead = (id) => setAlerts(prev => prev.map(a => a.id === id ? { ...a, read: true } : a))
  const markAllRead = () => setAlerts(prev => prev.map(a => ({ ...a, read: true })))
  const dismiss = (id) => setAlerts(prev => prev.filter(a => a.id !== id))

  const filtered = filter === 'all' ? alerts : filter === 'unread' ? alerts.filter(a => !a.read) : alerts.filter(a => a.level === filter)
  const unreadCount = alerts.filter(a => !a.read).length

  return (
    <div className="p-6 md:p-12 max-w-[1200px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#2f2f2f] pb-6 relative z-10">
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Event Log & Alerts</h1>
          <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">Real-time Anomaly Detection Network · <span className="text-[#E50914] font-black">{unreadCount} UNREAD</span></p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary text-xs px-5 py-2.5 rounded font-bold uppercase tracking-wider transition-colors shrink-0">
            Acknowledge All
          </button>
        )}
      </motion.div>

      {/* Summary Category Strip (Styled like Netflix row / headers) */}
      <div className="grid grid-cols-3 gap-4 relative z-10">
        {['critical', 'elevated', 'nominal'].map((level, i) => {
          const cfg = levelConfig[level]
          const count = alerts.filter(a => a.level === level).length
          const isActive = filter === level
          
          return (
            <motion.button key={level} onClick={() => setFilter(isActive ? 'all' : level)}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className={`glass-card p-6 rounded border relative overflow-hidden group transition-all duration-300
                ${isActive ? `border-[#E50914]/80 ${cfg.border.split(' ')[0]} ${cfg.glow}` : 'border-[#2f2f2f] hover:border-white/20 hover:scale-102'}
              `}>
              <div className={`absolute inset-0 opacity-10 transition-opacity group-hover:opacity-20 ${cfg.bg}`} />
              <div className="flex flex-col items-center justify-center relative z-10">
                <span className="text-2xl mb-1">{cfg.icon}</span>
                <p className={`text-4xl font-black tracking-tighter ${cfg.border.split(' ')[1]}`}>{count}</p>
                <p className="text-[9px] font-bold text-[#808080] uppercase tracking-widest mt-2">{cfg.label}</p>
              </div>
            </motion.button>
          )
        })}
      </div>

      {/* Filter Options */}
      <div className="flex gap-1.5 flex-wrap bg-black p-1.5 rounded border border-[#2f2f2f] relative z-10 w-fit">
        {['all', 'unread', 'critical', 'elevated', 'nominal'].map(f => (
          <button 
            key={f} 
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all ${
              filter === f ? 'bg-[#E50914] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Alert Cards Container */}
      <div className="space-y-4 relative z-10">
        <AnimatePresence mode="popLayout">
          {filtered.map((alert) => {
            const cfg = levelConfig[alert.level]
            const isExpanded = expanded === alert.id
            
            return (
              <motion.div key={alert.id} layout
                initial={{ opacity: 0, scale: 0.98, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ duration: 0.2 }}
                className={`glass-card overflow-hidden cursor-pointer transition-colors duration-250 hover:bg-[#202020]
                  ${!alert.read ? `border-l-4 ${cfg.border.split(' ')[0]} ${cfg.bg}` : 'border border-[#2f2f2f]'}
                `}
                onClick={() => { setExpanded(isExpanded ? null : alert.id); markRead(alert.id) }}>
                
                <div className="p-5 flex items-start gap-4">
                  <div className="relative shrink-0 mt-1">
                    <span className="text-2xl block">{cfg.icon}</span>
                    {!alert.read && alert.level === 'critical' && (
                      <span className="absolute inset-0 rounded-full animate-ping bg-[#E50914]/40 opacity-40"></span>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-white tracking-tight">{alert.pond}</span>
                        {!alert.read && <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-[#E50914] text-white">New</span>}
                      </div>
                      <span className="text-xs font-mono font-medium text-slate-500">{alert.time}</span>
                    </div>
                    <p className={`text-sm font-semibold ${!alert.read ? 'text-white' : 'text-[#808080]'}`}>{alert.msg}</p>
                  </div>
                  
                  <button onClick={e => { e.stopPropagation(); dismiss(alert.id) }}
                    className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent hover:bg-white/10 text-slate-500 hover:text-white transition-colors shrink-0">
                    ✕
                  </button>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="px-5 pb-5 pt-2 border-t border-[#2f2f2f] bg-black/20">
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2 mt-2">Recommended Advisory Protocol</p>
                        <div className="flex items-start gap-3 bg-black/40 px-4 py-3 border border-[#2f2f2f] rounded text-xs font-semibold text-[#e5e5e5] leading-relaxed shadow-inner">
                          <span className="text-[#E50914] text-base leading-none font-bold mt-0.5">↳</span>
                          <p>{alert.action}</p>
                        </div>
                        <div className="flex flex-wrap gap-3 mt-4">
                           <button className="px-4 py-2 rounded bg-[#E50914]/10 border border-[#E50914]/30 text-[#E50914] text-[10px] font-extrabold uppercase tracking-wider hover:bg-[#E50914]/20 transition-colors shadow-sm">
                             Execute Override
                           </button>
                           <button className="px-4 py-2 rounded bg-[#808080]/30 border border-transparent text-white text-[10px] font-extrabold uppercase tracking-wider hover:bg-[#808080]/50 transition-colors">
                             View Telemetry
                           </button>
                           <button className="px-4 py-2 rounded bg-transparent border border-transparent text-slate-500 text-[10px] font-extrabold uppercase tracking-wider hover:text-white transition-colors ml-auto">
                             Engage Support
                           </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {filtered.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-20 glass-card border-dashed">
            <span className="text-5xl mb-4 opacity-50">🛡️</span>
            <h3 className="text-lg font-bold text-white tracking-tight uppercase">System Secure</h3>
            <p className="text-[#808080] text-xs mt-2 font-medium">No alerts currently matching this filter selection.</p>
          </motion.div>
        )}
      </div>

      {/* Subsystem channels */}
      <motion.div className="glass-card p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative z-10"
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div>
           <h3 className="text-base font-extrabold text-white tracking-wider uppercase mb-1">Communication Subsystems</h3>
           <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Global Relay Channels</p>
        </div>
        <div className="flex gap-4">
          {[
            { id: 'SYS-1', label: 'Primary Dash', status: 'Online', icon: '🖥️' },
            { id: 'SEC-2', label: 'Email Relay', status: 'Active', icon: '📧' },
            { id: 'EMG-3', label: 'SMS Network', status: 'Standby', icon: '📱' },
          ].map((ch) => (
            <div key={ch.id} className="flex flex-col items-center p-3 bg-black/40 rounded border border-[#2f2f2f] min-w-[100px]">
              <span className="text-2xl mb-2">{ch.icon}</span>
              <span className="text-[9px] font-bold text-slate-500 mb-1">{ch.id}</span>
              <span className={`text-[9px] font-bold uppercase tracking-widest ${ch.status === 'Standby' ? 'text-[#ff8a00]' : 'text-white'}`}>
                {ch.status}
              </span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
