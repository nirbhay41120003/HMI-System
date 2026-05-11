import { useState } from 'react'

import Header from './components/Header'
import EngineerView from './views/EngineerView'
import ManagerView from './views/ManagerView'
import OperatorView from './views/OperatorView'
import { useWebSocket } from './hooks/useWebSocket'

export default function App() {
  const [role, setRole] = useState('operator')
  const { snapshot, connected, sendFeedback, triggerFault } = useWebSocket('ws://localhost:8000/ws')

  const views = {
    operator: <OperatorView snapshot={snapshot} sendFeedback={sendFeedback} />,
    engineer: <EngineerView snapshot={snapshot} sendFeedback={sendFeedback} />,
    manager: <ManagerView snapshot={snapshot} />,
  }

  return (
    <div className="min-h-screen text-white">
      <Header snapshot={snapshot} role={role} onRoleChange={setRole} onFault={triggerFault} connected={connected} />
      <main className="grid-shell flex-1">{views[role]}</main>
    </div>
  )
}
