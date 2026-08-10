import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import EmptyState from '../components/ui/EmptyState'
import DataSourceBadge from '../components/datasets/DataSourceBadge'
import { useDatasets, useMapLocations } from '../hooks/queries'
import { formatNumber } from '../utils/format'

const COUNTRY_FLAGS = {
  BD: '🇧🇩', CO: '🇨🇴', ID: '🇮🇩', IN: '🇮🇳', MA: '🇲🇦',
}

function MapView({ locations, selected, onSelect }) {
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
    if (!mapLoaded || !window.L || !locations?.length) return
    const L = window.L
    const el = document.getElementById('leaflet-map')
    if (!el) return

    if (!mapRef.current) {
      const map = L.map('leaflet-map', { zoomControl: false }).setView([0, 60], 3)
      L.control.zoom({ position: 'bottomright' }).addTo(map)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB',
        maxZoom: 19,
      }).addTo(map)
      mapRef.current = map
    }

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    locations.forEach((loc) => {
      const lat = Number(loc.latitude)
      const lng = Number(loc.longitude)
      if (Number.isNaN(lat) || Number.isNaN(lng)) return

      L.circleMarker([lat, lng], {
        radius: 26,
        fillColor: '#E50914',
        color: 'transparent',
        weight: 0,
        opacity: 0,
        fillOpacity: 0.1,
        className: 'pulse-marker',
      }).addTo(mapRef.current)

      const circle = L.circleMarker([lat, lng], {
        radius: 10,
        fillColor: '#E50914',
        color: '#fff',
        weight: 1.5,
        opacity: 1,
        fillOpacity: 0.85,
      }).addTo(mapRef.current)

      circle.bindTooltip(
        `<div style="background:#181818;border:1px solid #E50914;border-radius:6px;padding:12px;min-width:190px;color:white;font-family:ui-sans-serif, system-ui, sans-serif;box-shadow: 0 10px 25px rgba(0,0,0,0.85);">
          <div style="font-weight:900;margin-bottom:6px;color:#E50914;font-size:13px;letter-spacing:0.5px;text-transform:uppercase;">${loc.name}</div>
          <div style="font-size:10px;color:#808080;margin-bottom:8px;text-transform:uppercase;font-weight:700;letter-spacing:1px;">${loc.dataset_name}</div>
          <div style="font-size:10px;color:#e5e5e5;font-weight:600;">📍 ${loc.country_name} · ${loc.location_type}</div>
          ${loc.area_ha && Number(loc.area_ha) > 0 ? `<div style="font-size:10px;color:#e5e5e5;font-weight:600;margin-top:3px;">📐 ${loc.area_ha} ha</div>` : ''}
        </div>`,
        { permanent: false, direction: 'top', opacity: 1, className: 'custom-tooltip' },
      )

      circle.on('click', () => {
        onSelect(loc)
        mapRef.current.flyTo([lat, lng], 12, { duration: 1.5, easeLinearity: 0.25 })
      })

      markersRef.current.push(circle)
    })

    if (locations.length > 1) {
      const bounds = L.latLngBounds(locations.map((l) => [Number(l.latitude), Number(l.longitude)]))
      mapRef.current.fitBounds(bounds, { padding: [40, 40] })
    }

    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
    }
  }, [mapLoaded, locations, onSelect])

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
    </>
  )
}

