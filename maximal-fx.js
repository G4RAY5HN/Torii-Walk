(function(){
  var G = window.gsap;
  if(!G){ return; }
  window.__mxReady = true;
  if('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var R = G.utils.random;
  function el(tag, cls, html, parent){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; if(parent) parent.appendChild(e); return e; }
  var MX = window.MX = {};

  /* ---------- particle bursts ---------- */
  var fx = el('div','fx',null,document.body);
  var flash = el('div','flash',null,document.body);
  var CHARS = ['福','吉','神','願','祭','光'];
  MX.burst = function(x, y, n, o){
    o = o || {};
    var types = o.types || ['sq','rd','pe','sq','dot'];
    var power = o.power || 1;
    for(var i=0;i<n;i++){
      var t = types[Math.floor(Math.random()*types.length)];
      var p = el('span','pt '+t, t==='ch' ? CHARS[Math.floor(Math.random()*CHARS.length)] : null, fx);
      var ang = o.up ? R(-Math.PI*.95,-Math.PI*.05) : R(0,Math.PI*2);
      var sp = R(80,260)*power, d = R(.9,1.7);
      var dx = Math.cos(ang)*sp, dy = Math.sin(ang)*sp;
      G.set(p,{x:x,y:y,rotation:R(0,360),scale:R(.6,1.3)});
      G.to(p,{x:'+='+dx*1.4,rotation:'+='+R(-540,540),duration:d,ease:'power1.out'});
      G.to(p,{y:'+='+dy,duration:d*.4,ease:'power2.out'});
      G.to(p,{y:'+='+(R(120,300)*(o.gravity||1)),opacity:0,duration:d*.6,delay:d*.4,ease:'power2.in',onComplete:(function(q){return function(){q.remove();}})(p)});
    }
  };
  MX.burstAt = function(node, n, o){
    var r = node.getBoundingClientRect();
    MX.burst(r.left + r.width/2, r.top + r.height/2, n, o);
  };
  MX.shake = function(node, amt){
    if(!node || reduce) return;
    amt = amt || 10;
    G.fromTo(node,{x:-amt, rotation:-amt*.08},{x:0,rotation:0,duration:.7,ease:'elastic.out(1.2,.2)',clearProps:'x,rotation'});
  };
  MX.flash = function(c){ flash.style.background = c || '#fff8e0'; G.fromTo(flash,{opacity:.85},{opacity:0,duration:.7,ease:'power2.out'}); };
  MX.isAuto = function(){ var b=$('#displayBtn'); return b && b.classList.contains('on'); };

  /* ---------- magnetic moulding cursor (flexible outline) ---------- */
  var fine = window.matchMedia('(pointer:fine)').matches;
  if(fine && !reduce){
    document.documentElement.classList.add('has-cur');
    var NSC = 'http://www.w3.org/2000/svg';
    var csvg = document.createElementNS(NSC,'svg'); csvg.setAttribute('class','cur-svg');
    var cpath = document.createElementNS(NSC,'path'); csvg.appendChild(cpath); document.body.appendChild(csvg);
    var SEL = 'a,button,input,[role="button"]';
    var DOT = 8, PAD = 8, STICK_MIN = 10, KAPPA = .5523;
    var mPrev = {x:-100, y:-100}, mSpeed = 0;
    var m = {x:-100, y:-100}, p = {x:-100, y:-100}, v = {x:0, y:0};
    var hw = DOT, hh = DOT, vw = 0, vh = 0, rad = DOT, radT = DOT;
    var B = {t:0,r:0,b:0,l:0}, BV = {t:0,r:0,b:0,l:0}, sh = {x:0,y:0};
    var stuck = null, seen = false;
    function radiusOf(node){ var r = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0; return Math.max(r + PAD/2, 6); }
    function attach(node){ stuck = node; radT = radiusOf(node); csvg.classList.add('stuck'); }
    function detach(){ stuck = null; radT = DOT; csvg.classList.remove('stuck'); }
    window.addEventListener('pointermove', function(e){
      m.x = e.clientX; m.y = e.clientY;
      if(!seen){ seen = true; p.x = m.x; p.y = m.y; csvg.style.opacity = 1; }
      var hit = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if(hit && hit !== stuck) attach(hit);
    }, {passive:true});
    document.addEventListener('pointerleave', function(){ csvg.style.opacity = 0; seen = false; detach(); });
    window.addEventListener('blur', function(){ csvg.style.opacity = 0; seen = false; });

    function spring(cur, vel, target, k, d){ vel = (vel + (target - cur)*k)*d; return [cur + vel, vel]; }
    function shape(cx, cy, w2, h2, r, b, s){
      var L = cx - w2, R = cx + w2, T = cy - h2, Bt = cy + h2, k = r*KAPPA;
      var sx = Math.max(-(w2 - r), Math.min(w2 - r, s.x)), sy = Math.max(-(h2 - r), Math.min(h2 - r, s.y));
      return 'M'+(L+r)+' '+T+
        ' Q'+(cx+sx)+' '+(T - 2*b.t)+' '+(R-r)+' '+T+
        ' C'+(R-r+k)+' '+T+' '+R+' '+(T+r-k)+' '+R+' '+(T+r)+
        ' Q'+(R + 2*b.r)+' '+(cy+sy)+' '+R+' '+(Bt-r)+
        ' C'+R+' '+(Bt-r+k)+' '+(R-r+k)+' '+Bt+' '+(R-r)+' '+Bt+
        ' Q'+(cx+sx)+' '+(Bt + 2*b.b)+' '+(L+r)+' '+Bt+
        ' C'+(L+r-k)+' '+Bt+' '+L+' '+(Bt-r+k)+' '+L+' '+(Bt-r)+
        ' Q'+(L - 2*b.l)+' '+(cy+sy)+' '+L+' '+(T+r)+
        ' C'+L+' '+(T+r-k)+' '+(L+r-k)+' '+T+' '+(L+r)+' '+T+' Z';
    }
    G.ticker.add(function(){
      var tx = m.x, ty = m.y, tw = DOT, th = DOT, tb = {t:0,r:0,b:0,l:0}, ts = {x:0,y:0};
      var k = .5, d = .42, ks = .3, ds = .45;
      mSpeed = mSpeed*.7 + Math.hypot(m.x - mPrev.x, m.y - mPrev.y)*.3; mPrev.x = m.x; mPrev.y = m.y;
      var zone = STICK_MIN + Math.min(mSpeed, 24)*.6;
      if(stuck){
        var r = stuck.getBoundingClientRect();
        var near = m.x >= r.left - zone && m.x <= r.right + zone && m.y >= r.top - zone && m.y <= r.bottom + zone;
        if(!stuck.isConnected || !near || r.width === 0){ detach(); }
        else {
          var cx = r.left + r.width/2, cy = r.top + r.height/2;
          var w2 = r.width/2 + PAD/2, h2 = r.height/2 + PAD/2;
          var dx = m.x - cx, dy = m.y - cy;
          var ex = Math.max(0, Math.abs(dx) - w2), ey = Math.max(0, Math.abs(dy) - h2);
          tx = cx + dx*.06 + Math.sign(dx)*ex*.25; ty = cy + dy*.06 + Math.sign(dy)*ey*.25;
          tw = w2; th = h2;
          var inX = Math.max(-1, Math.min(1, dx / w2)), inY = Math.max(-1, Math.min(1, dy / h2));
          if(dx > 0) tb.r = ex*1.1 + inX*2.5; else tb.l = ex*1.1 - inX*2.5;
          if(dy > 0) tb.b = ey*1.1 + inY*2.5; else tb.t = ey*1.1 - inY*2.5;
          ts.x = dx*.35; ts.y = dy*.35;
          k = .3; d = .5; ks = .26; ds = .5;
        }
      }
      var a = spring(p.x, v.x, tx, k, d); p.x = a[0]; v.x = a[1];
      a = spring(p.y, v.y, ty, k, d); p.y = a[0]; v.y = a[1];
      if(!stuck){
        tw = DOT + Math.min(Math.abs(v.x)*.18, 5);
        th = DOT + Math.min(Math.abs(v.y)*.18, 5);
      } else {
        tb.l += Math.max(0, v.x)*.35; tb.r += Math.max(0, -v.x)*.35;
        tb.t += Math.max(0, v.y)*.35; tb.b += Math.max(0, -v.y)*.35;
      }
      a = spring(hw, vw, tw, ks, ds); hw = Math.max(3, a[0]); vw = a[1];
      a = spring(hh, vh, th, ks, ds); hh = Math.max(3, a[0]); vh = a[1];
      ['t','r','b','l'].forEach(function(s){ var q = spring(B[s], BV[s], Math.max(-6, Math.min(26, tb[s])), .32, .48); B[s] = q[0]; BV[s] = q[1]; });
      sh.x += (ts.x - sh.x)*.25; sh.y += (ts.y - sh.y)*.25;
      rad += (radT - rad)*.25;
      var rr = Math.max(1, Math.min(rad, hw, hh));
      cpath.setAttribute('d', shape(p.x, p.y, hw, hh, rr, B, sh));
    });
  }
  window.addEventListener('pointerdown', function(e){
    if(reduce) return;
    MX.burst(e.clientX, e.clientY, 10, {types:['pe','sq','dot'], power:.55, gravity:.6});
  });

  /* ---------- hero dressing ---------- */
  var heroSec = $('#hero');
  var sun = el('div','sunburst',null,null); heroSec.insertBefore(sun, heroSec.firstChild);
  el('div','hero-waves sei',null,heroSec);
  var kumoSVG = '<svg viewBox="0 0 200 80"><path d="M20 62 Q4 62 6 48 Q8 34 26 38 Q30 18 52 22 Q62 4 86 12 Q104 0 120 16 Q144 8 152 30 Q178 26 184 46 Q196 62 174 64 Z" fill="#fffaf0" stroke="#b48a3c" stroke-width="3"/><path d="M52 40 q10 -10 20 0 M104 30 q12 -12 24 0" fill="none" stroke="#b48a3c" stroke-width="3" stroke-linecap="round"/></svg>';
  [[6,18,1],[72,12,.8],[80,58,1.1],[4,64,.7]].forEach(function(c,i){
    var k = el('div','kumo',kumoSVG,heroSec);
    k.style.left=c[0]+'%'; k.style.top=c[1]+'%'; k.style.width=(200*c[2])+'px';
    if(!reduce) G.to(k,{x:i%2? -70:70, duration:R(7,11), yoyo:true, repeat:-1, ease:'sine.inOut'});
  });
  var hs1 = el('div','hero-seal','参拝',heroSec); hs1.style.right='8%'; hs1.style.top='20%';
  var hs2 = el('div','hero-seal','神社',heroSec); hs2.style.left='7%'; hs2.style.bottom='24%'; hs2.style.width=hs2.style.height='96px'; hs2.style.fontSize='28px';
  if(!reduce){
    G.to(sun,{rotation:360,duration:90,repeat:-1,ease:'none'});
    G.to('.hero-waves',{backgroundPositionX:'+=100px',duration:4,repeat:-1,ease:'none'});
    G.to([hs1,hs2],{rotation:'+=8',duration:3,yoyo:true,repeat:-1,ease:'sine.inOut',stagger:.7});
  }

  /* ---------- marquees between stops ---------- */
  var words = [['鳥居','Torii'],['狛犬','Komainu'],['手水','Purify'],['参道','The path'],['拝殿','Pray'],['本殿','Sanctuary'],['注連縄','Sacred rope'],['御神籤','Fortune'],['絵馬','Wishes'],['神社','Jinja'],['祭','Matsuri'],['道','The way']];
  var marqTweens = [];
  var stopsAll = $$('.stop');
  stopsAll.forEach(function(s,i){
    if(i === stopsAll.length-1) return;
    var m = el('div','marq'+(i%2?' alt':''));
    var start = i % words.length;
    var seq = words.slice(start).concat(words.slice(0,start));
    var html = seq.map(function(w){ return '<span>'+w[0]+' <b>'+w[1]+'</b> ✦</span>'; }).join('');
    m.innerHTML = '<div class="marq-track">'+html+html+'</div>';
    s.parentNode.insertBefore(m, s.nextSibling);
    var tr = $('.marq-track', m);
    var tw = G.fromTo(tr,{xPercent: i%2 ? -50 : 0},{xPercent: i%2 ? 0 : -50, duration:38, repeat:-1, ease:'none'});
    if(reduce) tw.pause();
    marqTweens.push(tw);
  });
  var lastY = window.scrollY, vel = 0;
  G.ticker.add(function(){
    var y = window.scrollY; vel = vel*.88 + (y-lastY)*.12; lastY = y;
    var ts = 1 + Math.min(Math.abs(vel)/6, 7);
    marqTweens.forEach(function(t){ if(!reduce) t.timeScale(ts); });
  });

  /* ---------- seals, flecks ---------- */
  var sealMap = {torii:'門',komainu:'守',temizuya:'清',sando:'灯',haiden:'祈',honden:'秘',shimenawa:'縄',play:'福',matters:'意',timeline:'史'};
  var sealIO = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      sealIO.unobserve(e.target);
      var s = $('.seal', e.target); if(!s || reduce) return;
      G.timeline({delay:.7})
        .fromTo(s,{scale:3.2,opacity:0,rotation:-40},{scale:1,opacity:1,rotation:-12,duration:.32,ease:'power4.in'})
        .add(function(){ document.dispatchEvent(new CustomEvent('mx:seal')); MX.burstAt(s,14,{types:['ink','rd'],power:.6}); MX.shake($('.stop-inner',e.target)||$('.wide',e.target),8); });
    });
  },{threshold:.3});
  stopsAll.forEach(function(s){
    if(sealMap[s.id]){ var se = el('div','seal',sealMap[s.id],s); if(!reduce) G.set(se,{opacity:0}); else G.set(se,{rotation:-12}); sealIO.observe(s); }
    if(s.id==='hero') return;
    for(var i=0;i<14;i++){
      var f = el('span','fleck',null,s);
      f.style.left = R(2,98)+'%'; f.style.top = R(3,97)+'%';
      G.set(f,{rotation:R(0,90),scale:R(.5,1.6)});
      if(!reduce) G.to(f,{y:R(-30,30),rotation:'+='+R(90,270),opacity:R(.3,1),duration:R(3,7),yoyo:true,repeat:-1,ease:'sine.inOut',delay:R(0,3)});
    }
  });

  /* ---------- 3D tilt on framed art ---------- */
  if(fine && !reduce){
    $$('.art').forEach(function(a){
      if(a.closest('#sando')) return;
      var rx = G.quickTo(a,'rotationX',{duration:.6,ease:'power3'}), ry = G.quickTo(a,'rotationY',{duration:.6,ease:'power3'});
      a.addEventListener('pointermove', function(e){
        var r = a.getBoundingClientRect();
        ry(((e.clientX-r.left)/r.width - .5)*14); rx(-((e.clientY-r.top)/r.height - .5)*10);
      });
      a.addEventListener('pointerleave', function(){ rx(0); ry(0); });
    });
  }

  /* ---------- stamp book (goshuin) ---------- */
  var STAMPS = [
    {id:'torii',k:'門',n:'The gate',h:'Tap the torii to pass through'},
    {id:'komainu',k:'守',n:'The guardians',h:'Wake both komainu'},
    {id:'temizuya',k:'清',n:'Purified',h:'Do the 4 washing steps in order'},
    {id:'sando',k:'灯',n:'Lantern path',h:'Light all 8 lanterns'},
    {id:'haiden',k:'祈',n:'The prayer',h:'Finish all 8 prayer steps'},
    {id:'honden',k:'秘',n:'The hidden kami',h:'Knock on the doors 3 times'},
    {id:'shimenawa',k:'縄',n:'Sacred rope',h:'Flutter all 3 paper strips'},
    {id:'omikuji',k:'籤',n:'Fortune',h:'Draw an omikuji'},
    {id:'ema',k:'願',n:'Wish',h:'Hang an ema wish'}
  ];
  var got = {};
  var btn = el('button','book-btn','<span class="bk">御朱印</span><span class="bt"><small>Stamp book</small><strong id="bookCount">0 / '+STAMPS.length+'</strong></span>',document.body);
  btn.setAttribute('aria-label','Open your shrine stamp book');
  var modal = el('div','book-modal',
    '<div class="book-page"><button class="book-close" aria-label="Close">✕</button>'+
    '<h3>御朱印帳 Your stamp book</h3><p class="sub">Shrines give visitors hand-written stamps called goshuin. Collect all nine by trying each stop.</p>'+
    '<div class="finale" id="finale">満願 · Pilgrimage complete! You collected every stamp.</div>'+
    '<div class="slots" id="slots"></div></div>', document.body);
  function renderBook(){
    $('#slots').innerHTML = STAMPS.map(function(s){
      return '<div class="slot'+(got[s.id]?' got':'')+'"><div class="sk">'+s.k+'</div><div class="sh">'+(got[s.id]? s.n : s.h)+'</div></div>';
    }).join('');
    var c = Object.keys(got).length;
    $('#bookCount').textContent = c+' / '+STAMPS.length;
    $('#finale').classList.toggle('show', c===STAMPS.length);
  }
  renderBook();
  function openBook(){ renderBook(); modal.classList.add('open'); G.fromTo('.book-page',{y:60,rotation:-3,opacity:0},{y:0,rotation:0,opacity:1,duration:.6,ease:'back.out(1.6)'}); G.from('.slot',{scale:.6,opacity:0,stagger:.05,duration:.4,ease:'back.out(2)',delay:.15}); }
  function closeBook(){ G.to('.book-page',{y:40,opacity:0,duration:.25,onComplete:function(){ modal.classList.remove('open'); }}); }
  btn.addEventListener('click', openBook);
  modal.addEventListener('click', function(e){ if(e.target===modal || e.target.closest('.book-close')) closeBook(); });

  var toast = el('div','stamp-toast','<div class="tk"></div><div class="tl2"></div>',document.body);
  var queue = [], busy = false;
  MX.award = function(id){
    if(got[id] || MX.isAuto()) return;
    var s = STAMPS.filter(function(x){return x.id===id;})[0]; if(!s) return;
    got[id] = true; queue.push(s); if(!busy) nextToast();
  };
  function nextToast(){
    var s = queue.shift(); if(!s){ busy=false; return; } busy = true;
    $('.tk',toast).textContent = s.k; $('.tl2',toast).textContent = 'Stamp collected · '+s.n;
    var br = btn.getBoundingClientRect();
    var tx = br.left + br.width/2 - window.innerWidth/2, ty = br.top + br.height/2 - window.innerHeight/2;
    G.timeline({onComplete:function(){
        renderBook();
        document.dispatchEvent(new CustomEvent('mx:stampin'));
        G.fromTo(btn,{scale:1.25},{scale:1,duration:.6,ease:'elastic.out(1,.35)'});
        if(Object.keys(got).length===STAMPS.length) finale(); else nextToast();
      }})
      .set(toast,{x:0,y:0,scale:3,rotation:-35,opacity:0})
      .to(toast,{scale:1,rotation:-8,opacity:1,duration:.3,ease:'power4.in'})
      .add(function(){ document.dispatchEvent(new CustomEvent('mx:award',{detail:{id:s.id}})); MX.burst(window.innerWidth/2, window.innerHeight/2, 34, {types:['ink','rd','sq','ch'], power:1.2}); MX.flash('#ffe9d6'); })
      .to(toast,{scale:1.06,duration:.1,yoyo:true,repeat:1})
      .to(toast,{x:tx,y:ty,scale:.12,rotation:20,opacity:.2,duration:.7,ease:'power3.in'},'+=1')
      .set(toast,{opacity:0});
  }
  function finale(){
    busy = false;
    document.dispatchEvent(new CustomEvent('mx:finale'));
    var n = 0, iv = setInterval(function(){
      MX.burst(R(0,window.innerWidth), R(0,window.innerHeight*.5), 30, {types:['sq','rd','pe','ch','ema'], power:1.3});
      if(++n > 8) clearInterval(iv);
    }, 280);
    setTimeout(openBook, 900);
  }
  MX.resetStamps = function(){ got = {}; renderBook(); };

  /* ---------- noren entry curtain ---------- */
  var noren = el('div','noren',
    '<div class="noren-rod"></div>'+
    ['神','社','参','拝'].map(function(c){ return '<div class="noren-panel"><span>'+c+'</span><div class="sei"></div></div>'; }).join('')+
    '<div class="noren-hint"><i>入</i>Tap anywhere to enter</div>', document.body);
  document.documentElement.classList.add('noren-open');
  var panels = $$('.noren-panel', noren);
  var sway = reduce ? null : G.to(panels,{rotation:1.4,duration:2.2,yoyo:true,repeat:-1,ease:'sine.inOut',stagger:{each:.3,from:'center'}});
  G.set('.noren-hint',{xPercent:-50,x:0});
  if(!reduce) G.to('.noren-hint',{y:-8,duration:.9,yoyo:true,repeat:-1,ease:'sine.inOut'});
  var entered = false;
  function enter(){
    if(entered) return; entered = true;
    document.dispatchEvent(new CustomEvent('mx:enter'));
    if(sway) sway.kill();
    window.scrollTo(0,0);
    var tl = G.timeline({onComplete:function(){ noren.style.display='none'; document.documentElement.classList.remove('noren-open'); }});
    tl.to('.noren-hint',{scale:0,opacity:0,duration:.3,ease:'back.in(2)'})
      .to(panels,{
        xPercent:function(i){ return i<2 ? -140-(1-i)*40 : 140+(i-2)*40; },
        rotation:function(i){ return i<2 ? -14 : 14; },
        skewY:function(i){ return i<2 ? 6 : -6; },
        duration:1.1, ease:'power3.inOut', stagger:{each:.06,from:'center'}},'-=.1')
      .to('.noren-rod',{yPercent:-120,duration:.5,ease:'power2.in'},'-=.5')
      .add(function(){ if(window.__heroTl) window.__heroTl.restart(); MX.burst(window.innerWidth/2, window.innerHeight*.4, 60, {types:['pe','pe','sq','ch'], power:1.6}); },'-=.9');
  }
  noren.addEventListener('click', enter);
  window.addEventListener('keydown', function(e){ if(!entered && (e.key==='Enter'||e.key===' ')) enter(); });
  $('#displayBtn').addEventListener('click', function(){ enter(); }, true);

  /* ---------- idle reset for unattended exhibitions ---------- */
  var lastAct = Date.now();
  ['pointerdown','pointermove','wheel','keydown','touchstart'].forEach(function(ev){ window.addEventListener(ev, function(){ lastAct = Date.now(); }, {passive:true}); });
  setInterval(function(){
    if(entered && !MX.isAuto() && Date.now() - lastAct > 120000) location.reload();
  }, 5000);
})();
