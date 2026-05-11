import AlarmCard from './AlarmCard'

export default function AlarmPanel({ title, alarms, onFeedback, emptyMessage = 'No active alarms' }) {
  return (
    <div className="glass-panel rounded-2xl p-4">
      <p className="mb-3 text-sm font-semibold text-slate-200">{title}</p>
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
