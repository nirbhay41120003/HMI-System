import uuid
from collections import defaultdict
from datetime import datetime, timezone

from models import RawAlarm, SensorReading

THRESHOLDS = {
    "temp_pump3": {"critical_max": 85, "warning_max": 78},
    "current_pump3": {"critical_max": 12, "warning_max": 10},
    "flow_main": {"critical_min": 20, "warning_min": 30},
    "pressure_tank": {"critical_max": 7, "warning_max": 6},
    "level_tankA": {"critical_min": 10, "warning_min": 20},
    "temp_reactor": {"critical_max": 150, "warning_max": 140},
    "vibration_pump1": {"critical_max": 8, "warning_max": 5},
    "voltage_bus1": {"critical_min": 360, "warning_min": 380},
}


class AlarmEngine:
    def __init__(self):
        self._last_alarm_time: dict[str, float] = defaultdict(float)
        self._glitch_buffer: dict[str, list[str]] = defaultdict(list)
        self.SUPPRESS_SECONDS = 30

    def _check_threshold(self, sensor_id: str, value: float):
        t = THRESHOLDS.get(sensor_id, {})
        if t.get("critical_max") is not None and value >= t["critical_max"]:
            return "CRITICAL", t["critical_max"], f"{sensor_id.replace('_', ' ').title()} critically high ({value})"
        if t.get("warning_max") is not None and value >= t["warning_max"]:
            return "WARNING", t["warning_max"], f"{sensor_id.replace('_', ' ').title()} above warning ({value})"
        if t.get("critical_min") is not None and value <= t["critical_min"]:
            return "CRITICAL", t["critical_min"], f"{sensor_id.replace('_', ' ').title()} critically low ({value})"
        if t.get("warning_min") is not None and value <= t["warning_min"]:
            return "WARNING", t["warning_min"], f"{sensor_id.replace('_', ' ').title()} below warning ({value})"
        return None, None, None

    def process(self, readings: list[SensorReading]) -> list[RawAlarm]:
        alarms = []
        now_ts = datetime.now(timezone.utc).timestamp()

        for reading in readings:
            severity, threshold, message = self._check_threshold(reading.sensor_id, reading.value)
            if not severity:
                self._glitch_buffer[reading.sensor_id].clear()
                continue

            buffer = self._glitch_buffer[reading.sensor_id]
            buffer.append(severity)
            if len(buffer) < 3:
                continue
            buffer.pop(0)

            last = self._last_alarm_time[reading.sensor_id]
            if now_ts - last < self.SUPPRESS_SECONDS:
                continue

            self._last_alarm_time[reading.sensor_id] = now_ts
            alarms.append(
                RawAlarm(
                    alarm_id=str(uuid.uuid4()),
                    sensor_id=reading.sensor_id,
                    message=message,
                    raw_severity=severity,
                    value=reading.value,
                    threshold=threshold,
                    timestamp=reading.timestamp,
                )
            )

        return alarms


alarm_engine = AlarmEngine()
