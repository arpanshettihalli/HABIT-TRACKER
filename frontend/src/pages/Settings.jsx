import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function Settings() {
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [email, setEmail] = useState('');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [toast, setToast] = useState(null);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem('token');
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axios.get(`${API}/notifications/settings`, auth);
        setEmailEnabled(res.data.enabled);
        setEmail(res.data.email || '');
        setReminderTime(res.data.reminder_time || '09:00');
      } catch (err) { console.error(err); }
    };
    fetchSettings();
  }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveSettings = async () => {
    if (emailEnabled && !email.trim()) {
      return showToast('Please enter an email address', 'error');
    }
    setSaving(true);
    try {
      await axios.post(`${API}/notifications/settings`, {
        email, enabled: emailEnabled, reminder_time: reminderTime
      }, auth);
      showToast('Settings saved! ✓');
    } catch (err) {
      showToast('Failed to save settings', 'error');
    }
    setSaving(false);
  };

  const handleSendReminder = async () => {
    setSending(true);
    try {
      const res = await axios.post(`${API}/notifications/send-reminder`, {}, auth);
      showToast(res.data.message);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send reminder', 'error');
    }
    setSending(false);
  };

  const handleExport = async () => {
    try {
      const [hRes, cRes] = await Promise.all([
        axios.get(`${API}/habits`, auth),
        axios.get(`${API}/habits/completions`, auth),
      ]);
      const data = JSON.stringify({ habits: hRes.data, completions: cRes.data }, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `habitflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Data exported! 📦');
    } catch (err) {
      showToast('Export failed', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="page-subtitle">Customize your experience</p>
        </div>
      </div>

      <div className="settings-grid">
        {/* Email Notifications */}
        <div className="glass-card setting-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="setting-info">
              <h3>📧 Email Notifications</h3>
              <p>Receive daily reminders for incomplete habits</p>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={e => setEmailEnabled(e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          {emailEnabled && (
            <div className="email-settings-form">
              <div className="email-row">
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ maxWidth: '160px' }}>
                  <label>Reminder Time</label>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={e => setReminderTime(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={handleSaveSettings} disabled={saving}>
                  {saving ? 'Saving...' : '💾 Save Settings'}
                </button>
                <button className="btn btn-ghost" onClick={handleSendReminder} disabled={sending}>
                  {sending ? 'Sending...' : '📤 Send Test Reminder'}
                </button>
              </div>
            </div>
          )}

          {!emailEnabled && (
            <div style={{ marginTop: '12px' }}>
              <button className="btn btn-ghost" onClick={handleSaveSettings} disabled={saving} style={{ fontSize: '0.85rem' }}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          )}
        </div>

        {/* Export */}
        <div className="glass-card setting-item">
          <div className="setting-info">
            <h3>📤 Export Data</h3>
            <p>Download your habit data as JSON backup</p>
          </div>
          <button className="btn btn-outline" onClick={handleExport}>Export</button>
        </div>

        {/* Logout */}
        <div className="glass-card setting-item danger-zone">
          <div className="setting-info">
            <h3>🚪 Logout</h3>
            <p>Sign out of your account</p>
          </div>
          <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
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
