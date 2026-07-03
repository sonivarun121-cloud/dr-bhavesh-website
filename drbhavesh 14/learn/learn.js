/* ============================================================
   THE REVERSAL ACADEMY — student platform (single-page app)
   Talks to the Node backend: /api/learn/*
   ============================================================ */
(function () {
  'use strict';
  var ME = null;
  var app = document.getElementById('app');

  /* ---------- helpers ---------- */
  function api(method, url, body) {
    return fetch(url, {
      method: method, cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var e = new Error(d.error || 'Something went wrong'); e.status = r.status; throw e; }
        return d;
      });
    });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function initials(name) { var p = String(name || 'S').trim().split(/\s+/); return ((p[0] || '')[0] || 'S').toUpperCase() + (p[1] ? p[1][0].toUpperCase() : ''); }
  function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function rich(text) {
    var lines = String(text || '').split(/\n/), html = '', inList = false;
    lines.forEach(function (ln) {
      if (/^##\s+/.test(ln)) { if (inList) { html += '</ul>'; inList = false; } html += '<h3>' + inline(ln.replace(/^##\s+/, '')) + '</h3>'; }
      else if (/^-\s+/.test(ln)) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + inline(ln.replace(/^-\s+/, '')) + '</li>'; }
      else if (ln.trim() === '') { if (inList) { html += '</ul>'; inList = false; } }
      else { if (inList) { html += '</ul>'; inList = false; } html += '<p>' + inline(ln) + '</p>'; }
    });
    if (inList) html += '</ul>';
    return html;
  }
  function courseById(id) { for (var i = 0; i < ME.courses.length; i++) if (ME.courses[i].id === id) return ME.courses[i]; return null; }
  function flatLessons(c) { var out = []; (c.modules || []).forEach(function (m) { (m.lessons || []).forEach(function (l) { out.push(l); }); }); return out; }
  function isDone(c, lid) { return (c.completed || []).indexOf(lid) > -1; }
  function progress(c) { var t = c.totalLessons || flatLessons(c).length; var d = (c.completed || []).length; return { done: d, total: t, pct: t ? Math.round(d / t * 100) : 0 }; }
  function toast(msg, ok) {
    var t = document.createElement('div'); t.className = 'toast' + (ok ? ' ok' : ''); t.textContent = msg;
    document.body.appendChild(t); requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 350); }, 2200);
  }
  function go(hash) { location.hash = hash; }

  /* ---------- video embed ---------- */
  function embed(url) {
    if (!url) return '<div class="ph"><div><div class="pbtn">\u25b6</div><p>Video lesson \u2014 available inside your programme</p></div></div>';
    var yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{6,})/);
    if (yt) return '<iframe src="https://www.youtube.com/embed/' + esc(yt[1]) + '" allowfullscreen allow="accelerometer;autoplay;encrypted-media;gyroscope;picture-in-picture"></iframe>';
    var vm = url.match(/vimeo\.com\/(\d+)/);
    if (vm) return '<iframe src="https://player.vimeo.com/video/' + esc(vm[1]) + '" allowfullscreen></iframe>';
    if (/\.mp4($|\?)/.test(url)) return '<video src="' + esc(url) + '" controls></video>';
    return '<div class="ph"><div><div class="pbtn">\u25b6</div><p><a href="' + esc(url) + '" target="_blank" style="color:var(--mint)">Open video \u2197</a></p></div></div>';
  }

  /* ---------- top bar ---------- */
  function topbar() {
    return '<header class="topbar">' +
      '<a class="home" href="#/"><span class="mark">VERDA</span><span class="tag">The Reversal Academy</span></a>' +
      '<div class="right"><div class="who"><div class="avatar">' + esc(initials(ME.name)) + '</div>' +
      '<div><div class="nm">' + esc(ME.name || 'Student') + '</div><div class="em">' + esc(ME.email) + '</div></div></div>' +
      '<button class="btn-ghost" id="logout">Sign out</button></div></header>';
  }
  function bindShell() {
    var lo = document.getElementById('logout');
    if (lo) lo.addEventListener('click', function () { api('POST', '/api/learn/logout').then(function () { ME = null; go(''); render(); }); });
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); go(el.getAttribute('data-nav')); });
    });
  }

  /* ============================================================
     LOGIN
     ============================================================ */
  function renderLogin(prefillEmail) {
    document.body.classList.remove('no-scroll');
    app.className = '';
    app.innerHTML =
      '<div class="auth">' +
        '<div class="auth-art">' +
          '<div class="auth-brand rise">VERDA</div>' +
          '<div class="auth-quote rise d1"><h1>Your reversal journey, <em>continued</em>.</h1>' +
            '<p>Welcome to your private learning space \u2014 every lesson, protocol and resource from Dr. Bhavesh Chaudhary, in one calm place.</p></div>' +
          '<div class="auth-meta rise d2">' +
            '<div class="m"><b>3,500+</b><span>Reversals guided</span></div>' +
            '<div class="m"><b>15,000+</b><span>Students worldwide</span></div>' +
            '<div class="m"><b>96%</b><span>Would recommend</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="auth-form-wrap"><div class="auth-card rise d1">' +
          '<div class="eyebrow">The Reversal Academy</div>' +
          '<h2>Welcome back</h2>' +
          '<p class="sub">Sign in with the email you purchased with and your access code.</p>' +
          '<div class="formerr" id="err"></div>' +
          '<div class="field"><label>Email address</label><input id="in_email" type="email" autocomplete="email" placeholder="you@email.com" value="' + esc(prefillEmail || '') + '"></div>' +
          '<div class="field"><label>Access code</label><input id="in_code" type="text" autocomplete="one-time-code" placeholder="e.g. 7K2P9M" style="letter-spacing:.2em;text-transform:uppercase"></div>' +
          '<button class="btn btn-solid block" id="signin">Enter the Academy <span class="arw">\u2192</span></button>' +
          '<p class="auth-note">Just bought a course? Your access code was shown on the confirmation screen and lets you back in anytime.<br>Lost it? <a href="../consultation.html">Contact the team</a> \u00b7 <a href="../index.html">Back to website</a></p>' +
        '</div></div>' +
      '</div>';
    var err = document.getElementById('err');
    function submit() {
      var email = document.getElementById('in_email').value.trim();
      var code = document.getElementById('in_code').value.trim();
      err.classList.remove('show');
      if (!email || !code) { err.textContent = 'Please enter your email and access code.'; err.classList.add('show'); return; }
      var btn = document.getElementById('signin'); btn.textContent = 'Signing in\u2026';
      api('POST', '/api/learn/login', { email: email, code: code })
        .then(function (d) { ME = d; go('/'); render(); })
        .catch(function (e) { err.textContent = e.message; err.classList.add('show'); btn.innerHTML = 'Enter the Academy <span class="arw">\u2192</span>'; });
    }
    document.getElementById('signin').addEventListener('click', submit);
    app.querySelectorAll('input').forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); }); });
  }

  /* ============================================================
     DASHBOARD
     ============================================================ */
  function renderDashboard() {
    document.body.classList.remove('no-scroll');
    app.className = '';
    var courses = ME.courses || [];
    var html = '<div class="shell">' + topbar() + '<div class="main">';
    var first = (ME.name || '').split(/\s+/)[0] || 'there';
    html += '<div class="greet rise"><div class="eyebrow">The Reversal Academy</div>' +
      '<h1>Welcome back, <em>' + esc(first) + '</em>.</h1>' +
      '<p>' + (courses.length ? 'Pick up where you left off, or explore a new module below.' : 'Your enrolled courses will appear here.') + '</p></div>';

    if (!courses.length) {
      html += '<div class="empty-state rise d1" style="margin-top:40px"><div class="ic">\u25c8</div><h3>No courses yet</h3>' +
        '<p>Once you enrol in a course it unlocks here instantly, with every lesson and resource inside.</p>' +
        '<a class="btn btn-solid" href="../academy.html">Browse courses <span class="arw">\u2192</span></a></div>';
    } else {
      // continue card = least-complete unfinished course, else first
      var active = courses.slice().sort(function (a, b) { return progress(a).pct - progress(b).pct; })[0];
      var ap = progress(active);
      html += '<div class="continue rise d1">' +
        '<div class="ct-body"><div class="ct-eyebrow">' + (ap.done ? 'Continue learning' : 'Start here') + '</div>' +
        '<h3>' + esc(active.title) + '</h3>' +
        '<p>' + esc(active.desc || '') + '</p>' +
        '<a class="btn btn-solid" data-nav="/course/' + esc(active.id) + '">' + (ap.done ? 'Resume course' : 'Begin course') + ' <span class="arw">\u2192</span></a></div>' +
        '<div class="ct-side"><div class="ring" style="--p:' + ap.pct + '"><div class="inner"><div><div class="pct">' + ap.pct + '%</div><div class="lab">Complete</div></div></div></div></div>' +
        '</div>';

      html += '<div class="section-h"><h2>My courses</h2><span class="count">' + courses.length + ' enrolled</span></div><div class="grid">';
      courses.forEach(function (c, i) {
        var p = progress(c);
        html += '<div class="ccard tone-' + esc(c.tone || 'plain') + ' rise d' + Math.min(i + 1, 4) + '" data-nav="/course/' + esc(c.id) + '">' +
          '<div class="cc-top"><span class="cc-cat">' + esc(c.audience || 'Course') + '</span>' +
          '<h3>' + esc(c.title) + '</h3><div class="cc-desc">' + esc(c.desc || '') + '</div></div>' +
          '<div class="cc-prog"><div class="pl"><span>' + p.done + ' / ' + p.total + ' lessons</span><span>' + p.pct + '%</span></div><div class="bar"><i style="width:' + p.pct + '%"></i></div></div>' +
          '<div class="cc-foot"><span class="cc-meta">' + esc(c.meta || '') + '</span><span class="go">' + (p.done ? 'Resume' : 'Start') + ' <span class="arw">\u2192</span></span></div>' +
          '</div>';
      });
      html += '</div>';
    }
    html += '</div></div>';
    app.innerHTML = html;
    bindShell();
  }

  /* ============================================================
     COURSE OVERVIEW
     ============================================================ */
  function renderCourse(id) {
    var c = courseById(id);
    if (!c) { go('/'); return renderDashboard(); }
    document.body.classList.remove('no-scroll');
    app.className = '';
    var p = progress(c);
    var lessonCount = p.total, modCount = (c.modules || []).length;
    var html = '<div class="shell">' + topbar() + '<div class="main">';
    html += '<div class="crumbs rise"><a data-nav="/">My courses</a><span class="sep">/</span><span>' + esc(c.title) + '</span></div>';
    html += '<div class="course-hero rise d1"><div class="cat">' + esc(c.audience || 'Course') + '</div>' +
      '<h1>' + esc(c.title) + '</h1><p>' + esc(c.desc || '') + '</p>' +
      '<div class="ch-stats">' +
        '<div class="s"><b>' + modCount + '</b><span>Modules</span></div>' +
        '<div class="s"><b>' + lessonCount + '</b><span>Lessons</span></div>' +
        '<div class="s"><b>' + p.pct + '%</b><span>Complete</span></div>' +
      '</div>' +
      '<div class="ch-bar"><div class="pl" style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--faint);margin-bottom:7px"><span>Progress</span><span>' + p.done + ' / ' + p.total + '</span></div><div class="bar"><i style="width:' + p.pct + '%"></i></div></div>';
    var firstUnfinished = null;
    flatLessons(c).some(function (l) { if (!isDone(c, l.id)) { firstUnfinished = l; return true; } return false; });
    var target = firstUnfinished || flatLessons(c)[0];
    if (target) html += '<div style="margin-top:24px"><a class="btn btn-solid" data-nav="/course/' + esc(c.id) + '/' + esc(target.id) + '">' + (p.done ? 'Resume \u2014 ' : 'Start \u2014 ') + esc(target.title) + ' <span class="arw">\u2192</span></a></div>';
    html += '</div>';

    html += '<div class="curriculum">';
    (c.modules || []).forEach(function (m, mi) {
      var mlDone = (m.lessons || []).filter(function (l) { return isDone(c, l.id); }).length;
      html += '<div class="module rise d' + Math.min(mi + 1, 4) + '"><div class="mhead"><span class="mnum">' + (mi + 1) + '</span><h3>' + esc(m.title) + '</h3><span class="mc">' + mlDone + ' / ' + (m.lessons || []).length + '</span></div>';
      (m.lessons || []).forEach(function (l) {
        html += '<div class="lesson' + (isDone(c, l.id) ? ' done' : '') + '" data-nav="/course/' + esc(c.id) + '/' + esc(l.id) + '">' +
          '<div class="tick">\u2713</div>' +
          '<div class="lt"><div class="nm">' + esc(l.title) + '</div><div class="mt">' + (l.type === 'video' ? '<span class="badge">Video</span>' : '<span class="badge">Lesson</span>') + (l.duration ? '<span>' + esc(l.duration) + '</span>' : '') + '</div></div>' +
          '<span class="play">' + (l.type === 'video' ? '\u25b6' : '\u2192') + '</span></div>';
      });
      html += '</div>';
    });
    if (!(c.modules || []).length) html += '<div class="empty-state"><div class="ic">\u25c8</div><h3>Lessons coming soon</h3><p>This course\u2019s lessons are being prepared and will appear here shortly.</p></div>';
    html += '</div></div></div>';
    app.innerHTML = html;
    bindShell();
  }

  /* ============================================================
     LESSON PLAYER
     ============================================================ */
  function renderLesson(cid, lid) {
    var c = courseById(cid);
    if (!c) { go('/'); return renderDashboard(); }
    var flat = flatLessons(c);
    var idx = -1; flat.forEach(function (l, i) { if (l.id === lid) idx = i; });
    if (idx === -1) { go('/course/' + cid); return renderCourse(cid); }
    var lesson = flat[idx], prev = flat[idx - 1], next = flat[idx + 1];
    var p = progress(c);
    document.body.classList.remove('no-scroll');
    app.className = '';

    // sidebar
    var side = '<aside class="side"><div class="sh"><div class="nm">' + esc(c.title) + '</div><div class="pr">' + p.done + ' of ' + p.total + ' complete \u00b7 ' + p.pct + '%</div><div class="bar" style="margin-top:10px"><i style="width:' + p.pct + '%"></i></div></div><div class="slist">';
    (c.modules || []).forEach(function (m, mi) {
      side += '<div class="smod">' + (mi + 1) + ' \u00b7 ' + esc(m.title) + '</div>';
      (m.lessons || []).forEach(function (l) {
        side += '<div class="sles' + (l.id === lid ? ' active' : '') + (isDone(c, l.id) ? ' done' : '') + '" data-nav="/course/' + esc(c.id) + '/' + esc(l.id) + '"><span class="d">\u2713</span><span>' + esc(l.title) + '</span></div>';
      });
    });
    side += '</div></aside>';

    var done = isDone(c, lid);
    var media = '<div class="media">' + (lesson.type === 'video' || lesson.videoUrl ? embed(lesson.videoUrl) : '') + '</div>';
    if (lesson.type !== 'video' && !lesson.videoUrl) media = '';
    var body = '<main class="lesson-main"><div class="crumbs rise"><a data-nav="/">My courses</a><span class="sep">/</span><a data-nav="/course/' + esc(c.id) + '">' + esc(c.title) + '</a><span class="sep">/</span><span>Lesson</span></div>' +
      '<div class="lh rise d1"><div class="cat">' + (lesson.type === 'video' ? 'Video lesson' : 'Lesson') + '</div><h1>' + esc(lesson.title) + '</h1>' +
      '<div class="meta">' + (lesson.duration ? '<span>' + esc(lesson.duration) + '</span>' : '') + '<span>Lesson ' + (idx + 1) + ' of ' + flat.length + '</span></div></div>' +
      media +
      '<div class="prose rise d2">' + rich(lesson.body) + '</div>' +
      '<div class="lesson-foot">' +
        '<button class="btn ' + (done ? 'btn-line' : 'btn-solid') + '" id="markBtn">' + (done ? '\u2713 Completed' : 'Mark as complete') + '</button>' +
        '<div class="lesson-nav">' +
          (prev ? '<button class="btn btn-line" data-nav="/course/' + esc(c.id) + '/' + esc(prev.id) + '">\u2190 Previous</button>' : '') +
          (next ? '<button class="btn btn-line" data-nav="/course/' + esc(c.id) + '/' + esc(next.id) + '">Next <span class="arw">\u2192</span></button>' : '<button class="btn btn-line" data-nav="/course/' + esc(c.id) + '">Finish \u00b7 back to course</button>') +
        '</div>' +
      '</div></main>';

    app.innerHTML = '<div class="shell">' + topbar() + '<div class="main"><div class="player">' + side + body + '</div></div></div>';
    bindShell();
    var mk = document.getElementById('markBtn');
    mk.addEventListener('click', function () {
      var nowDone = !isDone(c, lid);
      mk.disabled = true;
      api('POST', '/api/learn/progress', { courseId: c.id, lessonId: lid, done: nowDone })
        .then(function (d) {
          c.completed = d.completed || [];
          toast(nowDone ? 'Lesson complete \u2014 well done' : 'Marked as not complete', nowDone);
          if (nowDone && next) { go('/course/' + c.id + '/' + next.id); render(); }
          else { render(); }
        })
        .catch(function (e) { mk.disabled = false; toast(e.message); });
    });
  }

  /* ============================================================
     ROUTER
     ============================================================ */
  function render() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!ME) { renderLogin(); return; }
    var m;
    if ((m = h.match(/^\/course\/([^\/]+)\/([^\/]+)$/))) return renderLesson(decodeURIComponent(m[1]), decodeURIComponent(m[2]));
    if ((m = h.match(/^\/course\/([^\/]+)$/))) return renderCourse(decodeURIComponent(m[1]));
    return renderDashboard();
  }
  window.addEventListener('hashchange', render);

  /* ---------- boot ---------- */
  api('GET', '/api/learn/me')
    .then(function (d) { ME = d; render(); })
    .catch(function () { ME = null; renderLogin(); });
})();
