import AlarmCard from './AlarmCard'

export default function AlarmPanel({ title, subtitle, alarms, onFeedback, emptyMessage = 'No active alarms' }) {
  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm font-semibold text-slate-200">{title}</p>
        {subtitle && <span className="text-xs text-slate-400">{subtitle}</span>}
      </div>
      <div className="max-h-[26rem] overflow-y-auto pr-1">
        {alarms.length === 0 ? (
          <p className="text-sm text-emerald-300">{emptyMessage}</p>
        ) : (
          alarms.map((alarm) => <AlarmCard key={alarm.alarm_id} alarm={alarm} onFeedback={onFeedback} />)
        )}
      </div>
    </div>
  )
}
