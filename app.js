"use strict";

const STORAGE_KEY = "sic-college-management-v1";
const COURSE_CATALOG = [
  { id: "bsc-cs", code: "BSC-CS", name: "B.Sc. Computer Science", department: "School of Computing", duration: "3 years" },
  { id: "bcom", code: "BCOM", name: "Bachelor of Commerce", department: "School of Business", duration: "3 years" },
  { id: "ba-eng", code: "BA-ENG", name: "B.A. English Literature", department: "School of Humanities", duration: "3 years" },
  { id: "bba", code: "BBA", name: "Business Administration", department: "School of Business", duration: "3 years" }
];

const seedData = {
  students: [
    { id: "s-101", name: "Aarav Sharma", email: "aarav.sharma@sic.edu", courseId: "bsc-cs", year: 2, feeAmount: 48000, feeStatus: "paid", status: "Active" },
    { id: "s-102", name: "Mira Patel", email: "mira.patel@sic.edu", courseId: "bcom", year: 1, feeAmount: 42000, feeStatus: "unpaid", status: "Active" },
    { id: "s-103", name: "Devika Nair", email: "devika.nair@sic.edu", courseId: "ba-eng", year: 3, feeAmount: 36000, feeStatus: "paid", status: "Active" },
    { id: "s-104", name: "Kabir Rao", email: "kabir.rao@sic.edu", courseId: "bsc-cs", year: 1, feeAmount: 48000, feeStatus: "unpaid", status: "Active" },
    { id: "s-105", name: "Ananya Iyer", email: "ananya.iyer@sic.edu", courseId: "bba", year: 2, feeAmount: 45000, feeStatus: "paid", status: "Active" },
    { id: "s-106", name: "Rohan Mehta", email: "rohan.mehta@sic.edu", courseId: "bcom", year: 2, feeAmount: 42000, feeStatus: "unpaid", status: "Active" }
  ],
  attendance: []
};

const pageContent = document.querySelector("#page-content");
const toast = document.querySelector("#toast");
const studentDialog = document.querySelector("#student-dialog");
const studentForm = document.querySelector("#student-form");
let state = readState();
let activePage = "overview";
let searchTerm = "";
let toastTimer;

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

function readState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return copy(seedData);
    const parsed = JSON.parse(saved);
    if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.attendance)) {
      throw new Error("Saved data has an unexpected format.");
    }
    return parsed;
  } catch (error) {
    console.error("Could not load saved college data:", error);
    window.setTimeout(() => showToast("Saved data could not be read. Showing the demo records.", true), 0);
    return copy(seedData);
  }
}

function commit(change) {
  const next = copy(state);
  change(next);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error("Could not save college data:", error);
    showToast("Changes could not be saved in this browser.", true);
    return false;
  }
  state = next;
  render();
  return true;
}

