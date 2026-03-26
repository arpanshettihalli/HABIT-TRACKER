import { useEffect, useState } from 'react'
import axios from 'axios'
import HabitCard from '../components/HabitCard'

const API = 'http://localhost:5000/api'

export default function Dashboard({ userId, onSelectHabit }) {
  const [habits, setHabits] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', frequency: 'daily', color: '#185FA5' })

  const fetchHabits = () =>
    axios.get(`${API}/habits/${userId}`).then(r => setHabits(r.data))

  useEffect(() => { fetchHabits() }, [])

  const createHabit = async () => {
    await axios.post(`${API}/habits`, { ...form, user_id: userId })
    setShowForm(false)
    setForm({ name: '', description: '', frequency: 'daily', color: '#185FA5' })
    fetchHabits()
  }

  const toggleComplete = async (habitId) => {
    await axios.post(`${API}/habits/${habitId}/complete`)
    fetchHabits()
  }

  const completedToday = habits.filter(h => h.done_today).length
  const totalHabits = habits.length

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '24px 16px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500 }}>My Habits</h1>
          <p style={{ margin: '4px 0 0', color: '#888', fontSize: 14 }}>
            {completedToday} of {totalHabits} done today
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{ background: '#185FA5', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}
        >
          + New habit
        </button>
      </div>

      {/* Progress bar */}
      <div style={{ background: '#eee', borderRadius: 8, height: 8, marginBottom: 24 }}>
        <div style={{
          width: totalHabits ? `${(completedToday / totalHabits) * 100}%` : '0%',
          background: '#185FA5', height: '100%', borderRadius: 8, transition: 'width 0.4s'
        }} />
      </div>

      {/* Create form */}
      {showForm && (
        <div style={{ background: '#f8f9fa', borderRadius: 12, padding: 20, marginBottom: 20, border: '0.5px solid #ddd' }}>
          <input placeholder="Habit name *" value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', marginBottom: 10, boxSizing: 'border-box' }} />
          <input placeholder="Description (optional)" value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', marginBottom: 10, boxSizing: 'border-box' }} />
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })}
              style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd' }}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
            <label style={{ fontSize: 13, color: '#666' }}>Color</label>
            <input type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })}
              style={{ width: 40, height: 36, border: 'none', borderRadius: 8, cursor: 'pointer' }} />
            <button onClick={createHabit} disabled={!form.name}
              style={{ background: '#185FA5', color: '#fff', border: 'none', padding: '8px 20px', borderRadius: 8, cursor: 'pointer' }}>
              Save
            </button>
          </div>
        </div>
      )}

      {/* Habit list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {habits.map(h => (
          <HabitCard key={h.id} habit={h}
            onToggle={() => toggleComplete(h.id)}
            onDetail={() => onSelectHabit(h)} />
        ))}
        {habits.length === 0 && (
          <p style={{ textAlign: 'center', color: '#aaa', marginTop: 40 }}>No habits yet. Create your first one!</p>
        )}
      </div>
    </div>
  )
}