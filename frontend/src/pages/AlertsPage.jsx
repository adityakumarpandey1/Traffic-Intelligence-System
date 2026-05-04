import React, { useEffect, useState } from 'react'
import { alertAPI } from '../services/api'
import { Bell, AlertTriangle, Info, XCircle, CheckCircle, RefreshCw } from 'lucide-react'

const SEVERITY_CONFIG = {
  critical: { icon: XCircle, color: 'red', label: 'Critical' },
  warning: { icon: AlertTriangle, color: 'yellow', label: 'Warning' },
  info: { icon: Info, color: 'blue', label: 'Info' },
}

const TYPE_LABELS = {
  congestion: '🚗 Congestion',
  incident: '⚠️ Incident',
  weather: '🌧 Weather',
  prediction: '🤖 AI Alert',
  system: '⚙️ System',
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await alertAPI.getAll({ limit: 100 })
      setAlerts(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      // Demo fallback
      setAlerts([
        { _id: '1', type: 'congestion', severity: 'critical', title: 'Severe Congestion — MG Road', message: 'Standstill traffic near Trinity Circle. Expected clearance: 45 min.', isActive: true, createdAt: new Date().toISOString() },
        { _id: '2', type: 'incident', severity: 'warning', title: 'Accident — Hosur Road', message: 'Minor collision near Electronic City flyover. 1 lane blocked.', isActive: true, createdAt: new Date(Date.now() - 20*60000).toISOString() },
        { _id: '3', type: 'weather', severity: 'info', title: 'Heavy Rain Alert', message: 'Heavy rainfall expected in South Bengaluru. Allow extra travel time.', isActive: true, createdAt: new Date(Date.now() - 60*60000).toISOString() },
        { _id: '4', type: 'prediction', severity: 'warning', title: 'AI Forecast: Peak Congestion Ahead', message: 'ML model predicts 85% congestion on ORR between 18:00–19:30.', isActive: false, createdAt: new Date(Date.now() - 3*60*60000).toISOString() },
      ])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'all' ? alerts : alerts.filter(a => a.severity === filter)
  const activeCount = alerts.filter(a => a.isActive).length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Alerts & Incidents</h1>
          <p className="text-slate-400 text-sm mt-0.5">{activeCount} active alert{activeCount !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg transition-colors">
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['all', 'critical', 'warning', 'info'].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-xs capitalize transition-colors ${
              filter === s ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}>{s}</button>
        ))}
      </div>

      {/* Alert list */}
      <div className="space-y-3">
        {filtered.length === 0 && !loading && (
          <div className="glass rounded-xl p-8 text-center">
            <Bell size={32} className="mx-auto text-slate-600 mb-3" />
            <div className="text-slate-400 text-sm">No alerts found</div>
          </div>
        )}

        {filtered.map(alert => {
          const cfg = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info
          const Icon = cfg.icon
          return (
            <div key={alert._id}
              className={`glass rounded-xl p-4 border transition-all ${
                alert.isActive
                  ? `border-${cfg.color}-500/30 hover:border-${cfg.color}-500/50`
                  : 'border-slate-700/30 opacity-60'
              }`}>
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg bg-${cfg.color}-500/10 flex-shrink-0`}>
                  <Icon size={16} className={`text-${cfg.color}-400`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-white">{alert.title}</span>
                    {!alert.isActive && (
                      <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
                        <CheckCircle size={10} /> Resolved
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{alert.message}</div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                    <span>{TYPE_LABELS[alert.type] || alert.type}</span>
                    <span>·</span>
                    <span>{new Date(alert.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                <div className={`flex-shrink-0 text-xs px-2 py-1 rounded-lg capitalize bg-${cfg.color}-500/10 text-${cfg.color}-400`}>
                  {cfg.label}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
