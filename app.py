from flask import Flask, render_template, request, jsonify, redirect, url_for, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os
from werkzeug.utils import secure_filename

app = Flask(__name__)

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'static/uploads')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

db_path = os.path.join(os.path.dirname(__file__), 'contacts.db')
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# Contact Model
class Contact(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), nullable=True)
    phone = db.Column(db.String(20), nullable=False)
    notes = db.Column(db.Text, nullable=True)
    image_url = db.Column(db.String(300), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'notes': self.notes,
            'image_url': self.image_url,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M')
        }

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# Initialize database
with app.app_context():
    db.create_all()
    # Migration: Add image_url if not exist
    from sqlalchemy import inspect
    inspector = inspect(db.engine)
    columns = [c['name'] for c in inspector.get_columns('contact')]
    if 'image_url' not in columns:
        db.session.execute(db.text('ALTER TABLE contact ADD COLUMN image_url VARCHAR(300)'))
        db.session.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/contacts', methods=['GET'])
def get_contacts():
    contacts = Contact.query.order_by(Contact.name).all()
    return jsonify([c.to_dict() for c in contacts])

@app.route('/api/contacts', methods=['POST'])
def add_contact():
    name = request.form.get('name')
    phone = request.form.get('phone')
    email = request.form.get('email')
    notes = request.form.get('notes')
    
    if not name or not phone:
        return jsonify({'error': 'Name and Phone are required'}), 400
    
    image_url = None
    if 'image' in request.files:
        file = request.files['image']
        if file and allowed_file(file.filename):
            filename = secure_filename(f"{datetime.now().timestamp()}_{file.filename}")
            file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
            image_url = f"/static/uploads/{filename}"

    new_contact = Contact(
        name=name,
        email=email,
        phone=phone,
        notes=notes,
        image_url=image_url
    )
    db.session.add(new_contact)
    db.session.commit()
    return jsonify(new_contact.to_dict()), 201

@app.route('/api/contacts/<int:id>', methods=['POST'])  # Use POST for updates with files
def update_contact(id):
    contact = Contact.query.get_or_404(id)
    
    contact.name = request.form.get('name', contact.name)
    contact.email = request.form.get('email', contact.email)
    contact.phone = request.form.get('phone', contact.phone)
    contact.notes = request.form.get('notes', contact.notes)
    
    if 'image' in request.files:
        file = request.files['image']
        if file and allowed_file(file.filename):
            # Delete old image if exists
            if contact.image_url:
                old_path = os.path.join(os.path.dirname(__file__), contact.image_url.lstrip('/'))
                if os.path.exists(old_path):
                    os.remove(old_path)
            
            filename = secure_filename(f"{datetime.now().timestamp()}_{file.filename}")
            file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
            contact.image_url = f"/static/uploads/{filename}"
    
    db.session.commit()
    return jsonify(contact.to_dict())

@app.route('/api/contacts/<int:id>', methods=['DELETE'])
def delete_contact(id):
    contact = Contact.query.get_or_404(id)
    if contact.image_url:
        old_path = os.path.join(os.path.dirname(__file__), contact.image_url.lstrip('/'))
        if os.path.exists(old_path):
            os.remove(old_path)
    db.session.delete(contact)
    db.session.commit()
    return '', 204

if __name__ == '__main__':
    if not os.path.exists(UPLOAD_FOLDER):
        os.makedirs(UPLOAD_FOLDER)
    app.run(host='0.0.0.0', debug=True, port=5005)