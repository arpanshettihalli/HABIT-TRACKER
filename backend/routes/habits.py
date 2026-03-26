def get_db():
    from app import db
    return db
from flask import Blueprint, request, jsonify

from datetime import date, timedelta
def get_db():
    from app import db
    return db
habits_bp = Blueprint('habits', __name__, url_prefix='/api/habits')

# ── GET all habits for a user ──────────────────────────────────────────────
@habits_bp.route('/<int:user_id>', methods=['GET'])
def get_habits(user_id):
    rows = get_db.engine.execute(
        "SELECT * FROM habits WHERE user_id = %s ORDER BY created_at DESC",
        (user_id,)
    )
    habits = []
    for r in rows:
        h = dict(r)
        # Check if completed today
        today = date.today().isoformat()
        done = get_db.engine.execute(
            "SELECT 1 FROM completions WHERE habit_id=%s AND completed_on=%s",
            (h['id'], today)
        ).fetchone()
        h['done_today'] = bool(done)
        h['streak'] = compute_streak(h['id'])
        habits.append(h)
    return jsonify(habits)

# ── CREATE habit ───────────────────────────────────────────────────────────
@habits_bp.route('', methods=['POST'])
def create_habit():
    d = request.json
    get_db.engine.execute(
        "INSERT INTO habits (user_id, name, description, frequency, color) VALUES (%s,%s,%s,%s,%s)",
        (d['user_id'], d['name'], d.get('description',''), d.get('frequency','daily'), d.get('color','#185FA5'))
    )
    return jsonify({'message': 'Habit created'}), 201

# ── UPDATE habit ───────────────────────────────────────────────────────────
@habits_bp.route('/<int:habit_id>', methods=['PUT'])
def update_habit(habit_id):
    d = request.json
    get_db.engine.execute(
        "UPDATE habits SET name=%s, description=%s, color=%s WHERE id=%s",
        (d['name'], d.get('description',''), d.get('color','#185FA5'), habit_id)
    )
    return jsonify({'message': 'Updated'})

# ── DELETE habit ───────────────────────────────────────────────────────────
@habits_bp.route('/<int:habit_id>', methods=['DELETE'])
def delete_habit(habit_id):
    get_db.engine.execute("DELETE FROM habits WHERE id=%s", (habit_id,))
    return jsonify({'message': 'Deleted'})

# ── TOGGLE completion for today ────────────────────────────────────────────
@habits_bp.route('/<int:habit_id>/complete', methods=['POST'])
def toggle_complete(habit_id):
    today = date.today().isoformat()
    existing = get_db.engine.execute(
        "SELECT id FROM completions WHERE habit_id=%s AND completed_on=%s",
        (habit_id, today)
    ).fetchone()
    if existing:
        get_db.engine.execute(
            "DELETE FROM completions WHERE habit_id=%s AND completed_on=%s",
            (habit_id, today)
        )
        return jsonify({'status': 'unmarked'})
    else:
        get_db.engine.execute(
            "INSERT INTO completions (habit_id, completed_on) VALUES (%s,%s)",
            (habit_id, today)
        )
        return jsonify({'status': 'marked'})

# ── HEATMAP data (last 365 days) ───────────────────────────────────────────
@habits_bp.route('/<int:habit_id>/heatmap', methods=['GET'])
def heatmap(habit_id):
    start = (date.today() - timedelta(days=364)).isoformat()
    rows = get_db.engine.execute(
        "SELECT completed_on FROM completions WHERE habit_id=%s AND completed_on >= %s",
        (habit_id, start)
    )
    dates = [str(r['completed_on']) for r in rows]
    return jsonify({'completed_dates': dates})

# ── STREAK calculation ─────────────────────────────────────────────────────
def compute_streak(habit_id):
    rows = get_db.engine.execute(
        "SELECT completed_on FROM completions WHERE habit_id=%s ORDER BY completed_on DESC",
        (habit_id,)
    )
    dates = sorted([r['completed_on'] for r in rows], reverse=True)
    if not dates:
        return 0
    streak = 0
    check = date.today()
    for d in dates:
        if d == check:
            streak += 1
            check -= timedelta(days=1)
        elif d == check + timedelta(days=1):
            # yesterday was completed, continue
            streak += 1
            check = d - timedelta(days=1)
        else:
            break
    return streak

@habits_bp.route('/<int:habit_id>/streak', methods=['GET'])
def get_streak(habit_id):
    return jsonify({'streak': compute_streak(habit_id)})

# ── WEEKLY REPORT for a user ───────────────────────────────────────────────
@habits_bp.route('/report/<int:user_id>', methods=['GET'])
def weekly_report(user_id):
    week_ago = (date.today() - timedelta(days=6)).isoformat()
    rows = db.engine.execute(
        """SELECT h.name, h.color,
                  COUNT(c.id) as completions,
                  h.frequency
           FROM habits h
           LEFT JOIN completions c ON c.habit_id = h.id AND c.completed_on >= %s
           WHERE h.user_id = %s
           GROUP BY h.id""",
        (week_ago, user_id)
    )
    report = []
    for r in rows:
        row = dict(r)
        target = 7 if row['frequency'] == 'daily' else 1
        row['target'] = target
        row['percent'] = round((row['completions'] / target) * 100)
        report.append(row)
    return jsonify(report)