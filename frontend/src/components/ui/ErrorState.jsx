import React from 'react'

export default function ErrorState({ message = 'Something went wrong.', onRetry, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center ${compact ? 'py-8' : 'py-16'} text-center`}
      role="alert"
    >
      <span className="text-4xl mb-4 opacity-60">⚠️</span>
      <p className="text-[#ff8a00] font-bold text-sm max-w-md mb-4">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-5 py-2.5 bg-[#808080]/30 hover:bg-[#808080]/50 text-white font-bold text-[10px] rounded uppercase tracking-wider transition-colors min-h-[44px]"
        >
          Retry
        </button>
      )}
    </div>
  )
}
