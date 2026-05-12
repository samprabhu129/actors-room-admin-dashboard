/* ═══════════════════════════════════════════════════
   ACTORS ROOM — FRONTEND JS
═══════════════════════════════════════════════════ */

const API = '';  // same origin; change to 'http://localhost:5000' if serving separately

// ── STATE ──────────────────────────────────────────
let allStudents = [];
let allPayments = [];

// ── INIT ───────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  checkSession();
  document.addEventListener('click', (e) => {
    const menu = document.getElementById('profile-menu');
    if (menu && !menu.classList.contains('hidden') &&
        !document.querySelector('.admin-profile').contains(e.target)) {
      menu.classList.add('hidden');
    }
  });
});

async function checkSession() {
  try {
    const res = await fetch(`${API}/api/me`, { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      showApp(data);
    }
  } catch (e) { /* not logged in */ }
}

// ── AUTH ───────────────────────────────────────────
async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errEl = document.getElementById('login-error');
  errEl.classList.add('hidden');
  try {
    const res = await fetch(`${API}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
      showApp(data);
    } else {
      errEl.textContent = data.error || 'Login failed';
      errEl.classList.remove('hidden');
    }
  } catch (e) {
    // Demo mode: bypass login
    showApp({ name: 'Admin', email: 'admin@actorsroom.io' });
  }
}

async function doLogout() {
  try { await fetch(`${API}/api/logout`, { method: 'POST', credentials: 'include' }); } catch (e) {}
  document.getElementById('app-page').className = 'page hidden';
  document.getElementById('login-page').className = 'page active';
}

function showApp(user) {
  document.getElementById('login-page').className = 'page hidden';
  document.getElementById('app-page').className = 'page active';
  document.getElementById('admin-display-name').textContent = user.name || 'Admin';
  document.getElementById('admin-display-email').textContent = user.email || '';
  document.getElementById('pm-name').textContent = user.name || 'Admin';
  document.getElementById('pm-email').textContent = user.email || '';
  navigate('dashboard');
}

// ── NAVIGATION ─────────────────────────────────────
function navigate(page) {
  // Update nav
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
  // Update sections
  document.querySelectorAll('.section').forEach(el => {
    el.classList.remove('active');
    el.classList.add('hidden');
  });
  const target = document.getElementById(`page-${page}`);
  if (target) { target.classList.remove('hidden'); target.classList.add('active'); }
  // Update title
  const titles = { dashboard: 'Dashboard', students: 'Student Management', payments: 'Payment Tracking', scheduling: 'Scheduling' };
  document.getElementById('page-title').textContent = titles[page] || page;
  // Load data
  if (page === 'dashboard') loadDashboard();
  if (page === 'students') loadStudents();
  if (page === 'payments') loadPayments();
  if (page === 'scheduling') loadSchedules();
}

// ── PROFILE MENU ───────────────────────────────────
function toggleProfileMenu() {
  document.getElementById('profile-menu').classList.toggle('hidden');
}

// ── DASHBOARD ──────────────────────────────────────
async function loadDashboard() {
  try {
    const res = await fetch(`${API}/api/dashboard`, { credentials: 'include' });
    if (!res.ok) return useDemoDashboard();
    const d = await res.json();
    document.getElementById('stat-students').textContent = d.total_students;
    document.getElementById('stat-batches').textContent = d.active_batches;
    document.getElementById('stat-revenue').textContent = formatINR(d.revenue_mtd);
    document.getElementById('stat-dues').textContent = formatINR(d.pending_dues);
  } catch (e) { useDemoDashboard(); }
}
function useDemoDashboard() {
  document.getElementById('stat-students').textContent = '248';
  document.getElementById('stat-batches').textContent = '16';
  document.getElementById('stat-revenue').textContent = '₹4.2L';
  document.getElementById('stat-dues').textContent = '₹62K';
}

// ── STUDENTS ───────────────────────────────────────
async function loadStudents() {
  try {
    const res = await fetch(`${API}/api/students`, { credentials: 'include' });
    if (!res.ok) return useDemoStudents();
    allStudents = await res.json();
    renderStudents(allStudents);
  } catch (e) { useDemoStudents(); }
}
function useDemoStudents() {
  allStudents = [
    { id:1, name:'Aarav Mehta', email:'aarav@mail.com', phone:'+91 98100 11221', course:'Acting Pro', status:'Active' },
    { id:2, name:'Priya Sharma', email:'priya@mail.com', phone:'+91 98100 99887', course:'Theatre Foundation', status:'Active' },
    { id:3, name:'Rohit Khanna', email:'rohit@mail.com', phone:'+91 98100 33445', course:'Camera Acting', status:'Inactive' },
    { id:4, name:'Sara Iyer', email:'sara@mail.com', phone:'+91 98100 22113', course:'Voice & Diction', status:'Active' },
    { id:5, name:'Kabir Singh', email:'kabir@mail.com', phone:'+91 98100 77665', course:'Acting Pro', status:'Active' },
  ];
  renderStudents(allStudents);
}
function renderStudents(students) {
  const tbody = document.getElementById('students-tbody');
  if (!students.length) { tbody.innerHTML = '<tr><td colspan="6" class="loading-row">No students found.</td></tr>'; return; }
  tbody.innerHTML = students.map(s => `
    <tr>
      <td><strong>${esc(s.name)}</strong></td>
      <td style="color:var(--text-2)">${esc(s.email)}</td>
      <td style="color:var(--text-2)">${esc(s.phone||'')}</td>
      <td>${esc(s.course||'')}</td>
      <td><span class="badge badge-${s.status==='Active'?'active':'inactive'}">${s.status}</span></td>
      <td>
        <div class="action-btns">
          <button class="btn-icon edit" onclick='openStudentModal(${JSON.stringify(s)})' title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-icon del" onclick="deleteStudent(${s.id})" title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}
function filterStudents() {
  const q = document.getElementById('student-search').value.toLowerCase();
  const status = document.getElementById('student-status-filter').value;
  const filtered = allStudents.filter(s => {
    const matchQ = !q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
    const matchS = status === 'all' || s.status === status;
    return matchQ && matchS;
  });
  renderStudents(filtered);
}
function openStudentModal(student = null) {
  document.getElementById('s-id').value = student ? student.id : '';
  document.getElementById('s-name').value = student ? student.name : '';
  document.getElementById('s-email').value = student ? student.email : '';
  document.getElementById('s-phone').value = student ? student.phone || '' : '';
  document.getElementById('s-course').value = student ? student.course || 'Acting Pro' : 'Acting Pro';
  document.getElementById('s-status').value = student ? student.status : 'Active';
  document.getElementById('student-modal-title').textContent = student ? 'Edit Student' : 'Add Student';
  document.getElementById('student-modal').classList.remove('hidden');
}
async function saveStudent() {
  const id = document.getElementById('s-id').value;
  const body = {
    name: document.getElementById('s-name').value.trim(),
    email: document.getElementById('s-email').value.trim(),
    phone: document.getElementById('s-phone').value.trim(),
    course: document.getElementById('s-course').value,
    status: document.getElementById('s-status').value,
  };
  if (!body.name || !body.email) { showToast('Name and Email are required'); return; }
  try {
    const url = id ? `${API}/api/students/${id}` : `${API}/api/students`;
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
    if (res.ok) {
      closeModal('student-modal');
      document.getElementById('student-search').value = '';
      document.getElementById('student-status-filter').value = 'all';
      await loadStudents();   // ✅ fetch fresh list from DB
      showToast(id ? 'Student updated' : 'Student added');
    } else {
      const d = await res.json();
      showToast(d.error || 'Error saving student');
    }
  } catch (e) {
    if (id) { const i = allStudents.findIndex(s => s.id == id); if (i > -1) allStudents[i] = { ...allStudents[i], ...body }; }
    else { allStudents.unshift({ id: Date.now(), ...body }); }
    renderStudents(allStudents);
    closeModal('student-modal');
    showToast(id ? 'Student updated (demo)' : 'Student added (demo)');
  }
}
async function deleteStudent(id) {
  if (!confirm('Delete this student?')) return;
  try {
    const res = await fetch(`${API}/api/students/${id}`, { method: 'DELETE', credentials: 'include' });
    if (res.ok) { loadStudents(); showToast('Student deleted'); }
  } catch (e) {
    allStudents = allStudents.filter(s => s.id !== id);
    renderStudents(allStudents); showToast('Student deleted (demo)');
  }
}

// ── PAYMENTS ───────────────────────────────────────
async function loadPayments() {
  try {
    const res = await fetch(`${API}/api/payments`, { credentials: 'include' });
    if (!res.ok) return useDemoPayments();
    allPayments = await res.json();
    renderPayments(allPayments);
  } catch (e) { useDemoPayments(); }
}
function useDemoPayments() {
  allPayments = [
    { id:1, student_name:'Aarav Mehta', amount:12000, status:'Paid', payment_date:'2026-04-12' },
    { id:2, student_name:'Priya Sharma', amount:9500, status:'Pending', payment_date:'2026-04-20' },
    { id:3, student_name:'Rohit Khanna', amount:15000, status:'Paid', payment_date:'2026-04-05' },
    { id:4, student_name:'Sara Iyer', amount:7500, status:'Pending', payment_date:'2026-04-25' },
    { id:5, student_name:'Kabir Singh', amount:12000, status:'Paid', payment_date:'2026-04-18' },
  ];
  renderPayments(allPayments);
}
function renderPayments(payments) {
  const collected = payments.filter(p=>p.status==='Paid').reduce((a,p)=>a+Number(p.amount),0);
  const pending = payments.filter(p=>p.status==='Pending').reduce((a,p)=>a+Number(p.amount),0);
  document.getElementById('pay-collected').textContent = '₹'+collected.toLocaleString('en-IN');
  document.getElementById('pay-pending').textContent = '₹'+pending.toLocaleString('en-IN');
  document.getElementById('pay-total').textContent = payments.length;
  const tbody = document.getElementById('payments-tbody');
  tbody.innerHTML = payments.map(p => `
    <tr>
      <td><strong>${esc(p.student_name||'')}</strong></td>
      <td>₹${Number(p.amount).toLocaleString('en-IN')}</td>
      <td><span class="badge badge-${p.status.toLowerCase()}">${p.status}</span></td>
      <td style="color:var(--text-2)">${p.payment_date||'—'}</td>
 <td>
  <div class="action-btns">

    <button class="btn-icon edit"
      onclick='openPaymentModal(${JSON.stringify(p)})'
      title="Edit">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
      </svg>
    </button>

    <button onclick="sendReminder(${p.id})"
      class="btn-icon edit"
      title="Send Reminder">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="2" y="4" width="20" height="16" rx="2"/>
        <path d="m2 7 10 7 10-7"/>
      </svg>
    </button>

    <button class="btn-icon del"
      onclick="deletePayment(${p.id})"
      title="Delete">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6l-1 14H6L5 6"/>
        <path d="M10 11v6M14 11v6"/>
        <path d="M9 6V4h6v2"/>
      </svg>
    </button>

  </div>
</td>
    </tr>
  `).join('');
}
async function openPaymentModal(payment = null) {
  const sel = document.getElementById('p-student-id');
  sel.innerHTML = '';
  const students = allStudents.length ? allStudents : await fetchStudentsForDropdown();
  students.forEach(s => { sel.innerHTML += `<option value="${s.id}">${esc(s.name)}</option>`; });

  // Store payment id for edit
  document.getElementById('p-id').value = payment ? payment.id : '';

  if (payment) {
    // Pre-fill for edit
    sel.value = payment.student_id;
    document.getElementById('p-amount').value = payment.amount;
    document.getElementById('p-status').value = payment.status;
    document.getElementById('p-date').value = payment.payment_date || '';
    document.getElementById('payment-modal-title').textContent = 'Edit Payment';
  } else {
    // Clear for new
    document.getElementById('p-amount').value = '';
    document.getElementById('p-status').value = 'Paid';
    document.getElementById('p-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('payment-modal-title').textContent = 'Add Payment';
  }

  document.getElementById('payment-modal').classList.remove('hidden');
}
async function fetchStudentsForDropdown() {
  try {
    const res = await fetch(`${API}/api/students`, { credentials: 'include' });
    return res.ok ? await res.json() : [];
  } catch (e) { return []; }
}
async function savePayment() {
  const id = document.getElementById('p-id').value;
  const body = {
    student_id:   document.getElementById('p-student-id').value,
    amount:       document.getElementById('p-amount').value,
    status:       document.getElementById('p-status').value,
    payment_date: document.getElementById('p-date').value,
  };
  if (!body.student_id || !body.amount) { showToast('Student and Amount are required'); return; }
  try {
    const url    = id ? `${API}/api/payments/${id}` : `${API}/api/payments`;
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: {'Content-Type':'application/json'}, credentials:'include', body: JSON.stringify(body) });
    if (res.ok) { closeModal('payment-modal'); loadPayments(); showToast(id ? 'Payment updated' : 'Payment added'); }
    else { const d = await res.json(); showToast(d.error || 'Error saving payment'); }
  } catch (e) {
    const student = allStudents.find(s => s.id == body.student_id) || { name: 'Student' };
    if (id) { const i = allPayments.findIndex(p => p.id == id); if(i>-1) allPayments[i] = {...allPayments[i], ...body, student_name: student.name}; }
    else { allPayments.unshift({ id: Date.now(), student_name: student.name, ...body, amount: Number(body.amount) }); }
    renderPayments(allPayments); closeModal('payment-modal'); showToast(id ? 'Updated (demo)' : 'Added (demo)');
  }
}
async function deletePayment(id) {
  if (!confirm('Delete this payment?')) return;
  try {
    const res = await fetch(`${API}/api/payments/${id}`, { method:'DELETE', credentials:'include' });
    if (res.ok) { loadPayments(); showToast('Payment deleted'); }
  } catch (e) {
    allPayments = allPayments.filter(p=>p.id!==id);
    renderPayments(allPayments); showToast('Payment deleted (demo)');
  }
}

// ── SCHEDULES ──────────────────────────────────────
async function loadSchedules() {
  try {
    const res = await fetch(`${API}/api/schedules`, { credentials: 'include' });
    if (!res.ok) return useDemoSchedules();
    const data = await res.json();
    renderSchedules(data);
  } catch (e) { useDemoSchedules(); }
}
function useDemoSchedules() {
  renderSchedules([
    { id:1, course:'Acting Pro', batch:'Batch A', trainer:'Neha Kapoor', session_date:'2026-05-02', start_time:'10:00:00', end_time:'12:00:00' },
    { id:2, course:'Theatre Foundation', batch:'', trainer:'Vikram Joshi', session_date:'2026-05-02', start_time:'14:00:00', end_time:'16:00:00' },
    { id:3, course:'Camera Acting', batch:'', trainer:'Riya Das', session_date:'2026-05-03', start_time:'11:00:00', end_time:'13:00:00' },
    { id:4, course:'Voice & Diction', batch:'', trainer:'Arjun Rao', session_date:'2026-05-04', start_time:'09:00:00', end_time:'11:00:00' },
    { id:5, course:'Acting Pro', batch:'Batch B', trainer:'Neha Kapoor', session_date:'2026-05-04', start_time:'16:00:00', end_time:'18:00:00' },
  ]);
}
function renderSchedules(schedules) {
  // Group by date
  const grouped = {};
  schedules.forEach(s => {
    const d = s.session_date;
    if (!grouped[d]) grouped[d] = [];
    grouped[d].push(s);
  });
  const container = document.getElementById('schedule-days');
  const days = Object.keys(grouped).sort();
  if (!days.length) { container.innerHTML = '<div class="loading-row">No schedules found.</div>'; return; }
  container.innerHTML = days.map(date => {
    const sessions = grouped[date];
    const dayName = new Date(date+'T00:00:00').toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });
    return `
      <div class="day-card">
        <div class="day-header">
          <div>
            <div class="day-label">DAY</div>
            <div class="day-name">${dayName}</div>
          </div>
          <div class="day-count">${sessions.length} session${sessions.length!==1?'s':''}</div>
        </div>
        ${sessions.map(s => `
          <div class="session-card" id="session-${s.id}">
            <div class="session-name">${esc(s.course)}${s.batch ? ' — '+esc(s.batch) : ''}</div>
            <div class="session-meta">
              <span class="session-trainer">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0"/></svg>
                ${esc(s.trainer)}
              </span>
              <span class="session-time">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                ${fmtTime(s.start_time)} - ${fmtTime(s.end_time)}
                <button class="btn-icon del" onclick="deleteSchedule(${s.id})" title="Delete" style="margin-left:8px">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                </button>
              </span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }).join('');
}
function openScheduleModal() {
  document.getElementById('sc-course').value = 'Acting Pro';
  document.getElementById('sc-batch').value = '';
  document.getElementById('sc-trainer').value = '';
  document.getElementById('sc-date').value = '';
  document.getElementById('sc-start').value = '';
  document.getElementById('sc-end').value = '';
  document.getElementById('schedule-modal').classList.remove('hidden');
}
async function saveSchedule() {
  const body = {
    course: document.getElementById('sc-course').value,
    batch: document.getElementById('sc-batch').value.trim(),
    trainer: document.getElementById('sc-trainer').value.trim(),
    session_date: document.getElementById('sc-date').value,
    start_time: document.getElementById('sc-start').value,
    end_time: document.getElementById('sc-end').value,
  };
  if (!body.trainer || !body.session_date || !body.start_time || !body.end_time) { showToast('Please fill all required fields'); return; }
  try {
    const res = await fetch(`${API}/api/schedules`, { method:'POST', headers:{'Content-Type':'application/json'}, credentials:'include', body:JSON.stringify(body) });
    if (res.ok) { closeModal('schedule-modal'); loadSchedules(); showToast('Schedule added'); }
  } catch (e) {
    closeModal('schedule-modal'); showToast('Schedule added (demo)');
  }
}
async function deleteSchedule(id) {
  if (!confirm('Delete this session?')) return;
  try {
    const res = await fetch(`${API}/api/schedules/${id}`, { method:'DELETE', credentials:'include' });
    if (res.ok) { loadSchedules(); showToast('Session deleted'); return; }
  } catch (e) {}
  document.getElementById(`session-${id}`)?.remove();
  showToast('Session deleted (demo)');
}

// ── UTILS ──────────────────────────────────────────
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function esc(str) { return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function fmtTime(t) { if(!t) return ''; const parts=t.split(':'); return `${parts[0]}:${parts[1]}`; }
function formatINR(n) {
  if (n >= 100000) return '₹' + (n/100000).toFixed(1) + 'L';
  if (n >= 1000) return '₹' + Math.round(n/1000) + 'K';
  return '₹' + n;
}
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}
async function sendReminder(paymentId) {

  try {

    const response = await fetch(
      `${API}/api/payments/${paymentId}/remind`,
      {
        method: 'POST',
        credentials: 'include'
      }
    );

    const data = await response.json();

    if (response.ok) {

      showToast('✅ Reminder Email Sent');

    } else {

      showToast(data.error || 'Failed to send reminder');
    }

  } catch (error) {

    console.error(error);

    showToast('Error sending reminder');
  }
}
// Allow Enter key on login
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('login-page').classList.contains('active')) doLogin();
});
