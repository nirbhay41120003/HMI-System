import AlarmPanel from '../components/AlarmPanel'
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

  return (
    <div className="grid h-full grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-3">
      <div className="lg:col-span-1">
        <div className="glass-panel rounded-2xl p-4">
          <p className="mb-3 text-sm font-semibold text-slate-200">All Signals</p>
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
      </div>
      <div className="lg:col-span-2 space-y-4">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {ALL_SENSORS.slice(0, 6).map((sensorId) => (
            <TrendChart key={sensorId} sensorId={sensorId} label={sensorId.replace(/_/g, ' ')} />
          ))}
        </div>
        <AlarmPanel title="All Alarms (Raw)" alarms={alarms} onFeedback={sendFeedback} emptyMessage="No active alarms" />
      </div>
    </div>
  )
}
