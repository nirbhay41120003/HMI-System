from datetime import datetime, timezone
import sys
sys.path.insert(0, '.')
from models import RawAlarm
from ai_engine import generate_summary

alarm = RawAlarm(
    alarm_id='test123',
    sensor_id='temp_pump3',
    message='Simulated spike',
    raw_severity='CRITICAL',
    value=99.5,
    threshold=85.0,
    timestamp=datetime.now(timezone.utc)
)

print('Calling generate_summary...')
try:
    res = generate_summary([alarm])
    print('Result:')
    print(res)
except Exception as e:
    import traceback
    print('Exception during generate_summary:')
    traceback.print_exc()
