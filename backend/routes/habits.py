from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.sql import text
from datetime import date, timedelta

from extensions import db

habits_bp = Blueprint('habits', __name__, url_prefix='/api/habits')

@habits_bp.route('', methods=['GET'])
@jwt_required()
def get_habits():
    user_id = get_jwt_identity()

    rows = db.session.execute(
        text("SELECT * FROM habits WHERE user_id = :user_id ORDER BY created_at DESC"),
        {'user_id': user_id}
    ).fetchall()

    habits = []
    today = date.today().isoformat()

    for r in rows:
        row_dict = r._mapping
        h = dict(row_dict)

        # Check if completed today
        done = db.session.execute(
            text("SELECT 1 FROM completions WHERE habit_id=:habit_id AND completed_date=:completed_date"),
            {'habit_id': h['id'], 'completed_date': today}
        ).fetchone()

        h['done_today'] = bool(done)
        h['streak'] = compute_streak(h['id'])
        h['best_streak'] = compute_best_streak(h['id'])
        habits.append(h)

    return jsonify(habits)

@habits_bp.route('', methods=['POST'])
@jwt_required()
def create_habit():
    user_id = get_jwt_identity()
    d = request.json

    db.session.execute(
        text("INSERT INTO habits (user_id, name, frequency, color) VALUES (:user_id, :name, :frequency, :color)"),
        {
            'user_id': user_id,
            'name': d['name'],
            'frequency': d.get('frequency', 'daily'),
            'color': d.get('color', '#6366f1')
        }
    )
    db.session.commit()
    return jsonify({'message': 'Habit created'}), 201

@habits_bp.route('/<int:habit_id>', methods=['PUT'])
@jwt_required()
def update_habit(habit_id):
    user_id = get_jwt_identity()
    d = request.json

    db.session.execute(
        text("UPDATE habits SET name=:name, color=:color, frequency=:frequency WHERE id=:id AND user_id=:user_id"),
        {'name': d['name'], 'color': d.get('color', '#6366f1'), 'frequency': d.get('frequency', 'daily'), 'id': habit_id, 'user_id': user_id}
    )
    db.session.commit()
    return jsonify({'message': 'Updated'})

@habits_bp.route('/<int:habit_id>', methods=['DELETE'])
@jwt_required()
def delete_habit(habit_id):
    user_id = get_jwt_identity()
    db.session.execute(
        text("DELETE FROM habits WHERE id=:id AND user_id=:user_id"),
        {'id': habit_id, 'user_id': user_id}
    )
    db.session.commit()
    return jsonify({'message': 'Deleted'})

@habits_bp.route('/<int:habit_id>/complete', methods=['POST'])
@jwt_required()
def toggle_complete(habit_id):
    user_id = get_jwt_identity()
    today = date.today().isoformat()

    # Ensure habit belongs to user
    habit = db.session.execute(
        text("SELECT id FROM habits WHERE id=:id AND user_id=:user_id"),
        {'id': habit_id, 'user_id': user_id}
    ).fetchone()

    if not habit:
        return jsonify({'message': 'Habit not found'}), 404

    existing = db.session.execute(
        text("SELECT id FROM completions WHERE habit_id=:habit_id AND completed_date=:completed_date"),
        {'habit_id': habit_id, 'completed_date': today}
    ).fetchone()

    if existing:
        db.session.execute(
            text("DELETE FROM completions WHERE habit_id=:habit_id AND completed_date=:completed_date"),
            {'habit_id': habit_id, 'completed_date': today}
        )
        db.session.commit()
        return jsonify({'status': 'unmarked'})
    else:
        db.session.execute(
            text("INSERT INTO completions (habit_id, completed_date) VALUES (:habit_id, :completed_date)"),
            {'habit_id': habit_id, 'completed_date': today}
        )
        db.session.commit()
        return jsonify({'status': 'marked'})

