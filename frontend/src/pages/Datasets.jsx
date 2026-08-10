import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import DataSourceBadge from '../components/datasets/DataSourceBadge'
import DataModeSelector from '../components/datasets/DataModeSelector'
import { useDatasets, useGlobalAnalytics } from '../hooks/queries'
import { formatNumber } from '../utils/format'

const COUNTRY_FLAGS = {
  BD: '🇧🇩', CO: '🇨🇴', ID: '🇮🇩', IN: '🇮🇳', MA: '🇲🇦',
}

const CATEGORY_LABELS = {
  POND_WATER: 'Pond Water Quality',
  ENVIRONMENTAL: 'Environmental',
  AQUAPONIC: 'Aquaponic',
}

export default function Datasets() {
  const [country, setCountry] = useState('all')
  const [dataMode, setDataMode] = useState('global_research')

  const { data, isLoading, isError, error, refetch } = useDatasets()
  const { data: analytics, isError: analyticsError } = useGlobalAnalytics()

  const datasets = useMemo(
    () => (data?.datasets || []).filter((d) => country === 'all' || d.country_code === country),
    [data, country],
  )

  const countries = useMemo(() => {
    const map = new Map()
    ;(data?.datasets || []).forEach((d) => {
      if (!map.has(d.country_code)) map.set(d.country_code, { code: d.country_code, name: d.country_name })
    })
    return [...map.values()]
  }, [data])

  const totalObservations = analytics?.total_observations ?? 0
  const totalLocations = analytics?.total_locations ?? 0
  const totalPonds = analytics?.total_ponds ?? 0

  return (
    <div className="min-h-screen bg-[#141414] font-sans">
      <DatasetsNav />

      <div className="p-4 sm:p-8 md:p-12 pt-24 max-w-[1600px] mx-auto space-y-8 md:space-y-10">
        <div className="border-b border-[#2f2f2f] pb-6 space-y-6">
          <div>
            <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">
              Global Research Data
            </h1>
            <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">
              Verified public aquaculture datasets · Provenance-preserved · Never relabeled as live
            </p>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <DataModeSelector value={dataMode} onChange={setDataMode} />
            {dataMode === 'live_sensors' && (
              <div className="flex items-center gap-3 bg-black/40 border border-[#2f2f2f] rounded p-4 max-w-xl">
                <span className="text-2xl">📡</span>
                <div>
                  <p className="text-xs font-extrabold text-white uppercase tracking-wider">No live sensors connected</p>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">
                    All datasets shown here are verified public/historical research data. Live sensor streams will appear here when connected.
                  </p>
                </div>
              </div>
            )}
          </div>

          {analyticsError ? null : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Verified Datasets', value: analytics?.total_datasets ?? 0, icon: '📚' },
                { label: 'Observations', value: totalObservations, icon: '📊' },
                { label: 'Sample Locations', value: totalLocations, icon: '📍' },
                { label: 'Research Ponds', value: totalPonds, icon: '🏞️' },
              ].map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.06 }}
                  className="glass-card p-4 sm:p-5 border border-[#2f2f2f]"
                >
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">{s.icon} {s.label}</p>
                  <p className="text-2xl sm:text-3xl font-black text-white tracking-tighter">{formatNumber(s.value)}</p>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCountry('all')}
            className={`px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider transition-all min-h-[32px] ${
              country === 'all' ? 'bg-[#E50914] text-white' : 'bg-black/40 border border-[#2f2f2f] text-slate-400 hover:text-white'
            }`}
          >
            🌐 All Countries
          </button>
          {countries.map((c) => (
            <button
              key={c.code}
              onClick={() => setCountry(c.code)}
              className={`px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider transition-all min-h-[32px] ${
                country === c.code ? 'bg-[#E50914] text-white' : 'bg-black/40 border border-[#2f2f2f] text-slate-400 hover:text-white'
              }`}
            >
              {COUNTRY_FLAGS[c.code] || '🌐'} {c.name}
            </button>
          ))}
        </div>

        {isLoading ? (
          <Loading label="Loading research registry..." />
        ) : isError ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : datasets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="text-5xl mb-4 opacity-50">🗄️</span>
            <h3 className="text-lg font-bold text-white uppercase tracking-tight">No datasets found</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {datasets.map((d, i) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to={`/datasets/${d.id}`}
                  className="block bg-black/40 border border-[#2f2f2f] hover:border-[#E50914]/50 hover:bg-[#1a1a1a] rounded-lg p-5 sm:p-6 transition-all group h-full"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-3xl shrink-0">{COUNTRY_FLAGS[d.country_code] || '🌐'}</span>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-black text-white group-hover:text-[#E50914] transition-colors uppercase tracking-tight leading-tight">
                          {d.name}
                        </h3>
                        {d.original_name && (
                          <p className="text-[10px] text-slate-500 font-medium mt-0.5 truncate">“{d.original_name}”</p>
                        )}
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">
                          {d.country_name}{d.region ? ` · ${d.region}` : ''} · {CATEGORY_LABELS[d.data_category] || d.data_category}
                        </p>
                      </div>
                    </div>
                  </div>

                  <DataSourceBadge dataset={d} compact />

                  <p className="text-xs text-slate-400 leading-relaxed mt-3 line-clamp-2">{d.description}</p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                    {[
                      { label: 'Telemetry', value: d.counts?.telemetry ?? 0 },
                      { label: 'Fish', value: d.counts?.fish ?? 0 },
                      { label: 'Environmental', value: d.counts?.environmental ?? 0 },
                      { label: 'Locations', value: d.counts?.locations ?? 0 },
                    ].map((s) => (
                      <div key={s.label} className="bg-black/40 rounded border border-[#1f1f1f] p-2 text-center">
                        <p className="text-sm font-black text-white">{formatNumber(s.value)}</p>
                        <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#1f1f1f]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider truncate">
                        {d.data_source?.name}
                      </span>
                    </div>
                    <span className="text-[9px] font-extrabold text-[#E50914] uppercase tracking-wider shrink-0">
                      View Registry →
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function DatasetsNav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-[100] bg-[#141414]/95 border-b border-[#282828] backdrop-blur">
      <div className="flex items-center justify-between px-4 sm:px-8 md:px-12 py-4 max-w-[1600px] mx-auto">
        <Link to="/" className="flex items-center gap-1 group py-2">
          <span className="text-2xl md:text-3xl font-black tracking-tighter text-[#E50914] uppercase font-sans select-none">
            AQUABLOOM<span className="text-white font-medium text-lg ml-0.5 tracking-normal lowercase">ai</span>
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/datasets"
            className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#E50914] border-b-2 border-[#E50914]"
          >
            Research Data
          </Link>
          <Link
            to="/login"
            className="px-4 py-2 bg-white hover:bg-white/80 text-black font-extrabold text-[10px] rounded uppercase tracking-wider transition-transform hover:scale-105 min-h-[44px] flex items-center"
          >
            Sign In
          </Link>
        </div>
      </div>
    </nav>
  )
}
