export default function AlarmCard({ alarm, onFeedback }) {
  const severityStyles = {
    CRITICAL: 'border-red-500 bg-red-950/70',
    WARNING: 'border-amber-500 bg-amber-950/60',
    INFO: 'border-sky-500 bg-sky-950/60',
  }

  const score = Math.round((alarm.rl_priority_score || 0) * 100)

  return (
    <div className={`mb-3 rounded-r-lg border-l-4 p-4 ${severityStyles[alarm.severity] || severityStyles.INFO}`}>
      <div className="mb-1 flex items-start justify-between gap-3">
        <span className="text-sm font-semibold text-white">{alarm.message}</span>
        <span className="shrink-0 text-xs text-slate-300">RL {score}%</span>
      </div>
      {alarm.correlated_group_label && (
        <div className="mb-1 text-xs text-violet-300">Linked cluster: {alarm.correlated_group_label}</div>
      )}
      {alarm.correlated_diagnosis && (
        <div className="mb-2 text-xs text-slate-400">{alarm.correlated_diagnosis}</div>
      )}
      {alarm.ai_summary && <p className="mt-1 mb-2 text-xs italic text-slate-300">{alarm.ai_summary}</p>}
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>{new Date(alarm.timestamp).toLocaleTimeString()}</span>
        {alarm.snoozed && <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-slate-300">Snoozed</span>}
      </div>
      {!alarm.acknowledged ? (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onFeedback(alarm.alarm_id, 'acknowledged')}
            className="rounded px-2 py-1 text-xs bg-emerald-700 text-white hover:bg-emerald-600"
          >
            Acknowledge
          </button>
          <button
            onClick={() => onFeedback(alarm.alarm_id, 'escalated')}
            className="rounded px-2 py-1 text-xs bg-red-700 text-white hover:bg-red-600"
          >
            Escalate
          </button>
          <button
            onClick={() => onFeedback(alarm.alarm_id, 'snoozed')}
            className="rounded px-2 py-1 text-xs bg-slate-700 text-white hover:bg-slate-600"
          >
            Snooze
          </button>
        </div>
      ) : (
        <span className="text-xs text-emerald-300">Acknowledged</span>
      )}
    </div>
  )
}
