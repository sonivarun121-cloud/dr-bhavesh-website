/* ============================================================
   VERDA — CMS LOADER (public site)
   Pulls admin-managed content from the backend and applies it
   live to Hero, Stats, and Academy course cards.
   Fails silently when opened without the server (file://),
   so the site still shows its built-in content.
   ============================================================ */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function inr(n) { return '\u20b9 ' + Number(n || 0).toLocaleString('en-IN'); }

  // Split "15,000+" -> { num: 15000, suffix: "+" }; "96%" -> { 96, "%" }
  function splitStat(v) {
    var m = String(v == null ? '' : v).match(/^\s*([\d.,]+)\s*(.*)$/);
    if (!m) return { num: null, suffix: '' };
    return { num: m[1].replace(/,/g, ''), suffix: (m[2] || '').trim() };
  }
  // Apply a {value,label} pair onto a stat container (.m / .s / .ms)
  function applyStatEl(el, item) {
    if (!el || !item) return;
    var b = el.querySelector('b span') || el.querySelector('b');
    if (b) {
      var p = splitStat(item.value);
      if (p.num !== null && el.querySelector('b span')) {
        b.setAttribute('data-count', p.num);
        if (p.suffix) b.setAttribute('data-suffix', p.suffix); else b.removeAttribute('data-suffix');
      }
      b.textContent = item.value;
    }
    var labs = el.querySelectorAll('span');
    var lab = el.querySelector('b + span') || (labs.length ? labs[labs.length - 1] : null);
    if (lab && lab !== b) lab.textContent = item.label;
  }

  function applyHero(h) {
    if (!h) return;
    var copy = document.querySelector('.hero .hx-copy');
    if (!copy) return;
    var eyebrow = copy.querySelector('.eyebrow');
    if (eyebrow && h.eyebrow) eyebrow.textContent = h.eyebrow;
    var h1 = copy.querySelector('h1');
    if (h1 && (h.titleLine1 || h.titleLine2)) h1.innerHTML = esc(h.titleLine1) + '<br><em>' + esc(h.titleLine2) + '</em>';
    var role = copy.querySelector('.role');
    if (role && Array.isArray(h.roles) && h.roles.length) role.innerHTML = h.roles.map(function (r) { return '<span>' + esc(r) + '</span>'; }).join('');
    var lead = copy.querySelector('.lead');
    if (lead && h.lead) lead.textContent = h.lead;
    var acts = copy.querySelectorAll('.acts a');
    if (acts[0] && h.cta1) {
      var arw = acts[0].querySelector('.arw');
      acts[0].textContent = h.cta1 + ' ';
      if (arw) acts[0].appendChild(arw); else acts[0].textContent = h.cta1;
    }
    if (acts[1] && h.cta2) acts[1].textContent = h.cta2;
    if (Array.isArray(h.meta)) {
      var ms = copy.querySelectorAll('.hx-meta .m');
      h.meta.forEach(function (m, i) { applyStatEl(ms[i], m); });
    }
  }

  function applyStats(stats) {
    if (!Array.isArray(stats)) return;
    var els = document.querySelectorAll('.stats .stats-grid .s');
    if (!els.length) return;
    stats.forEach(function (s, i) { applyStatEl(els[i], s); });
  }

  function courseCard(c) {
    var tone = c.tone ? ' ' + esc(c.tone) : '';
    return '<div role="button" tabindex="0" class="ccard" data-hover data-buy="' + esc(c.id) + '">' +
      '<div class="thumb ph' + tone + ' lift"><span class="lvl">' + esc(c.audience) + '</span></div>' +
      '<div class="cmeta">' + esc(c.meta) + '</div>' +
      '<h3>' + esc(c.title) + '</h3>' +
      '<p>' + esc(c.desc) + '</p>' +
      '<div class="foot"><span class="px">' + inr(c.price) + '</span><span class="go">Enroll \u2197</span></div>' +
      '</div>';
  }

  function applyCourses(courses) {
    if (!Array.isArray(courses)) return;
    // Keep the checkout catalog in sync with admin prices
    if (window.VERDA_PAY && window.VERDA_PAY.courses) {
      courses.forEach(function (c) { window.VERDA_PAY.courses[c.id] = { name: c.title, amount: Number(c.price) }; });
    }
    var grid = document.querySelector('.cgrid');
    if (!grid) return;
    grid.innerHTML = courses.map(courseCard).join('');
  }

  function apply(d) {
    if (!d) return;
    try { applyHero(d.hero); } catch (e) {}
    try { applyStats(d.stats); } catch (e) {}
    try { applyCourses(d.courses); } catch (e) {}
  }

  function start() {
    fetch('/api/public/content', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(apply)
      .catch(function () { /* no server (file://) — keep built-in content */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
