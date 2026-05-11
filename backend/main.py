import asyncio
import contextlib
import json
from contextlib import asynccontextmanager
from datetime import datetime, timezone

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
latest_readings: dict[str, dict] = {}
ai_summary_cache: dict = {"summary": "Monitoring system starting up.", "actions": []}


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
            is_correlated = raw_alarm.alarm_id in correlation_map
            score = rl_ranker.score(raw_alarm, is_correlated)
            ranked_alarm = RankedAlarm(
                alarm_id=raw_alarm.alarm_id,
                sensor_id=raw_alarm.sensor_id,
                message=raw_alarm.message,
                severity=raw_alarm.raw_severity,
                rl_priority_score=score,
                correlated_group=correlation_map.get(raw_alarm.alarm_id),
                ai_summary=None,
                recommended_actions=[],
                timestamp=raw_alarm.timestamp,
            )
            active_alarms[raw_alarm.alarm_id] = ranked_alarm
            await save_alarm(ranked_alarm.model_dump(mode="json"))

        ai_call_counter += 1
        if ai_call_counter >= 10 and active_alarms:
            ai_call_counter = 0
            critical_alarms = [alarm for alarm in active_alarms.values() if alarm.severity == "CRITICAL"]
            alarms_to_summarize = critical_alarms[:5] if critical_alarms else list(active_alarms.values())[:5]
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
            ai_summary_cache = await asyncio.to_thread(generate_summary, raw_for_ai)
            for alarm in alarms_to_summarize:
                active_alarms[alarm.alarm_id].ai_summary = ai_summary_cache.get("summary")
                active_alarms[alarm.alarm_id].recommended_actions = ai_summary_cache.get("actions", [])
                await save_alarm(active_alarms[alarm.alarm_id].model_dump(mode="json"))

        now = datetime.now(timezone.utc)
        to_remove = [
            alarm_id
            for alarm_id, alarm in active_alarms.items()
            if (now - alarm.timestamp.replace(tzinfo=timezone.utc)).total_seconds() > 300 and not alarm.acknowledged
        ]
        for alarm_id in to_remove:
            del active_alarms[alarm_id]

        health = "NORMAL"
        if any(alarm.severity == "CRITICAL" for alarm in active_alarms.values()):
            health = "CRITICAL"
        elif any(alarm.severity == "WARNING" for alarm in active_alarms.values()):
            health = "DEGRADED"

        await broadcast(
            {
                "type": "snapshot",
                "readings": latest_readings,
                "alarms": [alarm.model_dump(mode="json") for alarm in sorted(active_alarms.values(), key=lambda item: -item.rl_priority_score)],
                "system_health": health,
                "ai_summary": ai_summary_cache,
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
    if feedback.action == "acknowledged" and feedback.alarm_id in active_alarms:
        active_alarms[feedback.alarm_id].acknowledged = True
        await save_alarm(active_alarms[feedback.alarm_id].model_dump(mode="json"))
    return {"status": "ok"}


@app.post("/trigger-fault")
async def trigger_fault():
    simulator.trigger_manual_fault()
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
