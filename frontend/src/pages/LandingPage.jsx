import React, { useState, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, MeshDistortMaterial, Stars, PerspectiveCamera } from '@react-three/drei'
import { useGlobalAnalytics } from '../hooks/queries'
import { formatNumber } from '../utils/format'

// --- 3D Scene Components ---
function FloatingCells() {
  const group = useRef()
  const cells = useMemo(() => {
    return Array.from({ length: 40 }).map(() => ({
      position: [Math.random() * 20 - 10, Math.random() * 20 - 10, Math.random() * 20 - 15],
      scale: Math.random() * 0.4 + 0.15,
      color: Math.random() > 0.5 ? '#E50914' : '#8B0000',
      speed: Math.random() * 0.2 + 0.1,
    }))
  }, [])

  useFrame(({ clock }) => {
    if (group.current) {
      group.current.rotation.y = clock.getElapsedTime() * 0.05
      group.current.rotation.x = clock.getElapsedTime() * 0.02
    }
  })

  return (
    <group ref={group}>
      {cells.map((props, i) => (
        <Float key={i} speed={props.speed * 5} rotationIntensity={2} floatIntensity={2}>
          <mesh position={props.position} scale={props.scale}>
            <sphereGeometry args={[1, 32, 32]} />
            <MeshDistortMaterial
              color={props.color}
              envMapIntensity={1}
              clearcoat={1}
              clearcoatRoughness={0.1}
              metalness={0.2}
              roughness={0.1}
              distort={0.4}
              speed={props.speed * 10}
              transparent
              opacity={0.7}
            />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

function Scene3D() {
  return (
    <div className="absolute inset-0 w-full h-full opacity-60 pointer-events-none z-0">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 10]} fov={60} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={2} color="#E50914" />
        <directionalLight position={[-10, -10, -5]} intensity={1} color="#8B0000" />
        <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />
        <FloatingCells />
      </Canvas>
    </div>
  )
}

// --- Animation Variants ---
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: 'easeOut' } }
}

const stagger = {
  visible: { transition: { staggerChildren: 0.12 } }
}

const features = [
  { icon: '🧠', title: 'AI Diagnostics', desc: 'Random Forest models estimate harmful algal bloom probability from live water-quality parameters.' },
  { icon: '⏱️', title: 'Risk Projections', desc: 'Hourly risk forecasts up to 72 hours ahead, with threshold reference lines for the threat window.' },
  { icon: '🌐', title: 'Digital Twin Sim', desc: 'Virtual 3D pond simulates ecosystem responses to temperature, pH, and nutrient spikes.' },
  { icon: '🔔', title: 'Smart Incident Logs', desc: 'Multi-level alert log registers environmental threshold breaches in real-time.' },
  { icon: '🗺️', title: 'Geo-Network Map', desc: 'Research map plots only real published coordinates from verified global datasets.' },
  { icon: '📈', title: 'Intelligence Center', desc: 'Deep analytics engine visualizes seasonal telemetry patterns and nutrient correlations.' },
]

