/* ============================================================
   VERDA — shared chrome & interactions (vanilla JS)
   ============================================================ */
(function(){
  'use strict';

  var MONO='<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">'+
    '<circle cx="50" cy="50" r="47" stroke="currentColor" stroke-width="2"/>'+
    '<path d="M30 68V32h13c7 0 12 4 12 10 0 5-3 8-7 9 5 1 8 4 8 9 0 7-5 8-13 8H30Zm9-22h4c3 0 4-1 4-3s-1-3-4-3h-4v6Zm0 15h5c3 0 5-1 5-3s-2-3-5-3h-5v6Z" fill="currentColor"/>'+
    '<path d="M58 68 70 32h0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'+
    '</svg>';

  var NAV=[
    {h:'index.html',t:'Home',n:'01'},
    {h:'about.html',t:'About',n:'02'},
    {h:'diabetes-reversal.html',t:'Diabetes Reversal',n:'03'},
    {h:'success-stories.html',t:'Success Stories',n:'04'},
    {h:'academy.html',t:'Academy',n:'05'},
    {h:'course.html',t:'Courses',n:'06'},
    {h:'knowledge-library.html',t:'Knowledge Library',n:'07'},
    {h:'media.html',t:'Media & Speaking',n:'08'},
    {h:'research.html',t:'Research',n:'09'},
    {h:'consultation.html',t:'Book Consultation',n:'10'},
    {h:'contact.html',t:'Contact',n:'11'}
  ];
  var PRIMARY=['index.html','about.html','diabetes-reversal.html','academy.html','knowledge-library.html','media.html'];
  var here=(location.pathname.split('/').pop()||'index.html');if(here==='')here='index.html';
  var darkNav=document.body.hasAttribute('data-darknav');

  /* ---------- inject loader ---------- */
  var firstVisit=!sessionStorage.getItem('verda_seen');
  var loader=document.createElement('div');loader.id='loader';
  loader.innerHTML='<div class="mono">'+MONO+'</div><div class="ld-name">Dr. Bhavesh Chaudhary</div><div class="bar"><i></i></div>';
  document.body.appendChild(loader);
  var bar=loader.querySelector('.bar i');
  var dur=firstVisit?1700:850;var t0=Date.now();
  (function tick(){var p=Math.min((Date.now()-t0)/dur,1);bar.style.width=(p*100)+'%';if(p<1){requestAnimationFrame(tick);}else{loader.classList.add('done');sessionStorage.setItem('verda_seen','1');startReveals();}})();

  /* ---------- custom cursor ---------- */
  if(window.matchMedia('(hover:hover)').matches && window.innerWidth>860){
    document.body.classList.add('has-cursor');
    var cur=document.createElement('div');cur.id='cur';
    var dot=document.createElement('div');dot.id='curDot';
    document.body.appendChild(cur);document.body.appendChild(dot);
    var mx=innerWidth/2,my=innerHeight/2,cx=mx,cy=my;
    window.addEventListener('mousemove',function(e){mx=e.clientX;my=e.clientY;dot.style.transform='translate('+mx+'px,'+my+'px)';});
    (function loop(){cx+=(mx-cx)*0.18;cy+=(my-cy)*0.18;cur.style.transform='translate('+cx+'px,'+cy+'px)';requestAnimationFrame(loop);})();
    document.addEventListener('mouseover',function(e){if(e.target.closest('a,button,.hoverable,summary,[data-hover]'))cur.classList.add('grow');});
    document.addEventListener('mouseout',function(e){if(e.target.closest('a,button,.hoverable,summary,[data-hover]'))cur.classList.remove('grow');});
  }

  /* ---------- inject nav ---------- */
  var nav=document.createElement('header');nav.id='nav';if(darkNav)nav.classList.add('ondark');
  var links='';PRIMARY.forEach(function(h){var item=NAV.find(function(x){return x.h===h;});if(item){links+='<a href="'+item.h+'"'+(item.h===here?' class="active"':'')+'>'+item.t+'</a>';}});
  nav.innerHTML='<a class="brand" href="index.html"><span class="m">'+MONO+'</span><span>Dr. Bhavesh Chaudhary<small>Diabetes Reversal</small></span></a>'+
    '<nav class="links">'+links+'</nav>'+
    '<div class="right"><a href="/patient/" class="nav-portal" style="font-family:var(--display,inherit);font-size:13px;font-weight:500;margin-right:16px;opacity:.85">Patient Login</a>'+
    '<a href="consultation.html" class="btn btn-honey" style="padding:11px 22px">Book Consultation</a>'+
    '<button class="menu-btn" id="menuBtn">Menu<span class="bars"><i></i><i></i></span></button></div>';
  document.body.appendChild(nav);

  /* nav scroll behaviour */
  var lastY=0;
  window.addEventListener('scroll',function(){var y=window.scrollY;nav.classList.toggle('solid',y>40);if(y>lastY&&y>400){nav.classList.add('hide');}else{nav.classList.remove('hide');}lastY=y;},{passive:true});

  /* ---------- fullscreen menu ---------- */
  var menu=document.createElement('div');menu.id='menu';
  var ml='';NAV.forEach(function(x){ml+='<a href="'+x.h+'"><span class="n">'+x.n+'</span>'+x.t+'</a>';});
  menu.innerHTML='<button class="close" id="menuClose">Close ✕</button>'+
    '<div class="mlist">'+ml+'</div>'+
    '<div class="mside">'+
      '<div class="blk"><div class="label">Patient Portal</div><a href="/patient/">Sign in / Register →</a></div>'+
      '<div class="blk"><div class="label">Appointments</div><a href="tel:+919000000000">+91 90000 00000</a></div>'+
      '<div class="blk"><div class="label">Email</div><a href="mailto:care@drbhaveshchaudhary.com">care@drbhaveshchaudhary.com</a></div>'+
      '<div class="blk"><div class="label">Studio</div><p>Bodakdev, Ahmedabad</p></div>'+
      '<div class="blk"><div class="label">Follow</div><p>Instagram · YouTube · LinkedIn</p></div>'+
    '</div>';
  document.body.appendChild(menu);
  var stagger=menu.querySelectorAll('.mlist a');
  function openMenu(){menu.classList.add('open');document.body.classList.add('no-scroll');stagger.forEach(function(a,i){a.style.transitionDelay=(0.15+i*0.045)+'s';});}
  function closeMenu(){menu.classList.remove('open');document.body.classList.remove('no-scroll');stagger.forEach(function(a){a.style.transitionDelay='0s';});}
  document.getElementById('menuBtn').addEventListener('click',openMenu);
  document.getElementById('menuClose').addEventListener('click',closeMenu);

  /* ---------- footer ---------- */
  var foot=document.createElement('footer');foot.id='footer';
  var fcol1='';NAV.slice(0,6).forEach(function(x){fcol1+='<a href="'+x.h+'">'+x.t+'</a>';});
  var fcol2='';NAV.slice(6).forEach(function(x){fcol2+='<a href="'+x.h+'">'+x.t+'</a>';});
  foot.innerHTML='<div class="top">'+
    '<div class="big">Let’s rewrite<br>your <em>health story</em>.<div style="margin-top:28px"><a href="consultation.html" class="btn btn-honey">Book a consultation <span class="arw">→</span></a></div></div>'+
    '<div class="col"><h5>Explore</h5>'+fcol1+'</div>'+
    '<div class="col"><h5>More</h5>'+fcol2+'</div>'+
    '</div>'+
    '<div class="base"><span class="brand"><span class="m">'+MONO+'</span>Dr. Bhavesh Chaudhary</span><span>© 2026 · Crafted with care · Ahmedabad, India</span></div>';
  document.body.appendChild(foot);

  /* ---------- page transition curtain ---------- */
  var curtain=document.createElement('div');curtain.id='curtain';document.body.appendChild(curtain);
  document.addEventListener('click',function(e){
    var a=e.target.closest('a');if(!a)return;
    var href=a.getAttribute('href');if(!href)return;
    if(a.target==='_blank'||href.startsWith('#')||href.startsWith('mailto')||href.startsWith('tel')||href.startsWith('http'))return;
    if(href===here){e.preventDefault();closeMenu();return;}
    e.preventDefault();closeMenu();curtain.classList.add('in');
    setTimeout(function(){window.location.href=href;},560);
  });
  window.addEventListener('pageshow',function(ev){if(ev.persisted){curtain.className='';}});

  /* ---------- reveals ---------- */
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:0.12,rootMargin:'0px 0px -8% 0px'});
  function observeAll(){document.querySelectorAll('.reveal,.clip').forEach(function(el){if(!el.hasAttribute('data-hero'))io.observe(el);});}
  function startReveals(){document.querySelectorAll('[data-hero]').forEach(function(el,i){setTimeout(function(){el.classList.add('in');},80+i*90);});}
  observeAll();

  /* ---------- counters ---------- */
  var cio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){animate(e.target);cio.unobserve(e.target);}});},{threshold:0.6});
  document.querySelectorAll('[data-count]').forEach(function(el){cio.observe(el);});
  function animate(el){
    var target=parseFloat(el.getAttribute('data-count'));var dec=parseInt(el.getAttribute('data-dec')||'0',10);
    var suffix=el.getAttribute('data-suffix')||'';var prefix=el.getAttribute('data-prefix')||'';
    var dur=1700,s=Date.now();
    (function run(){var p=Math.min((Date.now()-s)/dur,1);var e=1-Math.pow(1-p,3);var v=target*e;
      el.textContent=prefix+(dec?v.toFixed(dec):Math.round(v).toLocaleString('en-IN'))+suffix;
      if(p<1)requestAnimationFrame(run);else el.textContent=prefix+(dec?target.toFixed(dec):Math.round(target).toLocaleString('en-IN'))+suffix;})();
  }

  /* ---------- parallax on image frames ---------- */
  var px=[];document.querySelectorAll('[data-parallax]').forEach(function(el){px.push({el:el,s:parseFloat(el.getAttribute('data-parallax'))||0.06,img:el.querySelector('img')||el});});
  if(px.length){window.addEventListener('scroll',function(){var vh=innerHeight;px.forEach(function(o){var r=o.el.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;var off=(r.top+r.height/2-vh/2)*o.s*-1;var tgt=o.img;if(tgt.tagName==='IMG'){tgt.style.transform='scale(1.12) translateY('+off+'px)';}else{tgt.style.transform='translateY('+off+'px)';}});},{passive:true});}

})();
