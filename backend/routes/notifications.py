from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from flask_mail import Message
from sqlalchemy.sql import text
from extensions import db, mail

notifications_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')

@notifications_bp.route('/settings', methods=['GET'])
@jwt_required()
def get_settings():
    user_id = get_jwt_identity()
    result = db.session.execute(
        text("SELECT * FROM notification_settings WHERE user_id = :user_id"),
        {'user_id': user_id}
    ).fetchone()

    if not result:
        return jsonify({'enabled': False, 'email': '', 'reminder_time': '09:00'}), 200

    row = result._mapping
    return jsonify({
        'enabled': bool(row['enabled']),
        'email': row['email'],
        'reminder_time': str(row['reminder_time'])[:5]  # HH:MM
    }), 200

@notifications_bp.route('/settings', methods=['POST'])
@jwt_required()
def save_settings():
    user_id = get_jwt_identity()
    data = request.json

    if not data or not data.get('email'):
        return jsonify({'message': 'Email is required'}), 400

    existing = db.session.execute(
        text("SELECT id FROM notification_settings WHERE user_id = :user_id"),
        {'user_id': user_id}
    ).fetchone()

    if existing:
        db.session.execute(
            text("""UPDATE notification_settings
                    SET email = :email, enabled = :enabled, reminder_time = :reminder_time
                    WHERE user_id = :user_id"""),
            {
                'email': data['email'],
                'enabled': 1 if data.get('enabled', True) else 0,
                'reminder_time': data.get('reminder_time', '09:00'),
                'user_id': user_id
            }
        )
    else:
        db.session.execute(
            text("""INSERT INTO notification_settings (user_id, email, enabled, reminder_time)
                    VALUES (:user_id, :email, :enabled, :reminder_time)"""),
            {
                'user_id': user_id,
                'email': data['email'],
                'enabled': 1 if data.get('enabled', True) else 0,
                'reminder_time': data.get('reminder_time', '09:00')
            }
        )
    db.session.commit()
    return jsonify({'message': 'Settings saved'}), 200

@notifications_bp.route('/send-reminder', methods=['POST'])
@jwt_required()
def send_reminder():
    user_id = get_jwt_identity()

    # Get notification settings
    settings = db.session.execute(
        text("SELECT * FROM notification_settings WHERE user_id = :user_id AND enabled = 1"),
        {'user_id': user_id}
    ).fetchone()

    if not settings:
        return jsonify({'message': 'Notifications not enabled'}), 400

    settings_dict = settings._mapping

    # Get user info
    user = db.session.execute(
        text("SELECT name FROM user WHERE id = :user_id"),
        {'user_id': user_id}
    ).fetchone()
    user_name = user._mapping['name'] if user else 'there'

    # Get incomplete habits for today
    from datetime import date
    today = date.today().isoformat()

    habits = db.session.execute(
        text("""SELECT h.name, h.color FROM habits h
                WHERE h.user_id = :user_id
                AND h.id NOT IN (
                    SELECT habit_id FROM completions WHERE completed_date = :today
                )"""),
        {'user_id': user_id, 'today': today}
    ).fetchall()

    if not habits:
        return jsonify({'message': 'All habits completed for today! 🎉'}), 200

    habit_list = [h._mapping['name'] for h in habits]
    habit_html = ''.join([f'<li style="padding:8px 0;border-bottom:1px solid #eee;">⬜ {name}</li>' for name in habit_list])

    html_body = f"""
    <div style="font-family:'Inter',sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#f8fafc;border-radius:16px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:32px;text-align:center;">
            <h1 style="margin:0;font-size:24px;">🎯 HabitFlow Reminder</h1>
        </div>
        <div style="padding:32px;">
            <p style="font-size:18px;margin-bottom:24px;">Hi {user_name}! 👋</p>
            <p style="color:#94a3b8;margin-bottom:16px;">You have <strong style="color:#f59e0b;">{len(habit_list)}</strong> habits still pending today:</p>
            <ul style="list-style:none;padding:0;background:rgba(30,41,59,0.7);border-radius:12px;padding:16px;">
                {habit_html}
            </ul>
            <p style="color:#94a3b8;margin-top:24px;font-style:italic;">"Small daily improvements are the key to staggering long-term results."</p>
        </div>
        <div style="background:rgba(30,41,59,0.5);padding:16px;text-align:center;color:#64748b;font-size:12px;">
            HabitFlow — Build better habits, one day at a time
        </div>
    </div>
    """

    try:
        msg = Message(
            subject=f'🎯 HabitFlow: {len(habit_list)} habits pending today!',
            recipients=[settings_dict['email']],
            html=html_body
        )
        mail.send(msg)
        return jsonify({'message': f'Reminder sent to {settings_dict["email"]}'}), 200
    except Exception as e:
        print("Email error:", repr(e))
        return jsonify({'message': 'Failed to send email. Check SMTP settings.'}), 500
