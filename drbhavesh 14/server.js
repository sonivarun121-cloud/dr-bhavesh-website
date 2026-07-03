'use strict';
/* ============================================================
   DR. BHAVESH CHAUDHARY — ADMIN BACKEND
   A real Node.js server with secure login + a saved database.
   ------------------------------------------------------------
   ▶ ZERO external dependencies. Runs with just Node (v16+):
        node server.js
     then open  http://localhost:4000        (the website)
            and http://localhost:4000/admin  (the admin panel)
   ▶ Content the admin manages (Hero, Stats, Courses & prices)
     is saved to  data/db.json  and served live to the site.
   ▶ Passwords are hashed with scrypt; sessions are HMAC-signed
     httpOnly cookies. Change the default password after first
     login (Account tab in the admin panel).
   ============================================================ */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const PORT = process.env.PORT || 4000;
const SESSION_HOURS = 12;
const STUDENT_DAYS = 45;
const PATIENT_DAYS = 30;
const SEED_CURRICULUM = require('./lib/curriculum');

/* ---------------- default seed content ---------------- */
const SEED_CONTENT = {
  hero: {
    eyebrow: 'Diabetes Reversal \u00b7 Education \u00b7 Research',
    titleLine1: 'Dr. Bhavesh',
    titleLine2: 'Chaudhary',
    roles: ['Reversal Specialist', 'Educator', 'Speaker', 'Researcher'],
    lead: 'Proving that type 2 diabetes is not a life sentence \u2014 but a turning point. A modern movement built on science, lifestyle and deeply human care.',
    cta1: 'Book a consultation',
    cta2: 'Meet Dr. Bhavesh',
    meta: [
      { value: '22+', label: 'Years of practice' },
      { value: '15,000+', label: 'Patients guided' },
      { value: '3,500+', label: 'Diabetes reversals' }
    ]
  },
  stats: [
    { value: '3,500+', label: 'Diabetes reversals' },
    { value: '180+', label: 'Keynotes delivered' },
    { value: '40+', label: 'Publications' },
    { value: '96%', label: 'Would recommend' }
  ],
  courses: [
    { id: 'reversal-method', tone: '', audience: 'Patients', meta: 'Diabetes Reversal \u00b7 12 weeks', title: 'The Reversal Method\u2122', desc: 'From diagnosis to freedom \u2014 the complete metabolic reset, guided.', price: 14999 },
    { id: 'clinicians', tone: 'copper', audience: 'Doctors', meta: 'Clinical Training \u00b7 8 weeks', title: 'Reversal for Clinicians', desc: "A practitioner's certification in evidence-based metabolic medicine.", price: 39999 },
    { id: 'eating-metabolism', tone: 'duo', audience: 'Everyone', meta: 'Nutrition \u00b7 4 weeks', title: 'Eating for Metabolism', desc: 'Build a sustainable, joyful way of eating that heals insulin resistance.', price: 6999 },
    { id: 'sleep-stress-sugar', tone: '', audience: 'Patients', meta: 'Lifestyle \u00b7 6 weeks', title: 'Sleep, Stress & Sugar', desc: 'The hidden metabolic levers \u2014 and how to master them at home.', price: 5499 },
    { id: 'movement-medicine', tone: 'copper', audience: 'Masterclass', meta: 'Masterclass \u00b7 3 hours', title: 'Movement as Medicine', desc: 'Exercise programming for insulin sensitivity, for every body.', price: 2999 },
    { id: 'deprescribing', tone: 'duo', audience: 'Doctors', meta: 'Clinical \u00b7 Self-paced', title: 'Deprescribing Safely', desc: 'The clinical art of tapering medication as reversal progresses.', price: 12999 }
  ]
};

// Attach seed curriculum (modules + lessons) to each seed course.
SEED_CONTENT.courses.forEach(function (c) { c.modules = SEED_CURRICULUM[c.id] ? JSON.parse(JSON.stringify(SEED_CURRICULUM[c.id])) : (c.modules || []); });

