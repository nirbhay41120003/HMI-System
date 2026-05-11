import { useEffect, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function TrendChart({ sensorId, label }) {
  const [data, setData] = useState([])

  useEffect(() => {
    if (!sensorId) return

    fetch(`http://localhost:8000/history/sensor/${sensorId}?limit=40`)
      .then((response) => response.json())
      .then((rows) =>
        setData(
          rows.map((row) => ({
            time: new Date(row.timestamp).toLocaleTimeString(),
            value: row.value,
          })),
        ),
      )
  }, [sensorId])

  return (
    <div className="glass-panel rounded-2xl p-4">
      <p className="mb-3 text-sm font-semibold text-slate-200">{label || sensorId}</p>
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
