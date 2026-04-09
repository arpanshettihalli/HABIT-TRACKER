import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const COLORS = ['#6366f1','#ec4899','#14b8a6','#f59e0b','#ef4444','#06b6d4','#84cc16','#a855f7'];

export default function HabitDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [habit, setHabit] = useState(null);
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [color, setColor] = useState('#6366f1');
  const [toast, setToast] = useState(null);

  const token = localStorage.getItem('token');
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const fetchHabit = async () => {
      try {
        const res = await axios.get(`${API}/habits`, auth);
        const match = res.data.find(h => h.id === parseInt(id));
        if (match) {
          setHabit(match);
          setName(match.name);
          setFrequency(match.frequency);
          setColor(match.color);
        } else {
          navigate('/');
        }
      } catch (err) {
        console.error(err);
        navigate('/');
      }
    };
    fetchHabit();
  }, [id]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API}/habits/${id}`, { name, frequency, color }, auth);
      showToast('Habit updated! ✓');
      setTimeout(() => navigate('/'), 500);
    } catch (err) {
      showToast('Failed to update', 'error');
    }
  };

  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }

    try {
      showToast('Deleting habit...');
      await axios.delete(`${API}/habits/${id}`, auth);
      showToast('Habit deleted');
      setTimeout(() => navigate('/'), 500);
    } catch (err) {
      console.error("Delete error:", err);
      showToast(err.response?.data?.message || 'Failed to delete habit', 'error');
      setConfirmDelete(false);
    }
  };

  if (!habit) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="page-enter detail-container">
      <div className="detail-card">
        <div className="detail-header">
          <button className="back-btn" onClick={() => navigate('/')}>←</button>
          <h2>Edit Habit</h2>
        </div>

        <form onSubmit={handleUpdate}>
          <div className="form-group">
            <label>Habit Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              placeholder="e.g. Morning Run"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Frequency</label>
              <select value={frequency} onChange={e => setFrequency(e.target.value)}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <div className="form-group">
              <label>Color</label>
              <div className="color-picker">
                {COLORS.map(c => (
                  <div
                    key={c}
                    className={`color-swatch ${color === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Stats */}
          <div style={{
            display: 'flex', gap: '16px', margin: '24px 0',
            padding: '16px', background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)'
          }}>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>🔥 {habit.streak}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Current Streak</div>
            </div>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>⭐ {habit.best_streak || 0}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Best Streak</div>
            </div>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{habit.done_today ? '✅' : '⬜'}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Today</div>
            </div>
          </div>

          <div className="btn-group">
            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              Save Changes
            </button>
            <button type="button" className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center' }} onClick={() => navigate('/')}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" style={{ width: '100%', justifyContent: 'center' }} onClick={handleDelete}>
              {confirmDelete ? 'Are you sure? Click to confirm' : '🗑️ Delete Habit'}
            </button>
          </div>
        </form>
      </div>

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>{toast.msg}</div>
        </div>
      )}
    </div>
  );
}
