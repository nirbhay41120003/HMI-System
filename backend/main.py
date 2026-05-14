import asyncio
import contextlib
import json
from collections import Counter, deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone, timedelta

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from ai_engine import generate_summary
from alarm_engine import alarm_engine
from config import settings
from correlation_engine import correlation_engine
from database import (
    get_recent_alarms,
    get_sensor_history,
    init_db,
    load_rl_weights,
    save_alarm,
    save_rl_weights,
    save_sensor_reading,
)
from models import OperatorFeedback, RawAlarm, RankedAlarm
from rl_ranker import rl_ranker
from simulator import simulator

connected_clients: list[WebSocket] = []
active_alarms: dict[str, RankedAlarm] = {}
active_by_sensor: dict[str, str] = {}
latest_readings: dict[str, dict] = {}
ai_summary_cache: dict = {"summary": "Monitoring system starting up.", "actions": []}
alarm_time_window: deque[datetime] = deque(maxlen=300)
action_log: deque[dict] = deque(maxlen=40)


async def broadcast(data: dict):
    dead_clients = []
    for ws in connected_clients:
        try:
            await ws.send_text(json.dumps(data, default=str))
        except Exception:
            dead_clients.append(ws)

    for ws in dead_clients:
        if ws in connected_clients:
            connected_clients.remove(ws)


