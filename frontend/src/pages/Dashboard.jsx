import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000/api';

const COLORS = ['#6366f1','#ec4899','#14b8a6','#f59e0b','#ef4444','#06b6d4','#84cc16','#a855f7'];

const QUOTES = [
  '"We are what we repeatedly do. Excellence is not an act, but a habit." — Aristotle',
  '"Success is the sum of small efforts, repeated day in and day out." — Robert Collier',
  '"The secret of getting ahead is getting started." — Mark Twain',
  '"Motivation is what gets you started. Habit is what keeps you going." — Jim Ryun',
  '"Small daily improvements are the key to staggering long-term results." — Robin Sharma',
];

export default function Dashboard() {
  const [habits, setHabits] = useState([]);
  const [stats, setStats] = useState({ total_habits: 0, done_today: 0, best_streak: 0, completion_rate: 0 });
  const [filter, setFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [formName, setFormName] = useState('');
  const [formFreq, setFormFreq] = useState('daily');
  const [formColor, setFormColor] = useState('#6366f1');
  const [toast, setToast] = useState(null);

  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const fetchData = async () => {
    try {
      const [hRes, sRes] = await Promise.all([
        axios.get(`${API}/habits`, auth),
        axios.get(`${API}/habits/stats`, auth),
      ]);
      setHabits(hRes.data);
      setStats(sRes.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
  };

  useEffect(() => { fetchData(); }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleToggle = async (id) => {
    try {
      const res = await axios.post(`${API}/habits/${id}/complete`, {}, auth);
      showToast(res.data.status === 'marked' ? 'Habit completed! 🎉' : 'Habit unmarked', 'success');
      fetchData();
    } catch (err) { console.error(err); }
  };

  const openAdd = () => {
    setEditingHabit(null);
    setFormName('');
    setFormFreq('daily');
    setFormColor('#6366f1');
    setModalOpen(true);
  };

  const openEdit = (h) => {
    setEditingHabit(h);
    setFormName(h.name);
    setFormFreq(h.frequency);
    setFormColor(h.color);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return showToast('Enter a habit name', 'error');
    try {
      if (editingHabit) {
        await axios.put(`${API}/habits/${editingHabit.id}`, { name: formName, frequency: formFreq, color: formColor }, auth);
        showToast('Habit updated!');
      } else {
        await axios.post(`${API}/habits`, { name: formName, frequency: formFreq, color: formColor }, auth);
        showToast('Habit created! 🎉');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) { showToast('Failed to save', 'error'); }
  };

  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (e, id) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    // First click: Enter confirmation mode
    if (deletingId !== id) {
      setDeletingId(id);
      // Reset after 3 seconds if not confirmed
      setTimeout(() => setDeletingId(prev => prev === id ? null : prev), 3000);
      return;
    }

    // Second click: Actual delete
    console.log("Actual delete for ID:", id);
    try {
      showToast('Deleting habit...');
      await axios.delete(`${API}/habits/${id}`, auth);
      showToast('Habit permanently deleted');
      setDeletingId(null);
      fetchData();
    } catch (err) {
      console.error("Delete error:", err);
      showToast(err.response?.data?.message || 'Failed to delete habit', 'error');
      setDeletingId(null);
    }
  };

  const handleEditClick = (h) => {
    console.log("Edit clicked for habit:", h.name);
    openEdit(h);
  };

  // Filtered habits
  const filtered = habits.filter(h => {
    if (filter === 'pending') return !h.done_today;
    if (filter === 'completed') return h.done_today;
    return true;
  });

  const { total_habits, done_today, best_streak, completion_rate } = stats;

  // Progress ring
  const circumference = 2 * Math.PI * 58;
  const offset = circumference - (completion_rate / 100) * circumference;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning ☀️';
    if (h < 17) return 'Good Afternoon 🌤️';
    return 'Good Evening 🌙';
  };

  const quoteIdx = new Date().getDate() % QUOTES.length;

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>{greeting()}</h1>
          <p className="page-subtitle">Hi {user.name} — here's your habit progress</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <span>＋</span> New Habit
        </button>
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-card-primary">
          <div className="stat-icon">🎯</div>
          <div className="stat-info">
            <span className="stat-value">{total_habits}</span>
            <span className="stat-label">Total Habits</span>
          </div>
        </div>
        <div className="stat-card stat-card-success">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <span className="stat-value">{done_today}</span>
            <span className="stat-label">Done Today</span>
          </div>
        </div>
        <div className="stat-card stat-card-fire">
          <div className="stat-icon">🔥</div>
          <div className="stat-info">
            <span className="stat-value">{best_streak}</span>
            <span className="stat-label">Best Streak</span>
          </div>
        </div>
        <div className="stat-card stat-card-rate">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <span className="stat-value">{completion_rate}%</span>
            <span className="stat-label">Completion</span>
          </div>
        </div>
      </div>

      {/* Progress Ring */}
      <div className="progress-section">
        <div className="progress-ring-container">
          <svg width="140" height="140">
            <defs>
              <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
            <circle className="progress-ring-bg" cx="70" cy="70" r="58" />
            <circle
              className="progress-ring-fill"
              cx="70" cy="70" r="58"
              style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
            />
          </svg>
          <div className="progress-ring-text">
            <span className="progress-ring-value">{completion_rate}%</span>
            <span className="progress-ring-label">Today</span>
          </div>
        </div>
        <div className="progress-info">
          <h3>Daily Progress</h3>
          <p>
            {total_habits === 0
              ? 'Add your first habit to get started!'
              : done_today === total_habits
                ? '🎊 All habits completed! Amazing work!'
                : `${total_habits - done_today} habit${total_habits - done_today > 1 ? 's' : ''} remaining today`}
          </p>
          <div className="motivational-quote">{QUOTES[quoteIdx]}</div>
        </div>
      </div>

      {/* Habits List */}
      <div className="habits-section">
        <div className="habits-header">
          <h2>Today's Habits</h2>
          <div className="filter-chips">
            {['all', 'pending', 'completed'].map(f => (
              <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="habits-list">
          {filtered.map((h, i) => (
            <div
              key={h.id}
              className={`habit-card ${h.done_today ? 'completed' : ''}`}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div className="color-bar" style={{ background: h.color }} />
              <button
                className={`habit-check ${h.done_today ? 'checked' : ''}`}
                style={{
                  borderColor: h.done_today ? 'transparent' : h.color,
                  background: h.done_today ? h.color : 'transparent',
                }}
                onClick={() => handleToggle(h.id)}
              >
                {h.done_today && '✓'}
              </button>
              <div className="habit-body">
                <Link to={`/habit/${h.id}`} className="habit-name" style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>
                  {h.name}
                </Link>
                <div className="habit-desc">{h.frequency}</div>
              </div>
              <div className="habit-meta">
                <span className={`streak-badge ${h.streak > 0 ? '' : 'inactive'}`}>
                  {h.streak > 0 ? '🔥' : ''} {h.streak}d
                </span>
                <div className="habit-actions" style={{ position: 'relative', zIndex: 10 }}>
                  <button className="habit-action-btn" onClick={() => handleEditClick(h)} title="Edit">✏️</button>
                  <button 
                    className={`habit-action-btn ${deletingId === h.id ? 'btn-danger' : ''}`} 
                    onClick={(e) => handleDelete(e, h.id)} 
                    title="Delete"
                    style={deletingId === h.id ? { fontSize: '0.7rem', color: 'white', padding: '4px 8px' } : {}}
                  >
                    {deletingId === h.id ? 'Confirm?' : '🗑️'}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {habits.length === 0 && (
            <div className="empty-state">
              <h3>No habits yet</h3>
              <p>Click "New Habit" to start building better habits today!</p>
            </div>
          )}

          {habits.length > 0 && filtered.length === 0 && (
            <div className="empty-state">
              <p>No {filter} habits</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      <div className={`modal-overlay ${modalOpen ? 'open' : ''}`} onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}>
        <div className="modal">
          <div className="modal-header">
            <h2>{editingHabit ? 'Edit Habit' : 'New Habit'}</h2>
            <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
          </div>
          <div className="modal-body">
            <div>
              <label>Habit Name *</label>
              <input
                type="text"
                placeholder="e.g. Morning Run"
                value={formName}
                onChange={e => setFormName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSave()}
                autoFocus
              />
            </div>
            <div>
              <label>Frequency</label>
              <select value={formFreq} onChange={e => setFormFreq(e.target.value)}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <div>
              <label>Color</label>
              <div className="color-picker">
                {COLORS.map(c => (
                  <div
                    key={c}
                    className={`color-swatch ${formColor === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setFormColor(c)}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave}>
              {editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </div>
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
