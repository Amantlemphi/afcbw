/* ============================================================
   AFCO BOTSWANA — ADMIN JS — Firebase Auth + Firestore
   ============================================================ */

import {
  loginUser, logoutUser, onAuthChange, resetPassword,
  getEvents, addEvent, updateEvent, deleteEvent,
  getRegistrations,
  getConfig, saveConfig,
  getGallery, addGalleryItem, deleteGalleryItem
} from './data.js';

let allEvents = [];

/* ---------- AUTH STATE ---------- */
onAuthChange(user => {
  if (user) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminApp').style.display = 'flex';
    initAdminApp();
  } else {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('adminApp').style.display = 'none';
  }
});

/* ---------- LOGIN ---------- */
window.doLogin = async function(e) {
  e.preventDefault();
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const btn      = e.target.querySelector('button[type="submit"]');
  const errEl    = document.getElementById('loginError');
  btn.disabled = true;
  btn.textContent = 'Signing in...';
  errEl.style.display = 'none';
  const result = await loginUser(email, password);
  if (!result.ok) {
    errEl.textContent = 'Incorrect email or password. Please try again.';
    errEl.style.display = 'block';
    btn.disabled = false;
    btn.textContent = 'Login →';
    document.getElementById('loginPassword').value = '';
  }
};

window.doForgotPassword = async function() {
  const email = document.getElementById('loginEmail').value.trim();
  if (!email) { showToast('Please enter your email address first.', 'error'); return; }
  const result = await resetPassword(email);
  showToast(result.ok ? '✓ Password reset email sent! Check your inbox.' : 'Could not send reset email. Check the address.', result.ok ? 'success' : 'error');
};

window.doLogout = async function() { await logoutUser(); };

/* ---------- APP INIT ---------- */
async function initAdminApp() {
  setupSidebarNav();
  updateClock();
  setInterval(updateClock, 60000);
  await Promise.all([loadDashboard(), loadEvents(), loadContent(), loadRegistrations(), loadGallery()]);
}

