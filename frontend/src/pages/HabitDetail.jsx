import { useEffect, useState } from 'react'
import axios from 'axios'
import HeatmapCalendar from '../components/HeatmapCalendar'

const API = 'http://localhost:5000/api'

export default function HabitDetail({ habit, onBack }) {
  const [heatmap, setHeatmap] = useState([])
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    axios.get(`${API}/habits/${habit.id}/heatmap`).then(r => setHeatmap(r.data.completed_dates))
    axios.get(`${API}/habits/${habit.id}/streak`).then(r => setStreak(r.data.streak))
  }, [habit.id])

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '24px 16px' }}>
      <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666', fontSize: 14, padding: 0, marginBottom: 20 }}>
        ← Back
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <div style={{ width: 16, height: 40, borderRadius: 4, background: habit.color }} />
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 500 }}>{habit.name}</h2>
          {habit.description && <p style={{ margin: '2px 0 0', color: '#888', fontSize: 14 }}>{habit.description}</p>}
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 28 }}>
        {[
          { label: 'Current streak', value: `${streak} days`, highlight: streak > 0 },
          { label: 'Total completions', value: heatmap.length },
          { label: 'Frequency', value: habit.frequency }
        ].map(s => (
          <div key={s.label} style={{ background: '#f8f9fa', borderRadius: 12, padding: '14px 16px', border: '0.5px solid #eee' }}>
            <p style={{ margin: 0, fontSize: 11, color: '#aaa', textTransform: 'uppercase', letterSpacing: '.04em' }}>{s.label}</p>
            <p style={{ margin: '6px 0 0', fontSize: 22, fontWeight: 500, color: s.highlight ? habit.color : '#222' }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Heatmap */}
      <div style={{ background: '#f8f9fa', borderRadius: 12, padding: 20, border: '0.5px solid #eee', marginBottom: 16 }}>
        <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 500, color: '#555' }}>Last 365 days</p>
        <HeatmapCalendar completedDates={heatmap} color={habit.color} />
      </div>
    </div>
  )
}