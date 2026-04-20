# 🎓 Student Management System

A full-stack web app built with **Flask + SQLite** for managing student records with admin authentication.

---

## Project Structure

```
student-management/
├── app.py            # Flask app, routes, REST API
├── database.py       # SQLAlchemy models (Admin, Student)
├── requirements.txt  # Python dependencies
├── static/
│   ├── style.css     # All styles
│   └── script.js     # Frontend CRUD logic
└── templates/
    ├── login.html    # Admin login page
    └── dashboard.html# Main dashboard
```

---

## Setup & Run

### 1. Create a virtual environment

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Run the app

```bash
python app.py
```

The app will:
- Create `students.db` (SQLite) automatically
- Seed a default admin account on first run

### 4. Open in browser

```
http://127.0.0.1:5000
```

---

## Default Admin Credentials

| Field    | Value      |
|----------|------------|
| Username | `admin`    |
| Password | `admin123` |

> Change these in `app.py` before deploying to production.

---

## REST API Endpoints

| Method | Endpoint                  | Description              |
|--------|---------------------------|--------------------------|
| GET    | `/api/students`           | List all students        |
| GET    | `/api/students?q=term`    | Search by name or ID     |
| GET    | `/api/students/<id>`      | Get one student          |
| POST   | `/api/students`           | Add a new student        |
| PUT    | `/api/students/<id>`      | Update a student         |
| DELETE | `/api/students/<id>`      | Delete a student         |

All endpoints require an active login session.

---

## Features

- Admin-only login with session management
- Add, view, update, delete students
- Search by name or Student ID (live, debounced)
- Input validation on both client and server
- Letter grade badges (A/B/C/D/F)
- Stats bar: total students, average marks, passing count
- Toast notifications for success/error feedback
- Responsive layout
