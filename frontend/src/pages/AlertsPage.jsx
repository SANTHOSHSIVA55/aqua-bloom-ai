import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Loading from '../components/ui/Loading'
import ErrorState from '../components/ui/ErrorState'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useAlerts, usePatchAlert, useDeleteAlert } from '../hooks/queries'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/ToastProvider'
import { formatRelative } from '../utils/format'

const levelConfig = {
  critical: { icon: '🚨', label: 'Critical Threat', border: 'border-[#E50914] text-[#E50914]', bg: 'bg-[#E50914]/15', glow: 'shadow-[0_0_15px_rgba(229,9,20,0.25)]' },
  high: { icon: '🔴', label: 'High Risk', border: 'border-[#E50914] text-[#E50914]', bg: 'bg-[#E50914]/15', glow: 'shadow-[0_0_15px_rgba(229,9,20,0.25)]' },
  medium: { icon: '⚠️', label: 'Elevated Risk', border: 'border-[#ff8a00] text-[#ff8a00]', bg: 'bg-[#ff8a00]/10', glow: 'shadow-[0_0_15px_rgba(255,138,0,0.2)]' },
  low: { icon: '✅', label: 'Nominal State', border: 'border-white/20 text-white', bg: 'bg-white/5', glow: 'shadow-inner' },
}

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export default function AlertsPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)

  const { data, isLoading, isError, error, refetch } = useAlerts({ limit: 200 })
  const patchAlert = usePatchAlert()
  const deleteAlert = useDeleteAlert()

  const isAdmin = user?.role === 'admin'

  const alerts = data?.alerts ?? []
  const unreadCount = data?.unread ?? 0

  const filtered = useMemo(() => {
    if (filter === 'all') return alerts
    if (filter === 'unread') return alerts.filter((a) => !a.read)
    return alerts.filter((a) => a.level === filter)
  }, [alerts, filter])

  const counts = useMemo(() => {
    const critical = alerts.filter((a) => a.level === 'critical').length
    const elevated = alerts.filter((a) => a.level === 'high' || a.level === 'medium').length
    const nominal = alerts.filter((a) => a.level === 'low').length
    return { critical, elevated, nominal }
  }, [alerts])

  const markRead = async (alert) => {
    if (alert.read) return
    try {
      await patchAlert.mutateAsync({ id: alert.id, read: true })
    } catch {
      toast.error('Failed to acknowledge alert')
    }
  }

  const toggleExpand = (alert) => {
    const isExpanded = expanded === alert.id
    setExpanded(isExpanded ? null : alert.id)
    markRead(alert)
  }

  const markAllRead = async () => {
    const unread = alerts.filter((a) => !a.read)
    try {
      await Promise.all(unread.map((a) => patchAlert.mutateAsync({ id: a.id, read: true })))
      toast.success('All alerts acknowledged')
    } catch {
      toast.error('Some alerts could not be acknowledged')
    }
  }

  const resolve = async (alert) => {
    try {
      await patchAlert.mutateAsync({ id: alert.id, resolved: true })
      toast.success('Alert marked resolved')
    } catch {
      toast.error('Failed to resolve alert')
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    try {
      await deleteAlert.mutateAsync(pendingDelete.id)
      toast.success('Alert deleted')
    } catch {
      toast.error('Failed to delete alert')
    }
    setPendingDelete(null)
  }

  const summaryCards = [
    { key: 'critical', icon: '🚨', label: 'Critical Threats', count: counts.critical, cfg: levelConfig.critical },
    { key: 'elevated', icon: '⚠️', label: 'Elevated Risk', count: counts.elevated, cfg: levelConfig.medium },
    { key: 'nominal', icon: '✅', label: 'Nominal States', count: counts.nominal, cfg: levelConfig.low },
  ]

  return (
    <div className="p-6 md:p-12 max-w-[1200px] mx-auto space-y-10 pt-24 font-sans bg-[#141414]">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#2f2f2f] pb-6 relative z-10">
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-tighter filter drop-shadow-md">Event Log & Alerts</h1>
          <p className="text-[#808080] text-xs mt-2 font-medium tracking-wide uppercase">
            Real-time Anomaly Detection Network · <span className="text-[#E50914] font-black">{unreadCount} UNREAD</span>
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary text-xs px-5 py-2.5 rounded font-bold uppercase tracking-wider transition-colors shrink-0 min-h-[44px]">
            Acknowledge All
          </button>
        )}
      </motion.div>

      {isLoading ? (
        <Loading label="Fetching alert network..." />
      ) : isError ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : (
        <>
          {/* Summary Category Strip */}
          <div className="grid grid-cols-3 gap-4 relative z-10">
            {summaryCards.map(({ key, icon, label, count, cfg }, i) => {
              const isActive = filter === key
              return (
                <motion.button key={key} onClick={() => setFilter(isActive ? 'all' : key)}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                  className={`glass-card p-6 rounded border relative overflow-hidden group transition-all duration-300
                    ${isActive ? `border-[#E50914]/80 ${cfg.glow}` : 'border-[#2f2f2f] hover:border-white/20 hover:scale-102'}`}>
                  <div className={`absolute inset-0 opacity-10 transition-opacity group-hover:opacity-20 ${cfg.bg}`} />
                  <div className="flex flex-col items-center justify-center relative z-10">
                    <span className="text-2xl mb-1">{icon}</span>
                    <p className={`text-4xl font-black tracking-tighter ${cfg.border.split(' ')[1]}`}>{count}</p>
                    <p className="text-[9px] font-bold text-[#808080] uppercase tracking-widest mt-2">{label}</p>
                  </div>
                </motion.button>
              )
            })}
          </div>

          {/* Filter Options */}
          <div className="flex gap-1.5 flex-wrap bg-black p-1.5 rounded border border-[#2f2f2f] relative z-10 w-fit">
            {FILTER_OPTIONS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] ${
                  filter === f.value ? 'bg-[#E50914] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Alert Cards Container */}
          <div className="space-y-4 relative z-10">
            <AnimatePresence mode="popLayout">
              {filtered.map((alert) => {
                const cfg = levelConfig[alert.level] || levelConfig.low
                const isExpanded = expanded === alert.id
                const cardBorder = !alert.read ? cfg.border.split(' ')[0] : ''

                return (
                  <motion.div key={alert.id} layout
                    initial={{ opacity: 0, scale: 0.98, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className={`glass-card overflow-hidden cursor-pointer transition-colors duration-250 hover:bg-[#202020]
                      ${!alert.read ? `border-l-4 ${cardBorder} ${cfg.bg}` : 'border border-[#2f2f2f]'}
                      ${alert.resolved ? 'opacity-60' : ''}`}
                    onClick={() => toggleExpand(alert)}
                  >
                    <div className="p-5 flex items-start gap-4">
                      <div className="relative shrink-0 mt-1">
                        <span className="text-2xl block">{alert.resolved ? '🟢' : cfg.icon}</span>
                        {!alert.read && alert.level === 'critical' && (
                          <span className="absolute inset-0 rounded-full animate-ping bg-[#E50914]/40 opacity-40"></span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-white tracking-tight">{alert.pond_id ?? 'Global Network'}</span>
                            {!alert.read && <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-[#E50914] text-white">New</span>}
                            {alert.resolved && <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-white/10 text-slate-300">Resolved</span>}
                          </div>
                          <span className="text-xs font-mono font-medium text-slate-500">{formatRelative(alert.created_at)}</span>
                        </div>
                        <p className={`text-sm font-semibold ${!alert.read ? 'text-white' : 'text-[#808080]'}`}>{alert.message}</p>
                      </div>

                      {isAdmin && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setPendingDelete(alert) }}
                          className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent hover:bg-[#E50914]/20 text-slate-500 hover:text-[#E50914] transition-colors shrink-0"
                          aria-label="Delete alert"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="px-5 pb-5 pt-2 border-t border-[#2f2f2f] bg-black/20">
                            <div className="flex items-start gap-3 bg-black/40 px-4 py-3 border border-[#2f2f2f] rounded text-xs font-semibold text-[#e5e5e5] leading-relaxed shadow-inner mb-4">
                              <span className="text-[#E50914] text-base leading-none font-bold mt-0.5">↳</span>
                              <div>
                                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">Alert Details</p>
                                <p>Type: <span className="font-mono">{alert.alert_type}</span> · Level: <span className={cfg.border.split(' ')[1]}>{cfg.label}</span></p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-3">
                              {!alert.resolved && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); resolve(alert) }}
                                  className="px-4 py-2 rounded bg-[#10b981]/10 border border-[#10b981]/30 text-[#10b981] text-[10px] font-extrabold uppercase tracking-wider hover:bg-[#10b981]/20 transition-colors shadow-sm min-h-[44px]"
                                >
                                  Mark Resolved
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); setPendingDelete(alert) }}
                                  className="px-4 py-2 rounded bg-[#E50914]/10 border border-[#E50914]/30 text-[#E50914] text-[10px] font-extrabold uppercase tracking-wider hover:bg-[#E50914]/20 transition-colors shadow-sm min-h-[44px]"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )
              })}
            </AnimatePresence>

            {filtered.length === 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-20 glass-card border-dashed">
                <span className="text-5xl mb-4 opacity-50">🛡️</span>
                <h3 className="text-lg font-bold text-white tracking-tight uppercase">System Secure</h3>
                <p className="text-[#808080] text-xs mt-2 font-medium">No alerts currently matching this filter selection.</p>
              </motion.div>
            )}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Alert"
        message={`Permanently delete this alert${pendingDelete ? ` (${pendingDelete.alert_type})` : ''}? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
