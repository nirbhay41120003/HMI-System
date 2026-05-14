from models import RawAlarm

CORRELATION_RULES = [
    {
        "group_id": "pump3_mechanical_failure",
        "display_name": "Pump 3 — mechanical stress detected",
        "sensors": {"temp_pump3", "current_pump3", "flow_main"},
        "diagnosis": "Elevated temperature and current draw with reduced flow — likely bearing wear or blockage.",
        "severity_override": "CRITICAL",
    },
    {
        "group_id": "tank_pressure_level",
        "display_name": "Tank A — pressure/level imbalance",
        "sensors": {"pressure_tank", "level_tankA"},
        "diagnosis": "Simultaneous pressure spike and level drop may indicate a valve fault or pipe burst.",
        "severity_override": "CRITICAL",
    },
]


class CorrelationEngine:
    def correlate(self, alarms: list[RawAlarm]) -> dict[str, dict]:
        active_sensors = {alarm.sensor_id for alarm in alarms}
        result: dict[str, dict] = {}

        for rule in CORRELATION_RULES:
            if rule["sensors"].issubset(active_sensors):
                for alarm in alarms:
                    if alarm.sensor_id in rule["sensors"]:
                        result[alarm.alarm_id] = {
                            "group_id": rule["group_id"],
                            "display_name": rule["display_name"],
                            "diagnosis": rule["diagnosis"],
                            "severity_override": rule.get("severity_override"),
                        }

        return result


correlation_engine = CorrelationEngine()
