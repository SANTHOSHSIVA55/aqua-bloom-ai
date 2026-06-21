import React, { useState, useRef, useMemo } from 'react'
import { motion } from 'framer-motion'
import { ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'
import { Canvas, useFrame } from '@react-three/fiber'
import { MeshDistortMaterial, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'

// --- 3D Water Scene Component ---
const Pond3D = ({ bloomLevel, aeration }) => {
  const waterRef = useRef()
  const bubblesRef = useRef()

  // Dynamic colors based on bloom level (green bloom effect)
  const waterColor = useMemo(() => {
    const r = Math.round(10 + (bloomLevel / 100) * 40)
    const g = Math.round(140 + (bloomLevel / 100) * 70)
    const b = Math.round(180 - (bloomLevel / 100) * 140)
    return new THREE.Color(`rgb(${r}, ${g}, ${b})`)
  }, [bloomLevel])

  const bubbleData = useMemo(() => {
    return Array.from({ length: Math.floor(aeration * 1.5) }).map(() => ({
      position: [(Math.random() - 0.5) * 8, -2, (Math.random() - 0.5) * 8],
      speed: Math.random() * 0.05 + 0.02,
      offset: Math.random() * Math.PI * 2,
      scale: Math.random() * 0.1 + 0.05
    }))
  }, [aeration])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (waterRef.current) {
      waterRef.current.distort = 0.3 + (bloomLevel / 100) * 0.2 + (aeration / 100) * 0.2
      waterRef.current.speed = 2 + (aeration / 100) * 3
    }
    if (bubblesRef.current) {
      bubblesRef.current.children.forEach((child, i) => {
        const data = bubbleData[i]
        if (data) {
          child.position.y += data.speed
          child.position.x += Math.sin(t * 2 + data.offset) * 0.01
          if (child.position.y > 2) child.position.y = -2
        }
      })
    }
  })

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 4, 8]} fov={45} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[-10, 5, -5]} intensity={0.5} color="#E50914" />
      
      {/* Water Surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[12, 12, 64, 64]} />
        <MeshDistortMaterial
          ref={waterRef}
          color={waterColor}
          envMapIntensity={0.8}
          clearcoat={0.8}
          clearcoatRoughness={0.1}
          metalness={0.1}
          roughness={0.2}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Aeration Bubbles */}
      <group ref={bubblesRef}>
        {bubbleData.map((data, i) => (
          <mesh key={i} position={data.position} scale={data.scale}>
            <sphereGeometry args={[1, 16, 16]} />
            <meshPhysicalMaterial 
              color="#ffffff"
              transmission={0.9}
              opacity={1}
              metalness={0}
              roughness={0}
              ior={1.5}
              thickness={0.5}
            />
          </mesh>
        ))}
      </group>

      {/* Pond Floor/Walls */}
      <mesh position={[0, -2.5, 0]}>
        <cylinderGeometry args={[6, 5, 5, 32]} />
        <meshStandardMaterial color="#0f0f0f" metalness={0.5} roughness={0.8} side={THREE.BackSide} />
      </mesh>
    </>
  )
}

const simulate = (params) => {
  const tempFactor = Math.max(0, (params.temperature - 24) / 12)
  const nutrientFactor = (params.nutrients / 10)
  const aerationMitigation = params.aeration / 100
  const circulationMitigation = params.circulation / 100
  const feedingFactor = params.feedingRate / 10

  const bloomProb = Math.min(95, Math.round(
    (tempFactor * 0.25 + nutrientFactor * 0.35 + feedingFactor * 0.2) * 100 * (1 - aerationMitigation * 0.4) * (1 - circulationMitigation * 0.2)
  ))

  const oxygenRisk = Math.max(5, Math.round(
    60 - params.aeration * 0.4 - params.circulation * 0.2 + tempFactor * 20
  ))

  const survivalProb = Math.max(15, Math.round(
    90 - bloomProb * 0.5 - oxygenRisk * 0.3
  ))

  return { bloomProb: Math.max(5, bloomProb), oxygenRisk, survivalProb }
}

const scenarios = [
  { name: 'Baseline Monitor', icon: '📊', params: { temperature: 27, ph: 7.5, feedingRate: 5, nutrients: 5, aeration: 50, circulation: 50 } },
  { name: 'Heatwave Alert', icon: '🌡️', params: { temperature: 31, ph: 7.8, feedingRate: 5, nutrients: 5, aeration: 50, circulation: 50 } },
  { name: 'Nutrient Spike', icon: '🧪', params: { temperature: 27, ph: 7.5, feedingRate: 8, nutrients: 8, aeration: 50, circulation: 50 } },
  { name: 'Max Aeration', icon: '💨', params: { temperature: 27, ph: 7.5, feedingRate: 5, nutrients: 5, aeration: 95, circulation: 85 } },
]

