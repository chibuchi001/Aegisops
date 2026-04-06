'use client'

import { useState, FormEvent } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Shield, Loader2, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
            <Shield className="w-5 h-5 text-black" />
          </div>
          <span className="text-white font-semibold text-xl tracking-tight">AegisOps</span>
        </div>

        {/* Card */}
        <div className="bg-[#111111] border border-[#1c1c1e] rounded-xl p-8">
          <h1 className="text-white text-lg font-semibold mb-1">Sign in</h1>
          <p className="text-[#71717a] text-sm mb-6">Access your incident response dashboard</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[#71717a] text-xs font-medium mb-1.5 uppercase tracking-wider">
                Username
              </label>
              <input
                value={username}
                onChange={e => setUsername(e.target.value)}
                type="text"
                autoComplete="username"
                required
                className="w-full bg-[#1c1c1e] border border-[#27272a] text-white rounded-lg px-3.5 py-2.5 text-sm placeholder:text-[#52525b] focus:outline-none focus:border-[#3f3f46] transition-colors"
                placeholder="admin"
              />
            </div>

            <div>
              <label className="block text-[#71717a] text-xs font-medium mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="w-full bg-[#1c1c1e] border border-[#27272a] text-white rounded-lg px-3.5 py-2.5 pr-10 text-sm placeholder:text-[#52525b] focus:outline-none focus:border-[#3f3f46] transition-colors"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52525b] hover:text-[#71717a] transition-colors"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-950/30 border border-red-900/50 rounded-lg px-3.5 py-2.5 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-white text-black font-medium rounded-lg py-2.5 text-sm hover:bg-[#e4e4e7] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 mt-2"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        {/* Demo credentials */}
        <div className="mt-3 bg-[#111111] border border-[#1c1c1e] rounded-xl p-4">
          <p className="text-[#52525b] text-xs font-medium mb-2 uppercase tracking-wider">Demo credentials</p>
          <div className="space-y-1 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#3f3f46]">username</span>
              <span className="text-[#a1a1aa]">admin</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#3f3f46]">password</span>
              <span className="text-[#a1a1aa]">aegisops2026</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
