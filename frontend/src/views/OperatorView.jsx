import AIInsightBox from '../components/AIInsightBox'
import AlarmPanel from '../components/AlarmPanel'
import TopologyMap from '../components/TopologyMap'
import TrendChart from '../components/TrendChart'
import { useAlarms } from '../hooks/useAlarms'

export default function OperatorView({ snapshot, sendFeedback }) {
  const { critical, warning } = useAlarms(snapshot)
  const shown = [...critical, ...warning].slice(0, 6)

  return (
    <div className="grid h-full grid-cols-1 gap-4 p-4 lg:grid-cols-3">
      <div className="flex flex-col gap-4 lg:col-span-1">
        <AIInsightBox aiSummary={snapshot?.ai_summary} />
        <AlarmPanel title="Active Alarms" alarms={shown} onFeedback={sendFeedback} emptyMessage="All systems normal" />
      </div>
      <div className="flex flex-col gap-4 lg:col-span-2">
        <TopologyMap readings={snapshot?.readings} alarms={snapshot?.alarms || []} />
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <TrendChart sensorId="temp_pump3" label="Pump 3 Temperature (°C)" />
          <TrendChart sensorId="flow_main" label="Main Flow Rate (L/min)" />
        </div>
      </div>
    </div>
  )
}