async def processing_loop():
    global ai_summary_cache
    ai_call_counter = 0

    while True:
        await asyncio.sleep(settings.simulator_interval_seconds)

        readings = simulator.read_all()
        for reading in readings:
            latest_readings[reading.sensor_id] = {
                "value": reading.value,
                "unit": reading.unit,
                "timestamp": reading.timestamp.isoformat(),
            }
            await save_sensor_reading(reading.sensor_id, reading.value, reading.timestamp.isoformat())

        raw_alarms = alarm_engine.process(readings)
        correlation_map = correlation_engine.correlate(raw_alarms)

        for raw_alarm in raw_alarms:
            corr_meta = correlation_map.get(raw_alarm.alarm_id)
            is_correlated = corr_meta is not None
            score = rl_ranker.score(raw_alarm, is_correlated)
            severity = corr_meta.get("severity_override") if corr_meta and corr_meta.get("severity_override") else raw_alarm.raw_severity
            existing_id = active_by_sensor.get(raw_alarm.sensor_id)
            if existing_id and existing_id in active_alarms:
                ranked_alarm = active_alarms[existing_id]
                ranked_alarm.message = raw_alarm.message
                ranked_alarm.severity = severity
                ranked_alarm.rl_priority_score = score
                ranked_alarm.correlated_group = corr_meta.get("group_id") if corr_meta else None
                ranked_alarm.correlated_group_label = corr_meta.get("display_name") if corr_meta else None
                ranked_alarm.correlated_diagnosis = corr_meta.get("diagnosis") if corr_meta else None
                ranked_alarm.timestamp = raw_alarm.timestamp
                ranked_alarm.ai_summary = None
                ranked_alarm.recommended_actions = []
                ranked_alarm.acknowledged = False
            else:
                ranked_alarm = RankedAlarm(
                    alarm_id=raw_alarm.alarm_id,
                    sensor_id=raw_alarm.sensor_id,
                    message=raw_alarm.message,
                    severity=severity,
                    rl_priority_score=score,
                    correlated_group=corr_meta.get("group_id") if corr_meta else None,
                    correlated_group_label=corr_meta.get("display_name") if corr_meta else None,
                    correlated_diagnosis=corr_meta.get("diagnosis") if corr_meta else None,
                    ai_summary=None,
                    recommended_actions=[],
                    timestamp=raw_alarm.timestamp,
                )
                active_alarms[raw_alarm.alarm_id] = ranked_alarm
                active_by_sensor[raw_alarm.sensor_id] = raw_alarm.alarm_id

            await save_alarm(ranked_alarm.model_dump(mode="json"))
            alarm_time_window.append(raw_alarm.timestamp)

        ai_call_counter += 1
        if ai_call_counter >= settings.ai_summary_interval and active_alarms:
            ai_call_counter = 0
            active_list = [alarm for alarm in active_alarms.values() if not alarm.snoozed]
            critical_alarms = [alarm for alarm in active_list if alarm.severity == "CRITICAL"]
            alarms_to_summarize = critical_alarms[:5] if critical_alarms else active_list[:5]
            raw_for_ai = [
                RawAlarm(
                    alarm_id=alarm.alarm_id,
                    sensor_id=alarm.sensor_id,
                    message=alarm.message,
                    raw_severity=alarm.severity,
                    value=latest_readings.get(alarm.sensor_id, {}).get("value", 0),
                    threshold=0,
                    timestamp=alarm.timestamp,
                )
                for alarm in alarms_to_summarize
            ]
            correlation_context = ", ".join({alarm.correlated_group_label for alarm in alarms_to_summarize if alarm.correlated_group_label})
            ai_summary_cache = await asyncio.to_thread(generate_summary, raw_for_ai, "", correlation_context)
            for alarm in alarms_to_summarize:
                active_alarms[alarm.alarm_id].ai_summary = ai_summary_cache.get("summary")
                active_alarms[alarm.alarm_id].recommended_actions = ai_summary_cache.get("actions", [])
                await save_alarm(active_alarms[alarm.alarm_id].model_dump(mode="json"))

        now = datetime.now(timezone.utc)
        while alarm_time_window and (now - alarm_time_window[0]).total_seconds() > 60:
            alarm_time_window.popleft()
        for alarm in active_alarms.values():
            if alarm.snoozed and alarm.snoozed_until and alarm.snoozed_until <= now:
                alarm.snoozed = False
                alarm.snoozed_until = None
        to_remove = [
            alarm_id
            for alarm_id, alarm in active_alarms.items()
            if (now - alarm.timestamp.replace(tzinfo=timezone.utc)).total_seconds() > 300 and not alarm.acknowledged
        ]
        for alarm_id in to_remove:
            sensor_id = active_alarms[alarm_id].sensor_id
            del active_alarms[alarm_id]
            if active_by_sensor.get(sensor_id) == alarm_id:
                del active_by_sensor[sensor_id]

        health = "NORMAL"
        if any(alarm.severity == "CRITICAL" for alarm in active_alarms.values()):
            health = "CRITICAL"
        elif any(alarm.severity == "WARNING" for alarm in active_alarms.values()):
            health = "DEGRADED"

        alarm_list = list(active_alarms.values())
        critical_count = sum(1 for alarm in alarm_list if alarm.severity == "CRITICAL")
        warning_count = sum(1 for alarm in alarm_list if alarm.severity == "WARNING")
        snoozed_count = sum(1 for alarm in alarm_list if alarm.snoozed)
        avg_priority = (
            sum(alarm.rl_priority_score for alarm in alarm_list) / len(alarm_list)
            if alarm_list
            else 0.0
        )
        cluster_labels = [alarm.correlated_group_label for alarm in alarm_list if alarm.correlated_group_label]
        top_cluster = Counter(cluster_labels).most_common(1)

        fault_status = simulator.fault_status()

        await broadcast(
            {
                "type": "snapshot",
                "readings": latest_readings,
                "alarms": [
                    alarm.model_dump(mode="json")
                    for alarm in sorted(active_alarms.values(), key=lambda item: -item.rl_priority_score)
                ],
                "system_health": health,
                "ai_summary": ai_summary_cache,
                "fault_status": {
                    **fault_status,
                    "remaining_seconds": int(fault_status["remaining_ticks"] * settings.simulator_interval_seconds),
                },
                "kpis": {
                    "active": len(alarm_list),
                    "critical": critical_count,
                    "warning": warning_count,
                    "snoozed": snoozed_count,
                    "alarm_rate_per_min": len(alarm_time_window),
                    "avg_priority": round(avg_priority, 2),
                    "top_cluster": top_cluster[0][0] if top_cluster else None,
                },
                "action_log": list(action_log),
                "timestamp": now.isoformat(),
            }
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    weights = await load_rl_weights()
    if weights:
        rl_ranker.set_weights(weights)
    task = asyncio.create_task(processing_loop())
    try:
        yield
    finally:
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task


app = FastAPI(title="Next-Gen HMI API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    connected_clients.append(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        if websocket in connected_clients:
            connected_clients.remove(websocket)


@app.post("/feedback")
async def receive_feedback(feedback: OperatorFeedback):
    rl_ranker.update(feedback)
    await save_rl_weights(rl_ranker.get_weights())
    alarm = active_alarms.get(feedback.alarm_id)
    action_log.append(
        {
            "alarm_id": feedback.alarm_id,
            "sensor_id": alarm.sensor_id if alarm else None,
            "severity": alarm.severity if alarm else None,
            "action": feedback.action,
            "timestamp": feedback.timestamp.isoformat(),
        }
    )
    if feedback.action == "acknowledged" and feedback.alarm_id in active_alarms:
        active_alarms[feedback.alarm_id].acknowledged = True
        active_alarms[feedback.alarm_id].snoozed = False
        active_alarms[feedback.alarm_id].snoozed_until = None
        await save_alarm(active_alarms[feedback.alarm_id].model_dump(mode="json"))
    if feedback.action == "snoozed" and feedback.alarm_id in active_alarms:
        active_alarms[feedback.alarm_id].snoozed = True
        active_alarms[feedback.alarm_id].snoozed_until = datetime.now(timezone.utc) + timedelta(seconds=settings.alarm_snooze_seconds)
        await save_alarm(active_alarms[feedback.alarm_id].model_dump(mode="json"))
    return {"status": "ok"}


@app.get("/history/actions")
async def action_history(limit: int = 20):
    return list(action_log)[-limit:]


@app.post("/trigger-fault")
async def trigger_fault():
    simulator.trigger_manual_fault()
    action_log.append(
        {
            "alarm_id": None,
            "sensor_id": "manual_fault",
            "severity": "INFO",
            "action": "fault_injected",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    )
    return {"status": "fault injected"}


@app.get("/history/sensor/{sensor_id}")
async def sensor_history(sensor_id: str, limit: int = 50):
    return await get_sensor_history(sensor_id, limit)


@app.get("/history/alarms")
async def alarm_history(limit: int = 20):
    return await get_recent_alarms(limit)


@app.get("/rl-weights")
async def get_rl_weights():
    return {"weights": rl_ranker.get_weights()}


@app.get("/health")
async def health():
    return {"status": "ok"}
