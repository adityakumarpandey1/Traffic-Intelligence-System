import React, { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import { trafficAPI } from '../services/api'
import { RefreshCw } from 'lucide-react'

const CONGESTION_COLOR = {
  free: '#22c55e', light: '#84cc16', moderate: '#f59e0b',
  heavy: '#ef4444', standstill: '#991b1b'
}

// Auto-refresh helper
function AutoRefresh({ onRefresh, interval = 30000 }) {
  useEffect(() => {
    const id = setInterval(onRefresh, interval)
    return () => clearInterval(id)
  }, [onRefresh, interval])
  return null
}

export default function MapPage() {
  const [heatmapData, setHeatmapData] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [filter, setFilter] = useState('all')

  const loadData = async () => {
    try {
      const { data } = await trafficAPI.getHeatmap()
      setHeatmapData(Array.isArray(data) ? data : [])
      setLastUpdated(new Date())
    } catch (err) {
      console.error('Heatmap load failed:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filtered = filter === 'all' ? heatmapData : heatmapData.filter(d => d.congestionLevel === filter)

  // Mock data fallback for demo
  const demoPoints = [
    { _id: 'demo1', coordinates: [77.6057, 12.9757], congestionLevel: 'heavy', avgSpeed: 12, road: 'MG Road' },
    { _id: 'demo2', coordinates: [77.6245, 12.9352], congestionLevel: 'moderate', avgSpeed: 28, road: 'Outer Ring Road' },
    { _id: 'demo3', coordinates: [77.6476, 12.9081], congestionLevel: 'light', avgSpeed: 45, road: 'Hosur Road' },
    { _id: 'demo4', coordinates: [77.5970, 13.0358], congestionLevel: 'free', avgSpeed: 68, road: 'Bellary Road' },
    { _id: 'demo5', coordinates: [77.7500, 12.9698], congestionLevel: 'standstill', avgSpeed: 3, road: 'Whitefield Road' },
  ]

  const points = filtered.length > 0 ? filtered : demoPoints

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="glass border-b border-slate-700/50 px-6 py-3 flex items-center gap-4">
        <h1 className="text-sm font-semibold text-white">Live Traffic Map</h1>
        <div className="flex gap-2 ml-4">
          {['all', 'free', 'light', 'moderate', 'heavy', 'standstill'].map(level => (
            <button key={level} onClick={() => setFilter(level)}
              className={`px-3 py-1 rounded-full text-xs capitalize transition-all ${
                filter === level
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700'
              }`}>{level}</button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3">
          {lastUpdated && <span className="text-xs text-slate-500">Updated {lastUpdated.toLocaleTimeString()}</span>}
          <button onClick={loadData} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg">
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="glass border-b border-slate-700/30 px-6 py-2 flex items-center gap-4 text-xs">
        {Object.entries(CONGESTION_COLOR).map(([level, color]) => (
          <div key={level} className="flex items-center gap-1.5 text-slate-400 capitalize">
            <div className="w-3 h-3 rounded-full" style={{ background: color }} />
            {level}
          </div>
        ))}
      </div>

      {/* Map */}
      <div className="flex-1">
        <MapContainer center={[12.9716, 77.5946]} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          />
          <AutoRefresh onRefresh={loadData} />
          {points.map((point) => {
            const coords = point.coordinates || point.coords
            if (!coords || coords.length < 2) return null
            const [lng, lat] = coords
            const level = point.congestionLevel || point.level || 'moderate'
            return (
              <CircleMarker
                key={point._id || point.segmentId}
                center={[lat, lng]}
                radius={14}
                fillColor={CONGESTION_COLOR[level] || '#94a3b8'}
                fillOpacity={0.75}
                color={CONGESTION_COLOR[level] || '#94a3b8'}
                weight={2}
                opacity={0.9}
              >
                <Popup>
                  <div style={{ background: '#1e293b', color: '#e2e8f0', padding: 12, borderRadius: 8, minWidth: 160 }}>
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>{point.road || 'Road Segment'}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>{point.segmentId || point._id}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span>Status:</span>
                      <span style={{ color: CONGESTION_COLOR[level], fontWeight: 600, textTransform: 'capitalize' }}>{level}</span>
                    </div>
                    {(point.avgSpeed !== undefined || point.speed !== undefined) && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 2 }}>
                        <span>Speed:</span>
                        <span>{Math.round(point.avgSpeed ?? point.speed ?? 0)} km/h</span>
                      </div>
                    )}
                    {point.avgDensity !== undefined && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 2 }}>
                        <span>Density:</span>
                        <span>{Math.round((point.avgDensity || 0) * 100)}%</span>
                      </div>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            )
          })}
        </MapContainer>
      </div>
    </div>
  )
}
