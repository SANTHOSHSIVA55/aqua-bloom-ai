import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import EmptyState from '../components/ui/EmptyState'
import { usePonds } from '../hooks/queries'
import { riskByProbability } from '../utils/risk'

const getRiskColor = (r) => (r < 30 ? '#ffffff' : r < 55 ? '#ff8a00' : '#E50914')
const getRiskLabel = (r) => (r < 30 ? 'Safe Zone' : r < 55 ? 'Elevated Risk' : 'Critical Danger')

function MapView({ ponds, selected, onSelect }) {
  const [mapLoaded, setMapLoaded] = useState(false)
  const mapRef = useRef(null)
  const markersRef = useRef([])

  useEffect(() => {
    if (!document.querySelector('link[data-leaflet-css]')) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      link.setAttribute('data-leaflet-css', 'true')
      document.head.appendChild(link)
    }
    if (window.L) {
      setMapLoaded(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.onload = () => setMapLoaded(true)
    document.head.appendChild(script)
  }, [])

  useEffect(() => {
    if (!mapLoaded || !window.L || !ponds?.length) return
    const L = window.L
    const el = document.getElementById('leaflet-map')
    if (!el) return

    if (!mapRef.current) {
      const map = L.map('leaflet-map', { zoomControl: false }).setView([19.5, -89], 8)
      L.control.zoom({ position: 'bottomright' }).addTo(map)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB',
        maxZoom: 19,
      }).addTo(map)
      L.GridLayer.include({
        createTile(coords) {
          const tile = document.createElement('div')
          tile.style.outline = '1px solid rgba(229, 9, 20, 0.03)'
          return tile
        },
      })
      new L.GridLayer().addTo(map)
      mapRef.current = map
    }

    // Remove previous markers, keep map instance.
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    ponds.forEach((pond) => {
      const lat = Number(pond.latitude)
      const lng = Number(pond.longitude)
      if (Number.isNaN(lat) || Number.isNaN(lng)) return
      const risk = pond.bloom_probability ?? 0
      const color = getRiskColor(risk)

      L.circleMarker([lat, lng], {
        radius: 26,
        fillColor: color,
        color: 'transparent',
        weight: 0,
        opacity: 0,
        fillOpacity: 0.1,
        className: 'pulse-marker',
      }).addTo(mapRef.current)

      const circle = L.circleMarker([lat, lng], {
        radius: 10,
        fillColor: color,
        color: '#fff',
        weight: 1.5,
        opacity: 1,
        fillOpacity: 0.85,
      }).addTo(mapRef.current)

      const reading = pond.latest || {}
      circle.bindTooltip(
        `<div style="background:#181818;border:1px solid ${color === '#ffffff' ? '#2f2f2f' : color};border-radius:6px;padding:12px;min-width:180px;color:white;font-family:ui-sans-serif, system-ui, sans-serif;box-shadow: 0 10px 25px rgba(0,0,0,0.85);">
          <div style="font-weight:900;margin-bottom:6px;color:${color === '#ffffff' ? '#fff' : color};font-size:13px;letter-spacing:0.5px;text-transform:uppercase;">${pond.name}</div>
          <div style="font-size:10px;color:#808080;margin-bottom:8px;text-transform:uppercase;font-weight:700;letter-spacing:1px;">Risk Score: <span style="color:#fff;font-size:12px;">${risk}%</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:10px;color:#e5e5e5;font-weight:600;">
            <div>🌡️ ${reading.temperature ?? '—'}°C</div>
            <div>⚗️ pH ${reading.ph ?? '—'}</div>
            <div>💧 ${reading.do ?? '—'} mg/L</div>
            <div style="grid-column: span 2; margin-top:4px;color:#808080;">🐟 Spec: ${pond.species ?? '—'}</div>
          </div>
        </div>`,
        { permanent: false, direction: 'top', opacity: 1, className: 'custom-tooltip' },
      )

      circle.on('click', () => {
        onSelect(pond)
        mapRef.current.flyTo([lat, lng], 12, { duration: 1.5, easeLinearity: 0.25 })
      })

      markersRef.current.push(circle)
    })

    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
    }
  }, [mapLoaded, ponds, onSelect])

  return (
    <>
      <div id="leaflet-map" className="w-full h-full bg-[#141414] z-0" />
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#141414]/90 z-[500]">
          <div className="flex flex-col items-center">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }} className="w-12 h-12 border-4 border-[#2f2f2f] border-t-[#E50914] rounded-full mb-4" />
            <span className="text-[#808080] font-bold uppercase tracking-widest text-xs">Initializing Geospatial Network...</span>
          </div>
        </div>
      )}
      {ponds?.length > 0 && selected && mapRef.current && (
        <button
          onClick={() => {
            mapRef.current.flyTo([19.5, -89], 8, { duration: 1.5 })
          }}
          className="absolute bottom-6 left-6 z-[400] px-4 py-2 bg-black/80 border border-[#2f2f2f] rounded text-[9px] font-bold text-white uppercase tracking-widest hover:bg-black min-h-[44px]"
        >
          Reset View
        </button>
      )}
    </>
  )
}

