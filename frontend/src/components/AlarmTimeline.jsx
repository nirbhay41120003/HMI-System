import { useEffect, useState } from 'react'

export default function AlarmTimeline({ apiBase }) {
    const [items, setItems] = useState([])
    const base = apiBase || import.meta.env.VITE_API_BASE || 'http://localhost:8000'

    useEffect(() => {
        fetch(`${base}/history/alarms?limit=6`)
            .then((response) => response.json())
            .then((rows) => setItems(rows))
            .catch(() => setItems([]))
    }, [base])

    return (
        <div className="glass-panel rounded-2xl p-4">
            <div className="mb-3 flex items-baseline justify-between">
                <p className="text-sm font-semibold text-slate-200">Incident Timeline</p>
                <span className="text-xs text-slate-400">Last 6 alarms</span>
            </div>
            {items.length === 0 ? (
                <p className="text-sm text-slate-400">No incidents recorded.</p>
            ) : (
                <ul className="space-y-2">
                    {items.map((item) => (
                        <li key={item.id} className="rounded-lg bg-slate-900/70 px-3 py-2 text-xs text-slate-200">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-100">{item.message}</span>
                                <span className="text-[10px] text-slate-500">{new Date(item.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <div className="mt-1 text-[11px] text-slate-400">{item.sensor_id} · {item.severity}</div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
