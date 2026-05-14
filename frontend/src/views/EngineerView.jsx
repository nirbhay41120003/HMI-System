import AlarmPanel from '../components/AlarmPanel'
import ActionFeed from '../components/ActionFeed'
import HealthMatrix from '../components/HealthMatrix'
import TrendChart from '../components/TrendChart'
import { useAlarms } from '../hooks/useAlarms'

const ALL_SENSORS = [
  'temp_pump3',
  'current_pump3',
  'flow_main',
  'pressure_tank',
  'level_tankA',
  'temp_reactor',
  'vibration_pump1',
  'voltage_bus1',
]

export default function EngineerView({ snapshot, sendFeedback }) {
  const { alarms } = useAlarms(snapshot)
  const readings = snapshot?.readings || {}
  const latestUpdated = snapshot?.timestamp ? new Date(snapshot.timestamp).toLocaleTimeString() : '—'

  return (
    <div className="grid h-full grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-sm font-semibold text-slate-200">Signal Library</p>
            <span className="text-xs text-slate-400">Updated {latestUpdated}</span>
          </div>
          <div className="space-y-2">
            {ALL_SENSORS.map((sensorId) => {
              const reading = readings[sensorId]
              const alarm = alarms.find((item) => item.sensor_id === sensorId)
              const rowClass = alarm ? (alarm.severity === 'CRITICAL' ? 'bg-red-950/60' : 'bg-amber-950/60') : 'bg-slate-800/70'

              return (
                <div key={sensorId} className={`flex justify-between rounded-lg px-3 py-2 text-xs ${rowClass}`}>
                  <span className="font-mono text-slate-300">{sensorId}</span>
                  <span className="font-mono text-white">{reading ? `${reading.value} ${reading.unit}` : '—'}</span>
                </div>
              )
            })}
          </div>
        </div>
        <HealthMatrix readings={readings} alarms={alarms} />
        <div className="glass-panel rounded-2xl p-4">
          <p className="panel-title mb-2 text-xs font-semibold uppercase text-slate-400">Auto HMI Builder</p>
          <p className="text-sm text-slate-300">
            Templates mapped by metadata. Drag a signal to auto-generate a control card with defaults, ranges, and alert logic.
          </p>
          <div className="mt-3 space-y-2 text-xs text-slate-400">
            <div className="rounded-lg bg-slate-900/70 px-3 py-2">Pump assets: temperature, motor load, vibration</div>
            <div className="rounded-lg bg-slate-900/70 px-3 py-2">Tank assets: pressure, level, inflow</div>
            <div className="rounded-lg bg-slate-900/70 px-3 py-2">Reactor assets: temperature, flow, energy</div>
          </div>
        </div>
        <ActionFeed items={snapshot?.action_log} />
      </div>
      <div className="lg:col-span-8 space-y-4">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {ALL_SENSORS.slice(0, 6).map((sensorId) => (
            <TrendChart key={sensorId} sensorId={sensorId} label={sensorId.replace(/_/g, ' ')} />
          ))}
        </div>
        <AlarmPanel title="All Alarms (Raw)" subtitle="Engineer diagnostic view" alarms={alarms} onFeedback={sendFeedback} emptyMessage="No active alarms" />
      </div>
    </div>
  )
}