export default function RiskMap() {
  const [selected, setSelected] = useState(null)
  const { data: ponds, isLoading, isError, error, refetch } = usePonds()

  const summary = {
    high: (ponds || []).filter((p) => (p.bloom_probability ?? 0) >= 55).length,
    medium: (ponds || []).filter((p) => (p.bloom_probability ?? 0) >= 30 && (p.bloom_probability ?? 0) < 55).length,
    safe: (ponds || []).filter((p) => (p.bloom_probability ?? 0) < 30).length,
  }

  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `
      .custom-tooltip { background: transparent !important; border: none !important; box-shadow: none !important; }
      .leaflet-tooltip-top:before { border-top-color: #181818 !important; bottom: -8px !important; }
      @keyframes pulse-map {
        0% { transform: scale(1); opacity: 0.8; }
        50% { transform: scale(1.4); opacity: 0.15; }
        100% { transform: scale(1); opacity: 0.8; }
      }
      path.pulse-marker { transform-origin: center; transform-box: fill-box; animation: pulse-map 2.5s infinite ease-in-out; }
    `
    document.head.appendChild(style)
    return () => document.head.removeChild(style)
  }, [])

  const selectedReading = selected?.latest || {}

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-8 md:space-y-10 pt-24 flex flex-col h-auto md:h-[calc(100vh-80px)] font-sans bg-[#141414]">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6 shrink-0 relative z-10">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Geospatial Intelligence</h1>
        <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">Real-time Sensor Overlay Network · {ponds?.length ?? 0} monitored sites</p>
      </motion.div>

      {isLoading ? (
        <Loading label="Loading geospatial grid..." />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : (
        <>
          {/* Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0 relative z-10">
            {[
              { label: 'Critical Danger', count: summary.high, color: 'text-[#E50914]', bg: 'bg-[#E50914]/15', border: 'border-[#E50914]/30' },
              { label: 'Elevated Risk', count: summary.medium, color: 'text-[#ff8a00]', bg: 'bg-[#ff8a00]/10', border: 'border-[#ff8a00]/30' },
              { label: 'Safe Zones', count: summary.safe, color: 'text-white', bg: 'bg-white/5', border: 'border-white/10' },
            ].map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }}
                className={`glass-card p-5 text-center border relative overflow-hidden group ${s.border}`}>
                <div className={`absolute inset-0 opacity-10 transition-opacity group-hover:opacity-20 ${s.bg}`} />
                <p className={`text-4xl font-black relative z-10 ${s.color}`}>{s.count}</p>
                <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-1 relative z-10">{s.label}</p>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 flex-1 min-h-[400px]">
            {/* Map Area */}
            <motion.div className="md:col-span-7 lg:col-span-8 md:order-2 glass-card overflow-hidden shadow-2xl relative h-[320px] md:h-auto"
              initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
              <div className="absolute top-6 left-6 z-[400] bg-black/80 px-4 py-2 border border-[#2f2f2f] rounded shadow-lg flex items-center gap-3">
                <span className="w-2 h-2 bg-[#E50914] rounded-full animate-pulse shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
                <span className="text-[9px] font-bold text-white tracking-widest uppercase">Live Tracking</span>
              </div>

              {ponds && ponds.length > 0 ? (
                <MapView ponds={ponds} selected={selected} onSelect={setSelected} />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <EmptyState icon="🗺️" title="No ponds to map" message="Add pond locations with latitude and longitude to populate the geospatial overlay." />
                </div>
              )}
            </motion.div>

            {/* Left Sidebar */}
            <motion.div className="md:col-span-5 lg:col-span-4 md:order-1 flex flex-col gap-6 h-[400px] md:h-full"
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
              <AnimatePresence mode="wait">
                {selected ? (
                  <motion.div
                    key="detail"
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                    className="glass-card p-6 shadow-2xl shrink-0 relative overflow-hidden h-full overflow-y-auto">
                    <div className={`absolute top-0 right-0 w-48 h-48 rounded-full blur-[80px] opacity-10 pointer-events-none ${
                      (selected.bloom_probability ?? 0) >= 55 ? 'bg-[#E50914]' : (selected.bloom_probability ?? 0) >= 30 ? 'bg-[#ff8a00]' : 'bg-white'
                    }`} />

                    <div className="flex justify-between items-start mb-6 relative z-10">
                      <div>
                        <h3 className="text-2xl font-black text-white tracking-tight">{selected.name}</h3>
                        <p className="text-[10px] text-slate-500 font-mono mt-1 uppercase font-bold">
                          {selected.location || ''} · LAT {selected.latitude} · LNG {selected.longitude}
                        </p>
                      </div>
                      <button onClick={() => setSelected(null)} className="w-11 h-11 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-full transition-colors text-slate-300 min-h-[44px] min-w-[44px]" aria-label="Close details">
                        ✕
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-6 relative z-10">
                      <div className="bg-black/40 rounded p-3 border border-[#2f2f2f]">
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">Risk Score</p>
                        <p className={`text-2xl font-black ${(selected.bloom_probability ?? 0) >= 55 ? 'text-[#E50914]' : (selected.bloom_probability ?? 0) >= 30 ? 'text-[#ff8a00]' : 'text-white'}`}>
                          {selected.bloom_probability ?? '—'}%
                        </p>
                      </div>
                      <div className="bg-black/40 rounded p-3 border border-[#2f2f2f]">
                        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">Status</p>
                        <p className={`text-xs font-bold mt-1.5 uppercase ${(selected.bloom_probability ?? 0) >= 55 ? 'text-[#E50914]' : (selected.bloom_probability ?? 0) >= 30 ? 'text-[#ff8a00]' : 'text-white'}`}>
                          {getRiskLabel(selected.bloom_probability ?? 0)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 text-xs relative z-10 mb-6">
                      {[
                        ['🌡️', 'Temperature', `${selectedReading.temperature ?? '—'}°C`],
                        ['⚗️', 'pH Level', selectedReading.ph ?? '—'],
                        ['💧', 'Dissolved O₂', `${selectedReading.do ?? '—'} mg/L`],
                        ['🐟', 'Target Species', selected.species || '—'],
                        ['📐', 'Surface Area', selected.area_ha ? `${selected.area_ha} ha` : '—'],
                      ].map(([icon, k, v]) => (
                        <div key={k} className="flex justify-between items-center border-b border-[#2f2f2f] pb-2 font-semibold">
                          <span className="text-slate-400 flex items-center gap-2 text-[10px] uppercase tracking-wider"><span>{icon}</span> {k}</span>
                          <span className="text-white">{v}</span>
                        </div>
                      ))}
                    </div>

                    <div className={`p-4 rounded text-[11px] font-bold leading-relaxed border relative z-10 ${
                      (selected.bloom_probability ?? 0) >= 55 ? 'bg-[#E50914]/10 border-[#E50914]/30 text-[#E50914] alert-pulse'
                      : (selected.bloom_probability ?? 0) >= 30 ? 'bg-[#ff8a00]/10 border-[#ff8a00]/30 text-[#ff8a00]'
                      : 'bg-white/5 border-white/20 text-white'
                    }`}>
                      {(selected.bloom_probability ?? 0) >= 55 ? '🚨 CRITICAL PROTOCOL REQUIRED: Initiate emergency aeration grid. Halt automated feeding systems immediately.'
                        : (selected.bloom_probability ?? 0) >= 30 ? '⚠️ ELEVATED ALERT: Increase aeration cycles by 20%. Increase monitoring frequency.'
                        : '✅ NOMINAL: Biomass parameters optimal. Maintain standard operational procedures.'}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="list"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="glass-card p-6 flex-1 flex flex-col h-full overflow-hidden">
                    <div className="flex items-center gap-3 mb-6 shrink-0">
                      <span className="text-xl">📡</span>
                      <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-[3px] border-[#E50914] pl-3">Active Nodes</h2>
                    </div>

                    <div className="space-y-3 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                      {(ponds || []).map((pond) => {
                        const risk = pond.bloom_probability ?? 0
                        const color = getRiskColor(risk)
                        return (
                          <button key={pond.id} onClick={() => setSelected(pond)}
                            className="w-full bg-black/40 border border-[#2f2f2f] hover:border-[#E50914]/50 hover:bg-[#202020] p-4 rounded text-left transition-all group min-h-[44px]">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-white group-hover:text-[#E50914] transition-colors uppercase tracking-wide">{pond.name}</span>
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded border" style={{
                                color,
                                borderColor: `${color}30`,
                                backgroundColor: `${color}10`,
                              }}>
                                {getRiskLabel(risk)}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-1.5 bg-[#2c2c2c] rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${risk}%`, backgroundColor: color }} />
                              </div>
                              <span className="text-[10px] font-black w-8 text-right" style={{ color }}>{risk}%</span>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                    <div className="mt-4 pt-4 border-t border-[#2f2f2f] text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest shrink-0">
                      {(ponds || []).length} Modules Online
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </>
      )}
    </div>
  )
}
