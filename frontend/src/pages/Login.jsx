import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/ToastProvider'
import { toError } from '../api/client'

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@aquabloom.ai', password: 'Admin!1234' },
  { role: 'Owner', email: 'owner@aquabloom.ai', password: 'Owner!1234' },
  { role: 'Operator', email: 'operator@aquabloom.ai', password: 'Operator!1234' },
]

export default function Login() {
  const { login, register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/dashboard'

  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'operator' })
  const [submitting, setSubmitting] = useState(false)

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(form.email.trim(), form.password)
        toast.success('Welcome back')
      } else {
        await register({
          email: form.email.trim(),
          password: form.password,
          full_name: form.full_name.trim(),
          role: form.role,
        })
        toast.success('Account created')
      }
      navigate(from, { replace: true })
    } catch (error) {
      toast.error(toError(error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (email, password) => {
    setMode('login')
    setForm((prev) => ({ ...prev, email, password }))
  }

  const inputCls =
    'w-full bg-black/50 border border-[#2f2f2f] rounded px-4 py-3 text-sm font-semibold text-white placeholder:text-[#6b6b6b] focus:outline-none focus:border-[#E50914] transition-colors'

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center px-4 font-sans relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[60vw] h-[40vh] bg-[#E50914]/10 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <button onClick={() => navigate('/')} className="inline-flex items-center gap-2 group" aria-label="Go home">
            <span className="text-3xl font-black tracking-tighter text-[#E50914] uppercase select-none">
              AQUABLOOM<span className="text-white font-medium text-lg ml-0.5 tracking-normal lowercase">ai</span>
            </span>
          </button>
          <p className="text-[#808080] text-xs font-bold uppercase tracking-widest mt-2">
            Aquaculture Intelligence Gateway
          </p>
        </div>

        <div className="glass-card p-8 shadow-2xl">
          <div className="flex bg-black p-1.5 rounded border border-[#2f2f2f] mb-8">
            {['login', 'register'].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 px-4 py-2 rounded text-[10px] font-bold uppercase tracking-wider transition-all min-h-[44px] ${
                  mode === m ? 'bg-[#E50914] text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'register' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                  Full Name
                </label>
                <input required className={inputCls} placeholder="Jane Operator" value={form.full_name} onChange={set('full_name')} />
              </div>
            )}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Email</label>
              <input
                required
                type="email"
                className={inputCls}
                placeholder="you@farm.com"
                value={form.email}
                onChange={set('email')}
                autoComplete="email"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Password</label>
              <input
                required
                type="password"
                className={inputCls}
                placeholder="••••••••"
                value={form.password}
                onChange={set('password')}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>
            {mode === 'register' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Role</label>
                <select className={inputCls} value={form.role} onChange={set('role')}>
                  <option value="operator">Operator</option>
                  <option value="farm_owner">Farm Owner</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                  ⚙️
                </motion.span>
              ) : mode === 'login' ? (
                'Access Mission Control'
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-8 pt-6 border-t border-[#2f2f2f]">
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-3">Demo Accounts (development)</p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    onClick={() => fillDemo(acc.email, acc.password)}
                    className="px-2 py-2 rounded border border-[#2f2f2f] hover:border-[#E50914]/50 hover:bg-white/5 transition-colors text-center min-h-[44px]"
                  >
                    <span className="block text-[10px] font-extrabold text-white uppercase">{acc.role}</span>
                    <span className="block text-[8px] text-[#808080] mt-0.5 font-mono">tap to fill</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
