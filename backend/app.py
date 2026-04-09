from flask import Flask
from flask_cors import CORS
from config import Config
from flask_jwt_extended import JWTManager
from extensions import db, bcrypt, mail

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)

db.init_app(app)
bcrypt.init_app(app)
mail.init_app(app)
jwt = JWTManager(app)

def register_blueprints():
    from routes.habits import habits_bp
    from routes.auth import auth_bp
    from routes.notifications import notifications_bp

    app.register_blueprint(habits_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(notifications_bp)

register_blueprints()

if __name__ == '__main__':
    app.run(debug=True, port=5000)