function showToast(message, isError) {
  toast.textContent = message;
  toast.classList.toggle("is-error", Boolean(isError));
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

function courseName(courseId) {
  const course = COURSE_CATALOG.find((item) => item.id === courseId);
  return course ? course.name : "Unassigned course";
}

function money(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function setPage(page) {
  activePage = page;
  searchTerm = "";
  document.querySelectorAll(".nav-link").forEach((button) => {
    const selected = button.dataset.page === page;
    button.classList.toggle("is-active", selected);
    if (selected) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  render();
  pageContent.focus({ preventScroll: true });
}

function render() {
  const titles = { overview: "Overview", students: "Students", courses: "Courses", attendance: "Attendance", fees: "Fee records" };
  document.querySelector("#current-section").textContent = titles[activePage];
  document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric"
  }).format(new Date());
  const renderers = {
    overview: renderOverview,
    students: renderStudents,
    courses: renderCourses,
    attendance: renderAttendance,
    fees: renderFees
  };
  pageContent.innerHTML = renderers[activePage]();
}

function renderHeading(title, description, action) {
  return `<div class="page-heading"><div><p class="eyebrow">COLLEGE ADMINISTRATION</p><h1>${title}</h1><p>${description}</p></div>${action || ""}</div>`;
}

function renderMetrics() {
  const active = state.students.filter((student) => student.status === "Active").length;
  const unpaid = state.students.filter((student) => student.feeStatus === "unpaid");
  const outstanding = unpaid.reduce((sum, student) => sum + Number(student.feeAmount || 0), 0);
  const today = localDateString(new Date());
  const todayRecords = state.attendance.filter((record) => record.date === today);
  const attendanceRate = todayRecords.length
    ? `${Math.round(todayRecords.filter((record) => record.status === "present").length / todayRecords.length * 100)}%`
    : "—";
  const metrics = [
    ["Enrolled students", active, "Currently active", "♙"],
    ["Courses offered", COURSE_CATALOG.length, "Undergraduate programs", "▤"],
    ["Today's attendance", attendanceRate, todayRecords.length ? `${todayRecords.length} records marked` : "Not recorded yet", "✓"],
    ["Fees outstanding", money(outstanding), `${unpaid.length} unpaid accounts`, "₹"]
  ];
  return `<section class="metric-grid" aria-label="College summary">${metrics.map(([label, value, note, icon]) => `
    <article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon" aria-hidden="true">${icon}</span></div>
    <strong class="metric-value">${value}</strong><small class="metric-foot">${note}</small></article>`).join("")}</section>`;
}

function renderOverview() {
  const recent = [...state.students].slice(-5).reverse();
  const unpaidCount = state.students.filter((student) => student.feeStatus === "unpaid").length;
  return `${renderHeading("College overview", "A clear view of enrolment, attendance and fee records.", `<div class="heading-actions"><button class="button button-secondary" type="button" data-reset-demo>Reset demo data</button><button class="button button-primary" type="button" data-add-student>＋ Add student</button></div>`)}
    ${renderMetrics()}
    <div class="content-grid">
      <section class="panel"><div class="panel-heading"><div><h2>Recent student records</h2><p>Latest students added to the register</p></div><button class="text-link" type="button" data-go="students">View all</button></div>
        ${recent.length ? `<ul class="activity-list">${recent.map((student) => `<li><span class="student-avatar">${escapeHtml(initials(student.name))}</span><span class="activity-text"><strong>${escapeHtml(student.name)}</strong><small>${escapeHtml(courseName(student.courseId))}</small></span><span class="activity-time">Year ${escapeHtml(student.year)}</span></li>`).join("")}</ul>` : `<div class="empty-state">No student records yet.</div>`}
      </section>
      <section class="panel"><div class="panel-heading"><div><h2>At a glance</h2><p>Current academic records</p></div></div>
        <div class="quick-list">
          <div class="quick-item"><span><strong>Course catalogue</strong><small>Programs available</small></span><span class="quick-value">${COURSE_CATALOG.length} courses</span></div>
          <div class="quick-item"><span><strong>Fee follow-up</strong><small>Accounts requiring review</small></span><span class="quick-value">${unpaidCount} students</span></div>
          <div class="quick-item"><span><strong>Attendance</strong><small>Today's class register</small></span><button class="text-link" type="button" data-go="attendance">Open register</button></div>
        </div>
      </section>
    </div>`;
}

function studentRows(students, withActions) {
  if (!students.length) return `<tr><td colspan="${withActions ? 6 : 5}"><div class="empty-state">No matching student records.</div></td></tr>`;
  return students.map((student) => `<tr>
    <td><span class="student-name"><span class="student-avatar">${escapeHtml(initials(student.name))}</span>${escapeHtml(student.name)}</span></td>
    <td class="student-email">${escapeHtml(student.email)}</td>
    <td>${escapeHtml(courseName(student.courseId))}</td>
    <td>Year ${escapeHtml(student.year)}</td>
    <td><span class="badge ${student.feeStatus === "paid" ? "badge-paid" : "badge-unpaid"}">${student.feeStatus === "paid" ? "Paid" : "Unpaid"}</span></td>
    ${withActions ? `<td><div class="row-actions"><button class="action-button" type="button" data-edit-student="${escapeHtml(student.id)}">Edit</button><button class="action-button danger" type="button" data-delete-student="${escapeHtml(student.id)}">Remove</button></div></td>` : ""}
  </tr>`).join("");
}

function renderStudents() {
  const filtered = state.students.filter((student) => {
    const content = `${student.name} ${student.email} ${courseName(student.courseId)}`.toLowerCase();
    return content.includes(searchTerm.toLowerCase());
  });
  return `${renderHeading("Students", "Maintain student profiles and review their current fee status.", `<button class="button button-primary" type="button" data-add-student>＋ Add student</button>`)}
    <div class="toolbar"><label class="search-box"><span aria-hidden="true">⌕</span><input id="student-search" type="search" placeholder="Search name, email or course" value="${escapeHtml(searchTerm)}" aria-label="Search students"></label><span class="quick-value">${filtered.length} of ${state.students.length} students</span></div>
    <section class="panel"><div class="table-wrap"><table><thead><tr><th>Student</th><th>Email</th><th>Course</th><th>Year</th><th>Fees</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${studentRows(filtered, true)}</tbody></table></div></section>`;
}

function renderCourses() {
  return `${renderHeading("Courses", "Programs currently listed in the college catalogue.")}
    <section class="course-grid">${COURSE_CATALOG.map((course) => {
      const students = state.students.filter((student) => student.courseId === course.id);
      return `<article class="course-card"><div class="course-card-top"><span class="course-code">${escapeHtml(course.code)}</span><span class="quick-value">${students.length} enrolled</span></div>
        <h2>${escapeHtml(course.name)}</h2><p>${escapeHtml(course.department)}</p>
        <div class="course-stats"><span><strong>${students.length}</strong><small>Students</small></span><span><strong>${escapeHtml(course.duration)}</strong><small>Duration</small></span><span><strong>Year 1–3</strong><small>Study levels</small></span></div></article>`;
    }).join("")}</section>`;
}

function renderAttendance() {
  const date = document.querySelector("#attendance-date")?.value || localDateString(new Date());
  const records = state.attendance.filter((record) => record.date === date);
  const statusByStudent = new Map(records.map((record) => [record.studentId, record.status]));
  const present = records.filter((record) => record.status === "present").length;
  const absent = records.filter((record) => record.status === "absent").length;
  const late = records.filter((record) => record.status === "late").length;
  const body = state.students.length ? state.students.map((student) => {
    const status = statusByStudent.get(student.id) || "present";
    return `<tr><td><span class="student-name"><span class="student-avatar">${escapeHtml(initials(student.name))}</span>${escapeHtml(student.name)}</span></td><td>${escapeHtml(courseName(student.courseId))}</td><td><label class="sr-only" for="att-${escapeHtml(student.id)}">Attendance for ${escapeHtml(student.name)}</label><select class="select-status" id="att-${escapeHtml(student.id)}" data-attendance-student="${escapeHtml(student.id)}"><option value="present" ${status === "present" ? "selected" : ""}>Present</option><option value="late" ${status === "late" ? "selected" : ""}>Late</option><option value="absent" ${status === "absent" ? "selected" : ""}>Absent</option></select></td></tr>`;
  }).join("") : `<tr><td colspan="3"><div class="empty-state">Add students before recording attendance.</div></td></tr>`;
  return `${renderHeading("Attendance", "Record daily attendance for every student.", `<button class="button button-primary" type="button" data-save-attendance>Save attendance</button>`)}
    <div class="toolbar"><label for="attendance-date" class="quick-value">Attendance date</label><input id="attendance-date" class="attendance-date" type="date" value="${escapeHtml(date)}"></div>
    <section class="panel"><div class="attendance-summary"><span>Present<strong>${present}</strong></span><span>Late<strong>${late}</strong></span><span>Absent<strong>${absent}</strong></span><span>Marked<strong>${records.length} / ${state.students.length}</strong></span></div>
    <div class="table-wrap"><table><thead><tr><th>Student</th><th>Course</th><th>Status</th></tr></thead><tbody>${body}</tbody></table></div></section>`;
}

function renderFees() {
  const paid = state.students.filter((student) => student.feeStatus === "paid");
  const unpaid = state.students.filter((student) => student.feeStatus !== "paid");
  const collected = paid.reduce((sum, student) => sum + Number(student.feeAmount || 0), 0);
  const pending = unpaid.reduce((sum, student) => sum + Number(student.feeAmount || 0), 0);
  return `${renderHeading("Fee records", "Track annual fee collection and outstanding balances.")}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Collected</span><span class="metric-icon" aria-hidden="true">✓</span></div><strong class="metric-value">${money(collected)}</strong><small class="metric-foot">${paid.length} accounts marked paid</small></article>
      <article class="metric-card"><div class="metric-top"><span>Outstanding</span><span class="metric-icon" aria-hidden="true">₹</span></div><strong class="metric-value">${money(pending)}</strong><small class="metric-foot">${unpaid.length} accounts need follow-up</small></article>
    </div>
    <section class="panel"><div class="panel-heading"><div><h2>Student fee register</h2><p>Update status when payment is confirmed by the college</p></div></div>
      <div class="table-wrap"><table><thead><tr><th>Student</th><th>Course</th><th>Amount</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>
      ${state.students.length ? state.students.map((student) => `<tr><td><span class="student-name"><span class="student-avatar">${escapeHtml(initials(student.name))}</span>${escapeHtml(student.name)}</span></td><td>${escapeHtml(courseName(student.courseId))}</td><td>${money(student.feeAmount)}</td><td><span class="badge ${student.feeStatus === "paid" ? "badge-paid" : "badge-unpaid"}">${student.feeStatus === "paid" ? "Paid" : "Unpaid"}</span></td><td><div class="row-actions"><button class="action-button" type="button" data-toggle-fee="${escapeHtml(student.id)}">${student.feeStatus === "paid" ? "Mark unpaid" : "Mark paid"}</button></div></td></tr>`).join("") : `<tr><td colspan="5"><div class="empty-state">No student fee records yet.</div></td></tr>`}
      </tbody></table></div></section>`;
}

function openStudentDialog(student) {
  const courseSelect = document.querySelector("#student-course");
  courseSelect.innerHTML = COURSE_CATALOG.map((course) => `<option value="${escapeHtml(course.id)}">${escapeHtml(course.code)} — ${escapeHtml(course.name)}</option>`).join("");
  studentForm.reset();
  document.querySelector("#student-id").value = student?.id || "";
  document.querySelector("#student-dialog-title").textContent = student ? "Edit student" : "Add student";
  document.querySelector("#student-name").value = student?.name || "";
  document.querySelector("#student-email").value = student?.email || "";
  document.querySelector("#student-course").value = student?.courseId || COURSE_CATALOG[0].id;
  document.querySelector("#student-year").value = String(student?.year || "1");
  document.querySelector("#student-fee").value = String(student?.feeAmount ?? 48000);
  studentDialog.showModal();
  document.querySelector("#student-name").focus();
}

document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => setPage(button.dataset.page));
});

