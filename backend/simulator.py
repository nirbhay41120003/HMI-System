import math
import random
from datetime import datetime, timezone

from models import SensorReading

SENSOR_CONFIG = [
    {"id": "temp_pump3", "type": "temperature", "unit": "°C", "base": 65, "noise": 0.8, "critical_max": 85, "warning_max": 78},
    {"id": "current_pump3", "type": "motor", "unit": "A", "base": 8, "noise": 0.3, "critical_max": 12, "warning_max": 10},
    {"id": "flow_main", "type": "flow", "unit": "L/min", "base": 45, "noise": 1.2, "critical_min": 20, "warning_min": 30},
    {"id": "pressure_tank", "type": "pressure", "unit": "bar", "base": 4.5, "noise": 0.1, "critical_max": 7, "warning_max": 6},
    {"id": "level_tankA", "type": "level", "unit": "%", "base": 60, "noise": 0.5, "critical_min": 10, "warning_min": 20},
    {"id": "temp_reactor", "type": "temperature", "unit": "°C", "base": 120, "noise": 1.0, "critical_max": 150, "warning_max": 140},
    {"id": "vibration_pump1", "type": "vibration", "unit": "mm/s", "base": 2.0, "noise": 0.2, "critical_max": 8, "warning_max": 5},
    {"id": "voltage_bus1", "type": "voltage", "unit": "V", "base": 400, "noise": 2.0, "critical_min": 360, "warning_min": 380},
]


class SensorSimulator:
    def __init__(self):
        self.t = 0
        self.fault_active = False
        self.fault_start = None
        self.fault_duration = 0

    def _maybe_inject_fault(self):
        if not self.fault_active and random.random() < 0.003:
            self.fault_active = True
            self.fault_start = self.t
            self.fault_duration = random.randint(30, 120)

        if self.fault_active and (self.t - self.fault_start) > self.fault_duration:
            self.fault_active = False

    def _get_fault_multiplier(self, sensor_id: str) -> float:
        if not self.fault_active:
            return 1.0

        if sensor_id in ("temp_pump3", "current_pump3"):
            progress = min(1.0, (self.t - self.fault_start) / 30)
            return 1.0 + progress * 0.4

        if sensor_id == "flow_main":
            progress = min(1.0, (self.t - self.fault_start) / 30)
            return 1.0 - progress * 0.55

        return 1.0

    def read_all(self) -> list[SensorReading]:
        self._maybe_inject_fault()
        self.t += 1
        readings = []
        now = datetime.now(timezone.utc)

        for cfg in SENSOR_CONFIG:
            noise = random.gauss(0, cfg["noise"])
            drift = 2 * math.sin(self.t / 120)
            raw = (cfg["base"] + noise + drift) * self._get_fault_multiplier(cfg["id"])
            readings.append(
                SensorReading(
                    sensor_id=cfg["id"],
                    sensor_type=cfg["type"],
                    value=round(raw, 2),
                    unit=cfg["unit"],
                    timestamp=now,
                )
            )
        return readings

    def trigger_manual_fault(self):
        self.fault_active = True
        self.fault_start = self.t
        self.fault_duration = 60

    def fault_status(self) -> dict:
        if not self.fault_active or self.fault_start is None:
            return {"active": False, "remaining_ticks": 0, "progress": 0.0}

        elapsed = max(0, self.t - self.fault_start)
        remaining = max(0, self.fault_duration - elapsed)
        progress = min(1.0, elapsed / max(self.fault_duration, 1))
        return {"active": True, "remaining_ticks": remaining, "progress": progress}


simulator = SensorSimulator()
