import React, { useEffect, useState } from 'react'
import { analyticsAPI } from '../services/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, ScatterChart, Scatter, CartesianGrid } from 'recharts'
import { BarChart3, Loader2 } from 'lucide-react'

const DAYS = [7, 14, 30]
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function AnalyticsPage() {
  const [trends, setTrends] = useState([])
  const [peakHours, setPeakHours] = useState([])
  const [performance, setPerformance] = useState([])
  const [days, setDays] = useState(7)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [tRes, pRes, perfRes] = await Promise.allSettled([
          analyticsAPI.getTrends({ days }),
          analyticsAPI.getPeakHours(),
          analyticsAPI.getSegmentPerformance(),
        ])
        if (tRes.status === 'fulfilled') {
          const raw = tRes.value.data.trends || []
          setTrends(raw.slice(-48).map(r => ({
            label: `${r._id?.date} ${String(r._id?.hour).padStart(2,'0')}:00`,
            density: parseFloat((r.avgDensity || 0).toFixed(3)),
            speed: Math.round(r.avgSpeed || 0),
          })))
        }
        if (pRes.status === 'fulfilled') {
          const raw = pRes.value.data || []
          // Pivot by hour 0–23
          const hourMap = {}
          raw.forEach(r => {
            const h = r._id?.hour
            if (h === undefined) return
            if (!hourMap[h]) hourMap[h] = { hour: `${String(h).padStart(2,'0')}:00`, density: 0, count: 0 }
            hourMap[h].density += r.avgDensity || 0
            hourMap[h].count++
          })
          setPeakHours(
            Object.values(hourMap)
              .map(h => ({ ...h, density: parseFloat((h.density / (h.count || 1)).toFixed(3)) }))
              .sort((a, b) => a.hour.localeCompare(b.hour))
          )
        }
        if (perfRes.status === 'fulfilled') setPerformance(perfRes.value.data || [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [days])

  // Fallback demo data
  const demoPeak = Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    density: parseFloat((
      h === 8 || h === 9 ? 0.72 :
      h === 18 || h === 19 ? 0.68 :
      h < 6 ? 0.12 :
      0.35 + Math.random() * 0.1
    ).toFixed(3)),
  }))

  const peakDisplay = peakHours.length > 0 ? peakHours : demoPeak

  const tooltipStyle = { background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Traffic Analytics</h1>
        <div className="flex gap-2">
          {DAYS.map(d => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-3 py-1 rounded-lg text-xs transition-colors ${days === d ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16 text-slate-400">
          <Loader2 size={24} className="animate-spin mr-2" /> Loading analytics...
        </div>
      )}

      {!loading && (
        <>
          {/* Peak hours heatmap */}
          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold text-white mb-4">Congestion by Hour of Day</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={peakDisplay} margin={{ left: -10 }}>
                <XAxis dataKey="hour" tick={{ fontSize: 9, fill: '#64748b' }} interval={2} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 9, fill: '#64748b' }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [(v * 100).toFixed(0) + '%', 'Avg Density']} />
                <Bar dataKey="density" radius={[3, 3, 0, 0]}
                  fill="#3b82f6"
                  label={false}
                />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-2 text-xs text-slate-500">Peak congestion typically at 08:00–09:00 and 18:00–19:00</div>
          </div>

          {/* Trend over selected days */}
          {trends.length > 0 && (
            <div className="glass rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4">{days}-Day Density Trend</h2>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={trends}>
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#64748b' }} interval={Math.floor(trends.length / 12)} />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 9, fill: '#64748b' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="density" stroke="#f59e0b" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Segment performance table */}
          {performance.length > 0 && (
            <div className="glass rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-700/50">
                <h2 className="text-sm font-semibold text-white">Worst Performing Segments</h2>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    {['Segment', 'Road', 'City', 'Avg Density', 'Avg Speed', 'Avg Delay'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs text-slate-400 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {performance.slice(0, 10).map((p, i) => (
                    <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="px-4 py-2 font-mono text-xs text-slate-300">{p._id}</td>
                      <td className="px-4 py-2 text-slate-300">{p.road || '—'}</td>
                      <td className="px-4 py-2 text-slate-400">{p.city || '—'}</td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{
                              width: `${Math.round((p.avgDensity || 0) * 100)}%`,
                              background: p.avgDensity > 0.6 ? '#ef4444' : p.avgDensity > 0.3 ? '#f59e0b' : '#22c55e'
                            }} />
                          </div>
                          <span>{Math.round((p.avgDensity || 0) * 100)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-2">{Math.round(p.avgSpeed || 0)} km/h</td>
                      <td className="px-4 py-2 text-slate-400">{Math.round(p.avgDelay || 0)}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