# ── Completions endpoint for heatmap ───────────────────────────────────────
@habits_bp.route('/completions', methods=['GET'])
@jwt_required()
def get_completions():
    user_id = get_jwt_identity()

    rows = db.session.execute(
        text("""SELECT c.completed_date, c.habit_id, h.name, h.color
                FROM completions c
                JOIN habits h ON h.id = c.habit_id
                WHERE h.user_id = :user_id
                ORDER BY c.completed_date DESC"""),
        {'user_id': user_id}
    ).fetchall()

    completions = []
    for r in rows:
        row = r._mapping
        completions.append({
            'date': row['completed_date'].isoformat() if hasattr(row['completed_date'], 'isoformat') else str(row['completed_date']),
            'habit_id': row['habit_id'],
            'habit_name': row['name'],
            'color': row['color']
        })

    return jsonify(completions)

# ── Stats endpoint ─────────────────────────────────────────────────────────
@habits_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_stats():
    user_id = get_jwt_identity()
    today_str = date.today().isoformat()

    # Total habits
    total = db.session.execute(
        text("SELECT COUNT(*) as cnt FROM habits WHERE user_id = :user_id"),
        {'user_id': user_id}
    ).fetchone()._mapping['cnt']

    # Done today
    done_today = db.session.execute(
        text("""SELECT COUNT(*) as cnt FROM completions c
                JOIN habits h ON h.id = c.habit_id
                WHERE h.user_id = :user_id AND c.completed_date = :today"""),
        {'user_id': user_id, 'today': today_str}
    ).fetchone()._mapping['cnt']

    # Best streak across all habits
    habits_rows = db.session.execute(
        text("SELECT id FROM habits WHERE user_id = :user_id"),
        {'user_id': user_id}
    ).fetchall()

    best = 0
    for h in habits_rows:
        s = compute_best_streak(h._mapping['id'])
        if s > best:
            best = s

    rate = round((done_today / total) * 100) if total > 0 else 0

    return jsonify({
        'total_habits': total,
        'done_today': done_today,
        'best_streak': best,
        'completion_rate': rate
    })

# ── Streak helpers ─────────────────────────────────────────────────────────
def compute_streak(habit_id):
    rows = db.session.execute(
        text("SELECT completed_date FROM completions WHERE habit_id=:habit_id ORDER BY completed_date DESC"),
        {'habit_id': habit_id}
    ).fetchall()

    dates = sorted([r._mapping['completed_date'] for r in rows], reverse=True)
    if not dates:
        return 0
    streak = 0
    check = date.today()
    for d in dates:
        if d == check:
            streak += 1
            check -= timedelta(days=1)
        elif d < check:
            break
    return streak

def compute_best_streak(habit_id):
    rows = db.session.execute(
        text("SELECT completed_date FROM completions WHERE habit_id=:habit_id ORDER BY completed_date ASC"),
        {'habit_id': habit_id}
    ).fetchall()

    dates = [r._mapping['completed_date'] for r in rows]
    if not dates:
        return 0
    best = 1
    cur = 1
    for i in range(1, len(dates)):
        diff = (dates[i] - dates[i-1]).days
        if diff == 1:
            cur += 1
            best = max(best, cur)
        elif diff > 1:
            cur = 1
    return best

# ── Weekly Report ──────────────────────────────────────────────────────────
@habits_bp.route('/report', methods=['GET'])
@jwt_required()
def weekly_report():
    user_id = get_jwt_identity()
    week_ago = (date.today() - timedelta(days=6)).isoformat()

    rows = db.session.execute(
        text("""SELECT h.id, h.name, h.color, h.frequency,
                  COUNT(c.id) as completions
           FROM habits h
           LEFT JOIN completions c ON c.habit_id = h.id AND c.completed_date >= :week_ago
           WHERE h.user_id = :user_id
           GROUP BY h.id"""),
        {'week_ago': week_ago, 'user_id': user_id}
    ).fetchall()

    report = []
    for r in rows:
        row = dict(r._mapping)
        target = 7 if row['frequency'] == 'daily' else 1
        row['target'] = target
        row['percent'] = min(100, round((row['completions'] / target) * 100))
        report.append(row)
    return jsonify(report)