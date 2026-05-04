import React, { useState } from 'react'
import { routeAPI } from '../services/api'
import { Navigation, Loader2, Clock, Route, AlertTriangle, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const CITY_PRESETS = [
  { label: 'MG Road → Whitefield', origin: { lat: 12.9757, lng: 77.6057 }, destination: { lat: 12.9698, lng: 77.7500 } },
  { label: 'Hosur Rd → Bellary Rd', origin: { lat: 12.9081, lng: 77.6476 }, destination: { lat: 13.0358, lng: 77.5970 } },
  { label: 'Outer Ring → Airport', origin: { lat: 12.9352, lng: 77.6245 }, destination: { lat: 13.1989, lng: 77.7068 } },
]

const CONGESTION_COLOR = { free: '#22c55e', light: '#84cc16', moderate: '#f59e0b', heavy: '#ef4444', standstill: '#991b1b' }

export default function RoutePage() {
  const [form, setForm] = useState({
    originLat: '', originLng: '', destLat: '', destLng: '', mode: 'fastest'
  })
  const [result, setResult] = useState(null)
  const [alternatives, setAlternatives] = useState(null)
  const [loading, setLoading] = useState(false)

  const applyPreset = (preset) => {
    setForm(f => ({
      ...f,
      originLat: preset.origin.lat, originLng: preset.origin.lng,
      destLat: preset.destination.lat, destLng: preset.destination.lng,
    }))
  }

  const handleOptimize = async () => {
    if (!form.originLat || !form.destLat) return toast.error('Enter origin and destination coordinates')
    setLoading(true)
    try {
      const payload = {
        origin: { lat: parseFloat(form.originLat), lng: parseFloat(form.originLng) },
        destination: { lat: parseFloat(form.destLat), lng: parseFloat(form.destLng) },
        mode: form.mode,
      }
      const [routeRes, altRes] = await Promise.allSettled([
        routeAPI.optimize(payload),
        routeAPI.getAlternatives(payload),
      ])
      if (routeRes.status === 'fulfilled') setResult(routeRes.value.data)
      if (altRes.status === 'fulfilled') setAlternatives(altRes.value.data.routes)
    } catch (err) {
      toast.error('Route optimization failed: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold text-white">Route Optimizer</h1>

      {/* Input form */}
      <div className="glass rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap gap-2 mb-2">
          <span className="text-xs text-slate-400">Quick presets:</span>
          {CITY_PRESETS.map(p => (
            <button key={p.label} onClick={() => applyPreset(p)}
              className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-full transition-colors">
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { key: 'originLat', label: 'Origin Lat' },
            { key: 'originLng', label: 'Origin Lng' },
            { key: 'destLat', label: 'Dest Lat' },
            { key: 'destLng', label: 'Dest Lng' },
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="block text-xs text-slate-400 mb-1">{label}</label>
              <input
                type="number" step="0.0001" value={form[key]}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="e.g. 12.9716"
              />
            </div>
          ))}
        </div>

        <div className="flex gap-3 items-end">
          <div className="flex-1 max-w-xs">
            <label className="block text-xs text-slate-400 mb-1">Optimize for</label>
            <select value={form.mode} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500">
              <option value="fastest">Fastest (time)</option>
              <option value="shortest">Shortest (distance)</option>
              <option value="eco">Eco (low congestion)</option>
            </select>
          </div>
          <button onClick={handleOptimize} disabled={loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-6 py-2 rounded-lg text-sm transition-colors">
            {loading ? <><Loader2 size={14} className="animate-spin" /> Optimizing...</> : <><Navigation size={14} /> Find Route</>}
          </button>
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main route */}
          <div className="lg:col-span-2 glass rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Route size={18} className="text-blue-400" />
              <h2 className="text-sm font-semibold text-white">Optimized Route</h2>
              {result.source === 'cache' && <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded">cached</span>}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-slate-800/60 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-white">{result.estimated_minutes ?? '—'}</div>
                <div className="text-xs text-slate-400 mt-0.5 flex items-center justify-center gap-1"><Clock size={10} /> minutes</div>
              </div>
              <div className="bg-slate-800/60 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-white">{result.distance_km ?? '—'}</div>
                <div className="text-xs text-slate-400 mt-0.5">km</div>
              </div>
              <div className="bg-slate-800/60 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold" style={{ color: CONGESTION_COLOR[result.congestion_level] || '#94a3b8' }}>
                  {result.avg_speed_kmh ? `${result.avg_speed_kmh}` : '—'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">avg km/h</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Congestion:</span>
              <span className="text-sm font-medium capitalize" style={{ color: CONGESTION_COLOR[result.congestion_level] }}>
                {result.congestion_level}
              </span>
            </div>

            {result.warnings?.length > 0 && (
              <div className="space-y-2">
                {result.warnings.map((w, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-xs text-yellow-400">
                    <AlertTriangle size={12} /> {w}
                  </div>
                ))}
              </div>
            )}

            {!result.warnings?.length && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
                <CheckCircle size={12} /> Route looks clear — good to go!
              </div>
            )}

            <div className="text-xs text-slate-500 pt-2 border-t border-slate-700/50">
              Mode: {result.mode} · Source: {result.source || 'backend'}
            </div>
          </div>

          {/* Alternatives */}
          {alternatives && (
            <div className="glass rounded-xl p-4 space-y-3">
              <h2 className="text-sm font-semibold text-white">Alternatives</h2>
              {alternatives.map(alt => (
                <div key={alt.id} className="bg-slate-800/60 rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">{alt.label}</span>
                    <span className="text-xs capitalize px-2 py-0.5 rounded"
                      style={{ background: CONGESTION_COLOR[alt.congestion] + '20', color: CONGESTION_COLOR[alt.congestion] }}>
                      {alt.congestion}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">via {alt.via}</div>
                  <div className="flex gap-3 text-xs text-slate-300">
                    <span><Clock size={10} className="inline mr-1" />{alt.estimated_minutes} min</span>
                    <span>{alt.distance_km} km</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
