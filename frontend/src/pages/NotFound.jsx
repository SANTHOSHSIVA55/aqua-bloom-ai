import React from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4 font-sans">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md"
      >
        <p className="text-[120px] font-black text-[#E50914] leading-none tracking-tighter select-none">404</p>
        <h1 className="text-2xl font-black text-white uppercase tracking-wider mt-4">Signal Lost</h1>
        <p className="text-[#808080] text-sm font-medium mt-3">
          This sector is not on the telemetry grid. Return to Mission Control to resume monitoring.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="btn-primary mt-8 min-h-[44px] flex items-center justify-center gap-2"
        >
          ◂ Return to Mission Control
        </button>
      </motion.div>
    </div>
  )
}
