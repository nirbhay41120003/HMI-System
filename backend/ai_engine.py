import hashlib
import json
import os
from pathlib import Path
from dotenv import load_dotenv

import ollama
from config import settings
from models import RawAlarm

# Load backend/.env explicitly so OLLAMA_MODEL is available
try:
    env_path = Path(__file__).parent / '.env'
    load_dotenv(env_path)
except Exception:
    pass

_summary_cache: dict[str, dict] = {}


def _cache_key(alarms: list[RawAlarm]) -> str:
    key_str = "|".join(f"{alarm.sensor_id}:{alarm.raw_severity}:{round(alarm.value, 1)}" for alarm in alarms)
    return hashlib.md5(key_str.encode()).hexdigest()


def generate_summary(alarms: list[RawAlarm], historical_context: str = "") -> dict:
    if not alarms:
        return {"summary": "All systems nominal.", "actions": []}

    cache_key = _cache_key(alarms)
    if cache_key in _summary_cache:
        return _summary_cache[cache_key]

    alarm_text = "\n".join(
        f"- {alarm.sensor_id}: {alarm.value} (severity: {alarm.raw_severity}, threshold: {alarm.threshold})"
        for alarm in alarms
    )

    prompt = f"""You are an expert industrial control system analyst.

Current active alarms (last 60 seconds):
{alarm_text}

{f'Historical context: {historical_context}' if historical_context else ''}

Respond with ONLY valid JSON in this exact format, no other text:
{{
  "summary": "Two-sentence operator alert explaining what is happening and likely cause.",
  "actions": ["First recommended action", "Second recommended action"]
}}"""

    try:
        client = ollama.Client(host=settings.ollama_host)
        model_name = os.getenv('OLLAMA_MODEL') or settings.ollama_model
        response = client.generate(
            model=model_name,
            prompt=prompt,
            stream=False,
        )
        # response is a mapping with a 'response' text field
        result_text = None
        if isinstance(response, dict):
            result_text = response.get("response")
        elif hasattr(response, 'response'):
            result_text = getattr(response, 'response')
        result_text = (result_text or "").strip()
        result = json.loads(result_text)
        _summary_cache[cache_key] = result
        return result
    except Exception as e:
        # store exception in cache for debugging briefly
        fallback = {
            "summary": f"AI analysis temporarily unavailable. {len(alarms)} active alarm(s) require attention.",
            "actions": ["Review active alarms manually", "Contact engineering if situation escalates"],
        }
        _summary_cache[cache_key] = fallback
        return fallback


ai_engine_module = type("obj", (object,), {"generate_summary": staticmethod(generate_summary)})
