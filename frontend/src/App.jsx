import { useState } from 'react'
import Dashboard from './pages/Dashboard'
import HabitDetail from './pages/HabitDetail'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [selectedHabit, setSelectedHabit] = useState(null)
  const userId = 1 // replace with auth session later

  if (page === 'detail' && selectedHabit) {
    return <HabitDetail habit={selectedHabit} onBack={() => setPage('dashboard')} />
  }
  return (
    <Dashboard
      userId={userId}
      onSelectHabit={h => { setSelectedHabit(h); setPage('detail') }}
    />
  )
}