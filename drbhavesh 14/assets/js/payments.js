/* ============================================================
   VERDA — COURSE PAYMENTS (secure, backend-verified)
   ------------------------------------------------------------
   This talks to the Node backend (server.js):
     1) collects the student's name / email / phone
     2) asks the server to create a Razorpay ORDER (server-side)
     3) opens Razorpay checkout
     4) sends the result back to the server to VERIFY the
        payment signature before anything is granted
     5) records the buyer and redirects them to the course
   ------------------------------------------------------------
   ▶ Turn it on from the Admin panel → Payments tab (add your
     Razorpay Key ID + Key Secret, tick "Accept live payments").
   ▶ Set each course's redirect link in Admin → Courses.
   ▶ If the server is off (e.g. opened as a plain file), it falls
     back gracefully to a "reserve your place" flow.
   ============================================================ */
(function () {
  'use strict';

  var PAY = {
    provider: 'razorpay',
    key: '',
    businessName: 'Dr. Bhavesh Chaudhary',
    themeColor: '#0E3B2E',
    currency: 'INR',
    logo: 'assets/img/dr-bhavesh.jpg',
    live: false,
    demo: false,
    // Course catalog — amounts in rupees. cms.js keeps this in sync with the admin.
    courses: {
      'reversal-method':    { name: 'The Reversal Method\u2122',  amount: 14999 },
      'clinicians':         { name: 'Reversal for Clinicians', amount: 39999 },
      'eating-metabolism':  { name: 'Eating for Metabolism',   amount: 6999 },
      'sleep-stress-sugar': { name: 'Sleep, Stress & Sugar',   amount: 5499 },
      'movement-medicine':  { name: 'Movement as Medicine',    amount: 2999 },
      'deprescribing':      { name: 'Deprescribing Safely',    amount: 12999 }
    }
  };
  window.VERDA_PAY = PAY;

  /* ---------- detect live mode from the backend ---------- */
  try {
    fetch('/api/pay/config', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (!cfg) return;
        PAY.live = !!cfg.enabled;
        PAY.demo = !!cfg.demo;
        if (cfg.keyId) PAY.key = cfg.keyId;
        if (cfg.businessName) PAY.businessName = cfg.businessName;
        if (cfg.currency) PAY.currency = cfg.currency;
      })
      .catch(function () {});
  } catch (e) {}

  function rupees(n) { return '\u20b9' + Number(n).toLocaleString('en-IN'); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

  /* ---------- modal ---------- */
  var modal;
  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'vpay';
    modal.className = 'vpay';
    modal.innerHTML = '<div class="vpay-card" role="dialog" aria-modal="true"><button class="vpay-x" aria-label="Close">\u2715</button><div class="vpay-body"></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    modal.querySelector('.vpay-x').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    return modal;
  }
  function open(html) {
    ensureModal();
    modal.querySelector('.vpay-body').innerHTML = html;
    modal.classList.add('open');
    document.body.classList.add('no-scroll');
    var act = modal.querySelector('[data-close]');
    if (act) act.addEventListener('click', close);
  }
  function close() {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.classList.remove('no-scroll');
  }

  /* ---------- screens ---------- */
  function detailsScreen(id) {
    var c = PAY.courses[id] || { name: 'this course', amount: 0 };
    open(
      '<h3>Enroll in ' + esc(c.name) + '</h3>' +
      '<div class="price">' + rupees(c.amount) + '</div>' +
      '<div class="vform">' +
        '<label>Full name<input id="vp_name" type="text" autocomplete="name" placeholder="Your name"></label>' +
        '<label>Email<input id="vp_email" type="email" autocomplete="email" placeholder="you@email.com"></label>' +
        '<label>Phone (optional)<input id="vp_phone" type="tel" autocomplete="tel" placeholder="+91\u2026"></label>' +
        '<div id="vp_err" class="vnote err" hidden></div>' +
        '<button class="btn btn-solid" id="vp_go">' + (PAY.live ? 'Proceed to secure payment' : (PAY.demo ? 'Complete enrollment' : 'Reserve my place')) + ' <span class="arw">\u2192</span></button>' +
        (PAY.live
          ? '<p class="vnote">Secure payment via Razorpay \u00b7 UPI, cards, netbanking & wallets.</p>'
          : (PAY.demo
            ? '<p class="vnote">\u2728 Demo mode \u2014 no real charge. You\u2019ll get instant access to preview the full learning experience.</p>'
            : '<p class="vnote">Online payment is being switched on. Reserve now and our team will share a secure link.</p>')) +
      '</div>'
    );
    var go = document.getElementById('vp_go');
    go.addEventListener('click', function () {
      var name = val('vp_name'), email = val('vp_email'), phone = val('vp_phone');
      var err = document.getElementById('vp_err');
      if (!name) { err.textContent = 'Please enter your name.'; err.hidden = false; return; }
      if (!/.+@.+\..+/.test(email)) { err.textContent = 'Please enter a valid email.'; err.hidden = false; return; }
      proceed(id, { name: name, email: email, phone: phone });
    });
  }

  function proceed(id, who) {
    if (!PAY.live) { demoProceed(id, who); return; }
    open('<div class="ic">\u29bf</div><h3>Starting secure checkout\u2026</h3><p>One moment while we set up your payment.</p>');
    fetch('/api/pay/order', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId: id })
    })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Could not start payment.'); return d; }); })
      .then(function (order) {
        loadRzp(function () {
          var opts = {
            key: order.keyId,
            order_id: order.orderId,
            amount: order.amount,
            currency: order.currency,
            name: order.businessName || PAY.businessName,
            description: order.courseName,
            image: PAY.logo,
            prefill: { name: who.name, email: who.email, contact: who.phone },
            notes: { course_id: id },
            theme: { color: PAY.themeColor },
            handler: function (resp) { verify(id, who, resp); },
            modal: { ondismiss: function () { detailsScreen(id); } }
          };
          try { new window.Razorpay(opts).open(); }
          catch (e) { reserve(id, who); }
        });
      })
      .catch(function (e) { reserve(id, who, e.message); });
  }

  function demoProceed(id, who) {
    open('<div class="ic">\u29bf</div><h3>Processing your enrollment\u2026</h3><p>Confirming payment and preparing your private learning dashboard.</p>');
    fetch('/api/pay/demo', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId: id, name: who.name, email: who.email, phone: who.phone })
    })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Could not complete enrollment.'); return d; }); })
      .then(function (d) {
        setTimeout(function () { successRedirect(d.platformUrl || '/learn/', true, d); }, 900);
      })
      .catch(function () { clientDemoSuccess(id, who); });
  }

  function genCode() {
    var ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 6; i++) s += ch.charAt(Math.floor(Math.random() * ch.length));
    return s;
  }
  function clientDemoSuccess(id, who) {
    var c = PAY.courses[id] || { name: 'your course' };
    var code = genCode();
    open(
      '<div class="ic ok">\u2713</div><h3>Payment confirmed!</h3>' +
      '<p>You\u2019re enrolled in <b>' + esc(c.name) + '</b>. <span style="opacity:.7">(Demo \u2014 no real charge.)</span></p>' +
      '<div style="margin:18px 0;padding:16px 18px;border:1px dashed rgba(14,59,46,.30);border-radius:12px;text-align:center;background:#F3F1EA">' +
        '<div style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#5E665C">Your access code</div>' +
        '<b style="font-family:monospace;font-size:26px;letter-spacing:.22em;color:#0E3B2E;display:block;margin-top:6px">' + esc(code) + '</b>' +
      '</div>' +
      '<div class="vrow"><a class="btn btn-solid" href="/learn/">Enter the Academy <span class="arw">\u2192</span></a></div>' +
      '<p class="vnote">To open your learning dashboard, run the site through the server and visit <b>http://localhost:4000</b> \u2014 opening the HTML files directly skips the server.</p>'
    );
  }

  function verify(id, who, resp) {
    open('<div class="ic">\u29bf</div><h3>Confirming your payment\u2026</h3><p>Please wait \u2014 this only takes a second.</p>');
    fetch('/api/pay/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: resp.razorpay_order_id, paymentId: resp.razorpay_payment_id, signature: resp.razorpay_signature,
        courseId: id, name: who.name, email: who.email, phone: who.phone
      })
    })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Verification failed.'); return d; }); })
      .then(function (d) {
        if (d.redirectUrl) { successRedirect(d.redirectUrl, false, d); }
        else if (d.platformUrl) { successRedirect(d.platformUrl, true, d); }
        else { success(id, resp, d); }
      })
      .catch(function () {
        open(
          '<div class="ic">!</div><h3>Payment received</h3>' +
          '<p>Your payment went through, but we couldn\u2019t confirm access automatically. Please email <b>care@drbhaveshchaudhary.com</b> with your payment reference <b>' + esc(resp.razorpay_payment_id || '') + '</b> and we\u2019ll sort it out right away.</p>' +
          '<div class="vrow"><button class="btn btn-solid" data-close>Close</button></div>'
        );
      });
  }

  function codeCard(d) {
    if (!d || !d.accessCode) return '';
    return '<div style="margin:18px 0;padding:16px 18px;border:1px dashed rgba(14,59,46,.30);border-radius:12px;text-align:center;background:#F3F1EA">' +
      '<div style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#5E665C">Your access code</div>' +
      '<b style="font-family:monospace;font-size:26px;letter-spacing:.22em;color:#0E3B2E;display:block;margin-top:6px">' + esc(d.accessCode) + '</b>' +
      '</div>' +
      '<p class="vnote">Save this code. You can sign back in anytime at <b>/learn</b> using your email (<b>' + esc(d.email || '') + '</b>) and this code.</p>';
  }

  function successRedirect(url, isPlatform, d) {
    d = d || {};
    open(
      '<div class="ic ok">\u2713</div><h3>Payment confirmed!</h3>' +
      '<p>You\u2019re enrolled in <b>' + esc(d.courseName || 'your course') + '</b>. ' + (isPlatform ? 'Opening your private learning dashboard now\u2026' : 'Taking you to your course now\u2026') + '</p>' +
      (isPlatform ? codeCard(d) : '') +
      '<div class="vrow"><a class="btn btn-solid" href="' + esc(url) + '">' + (isPlatform ? 'Enter the Academy' : 'Go to my course') + ' <span class="arw">\u2192</span></a></div>'
    );
    setTimeout(function () { window.location.href = url; }, isPlatform ? 2800 : 1800);
  }

  function success(id, resp, d) {
    var c = PAY.courses[id] || { name: 'your course' };
    var ref = resp && resp.razorpay_payment_id ? resp.razorpay_payment_id : '';
    open(
      '<div class="ic ok">\u2713</div><h3>You\u2019re enrolled!</h3>' +
      '<p>Thank you for joining <b>' + esc(c.name) + '</b>. Your learning dashboard is ready.</p>' +
      codeCard(d) +
      (ref ? '<p class="vnote">Payment reference: <b>' + esc(ref) + '</b></p>' : '') +
      '<div class="vrow"><a class="btn btn-solid" href="/learn/">Enter the Academy <span class="arw">\u2192</span></a></div>'
    );
  }

  function reserve(id, who, msg) {
    var c = PAY.courses[id] || { name: 'this course', amount: 0 };
    var subj = encodeURIComponent('Enroll \u2014 ' + c.name);
    var bodyTxt = encodeURIComponent('Hi, I would like to enroll in ' + c.name + '.\nName: ' + (who ? who.name : '') + '\nPhone: ' + (who ? who.phone : ''));
    open(
      '<div class="ic">\u29bf</div><h3>Reserve your place</h3>' +
      (msg ? '<p class="vnote err">' + esc(msg) + '</p>' : '') +
      '<p>Online payment for <b>' + esc(c.name) + '</b> isn\u2019t switched on yet. Reserve now and our team will send you a secure payment link right away.</p>' +
      '<div class="price">' + rupees(c.amount) + '</div>' +
      '<div class="vrow">' +
        '<a href="mailto:care@drbhaveshchaudhary.com?subject=' + subj + '&body=' + bodyTxt + '" class="btn btn-solid">Email to reserve <span class="arw">\u2192</span></a>' +
        '<a href="consultation.html" class="btn btn-line">Book a call</a>' +
      '</div>'
    );
  }

  /* ---------- razorpay loader ---------- */
  function loadRzp(cb) {
    if (window.Razorpay) return cb();
    var s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = cb;
    s.onerror = function () {
      open('<div class="ic">!</div><h3>Connection needed</h3><p>We couldn\u2019t reach the payment gateway. Please check your connection and try again.</p><div class="vrow"><button class="btn btn-solid" data-close>Close</button></div>');
    };
    document.head.appendChild(s);
  }

  /* ---------- public entry + binding ---------- */
  function pay(id) {
    if (!PAY.courses[id]) { console.warn('[VERDA_PAY] Unknown course id:', id); }
    detailsScreen(id);
  }
  window.VERDA_PAY.pay = pay;

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-buy]');
    if (!t) return;
    e.preventDefault();
    pay(t.getAttribute('data-buy'));
  });
})();