pageContent.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.hasAttribute("data-add-student")) {
    openStudentDialog();
  } else if (target.hasAttribute("data-reset-demo")) {
    if (window.confirm("Reset all records to the original sample data? This removes all changes saved in this browser.")) {
      if (commit((next) => {
        next.students = copy(seedData.students);
        next.attendance = [];
      })) showToast("Demo data restored.");
    }
  } else if (target.dataset.go) {
    setPage(target.dataset.go);
  } else if (target.dataset.editStudent) {
    const student = state.students.find((item) => item.id === target.dataset.editStudent);
    if (student) openStudentDialog(student);
  } else if (target.dataset.deleteStudent) {
    const student = state.students.find((item) => item.id === target.dataset.deleteStudent);
    if (student && window.confirm(`Remove ${student.name} and their attendance records?`)) {
      if (commit((next) => {
        next.students = next.students.filter((item) => item.id !== student.id);
        next.attendance = next.attendance.filter((record) => record.studentId !== student.id);
      })) showToast("Student record removed.");
    }
  } else if (target.dataset.toggleFee) {
    const studentId = target.dataset.toggleFee;
    if (commit((next) => {
      const student = next.students.find((item) => item.id === studentId);
      if (student) student.feeStatus = student.feeStatus === "paid" ? "unpaid" : "paid";
    })) showToast("Fee status updated.");
  } else if (target.hasAttribute("data-save-attendance")) {
    const date = document.querySelector("#attendance-date").value;
    if (!date) {
      showToast("Choose a date before saving attendance.", true);
      return;
    }
    const attendance = [...pageContent.querySelectorAll("[data-attendance-student]")].map((select) => ({
      studentId: select.dataset.attendanceStudent, date, status: select.value
    }));
    if (commit((next) => {
      next.attendance = next.attendance.filter((record) => record.date !== date).concat(attendance);
    })) showToast("Attendance saved for the selected date.");
  }
});

