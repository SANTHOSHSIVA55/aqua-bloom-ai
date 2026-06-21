import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  LineChart, Line, AreaChart, Area, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import RiskGauge from '../components/charts/RiskGauge'

const generateData = () => {
  const now = new Date()
  return Array.from({ length: 24 }, (_, i) => {
    const t = new Date(now - (23 - i) * 3600000)
    return {
      time: `${t.getHours()}:00`,
      temperature: 26 + Math.sin(i / 4) * 3 + Math.random(),
      ph: 7.2 + Math.sin(i / 6) * 0.5 + (Math.random() - 0.5) * 0.2,
      do: 6.5 + Math.sin(i / 5) * 1.5 + (Math.random() - 0.5) * 0.5,
      nitrate: 1.5 + Math.sin(i / 8) * 1 + Math.random() * 0.3,
      phosphate: 0.3 + Math.sin(i / 7) * 0.15 + Math.random() * 0.05,
      turbidity: 12 + Math.sin(i / 6) * 5 + Math.random() * 2,
      salinity: 15 + Math.sin(i / 10) * 2 + (Math.random() - 0.5),
      bloomRisk: Math.max(10, Math.min(90, 30 + Math.sin(i / 5) * 25 + Math.random() * 10)),
    }
  })
}

const radarData = [
  { metric: 'Temperature', value: 75, fullMark: 100 },
  { metric: 'pH Level', value: 60, fullMark: 100 },
  { metric: 'Dissolved O₂', value: 80, fullMark: 100 },
  { metric: 'Nitrate', value: 55, fullMark: 100 },
  { metric: 'Phosphate', value: 45, fullMark: 100 },
  { metric: 'Turbidity', value: 65, fullMark: 100 },
  { metric: 'Salinity', value: 70, fullMark: 100 },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#181818] p-3 rounded border border-[#2f2f2f] shadow-2xl">
      <p className="text-white font-bold mb-2 text-xs">{label}</p>
      {payload.map(p => (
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

export default function Dashboard() {
  const navigate = useNavigate()
  const [data, setData] = useState(generateData())
  const [latest, setLatest] = useState({})
  const [bloomRisk, setBloomRisk] = useState(42)
  const [selectedChart, setSelectedChart] = useState('temperature')

  useEffect(() => {
    const last = data[data.length - 1]
    setLatest(last)
    setBloomRisk(Math.round(last.bloomRisk))
  }, [data])

  useEffect(() => {
    const interval = setInterval(() => {
      setData(prev => {
        const newPoint = {
          time: new Date().toTimeString().slice(0, 5),
          temperature: 26 + Math.random() * 4,
          ph: 7.1 + Math.random() * 0.8,
          do: 5.5 + Math.random() * 3,
          nitrate: 1 + Math.random() * 2,
          phosphate: 0.2 + Math.random() * 0.3,
          turbidity: 10 + Math.random() * 10,
          salinity: 14 + Math.random() * 4,
          bloomRisk: 20 + Math.random() * 60,
        }
        setLatest(newPoint)
        setBloomRisk(Math.round(newPoint.bloomRisk))
        return [...prev.slice(1), newPoint]
      })
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  const metrics = [
    { icon: '🌡️', label: 'Temperature', value: latest.temperature?.toFixed(1), unit: '°C', status: latest.temperature > 30 ? 'critical' : 'good', trend: 1.2 },
    { icon: '⚗️', label: 'pH Level', value: latest.ph?.toFixed(2), unit: '', status: latest.ph < 6.5 || latest.ph > 8.5 ? 'warning' : 'good', trend: -0.3 },
    { icon: '💧', label: 'Dissolved O₂', value: latest.do?.toFixed(1), unit: 'mg/L', status: latest.do < 5 ? 'critical' : latest.do < 6 ? 'warning' : 'good', trend: -0.8 },
    { icon: '🧪', label: 'Nitrate', value: latest.nitrate?.toFixed(2), unit: 'mg/L', status: latest.nitrate > 2.5 ? 'warning' : 'good', trend: 2.1 },
    { icon: '⚡', label: 'Phosphate', value: latest.phosphate?.toFixed(3), unit: 'mg/L', status: latest.phosphate > 0.4 ? 'warning' : 'good', trend: 0.5 },
    { icon: '👁️', label: 'Turbidity', value: latest.turbidity?.toFixed(1), unit: 'NTU', status: latest.turbidity > 20 ? 'warning' : 'good', trend: -1.5 },
    { icon: '🌊', label: 'Salinity', value: latest.salinity?.toFixed(1), unit: '‰', status: 'good', trend: 0.2 },
  ]

  const chartOptions = [
    { key: 'temperature', label: 'Temp', color: '#ff8a00' },
    { key: 'ph', label: 'pH', color: '#3b82f6' },
    { key: 'do', label: 'DO', color: '#ffffff' },
    { key: 'nitrate', label: 'Nitrate', color: '#E50914' },
    { key: 'bloomRisk', label: 'Bloom Risk', color: '#E50914' },
  ]

  const selected = chartOptions.find(c => c.key === selectedChart)

  return (
    <div className="p-4 sm:p-8 md:p-12 max-w-[1600px] mx-auto space-y-8 sm:space-y-10 pt-24 font-sans bg-[#141414]">
      
      {/* Netflix Billboard Style Banner */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-lg overflow-hidden p-6 sm:p-8 md:p-12 bg-gradient-to-r from-black via-black/80 to-transparent border border-[#2f2f2f] shadow-2xl min-h-[220px] flex flex-col justify-center"
      >
        {/* Background Decorative Gradient Wave */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_right,_#2b0305_0%,_transparent_60%)] opacity-35 pointer-events-none" />
        
        <div className="relative z-10 space-y-4 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="w-4 h-5.5 bg-[#E50914] text-white font-black text-center text-xs flex items-center justify-center rounded-sm leading-none">A</span>
            <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Active Site Monitor</span>
          </div>
          
          <h1 className="text-[clamp(1.8rem,4vw,3rem)] font-black text-white uppercase tracking-tighter filter drop-shadow-md leading-none">
            Pond Alpha-01: <span className="text-[#E50914]">Bloom Matrix</span>
          </h1>
          
          <p className="text-slate-300 text-xs sm:text-sm md:text-base leading-relaxed max-w-xl font-medium">
            Live telemetry stream from deep IoT sensor arrays. Model predictions trained on artificial neural grids classify risk parameters in real-time.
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
          <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white">Live Telemetry Streams</h2>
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
                m.status === 'critical' ? 'border-[#E50914]/60 shadow-[0_0_15px_rgba(229,9,20,0.2)] bg-[#E50914]/5' : 
                m.status === 'warning' ? 'border-[#ff8a00]/60 shadow-[0_0_15px_rgba(255,138,0,0.2)] bg-[#ff8a00]/5' : 
                'border-[#2f2f2f]'
              }`}
            >
              <div className="flex justify-between items-start mb-3 sm:mb-4">
                <span className="text-xl sm:text-2xl">{m.icon}</span>
                {m.trend !== 0 && (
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
                  <span className="text-xl sm:text-2xl font-black text-white tracking-tighter">{m.value}</span>
                  <span className="text-[10px] sm:text-xs font-bold text-slate-500">{m.unit}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
        
        {/* Threat Level Panel (Netflix Style Dark Box) */}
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
            Threat Level
          </h2>
          
          <div className="mt-8 scale-100 w-full flex items-center justify-center">
            <RiskGauge probability={bloomRisk} size={220} />
          </div>
          
          <div className={`mt-6 px-5 py-3 rounded border w-full text-center shadow-lg transition-all ${
            bloomRisk < 30 ? 'bg-white/5 border-white/20 text-white' : 
            bloomRisk < 65 ? 'bg-[#ff8a00]/10 border-[#ff8a00]/30 text-[#ff8a00]' : 
            'bg-[#E50914]/15 border-[#E50914]/40 text-[#E50914] alert-pulse'
          }`}>
            <p className="font-extrabold text-xs sm:text-sm tracking-widest uppercase">
              {bloomRisk < 30 ? 'Safe Zone' : bloomRisk < 65 ? 'Elevated Risk' : 'Critical Danger'}
            </p>
            <p className="text-[10px] mt-1 font-bold opacity-80">
              {bloomRisk < 30 ? 'No immediate action required' : bloomRisk < 65 ? 'Increase aeration suggested' : 'Activate mitigation protocol'}
            </p>
          </div>
        </motion.div>

        {/* Telemetry History Chart (Netflix Theme) */}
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
              <p className="text-[10px] text-[#808080] font-medium mt-1">24-hour continuous sensor datalog</p>
            </div>
            <div className="flex gap-1 bg-black p-1 rounded border border-[#2f2f2f] flex-wrap w-fit">
              {chartOptions.map(c => (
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
          
          <div className="flex-1 w-full h-[250px] sm:h-[300px] md:h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={selected.color} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={selected.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="time" stroke="#555" tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} />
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
          
          <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {[
              { level: 'high', msg: 'Nitrate levels spiking anomalously — 2.3 mg/L recorded', time: 'Just now', icon: '🚨' },
              { level: 'medium', msg: 'Water temperature elevated (+1.4°C vs baseline)', time: '8 min ago', icon: '⚠️' },
              { level: 'low', msg: 'Dissolved oxygen nominal at 6.8 mg/L', time: '15 min ago', icon: '✅' },
              { level: 'medium', msg: 'Algorithmic model detects rising risk coefficient', time: '22 min ago', icon: '🤖' },
              { level: 'low', msg: 'Automated aerators adjusted to 60% capacity', time: '35 min ago', icon: '⚙️' },
            ].map((alert, i) => (
              <motion.div 
                key={i}
                className={`relative flex items-center gap-4 p-4 rounded border bg-black/40 transition-all hover:bg-black/60 ${
                  alert.level === 'high' ? 'border-[#E50914]/30 hover:shadow-[0_0_12px_rgba(229,9,20,0.15)]' : 
                  alert.level === 'medium' ? 'border-[#ff8a00]/30 hover:shadow-[0_0_12px_rgba(255,138,0,0.15)]' : 
                  'border-white/5 hover:border-white/10'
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
        </motion.div>
      </div>
    </div>
  )
}