export default function RiskMap() {
  const [selected, setSelected] = useState(null)
  const { data: locationsData, isLoading, isError, error, refetch } = useMapLocations()
  const { data: datasetsData } = useDatasets()

  const locations = locationsData || []
  const datasets = datasetsData?.datasets || []

  const mappedCount = locations.length
  const withoutCoords = datasets.filter((d) => d.counts?.locations > 0 && !locations.some((l) => l.dataset_id === d.id))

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

  return (
    <div className="p-6 md:p-12 max-w-[1600px] mx-auto space-y-8 md:space-y-10 pt-24 flex flex-col h-auto md:h-[calc(100vh-80px)] font-sans bg-[#141414]">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="border-b border-[#2f2f2f] pb-6 shrink-0 relative z-10">
        <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Global Research Map</h1>
        <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">
          Verified public-data sample locations · Real coordinates only · {formatNumber(mappedCount)} mapped sites
        </p>
      </motion.div>

      {isLoading ? (
        <Loading label="Loading geospatial grid..." />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 flex-1 min-h-[400px]">
          {/* Map Area */}
          <motion.div className="md:col-span-7 lg:col-span-8 md:order-2 glass-card overflow-hidden shadow-2xl relative h-[320px] md:h-auto"
            initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
            <div className="absolute top-6 left-6 z-[400] bg-black/80 px-4 py-2 border border-[#2f2f2f] rounded shadow-lg flex items-center gap-3">
              <span className="w-2 h-2 bg-[#E50914] rounded-full shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
              <span className="text-[9px] font-bold text-white tracking-widest uppercase">Real Coordinates Only</span>
            </div>

            {locations.length > 0 ? (
              <MapView locations={locations} selected={selected} onSelect={setSelected} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <EmptyState icon="🗺️" title="No geolocated sites" message="None of the verified datasets published coordinates. Locations appear here only when real latitude/longitude values exist." />
              </div>
            )}
          </motion.div>

          {/* Sidebar */}
          <motion.div className="md:col-span-5 lg:col-span-4 md:order-1 flex flex-col gap-6 h-[400px] md:h-full"
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
            <AnimatePresence mode="wait">
              {selected ? (
                <motion.div
                  key="detail"
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                  className="glass-card p-6 shadow-2xl shrink-0 relative overflow-hidden h-full overflow-y-auto">
                  <div className="flex justify-between items-start mb-6">
                    <div className="min-w-0">
                      <h3 className="text-2xl font-black text-white tracking-tight">{selected.name}</h3>
                      <p className="text-[10px] text-slate-500 font-mono mt-1 uppercase font-bold break-all">
                        {selected.country_name} · LAT {selected.latitude} · LNG {selected.longitude}
                      </p>
                    </div>
                    <button onClick={() => setSelected(null)} className="w-11 h-11 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-full transition-colors text-slate-300 min-h-[44px] min-w-[44px]" aria-label="Close details">
                      ✕
                    </button>
                  </div>

                  <div className="space-y-3 text-xs mb-6">
                    {[
                      ['📚', 'Dataset', selected.dataset_name],
                      ['🏷️', 'Type', selected.location_type],
                      ['📐', 'Area', selected.area_ha && Number(selected.area_ha) > 0 ? `${selected.area_ha} ha` : '—'],
                    ].map(([icon, k, v]) => (
                      <div key={k} className="flex justify-between items-center gap-3 border-b border-[#2f2f2f] pb-2 font-semibold">
                        <span className="text-slate-400 flex items-center gap-2 text-[10px] uppercase tracking-wider"><span>{icon}</span> {k}</span>
                        <span className="text-white text-right">{v}</span>
                      </div>
                    ))}
                  </div>

                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-relaxed">
                    🔵 This site is geolocated from a verified public research dataset.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="glass-card p-6 flex-1 flex flex-col h-full overflow-hidden">
                  <div className="flex items-center gap-3 mb-6 shrink-0">
                    <span className="text-xl">🌍</span>
                    <h2 className="text-base font-extrabold text-white tracking-wider uppercase border-l-[3px] border-[#E50914] pl-3">Geolocated Sites</h2>
                  </div>

                  <div className="space-y-3 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                    {locations.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-8">No site coordinates published by the verified datasets.</p>
                    ) : (
                      locations.map((loc) => (
                        <button key={loc.id} onClick={() => setSelected(loc)}
                          className="w-full bg-black/40 border border-[#2f2f2f] hover:border-[#E50914]/50 hover:bg-[#202020] p-4 rounded text-left transition-all group min-h-[44px]">
                          <div className="flex items-center justify-between mb-2 gap-2">
                            <span className="text-xs font-bold text-white group-hover:text-[#E50914] transition-colors uppercase tracking-wide truncate">{loc.name}</span>
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded border border-[#E50914]/40 bg-[#E50914]/10 text-[#E50914] whitespace-nowrap">
                              {COUNTRY_FLAGS[loc.country_code] || '🌐'} {loc.country_code}
                            </span>
                          </div>
                          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider truncate">{loc.dataset_name} · {loc.location_type}</p>
                          <p className="text-[9px] text-slate-500 font-mono mt-1">LAT {loc.latitude} · LNG {loc.longitude}</p>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="mt-4 pt-4 border-t border-[#2f2f2f] text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest shrink-0">
                    {formatNumber(locations.length)} Sites with Published Coordinates
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}

      {withoutCoords.length > 0 && (
        <div className="bg-black/40 border border-[#2f2f2f] rounded-lg p-5 shrink-0 relative z-10">
          <h2 className="text-xs font-extrabold text-white tracking-wider uppercase mb-3 border-l-[3px] border-[#E50914] pl-3">
            Datasets without Published Coordinates
          </h2>
          <p className="text-[10px] text-slate-500 font-medium mb-3">
            These datasets contain sample locations, but the source did not publish latitude/longitude. They are shown as tables, not mapped points, to keep every coordinate honest.
          </p>
          <div className="space-y-3">
            {withoutCoords.map((d) => (
              <div key={d.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#141414] border border-[#1f1f1f] rounded p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl shrink-0">{COUNTRY_FLAGS[d.country_code] || '🌐'}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white uppercase tracking-wide truncate">{d.name}</p>
                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                      {formatNumber(d.counts?.locations ?? 0)} locations · {formatNumber(d.counts?.total ?? 0)} observations
                    </p>
                  </div>
                </div>
                <DataSourceBadge dataset={d} compact />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
