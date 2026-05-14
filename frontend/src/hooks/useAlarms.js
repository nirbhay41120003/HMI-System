import { useMemo } from 'react'

export function useAlarms(snapshot) {
  return useMemo(() => {
    const alarms = snapshot?.alarms || []
    const critical = alarms.filter((alarm) => alarm.severity === 'CRITICAL')
    const warning = alarms.filter((alarm) => alarm.severity === 'WARNING')
    const snoozed = alarms.filter((alarm) => alarm.snoozed)
    const active = alarms.filter((alarm) => !alarm.snoozed && !alarm.acknowledged)
    const alarmSensors = new Set(alarms.map((alarm) => alarm.sensor_id))

    return {
      alarms,
      active,
      critical,
      snoozed,
      warning,
      alarmSensors,
      counts: {
        total: alarms.length,
        critical: critical.length,
        snoozed: snoozed.length,
        warning: warning.length,
      },
    }
  }, [snapshot])
}
