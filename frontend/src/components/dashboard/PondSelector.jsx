import React from 'react'
import { motion } from 'framer-motion'
import { usePonds } from '../../hooks/queries'
import { riskByProbability } from '../../utils/risk'
import Loading from '../ui/Loading'
import ErrorState from '../ui/ErrorState'

export default function PondSelector({ value, onChange, allowNone = false }) {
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
      {ponds.map((pond) => {
        const style = riskByProbability(pond.bloom_probability ?? 0)
        const active = value === pond.id
        return (
          <motion.button
            key={pond.id}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChange(pond.id)}
            className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] min-w-[44px] border ${
              active
                ? 'bg-[#E50914] text-white border-[#E50914] shadow-md'
                : 'text-slate-400 hover:text-white border-transparent'
            }`}
            title={`${pond.name} — ${pond.location || ''}`}
          >
            {pond.name}
            <span className={`ml-2 inline-block w-2 h-2 rounded-full ${active ? 'bg-white/80' : ''}`} style={{ backgroundColor: active ? undefined : style.color }} />
          </motion.button>
        )
      })}
    </div>
  )
}
