import React from 'react'
import { motion } from 'framer-motion'

export default function Loading({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16" role="status" aria-live="polite">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
        className="w-12 h-12 border-4 border-[#2f2f2f] border-t-[#E50914] rounded-full mb-4"
      />
      <span className="text-[#808080] font-bold uppercase tracking-widest text-xs">{label}</span>
    </div>
  )
}
