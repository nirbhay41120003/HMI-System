import { useEffect, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function TrendChart({ sensorId, label }) {
  const [data, setData] = useState([])
  const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

  useEffect(() => {
    if (!sensorId) return

    fetch(`${apiBase}/history/sensor/${sensorId}?limit=40`)
      .then((response) => response.json())
      .then((rows) =>
        setData(
          rows.map((row) => ({
            time: new Date(row.timestamp).toLocaleTimeString(),
            value: row.value,
          })),
        ),
      )
  }, [sensorId, apiBase])

  const latest = data.length > 0 ? data[data.length - 1].value : null

  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-200">{label || sensorId}</p>
        <span className="text-xs text-slate-400">{latest !== null ? latest : '—'}</span>
      </div>
      <ResponsiveContainer width="100%" height={140}>
        <LineChart data={data}>
          <XAxis dataKey="time" hide />
          <YAxis width={40} tick={{ fontSize: 10, fill: '#94a3b8' }} />
          <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', color: '#e2e8f0', fontSize: 11 }} />
          <Line type="monotone" dataKey="value" stroke="#38bdf8" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
