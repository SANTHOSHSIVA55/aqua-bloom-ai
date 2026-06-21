import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const bloomTrends = months.map((m, i) => ({
  month: m,
  '2022': Math.round(15 + Math.sin(i / 2) * 20 + Math.random() * 10),
  '2023': Math.round(20 + Math.sin(i / 2 + 0.5) * 25 + Math.random() * 10),
  '2024': Math.round(25 + Math.sin(i / 2 + 1) * 28 + Math.random() * 10),
}))

const nutrientCorrelation = Array.from({ length: 50 }, () => ({
  nitrate: +(1 + Math.random() * 5).toFixed(2),
  bloomProb: Math.round(10 + Math.random() * 70),
  phosphate: +(0.1 + Math.random() * 0.5).toFixed(3),
}))

const seasonalData = [
  { season: 'Spring', blooms: 12, avgRisk: 28, maxRisk: 55 },
  { season: 'Summer', blooms: 31, avgRisk: 62, maxRisk: 95 },
  { season: 'Monsoon', blooms: 22, avgRisk: 45, maxRisk: 80 },
  { season: 'Winter', blooms: 6, avgRisk: 18, maxRisk: 35 },
]

const kpis = [
  { label: 'Total Bloom Events', value: '71', sub: 'Year 2024', icon: '🦠', color: 'text-[#E50914]', bg: 'bg-[#E50914]/15', border: 'border-[#E50914]/20', glow: 'shadow-[0_0_15px_rgba(229,9,20,0.15)]' },
  { label: 'Avg Risk Score', value: '38%', sub: 'Across all ponds', icon: '📊', color: 'text-[#ff8a00]', bg: 'bg-[#ff8a00]/10', border: 'border-[#ff8a00]/20', glow: 'shadow-[0_0_15px_rgba(255,138,0,0.15)]' },
  { label: 'Early Warnings Sent', value: '124', sub: 'Prevented losses', icon: '🔔', color: 'text-white', bg: 'bg-white/5', border: 'border-white/10', glow: 'shadow-inner' },
  { label: 'Prevention Rate', value: '89%', sub: 'Via early action', icon: '✅', color: 'text-white', bg: 'bg-white/5', border: 'border-white/10', glow: 'shadow-inner' },
]

