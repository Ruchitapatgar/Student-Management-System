"""
Student Management System — Flask app entry point.
Run: python app.py
Default admin: username=admin  password=admin123
"""
import re
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from database import db, Admin, Student

app = Flask(__name__)
app.config["SECRET_KEY"] = "change-this-in-production"
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///students.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db.init_app(app)

login_manager = LoginManager(app)
login_manager.login_view = "login"
login_manager.login_message = "Please log in to access this page."
login_manager.login_message_category = "error"


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(Admin, int(user_id))


# ── Validation ────────────────────────────────────────────────────────────────

def validate_student(student_id, name, email, course, marks, exclude_id=None):
    """Validate student fields. Returns (ok, error_message)."""
    if not student_id or not student_id.strip():
        return False, "Student ID is required."
    if not re.match(r"^[A-Za-z0-9\-_]+$", student_id.strip()):
        return False, "Student ID may only contain letters, numbers, hyphens and underscores."
    if not name or len(name.strip()) < 2:
        return False, "Name must be at least 2 characters."
    if not email or not re.match(r"^[^@]+@[^@]+\.[^@]+$", email.strip()):
        return False, "Invalid email address."
    if not course or not course.strip():
        return False, "Course is required."
    try:
        m = float(marks)
        if not (0 <= m <= 100):
            return False, "Marks must be between 0 and 100."
    except (TypeError, ValueError):
        return False, "Marks must be a valid number."

    # Uniqueness checks
    sid_q = Student.query.filter(Student.student_id == student_id.strip())
    email_q = Student.query.filter(Student.email == email.strip())
    if exclude_id:
        sid_q = sid_q.filter(Student.id != exclude_id)
        email_q = email_q.filter(Student.id != exclude_id)
    if sid_q.first():
        return False, "Student ID already exists."
    if email_q.first():
        return False, "Email already registered."
    return True, None


# ── Auth ──────────────────────────────────────────────────────────────────────

@app.route("/", methods=["GET", "POST"])
@app.route("/login", methods=["GET", "POST"])
def login():
    if current_user.is_authenticated:
        return redirect(url_for("dashboard"))
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        admin = Admin.query.filter_by(username=username).first()
        if admin and admin.check_password(password):
            login_user(admin)
            return redirect(url_for("dashboard"))
        flash("Invalid username or password.", "error")
    return render_template("login.html")


@app.route("/logout")
@login_required
def logout():
    logout_user()
    flash("Logged out successfully.", "success")
    return redirect(url_for("login"))


# ── Dashboard ─────────────────────────────────────────────────────────────────

@app.route("/dashboard")
@login_required
def dashboard():
    return render_template("dashboard.html")


# ── REST API ──────────────────────────────────────────────────────────────────

@app.route("/api/students", methods=["GET"])
@login_required
def api_list():
    """GET /api/students?q=search  — list all or search by name/ID."""
    q = request.args.get("q", "").strip()
    query = Student.query
    if q:
        query = query.filter(
            (Student.name.ilike(f"%{q}%")) | (Student.student_id.ilike(f"%{q}%"))
        )
    return jsonify([s.to_dict() for s in query.order_by(Student.name).all()])


@app.route("/api/students/<int:pk>", methods=["GET"])
@login_required
def api_get(pk):
    """GET /api/students/<pk>  — fetch one student."""
    return jsonify(db.get_or_404(Student, pk).to_dict())


@app.route("/api/students", methods=["POST"])
@login_required
def api_create():
    """POST /api/students  — add a new student."""
    d = request.get_json(silent=True) or {}
    ok, err = validate_student(d.get("student_id"), d.get("name"),
                               d.get("email"), d.get("course"), d.get("marks"))
    if not ok:
        return jsonify({"error": err}), 400

    student = Student(
        student_id=d["student_id"].strip(),
        name=d["name"].strip(),
        email=d["email"].strip(),
        course=d["course"].strip(),
        marks=float(d["marks"]),
    )
    db.session.add(student)
    db.session.commit()
    return jsonify({"message": "Student added successfully.", "student": student.to_dict()}), 201


@app.route("/api/students/<int:pk>", methods=["PUT"])
@login_required
def api_update(pk):
    """PUT /api/students/<pk>  — update a student."""
    student = db.get_or_404(Student, pk)
    d = request.get_json(silent=True) or {}
    ok, err = validate_student(d.get("student_id"), d.get("name"),
                               d.get("email"), d.get("course"), d.get("marks"),
                               exclude_id=pk)
    if not ok:
        return jsonify({"error": err}), 400

    student.student_id = d["student_id"].strip()
    student.name = d["name"].strip()
    student.email = d["email"].strip()
    student.course = d["course"].strip()
    student.marks = float(d["marks"])
    db.session.commit()
    return jsonify({"message": "Student updated successfully.", "student": student.to_dict()})


@app.route("/api/students/<int:pk>", methods=["DELETE"])
@login_required
def api_delete(pk):
    """DELETE /api/students/<pk>  — remove a student."""
    student = db.get_or_404(Student, pk)
    db.session.delete(student)
    db.session.commit()
    return jsonify({"message": "Student deleted successfully."})


# ── Bootstrap ─────────────────────────────────────────────────────────────────

def init_db():
    with app.app_context():
        db.create_all()
        if not Admin.query.first():
            admin = Admin(username="admin")
            admin.set_password("admin123")
            db.session.add(admin)
            db.session.commit()
            print("✅ Default admin created — username: admin | password: admin123")


if __name__ == "__main__":
    init_db()
    app.run(debug=True)
