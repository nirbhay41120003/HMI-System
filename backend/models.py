from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel


class SensorReading(BaseModel):
    sensor_id: str
    sensor_type: str
    value: float
    unit: str
    timestamp: datetime


class RawAlarm(BaseModel):
    alarm_id: str
    sensor_id: str
    message: str
    raw_severity: Literal["INFO", "WARNING", "CRITICAL"]
    value: float
    threshold: float
    timestamp: datetime


class RankedAlarm(BaseModel):
    alarm_id: str
    sensor_id: str
    message: str
    severity: Literal["INFO", "WARNING", "CRITICAL"]
    rl_priority_score: float
    correlated_group: Optional[str] = None
    correlated_group_label: Optional[str] = None
    correlated_diagnosis: Optional[str] = None
    ai_summary: Optional[str] = None
    recommended_actions: list[str]
    timestamp: datetime
    acknowledged: bool = False
    snoozed: bool = False
    snoozed_until: Optional[datetime] = None


class OperatorFeedback(BaseModel):
    alarm_id: str
    action: Literal["acknowledged", "snoozed", "escalated", "ignored"]
    timestamp: datetime


class SystemSnapshot(BaseModel):
    readings: list[SensorReading]
    active_alarms: list[RankedAlarm]
    system_health: Literal["NORMAL", "DEGRADED", "CRITICAL"]
    timestamp: datetime