const paramDefs = [
  { key: 'temperature', label: 'Temperature', icon: '🌡️', unit: '°C', min: 18, max: 38, step: 0.5 },
  { key: 'ph', label: 'pH Level', icon: '⚗️', unit: '', min: 5.5, max: 9.5, step: 0.1 },
  { key: 'feedingRate', label: 'Feeding Rate', icon: '🐟', unit: 'kg/d', min: 0, max: 10, step: 0.5 },
  { key: 'nutrients', label: 'Nutrient Load', icon: '🧪', unit: 'mg/L', min: 0, max: 10, step: 0.1 },
  { key: 'aeration', label: 'Aeration level', icon: '💨', unit: '%', min: 0, max: 100, step: 5 },
  { key: 'circulation', label: 'Water Circ.', icon: '🌀', unit: '%', min: 0, max: 100, step: 5 },
]

export default function Simulation() {
  const [params, setParams] = useState(scenarios[0].params)
  const [result, setResult] = useState(simulate(scenarios[0].params))

  const handleParamChange = (key, val) => {
    const newParams = { ...params, [key]: parseFloat(val) }
    setParams(newParams)
    setResult(simulate(newParams))
  }

  const applyScenario = (s) => {
    setParams(s.params)
    setResult(simulate(s.params))
  }

  const radarData = [
    { metric: 'Bloom Risk', value: result.bloomProb },
    { metric: 'O₂ Depletion', value: result.oxygenRisk },
    { metric: 'Survival', value: result.survivalProb },
    { metric: 'Aeration', value: params.aeration },
    { metric: 'Nutrients', value: params.nutrients * 10 },
  ]

  const isCurrentScenario = (s) => {
    return JSON.stringify(s.params) === JSON.stringify(params)
  }

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Digital Twin Simulation</h1>
        <p className="text-[#808080] mt-2 font-medium tracking-wide uppercase text-xs">Real-time 3D Pond Ecosystem What-If Analysis</p>
      </motion.div>

      {/* Quick Scenarios Row */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ delay: 0.1 }} 
        className="flex gap-3 flex-wrap"
      >
        {scenarios.map((s, i) => (
          <button 
            key={i} 
            onClick={() => applyScenario(s)}
            className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-all duration-200 border min-h-[44px] ${
              isCurrentScenario(s)
                ? 'bg-[#E50914] border-[#E50914] text-white shadow-md shadow-[#E50914]/20'
                : 'bg-[#808080]/10 border-[#2f2f2f] text-slate-300 hover:text-white hover:border-[#E50914]'
            }`}
          >
            <span className="text-base">{s.icon}</span> {s.name}
          </button>
        ))}
      </motion.div>

      <div className="grid md:grid-cols-12 gap-8">
        
        {/* Controls Panel - Left Column */}
        <motion.div 
          className="md:col-span-5 lg:col-span-4 space-y-8"
          initial={{ opacity: 0, x: -20 }} 
          animate={{ opacity: 1, x: 0 }} 
          transition={{ delay: 0.2 }}
        >
          {/* Environment Controls */}
          <div className="glass-card p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-full bg-[#E50914]/15 flex items-center justify-center">
                <span className="text-[#E50914] text-xl">⚙️</span>
              </div>
              <h2 className="text-lg font-extrabold text-white tracking-wider uppercase border-l-3 border-[#E50914] pl-3">Ecosystem Params</h2>
            </div>
            
            <div className="space-y-6">
              {paramDefs.map(p => (
                <div key={p.key} className="group py-2 sm:py-2.5">
                  <div className="flex justify-between mb-2">
                    <label className="text-xs font-bold text-slate-400 group-hover:text-slate-200 transition-colors flex items-center gap-2">
                      <span>{p.icon}</span> {p.label}
                    </label>
                    <span className="text-white font-mono text-xs font-bold bg-white/5 px-2 py-0.5 rounded border border-[#2f2f2f]">
                      {params[p.key]}{p.unit}
                    </span>
                  </div>
                  <input 
                    type="range" 
                    min={p.min} max={p.max} step={p.step}
                    value={params[p.key]}
                    onChange={e => handleParamChange(p.key, e.target.value)}
                    className="w-full h-2 bg-[#2c2c2c] rounded-full appearance-none cursor-pointer accent-[#E50914] hover:accent-[#ff0f1b] transition-all shadow-inner min-h-[44px]" 
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Ecosystem Radar */}
          <div className="glass-card p-6">
            <h2 className="text-xs font-bold text-[#808080] mb-4 uppercase tracking-widest text-center">Ecosystem Stress Radar</h2>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                <PolarGrid stroke="#222" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#808080', fontSize: 10, fontWeight: 700 }} />
                <Radar 
                  name="Status" 
                  dataKey="value" 
                  stroke="#E50914" 
                  fill="#E50914" 
                  fillOpacity={0.15} 
                  strokeWidth={2.5} 
                  activeDot={{ r: 4, fill: '#fff' }} 
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Virtual Pond Render + Result Badges - Right Column */}
        <motion.div 
          className="md:col-span-7 lg:col-span-8 flex flex-col gap-8"
          initial={{ opacity: 0, x: 20 }} 
          animate={{ opacity: 1, x: 0 }} 
          transition={{ delay: 0.3 }}
        >
          {/* Result Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Bloom Probability', value: result.bloomProb, unit: '%', icon: '🦠', color: result.bloomProb < 30 ? 'text-white' : result.bloomProb < 65 ? 'text-[#ff8a00]' : 'text-[#E50914]', glow: result.bloomProb >= 65 ? 'border-[#E50914]/40 alert-pulse' : 'border-[#2f2f2f]' },
              { label: 'O₂ Depletion Risk', value: result.oxygenRisk, unit: '%', icon: '💧', color: result.oxygenRisk < 30 ? 'text-white' : result.oxygenRisk < 65 ? 'text-[#ff8a00]' : 'text-[#E50914]', glow: 'border-[#2f2f2f]' },
              { label: 'Biomass Survival', value: result.survivalProb, unit: '%', icon: '🐟', color: result.survivalProb > 70 ? 'text-white' : result.survivalProb > 40 ? 'text-[#ff8a00]' : 'text-[#E50914]', glow: 'border-[#2f2f2f]' },
            ].map((r, i) => (
              <motion.div 
                key={`${i}-${result.bloomProb}`} 
                className={`glass-card p-6 rounded border ${r.glow} text-center shadow-lg`}
                animate={{ scale: [1, 1.01, 1] }} 
                transition={{ duration: 0.4 }}
              >
                <div className="inline-flex w-10 h-10 rounded bg-black/40 border border-[#2f2f2f] items-center justify-center text-xl mb-3 shadow-inner">{r.icon}</div>
                <p className={`text-3xl font-black tracking-tighter ${r.color}`}>{r.value}<span className="text-base ml-1 text-slate-500 font-bold">{r.unit}</span></p>
                <p className="text-[10px] font-bold text-[#808080] mt-2 uppercase tracking-wider">{r.label}</p>
              </motion.div>
            ))}
          </div>

          {/* 3D Visual Rendering Canvas Container */}
          <div className="flex-1 glass-card overflow-hidden shadow-2xl relative min-h-[300px] md:min-h-[450px] h-[350px] md:h-auto">
            <div className="absolute top-6 left-6 z-10 flex items-center gap-3 bg-black/60 px-4 py-2 rounded border border-[#2f2f2f]">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  result.bloomProb < 30 ? 'bg-white' : result.bloomProb < 65 ? 'bg-[#ff8a00]' : 'bg-[#E50914]'
                }`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  result.bloomProb < 30 ? 'bg-white' : result.bloomProb < 65 ? 'bg-[#ff8a00]' : 'bg-[#E50914]'
                }`}></span>
              </span>
              <h2 className="text-xs font-bold text-white uppercase tracking-wider">3D Digital Twin Visualizer</h2>
            </div>
            
            <div className="absolute top-6 right-6 z-10">
              <div className={`text-[10px] font-bold px-3 py-1.5 rounded border shadow-lg uppercase tracking-wider ${
                result.bloomProb < 30 ? 'text-white border-white/20 bg-white/10' : 
                result.bloomProb < 65 ? 'text-[#ff8a00] border-[#ff8a00]/30 bg-[#ff8a00]/10' : 
                'text-[#E50914] border-[#E50914]/30 bg-[#E50914]/10 alert-pulse'
              }`}>
                Status: {result.bloomProb < 30 ? 'Optimal' : result.bloomProb < 65 ? 'Warning' : 'Critical Bloom'}
              </div>
            </div>

            <div className="w-full h-full cursor-move">
              <Canvas shadows>
                <Pond3D bloomLevel={result.bloomProb} aeration={params.aeration} />
              </Canvas>
            </div>
            
            <div className="absolute bottom-6 left-0 right-0 text-center pointer-events-none">
              <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase bg-black/60 px-4 py-1.5 rounded border border-[#2f2f2f] inline-block">
                Drag to rotate camera view
              </p>
            </div>
          </div>

        </motion.div>
      </div>
    </div>
  )
}
