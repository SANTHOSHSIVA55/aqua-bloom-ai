import React from 'react'

const VERIFIED = 'VERIFIED'

const BADGE_STYLES = {
  public_research: {
    label: 'PUBLIC RESEARCH DATA',
    emoji: '🔵',
    className: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  historical: {
    label: 'HISTORICAL DATA',
    emoji: '🟡',
    className: 'border-yellow-500/40 bg-yellow-500/10 text-yellow-300',
  },
  live_sensor: {
    label: 'LIVE SENSOR',
    emoji: '🟢',
    className: 'border-green-500/40 bg-green-500/10 text-green-300',
  },
  environmental: {
    label: 'ENVIRONMENTAL DATA',
    emoji: '🟣',
    className: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
  },
  pending: {
    label: 'PENDING REVIEW',
    emoji: '🟡',
    className: 'border-slate-500/40 bg-slate-500/10 text-slate-300',
  },
}

function deriveBadges(dataset, { live = false } = {}) {
  const badges = []
  if (live) {
    badges.push(BADGE_STYLES.live_sensor)
  } else if (dataset?.data_category === 'ENVIRONMENTAL') {
    badges.push(BADGE_STYLES.environmental)
  } else if (dataset?.verification_status === VERIFIED) {
    badges.push(BADGE_STYLES.public_research)
  } else {
    badges.push(BADGE_STYLES.pending)
  }
  if (dataset?.collection_end && new Date(dataset.collection_end).getTime() < Date.now()) {
    badges.push(BADGE_STYLES.historical)
  }
  return badges
}

export default function DataSourceBadge({ dataset, live = false, compact = false }) {
  const badges = deriveBadges(dataset, { live })
  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((b) => (
        <span
          key={b.label}
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider whitespace-nowrap ${
            compact ? '' : 'sm:text-[10px]'
          } ${b.className}`}
          title={b.label}
        >
          <span className="leading-none">{b.emoji}</span>
          {b.label}
        </span>
      ))}
    </div>
  )
}
