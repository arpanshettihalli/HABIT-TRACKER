from flask import Blueprint, request, jsonify
from flask_bcrypt import Bcrypt
from flask_jwt_extended import create_access_token
from sqlalchemy.sql import text
import datetime

from extensions import db, bcrypt

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.json
    
    if not data or not data.get('name') or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Missing required fields'}), 400

    hashed_pw = bcrypt.generate_password_hash(data['password']).decode('utf-8')
    
    try:
        db.session.execute(
            text("INSERT INTO user (name, email, password) VALUES (:name, :email, :password)"),
            {'name': data['name'], 'email': data['email'], 'password': hashed_pw}
        )
        db.session.commit()
        return jsonify({'message': 'User created successfully'}), 201
    except Exception as e:
        print("Registration error:", repr(e))
        db.session.rollback()
        return jsonify({'message': 'User already exists or database error'}), 400

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Missing email or password'}), 400

    result = db.session.execute(
        text("SELECT id, name, email, password FROM user WHERE email = :email"),
        {'email': data['email']}
    ).fetchone()
    
    if not result:
        return jsonify({'message': 'Invalid credentials'}), 401
    
    # result is a Row object, access by index or key depending on SQLAlchemy version
    # SQLAlchemy 2.0+ returns rows as tuples by default if not specified otherwise, but ._mapping is safer
    user_dict = result._mapping
    
    if bcrypt.check_password_hash(user_dict['password'], data['password']):
        # Token expires in 7 days
        access_token = create_access_token(identity=str(user_dict['id']), expires_delta=datetime.timedelta(days=7))
        return jsonify({'token': access_token, 'user': {'id': user_dict['id'], 'name': user_dict['name'], 'email': user_dict['email']}}), 200
    else:
        return jsonify({'message': 'Invalid credentials'}), 401
