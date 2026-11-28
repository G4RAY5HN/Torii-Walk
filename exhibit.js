(function(){
  var G = window.gsap;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var stops = $$('.stop');
  function emit(n,d){ document.dispatchEvent(new CustomEvent('mx:'+n,{detail:d||{}})); }

  /* ---------- split headings into words/chars ---------- */
  $$('[data-split]').forEach(function(el){
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function(w){
      return '<span class="w">' + Array.from(w).map(function(c){return '<span class="c">'+c+'</span>'}).join('') + '</span>';
    }).join(' ');
  });

  /* ---------- lantern nav ---------- */
  var nav = $('#lanterns');
  stops.forEach(function(s,i){
    var b = document.createElement('button');
    b.className = 'lantern'; b.setAttribute('aria-label', s.dataset.title);
    b.innerHTML = '<span>' + s.dataset.title + '</span>';
    b.addEventListener('click', function(){ stopAuto(); goTo(i); });
    nav.appendChild(b);
  });
  var lanterns = $$('.lantern');
  var current = 0;
  function setActive(i){
    current = i;
    lanterns.forEach(function(l,j){ l.classList.toggle('lit', j<=i); });
  }

  /* ---------- smooth scroll to a stop ---------- */
  var scrollTween;
  function goTo(i, dur){
    var y = stops[i].offsetTop;
    if(!G || reduce){ window.scrollTo(0,y); return; }
    if(scrollTween) scrollTween.kill();
    var o = {y: window.scrollY};
    scrollTween = G.to(o,{y:y, duration: dur||1.6, ease:'power3.inOut', onUpdate:function(){ window.scrollTo(0,o.y); }});
  }

  if(!G){ setActive(0); bindInteractions(); return; }

  /* ---------- hero entrance ---------- */
  G.set('.hero .kanji-bg',{x:0,y:0,xPercent:-50,yPercent:-50});
  var hero = G.timeline({paused:true, defaults:{ease:'expo.out'}});
  window.__heroTl = hero;
  setTimeout(function(){ if(!window.__mxReady) hero.play(); }, 1500);
  if(!reduce){
    hero.from('.hero .sun',{scale:.5,opacity:0,y:70,transformOrigin:'50% 50%',duration:1.6,stagger:.15})
      .from('#pillarL,#pillarR',{scaleY:0,transformOrigin:'50% 100%',duration:1,ease:'power4.out',stagger:.12},'-=1.1')
      .from('#baseL,#baseR',{opacity:0,y:12,duration:.4},'-=.5')
      .from('#nuki',{scaleX:0,transformOrigin:'50% 50%',duration:.8,ease:'power3.inOut'},'-=.35')
      .from('#gakuzuka',{scaleY:0,transformOrigin:'50% 100%',duration:.4,ease:'back.out(2)'},'-=.2')
      .from('#shimaki',{scaleX:0,transformOrigin:'50% 50%',duration:.6,ease:'power3.out'},'-=.1')
      .from('#kasagi',{y:-120,opacity:0,duration:1.1,ease:'bounce.out'},'-=.25')
      .from('.hero h1 .c',{yPercent:115,rotate:10,opacity:0,duration:.9,stagger:.035},'-=.7')
      .from('.hero-sub',{y:24,opacity:0,duration:.8},'-=.5')
      .from('.hero-cta',{y:16,opacity:0,duration:.6},'-=.5')
      .from('.hero .kanji-bg',{scale:1.3,opacity:0,duration:2.4,ease:'power2.out'},0);
    G.fromTo('.hero-cta .arrow',{scaleY:0},{scaleY:1,duration:1.1,ease:'power2.inOut',repeat:-1,yoyo:true,delay:3});
  }

  /* ---------- section reveals ---------- */
  var revealTls = new Map();
  stops.forEach(function(sec){
    if(sec.id==='hero') return;
    var tl = G.timeline({paused:true, defaults:{ease:'power3.out'}});
    var chars = $$('[data-split] .c', sec);
    var ups = $$('[data-up]', sec);
    var pops = $$('[data-pop]', sec);
    var draws = $$('[data-draw]', sec);
    draws.forEach(function(p){
      var len = p.getTotalLength ? p.getTotalLength() : 400;
      G.set(p,{strokeDasharray:len, strokeDashoffset:len});
    });
    if(pops.length) tl.from(pops,{scale:0,opacity:0,transformOrigin:'50% 100%',duration:.8,ease:'back.out(1.6)',stagger:.07},0);
    if(draws.length) tl.to(draws,{strokeDashoffset:0,duration:1.3,ease:'power2.inOut',stagger:.15},0.1);
    if(chars.length) tl.from(chars,{yPercent:110,opacity:0,rotate:6,duration:.75,ease:'power4.out',stagger:.018},0.05);
    if(ups.length) tl.from(ups,{y:34,opacity:0,duration:.75,stagger:.07},0.3);
    if(sec.id==='matters') tl.add(countUp, 0.4);
    if(sec.id==='timeline') addTimeline(tl);
    if(reduce) tl.progress(1);
    revealTls.set(sec, tl);
  });

  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){
        var tl = revealTls.get(e.target);
        if(tl && !tl.played){ tl.played = true; tl.play(); }
        setActive(stops.indexOf(e.target));
        if(auto && e.target.dataset.title) onArrive(e.target);
      }
    });
  },{threshold:.35});
  stops.forEach(function(s){ io.observe(s); });
  window.addEventListener('beforeprint', function(){ revealTls.forEach(function(tl){ tl.progress(1); }); });

  /* ---------- count-up stats ---------- */
  function countUp(){
    $$('[data-count]').forEach(function(el){
      var n = +el.dataset.count, o = {v:0};
      G.to(o,{v:n,duration:2.2,ease:'power2.out',onUpdate:function(){
        var v = Math.round(o.v);
        var txt = (n>=1000 && n!==1946) ? v.toLocaleString('en-AU') : String(v);
        el.textContent = (el.dataset.pre||'') + txt + (el.dataset.suf||'');
      }});
    });
  }

  /* ---------- timeline ---------- */
  function addTimeline(tl){
    var vertical = window.matchMedia('(max-width:900px)').matches;
    tl.from('.tl-line', vertical ? {scaleY:0,duration:1.6,ease:'power2.inOut'} : {scaleX:0,duration:1.6,ease:'power2.inOut'}, 0.3);
    tl.from('.tl-item',{y:30,opacity:0,duration:.6,stagger:.12,ease:'back.out(1.5)'}, 0.5);
  }

  /* ---------- ambient loops ---------- */
  if(!reduce){
    G.fromTo('.drop',{y:0,opacity:1},{y:30,opacity:0,duration:.9,ease:'power1.in',repeat:-1,stagger:.3});
    G.fromTo('.ring',{scale:.4,opacity:.9,transformOrigin:'50% 50%'},{scale:4,opacity:0,duration:1.4,repeat:-1,ease:'power1.out'});
    G.fromTo('.shide-s',{rotation:-5},{rotation:5,duration:2.2,ease:'sine.inOut',repeat:-1,yoyo:true,stagger:.4,transformOrigin:'50% 0%'});
    G.to('.twist',{strokeDashoffset:-36,duration:2,ease:'none',repeat:-1});
    $$('#sando .glow circle').forEach(function(c){
      G.to(c,{opacity:G.utils.random(.2,.7),scale:G.utils.random(.85,1.15),transformOrigin:'50% 50%',duration:G.utils.random(.3,.8),repeat:-1,yoyo:true,ease:'sine.inOut'});
    });
    G.fromTo('#walker',{x:0,y:0,scale:1},{x:55,y:-250,scale:.3,transformOrigin:'50% 100%',duration:9,ease:'none',repeat:-1});
    G.to('.aura',{opacity:.28,scale:1.06,transformOrigin:'50% 50%',duration:2.4,yoyo:true,repeat:-1,ease:'sine.inOut'});
    G.to('#gapGlow',{opacity:.45,duration:1.1,yoyo:true,repeat:-1,ease:'sine.inOut'});
    G.to('#torii .sparkle circle',{y:-20,opacity:0,duration:2,repeat:-1,stagger:{each:.5,repeat:-1},ease:'power1.out'});
    G.to('#komainu .wisp circle',{x:function(i){return i%2? 60:-60},opacity:0,duration:2.6,repeat:-1,stagger:.6,ease:'power2.out'});


    /* petals */
    var pw = $('#petals');
    for(var i=0;i<12;i++){
      var p = document.createElement('span'); p.className='petal'; pw.appendChild(p);
      (function fall(el, first){
        G.set(el,{x:G.utils.random(0,window.innerWidth), y:first?G.utils.random(-window.innerHeight,0):-30, rotation:G.utils.random(0,360), scale:G.utils.random(.6,1.2)});
        G.to(el,{y:window.innerHeight+40, x:'-='+G.utils.random(80,260), rotation:'+='+G.utils.random(240,720), duration:G.utils.random(9,17), ease:'none', onComplete:function(){ fall(el,false); }});
      })(p, true);
    }
  }

  /* ---------- scroll-linked: progress, hero walk-through, parallax kanji ---------- */
  var prog = $('#progress');
  var heroArt = $('#heroArt');
  var kanjis = $$('.stop:not(.hero) .kanji-bg').map(function(k){
    G.set(k,{x:0,y:0,xPercent: k.parentNode.id==='outro' ? -50 : 0, yPercent:-50});
    return {el:k, set:G.quickTo(k,'y',{duration:.8,ease:'power3'})};
  });
  var heroScale = G.quickTo(heroArt,'scale',{duration:.6,ease:'power3'});
  function onScroll(){
    var max = document.documentElement.scrollHeight - window.innerHeight;
    G.set(prog,{scaleX: max>0 ? window.scrollY/max : 0});
    if(reduce) return;
    var h = Math.min(window.scrollY/window.innerHeight, 1.2);
    heroScale(1 + h*1.4);
    G.set(heroArt,{opacity: 1 - h*0.9});
    kanjis.forEach(function(k){
      var r = k.el.parentNode.getBoundingClientRect();
      k.set(((r.top + r.height/2) - window.innerHeight/2) * -0.25);
    });
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  /* ---------- display mode (auto-play loop) ---------- */
  var auto = false, autoTimer = null, btn = $('#displayBtn');
  var dwell = {haiden:13000, play:11000, matters:9000, timeline:10000};
  function scheduleNext(){
    clearTimeout(autoTimer);
    var id = stops[current].id;
    autoTimer = setTimeout(function(){
      if(!auto) return;
      var next = (current + 1) % stops.length;
      if(next===0) autoRound++;
      goTo(next, next===0 ? 2.6 : 1.8);
      setActive(next);
      setTimeout(function(){ if(auto){ onArrive(stops[next]); } }, 1900);
    }, dwell[id] || 7500);
  }
  function onArrive(sec){
    if(!auto) return;
    if(sec._arrived === autoRound) return;
    sec._arrived = autoRound;
    if(sec.id==='haiden'){ resetPrayer(); var k=0; var iv=setInterval(function(){ if(!auto||k>=prayerSteps.length){clearInterval(iv);return;} nextPrayer(); k++; }, 1300); }
    if(sec.id==='play'){ drawFortune(); }
    if(sec.id==='honden'){ setTimeout(knockDoors, 1500); }
    scheduleNext();
  }
  var autoRound = 0;
  function startAuto(){
    auto = true; autoRound++; btn.classList.add('on'); btn.textContent = '■ Stop display';
    stops.forEach(function(s){ s._arrived = null; });
    onArrive(stops[current]);
  }
  function stopAuto(){
    if(!auto) return;
    auto = false; clearTimeout(autoTimer); btn.classList.remove('on'); btn.textContent = '▶ Display mode';
    if(scrollTween) scrollTween.kill();
  }
  btn.addEventListener('click', function(){ auto ? stopAuto() : startAuto(); });
  ['wheel','touchstart','keydown'].forEach(function(ev){
    window.addEventListener(ev, function(e){ if(e.target && e.target.closest && e.target.closest('#displayBtn')) return; stopAuto(); }, {passive:true});
  });

  bindInteractions();

  /* ================= interactions ================= */
  var prayerSteps, prayerIdx, resetPrayer, nextPrayer, drawFortune, knockDoors;
  function bindInteractions(){
    /* ---- prayer ---- */
    prayerSteps = [
      {k:'coin', t:'Offer a coin', d:'Place it politely in the offering box. Five yen is thought to be lucky.'},
      {k:'bell', t:'Ring the bell', d:'Shake the rope so the bell rings.'},
      {k:'bow',  t:'Bow', d:'One deep bow.'},
      {k:'bow',  t:'Bow again', d:'A second deep bow.'},
      {k:'clap', t:'Clap', d:'One clap.'},
      {k:'clap', t:'Clap again', d:'A second clap.'},
      {k:'pray', t:'Pray silently', d:'Hands together. Make your wish quietly, in your heart.'},
      {k:'bow',  t:'Final bow', d:'One last bow. That’s nirei nihaku ichirei!'}
    ];
    var dots = $('#prayDots'), title = $('#prayTitle'), desc = $('#prayDesc'), pbtn = $('#prayBtn');
    prayerSteps.forEach(function(s,i){ var d=document.createElement('span'); d.textContent=i+1; dots.appendChild(d); });
    var dotEls = $$('span', dots);
    prayerIdx = 0;
    resetPrayer = function(){
      prayerIdx = 0; pbtn.textContent = 'Next step';
      dotEls.forEach(function(d){ d.className=''; });
      title.textContent = 'Ready?'; desc.textContent = 'Eight small steps. Tap “Next step” to begin.';
    };
    nextPrayer = function(){
      if(prayerIdx >= prayerSteps.length){ resetPrayer(); return; }
      var s = prayerSteps[prayerIdx];
      dotEls.forEach(function(d,j){ d.className = j<prayerIdx ? 'done' : (j===prayerIdx ? 'now' : ''); });
      title.textContent = s.t; desc.textContent = s.d;
      if(G){
        G.fromTo('.pray-card',{y:8,opacity:.4},{y:0,opacity:1,duration:.4,ease:'power2.out'});
        if(s.k==='coin') G.fromTo('#coin',{y:-90,opacity:1},{y:0,duration:.8,ease:'bounce.out',onComplete:function(){ G.to('#coin',{opacity:0,duration:.3}); }});
        if(s.k==='bell'){
          G.fromTo('#bellG',{rotation:-16},{rotation:0,duration:1.8,ease:'elastic.out(1,.25)',svgOrigin:'200 198'});
          ripple(0.5, 0.52);
        }
        if(s.k==='bow') G.fromTo('#visitor',{rotation:0},{rotation:-30,duration:.45,yoyo:true,repeat:1,ease:'power2.inOut',svgOrigin:'322 364'});
        if(s.k==='clap'){ ripple(0.8, 0.8); G.fromTo('#pan',{left:'72%',top:'58%',scale:.4,opacity:1,rotate:-10},{top:'44%',scale:1.2,opacity:0,rotate:6,duration:.9,ease:'power2.out'}); }
        if(s.k==='pray') G.fromTo('#haidenGlow',{opacity:0},{opacity:.55,duration:1,yoyo:true,repeat:1,ease:'sine.inOut'});
      }
      prayerIdx++;
      if(prayerIdx >= prayerSteps.length){ dotEls.forEach(function(d){ d.className='done'; }); pbtn.textContent = 'Start again'; }
      emit('prayer',{k:s.k, done: prayerIdx >= prayerSteps.length});
    };
    function ripple(xf, yf){
      ['#ripple1','#ripple2'].forEach(function(id,i){
        G.fromTo(id,{left:(xf*100)+'%',top:(yf*100)+'%',scale:.2,opacity:.9},{scale:2.6,opacity:0,duration:1,delay:i*.18,ease:'power2.out'});
      });
    }
    pbtn.addEventListener('click', function(){ stopAuto(); nextPrayer(); });

    /* ---- honden doors ---- */
    var msg = $('#hondenMsg');
    knockDoors = function(){
      emit('knock');
      if(!G){ msg.style.opacity=1; msg.style.transform='none'; return; }
      var tl = G.timeline();
      tl.to('#doorL',{x:-3,duration:.06,yoyo:true,repeat:5})
        .to('#doorR',{x:3,duration:.06,yoyo:true,repeat:5},0)
        .fromTo('#gapGlow',{opacity:1},{opacity:.2,duration:.3,yoyo:true,repeat:1},0)
        .to(msg,{opacity:1,y:0,duration:.6,ease:'power3.out'},.4);
    };
    $('#doorBtn').addEventListener('click', function(){ stopAuto(); knockDoors(); });

    /* ---- omikuji ---- */
    var fortunes = [
      {k:'大吉', r:'Daikichi', m:'Great good luck! Keep this one with you.', good:true},
      {k:'中吉', r:'Chūkichi', m:'Middle good luck. Things are looking up.', good:true},
      {k:'小吉', r:'Shōkichi', m:'Small good luck. Little wins add up.', good:true},
      {k:'吉',   r:'Kichi',    m:'Good luck. A calm, steady path ahead.', good:true},
      {k:'末吉', r:'Suekichi', m:'Future good luck. Be patient.', good:true},
      {k:'凶',   r:'Kyō',      m:'Bad luck. Tie it to the branch to leave it behind.', good:false},
      {k:'大凶', r:'Daikyō',   m:'Great bad luck! Definitely tie this one up.', good:false}
    ];
    var fEl = $('#fortune'), tieBtn = $('#tieBtn'), branch = $('#branch');
    var knots = +(localStorage.getItem('omikuji-knots')||0);
    function renderKnots(){
      $$('.knot', branch).forEach(function(k){ k.remove(); });
      for(var i=0;i<Math.min(knots,22);i++){ var k=document.createElement('span'); k.className='knot'; k.style.left=(4+i*4.2)+'%'; k.style.transform='rotate('+((i*37)%14-7)+'deg)'; branch.appendChild(k); }
      $('#knotCount').textContent = 'Tied fortunes: ' + knots;
    }
    renderKnots();
    var lastBad = false;
    drawFortune = function(){
      var f = fortunes[Math.floor(Math.random()*fortunes.length)];
      tieBtn.style.display = 'none'; lastBad = !f.good;
      if(!G){ show(); return; }
      var tl = G.timeline();
      tl.to(fEl,{opacity:0,duration:.2})
        .to('#kujiBox',{rotation:16,duration:.07,yoyo:true,repeat:9,ease:'sine.inOut'})
        .to('#kujiBox',{rotation:0,duration:.2})
        .fromTo('#kujiStick',{y:0},{y:-62,duration:.5,ease:'back.out(2)'})
        .add(show)
        .fromTo(fEl,{scaleY:0,opacity:0},{scaleY:1,opacity:1,duration:.6,ease:'power3.out'})
        .from('#fk',{scale:2.2,opacity:0,duration:.6,ease:'expo.out'},'-=.3')
        .to('#kujiStick',{y:0,duration:.4},'+=.4');
      function show(){
        $('#fk').textContent=f.k; $('#fr').textContent=f.r; $('#fm').textContent=f.m;
        fEl.style.opacity=1;
        emit('fortune',{k:f.k, good:f.good});
        if(!f.good){ tieBtn.style.display='inline-block'; if(auto) setTimeout(tie, 2200); }
      }
    };
    function tie(){
      if(!lastBad) return; lastBad=false;
      tieBtn.style.display='none';
      knots++; localStorage.setItem('omikuji-knots', knots);
      emit('tie');
      if(G){
        G.to(fEl,{y:120,scale:.2,rotation:20,opacity:0,duration:.7,ease:'power3.in',onComplete:function(){ G.set(fEl,{y:0,scale:1,rotation:0}); renderKnots(); var ks=$$('.knot',branch); var last=ks[ks.length-1]; if(last) G.from(last,{scaleY:0,transformOrigin:'50% 0%',duration:.5,ease:'back.out(3)'}); }});
      } else { fEl.style.opacity=0; renderKnots(); }
    }
    $('#kujiBtn').addEventListener('click', function(){ stopAuto(); drawFortune(); });
    tieBtn.addEventListener('click', function(){ stopAuto(); tie(); });

    /* ---- ema ---- */
    var board = $('#emaBoard');
    var seed = ['Pass my exams', 'Good health for my family', 'Safe travels', 'Find true love'];
    var wishes;
    try{ wishes = JSON.parse(localStorage.getItem('ema-wishes')) || seed.slice(); }catch(e){ wishes = seed.slice(); }
    function plaque(text, animate){
      var e = document.createElement('div'); e.className='ema'; e.textContent=text;
      var rot = (Math.random()*8-4);
      e.style.transform='rotate('+rot+'deg)';
      board.insertBefore(e, board.firstChild);
      while(board.children.length > 15) board.removeChild(board.lastChild);
      if(animate && G) G.from(e,{y:-140,rotation:rot-40,scale:.4,opacity:0,duration:1,ease:'elastic.out(1,.55)'});
    }
    wishes.slice(-15).forEach(function(w){ plaque(w,false); });
    $('#emaForm').addEventListener('submit', function(ev){
      ev.preventDefault(); stopAuto();
      var inp = $('#emaInput'), v = inp.value.trim();
      if(!v){ if(G) G.fromTo(inp,{x:-6},{x:0,duration:.4,ease:'elastic.out(1,.3)'}); return; }
      wishes.push(v); wishes = wishes.slice(-30);
      try{ localStorage.setItem('ema-wishes', JSON.stringify(wishes)); }catch(e){}
      plaque(v,true); inp.value='';
      emit('ema');
    });

    /* ---- again ---- */
    $('#againBtn').addEventListener('click', function(){ goTo(0, 2.4); });
  }
})();
