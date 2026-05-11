import { useMemo } from 'react'

export function useAlarms(snapshot) {
  return useMemo(() => {
    const alarms = snapshot?.alarms || []
    const critical = alarms.filter((alarm) => alarm.severity === 'CRITICAL')
    const warning = alarms.filter((alarm) => alarm.severity === 'WARNING')
    const alarmSensors = new Set(alarms.map((alarm) => alarm.sensor_id))

    return {
      alarms,
      critical,
      warning,
      alarmSensors,
      counts: {
        total: alarms.length,
        critical: critical.length,
        warning: warning.length,
      },
    }
  }, [snapshot])
}
