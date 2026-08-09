// Single source of truth for the risk taxonomy (mirrors backend api/core/risk.py).
export const RISK_LEVELS = ['low', 'medium', 'high', 'critical']
export const LOW_THRESHOLD = 30
export const MEDIUM_THRESHOLD = 55
export const HIGH_THRESHOLD = 75

export function riskLevel(probability) {
  if (probability < LOW_THRESHOLD) return 'low'
  if (probability < MEDIUM_THRESHOLD) return 'medium'
  if (probability < HIGH_THRESHOLD) return 'high'
  return 'critical'
}

export const RISK_STYLE = {
  low: {
    color: '#ffffff',
    label: 'Safe Zone',
    text: 'text-white',
    border: 'border-white/20',
    bg: 'bg-white/5',
    glow: 'shadow-inner',
    icon: '⚪',
  },
  medium: {
    color: '#ff8a00',
    label: 'Elevated Risk',
    text: 'text-[#ff8a00]',
    border: 'border-[#ff8a00]/30',
    bg: 'bg-[#ff8a00]/10',
    glow: 'shadow-[0_0_15px_rgba(255,138,0,0.25)]',
    icon: '🟡',
  },
  high: {
    color: '#E50914',
    label: 'Critical Threat',
    text: 'text-[#E50914]',
    border: 'border-[#E50914]/30',
    bg: 'bg-[#E50914]/15',
    glow: 'shadow-[0_0_15px_rgba(229,9,20,0.25)]',
    icon: '🔴',
  },
  critical: {
    color: '#E50914',
    label: 'Critical Threat',
    text: 'text-[#E50914]',
    border: 'border-[#E50914]/30',
    bg: 'bg-[#E50914]/15',
    glow: 'shadow-[0_0_15px_rgba(229,9,20,0.25)]',
    icon: '🔴',
  },
}

export function riskStyle(level) {
  return RISK_STYLE[level] || RISK_STYLE.low
}

export function riskByProbability(probability) {
  return riskStyle(riskLevel(probability))
}

// Parameter health: 0-100 "fit" score derived deterministically from real
// sensor values using the aquaculture ranges the platform operates on.
export function paramHealth({ key, value }) {
  const ranges = {
    temperature: { ideal: 26, span: 6, max: 36 },
    ph: { ideal: 7.4, span: 0.9, max: 9 },
    do: { ideal: 7, span: 2.5, max: 12 },
    nitrate: { ideal: 1, span: 2.5, max: 8 },
    phosphate: { ideal: 0.2, span: 0.4, max: 1 },
    turbidity: { ideal: 10, span: 12, max: 40 },
    salinity: { ideal: 15, span: 6, max: 30 },
  }
  const r = ranges[key]
  if (!r) return 50
  const deviation = Math.abs(value - r.ideal)
  const score = Math.max(5, Math.min(100, 100 - (deviation / r.span) * 60))
  return Math.round(score)
}
