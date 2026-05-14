import RoleSwitcher from './RoleSwitcher'

export default function Header({ snapshot, role, onRoleChange, onFault, connected }) {
  const alarms = snapshot?.alarms || []
  const critical = alarms.filter((alarm) => alarm.severity === 'CRITICAL').length
  const warning = alarms.filter((alarm) => alarm.severity === 'WARNING').length
  const health = snapshot?.system_health || 'NORMAL'
  const totalSensors = Object.keys(snapshot?.readings || {}).length
  const lastUpdate = snapshot?.timestamp ? new Date(snapshot.timestamp).toLocaleTimeString() : '—'
  const faultActive = snapshot?.fault_status?.active
  const faultRemaining = snapshot?.fault_status?.remaining_seconds

  const healthColor = {
    NORMAL: 'bg-emerald-500',
    DEGRADED: 'bg-amber-400',
    CRITICAL: 'bg-red-500',
  }

  return (
    <header className="glass-panel flex flex-wrap items-center justify-between gap-4 border-x-0 border-t-0 px-6 py-4">
      <div className="flex items-center gap-4">
        <div className={`status-dot h-3 w-3 rounded-full ${healthColor[health]} animate-pulse`} />
        <div>
          <p className="text-lg font-semibold tracking-wide text-white">HMI Situation Room</p>
          <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Next-gen alarm intelligence</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ${connected ? 'bg-emerald-950 text-emerald-300' : 'bg-red-950 text-red-300'}`}>
          {connected ? 'Live' : 'Reconnecting'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="hidden items-center gap-4 text-xs md:flex">
          <span className="text-slate-300">Updated {lastUpdate}</span>
          {faultActive && (
            <span className="rounded-full bg-red-950 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-red-300">
              Fault injected {faultRemaining ? `(${faultRemaining}s)` : ''}
            </span>
          )}
          <span className="text-red-300">Critical {critical}</span>
          <span className="text-amber-300">Warning {warning}</span>
          <span className="text-slate-300">Sensors {totalSensors}</span>
        </div>
        <RoleSwitcher role={role} onRoleChange={onRoleChange} />
        <button
          onClick={onFault}
          className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-red-200 transition hover:bg-red-500/20"
        >
          Inject Fault
        </button>
      </div>
    </header>
  )
}
