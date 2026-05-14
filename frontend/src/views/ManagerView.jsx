import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ActionFeed from '../components/ActionFeed'
import { useAlarms } from '../hooks/useAlarms'

export default function ManagerView({ snapshot }) {
  const { alarms } = useAlarms(snapshot)
  const critical = alarms.filter((alarm) => alarm.severity === 'CRITICAL').length
  const warning = alarms.filter((alarm) => alarm.severity === 'WARNING').length
  const totalSensors = Object.keys(snapshot?.readings || {}).length || 8
  const normal = Math.max(0, totalSensors - critical - warning)
  const health = snapshot?.system_health || 'NORMAL'
  const lastUpdate = snapshot?.timestamp ? new Date(snapshot.timestamp).toLocaleTimeString() : '—'
  const kpisLive = snapshot?.kpis

  const pieData = [
    { name: 'Critical', value: critical, color: '#ef4444' },
    { name: 'Warning', value: warning, color: '#f59e0b' },
    { name: 'Normal', value: normal, color: '#22c55e' },
  ]

  const kpis = [
    { label: 'System Health', value: health, color: health === 'NORMAL' ? 'text-emerald-300' : health === 'DEGRADED' ? 'text-amber-300' : 'text-red-300' },
    { label: 'Active Alarms', value: alarms.length, color: 'text-white' },
    { label: 'Critical Events', value: critical, color: 'text-red-300' },
    { label: 'Sensors Online', value: totalSensors, color: 'text-emerald-300' },
  ]

  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <div key={item.label} className="glass-panel rounded-2xl p-4 text-center">
            <p className="mb-1 text-xs uppercase tracking-[0.2em] text-slate-400">{item.label}</p>
            <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
          </div>
        ))}
      </div>
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-200">Executive Snapshot</p>
            <p className="text-xs text-slate-400">Last updated {lastUpdate}</p>
          </div>
          <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-slate-400">
            <span className="rounded-full bg-slate-900/70 px-3 py-1">Response SLA 98%</span>
            <span className="rounded-full bg-slate-900/70 px-3 py-1">Auto-triage 62%</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="glass-panel rounded-2xl p-4">
          <p className="mb-3 text-sm font-semibold text-slate-200">Operational Pulse</p>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-slate-900/70 p-3 text-slate-300">Alarm rate/min <span className="ml-2 text-white">{kpisLive?.alarm_rate_per_min ?? '—'}</span></div>
            <div className="rounded-lg bg-slate-900/70 p-3 text-slate-300">Avg priority <span className="ml-2 text-white">{kpisLive?.avg_priority ?? '—'}</span></div>
            <div className="rounded-lg bg-slate-900/70 p-3 text-slate-300">Top cluster <span className="ml-2 text-white">{kpisLive?.top_cluster || 'None'}</span></div>
            <div className="rounded-lg bg-slate-900/70 p-3 text-slate-300">Snoozed <span className="ml-2 text-white">{kpisLive?.snoozed ?? 0}</span></div>
          </div>
        </div>
        <ActionFeed items={snapshot?.action_log} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="glass-panel rounded-2xl p-4">
          <p className="mb-3 text-sm font-semibold text-slate-200">Alarm Distribution</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ name, value }) => `${name}: ${value}`}
                labelLine={false}
              >
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', color: '#e2e8f0', fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="mb-3 text-sm font-semibold text-slate-200">RL Alarm Priorities</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={alarms.slice(0, 6).map((alarm) => ({ name: alarm.sensor_id.replace(/_/g, ' '), score: Math.round((alarm.rl_priority_score || 0) * 100) }))}>
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(148,163,184,0.2)', color: '#e2e8f0', fontSize: 11 }} />
              <Bar dataKey="score" fill="#38bdf8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="glass-panel rounded-2xl p-4">
        <p className="mb-2 text-sm font-semibold text-slate-200">AI System Summary</p>
        <p className="text-sm text-slate-300">{snapshot?.ai_summary?.summary || 'Generating summary...'}</p>
      </div>
    </div>
  )
}
