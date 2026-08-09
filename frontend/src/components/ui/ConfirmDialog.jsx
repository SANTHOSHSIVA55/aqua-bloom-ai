import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, danger = false }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/70 px-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="glass-card p-8 max-w-md w-full rounded shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-white uppercase tracking-wider mb-3">{title}</h3>
            {message && <p className="text-sm text-[#e5e5e5] font-medium mb-6 leading-relaxed">{message}</p>}
            <div className="flex justify-end gap-3">
              <button
                onClick={onCancel}
                className="px-5 py-2.5 bg-[#808080]/30 hover:bg-[#808080]/50 text-white font-bold text-[10px] rounded uppercase tracking-wider transition-colors min-h-[44px]"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className={`px-5 py-2.5 font-bold text-[10px] rounded uppercase tracking-wider transition-colors min-h-[44px] ${
                  danger
                    ? 'bg-[#E50914] hover:bg-[#ff0f1b] text-white'
                    : 'bg-[#E50914] hover:bg-[#ff0f1b] text-white'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
