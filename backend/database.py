import json
from datetime import datetime, timezone

import aiosqlite

from config import settings


async def init_db():
    async with aiosqlite.connect(settings.db_path) as db:
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS alarm_history (
                id TEXT PRIMARY KEY,
                sensor_id TEXT,
                message TEXT,
                severity TEXT,
                value REAL,
                rl_score REAL,
                ai_summary TEXT,
                acknowledged INTEGER DEFAULT 0,
                timestamp TEXT
            )
            """
        )
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS rl_weights (
                id INTEGER PRIMARY KEY,
                weights TEXT,
                updated_at TEXT
            )
            """
        )
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS sensor_history (
                sensor_id TEXT,
                value REAL,
                timestamp TEXT
            )
            """
        )
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS action_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                alarm_id TEXT,
                sensor_id TEXT,
                severity TEXT,
                action TEXT,
                operator_name TEXT,
                timestamp TEXT
            )
            """
        )
        await db.commit()


async def save_alarm(alarm_dict: dict):
    async with aiosqlite.connect(settings.db_path) as db:
        await db.execute(
            """
            INSERT OR REPLACE INTO alarm_history
            (id, sensor_id, message, severity, value, rl_score, ai_summary, acknowledged, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                alarm_dict["alarm_id"],
                alarm_dict["sensor_id"],
                alarm_dict["message"],
                alarm_dict["severity"],
                alarm_dict.get("value", 0),
                alarm_dict.get("rl_priority_score", 0),
                alarm_dict.get("ai_summary", ""),
                int(alarm_dict.get("acknowledged", False)),
                alarm_dict["timestamp"],
            ),
        )
        await db.commit()


async def save_sensor_reading(sensor_id: str, value: float, timestamp: str):
    async with aiosqlite.connect(settings.db_path) as db:
        await db.execute(
            "INSERT INTO sensor_history (sensor_id, value, timestamp) VALUES (?, ?, ?)",
            (sensor_id, value, timestamp),
        )
        await db.commit()


async def get_sensor_history(sensor_id: str, limit: int = 50) -> list[dict]:
    async with aiosqlite.connect(settings.db_path) as db:
        async with db.execute(
            "SELECT value, timestamp FROM sensor_history WHERE sensor_id = ? ORDER BY timestamp DESC LIMIT ?",
            (sensor_id, limit),
        ) as cursor:
            rows = await cursor.fetchall()
            return [{"value": row[0], "timestamp": row[1]} for row in reversed(rows)]


async def get_recent_alarms(limit: int = 20) -> list[dict]:
    async with aiosqlite.connect(settings.db_path) as db:
        async with db.execute("SELECT * FROM alarm_history ORDER BY timestamp DESC LIMIT ?", (limit,)) as cursor:
            cols = [desc[0] for desc in cursor.description]
            rows = await cursor.fetchall()
            return [dict(zip(cols, row)) for row in rows]


async def save_action(action: dict):
    async with aiosqlite.connect(settings.db_path) as db:
        await db.execute(
            """
            INSERT INTO action_history (alarm_id, sensor_id, severity, action, operator_name, timestamp)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                action.get("alarm_id"),
                action.get("sensor_id"),
                action.get("severity"),
                action.get("action"),
                action.get("operator_name"),
                action.get("timestamp"),
            ),
        )
        await db.commit()


async def get_action_history(limit: int = 50) -> list[dict]:
    async with aiosqlite.connect(settings.db_path) as db:
        async with db.execute(
            "SELECT alarm_id, sensor_id, severity, action, operator_name, timestamp FROM action_history ORDER BY timestamp DESC LIMIT ?",
            (limit,),
        ) as cursor:
            cols = [desc[0] for desc in cursor.description]
            rows = await cursor.fetchall()
            return [dict(zip(cols, row)) for row in rows]


async def save_rl_weights(weights: list[float]):
    async with aiosqlite.connect(settings.db_path) as db:
        await db.execute("DELETE FROM rl_weights")
        await db.execute(
            "INSERT INTO rl_weights (weights, updated_at) VALUES (?, ?)",
            (json.dumps(weights), datetime.now(timezone.utc).isoformat()),
        )
        await db.commit()


async def load_rl_weights() -> list[float] | None:
    async with aiosqlite.connect(settings.db_path) as db:
        async with db.execute("SELECT weights FROM rl_weights ORDER BY id DESC LIMIT 1") as cursor:
            row = await cursor.fetchone()
            return json.loads(row[0]) if row else None
