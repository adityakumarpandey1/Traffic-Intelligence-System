import React, { useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import { predictionAPI } from '../services/api'
import { TrendingUp, Loader2, MapPin, X } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import toast from 'react-hot-toast'

const INDIA_SEGMENTS = [
  { id: 'BLR_MG_001',      name: 'MG Road',              city: 'Bengaluru',          lat: 12.9757, lng: 77.6057 },
  { id: 'BLR_ORR_001',     name: 'Outer Ring Road',      city: 'Bengaluru',          lat: 12.9352, lng: 77.6245 },
  { id: 'BLR_HSR_001',     name: 'Hosur Road',           city: 'Bengaluru',          lat: 12.9081, lng: 77.6476 },
  { id: 'BLR_WH_001',      name: 'Whitefield Road',      city: 'Bengaluru',          lat: 12.9698, lng: 77.7500 },
  { id: 'BLR_ECITY_001',   name: 'Electronic City',      city: 'Bengaluru',          lat: 12.8399, lng: 77.6770 },
  { id: 'BLR_MYSORE_001',  name: 'Mysore Road',          city: 'Bengaluru',          lat: 12.9543, lng: 77.5360 },
  { id: 'BLR_BLR_001',     name: 'Bellary Road',         city: 'Bengaluru',          lat: 13.0358, lng: 77.5970 },
  { id: 'MUM_WEH_001',     name: 'Western Express Hwy',  city: 'Mumbai',             lat: 19.1136, lng: 72.8697 },
  { id: 'MUM_EEH_001',     name: 'Eastern Express Hwy',  city: 'Mumbai',             lat: 19.0760, lng: 72.9001 },
  { id: 'MUM_LINK_001',    name: 'Link Road',            city: 'Mumbai',             lat: 19.1305, lng: 72.8384 },
  { id: 'MUM_CST_001',     name: 'CST Road',             city: 'Mumbai',             lat: 19.0683, lng: 72.8684 },
  { id: 'MUM_LBS_001',     name: 'LBS Marg',             city: 'Mumbai',             lat: 19.1032, lng: 72.8726 },
  { id: 'DEL_NH48_001',    name: 'NH-48 Gurgaon Hwy',   city: 'Delhi',              lat: 28.5355, lng: 77.3910 },
  { id: 'DEL_RING_001',    name: 'Ring Road',            city: 'Delhi',              lat: 28.6353, lng: 77.2250 },
  { id: 'DEL_NOIDA_001',   name: 'DND Flyway Noida',    city: 'Delhi',              lat: 28.5708, lng: 77.3219 },
  { id: 'DEL_DWARKA_001',  name: 'Dwarka Expressway',   city: 'Delhi',              lat: 28.5921, lng: 77.0460 },
  { id: 'DEL_GT_001',      name: 'GT Road',              city: 'Delhi',              lat: 28.7041, lng: 77.1025 },
  { id: 'HYD_ORR_001',     name: 'Outer Ring Road',     city: 'Hyderabad',          lat: 17.4065, lng: 78.4772 },
  { id: 'HYD_HITEC_001',   name: 'HITEC City Road',     city: 'Hyderabad',          lat: 17.4474, lng: 78.3762 },
  { id: 'HYD_GACHIBOWLI',  name: 'Gachibowli Road',     city: 'Hyderabad',          lat: 17.4401, lng: 78.3489 },
  { id: 'HYD_TANK_001',    name: 'Tank Bund Road',      city: 'Hyderabad',          lat: 17.4239, lng: 78.4738 },
  { id: 'CHN_ECR_001',     name: 'East Coast Road',     city: 'Chennai',            lat: 12.9249, lng: 80.1000 },
  { id: 'CHN_GST_001',     name: 'GST Road',            city: 'Chennai',            lat: 12.9515, lng: 80.1462 },
  { id: 'CHN_OMR_001',     name: 'OMR IT Corridor',     city: 'Chennai',            lat: 12.9010, lng: 80.2279 },
  { id: 'CHN_ANNA_001',    name: 'Anna Salai',          city: 'Chennai',            lat: 13.0569, lng: 80.2425 },
  { id: 'PUN_HINJEWADI',   name: 'Hinjewadi IT Park',  city: 'Pune',               lat: 18.5912, lng: 73.7389 },
  { id: 'PUN_NH48_001',    name: 'NH-48 Mumbai Hwy',   city: 'Pune',               lat: 18.5204, lng: 73.8567 },
  { id: 'PUN_FC_001',      name: 'FC Road',             city: 'Pune',               lat: 18.5196, lng: 73.8355 },
  { id: 'KOL_EM_001',      name: 'EM Bypass',          city: 'Kolkata',            lat: 22.5354, lng: 88.3954 },
  { id: 'KOL_VIP_001',     name: 'VIP Road',           city: 'Kolkata',            lat: 22.5726, lng: 88.4312 },
  { id: 'KOL_AJC_001',     name: 'AJC Bose Road',      city: 'Kolkata',            lat: 22.5448, lng: 88.3567 },
  { id: 'AMD_SG_001',      name: 'SG Highway',         city: 'Ahmedabad',          lat: 23.0395, lng: 72.5270 },
  { id: 'AMD_CG_001',      name: 'CG Road',            city: 'Ahmedabad',          lat: 23.0334, lng: 72.5619 },
  { id: 'JAI_AJMER_001',   name: 'Ajmer Road',         city: 'Jaipur',             lat: 26.9124, lng: 75.7873 },
  { id: 'JAI_TONK_001',    name: 'Tonk Road',          city: 'Jaipur',             lat: 26.8467, lng: 75.8069 },
  { id: 'JAI_JLN_001',     name: 'JLN Marg',           city: 'Jaipur',             lat: 26.8918, lng: 75.8245 },
  { id: 'SUR_RING_001',    name: 'Ring Road',          city: 'Surat',              lat: 21.1702, lng: 72.8311 },
  { id: 'SUR_UDHNA_001',   name: 'Udhna Magdalla Rd',  city: 'Surat',              lat: 21.1784, lng: 72.8629 },
  { id: 'LKO_AMAR_001',    name: 'Amar Shaheed Path',  city: 'Lucknow',            lat: 26.8467, lng: 80.9462 },
  { id: 'LKO_GH_001',      name: 'Gomti Nagar Road',   city: 'Lucknow',            lat: 26.8631, lng: 81.0100 },
  { id: 'KOC_NH66_001',    name: 'NH-66 Bypass',       city: 'Kochi',              lat: 9.9312,  lng: 76.2673 },
  { id: 'KOC_MARINE_001',  name: 'Marine Drive',       city: 'Kochi',              lat: 9.9658,  lng: 76.2800 },
  { id: 'CHD_NH5_001',     name: 'NH-5',               city: 'Chandigarh',         lat: 30.7333, lng: 76.7794 },
  { id: 'CHD_SEC17_001',   name: 'Sector 17 Road',     city: 'Chandigarh',         lat: 30.7413, lng: 76.7856 },
  { id: 'NAG_WARDHA_001',  name: 'Wardha Road',        city: 'Nagpur',             lat: 21.1458, lng: 79.0882 },
  { id: 'NAG_RING_001',    name: 'Ring Road',          city: 'Nagpur',             lat: 21.1462, lng: 79.0520 },
  { id: 'IND_AB_001',      name: 'AB Road',            city: 'Indore',             lat: 22.7196, lng: 75.8577 },
  { id: 'IND_BYPASS_001',  name: 'Bypass Road',        city: 'Indore',             lat: 22.7500, lng: 75.8800 },
  { id: 'BHO_HOSH_001',    name: 'Hoshangabad Road',   city: 'Bhopal',             lat: 23.2599, lng: 77.4126 },
  { id: 'VIZ_BEACH_001',   name: 'Beach Road',         city: 'Visakhapatnam',      lat: 17.6868, lng: 83.2185 },
  { id: 'VIZ_NH16_001',    name: 'NH-16',              city: 'Visakhapatnam',      lat: 17.7231, lng: 83.3012 },
  { id: 'CBE_AVIN_001',    name: 'Avinashi Road',      city: 'Coimbatore',         lat: 11.0168, lng: 77.0003 },
  { id: 'GUW_NH27_001',    name: 'NH-27',              city: 'Guwahati',           lat: 26.1445, lng: 91.7362 },
  { id: 'PAT_ASHOK_001',   name: 'Ashok Raj Path',     city: 'Patna',              lat: 25.5941, lng: 85.1376 },
  { id: 'VAR_LANKA_001',   name: 'Lanka Road',         city: 'Varanasi',           lat: 25.2677, lng: 82.9913 },
  { id: 'AMR_GT_001',      name: 'GT Road',            city: 'Amritsar',           lat: 31.6340, lng: 74.8723 },
  { id: 'MYS_HUNSUR_001',  name: 'Hunsur Road',        city: 'Mysuru',             lat: 12.2958, lng: 76.6394 },
  { id: 'TVM_NH66_001',    name: 'NH-66',              city: 'Thiruvananthapuram', lat: 8.5241,  lng: 76.9366 },
  { id: 'RAN_NH33_001',    name: 'NH-33',              city: 'Ranchi',             lat: 23.3441, lng: 85.3096 },
  { id: 'BHU_NH16_001',    name: 'NH-16',              city: 'Bhubaneswar',        lat: 20.2961, lng: 85.8245 },
  { id: 'MNG_NH75_001',    name: 'NH-75',              city: 'Mangaluru',          lat: 12.9141, lng: 74.8560 },
  { id: 'TRI_NH44_001',    name: 'NH-44',              city: 'Tiruchirappalli',    lat: 10.7905, lng: 78.7047 },
  { id: 'AGR_NH19_001',    name: 'NH-19 Taj Express',  city: 'Agra',               lat: 27.1767, lng: 78.0081 },
  { id: 'KAN_GT_001',      name: 'GT Road',            city: 'Kanpur',             lat: 26.4499, lng: 80.3319 },
]

const CONGESTION_COLOR = {
  free: '#22c55e', light: '#84cc16', moderate: '#f59e0b',
  heavy: '#ef4444', standstill: '#991b1b'
}

const makeIcon = (isSelected) => L.divIcon({
  className: '',
  html: isSelected
    ? `<div style="width:22px;height:22px;border-radius:50%;background:#3b82f6;border:3px solid white;box-shadow:0 0 12px #3b82f6aa;"></div>`
    : `<div style="width:12px;height:12px;border-radius:50%;background:#60a5fa;border:2px solid white;box-shadow:0 0 5px #3b82f666;"></div>`,
  iconSize: isSelected ? [22, 22] : [12, 12],
  iconAnchor: isSelected ? [11, 11] : [6, 6],
})

const CITIES = [...new Set(INDIA_SEGMENTS.map(s => s.city))].sort()

export default function PredictionsPage() {
  const [selected, setSelected] = useState(null)
  const [horizon, setHorizon] = useState(60)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const handleSelect = (seg) => { setSelected(seg); setResult(null) }

  const handlePredict = async () => {
    if (!selected) return toast.error('Click a road on the map to select it first')
    setLoading(true)
    try {
      const { data } = await predictionAPI.getForSegment(selected.id, horizon)
      const pred = data.predictions?.[0]
      setResult(pred?.data || null)
      if (!pred?.data) toast.error('ML service unavailable — is ml-service running on port 8000?')
    } catch (err) {
      toast.error('Prediction failed: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }

  const filtered = search
    ? INDIA_SEGMENTS.filter(s =>
        s.city.toLowerCase().includes(search.toLowerCase()) ||
        s.name.toLowerCase().includes(search.toLowerCase()))
    : INDIA_SEGMENTS

  const chartData = result?.forecasts?.map((f, i) => ({
    t: `+${(i + 1) * 15}m`, density: f.density, speed: f.speed,
  })) || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* Top bar */}
      <div className="glass border-b border-slate-700/50 px-5 py-2.5 flex items-center gap-3 flex-shrink-0">
        <TrendingUp size={16} className="text-blue-400" />
        <span className="text-sm font-semibold text-white">AI Traffic Predictions</span>
        <span className="text-xs text-slate-400 hidden md:block">Click any blue dot on the map → predict</span>
        <div className="ml-auto flex items-center gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Search city or road..."
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs w-44 focus:outline-none focus:border-blue-500" />
          <select value={horizon} onChange={e => setHorizon(Number(e.target.value))}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500">
            <option value={15}>15 min</option>
            <option value={30}>30 min</option>
            <option value={60}>1 hour</option>
            <option value={120}>2 hours</option>
            <option value={180}>3 hours</option>
          </select>
        </div>
      </div>

      {/* Body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* MAP */}
        <div style={{ flex: 1, position: 'relative' }}>
          <MapContainer center={[20.5937, 78.9629]} zoom={5} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="&copy; CARTO" />
            {filtered.map(seg => (
              <Marker key={seg.id} position={[seg.lat, seg.lng]}
                icon={makeIcon(selected?.id === seg.id)}
                eventHandlers={{ click: () => handleSelect(seg) }}>
                <Popup>
                  <div style={{ background: '#1e293b', color: '#e2e8f0', padding: '10px 12px', borderRadius: 8, minWidth: 170 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{seg.name}</div>
                    <div style={{ color: '#94a3b8', fontSize: 11, marginBottom: 8 }}>{seg.city}</div>
                    <button onClick={() => handleSelect(seg)}
                      style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '5px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, width: '100%' }}>
                      📍 Select &amp; Predict
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          {/* Legend */}
          <div style={{ position: 'absolute', bottom: 16, left: 16, zIndex: 1000 }}
            className="glass rounded-lg px-3 py-2 text-xs text-slate-400">
            <div className="text-slate-200 font-medium">🗺 {INDIA_SEGMENTS.length} roads across India</div>
            <div className="mt-0.5">Click any <span style={{color:'#60a5fa'}}>●</span> to select a road</div>
          </div>
        </div>

        {/* SIDE PANEL */}
        <div style={{ width: 300, display: 'flex', flexDirection: 'column', borderLeft: '1px solid rgba(51,65,85,0.5)', overflowY: 'auto' }}
          className="glass">

          {/* Selected info + predict button */}
          <div className="p-4 border-b border-slate-700/50 flex-shrink-0">
            {selected ? (
              <>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-white font-semibold text-sm">{selected.name}</div>
                    <div className="text-slate-400 text-xs mt-0.5 flex items-center gap-1">
                      <MapPin size={10} /> {selected.city}
                    </div>
                  </div>
                  <button onClick={() => { setSelected(null); setResult(null) }} className="text-slate-500 hover:text-white">
                    <X size={14} />
                  </button>
                </div>
                <button onClick={handlePredict} disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white py-2 rounded-lg text-sm">
                  {loading ? <><Loader2 size={13} className="animate-spin" /> Predicting...</> : <><TrendingUp size={13} /> Generate Prediction</>}
                </button>
              </>
            ) : (
              <div className="text-center py-5">
                <MapPin size={26} className="mx-auto text-slate-600 mb-2" />
                <div className="text-slate-400 text-sm">Click any road on the map</div>
                <div className="text-slate-500 text-xs mt-1">or use the list below</div>
              </div>
            )}
          </div>

          {/* Results OR city list */}
          {result ? (
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-3 gap-1.5">
                {[['MAE', result.model_metrics?.mae?.toFixed(4)], ['RMSE', result.model_metrics?.rmse?.toFixed(4)], ['R²', result.model_metrics?.r2?.toFixed(4)]].map(([k, v]) => (
                  <div key={k} className="bg-slate-800 rounded-lg p-2 text-center">
                    <div className="text-xs text-slate-400">{k}</div>
                    <div className="text-sm font-bold text-white">{v ?? '—'}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-medium text-slate-300 mb-1.5">Density Forecast</div>
                <ResponsiveContainer width="100%" height={130}>
                  <LineChart data={chartData}>
                    <XAxis dataKey="t" tick={{ fontSize: 9, fill: '#64748b' }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 9, fill: '#64748b' }} width={22} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 6, fontSize: 10 }} />
                    <ReferenceLine y={0.6} stroke="#ef4444" strokeDasharray="3 3" />
                    <Line type="monotone" dataKey="density" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1">
                {result.forecasts?.map((f, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs px-2 py-1.5 rounded bg-slate-800/60">
                    <span className="text-slate-400 w-9">{`+${(i+1)*15}m`}</span>
                    <span className="text-white w-9">{(f.density*100).toFixed(0)}%</span>
                    <span className="text-slate-300 w-12">{f.speed?.toFixed(0)}km/h</span>
                    <span className="flex-1 text-center px-1 py-0.5 rounded capitalize text-xs"
                      style={{ background: CONGESTION_COLOR[f.congestion_level]+'25', color: CONGESTION_COLOR[f.congestion_level] }}>
                      {f.congestion_level}
                    </span>
                  </div>
                ))}
              </div>
              <button onClick={() => setResult(null)} className="w-full text-xs text-slate-400 hover:text-white bg-slate-800 py-1.5 rounded-lg">
                ← New Selection
              </button>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3">
              <div className="text-xs text-slate-500 uppercase font-medium mb-2">Quick Select</div>
              {CITIES.filter(c => !search || c.toLowerCase().includes(search.toLowerCase())).map(city => {
                const segs = INDIA_SEGMENTS.filter(s => s.city === city && (!search || s.name.toLowerCase().includes(search.toLowerCase()) || s.city.toLowerCase().includes(search.toLowerCase())))
                if (segs.length === 0) return null
                return (
                  <div key={city} className="mb-3">
                    <div className="text-xs font-semibold text-slate-300 mb-1 px-1">{city}</div>
                    {segs.map(seg => (
                      <button key={seg.id} onClick={() => handleSelect(seg)}
                        className={`w-full text-left px-2 py-1.5 rounded-lg text-xs mb-0.5 transition-colors ${
                          selected?.id === seg.id
                            ? 'bg-blue-600/30 text-blue-300 border border-blue-500/30'
                            : 'text-slate-400 hover:bg-slate-700/60 hover:text-white'
                        }`}>
                        {seg.name}
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
