import React, { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'

const navLinks = [
  { path: '/dashboard', label: 'Mission Control' },
  { path: '/prediction', label: 'AI Diagnostic' },
  { path: '/forecast', label: 'Projections' },
  { path: '/simulation', label: 'Digital Twin' },
  { path: '/map', label: 'Geo-Network' },
  { path: '/analytics', label: 'Intelligence' },
  { path: '/alerts', label: 'Event Log' },
]

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true)
      } else {
        setScrolled(false)
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav className={`fixed top-0 left-0 right-0 z-[100] transition-colors duration-500 ${
      scrolled ? 'bg-[#141414] border-b border-[#282828]' : 'bg-gradient-to-b from-black/80 to-transparent'
    }`}>
      <div className="flex items-center justify-between px-4 sm:px-8 md:px-12 py-4 max-w-[1600px] mx-auto">
        <div className="flex items-center gap-10">
          {/* Logo - Netflix Style Bold Red */}
          <button onClick={() => navigate('/')} className="flex items-center gap-1 group py-2 focus:outline-none" aria-label="Home">
            <span className="text-2xl md:text-3xl font-black tracking-tighter text-[#E50914] uppercase font-sans select-none filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
              AQUABLOOM<span className="text-white font-medium text-lg ml-0.5 tracking-normal lowercase">ai</span>
            </span>
          </button>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-6">
            {navLinks.map(link => (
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

        {/* Right side controls */}
        <div className="flex items-center gap-6">
          {/* Alert badge */}
          <button 
            onClick={() => navigate('/alerts')} 
            className="relative p-2 rounded-full text-slate-200 hover:text-white transition-colors group flex items-center justify-center min-w-[44px] min-h-[44px]"
            aria-label="View notifications"
          >
            <span className="text-xl group-hover:scale-110 transition-transform block">🔔</span>
            <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-[#E50914] border-2 border-[#141414] rounded-full animate-pulse shadow-[0_0_8px_rgba(229,9,20,0.8)]" />
          </button>

          {/* User profile mock - Netflix Style Colored Square */}
          <div className="flex items-center gap-3 cursor-pointer group py-1.5 px-2 rounded hover:bg-white/5 transition-colors">
            <div className="w-8 h-8 rounded bg-[#3b82f6] flex items-center justify-center font-bold text-white text-xs shadow-md border border-white/10 group-hover:border-white/40 transition-colors">
              OP
            </div>
            <span className="hidden sm:block text-xs font-bold text-[#e5e5e5] group-hover:text-white transition-colors tracking-wide">Operator</span>
          </div>

          {/* Mobile menu toggle - Touch friendly min 44px */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden w-11 h-11 flex items-center justify-center rounded bg-[#1f1f1f] text-slate-300 hover:text-white border border-[#2f2f2f] focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            <span className="text-xl leading-none">{mobileOpen ? '✕' : '☰'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }} 
            animate={{ height: 'auto', opacity: 1 }} 
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden overflow-hidden border-t border-[#282828] bg-[#141414] px-6 py-4 flex flex-col gap-2 shadow-2xl"
          >
            {navLinks.map(link => (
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
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
