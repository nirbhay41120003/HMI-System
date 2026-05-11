import { useCallback, useEffect, useRef, useState } from 'react'

export function useWebSocket(url) {
  const [snapshot, setSnapshot] = useState(null)
  const [connected, setConnected] = useState(false)
  const ws = useRef(null)
  const reconnectTimer = useRef(null)

  const connect = useCallback(() => {
    ws.current = new WebSocket(url)
    ws.current.onopen = () => setConnected(true)
    ws.current.onclose = () => {
      setConnected(false)
      reconnectTimer.current = window.setTimeout(connect, 2000)
    }
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'snapshot') setSnapshot(data)
    }
  }, [url])

  useEffect(() => {
    connect()
    return () => {
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current)
      ws.current?.close()
    }
  }, [connect])

  const sendFeedback = useCallback(async (alarmId, action) => {
    await fetch('http://localhost:8000/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alarm_id: alarmId, action, timestamp: new Date().toISOString() }),
    })
  }, [])

  const triggerFault = useCallback(async () => {
    await fetch('http://localhost:8000/trigger-fault', { method: 'POST' })
  }, [])

  return { snapshot, connected, sendFeedback, triggerFault }
}
