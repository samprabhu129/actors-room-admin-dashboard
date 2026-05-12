from flask import Flask, request, jsonify, session, send_from_directory
from email_service import send_pending_reminder, send_bulk_reminders
from email_validator import validate_email, EmailNotValidError
from flask_cors import CORS
from dotenv import load_dotenv
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
import mysql.connector
import bcrypt
import os
from functools import wraps

# ── LOAD .env FILE ────────────────────────────────────────────────────────────
load_dotenv()  # ✅ This reads your .env file

app = Flask(__name__, static_folder='static', template_folder='templates')
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=["200 per day", "50 per hour"]
)
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SECURE'] = False
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.secret_key = os.environ.get('SECRET_KEY', 'actors-room-secret-2026')
CORS(app, supports_credentials=True)

# ── DB CONFIG ─────────────────────────────────────────────────────────────────
DB_CONFIG = {
    'host':     os.environ.get('DB_HOST', 'localhost'),
    'user':     os.environ.get('DB_USER', 'root'),
    'password': os.environ.get('DB_PASSWORD', ''),
    'database': os.environ.get('DB_NAME', 'actors_room'),
}

def get_db():
    return mysql.connector.connect(**DB_CONFIG)

# ── AUTH DECORATOR ────────────────────────────────────────────────────────────
def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'admin_id' not in session:
            return jsonify({'error': 'Unauthorized'}), 401
        return f(*args, **kwargs)
    return decorated

# ── AUTH ──────────────────────────────────────────────────────────────────────
@app.route('/api/login', methods=['POST'])
@limiter.limit("5 per minute")
def login():
    data = request.get_json()
    email    = data.get('email', '').strip()
    password = data.get('password', '')

    print(f"🔐 Login attempt: {email}")

    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)
        cursor.execute('SELECT * FROM admins WHERE email = %s', (email,))
        admin = cursor.fetchone()
        cursor.close()
        db.close()
    except Exception as e:
        print(f"❌ DB Error: {e}")
        return jsonify({'error': 'Database connection failed'}), 500

    if not admin:
        print("❌ No admin found with that email")
        return jsonify({'error': 'Invalid credentials'}), 401

    # Check password
    try:
        password_matches = bcrypt.checkpw(
            password.encode('utf-8'),
            admin['password_hash'].encode('utf-8')
        )
    except Exception as e:
        print(f"❌ bcrypt error: {e}")
        return jsonify({'error': 'Password check failed'}), 500

    if not password_matches:
        print("❌ Wrong password")
        return jsonify({'error': 'Invalid credentials'}), 401

    session['admin_id']    = admin['id']
    session['admin_name']  = admin['name']
    session['admin_email'] = admin['email']

    print(f"✅ Login successful: {admin['email']}")

    return jsonify({
        'message': 'Login successful',
        'name':    admin['name'],
        'email':   admin['email']
    })

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out'})

@app.route('/api/me', methods=['GET'])
@login_required
def me():
    return jsonify({
        'name':  session.get('admin_name', 'Admin'),
        'email': session.get('admin_email', '')
    })

# ── DASHBOARD ─────────────────────────────────────────────────────────────────
@app.route('/api/dashboard', methods=['GET'])
@login_required
def dashboard():
    db = get_db()
    c = db.cursor(dictionary=True)

    c.execute('SELECT COUNT(*) as total FROM students')
    total_students = c.fetchone()['total']

    c.execute("SELECT COUNT(DISTINCT CONCAT(course, batch)) as batches FROM schedules WHERE session_date >= CURDATE()")
    active_batches = c.fetchone()['batches']

    c.execute("SELECT COALESCE(SUM(amount),0) as rev FROM payments WHERE status='Paid' AND MONTH(payment_date)=MONTH(CURDATE())")
    revenue = c.fetchone()['rev']

    c.execute("SELECT COALESCE(SUM(amount),0) as dues FROM payments WHERE status='Pending'")
    pending_dues = c.fetchone()['dues']

    c.close()
    db.close()

    return jsonify({
        'total_students': total_students,
        'active_batches': active_batches,
        'revenue_mtd':    float(revenue),
        'pending_dues':   float(pending_dues)
    })

