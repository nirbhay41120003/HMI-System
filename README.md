# Next-Gen HMI System

## Setup

### One-command demo launch on Windows
From the project root, run:
```powershell
.\start-demo.ps1
```
This starts the backend on port 8000 and the frontend on port 5173 in separate PowerShell windows.

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy ..\.env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Demo Flow
1. Open the dashboard and let sensor data stream in automatically.
2. Click Inject Fault to trigger a Pump 3 failure cascade.
3. Watch alarms appear, get prioritized by the RL ranker, and get summarized by Claude.
4. Acknowledge, Escalate, or Snooze alarms to feed operator feedback back into the model.
5. Switch roles to see Operator, Engineer, and Manager views.
