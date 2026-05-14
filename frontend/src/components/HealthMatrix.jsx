export default function HealthMatrix({ readings, alarms }) {
    const alarmMap = new Map((alarms || []).map((alarm) => [alarm.sensor_id, alarm]))
    const items = Object.entries(readings || {})

    return (
        <div className="glass-panel rounded-2xl p-4">
            <div className="mb-3 flex items-baseline justify-between">
                <p className="text-sm font-semibold text-slate-200">Signal Health Grid</p>
                <span className="text-xs text-slate-400">Live sensor status</span>
            </div>
            {items.length === 0 ? (
                <p className="text-sm text-slate-400">No readings yet.</p>
            ) : (
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                    {items.map(([sensorId, reading]) => {
                        const alarm = alarmMap.get(sensorId)
                        const color = alarm
                            ? alarm.acknowledged
                                ? 'border-emerald-400/60 text-emerald-200'
                                : alarm.snoozed
                                    ? 'border-slate-500/60 text-slate-300'
                                    : alarm.severity === 'CRITICAL'
                                        ? 'border-red-500/60 text-red-200'
                                        : 'border-amber-400/60 text-amber-200'
                            : 'border-emerald-400/60 text-emerald-200'

                        const status = alarm
                            ? alarm.acknowledged
                                ? 'ACK'
                                : alarm.snoozed
                                    ? 'SNOOZED'
                                    : alarm.severity === 'CRITICAL'
                                        ? 'FAULT'
                                        : 'WARN'
                            : 'NORMAL'

                        return (
                            <div key={sensorId} className={`rounded-lg border px-3 py-2 ${color}`}>
                                <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">{sensorId.replace(/_/g, ' ')}</div>
                                <div className="mt-1 font-semibold text-white">{reading.value} {reading.unit}</div>
                                <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-slate-400">{status}</div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
