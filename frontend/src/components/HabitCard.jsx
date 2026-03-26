export default function HabitCard({ habit, onToggle, onDetail }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      background: '#fff', border: '0.5px solid #e5e5e5',
      borderRadius: 12, padding: '14px 16px',
      borderLeft: `4px solid ${habit.color}`
    }}>
      {/* Check button */}
      <button onClick={onToggle} style={{
        width: 32, height: 32, borderRadius: '50%', flexShrink: 0, cursor: 'pointer',
        border: `2px solid ${habit.color}`,
        background: habit.done_today ? habit.color : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, color: '#fff', transition: 'all 0.2s'
      }}>
        {habit.done_today ? '✓' : ''}
      </button>

      {/* Info */}
      <div style={{ flex: 1 }}>
        <p style={{
          margin: 0, fontWeight: 500, fontSize: 15,
          textDecoration: habit.done_today ? 'line-through' : 'none',
          color: habit.done_today ? '#aaa' : '#222'
        }}>{habit.name}</p>
        {habit.description && (
          <p style={{ margin: '2px 0 0', fontSize: 12, color: '#999' }}>{habit.description}</p>
        )}
      </div>

      {/* Streak badge */}
      <div style={{
        background: habit.streak > 0 ? '#FFF3CD' : '#f5f5f5',
        borderRadius: 20, padding: '4px 10px', fontSize: 12,
        color: habit.streak > 0 ? '#856404' : '#aaa', fontWeight: 500
      }}>
        {habit.streak > 0 ? `🔥 ${habit.streak}d` : '0d'}
      </div>

      {/* Detail button */}
      <button onClick={onDetail} style={{
        background: 'none', border: '0.5px solid #ddd', borderRadius: 8,
        padding: '4px 10px', fontSize: 12, color: '#666', cursor: 'pointer'
      }}>
        Details →
      </button>
    </div>
  )
}