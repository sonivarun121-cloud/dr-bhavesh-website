/* ============================================================
   Dr. Bhavesh Chaudhary — Patient Portal (client)
   ============================================================ */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var api = function (path, opts) {
    opts = opts || {};
    return fetch('/api/patient' + path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin'
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, data: j }; }); });
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  function fmtParts(d) { var dt = new Date(d + 'T00:00:00'); if (isNaN(dt)) return { d: '—', m: '' }; return { d: dt.getDate(), m: MON[dt.getMonth()] }; }
  function fmtLong(d) { var dt = new Date(d + 'T00:00:00'); if (isNaN(dt)) return esc(d); return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); }
  function initials(name) { var p = String(name || 'P').trim().split(/\s+/); return ((p[0] || 'P')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }

  var ME = null;

  /* ---------------- auth screen ---------------- */
  var authScreen = $('#authScreen'), dashScreen = $('#dashScreen');
  var loginForm = $('#loginForm'), regForm = $('#regForm');
  var tabLogin = $('#tabLogin'), tabReg = $('#tabReg');
  var authMsg = $('#authMsg'), authTitle = $('#authTitle'), authSub = $('#authSub'), authAlt = $('#authAlt'), altLink = $('#altLink');

  function showMsg(t) { authMsg.textContent = t; authMsg.classList.remove('hidden'); }
  function hideMsg() { authMsg.classList.add('hidden'); }

  function setMode(mode) {
    hideMsg();
    var reg = mode === 'register';
    tabLogin.classList.toggle('on', !reg);
    tabReg.classList.toggle('on', reg);
    loginForm.classList.toggle('hidden', reg);
    regForm.classList.toggle('hidden', !reg);
    authTitle.textContent = reg ? 'Create your account' : 'Welcome back';
    authSub.textContent = reg ? 'Join the portal to begin your care journey.' : 'Sign in to access your care dashboard.';
    authAlt.innerHTML = reg ? 'Already registered? <a id="altLink">Sign in</a>' : 'New patient? <a id="altLink">Create an account</a>';
    $('#altLink').addEventListener('click', function () { setMode(reg ? 'login' : 'register'); });
  }
  tabLogin.addEventListener('click', function () { setMode('login'); });
  tabReg.addEventListener('click', function () { setMode('register'); });
  altLink.addEventListener('click', function () { setMode('register'); });

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault(); hideMsg();
    var btn = loginForm.querySelector('button'); btn.disabled = true;
    var f = loginForm;
    api('/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } }).then(function (r) {
      btn.disabled = false;
      if (!r.ok) return showMsg(r.data.error || 'Unable to sign in.');
      ME = r.data; enterDash();
    }).catch(function () { btn.disabled = false; showMsg('Network error. Please try again.'); });
  });

  regForm.addEventListener('submit', function (e) {
    e.preventDefault(); hideMsg();
    var btn = regForm.querySelector('button'); btn.disabled = true;
    var f = regForm;
    api('/register', { method: 'POST', body: { name: f.name.value, email: f.email.value, phone: f.phone.value, password: f.password.value } }).then(function (r) {
      btn.disabled = false;
      if (!r.ok) return showMsg(r.data.error || 'Unable to create account.');
      ME = r.data; enterDash();
    }).catch(function () { btn.disabled = false; showMsg('Network error. Please try again.'); });
  });

  /* ---------------- dashboard ---------------- */
  var views = $('#views'), navMenu = $('#navMenu'), side = $('#side'), scrim = $('#scrim');
  var current = 'overview';

  function enterDash() {
    authScreen.classList.add('hidden');
    dashScreen.classList.remove('hidden');
    $('#whoName').textContent = ME.name || 'Patient';
    $('#whoMrn').textContent = 'MRN ' + (ME.mrn || '—');
    $('#whoAv').textContent = initials(ME.name);
    render();
  }

  navMenu.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-view]'); if (!a) return;
    current = a.getAttribute('data-view');
    [].forEach.call(navMenu.querySelectorAll('a'), function (x) { x.classList.toggle('on', x === a); });
    closeSide(); render();
  });

  $('#logoutBtn').addEventListener('click', function () {
    api('/logout', { method: 'POST' }).then(function () { location.reload(); });
  });

  $('#burger').addEventListener('click', function () { side.classList.add('open'); scrim.classList.add('on'); });
  scrim.addEventListener('click', closeSide);
  function closeSide() { side.classList.remove('open'); scrim.classList.remove('on'); }

  function refresh() { return api('/me').then(function (r) { if (r.ok) { ME = r.data; render(); } }); }

  function pillClass(s) { s = (s || '').toLowerCase(); if (s === 'confirmed') return 'conf'; if (s === 'completed') return 'done'; return 'req'; }

  function render() {
    if (current === 'overview') return renderOverview();
    if (current === 'appointments') return renderAppointments();
    if (current === 'reports') return renderReports();
    if (current === 'prescriptions') return renderPrescriptions();
    if (current === 'profile') return renderProfile();
  }

  function head(k, title) { return '<div class="topbar"><div class="hello"><div class="k">' + esc(k) + '</div><h1>' + esc(title) + '</h1></div></div>'; }

  function renderOverview() {
    var a = ME.appointments || [];
    var upcoming = a.filter(function (x) { return (x.status || '').toLowerCase() !== 'completed'; });
    var next = upcoming.slice().sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); })[0];
    var html = head('Welcome, ' + (String(ME.name || '').split(' ')[0] || 'there'), 'Your health dashboard');
    html += '<div class="stat-row">' +
      '<div class="stat"><div class="n">' + a.length + '</div><div class="l">Total appointments</div></div>' +
      '<div class="stat"><div class="n">' + (ME.reports || []).length + '</div><div class="l">Reports on file</div></div>' +
      '<div class="stat"><div class="n">' + (ME.prescriptions || []).length + '</div><div class="l">Active prescriptions</div></div>' +
      '</div>';
    html += '<div class="card"><div class="card-head"><h3>Next appointment</h3><button class="btn sm" data-go="appointments">Manage</button></div>';
    if (next) {
      var p = fmtParts(next.date);
      html += '<div class="appt"><div class="date"><div class="d">' + p.d + '</div><div class="m">' + p.m + '</div></div>' +
        '<div class="info"><div class="t">' + esc(next.mode || 'Consultation') + (next.time ? ' · ' + esc(next.time) : '') + '</div>' +
        '<div class="meta">' + fmtLong(next.date) + (next.reason ? ' — ' + esc(next.reason) : '') + '</div></div>' +
        '<span class="pill ' + pillClass(next.status) + '">' + esc(next.status || 'Requested') + '</span></div>';
    } else {
      html += '<div class="empty"><div class="ic">◷</div><p>No upcoming appointments. Book a consultation and it will appear here.</p><div style="margin-top:16px"><button class="btn" data-go="appointments">Book an appointment →</button></div></div>';
    }
    html += '</div>';
    html += '<div class="card"><h3>A note on your care</h3><p class="cdesc" style="margin-bottom:0">This portal keeps your appointments, reports and prescriptions in one secure place. Your clinical team will update your reports and prescriptions after each visit. For anything urgent, please call <b>+91 90000 00000</b>.</p></div>';
    views.innerHTML = '<div class="view">' + html + '</div>';
    bindGo();
  }

  function renderAppointments() {
    var a = (ME.appointments || []).slice();
    var html = head('Appointments', 'Your consultations');
    // book form
    html += '<div class="card"><h3>Book a new appointment</h3><p class="cdesc">Request a slot and our team will confirm it shortly.</p>' +
      '<div class="msg err hidden" id="apptMsg"></div>' +
      '<form id="apptForm">' +
        '<div class="row2">' +
          '<div class="field"><label>Preferred date</label><input type="date" name="date" required></div>' +
          '<div class="field"><label>Preferred time</label><input type="time" name="time"></div>' +
        '</div>' +
        '<div class="field"><label>Consultation type</label><select name="mode"><option>In-person</option><option>Online</option><option>Phone call</option></select></div>' +
        '<div class="field"><label>Reason for visit <span style="font-weight:400;color:var(--muted)">(optional)</span></label><textarea name="reason" placeholder="Briefly describe what you\u2019d like to discuss…"></textarea></div>' +
        '<button class="btn" type="submit">Request appointment →</button>' +
      '</form></div>';
    // list
    html += '<div class="card"><div class="card-head"><h3>Your appointments</h3></div>';
    if (a.length) {
      html += a.map(function (x) {
        var p = fmtParts(x.date);
        return '<div class="appt"><div class="date"><div class="d">' + p.d + '</div><div class="m">' + p.m + '</div></div>' +
          '<div class="info"><div class="t">' + esc(x.mode || 'Consultation') + (x.time ? ' · ' + esc(x.time) : '') + '</div>' +
          '<div class="meta">' + fmtLong(x.date) + (x.reason ? ' — ' + esc(x.reason) : '') + '</div></div>' +
          '<span class="pill ' + pillClass(x.status) + '">' + esc(x.status || 'Requested') + '</span>' +
          '<button class="x" data-cancel="' + esc(x.id) + '" title="Cancel">✕</button></div>';
      }).join('');
    } else {
      html += '<div class="empty"><div class="ic">◷</div><p>You have no appointments yet.</p></div>';
    }
    html += '</div>';
    views.innerHTML = '<div class="view">' + html + '</div>';

    var apptForm = $('#apptForm');
    apptForm.querySelector('input[name=date]').min = new Date().toISOString().slice(0, 10);
    apptForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('#apptMsg'); m.classList.add('hidden');
      var btn = apptForm.querySelector('button'); btn.disabled = true;
      api('/appointment', { method: 'POST', body: { date: apptForm.date.value, time: apptForm.time.value, mode: apptForm.mode.value, reason: apptForm.reason.value } }).then(function (r) {
        btn.disabled = false;
        if (!r.ok) { m.textContent = r.data.error || 'Could not book.'; m.classList.remove('hidden'); return; }
        ME = r.data; render();
      }).catch(function () { btn.disabled = false; m.textContent = 'Network error.'; m.classList.remove('hidden'); });
    });
    [].forEach.call(views.querySelectorAll('[data-cancel]'), function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Cancel this appointment?')) return;
        api('/appointment/' + b.getAttribute('data-cancel'), { method: 'DELETE' }).then(function (r) { if (r.ok) { ME = r.data; render(); } });
      });
    });
  }

  function renderReports() {
    var r = ME.reports || [];
    var html = head('Reports', 'Your medical reports');
    html += '<div class="card">';
    if (r.length) {
      html += r.map(function (x) {
        return '<div class="rec"><div class="ic">▤</div><div class="info"><div class="t">' + esc(x.title || 'Report') + '</div><div class="meta">' + esc(x.note || '') + (x.date ? ' · ' + fmtLong(x.date) : '') + '</div></div>' + (x.url ? '<a class="btn sm ghost" href="' + esc(x.url) + '" target="_blank">View</a>' : '') + '</div>';
      }).join('');
    } else {
      html += '<div class="empty"><div class="ic">▤</div><p>No reports have been uploaded yet. After your consultations, your clinical team will add lab results and reports here.</p></div>';
    }
    html += '</div>';
    views.innerHTML = '<div class="view">' + html + '</div>';
  }

  function renderPrescriptions() {
    var r = ME.prescriptions || [];
    var html = head('Prescriptions', 'Your prescriptions');
    html += '<div class="card">';
    if (r.length) {
      html += r.map(function (x) {
        return '<div class="rec"><div class="ic">℞</div><div class="info"><div class="t">' + esc(x.title || 'Prescription') + '</div><div class="meta">' + esc(x.note || '') + (x.date ? ' · ' + fmtLong(x.date) : '') + '</div></div></div>';
      }).join('');
    } else {
      html += '<div class="empty"><div class="ic">℞</div><p>No prescriptions on file yet. Your prescriptions from Dr. Bhavesh will appear here after your visits.</p></div>';
    }
    html += '</div>';
    views.innerHTML = '<div class="view">' + html + '</div>';
  }

  function renderProfile() {
    var html = head('Profile', 'Your details');
    html += '<div class="card"><h3>Personal information</h3><p class="cdesc">Keep your contact details up to date.</p>' +
      '<div class="msg ok hidden" id="profOk">Saved.</div>' +
      '<form id="profForm"><div class="pgrid">' +
        '<div class="field"><label>Full name</label><input type="text" name="name" value="' + esc(ME.name || '') + '" required></div>' +
        '<div class="field"><label>Phone</label><input type="tel" name="phone" value="' + esc(ME.phone || '') + '"></div>' +
        '<div class="field full"><label>Email <span style="font-weight:400;color:var(--muted)">(cannot be changed)</span></label><input type="email" value="' + esc(ME.email || '') + '" disabled></div>' +
        '<div class="field full"><label>Medical record number</label><input type="text" value="' + esc(ME.mrn || '') + '" disabled></div>' +
      '</div><button class="btn" type="submit">Save changes</button></form></div>';
    views.innerHTML = '<div class="view">' + html + '</div>';
    var pf = $('#profForm');
    pf.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = pf.querySelector('button'); btn.disabled = true;
      api('/profile', { method: 'PUT', body: { name: pf.name.value, phone: pf.phone.value } }).then(function (r) {
        btn.disabled = false;
        if (r.ok) { ME = r.data; $('#whoName').textContent = ME.name; $('#whoAv').textContent = initials(ME.name); var ok = $('#profOk'); ok.classList.remove('hidden'); setTimeout(function () { ok.classList.add('hidden'); }, 2200); }
      }).catch(function () { btn.disabled = false; });
    });
  }

  function bindGo() {
    [].forEach.call(views.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () {
        current = b.getAttribute('data-go');
        [].forEach.call(navMenu.querySelectorAll('a'), function (x) { x.classList.toggle('on', x.getAttribute('data-view') === current); });
        render();
      });
    });
  }

  /* ---------------- boot: check existing session ---------------- */
  setMode('login');
  api('/me').then(function (r) { if (r.ok) { ME = r.data; enterDash(); } });
})();
