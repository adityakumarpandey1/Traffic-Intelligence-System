import React, { useEffect, useState } from 'react'
import { Activity, AlertTriangle, Car, Clock, Zap, TrendingUp } from 'lucide-react'
import { trafficAPI, alertAPI } from '../services/api'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

const CONGESTION_COLOR = {
  free: '#22c55e', light: '#84cc16', moderate: '#f59e0b',
  heavy: '#ef4444', standstill: '#7f1d1d'
}

function StatCard({ icon: Icon, label, value, sub, color = 'blue' }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg bg-${color}-500/10`}>
          <Icon size={18} className={`text-${color}-400`} />
        </div>
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-sm text-slate-400 mt-0.5">{label}</div>
      {sub && <div className="text-xs text-slate-500 mt-1">{sub}</div>}
    </div>
  )
}

export default function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [sumRes, alertRes] = await Promise.allSettled([
          trafficAPI.getSummary(),
          alertAPI.getActive(),
        ])
        if (sumRes.status === 'fulfilled') setSummary(sumRes.value.data)
        if (alertRes.status === 'fulfilled') setAlerts(alertRes.value.data.alerts || [])

        // Generate mock chart data
        const now = new Date()
        const data = Array.from({ length: 24 }, (_, i) => ({
          hour: `${String(i).padStart(2, '0')}:00`,
          density: parseFloat((Math.sin(i * 0.5) * 0.2 + 0.4 + Math.random() * 0.1).toFixed(2)),
          speed: Math.round(40 + Math.cos(i * 0.5) * 15 + Math.random() * 5),
        }))
        setChartData(data)
      } finally {
        setLoading(false)
      }
    }
    load()
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [])

  const dist = summary?.congestionDistribution || {}
  const total = Object.values(dist).reduce((s, v) => s + v, 0) || 1

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Traffic Intelligence Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">Real-time monitoring and AI predictions</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-400/10 px-3 py-1.5 rounded-full border border-emerald-400/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-dot" />
          LIVE
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Car} label="Active Segments" value={summary?.activeSegments ?? '—'} color="blue" />
        <StatCard icon={Activity} label="Avg Speed" value={summary ? `${Math.round(summary.averageSpeed)} km/h` : '—'} color="emerald" />
        <StatCard icon={AlertTriangle} label="Active Alerts" value={alerts.length} color="yellow" />
        <StatCard icon={Zap} label="Congested" value={dist.heavy || dist.standstill ? `${((dist.heavy || 0) + (dist.standstill || 0))}` : '—'} sub="heavy + standstill segments" color="red" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Density over time */}
        <div className="glass rounded-xl p-4">
          <h2 className="text-sm font-semibold text-white mb-4">24h Congestion Density</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="densityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#64748b' }} interval={3} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} domain={[0, 1]} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Area type="monotone" dataKey="density" stroke="#3b82f6" fill="url(#densityGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Speed over time */}
        <div className="glass rounded-xl p-4">
          <h2 className="text-sm font-semibold text-white mb-4">24h Average Speed (km/h)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}>
              <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#64748b' }} interval={3} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="speed" fill="#10b981" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Congestion distribution */}
      <div className="glass rounded-xl p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Congestion Distribution</h2>
        <div className="space-y-2">
          {['free', 'light', 'moderate', 'heavy', 'standstill'].map(level => {
            const count = dist[level] || 0
            const pct = Math.round((count / total) * 100)
            return (
              <div key={level} className="flex items-center gap-3 text-sm">
                <div className="w-20 text-slate-400 capitalize">{level}</div>
                <div className="flex-1 bg-slate-800 rounded-full h-2">
                  <div className="h-2 rounded-full transition-all"
                    style={{ width: `${pct}%`, background: CONGESTION_COLOR[level] }} />
                </div>
                <div className="w-10 text-right text-slate-300">{pct}%</div>
                <div className="w-8 text-right text-slate-500 text-xs">{count}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Active alerts */}
      {alerts.length > 0 && (
        <div className="glass rounded-xl p-4">
          <h2 className="text-sm font-semibold text-white mb-3">Active Alerts</h2>
          <div className="space-y-2">
            {alerts.slice(0, 5).map(alert => (
              <div key={alert._id} className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/50">
                <div className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${
                  alert.severity === 'critical' ? 'bg-red-500' :
                  alert.severity === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                }`} />
                <div>
                  <div className="text-sm font-medium text-white">{alert.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{alert.message}</div>
                </div>
                <div className={`ml-auto text-xs px-2 py-0.5 rounded capitalize ${
                  alert.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                  alert.severity === 'warning' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'
                }`}>{alert.severity}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
