import AIInsightBox from '../components/AIInsightBox'
import ActionFeed from '../components/ActionFeed'
import AlarmPanel from '../components/AlarmPanel'
import AlarmTimeline from '../components/AlarmTimeline'
import HealthMatrix from '../components/HealthMatrix'
import TopologyMap from '../components/TopologyMap'
import TrendChart from '../components/TrendChart'
import { useAlarms } from '../hooks/useAlarms'

export default function OperatorView({ snapshot, sendFeedback }) {
  const { critical, warning, snoozed, active, counts, alarms } = useAlarms(snapshot)
  const primary = [...critical, ...warning]
  const shown = (primary.length > 0 ? primary : alarms).slice(0, 6)
  const clusters = Array.from(new Set(alarms.map((alarm) => alarm.correlated_group_label).filter(Boolean))).slice(0, 3)

  return (
    <div className="grid h-full grid-cols-1 gap-4 p-4 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-4">
        <AIInsightBox aiSummary={snapshot?.ai_summary} />
        <div className="glass-panel rounded-2xl p-4">
          <p className="panel-title mb-2 text-xs font-semibold uppercase text-slate-400">Operator Focus</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Active alerts</p>
              <p className="text-2xl font-semibold text-white">{counts.total}</p>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Unassigned</p>
              <p className="text-2xl font-semibold text-amber-300">{active.length}</p>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Critical</p>
              <p className="text-2xl font-semibold text-red-300">{counts.critical}</p>
            </div>
            <div className="rounded-xl bg-slate-900/70 p-3">
              <p className="text-xs text-slate-400">Snoozed</p>
              <p className="text-2xl font-semibold text-slate-200">{counts.snoozed}</p>
            </div>
          </div>
        </div>
        <AlarmPanel title="Priority Stack" subtitle="Top ranked alerts" alarms={shown} onFeedback={sendFeedback} emptyMessage="All systems normal" />
        {snoozed.length > 0 && (
          <AlarmPanel title="Snoozed" subtitle="Temporarily muted" alarms={snoozed.slice(0, 3)} onFeedback={sendFeedback} emptyMessage="" />
        )}
        <ActionFeed items={snapshot?.action_log} />
      </div>
      <div className="flex flex-col gap-4 lg:col-span-5">
        <TopologyMap readings={snapshot?.readings} alarms={snapshot?.alarms || []} />
        <div className="glass-panel rounded-2xl p-4">
          <p className="panel-title mb-3 text-xs font-semibold uppercase text-slate-400">Correlation Clusters</p>
          {clusters.length === 0 ? (
            <p className="text-sm text-slate-300">No correlated patterns detected.</p>
          ) : (
            <ul className="space-y-2">
              {clusters.map((cluster) => (
                <li key={cluster} className="rounded-lg bg-slate-900/70 px-3 py-2 text-sm text-slate-200">
                  {cluster}
                </li>
              ))}
            </ul>
          )}
        </div>
        <HealthMatrix readings={snapshot?.readings} alarms={snapshot?.alarms || []} />
      </div>
      <div className="flex flex-col gap-4 lg:col-span-3">
        <TrendChart sensorId="temp_pump3" label="Pump 3 Temperature (C)" />
        <TrendChart sensorId="flow_main" label="Main Flow Rate (L/min)" />
        <AlarmTimeline apiBase={snapshot?.api_base} />
      </div>
    </div>
  )
}
