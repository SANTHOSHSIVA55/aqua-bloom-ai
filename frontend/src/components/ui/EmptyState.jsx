import React from 'react'

export default function EmptyState({ icon = '📡', title = 'No data yet', message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <span className="text-5xl mb-4 opacity-50">{icon}</span>
      <h3 className="text-lg font-bold text-white tracking-tight uppercase">{title}</h3>
      {message && <p className="text-[#808080] text-xs mt-2 font-medium max-w-sm">{message}</p>}
    </div>
  )
}
