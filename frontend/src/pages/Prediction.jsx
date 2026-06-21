import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'
import RiskGauge from '../components/charts/RiskGauge'
import axios from 'axios'

const defaultInputs = {
  temperature: 28.5,
  ph: 7.8,
  do: 5.2,
  nitrate: 2.1,
  phosphate: 0.35,
  turbidity: 18,
  salinity: 15,
}

const paramConfig = [
  { key: 'temperature', label: 'Temperature', icon: '🌡️', unit: '°C', min: 15, max: 40, step: 0.1 },
  { key: 'ph', label: 'pH Level', icon: '⚗️', unit: '', min: 5, max: 10, step: 0.1 },
  { key: 'do', label: 'Dissolved O₂', icon: '💧', unit: 'mg/L', min: 0, max: 15, step: 0.1 },
  { key: 'nitrate', label: 'Nitrate', icon: '🧪', unit: 'mg/L', min: 0, max: 10, step: 0.1 },
  { key: 'phosphate', label: 'Phosphate', icon: '⚡', unit: 'mg/L', min: 0, max: 1, step: 0.01 },
  { key: 'turbidity', label: 'Turbidity', icon: '👁️', unit: 'NTU', min: 0, max: 100, step: 1 },
  { key: 'salinity', label: 'Salinity', icon: '🌊', unit: '‰', min: 0, max: 35, step: 0.5 },
]

const mockPredict = (inputs) => {
  const tempScore = Math.max(0, (inputs.temperature - 25) / 15)
  const phScore = inputs.ph > 8 ? (inputs.ph - 8) / 2 : inputs.ph < 7 ? (7 - inputs.ph) / 2 : 0
  const doScore = Math.max(0, (7 - inputs.do) / 7)
  const nitrateScore = inputs.nitrate / 10
  const phosphateScore = inputs.phosphate / 1
  const turbidityScore = inputs.turbidity / 100

  const prob = Math.min(95, Math.round(
    (tempScore * 0.2 + phScore * 0.15 + doScore * 0.25 + nitrateScore * 0.2 + phosphateScore * 0.1 + turbidityScore * 0.1) * 100
  ))

  return {
    bloom_probability: Math.max(5, prob),
    risk_level: prob < 30 ? 'Low' : prob < 65 ? 'Medium' : 'High',
    growth_rate: (prob / 100 * 2.5).toFixed(2),
    dominant_factor: doScore > nitrateScore ? 'Low Dissolved Oxygen' : 'Elevated Nitrate',
    confidence: 94,
    recommendations: prob < 30
      ? ['Continue regular monitoring', 'Maintain current feeding rates', 'Log data for trend analysis']
      : prob < 65
        ? ['Increase aeration by 20%', 'Reduce feeding rate by 15%', 'Monitor pH every 2 hours', 'Prepare partial water exchange']
        : ['Immediate aeration required', 'Halt feeding for 24 hours', 'Begin partial water exchange (30%)', 'Apply algaecide treatment', 'Alert nearby farm operators']
  }
}

