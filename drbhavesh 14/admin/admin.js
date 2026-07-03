/* ============================================================
   VERDA — ADMIN PANEL
   Talks to the Node backend (server.js) over /api/*.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- api helper ---------- */
  function api(method, url, body) {
    return fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json', 'X-CMS-Auth': '1' },
      credentials: 'same-origin',
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) throw new Error(data.error || ('Request failed (' + r.status + ')'));
        return data;
      });
    });
  }

  /* ---------- toast ---------- */
  var toastEl, toastTimer;
  function toast(msg, bad) {
    toastEl = toastEl || $('#toast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.className = 'toast' + (bad ? ' bad' : '');
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  /* ---------- auth / boot ---------- */
  var loginSec = $('#login'), appSec = $('#app');
  function showApp() { loginSec.hidden = true; appSec.hidden = false; loadContent(); }
  function showLogin() { appSec.hidden = true; loginSec.hidden = false; }

  api('GET', '/api/me').then(function (d) { if (d.user) showApp(); else showLogin(); }).catch(showLogin);

  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('#loginErr'); err.hidden = true;
    api('POST', '/api/login', { username: $('#u').value, password: $('#p').value })
      .then(function () { $('#p').value = ''; showApp(); })
      .catch(function (ex) { err.textContent = ex.message; err.hidden = false; });
  });

  $('#logout').addEventListener('click', function () {
    api('POST', '/api/logout').then(showLogin).catch(showLogin);
  });

  /* ---------- tabs ---------- */
  $$('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      $$('.tab').forEach(function (x) { x.classList.remove('active'); });
      t.classList.add('active');
      var name = t.getAttribute('data-tab');
      $$('.panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== name; });
      if (name === 'payments') loadPayment();
      if (name === 'enrollments') loadEnroll();
      if (name === 'students') loadStudents();
    });
  });

  /* ---------- state ---------- */
  var content = { hero: {}, stats: [], courses: [] };

  function loadContent() {
    api('GET', '/api/admin/content').then(function (d) {
      content = d;
      renderHero(); renderStats(); renderCourses();
    }).catch(function (ex) { toast(ex.message, true); if (/sign/i.test(ex.message)) showLogin(); });
  }

  /* ---------- metric row builder ---------- */
  function metricRow(item, opts) {
    opts = opts || {};
    var row = document.createElement('div');
    row.className = 'mrow';
    row.innerHTML =
      '<div><span class="lab-sm">Value</span><input class="mv" type="text" value=""></div>' +
      '<div><span class="lab-sm">Label</span><input class="ml" type="text" value=""></div>' +
      (opts.removable ? '<button class="x" title="Remove">✕</button>' : '<span></span>');
    $('.mv', row).value = item.value || '';
    $('.ml', row).value = item.label || '';
    if (opts.removable) $('.x', row).addEventListener('click', function () { row.remove(); });
    return row;
  }
  function collectMetrics(container) {
    return $$('.mrow', container).map(function (r) {
      return { value: $('.mv', r).value.trim(), label: $('.ml', r).value.trim() };
    }).filter(function (m) { return m.value || m.label; });
  }

  /* ---------- HERO ---------- */
  function renderHero() {
    var h = content.hero || {};
    $('#h_eyebrow').value = h.eyebrow || '';
    $('#h_title1').value = h.titleLine1 || '';
    $('#h_title2').value = h.titleLine2 || '';
    $('#h_roles').value = (h.roles || []).join(', ');
    $('#h_lead').value = h.lead || '';
    $('#h_cta1').value = h.cta1 || '';
    $('#h_cta2').value = h.cta2 || '';
    var box = $('#h_meta'); box.innerHTML = '';
    (h.meta || []).forEach(function (m) { box.appendChild(metricRow(m, { removable: false })); });
  }
  $('#saveHero').addEventListener('click', function () {
    var payload = {
      eyebrow: $('#h_eyebrow').value, titleLine1: $('#h_title1').value, titleLine2: $('#h_title2').value,
      lead: $('#h_lead').value, cta1: $('#h_cta1').value, cta2: $('#h_cta2').value,
      roles: $('#h_roles').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean),
      meta: collectMetrics($('#h_meta'))
    };
    api('PUT', '/api/admin/hero', payload).then(function (d) { content.hero = d; toast('Hero saved'); })
      .catch(function (ex) { toast(ex.message, true); });
  });

  /* ---------- STATS ---------- */
  function renderStats() {
    var box = $('#statRows'); box.innerHTML = '';
    (content.stats || []).forEach(function (s) { box.appendChild(metricRow(s, { removable: true })); });
  }
  $('#addStat').addEventListener('click', function () {
    $('#statRows').appendChild(metricRow({ value: '', label: '' }, { removable: true }));
  });
  $('#saveStats').addEventListener('click', function () {
    api('PUT', '/api/admin/stats', { stats: collectMetrics($('#statRows')) })
      .then(function (d) { content.stats = d; toast('Stats saved'); })
      .catch(function (ex) { toast(ex.message, true); });
  });

  /* ---------- COURSES ---------- */
  function inr(n) { return '\u20b9 ' + Number(n || 0).toLocaleString('en-IN'); }
  function renderCourses() {
    var list = $('#courseList'); list.innerHTML = '';
    (content.courses || []).forEach(function (c) {
      var el = document.createElement('div');
      el.className = 'ccard-admin';
      el.innerHTML =
        '<div class="top"><span class="aud ' + (c.tone || '') + '"></span><span class="px"></span></div>' +
        '<div class="meta"></div><h3></h3><p></p><span class="edit">Edit →</span>';
      $('.aud', el).textContent = c.audience || '—';
      $('.px', el).textContent = inr(c.price);
      $('.meta', el).textContent = c.meta || '';
      $('h3', el).textContent = c.title || '';
      $('p', el).textContent = c.desc || '';
      el.addEventListener('click', function () { openCourse(c); });
      list.appendChild(el);
    });
  }

  /* ---------- course modal ---------- */
  var modal = $('#courseModal'), editingId = null;
  function openCourse(c) {
    editingId = c ? c.id : null;
    $('#courseModalTitle').textContent = c ? 'Edit course' : 'Add course';
    $('#c_title').value = c ? c.title : '';
    $('#c_audience').value = c ? c.audience : '';
    $('#c_tone').value = c ? (c.tone || '') : '';
    $('#c_meta').value = c ? c.meta : '';
    $('#c_desc').value = c ? c.desc : '';
    $('#c_price').value = c ? c.price : '';
    $('#c_id').value = c ? c.id : '';
    $('#c_id').disabled = !!c;
    $('#c_redirect').value = c ? (c.redirectUrl || '') : '';
    $('#courseErr').hidden = true;
    $('#courseDelete').hidden = !c;
    $('#courseCurriculum').hidden = !c;
    modal.hidden = false;
  }
  function closeCourse() { modal.hidden = true; editingId = null; }
  $('#addCourse').addEventListener('click', function () { openCourse(null); });
  $('#courseClose').addEventListener('click', closeCourse);
  $('#courseCancel').addEventListener('click', closeCourse);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeCourse(); });

  $('#courseSave').addEventListener('click', function () {
    var payload = {
      title: $('#c_title').value.trim(), audience: $('#c_audience').value.trim(),
      tone: $('#c_tone').value, meta: $('#c_meta').value.trim(), desc: $('#c_desc').value.trim(),
      price: Number($('#c_price').value) || 0, id: $('#c_id').value.trim(),
      redirectUrl: $('#c_redirect').value.trim()
    };
    var err = $('#courseErr'); err.hidden = true;
    if (!payload.title) { err.textContent = 'Please enter a title.'; err.hidden = false; return; }
    var req = editingId
      ? api('PUT', '/api/admin/courses/' + encodeURIComponent(editingId), payload)
      : api('POST', '/api/admin/courses', payload);
    req.then(function () { closeCourse(); toast('Course saved'); loadContent(); })
      .catch(function (ex) { err.textContent = ex.message; err.hidden = false; });
  });
  $('#courseDelete').addEventListener('click', function () {
    if (!editingId) return;
    if (!confirm('Delete this course? This cannot be undone.')) return;
    api('DELETE', '/api/admin/courses/' + encodeURIComponent(editingId))
      .then(function () { closeCourse(); toast('Course deleted'); loadContent(); })
      .catch(function (ex) { toast(ex.message, true); });
  });

  /* ---------- CURRICULUM EDITOR ---------- */
  var currModal = $('#currModal'), currCourseId = null;
  function lessonRow(l) {
    l = l || {};
    var row = document.createElement('div');
    row.className = 'lrow';
    row.innerHTML =
      '<div class="lrow-head"><input class="l-title" type="text" placeholder="Lesson title"><select class="l-type"><option value="text">Text</option><option value="video">Video</option></select><input class="l-dur" type="text" placeholder="e.g. 8 min"><button class="x l-del" title="Remove lesson">\u2715</button></div>' +
      '<input class="l-video" type="url" placeholder="Video URL (YouTube / Vimeo / mp4) \u2014 for video lessons">' +
      '<textarea class="l-body" rows="3" placeholder="Lesson notes / written content"></textarea>';
    $('.l-title', row).value = l.title || '';
    $('.l-type', row).value = l.type === 'video' ? 'video' : 'text';
    $('.l-dur', row).value = l.duration || '';
    $('.l-video', row).value = l.videoUrl || '';
    $('.l-body', row).value = l.body || '';
    row.dataset.id = l.id || '';
    $('.l-del', row).addEventListener('click', function () { row.remove(); });
    return row;
  }
  function moduleRow(m) {
    m = m || {};
    var row = document.createElement('div');
    row.className = 'mod';
    row.innerHTML =
      '<div class="mod-head"><input class="mod-title" type="text" placeholder="Module title"><button class="btn ghost sm mod-del">Remove module</button></div>' +
      '<div class="lessons"></div>' +
      '<button class="btn ghost sm add-lesson">+ Add lesson</button>';
    $('.mod-title', row).value = m.title || '';
    var lessons = $('.lessons', row);
    (m.lessons || []).forEach(function (l) { lessons.appendChild(lessonRow(l)); });
    $('.add-lesson', row).addEventListener('click', function () { lessons.appendChild(lessonRow({})); });
    $('.mod-del', row).addEventListener('click', function () { if (confirm('Remove this module and its lessons?')) row.remove(); });
    return row;
  }
  function openCurriculum() {
    if (!editingId) return;
    var c = (content.courses || []).find(function (x) { return x.id === editingId; });
    if (!c) return;
    currCourseId = editingId;
    $('#currCourseName').textContent = '\u2014 ' + (c.title || '');
    var box = $('#currModules'); box.innerHTML = '';
    (c.modules || []).forEach(function (m) { box.appendChild(moduleRow(m)); });
    if (!(c.modules || []).length) box.appendChild(moduleRow({ title: 'Module 1', lessons: [] }));
    $('#currErr').hidden = true;
    currModal.hidden = false;
  }
  function closeCurriculum() { currModal.hidden = true; currCourseId = null; }
  function collectCurriculum() {
    return $$('.mod', $('#currModules')).map(function (mr) {
      return {
        title: $('.mod-title', mr).value.trim() || 'Module',
        lessons: $$('.lrow', mr).map(function (lr) {
          return {
            id: lr.dataset.id || '',
            title: $('.l-title', lr).value.trim() || 'Lesson',
            type: $('.l-type', lr).value,
            duration: $('.l-dur', lr).value.trim(),
            videoUrl: $('.l-video', lr).value.trim(),
            body: $('.l-body', lr).value
          };
        })
      };
    });
  }
  $('#courseCurriculum').addEventListener('click', openCurriculum);
  $('#addModule').addEventListener('click', function () { $('#currModules').appendChild(moduleRow({ title: '', lessons: [] })); });
  $('#currClose').addEventListener('click', closeCurriculum);
  $('#currCancel').addEventListener('click', closeCurriculum);
  currModal.addEventListener('click', function (e) { if (e.target === currModal) closeCurriculum(); });
  $('#currSave').addEventListener('click', function () {
    if (!currCourseId) return;
    var err = $('#currErr'); err.hidden = true;
    api('PUT', '/api/admin/courses/' + encodeURIComponent(currCourseId), { modules: collectCurriculum() })
      .then(function () { closeCurriculum(); toast('Curriculum saved'); loadContent(); })
      .catch(function (ex) { err.textContent = ex.message; err.hidden = false; });
  });

  /* ---------- STUDENTS ---------- */
  function loadStudents() {
    var sel = $('#g_course');
    if (sel) { sel.innerHTML = (content.courses || []).map(function (c) { return '<option value="' + escp(c.id) + '">' + escp(c.title) + '</option>'; }).join(''); }
    api('GET', '/api/admin/students').then(function (d) { renderStudents(d.students || []); })
      .catch(function (ex) { toast(ex.message, true); });
  }
  function renderStudents(list) {
    var wrap = $('#studentWrap');
    if (!list.length) { wrap.innerHTML = '<p class="empty">No students yet. They\u2019re added automatically after a verified payment, or you can grant access manually above.</p>'; return; }
    var rows = list.map(function (s) {
      return '<tr><td><b>' + escp(s.name || '\u2014') + '</b><br><span class="dim">' + escp(s.email) + '</span></td>' +
        '<td><code class="codepill">' + escp(s.code) + '</code></td>' +
        '<td>' + (s.courses && s.courses.length ? s.courses.map(escp).join('<br>') : '<span class="dim">\u2014</span>') + '</td>' +
        '<td><span class="dim">' + fmtDate(s.createdAt) + '</span></td>' +
        '<td><button class="x" data-delstu="' + escp(s.id) + '" title="Remove student">\u2715</button></td></tr>';
    }).join('');
    wrap.innerHTML = '<div class="etable-wrap"><table class="etable"><thead><tr><th>Student</th><th>Access code</th><th>Courses</th><th>Added</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    $$('[data-delstu]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Remove this student and their access?')) return;
        api('DELETE', '/api/admin/students/' + encodeURIComponent(b.getAttribute('data-delstu'))).then(loadStudents).catch(function (ex) { toast(ex.message, true); });
      });
    });
  }
  $('#reloadStudents').addEventListener('click', loadStudents);
  $('#grantBtn').addEventListener('click', function () {
    var err = $('#grantErr'); err.hidden = true;
    var payload = { name: $('#g_name').value.trim(), email: $('#g_email').value.trim(), courseId: $('#g_course').value };
    if (!/.+@.+\..+/.test(payload.email)) { err.textContent = 'Please enter a valid email.'; err.hidden = false; return; }
    api('POST', '/api/admin/students/grant', payload).then(function (s) {
      $('#g_name').value = ''; $('#g_email').value = '';
      toast('Access granted \u2014 code ' + s.code);
      loadStudents();
    }).catch(function (ex) { err.textContent = ex.message; err.hidden = false; });
  });

  /* ---------- ACCOUNT ---------- */
  $('#savePw').addEventListener('click', function () {
    var cur = $('#pw_cur').value, nw = $('#pw_new').value, conf = $('#pw_conf').value;
    if (nw !== conf) { toast('New passwords do not match', true); return; }
    api('POST', '/api/admin/password', { current: cur, next: nw })
      .then(function () { $('#pw_cur').value = $('#pw_new').value = $('#pw_conf').value = ''; toast('Password updated'); })
      .catch(function (ex) { toast(ex.message, true); });
  });
  $('#resetContent').addEventListener('click', function () {
    if (!confirm('Reset ALL content back to the original built-in values?')) return;
    api('POST', '/api/admin/reset').then(function (d) { content = d; renderHero(); renderStats(); renderCourses(); toast('Content reset to defaults'); })
      .catch(function (ex) { toast(ex.message, true); });
  });

  /* ---------- PAYMENTS ---------- */
  function loadPayment() {
    api('GET', '/api/admin/payment').then(function (p) {
      $('#pay_key').value = p.keyId || '';
      $('#pay_biz').value = p.businessName || '';
      $('#pay_enabled').checked = !!p.enabled;
      $('#pay_demo').checked = !!p.demoMode;
      $('#pay_secret').value = '';
      $('#pay_secret').placeholder = p.hasSecret ? '\u2022\u2022\u2022\u2022 saved \u2014 type to replace' : 'enter your key secret';
      payStatus(p);
    }).catch(function (ex) { toast(ex.message, true); });
  }
  function payStatus(p) {
    var live = p.enabled && p.keyId && p.hasSecret;
    $('#pay_status').className = 'status ' + (live ? 'on' : (p.demoMode ? 'on' : 'off'));
    $('#pay_status').innerHTML = live
      ? '<b>\u25cf Live</b> \u2014 your site is accepting real payments.'
      : (p.demoMode
        ? '<b>\u25cf Demo mode</b> \u2014 enrollments work end-to-end with no real charge. Perfect for showcasing. Add keys + go live when ready.'
        : '<b>\u25cf Not live yet</b> \u2014 add your Key ID + Secret and tick \u201cAccept live payments\u201d, or turn on Demo mode.');
  }
  $('#savePay').addEventListener('click', function () {
    var payload = { keyId: $('#pay_key').value.trim(), businessName: $('#pay_biz').value.trim(), enabled: $('#pay_enabled').checked, demoMode: $('#pay_demo').checked };
    var sec = $('#pay_secret').value;
    if (sec) payload.keySecret = sec;
    api('PUT', '/api/admin/payment', payload).then(function (p) {
      $('#pay_secret').value = '';
      $('#pay_secret').placeholder = p.hasSecret ? '\u2022\u2022\u2022\u2022 saved \u2014 type to replace' : 'enter your key secret';
      payStatus(p);
      toast('Payment settings saved');
    }).catch(function (ex) { toast(ex.message, true); });
  });

  /* ---------- ENROLLMENTS ---------- */
  function escp(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmtDate(s) { try { return new Date(s).toLocaleString('en-IN'); } catch (e) { return s; } }
  function loadEnroll() {
    api('GET', '/api/admin/enrollments').then(function (d) { renderEnroll(d.enrollments || []); })
      .catch(function (ex) { toast(ex.message, true); });
  }
  function renderEnroll(list) {
    var wrap = $('#enrollWrap');
    if (!list.length) { wrap.innerHTML = '<p class="empty">No purchases yet. They\u2019ll appear here automatically after a verified payment.</p>'; return; }
    var rows = list.map(function (e) {
      return '<tr><td>' + fmtDate(e.date) + '</td>' +
        '<td><b>' + escp(e.name) + '</b><br><span class="dim">' + escp(e.email) + (e.phone ? ' \u00b7 ' + escp(e.phone) : '') + '</span></td>' +
        '<td>' + escp(e.courseName) + '</td>' +
        '<td>' + (e.amount != null ? ('\u20b9 ' + Number(e.amount).toLocaleString('en-IN')) : '\u2014') + '</td>' +
        '<td><span class="dim">' + escp(e.paymentId) + '</span></td>' +
        '<td><button class="x" data-del="' + escp(e.id) + '" title="Remove record">\u2715</button></td></tr>';
    }).join('');
    wrap.innerHTML = '<div class="etable-wrap"><table class="etable"><thead><tr><th>Date</th><th>Student</th><th>Course</th><th>Amount</th><th>Payment ID</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    $$('[data-del]', wrap).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Remove this enrollment record?')) return;
        api('DELETE', '/api/admin/enrollments/' + encodeURIComponent(b.getAttribute('data-del'))).then(loadEnroll).catch(function (ex) { toast(ex.message, true); });
      });
    });
  }
  $('#reloadEnroll').addEventListener('click', loadEnroll);
})();