function updateClock() {
  const el = document.getElementById('adminDateTime');
  if (el) el.textContent = new Date().toLocaleString('en-BW', { weekday:'long', year:'numeric', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' });
}

/* ---------- SIDEBAR ---------- */
function setupSidebarNav() {
  document.querySelectorAll('.sidebar-link[data-tab]').forEach(link => {
    link.addEventListener('click', e => { e.preventDefault(); switchTab(link.dataset.tab); });
  });
}
window.switchTab = function(tabName) {
  document.querySelectorAll('.admin-tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.sidebar-link[data-tab]').forEach(l => l.classList.remove('active'));
  document.querySelectorAll('.mobile-tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tabName)?.classList.add('active');
  document.querySelector(`.sidebar-link[data-tab="${tabName}"]`)?.classList.add('active');
  document.querySelector(`.mobile-tab-btn[onclick="switchTab('${tabName}')"]`)?.classList.add('active');
  const titles = { dashboard:'Dashboard', events:'Events', content:'Site Content', registrations:'Registrations', gallery:'Gallery' };
  setEl('adminPageTitle', titles[tabName] || tabName);
};

/* ---------- DASHBOARD ---------- */
async function loadDashboard() {
  const [events, regs] = await Promise.all([getEvents(), getRegistrations()]);
  allEvents = events;
  setEl('statEvents', events.length);
  setEl('statRegistrations', regs.length);
  const recent = document.getElementById('dashRecentEvents');
  if (!recent) return;
  if (!events.length) { recent.innerHTML = '<p style="color:#aab0c0;font-size:.88rem;">No events yet.</p>'; return; }
  recent.innerHTML = events.slice(-3).reverse().map(ev => `
    <div class="admin-event-item">
      <div class="admin-event-item-title">${escHtml(ev.name)}</div>
      <div class="admin-event-item-meta">📅 ${formatDate(ev.date)} · 📍 ${escHtml(ev.location)}</div>
    </div>`).join('');
}

/* ---------- EVENTS ---------- */
async function loadEvents() {
  allEvents = await getEvents();
  renderAdminEventsList();
}
function renderAdminEventsList() {
  const list = document.getElementById('adminEventsList');
  if (!list) return;
  if (!allEvents.length) { list.innerHTML = '<p class="empty-state">No events yet. Add your first event above.</p>'; return; }
  list.innerHTML = allEvents.map(ev => `
    <div class="admin-event-item">
      <div class="admin-event-item-title">${escHtml(ev.name)}</div>
      <div class="admin-event-item-meta">📅 ${formatDate(ev.date)} at ${formatTime(ev.time)}<br>📍 ${escHtml(ev.location)}</div>
      <div class="admin-event-item-actions">
        <button class="btn-edit" onclick="editEvent('${ev.id}')">✏ Edit</button>
        <button class="btn-delete" onclick="deleteEventById('${ev.id}')">✕ Delete</button>
      </div>
    </div>`).join('');
}
window.saveEvent = async function() {
  const id = document.getElementById('editingEventId').value;
  const data = {
    name: document.getElementById('evtName').value.trim(),
    date: document.getElementById('evtDate').value,
    time: document.getElementById('evtTime').value,
    location: document.getElementById('evtLocation').value.trim(),
    description: document.getElementById('evtDesc').value.trim(),
    poster: document.getElementById('evtPoster').value.trim(),
  };
  if (!data.name || !data.date || !data.time || !data.location) { showToast('Please fill in all required fields.', 'error'); return; }
  const result = id ? await updateEvent(id, data) : await addEvent(data);
  if (result.ok) {
    showToast(id ? '✓ Event updated.' : '✓ Event added!', 'success');
    window.clearEventForm();
    await loadEvents(); await loadDashboard();
  } else showToast('Failed to save. Try again.', 'error');
};
window.editEvent = function(id) {
  const ev = allEvents.find(e => e.id === id);
  if (!ev) return;
  document.getElementById('editingEventId').value = ev.id;
  document.getElementById('evtName').value        = ev.name;
  document.getElementById('evtDate').value        = ev.date;
  document.getElementById('evtTime').value        = ev.time;
  document.getElementById('evtLocation').value    = ev.location;
  document.getElementById('evtDesc').value        = ev.description || '';
  document.getElementById('evtPoster').value      = ev.poster || '';
  setEl('eventFormTitle', 'Edit Event');
  document.getElementById('tab-events').scrollTo(0, 0);
};
window.deleteEventById = async function(id) {
  if (!confirm('Delete this event? This cannot be undone.')) return;
  const result = await deleteEvent(id);
  if (result.ok) { showToast('Event deleted.', 'success'); await loadEvents(); await loadDashboard(); }
  else showToast('Failed to delete. Try again.', 'error');
};
window.clearEventForm = function() {
  document.getElementById('editingEventId').value = '';
  ['evtName','evtDate','evtTime','evtLocation','evtDesc','evtPoster'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  setEl('eventFormTitle', 'Add New Event');
};

/* ---------- CONTENT ---------- */
async function loadContent() {
  const cfg = await getConfig();
  document.getElementById('cfgHeroTitle').value   = cfg.hero_title;
  document.getElementById('cfgWeeklyVerse').value = cfg.weekly_verse;
  document.getElementById('cfgAboutText').value   = cfg.about_text;
  document.getElementById('cfgEmail').value       = cfg.contact_email;
  document.getElementById('cfgPhone').value       = cfg.contact_phone;
}
window.saveContent = async function() {
  const result = await saveConfig({
    hero_title:    document.getElementById('cfgHeroTitle').value.trim(),
    weekly_verse:  document.getElementById('cfgWeeklyVerse').value.trim(),
    about_text:    document.getElementById('cfgAboutText').value.trim(),
    contact_email: document.getElementById('cfgEmail').value.trim(),
    contact_phone: document.getElementById('cfgPhone').value.trim(),
  });
  showToast(result.ok ? '✓ Content saved! Changes are now live.' : 'Failed to save. Try again.', result.ok ? 'success' : 'error');
};

/* ---------- REGISTRATIONS ---------- */
async function loadRegistrations() {
  const regs = await getRegistrations();
  const container = document.getElementById('registrationsTable');
  if (!container) return;
  if (!regs.length) { container.innerHTML = '<p class="empty-state">No registrations yet.</p>'; return; }
  container.innerHTML = `
    <table class="reg-table">
      <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Branch</th><th>Event</th><th>Date</th></tr></thead>
      <tbody>${regs.map(r => `
        <tr>
          <td>${escHtml(r.name)}</td><td>${escHtml(r.email)}</td><td>${escHtml(r.phone)}</td>
          <td>${escHtml(r.branch||'—')}</td><td>${escHtml(r.event_name)}</td>
          <td>${r.created ? new Date(r.created).toLocaleDateString('en-BW') : '—'}</td>
        </tr>`).join('')}
      </tbody>
    </table>`;
}
window.exportRegistrations = async function() {
  const regs = await getRegistrations();
  if (!regs.length) { showToast('No registrations to export.', 'error'); return; }
  const header = ['Name','Email','Phone','Branch','Event','Date'];
  const rows = regs.map(r => [r.name, r.email, r.phone, r.branch||'', r.event_name, r.created ? new Date(r.created).toLocaleDateString('en-BW') : '']);
  const csv = [header,...rows].map(row => row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type:'text/csv' }));
  a.download = `afco_registrations_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  showToast('✓ Exported as CSV.', 'success');
};

/* ---------- GALLERY ---------- */
async function loadGallery() { renderGalleryAdmin(await getGallery()); }
window.addGalleryPhoto = async function() {
  const url     = document.getElementById('galleryUrl').value.trim();
  const caption = document.getElementById('galleryCaption').value.trim();
  if (!url) { showToast('Please enter a photo URL.', 'error'); return; }
  const result = await addGalleryItem({ url, caption });
  if (result.ok) {
    document.getElementById('galleryUrl').value = '';
    document.getElementById('galleryCaption').value = '';
    showToast('✓ Photo added!', 'success');
    loadGallery();
  }
};
function renderGalleryAdmin(gallery) {
  const list = document.getElementById('galleryAdminList');
  if (!list) return;
  if (!gallery.length) { list.innerHTML = '<p class="empty-state">No photos yet.</p>'; return; }
  list.innerHTML = gallery.map(item => `
    <div class="gallery-admin-item">
      <img src="${item.url}" alt="${escHtml(item.caption)}" onerror="this.style.background='#eef1f7'">
      <div class="gallery-admin-item-info">
        <p>${escHtml(item.caption || 'Untitled')}</p>
        <span>${item.url.length > 50 ? item.url.slice(0,50)+'...' : item.url}</span>
      </div>
      <button onclick="removeGalleryPhoto('${item.id}')" style="padding:.4rem .8rem;font-size:.8rem;border:none;border-radius:5px;cursor:pointer;background:#fef2f2;color:#dc2626;font-weight:700;">✕</button>
    </div>`).join('');
}
window.removeGalleryPhoto = async function(id) {
  if (!confirm('Remove this photo?')) return;
  await deleteGalleryItem(id);
  showToast('Photo removed.', 'success');
  loadGallery();
};

/* ---------- UTILS ---------- */
function setEl(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function escHtml(str = '') { return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function formatDate(d) {
  if (!d) return '';
  try { return new Date(d + 'T00:00:00').toLocaleDateString('en-BW', { day:'numeric', month:'long', year:'numeric' }); }
  catch { return d; }
}
function formatTime(t) {
  if (!t) return '';
  try { const [h,m] = t.split(':'); const d = new Date(); d.setHours(+h,+m); return d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',hour12:true}); }
  catch { return t; }
}
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => t.classList.remove('show'), 4000);
}
