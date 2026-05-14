export default function TopologyMap({ readings, alarms }) {
  const nodes = [
    { id: 'temp_pump3', label: 'Pump 3', x: 180, y: 140 },
    { id: 'flow_main', label: 'Flow', x: 300, y: 140 },
    { id: 'pressure_tank', label: 'Tank A', x: 420, y: 80 },
    { id: 'level_tankA', label: 'Level', x: 420, y: 200 },
    { id: 'temp_reactor', label: 'Reactor', x: 540, y: 140 },
  ]

  const getSensorColor = (id) => {
    const alarm = (alarms || []).find((item) => item.sensor_id === id)
    if (!alarm) return '#22c55e'
    if (alarm.acknowledged) return '#22c55e'
    if (alarm.snoozed) return '#64748b'
    return alarm.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'
  }

  const getSensorBadge = (id) => {
    const alarm = (alarms || []).find((item) => item.sensor_id === id)
    if (!alarm) return null
    if (alarm.acknowledged) return { label: 'ACK', color: '#22c55e' }
    if (alarm.snoozed) return { label: 'SNOOZED', color: '#64748b' }
    return alarm.severity === 'CRITICAL'
      ? { label: 'FAULT', color: '#ef4444' }
      : { label: 'WARN', color: '#f59e0b' }
  }

  const getReading = (id) => {
    const reading = readings?.[id]
    return reading ? `${reading.value} ${reading.unit}` : '—'
  }

  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-200">System Topology</p>
        <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />Normal</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" />Warning</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-400" />Critical</span>
        </div>
      </div>
      <svg viewBox="0 0 640 280" className="w-full">
        <line x1="220" y1="140" x2="285" y2="140" stroke="#475569" strokeWidth="2" />
        <line x1="315" y1="140" x2="405" y2="100" stroke="#475569" strokeWidth="2" />
        <line x1="315" y1="140" x2="405" y2="200" stroke="#475569" strokeWidth="2" />
        <line x1="455" y1="80" x2="525" y2="140" stroke="#475569" strokeWidth="2" />
        <line x1="455" y1="200" x2="525" y2="140" stroke="#475569" strokeWidth="2" />
        {nodes.map((node) => (
          <g key={node.id}>
            <circle cx={node.x} cy={node.y} r="28" fill="#0f172a" stroke={getSensorColor(node.id)} strokeWidth="2.5" />
            <text x={node.x} y={node.y - 6} textAnchor="middle" fill="white" fontSize="10" fontWeight="600">
              {node.label}
            </text>
            <text x={node.x} y={node.y + 8} textAnchor="middle" fill="#94a3b8" fontSize="9">
              {getReading(node.id)}
            </text>
            {getSensorBadge(node.id) && (
              <text x={node.x} y={node.y + 24} textAnchor="middle" fill={getSensorBadge(node.id).color} fontSize="8" fontWeight="700">
                {getSensorBadge(node.id).label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}
