import { useCallback, useEffect, useRef, useState } from 'react'

export function useWebSocket(url, apiBaseOverride) {
  const [snapshot, setSnapshot] = useState(null)
  const [connected, setConnected] = useState(false)
  const ws = useRef(null)
  const reconnectTimer = useRef(null)
  const apiBase = apiBaseOverride || import.meta.env.VITE_API_BASE || 'http://localhost:8000'
  const socketUrl = url || apiBase.replace(/^http/, 'ws') + '/ws'

  const connect = useCallback(() => {
    ws.current = new WebSocket(socketUrl)
    ws.current.onopen = () => setConnected(true)
    ws.current.onclose = () => {
      setConnected(false)
      reconnectTimer.current = window.setTimeout(connect, 2000)
    }
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'snapshot') setSnapshot({ ...data, api_base: apiBase })
    }
  }, [socketUrl])

  useEffect(() => {
    connect()
    return () => {
      if (reconnectTimer.current) window.clearTimeout(reconnectTimer.current)
      ws.current?.close()
    }
  }, [connect])

  const sendFeedback = useCallback(async (alarmId, action) => {
    await fetch(`${apiBase}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alarm_id: alarmId, action, timestamp: new Date().toISOString() }),
    })
  }, [apiBase])

  const triggerFault = useCallback(async () => {
    await fetch(`${apiBase}/trigger-fault`, { method: 'POST' })
  }, [apiBase])

  return { snapshot, connected, sendFeedback, triggerFault, apiBase }
}