# ── STUDENTS ──────────────────────────────────────────────────────────────────
@app.route('/api/students', methods=['GET'])   # ← ADD THIS
@login_required
def get_students():
    db = get_db()
    c = db.cursor(dictionary=True)
    c.execute("SELECT * FROM students ORDER BY created_at DESC")
    students = c.fetchall()
    for s in students:
        s['created_at'] = str(s['created_at'])
    c.close()
    db.close()
    return jsonify(students)

@app.route('/api/students', methods=['POST'])
@login_required
def add_student():

    try:

        data = request.get_json()

        # Name validation
        if len(data['name'].strip()) < 3:

            return jsonify({
                'error': 'Name must be at least 3 characters'
            }), 400


        # Phone validation
        phone = data.get('phone', '').strip()

        if phone:

            digits = ''.join(filter(str.isdigit, phone))

            if len(digits) < 10:

                return jsonify({
                    'error': 'Invalid phone number'
                }), 400


        # Email validation
        try:

            valid = validate_email(data['email'])

            data['email'] = valid.email

        except EmailNotValidError as e:

            return jsonify({
                'error': str(e)
            }), 400


        print("🔥 ADD STUDENT:", data)

        db = get_db()

        c = db.cursor()

        c.execute(
            """
            INSERT INTO students
            (name, email, phone, course, status)
            VALUES (%s,%s,%s,%s,%s)
            """,
            (
                data['name'],
                data['email'],
                data.get('phone', ''),
                data.get('course', ''),
                data.get('status', 'Active')
            )
        )

        db.commit()

        new_id = c.lastrowid

        c.close()
        db.close()

        return jsonify({
            'id': new_id,
            'message': 'Student added'
        }), 201

    except Exception as e:

        print("❌ ADD STUDENT ERROR:", e)

        if "Duplicate entry" in str(e):

            return jsonify({
                "error": "Email already exists"
            }), 400

        return jsonify({
            "error": str(e)
        }), 500

@app.route('/api/students/<int:sid>', methods=['PUT'])
@login_required
def update_student(sid):
    try:
        data = request.get_json()
        db = get_db()
        c = db.cursor()
        c.execute(
            "UPDATE students SET name=%s, email=%s, phone=%s, course=%s, status=%s WHERE id=%s",
            (data['name'], data['email'], data.get('phone',''), data.get('course',''), data.get('status','Active'), sid)
        )
        db.commit()
        c.close()
        db.close()
        return jsonify({'message': 'Student updated'})
    except Exception as e:
        print("❌ UPDATE STUDENT ERROR:", e)
        return jsonify({"error": str(e)}), 500

@app.route('/api/students/<int:sid>', methods=['DELETE'])
@login_required
def delete_student(sid):
    db = get_db()
    c = db.cursor()
    c.execute("DELETE FROM students WHERE id=%s", (sid,))
    db.commit()
    c.close()
    db.close()
    return jsonify({'message': 'Deleted'})

# ── PAYMENTS ──────────────────────────────────────────────────────────────────
@app.route('/api/payments', methods=['GET'])
@login_required
def get_payments():
    db = get_db()
    c = db.cursor(dictionary=True)
    c.execute("""
        SELECT p.*, s.name as student_name
        FROM payments p
        JOIN students s ON p.student_id = s.id
        ORDER BY p.created_at DESC
    """)
    payments = c.fetchall()
    for p in payments:
        p['created_at']   = str(p['created_at'])
        p['payment_date'] = str(p['payment_date']) if p['payment_date'] else None
        p['amount']       = float(p['amount'])
    c.close()
    db.close()
    return jsonify(payments)

@app.route('/api/payments', methods=['POST'])
@login_required
def add_payment():
    try:
        data = request.get_json()
        print("🔥 ADD PAYMENT:", data)

        db = get_db()
        c = db.cursor()
        c.execute(
            "INSERT INTO payments (student_id, amount, status, payment_date) VALUES (%s,%s,%s,%s)",
            (data['student_id'], data['amount'], data.get('status','Pending'), data.get('payment_date'))
        )
        db.commit()
        new_id = c.lastrowid
        c.close()
        db.close()
        return jsonify({'id': new_id, 'message': 'Payment added'}), 201

    except Exception as e:
        print("❌ ADD PAYMENT ERROR:", e)
        return jsonify({'error': str(e)}), 500
    
