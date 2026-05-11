import os
import ollama
from config import settings
from pathlib import Path
from dotenv import load_dotenv

# Load backend/.env explicitly
load_dotenv(Path(__file__).parent / '.env')

prompt = "Hello from test. Respond with JSON: {\"summary\": \"ok\", \"actions\": [\"a\", \"b\"] }"
model_name = os.getenv('OLLAMA_MODEL') or settings.ollama_model
print('Env OLLAMA_MODEL:', os.getenv('OLLAMA_MODEL'))
print('Using model:', model_name, 'host:', settings.ollama_host)
try:
    client = ollama.Client(host=settings.ollama_host)
    resp = client.generate(model=model_name, prompt=prompt, stream=False)
    print('Response object:', resp)
    if isinstance(resp, dict):
        print('Response text:', resp.get('response'))
    else:
        print('Response attribute:', getattr(resp, 'response', None))
except Exception as e:
    import traceback
    print('Exception from ollama.generate:')
    traceback.print_exc()