pageContent.addEventListener("input", (event) => {
  if (event.target.id === "student-search") {
    const selectionStart = event.target.selectionStart;
    searchTerm = event.target.value;
    render();
    const search = document.querySelector("#student-search");
    search.focus();
    search.setSelectionRange(selectionStart, selectionStart);
  }
});

pageContent.addEventListener("change", (event) => {
  if (event.target.id === "attendance-date") render();
});

studentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!studentForm.reportValidity()) return;
  const formData = new FormData(studentForm);
  const id = String(formData.get("id") || "");
  const email = String(formData.get("email")).trim().toLowerCase();
  const duplicate = state.students.some((student) => student.email.toLowerCase() === email && student.id !== id);
  if (duplicate) {
    showToast("A student with that email address already exists.", true);
    return;
  }
  const student = {
    id: id || (window.crypto?.randomUUID ? window.crypto.randomUUID() : `student-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    name: String(formData.get("name")).trim(),
    email,
    courseId: String(formData.get("courseId")),
    year: Number(formData.get("year")),
    feeAmount: Number(formData.get("feeAmount")),
    feeStatus: state.students.find((item) => item.id === id)?.feeStatus || "unpaid",
    status: state.students.find((item) => item.id === id)?.status || "Active"
  };
  if (!student.name || !Number.isInteger(student.year) || student.year < 1 || student.year > 4 || !Number.isFinite(student.feeAmount) || student.feeAmount < 0) {
    showToast("Check the student details and try again.", true);
    return;
  }
  const saved = commit((next) => {
    if (id) next.students = next.students.map((item) => item.id === id ? student : item);
    else next.students.push(student);
  });
  if (saved) {
    studentDialog.close();
    showToast(id ? "Student record updated." : "Student added to the register.");
  }
});

document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => studentDialog.close());
});

studentDialog.addEventListener("click", (event) => {
  if (event.target === studentDialog) studentDialog.close();
});

render();
