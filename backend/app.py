from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from config import Config

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)

db = SQLAlchemy(app)

def register_blueprints():
    from routes.habits import habits_bp
    from routes.auth import auth_bp

    app.register_blueprint(habits_bp)
    app.register_blueprint(auth_bp)

register_blueprints()

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)