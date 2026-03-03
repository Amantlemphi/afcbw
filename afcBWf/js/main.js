/* ============================================================
   AFCO BOTSWANA — MAIN JS (index.html) — Firebase version
   ============================================================ */

import { getConfig, listenEvents, addRegistration } from './data.js';

let currentEventForReg = null;

/* ---------- INIT ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  await applyConfig();
  listenEvents(renderEvents);
  initNavScroll();
  initHamburger();
  initSecretAdminTriggers();
});

/* ---------- CONFIG ---------- */
async function applyConfig() {
  const cfg = await getConfig();
  setEl('weeklyVerse',  cfg.weekly_verse);
  setEl('heroTitle',    cfg.hero_title);
  setEl('aboutText',    cfg.about_text);
  setEl('contactEmail', cfg.contact_email);
  setEl('contactPhone', cfg.contact_phone);
}

/* ---------- EVENTS ---------- */
function renderEvents(events) {
  const grid  = document.getElementById('eventsGrid');
  const noMsg = document.getElementById('noEventsMsg');
  if (!grid) return;
  if (!events.length) {
    grid.innerHTML = '';
    noMsg.style.display = 'block';
    return;
  }
  noMsg.style.display = 'none';
  grid.innerHTML = events.map(ev => `
    <div class="event-card" onclick="openRegModal('${ev.id}','${escHtml(ev.name)}','${ev.date}','${ev.time}','${escHtml(ev.location)}')">
      <div class="event-card-date">📅 ${formatDate(ev.date)} · ${formatTime(ev.time)}</div>
      <h3>${escHtml(ev.name)}</h3>
      <div class="event-card-loc">📍 ${escHtml(ev.location)}</div>
      <p>${escHtml(ev.description || '')}</p>
      <button class="btn-primary" onclick="event.stopPropagation();openRegModal('${ev.id}','${escHtml(ev.name)}','${ev.date}','${ev.time}','${escHtml(ev.location)}')">Register / RSVP</button>
    </div>
  `).join('');
}

/* ---------- REGISTRATION MODAL ---------- */
window.openRegModal = function(id, name, date, time, location) {
  currentEventForReg = { id, name, date, time, location };
  const info = document.getElementById('modalEventInfo');
  if (info) info.innerHTML = `<strong>${escHtml(name)}</strong><br>📅 ${formatDate(date)} at ${formatTime(time)}<br>📍 ${escHtml(location)}`;
  document.getElementById('regModal').style.display = 'flex';
};

window.closeRegModal = function() {
  document.getElementById('regModal').style.display = 'none';
  document.getElementById('regForm').reset();
  currentEventForReg = null;
};

window.handleRegistration = async function(e) {
  e.preventDefault();
  if (!currentEventForReg) return;
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Submitting...';
  const result = await addRegistration({
    event_id:   currentEventForReg.id,
    event_name: currentEventForReg.name,
    name:       document.getElementById('regName').value.trim(),
    email:      document.getElementById('regEmail').value.trim(),
    phone:      document.getElementById('regPhone').value.trim(),
    branch:     document.getElementById('regBranch').value,
  });
  btn.disabled = false;
  btn.textContent = 'Confirm Registration';
  if (result.ok) { window.closeRegModal(); showToast('✓ Registration confirmed! We look forward to seeing you.', 'success'); }
  else showToast('Registration failed. Please try again.', 'error');
};

document.getElementById('regModal')?.addEventListener('click', function(e) {
  if (e.target === this) window.closeRegModal();
});

/* ---------- CONTACT FORM ---------- */
window.handleContactForm = function(e) {
  e.preventDefault();
  showToast('✓ Message received! We will get back to you soon.', 'success');
  e.target.reset();
};

/* ---------- SECRET ADMIN TRIGGERS ---------- */
function initSecretAdminTriggers() {
  let logoClicks = 0, logoTimer = null;
  const logo = document.querySelector('.nav-brand');
  if (logo) {
    logo.addEventListener('click', (e) => {
      e.preventDefault();
      logoClicks++;
      clearTimeout(logoTimer);
      if (logoClicks >= 5) { logoClicks = 0; goToAdmin(); return; }
      logoTimer = setTimeout(() => { logoClicks = 0; }, 3000);
    });
  }
  const SECRET_WORD = 'grace2024';
  let typedBuffer = '', keyTimer = null;
  document.addEventListener('keydown', (e) => {
    if (['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
    typedBuffer += e.key.toLowerCase();
    if (typedBuffer.length > SECRET_WORD.length) typedBuffer = typedBuffer.slice(-SECRET_WORD.length);
    clearTimeout(keyTimer);
    keyTimer = setTimeout(() => { typedBuffer = ''; }, 4000);
    if (typedBuffer === SECRET_WORD) { typedBuffer = ''; goToAdmin(); }
  });
}
function goToAdmin() {
  document.body.style.transition = 'opacity 0.3s';
  document.body.style.opacity = '0';
  setTimeout(() => { window.location.href = 'admin.html'; }, 300);
}

/* ---------- NAV ---------- */
function initNavScroll() {
  window.addEventListener('scroll', () => {
    document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 50);
  }, { passive: true });
}
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const links = document.getElementById('navLinks');
  if (!btn || !links) return;
  btn.addEventListener('click', () => links.classList.toggle('open'));
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
}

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
