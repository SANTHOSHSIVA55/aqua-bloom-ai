import React, { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useUnreadCount } from '../../hooks/queries'
import { useAuth } from '../../context/AuthContext'

const navLinks = [
  { path: '/dashboard', label: 'Mission Control' },
  { path: '/prediction', label: 'AI Diagnostic' },
  { path: '/forecast', label: 'Projections' },
  { path: '/simulation', label: 'Digital Twin' },
  { path: '/map', label: 'Geo-Network' },
  { path: '/analytics', label: 'Intelligence' },
  { path: '/alerts', label: 'Event Log' },
  { path: '/datasets', label: 'Research Data' },
]

const ROLE_LABELS = {
  admin: 'Administrator',
  farm_owner: 'Farm Owner',
  operator: 'Operator',
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { data: unread } = useUnreadCount()

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const unreadCount = unread?.unread || 0
  const initials = (user?.full_name || user?.email || '?')
    .split(/[\s@]+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  const handleLogout = async () => {
    setMenuOpen(false)
    await logout()
    navigate('/')
  }

  return (
    <nav className={`fixed top-0 left-0 right-0 z-[100] transition-colors duration-500 ${
      scrolled ? 'bg-[#141414] border-b border-[#282828]' : 'bg-gradient-to-b from-black/80 to-transparent'
    }`}>
      <div className="flex items-center justify-between px-4 sm:px-8 md:px-12 py-4 max-w-[1600px] mx-auto">
        <div className="flex items-center gap-10">
          <button onClick={() => navigate('/')} className="flex items-center gap-1 group py-2 focus:outline-none" aria-label="Home">
            <span className="text-2xl md:text-3xl font-black tracking-tighter text-[#E50914] uppercase font-sans select-none filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
              AQUABLOOM<span className="text-white font-medium text-lg ml-0.5 tracking-normal lowercase">ai</span>
            </span>
          </button>

          <div className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `text-sm font-semibold tracking-wide transition-colors duration-250 py-2 ${
                    isActive ? 'text-white font-extrabold' : 'text-[#e5e5e5] hover:text-[#b3b3b3]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/alerts')}
            className="relative p-2 rounded-full text-slate-200 hover:text-white transition-colors group flex items-center justify-center min-w-[44px] min-h-[44px]"
            aria-label={`View notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
          >
            <span className="text-xl group-hover:scale-110 transition-transform block">🔔</span>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1.5 bg-[#E50914] border-2 border-[#141414] rounded-full text-[9px] font-black text-white flex items-center justify-center shadow-[0_0_8px_rgba(229,9,20,0.8)]">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-3 cursor-pointer group py-1.5 px-2 rounded hover:bg-white/5 transition-colors min-h-[44px]"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <div className="w-8 h-8 rounded bg-[#E50914] flex items-center justify-center font-bold text-white text-xs shadow-md border border-white/10 group-hover:border-white/40 transition-colors">
                {initials}
              </div>
              <span className="hidden sm:block text-left">
                <span className="block text-xs font-bold text-[#e5e5e5] group-hover:text-white transition-colors tracking-wide">
                  {user?.full_name || 'Account'}
                </span>
                <span className="block text-[9px] font-bold text-[#808080] uppercase tracking-widest">
                  {ROLE_LABELS[user?.role] || user?.role || ''}
                </span>
              </span>
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 top-full mt-2 w-52 glass-card p-2 shadow-2xl z-[110]"
                  role="menu"
                >
                  <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                    {user?.email}
                  </div>
                  <button
                    onClick={() => { setMenuOpen(false); navigate('/alerts') }}
                    className="w-full text-left px-3 py-2.5 rounded text-xs font-semibold text-[#e5e5e5] hover:bg-white/10 transition-colors min-h-[44px]"
                    role="menuitem"
                  >
                    Event Log
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2.5 rounded text-xs font-semibold text-[#E50914] hover:bg-[#E50914]/10 transition-colors min-h-[44px]"
                    role="menuitem"
                  >
                    Sign Out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden w-11 h-11 flex items-center justify-center rounded bg-[#1f1f1f] text-slate-300 hover:text-white border border-[#2f2f2f] focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            <span className="text-xl leading-none">{mobileOpen ? '✕' : '☰'}</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden overflow-hidden border-t border-[#282828] bg-[#141414] px-6 py-4 flex flex-col gap-2 shadow-2xl"
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `text-sm font-semibold tracking-wide py-3.5 flex items-center transition-colors border-b border-[#1f1f1f] min-h-[44px] ${
                    isActive ? 'text-[#E50914] font-extrabold' : 'text-[#e5e5e5] hover:text-white'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <button
              onClick={handleLogout}
              className="text-sm font-semibold py-3.5 flex items-center text-[#E50914] min-h-[44px]"
            >
              Sign Out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
