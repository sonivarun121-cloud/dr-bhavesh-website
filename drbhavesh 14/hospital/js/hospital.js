/* Aatmiya Care — motion engine v2 */
(function(){
  'use strict';
  var doc=document;

  /* year */
  doc.querySelectorAll('[data-year]').forEach(function(el){el.textContent=new Date().getFullYear();});

  /* sticky nav */
  var nav=doc.querySelector('.nav');
  function onScroll(){ if(nav){ nav.classList.toggle('scrolled', window.scrollY>28); } parallax(); }
  window.addEventListener('scroll', onScroll, {passive:true});

  /* mobile menu */
  var tog=doc.querySelector('.nav-toggle'), mob=doc.querySelector('.mobile');
  if(tog&&mob){
    tog.addEventListener('click',function(){ mob.classList.toggle('open'); doc.body.classList.toggle('lock'); });
    mob.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){mob.classList.remove('open');doc.body.classList.remove('lock');});});
  }

  /* reveal on scroll */
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
  },{threshold:.14, rootMargin:'0px 0px -8% 0px'});
  doc.querySelectorAll('.reveal,.clipUp').forEach(function(el){io.observe(el);});

  /* parallax (hero bg + [data-para]) */
  var heroBg=doc.querySelector('.hero-bg img');
  var paras=[].slice.call(doc.querySelectorAll('[data-para]'));
  function parallax(){
    var y=window.scrollY;
    if(heroBg){ heroBg.style.transform='translateY('+(y*0.28)+'px)'; }
    paras.forEach(function(el){
      var r=el.getBoundingClientRect(), speed=parseFloat(el.getAttribute('data-para'))||0.1;
      var off=(r.top+r.height/2 - window.innerHeight/2);
      el.style.transform='translateY('+(-off*speed)+'px)';
    });
  }

  /* count up */
  function fmt(n){ return n.toLocaleString('en-IN'); }
  var counted=new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(!e.isIntersecting) return;
      var el=e.target, target=parseFloat(el.getAttribute('data-count'))||0, suf=el.getAttribute('data-suffix')||'', dur=1500, t0=null;
      function tick(ts){ if(!t0)t0=ts; var p=Math.min((ts-t0)/dur,1); var ease=1-Math.pow(1-p,3); el.textContent=fmt(Math.floor(ease*target))+suf; if(p<1)requestAnimationFrame(tick); else el.textContent=fmt(target)+suf; }
      requestAnimationFrame(tick); counted.unobserve(el);
    });
  },{threshold:.5});
  doc.querySelectorAll('[data-count]').forEach(function(el){counted.observe(el);});

  /* accordion */
  doc.querySelectorAll('.acc-q').forEach(function(q){
    q.addEventListener('click',function(){
      var item=q.closest('.acc-item'), a=item.querySelector('.acc-a'), open=item.classList.contains('open');
      var sib=item.parentElement.querySelectorAll('.acc-item.open');
      sib.forEach(function(s){ s.classList.remove('open'); s.querySelector('.acc-a').style.maxHeight=null; });
      if(!open){ item.classList.add('open'); a.style.maxHeight=a.scrollHeight+'px'; }
    });
  });

  /* appointment form (demo) */
  var form=doc.querySelector('#appt-form');
  if(form){
    form.addEventListener('submit',function(ev){
      ev.preventDefault();
      var name=(form.querySelector('[name=name]')||{}).value||'there';
      var first=name.trim().split(' ')[0];
      var ok=doc.querySelector('.form-ok'), nm=doc.querySelector('[data-name]');
      if(nm)nm.textContent=first;
      form.style.display='none';
      if(ok)ok.classList.add('show');
      window.scrollTo({top:window.scrollY-40,behavior:'smooth'});
    });
  }

  onScroll();
})();
