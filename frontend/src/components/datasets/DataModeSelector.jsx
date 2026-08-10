import React from 'react'

const MODES = [
  {
    key: 'global_research',
    label: 'Global Research Data',
    emoji: '🌍',
    description: 'Verified public aquaculture datasets · historical records',
  },
  {
    key: 'live_sensors',
    label: 'Live Sensors',
    emoji: '📡',
    description: 'Real-time connected sensor streams',
  },
]

export default function DataModeSelector({ value = 'global_research', onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[9px] font-bold text-[#808080] uppercase tracking-widest">Data Mode</p>
      <div className="flex gap-1 bg-black p-1 rounded border border-[#2f2f2f] flex-wrap w-fit">
        {MODES.map((mode) => {
          const active = value === mode.key
          return (
            <button
              key={mode.key}
              onClick={() => onChange?.(mode.key)}
              className={`px-3 py-2 rounded text-[10px] sm:text-[11px] font-bold uppercase tracking-wider transition-all min-h-[44px] text-left sm:text-center ${
                active ? 'bg-[#E50914] text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
              title={mode.description}
            >
              <span className="mr-1.5">{mode.emoji}</span>
              {mode.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