export default function Prediction() {
  const [inputs, setInputs] = useState(defaultInputs)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handlePredict = async () => {
    setLoading(true)
    try {
      const res = await axios.post('/api/predict', inputs)
      setResult(res.data)
    } catch {
      // Use mock prediction if backend unavailable
      await new Promise(r => setTimeout(r, 1200))
      setResult(mockPredict(inputs))
    }
    setLoading(false)
  }

  const featureImportance = [
    { name: 'Dissolved O₂', value: 28 },
    { name: 'Temperature', value: 22 },
    { name: 'Nitrate', value: 20 },
    { name: 'pH', value: 15 },
    { name: 'Phosphate', value: 10 },
    { name: 'Turbidity', value: 5 },
  ]

  const radarData = paramConfig.map(p => ({
    metric: p.label,
    value: Math.round(((inputs[p.key] - p.min) / (p.max - p.min)) * 100)
  }))

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">AI Diagnostic Engine</h1>
        <p className="text-[#808080] mt-2 font-medium tracking-wide uppercase text-xs">Deep Learning Bloom Risk Assessment</p>
      </motion.div>

      <div className="grid md:grid-cols-12 gap-8">
        {/* Input Panel - Left Column */}
        <motion.div className="md:col-span-5 lg:col-span-4"
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <div className="glass-card p-8 flex flex-col h-full justify-between">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-full bg-[#E50914]/15 flex items-center justify-center">
                <span className="text-[#E50914] text-xl">🔬</span>
              </div>
              <h2 className="text-lg font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Telemetry Input</h2>
            </div>
            
            <div className="space-y-6 flex-1">
              {paramConfig.map(p => (
                <div key={p.key} className="group py-2 sm:py-2.5">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-400 group-hover:text-slate-200 transition-colors flex items-center gap-2">
                      <span>{p.icon}</span> {p.label}
                    </label>
                    <span className="text-white font-mono text-xs font-bold bg-white/5 px-2 py-0.5 rounded border border-[#2f2f2f]">
                      {inputs[p.key]}{p.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={p.min} max={p.max} step={p.step}
                    value={inputs[p.key]}
                    onChange={e => setInputs(prev => ({ ...prev, [p.key]: parseFloat(e.target.value) }))}
                    className="w-full h-2 bg-[#2c2c2c] rounded-full appearance-none cursor-pointer accent-[#E50914] hover:accent-[#ff0f1b] transition-all shadow-inner min-h-[44px]"
                  />
                  <div className="flex justify-between text-[9px] text-slate-600 mt-1 font-mono uppercase font-bold">
                    <span>{p.min} min</span><span>{p.max} max</span>
                  </div>
                </div>
              ))}
            </div>

            <button 
              onClick={handlePredict} 
              disabled={loading} 
              className="btn-primary w-full py-3.5 mt-8 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>⚙️</motion.span>
                  Analyzing Telemetry...
                </>
              ) : 'Execute Model Diagnosis'}
            </button>
          </div>
        </motion.div>

        {/* Results Panel - Right Column */}
        <div className="md:col-span-7 lg:col-span-8 flex flex-col gap-8">
          <AnimatePresence mode="wait">
            {!result ? (
              <motion.div key="empty" className="glass-card border-dashed p-12 text-center h-full flex flex-col items-center justify-center min-h-[500px]"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <div className="w-20 h-20 rounded-full bg-black/40 border border-[#2f2f2f] flex items-center justify-center text-4xl mb-6 text-slate-500">🧠</div>
                <h3 className="text-xl font-bold text-white tracking-tight mb-2 uppercase">Diagnostic Awaiting Ingestion</h3>
                <p className="text-[#808080] text-sm max-w-sm">Adjust telemetry sliders and execute model diagnostics to generate early-warning bio-bloom risk predictions.</p>
              </motion.div>
            ) : (
              <motion.div key="result" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 200, damping: 20 }}
                className="glass-card p-8 relative overflow-hidden">
                
                {/* Background Glow */}
                <div className={`absolute top-0 right-0 w-96 h-96 rounded-full blur-[100px] opacity-10 pointer-events-none ${
                    result.risk_level === 'High' ? 'bg-[#E50914]' : result.risk_level === 'Medium' ? 'bg-[#ff8a00]' : 'bg-white'
                }`} />

                <div className="flex items-center gap-3 mb-8 relative z-10">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    result.risk_level === 'High' ? 'bg-[#E50914]/15' : result.risk_level === 'Medium' ? 'bg-[#ff8a00]/15' : 'bg-white/10'
                  }`}>
                    <span className="text-xl">🎯</span>
                  </div>
                  <h2 className="text-lg font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Diagnostic Results</h2>
                </div>

                <div className="flex flex-col md:flex-row gap-8 items-center md:items-start relative z-10">
                  <div className="shrink-0 scale-105 flex flex-col items-center">
                    <RiskGauge probability={result.bloom_probability} size={200} />
                    <div className={`mt-5 px-5 py-1.5 rounded border text-xs font-bold uppercase tracking-wider ${
                      result.risk_level === 'High' ? 'text-[#E50914] border-[#E50914]/30 bg-[#E50914]/10 alert-pulse' : 
                      result.risk_level === 'Medium' ? 'text-[#ff8a00] border-[#ff8a00]/30 bg-[#ff8a00]/10' : 
                      'text-white border-white/20 bg-white/10'
                    }`}>
                      {result.risk_level} Risk
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-black/40 border border-[#2f2f2f] rounded p-4">
                        <p className="text-[10px] text-[#808080] font-bold uppercase tracking-wider mb-1">Confidence Score</p>
                        <p className="text-3xl font-black text-white">{result.confidence}%</p>
                      </div>
                      <div className="bg-black/40 border border-[#2f2f2f] rounded p-4">
                        <p className="text-[10px] text-[#808080] font-bold uppercase tracking-wider mb-1">Growth Kinetics</p>
                        <p className="text-3xl font-black text-white">{result.growth_rate}<span className="text-sm font-medium text-slate-500 ml-1">x/d</span></p>
                      </div>
                    </div>

                    <div className="bg-black/40 border border-[#2f2f2f] rounded p-5">
                      <p className="text-[10px] text-[#808080] font-bold uppercase tracking-wider mb-2">Primary Catalyst Identified</p>
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-[#ff8a00]/20 flex items-center justify-center shrink-0">
                          <span className="text-[#ff8a00] text-sm">⚠️</span>
                        </div>
                        <span className="text-[#ff8a00] font-bold text-sm tracking-wide">{result.dominant_factor}</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-bold text-white mb-3 uppercase tracking-wider">AI Mitigation Strategy</h3>
                      <div className="space-y-2.5">
                        {result.recommendations.map((rec, i) => (
                          <motion.div key={i}
                            initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 + i * 0.08 }}
                            className="flex items-start gap-3 text-xs text-[#e5e5e5] bg-black/40 border border-[#2f2f2f] px-4 py-3 rounded hover:bg-[#202020] transition-colors">
                            <span className="text-[#E50914] text-base leading-none mt-[-1px] font-black">›</span>
                            <span className="font-semibold">{rec}</span>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Feature Importance */}
            <motion.div className="glass-card p-6"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <h2 className="text-xs font-bold text-[#808080] mb-4 uppercase tracking-widest text-center">Random Forest Feature Weights</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={featureImportance} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" horizontal={false} />
                  <XAxis type="number" stroke="#555" tick={{ fontSize: 9, fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#808080" tick={{ fontSize: 10, fontWeight: 700 }} width={90} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#181818', border: '1px solid #2f2f2f', borderRadius: 6, fontSize: 11, fontWeight: 'bold', color: '#fff' }} cursor={{fill: 'rgba(255,255,255,0.02)'}} />
                  <Bar dataKey="value" fill="#E50914" radius={[0, 2, 2, 0]} name="Influence (%)" />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Radar */}
            <motion.div className="glass-card p-6"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <h2 className="text-xs font-bold text-[#808080] mb-4 uppercase tracking-widest text-center">Parameter Stress Index</h2>
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                  <PolarGrid stroke="#222" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: '#808080', fontSize: 9, fontWeight: 700 }} />
                  <Radar name="Stress Level" dataKey="value" stroke="#E50914" fill="#E50914" fillOpacity={0.15} strokeWidth={2} activeDot={{ r: 4, fill: '#fff' }} />
                </RadarChart>
              </ResponsiveContainer>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