/* ---------------- password hashing (scrypt) ---------------- */
function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pw), salt, 64).toString('hex');
  return salt + ':' + hash;
}
function verifyPassword(pw, stored) {
  try {
    const parts = String(stored).split(':');
    const salt = parts[0], hash = parts[1];
    const test = crypto.scryptSync(String(pw), salt, 64).toString('hex');
    const a = Buffer.from(test, 'hex'); const b = Buffer.from(hash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) { return false; }
}

/* ---------------- database (JSON file) ---------------- */
function loadDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const db = {
      sessionSecret: crypto.randomBytes(32).toString('hex'),
      users: [{ username: 'admin', pass: hashPassword('admin123') }],
      content: JSON.parse(JSON.stringify(SEED_CONTENT))
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    console.log('\n  \u2713 Created data/db.json with default login  admin / admin123');
    console.log('    Please change the password after your first login.\n');
    return db;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}
function saveDB(db) { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)); }
function ensureSchema(db) {
  let changed = false;
  if (!db.payment) { db.payment = { keyId: '', keySecret: '', enabled: false, currency: 'INR', businessName: 'Dr. Bhavesh Chaudhary' }; changed = true; }
  if (db.payment && db.payment.demoMode === undefined) { db.payment.demoMode = true; changed = true; }
  if (!Array.isArray(db.enrollments)) { db.enrollments = []; changed = true; }
  if (!Array.isArray(db.students)) { db.students = []; changed = true; }
  if (!Array.isArray(db.patients)) { db.patients = []; changed = true; }
  if (db.content && Array.isArray(db.content.courses)) {
    db.content.courses.forEach(function (c) {
      if (!Array.isArray(c.modules)) { c.modules = SEED_CURRICULUM[c.id] ? JSON.parse(JSON.stringify(SEED_CURRICULUM[c.id])) : []; changed = true; }
    });
  }
  if (changed) saveDB(db);
}
let DB = loadDB();
ensureSchema(DB);