const RESEARCH_HEADLINE = [
  { icon: '📚', title: 'Verified Research Datasets', desc: 'Five real public aquaculture datasets (Bangladesh, Colombia, Indonesia, India, Morocco) imported with full provenance — DOIs, licenses, authors, collection periods.' },
  { icon: '🔎', title: 'Honest Data, Never Invented', desc: 'No fabricated ponds, coordinates, timestamps, or sensor readings. Sources without published timestamps store NULL, and historical records are never relabeled as live.' },
  { icon: '🛡️', title: 'Live-Derived Analytics', desc: 'Every KPI, count, and quality statistic is computed live from PostgreSQL at request time — nothing hardcoded, nothing randomized.' },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const { data: global } = useGlobalAnalytics()
  const hasGlobal = Boolean(global)

  const globalStats = hasGlobal
    ? [
        { value: formatNumber(global.total_datasets), label: 'Verified Datasets' },
        { value: formatNumber(global.total_observations), label: 'Observations' },
        { value: formatNumber(global.total_locations), label: 'Sample Sites' },
        { value: formatNumber(global.by_country?.length ?? 0), label: 'Countries' },
      ]
    : [
        { value: '…', label: 'Verified Datasets' },
        { value: '…', label: 'Observations' },
        { value: '…', label: 'Sample Sites' },
        { value: '…', label: 'Countries' },
      ]

  const period = global?.observation_period || null
  const periodLabel =
    period?.start && period?.end
      ? `${new Date(period.start).getFullYear()} → ${new Date(period.end).getFullYear()}`
      : '—'

  return (
    <div className="min-h-screen bg-[#141414] text-white overflow-x-hidden relative scroll-smooth font-sans">
      
      {/* Netflix Style Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 sm:px-8 md:px-12 py-4 bg-gradient-to-b from-black/90 to-transparent">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo(0,0)}>
          <span className="text-2xl md:text-3xl font-black tracking-tighter text-[#E50914] uppercase font-sans select-none filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
            AQUABLOOM<span className="text-white font-medium text-lg ml-0.5 tracking-normal lowercase">ai</span>
          </span>
        </div>
        <button 
          onClick={() => navigate('/login')} 
          className="px-5 py-2.5 bg-[#E50914] hover:bg-[#ff0f1b] text-white font-bold text-xs rounded transition-all duration-200 uppercase tracking-wider min-h-[44px] flex items-center justify-center"
        >
          Enter App
        </button>
      </header>

      {/* Billboard Hero Section */}
      <section className="relative min-h-screen flex items-center justify-start overflow-hidden pt-24 pb-12 px-4 sm:px-12 md:px-24">
        {/* Background Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/40 to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-black/50 z-10 pointer-events-none" />
        <Scene3D />
        
        {/* Deep Crimson Ambient Glow */}
        <div className="absolute top-1/4 left-1/4 w-[30vw] h-[30vw] bg-[#E50914]/10 rounded-full blur-[120px] pointer-events-none z-0" />

        <motion.div
          className="relative z-20 max-w-3xl flex flex-col items-start"
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          {/* Original Label */}
          <motion.div variants={fadeUp} className="flex items-center gap-2 mb-4">
            <span className="w-5 h-7 bg-[#E50914] text-white font-black text-center text-lg flex items-center justify-center rounded-sm leading-none filter drop-shadow-md">A</span>
            <span className="text-[10px] sm:text-xs font-bold text-slate-300 uppercase tracking-[0.25em] font-sans">AquaBloom Original</span>
          </motion.div>

          {/* Blockbuster Title - Responsive Sizing using clamp() */}
          <motion.h1 
            variants={fadeUp} 
            className="text-[clamp(2.5rem,7.5vw,6.5rem)] font-black mb-4 sm:mb-6 leading-[0.9] tracking-tighter filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)] font-sans"
          >
            AQUA<br/>
            <span className="text-[#E50914] text-shadow-glow-red">BLOOM</span>
          </motion.h1>

          {/* Teaser Description - Responsive Sizing using clamp() */}
          <motion.p 
            variants={fadeUp} 
            className="text-[clamp(0.95rem,2vw,1.2rem)] text-[#e5e5e5] max-w-xl mb-8 leading-relaxed drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] font-medium font-sans"
          >
            In the quiet depths of aquaculture, a silent killer is blooming. Watch the AI-powered digital twin predict, simulate, and prevent bloom events to protect your aquaculture harvest in real-time.
          </motion.p>

          {/* Billboard Buttons - Touch friendly and flex-wrap */}
          <motion.div variants={fadeUp} className="flex flex-row flex-wrap w-full justify-start items-center gap-3 sm:gap-4">
            <button 
              onClick={() => navigate('/login')} 
              className="btn-netflix-billboard hover:scale-105 transition-transform min-h-[44px] text-xs sm:text-sm px-6 sm:px-8 py-2.5 sm:py-3"
            >
              <span className="text-base">▶</span> Mission Control
            </button>
            <button 
              onClick={() => navigate('/datasets')} 
              className="btn-netflix-info hover:scale-105 transition-transform min-h-[44px] text-xs sm:text-sm px-6 sm:px-8 py-2.5 sm:py-3"
            >
              <span className="text-base">🌍</span> Global Research Data
            </button>
            <a 
              href="#features" 
              className="btn-netflix-info hover:scale-105 transition-transform min-h-[44px] text-xs sm:text-sm px-6 sm:px-8 py-2.5 sm:py-3"
            >
              <span className="text-base">ℹ</span> More Info
            </a>
          </motion.div>

          {/* Mini Stats Banner — live from PostgreSQL */}
          <motion.div variants={fadeUp} className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8 mt-12 pt-8 border-t border-white/10 w-full max-w-xl">
            {globalStats.map((item, i) => (
              <div key={i} className="group">
                <div className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#E50914] mb-1 group-hover:scale-105 transition-transform">
                  {item.value}
                </div>
                <div className="text-[9px] font-bold text-slate-400 tracking-wider uppercase">{item.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Thriller Row: The Threat Section */}
      <section id="problem" className="py-20 px-4 sm:px-8 md:px-12 bg-[#141414] relative border-t border-[#232323]">
        <div className="max-w-[1600px] mx-auto">
          <motion.div className="mb-10" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
            <h2 className="section-title">The Silence of the Blooms</h2>
            <p className="section-subtitle">
              Harmful Algal Blooms (HABs) strike silently, causing mass mortality events overnight. Traditional monitoring is too slow to stop them.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: '💀', title: 'Mass Mortality die-offs', desc: 'Sudden oxygen depletion wipes out entire pond stocks in hours, leaving farmers devastated.' },
              { icon: '🚫', title: 'Toxin Contamination', desc: 'Toxins accumulate in seafood, causing market bans and massive reputational damage.' },
              { icon: '💸', title: 'Economic Ruin', desc: 'A multi-billion dollar problem globally. One bloom event can erase a year of hard work.' },
            ].map((item, i) => (
              <motion.div 
                key={i} 
                className="glass-card-hover p-6 sm:p-8 hover:border-[#E50914]/50 group"
                initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">{item.icon}</div>
                <h3 className="text-lg sm:text-xl font-bold text-white mb-3 uppercase tracking-wide">{item.title}</h3>
                <p className="text-[#808080] leading-relaxed text-xs sm:text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Spotlight Segment: The Solution */}
      <section id="solution" className="py-20 px-4 sm:px-8 md:px-12 bg-[#181818] relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_right,_var(--tw-gradient-stops))] from-[#2b0305]/20 via-[#181818] to-[#181818]" />
        
        <div className="relative max-w-[1600px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
              <div className="inline-block px-3 py-1 rounded bg-[#E50914]/15 border border-[#E50914]/30 text-[#E50914] text-xs font-bold tracking-widest mb-6 uppercase">
                Now Streaming
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-black text-white mb-6 uppercase tracking-tight leading-[1.1]">
                Predict the Future.<br/>
                <span className="text-[#E50914]">Secure the Harvest.</span>
              </h2>
              <p className="text-[#808080] text-sm sm:text-base leading-relaxed mb-8">
                AquaBloom AI ingests IoT telemetry and applies trained Machine Learning models to forecast bloom risk up to 72 hours ahead from live water-quality readings.
              </p>

              <div className="space-y-4">
                {[
                  'Real-time parameter ingestion (Temp, DO, pH, Nutrients)',
                  'Hourly risk forecasting up to 72 hours from trained Random Forest models',
                  'Automated mitigation advisories & alerts log',
                  'Digital Twin visual simulations'
                ].map((item, i) => (
                  <motion.div key={i} variants={fadeUp} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#E50914]/20 border border-[#E50914]/50 flex items-center justify-center flex-shrink-0">
                      <span className="text-[#E50914] text-[9px] font-bold">✓</span>
                    </div>
                    <span className="text-[#e5e5e5] font-semibold text-xs sm:text-sm">{item}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div className="space-y-6 w-full" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
              {hasGlobal ? (
                [
                  { label: 'Verified Research Datasets', value: formatNumber(global.total_datasets) },
                  { label: 'Imported Observations', value: formatNumber(global.total_observations) },
                  { label: 'Sample Locations', value: formatNumber(global.total_locations) },
                  { label: 'Collection Coverage', value: periodLabel },
                ].map((item, i) => (
                  <motion.div key={i} variants={fadeUp} className="glass-card p-5 sm:p-6">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-slate-300 text-xs sm:text-sm font-bold tracking-wide">{item.label}</span>
                      <span className="text-xl sm:text-2xl font-black text-[#E50914]">{item.value}</span>
                    </div>
                  </motion.div>
                ))
              ) : (
                <motion.div variants={fadeUp} className="glass-card p-5 sm:p-6 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                  Loading live research metrics…
                </motion.div>
              )}
              <motion.div variants={fadeUp} className="glass-card p-5 sm:p-6">
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-2">Source of truth</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  All figures are computed live from PostgreSQL (backend <span className="font-mono text-[#E50914]">/datasets/global-analytics</span>) over verified public research data — never hardcoded, never fabricated.
                </p>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Global Research Data */}
      <section id="research" className="py-20 px-4 sm:px-8 md:px-12 bg-[#141414] border-t border-[#232323]">
        <div className="max-w-[1600px] mx-auto">
          <motion.div className="mb-10" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
            <h2 className="section-title">Built on Real Global Data</h2>
            <p className="section-subtitle">
              Not a demo of invented readings — a research platform over verified public aquaculture datasets with full provenance.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {RESEARCH_HEADLINE.map((item, i) => (
              <motion.div
                key={i}
                className="glass-card-hover p-6 sm:p-8 hover:border-[#E50914]/50 group"
                initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">{item.icon}</div>
                <h3 className="text-lg sm:text-xl font-bold text-white mb-3 uppercase tracking-wide">{item.title}</h3>
                <p className="text-[#808080] leading-relaxed text-xs sm:text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>

          <div className="flex justify-center mt-10">
            <button
              onClick={() => navigate('/datasets')}
              className="px-8 py-4 bg-[#E50914] hover:bg-[#ff0f1b] text-white font-extrabold text-sm rounded shadow-xl shadow-[#E50914]/20 hover:scale-105 active:scale-95 transition-all duration-200 uppercase tracking-widest min-h-[44px]"
            >
              Explore the Research Registry
            </button>
          </div>
        </div>
      </section>

      {/* Netflix Movie Posters Row: Features Section */}
      <section id="features" className="py-20 px-4 sm:px-8 md:px-12 bg-[#141414] border-t border-[#232323]">
        <div className="max-w-[1600px] mx-auto">
          <motion.div className="mb-10" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
            <h2 className="section-title">Explore Core Categories</h2>
            <p className="section-subtitle">
              Browse through our modular components designed to provide complete control over pond ecosystem health.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {features.map((item, i) => (
              <motion.div 
                key={i}
                className="glass-card-hover p-4 sm:p-5 flex flex-col justify-between items-start aspect-[2/3] cursor-pointer hover:border-[#E50914] hover:shadow-[0_8px_20px_rgba(229,9,20,0.2)] group"
                initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} custom={i}
                onClick={() => navigate('/login')}
              >
                <div className="text-3xl sm:text-4xl mb-4 group-hover:scale-110 transition-transform">{item.icon}</div>
                <div className="mt-auto w-full">
                  <h3 className="text-sm sm:text-base font-extrabold text-white mb-2 uppercase tracking-wide group-hover:text-[#E50914] transition-colors">{item.title}</h3>
                  <p className="text-[#808080] text-[10px] sm:text-[11px] leading-relaxed line-clamp-4">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Netflix Call to Action */}
      <section className="py-20 px-4 sm:px-8 md:px-12 bg-gradient-to-t from-black to-[#141414] text-center border-t border-[#232323]">
        <div className="max-w-2xl mx-auto space-y-6">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-black uppercase text-white tracking-tight leading-[1.1]">Ready to Secure Your Yield?</h2>
          <p className="text-[#808080] text-xs sm:text-sm md:text-base leading-relaxed">
            Join modern aquaculture facilities mapping environmental risks and protecting harvests. Try early warning diagnostic simulations now.
          </p>
          <div className="pt-4">
            <button 
              onClick={() => navigate('/login')} 
              className="px-8 py-4 bg-[#E50914] hover:bg-[#ff0f1b] text-white font-extrabold text-sm sm:text-base rounded shadow-xl shadow-[#E50914]/20 hover:shadow-[#E50914]/40 hover:scale-105 active:scale-95 transition-all duration-200 uppercase tracking-widest min-h-[44px]"
            >
              Start Mission Control
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 md:px-12 bg-black border-t border-[#232323] text-center text-xs text-[#808080]">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-[#E50914] font-black tracking-tighter text-lg uppercase select-none">
            AQUABLOOM<span className="text-[#808080] text-xs font-normal ml-0.5 tracking-normal lowercase">ai</span>
          </div>
          <div className="flex flex-wrap justify-center gap-6">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Use</a>
            <a href="#" className="hover:text-white transition-colors">Contact Support</a>
          </div>
          <div>
            © {new Date().getFullYear()} AquaBloom AI Team. Built for Hackathon. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
