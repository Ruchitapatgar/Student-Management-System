/**
 * Student Management System — Frontend Logic
 * Handles CRUD via REST API calls, search, and modal interactions.
 */

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Compute letter grade from numeric marks */
function grade(marks) {
  if (marks >= 90) return { label: "A", cls: "badge-a" };
  if (marks >= 75) return { label: "B", cls: "badge-b" };
  if (marks >= 60) return { label: "C", cls: "badge-c" };
  if (marks >= 50) return { label: "D", cls: "badge-d" };
  return { label: "F", cls: "badge-f" };
}

/** Show a temporary toast notification */
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast toast-${type}`;
  setTimeout(() => toast.classList.add("hidden"), 3500);
}

/** Collect form field values into a plain object */
function formData(form) {
  const data = {};
  new FormData(form).forEach((v, k) => { data[k] = v; });
  return data;
}

/** Basic client-side validation before hitting the API */
function validateForm(data) {
  if (!data.student_id || !data.student_id.trim())
    return "Student ID is required.";
  if (!/^[A-Za-z0-9\-_]+$/.test(data.student_id.trim()))
    return "Student ID may only contain letters, numbers, hyphens and underscores.";
  if (!data.name || data.name.trim().length < 2)
    return "Name must be at least 2 characters.";
  if (!data.email || !/^[^@]+@[^@]+\.[^@]+$/.test(data.email.trim()))
    return "Invalid email address.";
  if (!data.course || !data.course.trim())
    return "Course is required.";
  const m = parseFloat(data.marks);
  if (isNaN(m) || m < 0 || m > 100)
    return "Marks must be a number between 0 and 100.";
  return null;
}

// ── State ─────────────────────────────────────────────────────────────────────
let allStudents = [];

// ── Render ────────────────────────────────────────────────────────────────────

function renderTable(students) {
  const tbody = document.getElementById("students-tbody");
  const noResults = document.getElementById("no-results");

  if (!students.length) {
    tbody.innerHTML = "";
    noResults.classList.remove("hidden");
    return;
  }
  noResults.classList.add("hidden");

  tbody.innerHTML = students.map(s => {
    const g = grade(s.marks);
    return `
      <tr>
        <td><strong>${escHtml(s.student_id)}</strong></td>
        <td>${escHtml(s.name)}</td>
        <td>${escHtml(s.email)}</td>
        <td>${escHtml(s.course)}</td>
        <td>${s.marks.toFixed(1)}</td>
        <td><span class="badge ${g.cls}">${g.label}</span></td>
        <td>
          <div class="actions">
            <button class="btn btn-outline btn-sm" onclick="openEdit(${s.id})">✏️ Edit</button>
            <button class="btn btn-danger btn-sm"  onclick="deleteStudent(${s.id}, '${escHtml(s.name)}')">🗑️ Delete</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

/** Escape HTML to prevent XSS */
function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function updateStats(students) {
  document.getElementById("stat-total").textContent = students.length;
  const avg = students.length
    ? (students.reduce((s, x) => s + x.marks, 0) / students.length).toFixed(1)
    : 0;
  document.getElementById("stat-avg").textContent = avg;
  document.getElementById("stat-pass").textContent = students.filter(s => s.marks >= 50).length;
}

// ── Fetch all students ────────────────────────────────────────────────────────

async function loadStudents(q = "") {
  const url = q ? `/api/students?q=${encodeURIComponent(q)}` : "/api/students";
  const res = await fetch(url);
  const data = await res.json();
  allStudents = q ? data : data; // keep full list when no query
  renderTable(data);
  if (!q) updateStats(data);
}

// ── Add student ───────────────────────────────────────────────────────────────

document.getElementById("add-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = formData(e.target);
  const err = validateForm(data);
  if (err) { showToast(err, "error"); return; }

  const res = await fetch("/api/students", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json();

  if (!res.ok) { showToast(json.error, "error"); return; }
  showToast(json.message, "success");
  e.target.reset();
  loadStudents();
});

// ── Search ────────────────────────────────────────────────────────────────────

let searchTimer;
document.getElementById("search-input").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadStudents(e.target.value.trim()), 300);
});

// ── Delete ────────────────────────────────────────────────────────────────────

async function deleteStudent(pk, name) {
  if (!confirm(`Delete student "${name}"? This cannot be undone.`)) return;
  const res = await fetch(`/api/students/${pk}`, { method: "DELETE" });
  const json = await res.json();
  if (!res.ok) { showToast(json.error, "error"); return; }
  showToast(json.message, "success");
  loadStudents(document.getElementById("search-input").value.trim());
}

// ── Edit modal ────────────────────────────────────────────────────────────────

async function openEdit(pk) {
  const res = await fetch(`/api/students/${pk}`);
  const s = await res.json();

  const form = document.getElementById("edit-form");
  form.pk.value = s.id;
  form.student_id.value = s.student_id;
  form.name.value = s.name;
  form.email.value = s.email;
  form.course.value = s.course;
  form.marks.value = s.marks;

  document.getElementById("edit-modal").classList.remove("hidden");
  document.getElementById("modal-overlay").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("edit-modal").classList.add("hidden");
  document.getElementById("modal-overlay").classList.add("hidden");
}

document.getElementById("edit-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = formData(e.target);
  const pk = data.pk;
  const err = validateForm(data);
  if (err) { showToast(err, "error"); return; }

  const res = await fetch(`/api/students/${pk}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json();

  if (!res.ok) { showToast(json.error, "error"); return; }
  showToast(json.message, "success");
  closeModal();
  loadStudents(document.getElementById("search-input").value.trim());
});

// Close modal on Escape key
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// ── Init ──────────────────────────────────────────────────────────────────────
loadStudents();
