export default function ActionFeed({ items }) {
  const actions = items || []

  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm font-semibold text-slate-200">Action Feed</p>
        <span className="text-xs text-slate-400">Operator responses</span>
      </div>
      {actions.length === 0 ? (
        <p className="text-sm text-slate-400">No recent actions yet.</p>
      ) : (
        <ul className="space-y-2">
          {actions.slice(-6).reverse().map((item, index) => (
            <li key={`${item.alarm_id || 'action'}-${index}`} className="rounded-lg bg-slate-900/70 px-3 py-2 text-xs text-slate-200">
              <div className="flex items-center justify-between">
                <span className="uppercase tracking-[0.16em] text-slate-400">{item.action}</span>
                <span className="text-[10px] text-slate-500">{new Date(item.timestamp).toLocaleTimeString()}</span>
              </div>
              <div className="mt-1 text-xs text-slate-300">{item.sensor_id || 'System'} {item.severity ? `(${item.severity})` : ''}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
