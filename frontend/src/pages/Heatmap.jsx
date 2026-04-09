import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function Heatmap() {
  const [completions, setCompletions] = useState([]);
  const [habits, setHabits] = useState([]);
  const [selectedHabit, setSelectedHabit] = useState('all');
  const [tooltip, setTooltip] = useState(null);

  const token = localStorage.getItem('token');
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cRes, hRes] = await Promise.all([
          axios.get(`${API}/habits/completions`, auth),
          axios.get(`${API}/habits`, auth),
        ]);
        setCompletions(cRes.data);
        setHabits(hRes.data);
      } catch (err) { console.error(err); }
    };
    fetchData();
  }, []);

  // Filter completions
  const filtered = selectedHabit === 'all'
    ? completions
    : completions.filter(c => c.habit_id === parseInt(selectedHabit));

  // Count completions per date
  const dateCount = {};
  filtered.forEach(c => {
    dateCount[c.date] = (dateCount[c.date] || 0) + 1;
  });

  const maxCount = Math.max(1, ...Object.values(dateCount));

  // Build 365-day grid
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 364);
  // Align to Sunday
  startDate.setDate(startDate.getDate() - startDate.getDay());

  const weeks = [];
  const months = [];
  let lastMonth = -1;
  const cursor = new Date(startDate);

  while (cursor <= today || cursor.getDay() !== 0) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const ds = cursor.toISOString().slice(0, 10);
      const isFuture = cursor > today;
      const count = dateCount[ds] || 0;
      let level = 0;
      if (!isFuture && count > 0) {
        const ratio = count / maxCount;
        if (ratio <= 0.25) level = 1;
        else if (ratio <= 0.5) level = 2;
        else if (ratio <= 0.75) level = 3;
        else level = 4;
      }

      // Track months
      if (d === 0 && cursor.getMonth() !== lastMonth && !isFuture) {
        lastMonth = cursor.getMonth();
        months.push({
          label: cursor.toLocaleDateString('en', { month: 'short' }),
          weekIndex: weeks.length,
        });
      }

      week.push({ date: ds, level, count, isFuture });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
    if (cursor > today && cursor.getDay() === 0) break;
  }

  // Monthly breakdown (last 12 months)
  const monthlyData = {};
  for (let i = 11; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString('en', { month: 'short' });
    monthlyData[key] = { label, count: 0 };
  }
  filtered.forEach(c => {
    const key = c.date.slice(0, 7);
    if (monthlyData[key]) monthlyData[key].count++;
  });
  const maxMonthly = Math.max(1, ...Object.values(monthlyData).map(d => d.count));

  const handleCellHover = (e, cell) => {
    if (cell.isFuture) return;
    const rect = e.target.getBoundingClientRect();
    const d = new Date(cell.date + 'T12:00:00');
    const formatted = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    setTooltip({
      text: `${formatted} — ${cell.count} completion${cell.count !== 1 ? 's' : ''}`,
      x: rect.left + rect.width / 2,
      y: rect.top - 32,
    });
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h1>Heatmap Calendar</h1>
          <p className="page-subtitle">Your activity over the past year</p>
        </div>
        <select className="select-habit" value={selectedHabit} onChange={e => setSelectedHabit(e.target.value)}>
          <option value="all">All Habits</option>
          {habits.map(h => (
            <option key={h.id} value={h.id}>{h.name}</option>
          ))}
        </select>
      </div>

      {/* Heatmap Grid */}
      <div className="glass-card heatmap-container">
        <div className="heatmap-months" style={{ minWidth: weeks.length * 16 + 'px' }}>
          {months.map((m, i) => (
            <span key={i} style={{ position: 'absolute', left: m.weekIndex * 16 + 'px' }}>{m.label}</span>
          ))}
        </div>
        <div className="heatmap-wrapper">
          <div className="heatmap-days-label">
            <span>Mon</span>
            <span>Wed</span>
            <span>Fri</span>
          </div>
          <div className="heatmap-grid">
            {weeks.map((week, wi) => (
              <div key={wi} className="heatmap-week">
                {week.map((cell, di) => (
                  <div
                    key={di}
                    className="heatmap-cell"
                    data-level={cell.isFuture ? undefined : cell.level}
                    style={cell.isFuture ? { background: 'transparent', opacity: 0 } : undefined}
                    onMouseEnter={e => handleCellHover(e, cell)}
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="heatmap-legend">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map(l => (
            <div key={l} className="legend-cell" data-level={l} style={{
              background: l === 0 ? 'var(--heatmap-0)' : `var(--heatmap-${l})`
            }} />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Monthly Breakdown */}
      <div className="glass-card monthly-breakdown" style={{ marginTop: '24px' }}>
        <h3 style={{ marginBottom: '16px' }}>Monthly Breakdown</h3>
        <div className="monthly-bars">
          {Object.entries(monthlyData).map(([key, data]) => {
            const height = Math.max(4, (data.count / maxMonthly) * 120);
            return (
              <div key={key} className="month-bar-item">
                <div className="month-bar-value">{data.count}</div>
                <div className="month-bar" style={{ height: height + 'px' }} />
                <div className="month-bar-label">{data.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="heatmap-tooltip visible"
          style={{ left: tooltip.x + 'px', top: tooltip.y + 'px', transform: 'translateX(-50%)' }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