export default function Analytics() {
  const [activeYear, setActiveYear] = useState('2024')

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6 relative z-10">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Intelligence & Analytics</h1>
        <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">Historical Bloom Data & Nutrient Correlations</p>
      </motion.div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
        {kpis.map((k, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className={`glass-card p-6 relative overflow-hidden group hover:scale-102 transition-all duration-300 ${k.border} ${k.glow}`}>
            
            <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-10 transition-opacity group-hover:opacity-20 ${k.bg}`} />
            
            <div className={`w-10 h-10 rounded flex items-center justify-center text-xl mb-4 ${k.bg} border ${k.border}`}>
              {k.icon}
            </div>
            <p className={`text-4xl font-black tracking-tighter ${k.color} mb-1 drop-shadow-sm`}>{k.value}</p>
            <p className="text-xs text-slate-300 font-bold uppercase tracking-wider">{k.label}</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">{k.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Yearly bloom trends */}
      <motion.div className="glass-card p-8 relative z-10" 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Macro Bloom Trends</h2>
            <p className="text-xs text-[#808080] mt-1">Monthly event frequencies by year</p>
          </div>
          <div className="flex gap-1.5 bg-black p-1.5 rounded border border-[#2f2f2f] w-fit">
            {['2022', '2023', '2024'].map(y => (
              <button key={y} onClick={() => setActiveYear(y)}
                className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] min-w-[44px] flex items-center justify-center ${
                  activeYear === y ? 'bg-[#E50914] text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[250px] sm:h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bloomTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
              <XAxis dataKey="month" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} />
              <YAxis stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold', color: '#fff' }} cursor={{fill: 'rgba(255,255,255,0.02)'}} />
              <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700, paddingTop: '20px' }} iconType="circle" />
              {['2022', '2023', '2024'].map((y, i) => (
                <Bar key={y} dataKey={y} fill={['#8b0000', '#ff8a00', '#E50914'][i]}
                  opacity={activeYear === y ? 1 : 0.25} radius={[2, 2, 0, 0]} animationDuration={800} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
        {/* Seasonal Pattern */}
        <motion.div className="glass-card p-8" 
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <h2 className="text-base font-extrabold text-white tracking-wider uppercase mb-1 border-l-3 border-[#E50914] pl-3">Seasonal Distribution</h2>
          <p className="text-xs text-[#808080] mb-6 font-medium mt-1">Risk profile across monsoon and dry periods</p>
          
          <div className="h-[200px] sm:h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={seasonalData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="season" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 700, color: '#fff' }} cursor={{fill: 'rgba(255,255,255,0.02)'}} />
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
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, left: -20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis dataKey="nitrate" type="number" name="Nitrate" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} dy={10}
                  label={{ value: 'Nitrate (mg/L)', fill: '#808080', fontSize: 10, fontWeight: 700, position: 'bottom', dy: 5 }} />
                <YAxis dataKey="bloomProb" type="number" name="Bloom Prob" stroke="#555" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false}
                  label={{ value: 'Probability (%)', fill: '#808080', fontSize: 10, fontWeight: 700, angle: -90, position: 'insideLeft', dx: -5 }} />
                <Tooltip cursor={{ strokeDasharray: '3 3', stroke: '#555' }} contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold', color: '#fff' }} />
                <Scatter data={nutrientCorrelation} fill="#E50914" fillOpacity={0.75} shape="circle" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Historical Log Database */}
      <motion.div className="glass-card p-8 relative z-10" 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
        <h2 className="text-base font-extrabold text-white tracking-wider uppercase mb-6 border-l-3 border-[#E50914] pl-3">Historical Log Database</h2>
        <div className="overflow-x-auto rounded border border-[#2f2f2f] custom-scrollbar">
          <table className="w-full text-xs text-left">
            <thead className="bg-black text-[#808080] uppercase font-bold tracking-wider">
              <tr>
                {['Timestamp', 'Location', 'Severity', 'Peak Prob', 'Duration', 'Mitigation Protocol', 'Final Status'].map((h) => (
                  <th key={h} className="px-6 py-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2f2f2f] bg-black/20 text-[#e5e5e5] font-semibold">
              {[
                { date: '2024-11-12', pond: 'Pond Alpha-01', risk: 'Critical', prob: '82%', dur: '3 days', action: 'Aeration + 30% Water Exchange', outcome: 'Contained', icon: '✅' },
                { date: '2024-10-28', pond: 'Pond Epsilon-05', risk: 'Critical', prob: '91%', dur: '5 days', action: 'Algaecide Application + Halt Feeding', outcome: '15% Biomass Loss', icon: '⚠️' },
                { date: '2024-09-14', pond: 'Pond Delta-04', risk: 'Elevated', prob: '58%', dur: '1 day', action: 'Increased Aeration to 100%', outcome: 'Resolved Fully', icon: '✅' },
                { date: '2024-08-03', pond: 'Pond Beta-02', risk: 'Nominal', prob: '28%', dur: '<1 day', action: 'Standard Monitoring', outcome: 'No Impact', icon: '✅' },
                { date: '2024-07-19', pond: 'Pond Alpha-01', risk: 'Critical', prob: '77%', dur: '4 days', action: 'Full Chemical Mitigation Protocol', outcome: 'Contained', icon: '✅' },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-[#202020] transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap text-[#808080] group-hover:text-white transition-colors font-mono">{row.date}</td>
                  <td className="px-6 py-4 font-extrabold text-white">{row.pond}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded border text-[9px] font-bold uppercase tracking-wider ${
                      row.risk === 'Critical' ? 'bg-[#E50914]/10 text-[#E50914] border-[#E50914]/30' : 
                      row.risk === 'Elevated' ? 'bg-[#ff8a00]/10 text-[#ff8a00] border-[#ff8a00]/30' : 
                      'bg-white/10 text-white border-white/20'
                    }`}>{row.risk}</span>
                  </td>
                  <td className="px-6 py-4 font-black text-white">{row.prob}</td>
                  <td className="px-6 py-4">{row.dur}</td>
                  <td className="px-6 py-4 text-[#808080]">{row.action}</td>
                  <td className="px-6 py-4 font-bold flex items-center gap-2">
                    <span>{row.icon}</span> {row.outcome}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}
