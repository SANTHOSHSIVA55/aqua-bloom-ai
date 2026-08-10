import React from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { usePonds } from '../../hooks/queries'
import { riskByProbability } from '../../utils/risk'
import Loading from '../ui/Loading'
import ErrorState from '../ui/ErrorState'

const RESEARCH_CAP = 8

function PondButton({ pond, active, onSelect }) {
  const isResearch = pond.data_type === 'public_research'
  const style = isResearch ? { color: '#64748b' } : riskByProbability(pond.bloom_probability ?? 0)
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={() => onSelect(pond.id)}
      className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] min-w-[44px] border ${
        active
          ? 'bg-[#E50914] text-white border-[#E50914] shadow-md'
          : 'text-slate-400 hover:text-white border-transparent'
      }`}
      title={`${pond.name} — ${pond.location || ''}${isResearch ? ` · ${pond.dataset_name || 'research dataset'}` : ''}`}
    >
      {pond.name}
      {isResearch && (
        <span className="ml-2 inline-block text-[7px] px-1.5 py-0.5 rounded-full border border-yellow-500/50 text-yellow-400 font-extrabold align-middle">
          HIST
        </span>
      )}
      <span className={`ml-2 inline-block w-2 h-2 rounded-full ${active ? 'bg-white/80' : ''}`} style={{ backgroundColor: active ? undefined : style.color }} />
    </motion.button>
  )
}

export default function PondSelector({ value, onChange, allowNone = false }) {
  const navigate = useNavigate()
  const { data: ponds, isLoading, isError, error, refetch } = usePonds()

  if (isLoading) return <Loading label="Scanning ponds..." compact />
  if (isError) return <ErrorState message={error.message} onRetry={refetch} compact />

  if (!ponds || ponds.length === 0) {
    return (
      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest py-2">
        No ponds available for this account.
      </p>
    )
  }

  const demoPonds = ponds.filter((p) => p.data_type !== 'public_research')
  const researchPonds = [...ponds]
    .filter((p) => p.data_type === 'public_research')
    .sort((a, b) => (b.observation_count ?? 0) - (a.observation_count ?? 0))
  const shownResearch = researchPonds.slice(0, RESEARCH_CAP)

  return (
    <div className="flex gap-1.5 flex-wrap bg-black p-1.5 rounded border border-[#2f2f2f] w-fit max-w-full custom-scrollbar">
      {allowNone && (
        <button
          onClick={() => onChange(null)}
          className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] min-w-[44px] ${
            value === null ? 'bg-[#E50914] text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          Global
        </button>
      )}
      {demoPonds.map((pond) => (
        <PondButton key={pond.id} pond={pond} active={value === pond.id} onSelect={onChange} />
      ))}
      {shownResearch.length > 0 && (
        <>
          <span className="flex items-center px-3 text-[8px] font-extrabold text-yellow-400/80 uppercase tracking-widest">
            🌍 Research · Historical
          </span>
          {shownResearch.map((pond) => (
            <PondButton key={pond.id} pond={pond} active={value === pond.id} onSelect={onChange} />
          ))}
          {researchPonds.length > RESEARCH_CAP && (
            <button
              onClick={() => navigate('/datasets')}
              className="px-3 py-1.5 rounded text-[9px] font-extrabold uppercase tracking-wider transition-all min-h-[44px] text-slate-400 hover:text-white border border-dashed border-[#2f2f2f]"
              title="All research ponds in the registry"
            >
              +{researchPonds.length - RESEARCH_CAP} more →
            </button>
          )}
        </>
      )}
    </div>
  )
}
