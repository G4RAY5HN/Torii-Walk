(function(){
  var G = window.gsap, MX = window.MX;
  if(!G || !MX) return;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var R = G.utils.random;
  function hint(sec, text, before){
    var h = document.createElement('div'); h.className='hint'; h.innerHTML = text;
    var anchor = before ? $(before, sec) : $('.lede', sec);
    if(before) anchor.parentNode.insertBefore(h, anchor); else anchor.parentNode.insertBefore(h, anchor.nextSibling);
    return h;
  }
  function pulse(node){ G.fromTo(node,{scale:1.12},{scale:1,duration:.5,ease:'elastic.out(1,.4)'}); }

  /* ---------- 1. Torii: step through ---------- */
  var tSec = $('#torii'), tArt = $('.art', tSec), tSvg = $('svg', tArt);
  tArt.setAttribute('data-click','');
  hint(tSec,'Tap the gate to step through');
  var passing = false;
  tArt.addEventListener('click', function(){
    if(passing) return; passing = true;
    G.timeline({onComplete:function(){ passing=false; }})
      .to(tSvg,{scale:2.6,opacity:0,duration:.7,ease:'power3.in',transformOrigin:'50% 60%'})
      .add(function(){ MX.flash('#fff1d6'); MX.burstAt(tArt, 40, {types:['pe','pe','sq','ch'], power:1.3}); MX.award('torii'); })
      .fromTo(tSvg,{scale:.5,opacity:0},{scale:1,opacity:1,duration:.9,ease:'expo.out'});
  });

  /* ---------- 2. Komainu: wake the guardians ---------- */
  var kSec = $('#komainu'), kArt = $('.art', kSec);
  var lions = $$('svg > g[data-pop]', kArt).slice(0,2);
  var lines = [
    ['GRRR! No evil spirits allowed!','Halt! Who goes there?','I never sleep. Well, almost never.'],
    ['Hmph. Only the pure may pass.','Did you wash your hands?','Bow politely, traveller.']
  ];
  var woke = [false,false], said = [0,0];
  var kHint = hint(kSec,'Tap both guardians to wake them <span class="counter-pill">0/2</span>');
  lions.forEach(function(g,i){
    g.setAttribute('data-click','');
    var b = document.createElement('div'); b.className='bubble'; b.style.left = i ? '52%' : '4%'; kArt.appendChild(b);
    g.addEventListener('click', function(){
      b.textContent = lines[i][said[i]++ % lines[i].length];
      G.timeline()
        .to(g,{scaleY:.86,transformOrigin:'50% 100%',duration:.12,ease:'power2.in'})
        .to(g,{scaleY:1.08,y:-30,duration:.22,ease:'power2.out'})
        .to(g,{scaleY:1,y:0,duration:.5,ease:'bounce.out'});
      G.killTweensOf(b);
      G.timeline().fromTo(b,{scale:0,opacity:0,y:20},{scale:1,opacity:1,y:0,duration:.45,ease:'back.out(2.6)'}).to(b,{opacity:0,y:-10,duration:.4},'+=1.8');
      MX.burstAt(g, 18, {types:['ch','dot','rd'], power:.9, up:true});
      MX.shake($('.stop-inner',kSec), 7);
      if(!woke[i]){ woke[i]=true; var c = woke.filter(Boolean).length; $('.counter-pill',kHint).textContent = c+'/2'; pulse(kHint); if(c===2) MX.award('komainu'); }
    });
  });

  /* ---------- 3. Temizuya: purify in order ---------- */
  var wSec = $('#temizuya'), steps = $$('#washSteps li'), wNext = 0;
  var wHint = hint(wSec,'Tap the steps in the right order', '#washSteps');
  steps.forEach(function(li,i){
    li.setAttribute('role','button'); li.tabIndex = 0;
    li.addEventListener('click', function(){
      if(wNext >= steps.length){ steps.forEach(function(s){ s.classList.remove('done'); }); wNext = 0; wHint.textContent='Tap the steps in the right order'; return; }
      if(i === wNext){
        li.classList.add('done'); pulse(li); wNext++;
        MX.burstAt($('#drops'), 18, {types:['drop','drop','dot'], power:.8, up:true});
        if(wNext === steps.length){
          MX.flash('#e2f4fb'); MX.burstAt($('.art',wSec), 50, {types:['drop','dot','sq'], power:1.4});
          wHint.textContent = '清 Purified! Tap any step to reset'; pulse(wHint); MX.award('temizuya');
        }
      } else {
        MX.shake(li, 12); wHint.textContent = 'Not yet! Start with step ' + (wNext+1); pulse(wHint);
      }
    });
  });

  /* ---------- 4. Sando: light the lanterns ---------- */
  var sSec = $('#sando');
  var toros = $$('use[href="#toro"]', sSec).map(function(u){ return u.parentNode; });
  var lit = 0;
  var sHint = hint(sSec,'Tap anywhere on the path to light the lanterns <span class="counter-pill">0/8</span>');
  G.set('#sando .glow',{opacity:0});
  var NSs = 'http://www.w3.org/2000/svg';
  toros.forEach(function(t){
    var b = t.getBBox();
    var hit = document.createElementNS(NSs,'circle');
    hit.setAttribute('cx', b.x + b.width/2); hit.setAttribute('cy', b.y + b.height/2);
    hit.setAttribute('r', Math.max(34, Math.max(b.width, b.height)*.75));
    hit.setAttribute('fill','transparent'); hit.style.pointerEvents = 'all';
    t.insertBefore(hit, t.firstChild);
  });
  var sArt = $('.art', sSec);
  sArt.setAttribute('data-click','');
  sArt.addEventListener('click', function(e){
    if(e.target.closest('.toro')) return;
    var best = null, bd = Infinity;
    toros.forEach(function(t){
      if(t.classList.contains('lit')) return;
      var r = t.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width/2), e.clientY - (r.top + r.height/2));
      if(d < bd){ bd = d; best = t; }
    });
    if(best) best.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  });
  toros.forEach(function(t){
    t.classList.add('toro');
    t.addEventListener('click', function(){
      if(t.classList.contains('lit')){ MX.burstAt(t, 6, {types:['dot'], power:.4, up:true}); return; }
      t.classList.add('lit'); lit++;
      $('.counter-pill',sHint).textContent = lit+'/8'; pulse(sHint);
      MX.burstAt(t, 16, {types:['dot','dot','sq'], power:.7, up:true});
      if(lit === toros.length){
        G.to('#sando .glow',{opacity:1,duration:1});
        G.to('#sando polygon',{fill:'#f6dc8f',duration:1.2});
        G.getTweensOf('#walker').forEach(function(tw){ tw.timeScale(3); });
        MX.flash('#fff3c4'); MX.burstAt($('.art',sSec), 50, {types:['dot','sq','pe','ch'], power:1.4});
        sHint.textContent = '灯 The path is lit!'; MX.award('sando');
      }
    });
  });

  /* ---------- 5. Haiden: juicier prayer ---------- */
  var hSec = $('#haiden'), hArt = $('.art', hSec);
  hArt.setAttribute('data-click','');
  hint(hSec,'Tap the hall or the button for each step');
  hArt.addEventListener('click', function(){ $('#prayBtn').click(); });
  document.addEventListener('mx:prayer', function(e){
    var k = e.detail.k;
    if(k==='coin') setTimeout(function(){ MX.burstAt($('#coin'), 16, {types:['sq','sq','dot'], power:.7, up:true}); }, 450);
    if(k==='bell'){ MX.shake(hArt, 6); MX.burstAt($('#bellG'), 14, {types:['ch','dot'], power:.8}); }
    if(k==='clap'){ MX.shake($('.stop-inner',hSec), 16); MX.flash('#fff6df'); MX.burstAt($('#visitor'), 20, {types:['rd','sq','pe'], power:1}); }
    if(k==='bow') MX.burstAt($('#visitor'), 6, {types:['pe'], power:.4, up:true});
    if(k==='pray') MX.burstAt(hArt, 24, {types:['dot','ch'], power:.8, up:true});
    if(e.detail.done){
      MX.flash('#ffe9b8');
      var n=0, iv=setInterval(function(){ MX.burstAt(hArt, 26, {types:['sq','rd','pe','ch'], power:1.4, up:true}); if(++n>3) clearInterval(iv); }, 220);
      MX.award('haiden');
    }
  });

  /* ---------- 6. Honden: knock three times ---------- */
  var oSec = $('#honden'), oSvg = $('svg', oSec), doorL = $('#doorL'), knocks = 0;
  var NS = 'http://www.w3.org/2000/svg', rays = document.createElementNS(NS,'g');
  for(var i=0;i<16;i++){
    var a = i/16*Math.PI*2, w = .09, p = document.createElementNS(NS,'polygon');
    var x1 = 200+Math.cos(a-w)*320, y1 = 242+Math.sin(a-w)*320, x2 = 200+Math.cos(a+w)*320, y2 = 242+Math.sin(a+w)*320;
    p.setAttribute('points','200,242 '+x1+','+y1+' '+x2+','+y2); p.setAttribute('fill', i%2 ? '#f3d27a' : '#fff3c4');
    rays.appendChild(p);
  }
  oSvg.insertBefore(rays, doorL);
  G.set(rays,{opacity:0,scale:.2,svgOrigin:'200 242'});
  var dBtn = $('#doorBtn');
  hint(oSec,'Knock three times. What happens?', '#doorBtn');
  document.addEventListener('mx:knock', function(){
    knocks++;
    MX.shake($('.art',oSec), 4 + knocks*4);
    MX.burstAt(doorL, 8 + knocks*6, {types:['ink','dot'], power:.5 + knocks*.25});
    if(knocks === 1){ dBtn.textContent = 'Knock again (1/3)'; }
    if(knocks === 2){ dBtn.textContent = 'One more knock (2/3)'; G.to(rays,{opacity:.35,scale:.55,duration:.8,ease:'power2.out'}); }
    if(knocks === 3){
      dBtn.textContent = 'Knock again';
      G.to(rays,{opacity:1,scale:1.25,duration:1.2,ease:'expo.out'});
      G.to(rays,{rotation:360,svgOrigin:'200 242',duration:30,repeat:-1,ease:'none'});
      MX.flash('#fff1c2');
      MX.burstAt(doorL, 60, {types:['ch','sq','dot','pe'], power:1.6});
      MX.award('honden');
    }
  });

  /* ---------- 7. Shimenawa: flutter the shide ---------- */
  var mSec = $('#shimenawa'), shide = $$('.shide-s', mSec), fluttered = [];
  var mHint = hint(mSec,'Tap the white paper strips <span class="counter-pill">0/3</span>');
  function sway(el){ G.fromTo(el,{rotation:-5},{rotation:5,duration:2.2,ease:'sine.inOut',repeat:-1,yoyo:true,transformOrigin:'50% 0%'}); }
  function flutter(el, big){
    G.killTweensOf(el);
    G.timeline({onComplete:function(){ sway(el); }})
      .to(el,{rotation:big?55:38,duration:.12,ease:'power2.out',transformOrigin:'50% 0%'})
      .to(el,{rotation:big?-50:-34,duration:.16,ease:'sine.inOut',yoyo:true,repeat:5})
      .to(el,{rotation:0,duration:.8,ease:'elastic.out(1,.3)'});
  }
  function gust(){
    shide.forEach(function(s,i){ setTimeout(function(){ flutter(s,true); }, i*90); });
    var r = $('.art',mSec).getBoundingClientRect();
    MX.burst(r.left, r.top + r.height*.4, 36, {types:['pe','pe','dot'], power:1.6, gravity:.3});
  }
  shide.forEach(function(s,i){
    s.addEventListener('click', function(ev){
      ev.stopPropagation(); flutter(s,false); MX.burstAt(s, 10, {types:['pe','dot'], power:.6});
      if(fluttered.indexOf(i)<0){ fluttered.push(i); $('.counter-pill',mHint).textContent = fluttered.length+'/3'; pulse(mHint);
        if(fluttered.length===3){ mHint.textContent='縄 A sacred gust! Tap the tree for more wind'; gust(); MX.award('shimenawa'); } }
    });
  });
  $('.art',mSec).setAttribute('data-click','');
  $('.art',mSec).addEventListener('click', gust);

  /* ---------- 8. Omikuji + Ema ---------- */
  var pSec = $('#play'), kujiPanel = $$('.panel', pSec)[0], emaPanel = $$('.panel', pSec)[1];
  var box = $('#kujiBox'); box.setAttribute('data-click','');
  box.addEventListener('click', function(){ $('#kujiBtn').click(); });
  var storm = document.createElement('div'); storm.className='storm'; storm.textContent='凶'; kujiPanel.appendChild(storm);
  document.addEventListener('mx:fortune', function(e){
    var f = $('#fortune');
    if(e.detail.k === '大吉'){
      MX.flash('#fff0b8');
      var n=0, iv=setInterval(function(){ MX.burstAt(f, 30, {types:['sq','sq','ch','pe'], power:1.5, up:true}); if(++n>4) clearInterval(iv); }, 200);
    } else if(e.detail.good){
      setTimeout(function(){ MX.burstAt(f, 22, {types:['sq','pe','dot'], power:1, up:true}); }, 300);
    } else {
      storm.textContent = e.detail.k;
      G.timeline().to(storm,{opacity:1,duration:.15}).add(function(){ MX.shake(kujiPanel, 18); }).to(storm,{opacity:0,duration:.9,ease:'power2.in'},'+=.7');
    }
    MX.award('omikuji');
  });
  document.addEventListener('mx:tie', function(){ setTimeout(function(){ MX.burstAt($('#branch'), 14, {types:['pe','dot'], power:.6, up:true}); }, 700); });
  document.addEventListener('mx:ema', function(){
    MX.burstAt($('#emaBoard'), 26, {types:['ema','pe','sq'], power:1.1, up:true});
    MX.shake(emaPanel, 6);
    MX.award('ema');
  });

  /* ---------- outro: full reset for the next visitor ---------- */
  $('#againBtn').addEventListener('click', function(){
    MX.resetStamps();
    try{ localStorage.removeItem('omikuji-knots'); }catch(e){}
    if('scrollRestoration' in history) history.scrollRestoration = 'manual';
    G.to('body',{opacity:0,duration:.9,delay:.25,ease:'power2.in',onComplete:function(){ location.reload(); }});
  });
})();
