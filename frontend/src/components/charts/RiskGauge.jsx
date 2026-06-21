import React from 'react'
import { motion } from 'framer-motion'

export default function RiskGauge({ probability = 0, size = 180 }) {
  const radius = (size - 30) / 2
  const circumference = Math.PI * radius
  
  // Calculate offset using clamping to prevent visual bugs
  const clampedProb = Math.min(Math.max(probability, 0), 100)
  const offset = circumference - (clampedProb / 100) * circumference

  const color = clampedProb < 30 ? '#10b981' : clampedProb < 65 ? '#f59e0b' : '#ef4444'
  const glowColor = clampedProb < 30 ? 'rgba(16, 185, 129, 0.4)' : clampedProb < 65 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(239, 68, 68, 0.4)'
  const label = clampedProb < 30 ? 'OPTIMAL STATE' : clampedProb < 65 ? 'ELEVATED RISK' : 'CRITICAL THREAT'

  return (
    <div className="flex flex-col items-center relative">
      <div 
        className="absolute inset-0 top-10 rounded-full blur-[40px] opacity-20 transition-colors duration-1000 w-32 h-32 mx-auto"
        style={{ backgroundColor: color }}
      />
      <svg viewBox={`0 0 ${size} ${size / 2 + 30}`} className="relative z-10 w-full max-w-[220px] h-auto">
        
        {/* Decorative outer dashed track */}
        <path
          d={`M 5 ${size / 2 + 10} A ${radius + 15} ${radius + 15} 0 0 1 ${size - 5} ${size / 2 + 10}`}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        {/* Background dark arc */}
        <path
          d={`M 15 ${size / 2 + 10} A ${radius} ${radius} 0 0 1 ${size - 15} ${size / 2 + 10}`}
          fill="none"
          stroke="#0f172a"
          strokeWidth="18"
          strokeLinecap="round"
        />

        {/* Groove inner track */}
        <path
          d={`M 15 ${size / 2 + 10} A ${radius} ${radius} 0 0 1 ${size - 15} ${size / 2 + 10}`}
          fill="none"
          stroke="#1e293b"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Colored arc */}
        <motion.path
          d={`M 15 ${size / 2 + 10} A ${radius} ${radius} 0 0 1 ${size - 15} ${size / 2 + 10}`}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.8, type: 'spring', bounce: 0.15 }}
          style={{ filter: `drop-shadow(0 0 12px ${glowColor}) drop-shadow(0 0 4px ${color})` }}
        />
        
        {/* Tick marks */}
        {[0, 25, 50, 75, 100].map((tick, i) => {
          const angle = (tick / 100) * Math.PI - Math.PI
          const tx = size / 2 + (radius + 24) * Math.cos(angle)
          const ty = size / 2 + 10 + (radius + 24) * Math.sin(angle)
          return (
            <text key={i} x={tx} y={ty} textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748b" className="font-mono">
              {tick}
            </text>
          )
        })}

        {/* Center value */}
        <text x={size / 2} y={size / 2 + 10} textAnchor="middle" fontSize="42" fontWeight="900" fill="white" letterSpacing="-1px">
          {clampedProb}<tspan fontSize="20" fill="#94a3b8" dy="-12" dx="2">%</tspan>
        </text>
        
        {/* Status Label underneath value */}
        <text x={size / 2} y={size / 2 + 25} textAnchor="middle" fontSize="10" fill={color} fontWeight="800" letterSpacing="1px">
          {label}
        </text>
      </svg>
    </div>
  )
}