@app.route('/api/payments/<int:pid>', methods=['PUT'])
@login_required
def update_payment(pid):
    try:
        data = request.get_json()
        db = get_db()
        c = db.cursor()
        c.execute(
            "UPDATE payments SET student_id=%s, amount=%s, status=%s, payment_date=%s WHERE id=%s",
            (data['student_id'], data['amount'], data.get('status','Pending'), data.get('payment_date'), pid)
        )
        db.commit()
        c.close()
        db.close()
        return jsonify({'message': 'Payment updated'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/payments/<int:pid>', methods=['DELETE'])
@login_required
def delete_payment(pid):
    db = get_db()
    c = db.cursor()
    c.execute("DELETE FROM payments WHERE id=%s", (pid,))
    db.commit()
    c.close()
    db.close()
    return jsonify({'message': 'Deleted'})

# ----Email reminder---------------------------------------------------
@app.route('/api/payments/<int:pid>/remind', methods=['POST', 'GET'])
@login_required
def send_reminder(pid):

    try:

        db = get_db()
        c = db.cursor(dictionary=True)

        c.execute("""
            SELECT 
                p.amount,
                p.payment_date,
                s.name,
                s.email,
                s.course
            FROM payments p
            JOIN students s
            ON p.student_id = s.id
            WHERE p.id = %s
        """, (pid,))

        row = c.fetchone()

        c.close()
        db.close()

        if not row:
            return jsonify({
                'error': 'Payment not found'
            }), 404

        success, msg = send_pending_reminder(
            student_name=row['name'],
            student_email=row['email'],
            amount=row['amount'],
            course=row['course'],
            due_date=str(row['payment_date'])
        )

        if success:
            return jsonify({
                'message': msg
            })

        return jsonify({
            'error': msg
        }), 500

    except Exception as e:

        print("❌ REMINDER ERROR:", e)

        return jsonify({
            'error': str(e)
        }), 500

# ── SCHEDULES ─────────────────────────────────────────────────────────────────
@app.route('/api/schedules', methods=['GET'])
@login_required
def get_schedules():
    db = get_db()
    c = db.cursor(dictionary=True)
    c.execute("SELECT * FROM schedules ORDER BY session_date, start_time")
    schedules = c.fetchall()
    for s in schedules:
        s['session_date'] = str(s['session_date'])
        s['start_time']   = str(s['start_time'])
        s['end_time']     = str(s['end_time'])
        s['created_at']   = str(s['created_at'])
    c.close()
    db.close()
    return jsonify(schedules)

@app.route('/api/schedules', methods=['POST'])
@login_required
def add_schedule():
    try:
        data = request.get_json()
        print("🔥 ADD SCHEDULE:", data)

        db = get_db()
        c = db.cursor()
        c.execute(
            "INSERT INTO schedules (course, batch, trainer, session_date, start_time, end_time) VALUES (%s,%s,%s,%s,%s,%s)",
            (data['course'], data.get('batch',''), data.get('trainer',''),
             data['session_date'], data['start_time'], data['end_time'])
        )
        db.commit()
        new_id = c.lastrowid
        c.close()
        db.close()
        return jsonify({'id': new_id, 'message': 'Schedule added'}), 201

    except Exception as e:
        print("❌ ADD SCHEDULE ERROR:", e)
        return jsonify({'error': str(e)}), 500

@app.route('/api/schedules/<int:sid>', methods=['DELETE'])
@login_required
def delete_schedule(sid):
    db = get_db()
    c = db.cursor()
    c.execute("DELETE FROM schedules WHERE id=%s", (sid,))
    db.commit()
    c.close()
    db.close()
    return jsonify({'message': 'Deleted'})

# ── FRONTEND ──────────────────────────────────────────────────────────────────
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.template_folder, 'index.html')

# ── RUN ───────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    app.run(debug=True, port=5000)