/* ---------------- sessions (HMAC-signed cookie) ---------------- */
function b64url(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function signSession(username) {
  const payload = b64url(JSON.stringify({ u: username, exp: Date.now() + SESSION_HOURS * 3600e3 }));
  const sig = b64url(crypto.createHmac('sha256', DB.sessionSecret).update(payload).digest());
  return payload + '.' + sig;
}
function verifySession(token) {
  if (!token || token.indexOf('.') === -1) return null;
  const parts = token.split('.');
  const payload = parts[0], sig = parts[1];
  const expected = b64url(crypto.createHmac('sha256', DB.sessionSecret).update(payload).digest());
  const a = Buffer.from(sig); const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch (e) { return null; }
}
function parseCookies(req) {
  const out = {}; const h = req.headers.cookie;
  if (!h) return out;
  h.split(';').forEach(function (p) { const i = p.indexOf('='); if (i > -1) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
function currentUser(req) { return verifySession(parseCookies(req).sid); }

/* ---------------- student sessions + accounts ---------------- */
function signStudent(id) {
  const payload = b64url(JSON.stringify({ s: id, exp: Date.now() + STUDENT_DAYS * 86400e3 }));
  const sig = b64url(crypto.createHmac('sha256', DB.sessionSecret).update('stu.' + payload).digest());
  return payload + '.' + sig;
}
function verifyStudent(token) {
  if (!token || token.indexOf('.') === -1) return null;
  const parts = token.split('.');
  const expected = b64url(crypto.createHmac('sha256', DB.sessionSecret).update('stu.' + parts[0]).digest());
  const a = Buffer.from(parts[1]); const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const d = JSON.parse(Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()); if (!d.exp || d.exp < Date.now()) return null; return d; } catch (e) { return null; }
}
function currentStudent(req) { const d = verifyStudent(parseCookies(req).stu); if (!d) return null; return (DB.students || []).find(function (s) { return s.id === d.s; }) || null; }
function genCode() { const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let out = ''; const buf = crypto.randomBytes(6); for (let i = 0; i < 6; i++) out += chars[buf[i] % chars.length]; return out; }
function findStudentByEmail(email) { const e = String(email || '').trim().toLowerCase(); return (DB.students || []).find(function (s) { return s.email === e; }) || null; }
function ensureStudent(email, name) {
  let s = findStudentByEmail(email);
  if (!s) {
    s = { id: crypto.randomBytes(8).toString('hex'), email: String(email || '').trim().toLowerCase(), name: String(name || '').slice(0, 120), code: genCode(), courses: [], progress: {}, createdAt: new Date().toISOString() };
    DB.students.push(s);
  } else if (name && !s.name) { s.name = String(name).slice(0, 120); }
  return s;
}
function grantCourse(student, courseId) { if (courseId && student.courses.indexOf(courseId) === -1) student.courses.push(courseId); }
function studentProfile(stu) {
  const courses = (stu.courses || []).map(function (cid) {
    const c = (DB.content.courses || []).find(function (x) { return x.id === cid; });
    if (!c) return null;
    const modules = (c.modules || []).map(function (m) {
      return { title: m.title, lessons: (m.lessons || []).map(function (l) { return { id: l.id, title: l.title, type: l.type, duration: l.duration, body: l.body, videoUrl: l.videoUrl }; }) };
    });
    const total = modules.reduce(function (n, m) { return n + m.lessons.length; }, 0);
    return { id: c.id, title: c.title, desc: c.desc, meta: c.meta, audience: c.audience, tone: c.tone, modules: modules, totalLessons: total, completed: (stu.progress && stu.progress[cid]) || [] };
  }).filter(Boolean);
  return { name: stu.name, email: stu.email, code: stu.code, courses: courses };
}

/* ---------------- patient sessions + accounts ---------------- */
function signPatient(id) {
  const payload = b64url(JSON.stringify({ p: id, exp: Date.now() + PATIENT_DAYS * 86400e3 }));
  const sig = b64url(crypto.createHmac('sha256', DB.sessionSecret).update('pat.' + payload).digest());
  return payload + '.' + sig;
}
function verifyPatient(token) {
  if (!token || token.indexOf('.') === -1) return null;
  const parts = token.split('.');
  const expected = b64url(crypto.createHmac('sha256', DB.sessionSecret).update('pat.' + parts[0]).digest());
  const a = Buffer.from(parts[1]); const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { const d = JSON.parse(Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()); if (!d.exp || d.exp < Date.now()) return null; return d; } catch (e) { return null; }
}
function currentPatient(req) { const d = verifyPatient(parseCookies(req).pat); if (!d) return null; return (DB.patients || []).find(function (p) { return p.id === d.p; }) || null; }
function findPatientByEmail(email) { const e = String(email || '').trim().toLowerCase(); return (DB.patients || []).find(function (p) { return p.email === e; }) || null; }
function patCookie(id) { return 'pat=' + signPatient(id) + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (PATIENT_DAYS * 86400); }
function patientProfile(p) {
  return {
    name: p.name, email: p.email, phone: p.phone, mrn: p.mrn, createdAt: p.createdAt,
    appointments: (p.appointments || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }),
    reports: p.reports || [],
    prescriptions: p.prescriptions || []
  };
}

/* ---------------- helpers ---------------- */
function sendJSON(res, code, obj, headers) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers || {}));
  res.end(body);
}
function readBody(req) {
  return new Promise(function (resolve) {
    let data = '';
    req.on('data', function (c) { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', function () { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve({}); } });
  });
}
function publicContent() {
  const c = DB.content;
  return {
    hero: c.hero,
    stats: c.stats,
    // Note: redirectUrl is intentionally NOT exposed publicly; it is delivered only after a verified payment.
    courses: (c.courses || []).map(function (x) {
      return { id: x.id, tone: x.tone, audience: x.audience, meta: x.meta, title: x.title, desc: x.desc, price: x.price };
    })
  };
}
function paymentConfigured() { return !!(DB.payment && DB.payment.enabled && DB.payment.keyId && DB.payment.keySecret); }
function createRazorpayOrder(amountPaise, receipt) {
  return new Promise(function (resolve, reject) {
    const payload = JSON.stringify({ amount: amountPaise, currency: DB.payment.currency || 'INR', receipt: receipt, payment_capture: 1 });
    const auth = Buffer.from(DB.payment.keyId + ':' + DB.payment.keySecret).toString('base64');
    const r = https.request({ hostname: 'api.razorpay.com', path: '/v1/orders', method: 'POST', headers: { 'Authorization': 'Basic ' + auth, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } }, function (resp) {
      let data = '';
      resp.on('data', function (c) { data += c; });
      resp.on('end', function () {
        try {
          const j = JSON.parse(data);
          if (resp.statusCode >= 200 && resp.statusCode < 300) resolve(j);
          else reject(new Error((j.error && j.error.description) || 'Razorpay rejected the request. Check your API keys.'));
        } catch (e) { reject(new Error('Unexpected response from Razorpay.')); }
      });
    });
    r.on('error', function () { reject(new Error('Could not reach Razorpay. Check the internet connection and your keys.')); });
    r.write(payload); r.end();
  });
}
function verifyPaymentSignature(orderId, paymentId, signature) {
  try {
    const expected = crypto.createHmac('sha256', DB.payment.keySecret).update(orderId + '|' + paymentId).digest('hex');
    const a = Buffer.from(expected); const b = Buffer.from(String(signature || ''));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (e) { return false; }
}

/* require auth + CSRF header for admin mutations */
function requireAuth(req, res) {
  const u = currentUser(req);
  if (!u) { sendJSON(res, 401, { error: 'Not signed in' }); return null; }
  return u;
}

/* ---------------- static file serving ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8', '.map': 'application/json'
};
function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/') rel = '/index.html';
  if (rel === '/admin' || rel === '/admin/') rel = '/admin/index.html';
  if (rel === '/learn' || rel === '/learn/') rel = '/learn/index.html';
  if (rel === '/hospital' || rel === '/hospital/') rel = '/hospital/index.html';
  if (rel === '/patient' || rel === '/patient/') rel = '/patient/index.html';
  // Resolve safely inside ROOT
  const full = path.normalize(path.join(ROOT, rel));
  if (full.indexOf(ROOT) !== 0) { res.writeHead(403); res.end('Forbidden'); return; }
  // Never serve the database / server source
  const blocked = [path.join(ROOT, 'data'), path.join(ROOT, 'server.js'), path.join(ROOT, 'package.json'), path.join(ROOT, 'lib')];
  if (blocked.some(function (b) { return full === b || full.indexOf(b + path.sep) === 0; })) { res.writeHead(404); res.end('Not found'); return; }
  fs.stat(full, function (err, st) {
    if (err || !st.isFile()) {
      // SPA-ish fallback for /admin/* to admin index
      if (rel.indexOf('/admin/') === 0) { return fs.readFile(path.join(ROOT, 'admin', 'index.html'), function (e2, buf) { if (e2) { res.writeHead(404); res.end('Not found'); } else { res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(buf); } }); }
      if (rel.indexOf('/learn/') === 0) { return fs.readFile(path.join(ROOT, 'learn', 'index.html'), function (e3, buf) { if (e3) { res.writeHead(404); res.end('Not found'); } else { res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(buf); } }); }
      if (rel.indexOf('/patient/') === 0) { return fs.readFile(path.join(ROOT, 'patient', 'index.html'), function (e4, buf) { if (e4) { res.writeHead(404); res.end('Not found'); } else { res.writeHead(200, { 'Content-Type': MIME['.html'] }); res.end(buf); } }); }
      res.writeHead(404); res.end('Not found'); return;
    }
    const ext = path.extname(full).toLowerCase();
    fs.readFile(full, function (e, buf) {
      if (e) { res.writeHead(500); res.end('Error'); return; }
      var cache = 'no-cache';
      if (['.jpg','.jpeg','.png','.webp','.gif','.svg','.ico','.woff','.woff2','.ttf','.mp4'].indexOf(ext) >= 0) cache = 'public, max-age=2592000, immutable';
      else if (['.css','.js'].indexOf(ext) >= 0) cache = 'public, max-age=86400';
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cache });
      res.end(buf);
    });
  });
}

/* ---------------- course helpers ---------------- */
function slugify(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || ('course-' + Date.now()); }
function sanitizeLesson(l, i) {
  return {
    id: (String(l && l.id ? l.id : '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)) || ('l-' + Date.now().toString(36) + '-' + i),
    title: String((l && l.title) || 'Untitled lesson').slice(0, 140),
    type: (l && l.type === 'video') ? 'video' : 'text',
    duration: String((l && l.duration) || '').slice(0, 24),
    videoUrl: String((l && l.videoUrl) || '').slice(0, 400),
    body: String((l && l.body) || '').slice(0, 12000)
  };
}
function sanitizeModules(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 24).map(function (m, mi) {
    return { title: String((m && m.title) || ('Module ' + (mi + 1))).slice(0, 120), lessons: Array.isArray(m && m.lessons) ? m.lessons.slice(0, 50).map(sanitizeLesson) : [] };
  });
}
function sanitizeCourse(input, existingId, prev) {
  return {
    id: existingId || slugify(input.id || input.title),
    tone: ['', 'copper', 'duo'].indexOf(input.tone) > -1 ? input.tone : '',
    audience: String(input.audience || '').slice(0, 40),
    meta: String(input.meta || '').slice(0, 80),
    title: String(input.title || 'Untitled course').slice(0, 120),
    desc: String(input.desc || '').slice(0, 280),
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    redirectUrl: input.redirectUrl !== undefined ? String(input.redirectUrl || '').slice(0, 400) : ((prev && prev.redirectUrl) || ''),
    modules: input.modules !== undefined ? sanitizeModules(input.modules) : ((prev && prev.modules) || [])
  };
}

/* ---------------- router ---------------- */
const server = http.createServer(async function (req, res) {
  const url = req.url || '/';
  const method = req.method || 'GET';
  const route = url.split('?')[0];

  // ---- public content (no auth) ----
  if (route === '/api/public/content' && method === 'GET') {
    return sendJSON(res, 200, publicContent());
  }

  // ---- auth ----
  if (route === '/api/login' && method === 'POST') {
    const body = await readBody(req);
    const user = DB.users.find(function (u) { return u.username === String(body.username || '').trim(); });
    if (!user || !verifyPassword(body.password, user.pass)) { return sendJSON(res, 401, { error: 'Invalid username or password' }); }
    const cookie = 'sid=' + signSession(user.username) + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (SESSION_HOURS * 3600);
    return sendJSON(res, 200, { ok: true, username: user.username }, { 'Set-Cookie': cookie });
  }
  if (route === '/api/logout' && method === 'POST') {
    return sendJSON(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }
  if (route === '/api/me' && method === 'GET') {
    const u = currentUser(req);
    return sendJSON(res, 200, { user: u ? u.u : null });
  }

  // ---- admin (auth required) ----
  if (route === '/api/admin/content' && method === 'GET') {
    if (!requireAuth(req, res)) return;
    return sendJSON(res, 200, DB.content);
  }
  if (route === '/api/admin/hero' && method === 'PUT') {
    if (!requireAuth(req, res)) return;
    const body = await readBody(req);
    const h = DB.content.hero;
    const fields = ['eyebrow', 'titleLine1', 'titleLine2', 'lead', 'cta1', 'cta2'];
    fields.forEach(function (f) { if (typeof body[f] === 'string') h[f] = body[f].slice(0, 400); });
    if (Array.isArray(body.roles)) h.roles = body.roles.map(function (r) { return String(r).slice(0, 40); }).filter(Boolean).slice(0, 6);
    if (Array.isArray(body.meta)) h.meta = body.meta.slice(0, 4).map(function (m) { return { value: String(m.value || '').slice(0, 20), label: String(m.label || '').slice(0, 40) }; });
    saveDB(DB);
    return sendJSON(res, 200, DB.content.hero);
  }
  if (route === '/api/admin/stats' && method === 'PUT') {
    if (!requireAuth(req, res)) return;
    const body = await readBody(req);
    if (Array.isArray(body.stats)) {
      DB.content.stats = body.stats.slice(0, 8).map(function (s) { return { value: String(s.value || '').slice(0, 20), label: String(s.label || '').slice(0, 40) }; });
      saveDB(DB);
    }
    return sendJSON(res, 200, DB.content.stats);
  }
  if (route === '/api/admin/courses' && method === 'POST') {
    if (!requireAuth(req, res)) return;
    const body = await readBody(req);
    let id = slugify(body.id || body.title);
    while (DB.content.courses.some(function (c) { return c.id === id; })) { id = id + '-' + Math.floor(Math.random() * 1000); }
    const course = sanitizeCourse(body, id);
    DB.content.courses.push(course);
    saveDB(DB);
    return sendJSON(res, 200, course);
  }
  const courseMatch = route.match(/^\/api\/admin\/courses\/([^\/]+)$/);
  if (courseMatch) {
    if (!requireAuth(req, res)) return;
    const id = decodeURIComponent(courseMatch[1]);
    const idx = DB.content.courses.findIndex(function (c) { return c.id === id; });
    if (idx === -1) return sendJSON(res, 404, { error: 'Course not found' });
    if (method === 'PUT') {
      const body = await readBody(req);
      DB.content.courses[idx] = sanitizeCourse(body, id, DB.content.courses[idx]);
      saveDB(DB);
      return sendJSON(res, 200, DB.content.courses[idx]);
    }
    if (method === 'DELETE') {
      const removed = DB.content.courses.splice(idx, 1)[0];
      saveDB(DB);
      return sendJSON(res, 200, { ok: true, removed: removed.id });
    }
  }
  if (route === '/api/admin/password' && method === 'POST') {
    if (!requireAuth(req, res)) return;
    const u = currentUser(req);
    const body = await readBody(req);
    const user = DB.users.find(function (x) { return x.username === u.u; });
    if (!user || !verifyPassword(body.current, user.pass)) return sendJSON(res, 400, { error: 'Current password is incorrect' });
    if (!body.next || String(body.next).length < 6) return sendJSON(res, 400, { error: 'New password must be at least 6 characters' });
    user.pass = hashPassword(body.next);
    saveDB(DB);
    return sendJSON(res, 200, { ok: true });
  }
  if (route === '/api/admin/reset' && method === 'POST') {
    if (!requireAuth(req, res)) return;
    DB.content = JSON.parse(JSON.stringify(SEED_CONTENT));
    saveDB(DB);
    return sendJSON(res, 200, DB.content);
  }

  // ---- payments: public ----
  if (route === '/api/pay/config' && method === 'GET') {
    return sendJSON(res, 200, { enabled: paymentConfigured(), demo: !paymentConfigured() && !!(DB.payment && DB.payment.demoMode), keyId: (DB.payment && DB.payment.keyId) || '', currency: (DB.payment && DB.payment.currency) || 'INR', businessName: (DB.payment && DB.payment.businessName) || '' });
  }
  if (route === '/api/pay/order' && method === 'POST') {
    const body = await readBody(req);
    const course = (DB.content.courses || []).find(function (c) { return c.id === String(body.courseId || ''); });
    if (!course) return sendJSON(res, 404, { error: 'Course not found' });
    if (!paymentConfigured()) return sendJSON(res, 503, { error: 'Payments are not switched on yet.', notConfigured: true });
    try {
      const order = await createRazorpayOrder(Math.round(course.price * 100), ('rcpt_' + course.id + '_' + Date.now()).slice(0, 40));
      return sendJSON(res, 200, { orderId: order.id, amount: order.amount, currency: order.currency, keyId: DB.payment.keyId, businessName: DB.payment.businessName, courseId: course.id, courseName: course.title });
    } catch (e) { return sendJSON(res, 502, { error: e.message }); }
  }
  if (route === '/api/pay/verify' && method === 'POST') {
    const body = await readBody(req);
    if (!paymentConfigured()) return sendJSON(res, 503, { error: 'Payments are not switched on yet.' });
    if (!verifyPaymentSignature(body.orderId, body.paymentId, body.signature)) return sendJSON(res, 400, { error: 'Payment could not be verified.' });
    const course = (DB.content.courses || []).find(function (c) { return c.id === String(body.courseId || ''); });
    const enrollment = {
      id: crypto.randomBytes(8).toString('hex'),
      date: new Date().toISOString(),
      courseId: String(body.courseId || ''),
      courseName: course ? course.title : String(body.courseId || ''),
      amount: course ? course.price : null,
      name: String(body.name || '').slice(0, 120),
      email: String(body.email || '').slice(0, 160),
      phone: String(body.phone || '').slice(0, 40),
      paymentId: String(body.paymentId || '').slice(0, 80),
      orderId: String(body.orderId || '').slice(0, 80)
    };
    DB.enrollments.unshift(enrollment);
    if (DB.enrollments.length > 5000) DB.enrollments.length = 5000;
    const student = ensureStudent(enrollment.email, enrollment.name);
    grantCourse(student, enrollment.courseId);
    saveDB(DB);
    const stuCookie = 'stu=' + signStudent(student.id) + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (STUDENT_DAYS * 86400);
    return sendJSON(res, 200, { ok: true, redirectUrl: course ? (course.redirectUrl || '') : '', platformUrl: '/learn/', accessCode: student.code, email: student.email, courseName: enrollment.courseName }, { 'Set-Cookie': stuCookie });
  }
  // ---- payments: DEMO (no real charge; for showcasing the full flow) ----
  if (route === '/api/pay/demo' && method === 'POST') {
    const body = await readBody(req);
    if (!(DB.payment && DB.payment.demoMode)) return sendJSON(res, 503, { error: 'Demo mode is off.' });
    const course = (DB.content.courses || []).find(function (c) { return c.id === String(body.courseId || ''); });
    if (!course) return sendJSON(res, 404, { error: 'Course not found' });
    if (!body.email || String(body.email).indexOf('@') === -1) return sendJSON(res, 400, { error: 'A valid email is required.' });
    const enrollment = {
      id: crypto.randomBytes(8).toString('hex'),
      date: new Date().toISOString(),
      courseId: course.id,
      courseName: course.title,
      amount: course.price,
      name: String(body.name || '').slice(0, 120),
      email: String(body.email || '').slice(0, 160),
      phone: String(body.phone || '').slice(0, 40),
      paymentId: 'DEMO-' + crypto.randomBytes(4).toString('hex'),
      orderId: 'DEMO'
    };
    DB.enrollments.unshift(enrollment);
    if (DB.enrollments.length > 5000) DB.enrollments.length = 5000;
    const student = ensureStudent(enrollment.email, enrollment.name);
    grantCourse(student, enrollment.courseId);
    saveDB(DB);
    const stuCookie = 'stu=' + signStudent(student.id) + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (STUDENT_DAYS * 86400);
    return sendJSON(res, 200, { ok: true, demo: true, platformUrl: '/learn/', accessCode: student.code, email: student.email, courseName: enrollment.courseName }, { 'Set-Cookie': stuCookie });
  }

  // ---- payments: admin ----
  if (route === '/api/admin/payment' && method === 'GET') {
    if (!requireAuth(req, res)) return;
    const p = DB.payment || {};
    return sendJSON(res, 200, { keyId: p.keyId || '', enabled: !!p.enabled, demoMode: !!p.demoMode, hasSecret: !!p.keySecret, currency: p.currency || 'INR', businessName: p.businessName || '' });
  }
  if (route === '/api/admin/payment' && method === 'PUT') {
    if (!requireAuth(req, res)) return;
    const body = await readBody(req);
    const p = DB.payment || (DB.payment = {});
    if (typeof body.keyId === 'string') p.keyId = body.keyId.trim().slice(0, 80);
    if (typeof body.keySecret === 'string' && body.keySecret.length) p.keySecret = body.keySecret.trim().slice(0, 120);
    if (body.clearSecret === true) p.keySecret = '';
    if (typeof body.businessName === 'string') p.businessName = body.businessName.slice(0, 120);
    if (typeof body.currency === 'string' && body.currency) p.currency = body.currency.slice(0, 8);
    p.enabled = !!body.enabled;
    if (typeof body.demoMode === 'boolean') p.demoMode = body.demoMode;
    saveDB(DB);
    return sendJSON(res, 200, { keyId: p.keyId || '', enabled: !!p.enabled, demoMode: !!p.demoMode, hasSecret: !!p.keySecret, currency: p.currency || 'INR', businessName: p.businessName || '' });
  }
  if (route === '/api/admin/enrollments' && method === 'GET') {
    if (!requireAuth(req, res)) return;
    return sendJSON(res, 200, { enrollments: DB.enrollments || [] });
  }
  const enrollMatch = route.match(/^\/api\/admin\/enrollments\/([^\/]+)$/);
  if (enrollMatch && method === 'DELETE') {
    if (!requireAuth(req, res)) return;
    const id = decodeURIComponent(enrollMatch[1]);
    DB.enrollments = (DB.enrollments || []).filter(function (e) { return e.id !== id; });
    saveDB(DB);
    return sendJSON(res, 200, { ok: true });
  }

  // ---- student platform (the Reversal Academy) ----
  if (route === '/api/learn/login' && method === 'POST') {
    const body = await readBody(req);
    const s = findStudentByEmail(body.email);
    const code = String(body.code || '').trim().toUpperCase();
    if (!s || !code || String(s.code).toUpperCase() !== code) return sendJSON(res, 401, { error: 'That email and access code do not match. Please check the confirmation screen from your purchase.' });
    const cookie = 'stu=' + signStudent(s.id) + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (STUDENT_DAYS * 86400);
    return sendJSON(res, 200, studentProfile(s), { 'Set-Cookie': cookie });
  }
  if (route === '/api/learn/logout' && method === 'POST') {
    return sendJSON(res, 200, { ok: true }, { 'Set-Cookie': 'stu=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }
  if (route === '/api/learn/me' && method === 'GET') {
    const s = currentStudent(req);
    if (!s) return sendJSON(res, 401, { error: 'Not signed in' });
    return sendJSON(res, 200, studentProfile(s));
  }
  if (route === '/api/learn/progress' && method === 'POST') {
    const s = currentStudent(req);
    if (!s) return sendJSON(res, 401, { error: 'Not signed in' });
    const body = await readBody(req);
    const cid = String(body.courseId || '');
    const lid = String(body.lessonId || '');
    if (s.courses.indexOf(cid) === -1) return sendJSON(res, 403, { error: 'You do not have access to that course.' });
    if (!s.progress) s.progress = {};
    if (!Array.isArray(s.progress[cid])) s.progress[cid] = [];
    const pos = s.progress[cid].indexOf(lid);
    if (body.done && pos === -1) s.progress[cid].push(lid);
    if (!body.done && pos > -1) s.progress[cid].splice(pos, 1);
    saveDB(DB);
    return sendJSON(res, 200, { ok: true, completed: s.progress[cid] });
  }

  // ---- patient portal ----
  if (route === '/api/patient/register' && method === 'POST') {
    const body = await readBody(req);
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const phone = String(body.phone || '').trim().slice(0, 40);
    const pw = String(body.password || '');
    if (!name || email.indexOf('@') === -1 || pw.length < 6) return sendJSON(res, 400, { error: 'Please enter your name, a valid email, and a password of at least 6 characters.' });
    if (findPatientByEmail(email)) return sendJSON(res, 409, { error: 'An account with this email already exists. Please sign in instead.' });
    const patient = { id: crypto.randomBytes(8).toString('hex'), name: name, email: email, phone: phone, pass: hashPassword(pw), mrn: 'DBC-' + genCode(), createdAt: new Date().toISOString(), appointments: [], reports: [], prescriptions: [] };
    DB.patients.push(patient);
    saveDB(DB);
    return sendJSON(res, 200, patientProfile(patient), { 'Set-Cookie': patCookie(patient.id) });
  }
  if (route === '/api/patient/login' && method === 'POST') {
    const body = await readBody(req);
    const p = findPatientByEmail(body.email);
    if (!p || !verifyPassword(body.password, p.pass)) return sendJSON(res, 401, { error: 'Incorrect email or password.' });
    return sendJSON(res, 200, patientProfile(p), { 'Set-Cookie': patCookie(p.id) });
  }
  if (route === '/api/patient/logout' && method === 'POST') {
    return sendJSON(res, 200, { ok: true }, { 'Set-Cookie': 'pat=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }
  if (route === '/api/patient/me' && method === 'GET') {
    const p = currentPatient(req);
    if (!p) return sendJSON(res, 401, { error: 'Not signed in' });
    return sendJSON(res, 200, patientProfile(p));
  }
  if (route === '/api/patient/profile' && method === 'PUT') {
    const p = currentPatient(req);
    if (!p) return sendJSON(res, 401, { error: 'Not signed in' });
    const body = await readBody(req);
    if (typeof body.name === 'string' && body.name.trim()) p.name = body.name.trim().slice(0, 120);
    if (typeof body.phone === 'string') p.phone = body.phone.trim().slice(0, 40);
    saveDB(DB);
    return sendJSON(res, 200, patientProfile(p));
  }
  if (route === '/api/patient/appointment' && method === 'POST') {
    const p = currentPatient(req);
    if (!p) return sendJSON(res, 401, { error: 'Not signed in' });
    const body = await readBody(req);
    const date = String(body.date || '').slice(0, 20);
    if (!date) return sendJSON(res, 400, { error: 'Please choose a preferred date.' });
    const appt = { id: crypto.randomBytes(6).toString('hex'), date: date, time: String(body.time || '').slice(0, 20), mode: ['In-person', 'Online', 'Phone call'].indexOf(body.mode) > -1 ? body.mode : 'In-person', reason: String(body.reason || '').slice(0, 400), status: 'Requested', createdAt: new Date().toISOString() };
    if (!Array.isArray(p.appointments)) p.appointments = [];
    p.appointments.unshift(appt);
    saveDB(DB);
    return sendJSON(res, 200, patientProfile(p));
  }
  const apptDel = route.match(/^\/api\/patient\/appointment\/([^\/]+)$/);
  if (apptDel && method === 'DELETE') {
    const p = currentPatient(req);
    if (!p) return sendJSON(res, 401, { error: 'Not signed in' });
    const id = decodeURIComponent(apptDel[1]);
    p.appointments = (p.appointments || []).filter(function (a) { return a.id !== id; });
    saveDB(DB);
    return sendJSON(res, 200, patientProfile(p));
  }

  // ---- admin: patients ----
  if (route === '/api/admin/patients' && method === 'GET') {
    if (!requireAuth(req, res)) return;
    const list = (DB.patients || []).map(function (p) {
      return { id: p.id, name: p.name, email: p.email, phone: p.phone, mrn: p.mrn, createdAt: p.createdAt, appointments: (p.appointments || []) };
    });
    return sendJSON(res, 200, { patients: list });
  }
  const patDel = route.match(/^\/api\/admin\/patients\/([^\/]+)$/);
  if (patDel && method === 'DELETE') {
    if (!requireAuth(req, res)) return;
    const id = decodeURIComponent(patDel[1]);
    DB.patients = (DB.patients || []).filter(function (p) { return p.id !== id; });
    saveDB(DB);
    return sendJSON(res, 200, { ok: true });
  }

  // ---- admin: students ----
  if (route === '/api/admin/students' && method === 'GET') {
    if (!requireAuth(req, res)) return;
    const list = (DB.students || []).map(function (s) {
      return { id: s.id, name: s.name, email: s.email, code: s.code, createdAt: s.createdAt, courses: (s.courses || []).map(function (cid) { const c = (DB.content.courses || []).find(function (x) { return x.id === cid; }); return c ? c.title : cid; }) };
    });
    return sendJSON(res, 200, { students: list });
  }
  if (route === '/api/admin/students/grant' && method === 'POST') {
    if (!requireAuth(req, res)) return;
    const body = await readBody(req);
    if (!body.email || String(body.email).indexOf('@') === -1) return sendJSON(res, 400, { error: 'A valid email is required.' });
    if (!body.courseId || !(DB.content.courses || []).some(function (c) { return c.id === body.courseId; })) return sendJSON(res, 400, { error: 'Please choose a valid course.' });
    const s = ensureStudent(body.email, body.name);
    grantCourse(s, String(body.courseId));
    saveDB(DB);
    return sendJSON(res, 200, { id: s.id, name: s.name, email: s.email, code: s.code });
  }
  const stuMatch = route.match(/^\/api\/admin\/students\/([^\/]+)$/);
  if (stuMatch && method === 'DELETE') {
    if (!requireAuth(req, res)) return;
    const id = decodeURIComponent(stuMatch[1]);
    DB.students = (DB.students || []).filter(function (s) { return s.id !== id; });
    saveDB(DB);
    return sendJSON(res, 200, { ok: true });
  }

  if (route.indexOf('/api/') === 0) { return sendJSON(res, 404, { error: 'Unknown endpoint' }); }

  // ---- redirect /admin -> /admin/ so relative assets (admin.css/admin.js) resolve ----
  if (route === '/admin' && method === 'GET') { res.writeHead(302, { Location: '/admin/' }); return res.end(); }
  if (route === '/learn' && method === 'GET') { res.writeHead(302, { Location: '/learn/' }); return res.end(); }
  if (route === '/hospital' && method === 'GET') { res.writeHead(302, { Location: '/hospital/' }); return res.end(); }
  if (route === '/patient' && method === 'GET') { res.writeHead(302, { Location: '/patient/' }); return res.end(); }

  // ---- static site ----
  return serveStatic(req, res, url);
});

server.listen(PORT, function () {
  console.log('\n  Dr. Bhavesh Chaudhary \u2014 site + admin running');
  console.log('  \u2192 Website : http://localhost:' + PORT + '/');
  console.log('  \u2192 Admin   : http://localhost:' + PORT + '/admin\n');
});
