(function(){
  var T = window.Tone;
  if(!T) return;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var rnd = function(a,b){ return a + Math.random()*(b-a); };
  var pick = function(a){ return a[Math.floor(Math.random()*a.length)]; };

  /* D miyako-bushi: the classic koto scale */
  var SCALE = ['D4','Eb4','G4','A4','Bb4','D5','Eb5','G5','A5','Bb5','D6'];
  var muted = localStorage.getItem('shrine-muted') === '1';
  var ready = false, built = false, ambOn = false, S = {}, kr = 0, last = {};

  function at(key, off){
    var t = T.now() + (off||0) + 0.01;
    if(last[key] != null && t <= last[key]) t = last[key] + 0.012;
    last[key] = t; return t;
  }

  function build(){
    if(built) return; built = true;
    var rev = new T.Reverb({decay:5.5, preDelay:.02, wet:.32}).toDestination();
    var delay = new T.FeedbackDelay({delayTime:.36, feedback:.28, wet:.22}).connect(rev);
    S.out = new T.Gain(.9).connect(rev);
    S.amb = new T.Gain(0).connect(delay);
    S.koto = [0,1,2].map(function(){ return new T.PluckSynth({attackNoise:1.2, dampening:3800, resonance:.96, volume:-3}).connect(S.out); });
    S.ambKoto = new T.PluckSynth({attackNoise:.8, dampening:2600, resonance:.97, volume:-6}).connect(S.amb);
    S.pad = new T.PolySynth(T.Synth,{oscillator:{type:'sine'}, envelope:{attack:3, decay:1, sustain:.8, release:5}, volume:-20}).connect(S.amb);
    S.padFx = new T.PolySynth(T.Synth,{oscillator:{type:'triangle'}, envelope:{attack:.5, decay:.6, sustain:.6, release:2.5}, volume:-20}).connect(S.out);
    S.taiko = new T.MembraneSynth({pitchDecay:.07, octaves:5, envelope:{attack:.001, decay:.7, sustain:0, release:.5}, volume:-2}).connect(S.out);
    S.wood = new T.MembraneSynth({pitchDecay:.008, octaves:2.5, envelope:{attack:.001, decay:.09, sustain:0, release:.05}, volume:-5}).connect(S.out);
    S.bell = new T.MetalSynth({envelope:{attack:.001, decay:.35, release:.2}, harmonicity:5.1, modulationIndex:20, resonance:5000, octaves:1.2, volume:-24}).connect(S.out);
    S.coin = new T.FMSynth({harmonicity:7.1, modulationIndex:3, envelope:{attack:.001, decay:.35, sustain:0, release:.3}, modulationEnvelope:{attack:.001, decay:.2, sustain:0, release:.1}, volume:-12}).connect(S.out);
    var clapF = new T.Filter({type:'bandpass', frequency:1400, Q:1.2}).connect(S.out);
    S.clap = new T.NoiseSynth({noise:{type:'white'}, envelope:{attack:.001, decay:.11, sustain:0, release:.02}, volume:-3}).connect(clapF);
    S.airF = new T.Filter({type:'bandpass', frequency:600, Q:.9}).connect(S.out);
    S.air = new T.NoiseSynth({noise:{type:'pink'}, envelope:{attack:.25, decay:.6, sustain:.2, release:.8}, volume:-8}).connect(S.airF);
    var rF = new T.Filter({type:'highpass', frequency:3200}).connect(S.out);
    S.rustle = new T.NoiseSynth({noise:{type:'white'}, envelope:{attack:.005, decay:.07, sustain:0, release:.03}, volume:-14}).connect(rF);
    var thF = new T.Filter({type:'lowpass', frequency:260}).connect(S.out);
    S.thunder = new T.NoiseSynth({noise:{type:'brown'}, envelope:{attack:.02, decay:2.4, sustain:0, release:1}, volume:3}).connect(thF);
    var gF = new T.Filter({type:'lowpass', frequency:700}).connect(S.out);
    S.growl = new T.FMSynth({harmonicity:.5, modulationIndex:14, oscillator:{type:'sawtooth'}, envelope:{attack:.04, decay:.35, sustain:.4, release:.3}, volume:-12}).connect(gF);
    S.drip = new T.Synth({oscillator:{type:'sine'}, envelope:{attack:.001, decay:.12, sustain:0, release:.05}, volume:-8}).connect(S.out);
    var wf = new T.AutoFilter({frequency:.07, baseFrequency:250, octaves:3.5, depth:1}).connect(S.amb).start();
    S.wind = new T.Noise({type:'pink', volume:-30}).connect(wf);
    S.tick = new T.MembraneSynth({pitchDecay:.004, octaves:1.5, envelope:{attack:.001, decay:.035, sustain:0, release:.01}, volume:-14}).connect(S.out);
    S.tapKoto = new T.PluckSynth({attackNoise:.6, dampening:4200, resonance:.9, volume:-15}).connect(S.out);
    var cF = new T.Filter({type:'bandpass', frequency:900, Q:.8}).connect(S.out);
    S.crunch = new T.NoiseSynth({noise:{type:'brown'}, envelope:{attack:.004, decay:.13, sustain:0, release:.04}, volume:-2}).connect(cF);
    S.rushF = new T.Filter({type:'bandpass', frequency:700, Q:.7});
    S.rushG = new T.Gain(0).connect(S.out);
    S.rushF.connect(S.rushG);
    S.rush = new T.Noise({type:'pink', volume:-6}).connect(S.rushF).start();
  }

  /* ---------- building blocks ---------- */
  function koto(note, off){ var i = (kr++) % S.koto.length; S.koto[i].triggerAttack(note, at('k'+i, off)); }
  function arp(notes, step, off){ notes.forEach(function(n,i){ koto(n, (off||0) + i*step); }); }
  function taiko(note, off, vel){ S.taiko.triggerAttackRelease(note||'C1', .6, at('taiko', off), vel==null ? 1 : vel); }
  function wood(note, off){ S.wood.triggerAttackRelease(note||'G3', .08, at('wood', off)); }
  function tick(freq, off, vel){ S.tick.triggerAttackRelease(freq, .03, at('tick', off), vel==null ? 1 : vel); }
  function bells(n, off){ for(var i=0;i<n;i++) S.bell.triggerAttackRelease(pick([600,700,820,900]), .2, at('bell', (off||0) + i*rnd(.05,.09)), rnd(.5,1)); }
  function air(dur, from, to, off){
    var t = at('air', off);
    S.airF.frequency.cancelScheduledValues(t); S.airF.frequency.setValueAtTime(from, t); S.airF.frequency.exponentialRampToValueAtTime(to, t + dur*.6);
    S.air.triggerAttackRelease(dur*.6, t);
  }
  function rustle(n, off){ for(var i=0;i<n;i++) S.rustle.triggerAttackRelease(.05, at('rustle', (off||0) + i*rnd(.04,.09)), rnd(.4,1)); }
  function drip(off){
    var t = at('drip', off), f = rnd(500,800);
    S.drip.triggerAttackRelease(f, .1, t); S.drip.frequency.exponentialRampToValueAtTime(f*2.6, t + .07);
  }

  /* ---------- named sounds ---------- */
  var SFX = {
    enter: function(){ air(1.6, 300, 2400); arp(['D4','G4','A4','D5','Eb5','G5','A5','D6'], .07, .1); taiko('C1', 2.5, .8); taiko('C1', 2.85, 1); },
    torii: function(){ air(1.1, 400, 3000); arp(['A4','D5','Eb5','G5','A5'], .05, .25); },
    growl: function(i){ var t = at('growl'); S.growl.triggerAttackRelease(i ? 'E1' : 'A1', .55, t); S.growl.detune.setValueAtTime(-300, t); S.growl.detune.linearRampToValueAtTime(200, t+.5); wood('D2', .05); },
    water: function(n){ drip(); drip(.12); koto(SCALE[3 + (n||0)], .05); },
    purified: function(){ for(var i=0;i<6;i++) drip(i*.08); arp(['D5','Eb5','G5','A5','D6'], .09, .3); },
    wrong: function(){ koto('D3'); koto('Eb3', .03); wood('C2', .02); },
    reset: function(){ rustle(3); },
    lantern: function(n){ koto(SCALE[Math.min(n, SCALE.length-1)]); S.bell.triggerAttackRelease(900, .1, at('bell', .02), .4); },
    pathLit: function(){ arp(SCALE, .08, .2); S.padFx.triggerAttackRelease(['D4','A4','D5'], 2.5, at('padFx', .2)); },
    coin: function(){ S.coin.triggerAttackRelease('E6', .2, at('coin', .45)); S.coin.triggerAttackRelease('B6', .25, at('coin', .58)); wood('C5', .6); },
    bell: function(){ bells(9); },
    bow: function(){ air(.9, 300, 700); },
    clap: function(){ var t = 0; for(var i=0;i<3;i++) S.clap.triggerAttackRelease(.08, at('clap', t + i*.008)); },
    pray: function(){ S.padFx.triggerAttackRelease(['D4','G4','A4','D5'], 2.2, at('padFx')); },
    prayed: function(){ taiko('C1'); arp(['D5','Eb5','G5','A5','D6'], .08, .1); bells(6, .3); },
    knock: function(n){ wood('G3'); wood('G3', .16); if(n === 3){ S.padFx.triggerAttackRelease(['D4','A4','Eb5','A5'], 3, at('padFx', .3)); bells(10, .4); arp(['D5','G5','A5','D6'], .1, .5); } else if(n === 2){ koto('A4', .3); } },
    rustle: function(){ rustle(4); },
    gust: function(){ air(1.8, 250, 2800); rustle(10, .2); },
    rattle: function(){ for(var i=0;i<12;i++) wood(pick(['C5','D5','E5']), i*.07); },
    great: function(){ taiko('C1'); arp(['D4','G4','A4','D5','Eb5','G5','A5','D6'], .06, .05); bells(8, .4); },
    good: function(){ arp(['D5','G5','A5'], .1); },
    bad: function(){ S.thunder.triggerAttackRelease(2.2, at('thunder')); taiko('A0', 0, 1); koto('D3', .1); koto('Eb3', .14); },
    tie: function(){ rustle(5, .6); koto('G4', .9); },
    ema: function(){ wood('C4'); wood('E4', .1); koto('D5', .15); },
    award: function(){ taiko('C1', 0, 1); wood('C3', .01); arp(['G5','A5','D6'], .06, .12); },
    seal: function(){ taiko('G1', 0, .55); },
    book: function(){ rustle(6); koto('A5', .1); for(var i=0;i<9;i++) tick(1800 + i*90, .2 + i*.05, .6); },
    close: function(){ rustle(4); koto('D5'); },
    stampin: function(){ taiko('G1', 0, .7); wood('C3', .005); rustle(3, .04); koto('D6', .08); },
    tap: function(){ tick(rnd(1100,1500), 0, .9); S.tapKoto.triggerAttack(pick(['D5','G5','A5','D6']), at('tap')); },
    hover: function(){ tick(rnd(2400,2900), 0, .35); },
    key: function(){ tick(rnd(1600,2200), 0, .5); },
    marq: function(){ air(.9, 500, 2600); taiko('C2', .05, .35); },
    stop_torii: function(){ taiko('C1', 0, .8); arp(['D5','A5'], .18, .1); },
    stop_komainu: function(){ taiko('F1', 0, .7); taiko('C1', .3, .8); },
    stop_temizuya: function(){ drip(); drip(.22); drip(.5); koto('G5', .3); },
    stop_sando: function(){ for(var i=0;i<5;i++) S.crunch.triggerAttackRelease(.1, at('crunch', i*.42), rnd(.6,1)); S.bell.triggerAttackRelease(900, .1, at('bell', 2.1), .5); },
    stop_haiden: function(){ bells(6); koto('D5', .3); },
    stop_honden: function(){ S.padFx.triggerAttackRelease(['D3','A3','D4'], 3, at('padFx')); taiko('A0', 0, .6); },
    stop_shimenawa: function(){ air(1.6, 250, 1800); rustle(6, .4); },
    stop_play: function(){ for(var i=0;i<5;i++) wood(pick(['C5','D5','E5']), i*.08); koto('G5', .5); },
    stop_matters: function(){ var t = .4; for(var i=0;i<26;i++){ tick(1500 + i*25, t, .7); t += .03 + i*.0042; } koto('D6', t); },
    stop_timeline: function(){ for(var i=0;i<9;i++){ wood('E4', .5 + i*.12); koto(SCALE[i], .5 + i*.12); } },
    stop_outro: function(){ taiko('C1', 0, 1); taiko('G1', .35, .8); arp(['D4','G4','A4','D5','Eb5','G5'], .12, .7); },
    ui: function(){ koto(pick(['D5','G5','A5'])); },
    finale: function(){ for(var i=0;i<8;i++) taiko(i%2 ? 'G1' : 'C1', i*Math.max(.32 - i*.03, .1), .7 + i*.04); arp(SCALE.concat(SCALE.slice(0,-1).reverse()), .07, 1.3); bells(14, 1.4); }
  };
  window.SFX = { play: function(name, arg){ if(!ready || muted || !SFX[name]) return; try{ SFX[name](arg); }catch(e){} } };
  var play = window.SFX.play;

  /* ---------- ambient bed ---------- */
  var PADS = [['D4','A4','Eb5'],['G3','D4','A4'],['Bb3','Eb4','A4'],['D4','G4','Bb4']];
  function ambKoto(){
    if(!ambOn) return;
    if(!document.hidden){
      var n = pick(SCALE.slice(0,8));
      S.ambKoto.triggerAttack(n, at('amb'));
      if(Math.random() < .3) S.ambKoto.triggerAttack(SCALE[Math.min(SCALE.indexOf(n)+2, SCALE.length-1)], at('amb', .25));
    }
    setTimeout(ambKoto, rnd(1800, 4200));
  }
  function ambPad(){
    if(!ambOn) return;
    if(!document.hidden) S.pad.triggerAttackRelease(pick(PADS), 7, at('pad'));
    setTimeout(ambPad, 11000);
  }
  function startAmb(){
    if(ambOn) return; ambOn = true;
    S.wind.start(); S.amb.gain.rampTo(1, 3);
    ambKoto(); setTimeout(ambPad, 600);
  }
  function stopAmb(){ ambOn = false; if(S.amb){ S.amb.gain.rampTo(0, .8); setTimeout(function(){ if(!ambOn) S.wind.stop(); }, 900); } }

  /* ---------- unlock on first gesture ---------- */
  function unlock(){
    if(ready) return;
    T.start().then(function(){
      build(); ready = true;
      T.getDestination().mute = muted;
      if(!muted) startAmb();
    });
  }
  ['pointerdown','keydown','touchstart'].forEach(function(ev){ window.addEventListener(ev, unlock, {capture:true, passive:true}); });

  /* ---------- sound toggle ---------- */
  var btn = document.createElement('button'); btn.className = 'snd-btn';
  function label(){ btn.innerHTML = '<span class="sk">音</span>' + (muted ? 'Sound off' : 'Sound on'); btn.classList.toggle('off', muted); }
  label(); document.body.appendChild(btn);
  function setMuted(m){
    muted = m; localStorage.setItem('shrine-muted', m ? '1' : '0'); label();
    if(ready){ T.getDestination().mute = m; if(m) stopAmb(); else startAmb(); }
  }
  btn.addEventListener('click', function(){ setMuted(!muted); });
  window.addEventListener('keydown', function(e){ if((e.key==='m' || e.key==='M') && !(e.target && e.target.tagName==='INPUT')) setMuted(!muted); });

  /* ---------- wire up custom events ---------- */
  var on = function(n, fn){ document.addEventListener('mx:'+n, fn); };
  function whenReady(fn, n){ n = n || 0; if(ready) fn(); else if(n < 30) setTimeout(function(){ whenReady(fn, n+1); }, 50); }
  on('enter', function(){ whenReady(function(){ play('enter'); }); });
  on('prayer', function(e){ var k = e.detail.k; play(k); if(e.detail.done) play('prayed'); });
  var knocks = 0; on('knock', function(){ knocks++; play('knock', knocks); });
  on('fortune', function(e){ play(e.detail.k === '大吉' ? 'great' : (e.detail.good ? 'good' : 'bad')); });
  on('tie', function(){ play('tie'); });
  on('ema', function(){ play('ema'); });
  on('award', function(){ play('award'); });
  on('seal', function(){ play('seal'); });
  on('finale', function(){ play('finale'); });
  on('stampin', function(){ play('stampin'); });

  /* ---------- every tap + hover ---------- */
  window.addEventListener('pointerdown', function(){ setTimeout(function(){ play('tap'); }, 0); }, true);
  var HOV = 'a,button,input,[data-click],.toro,.shide-s,.lantern,.kuji-box,.card,.ema,#washSteps li';
  var lastHov = 0, hovEl = null;
  document.addEventListener('pointerover', function(e){
    var h = e.target && e.target.closest && e.target.closest(HOV);
    if(!h || h === hovEl) return; hovEl = h;
    var now = performance.now(); if(now - lastHov < 90) return; lastHov = now;
    play('hover');
  });
  document.addEventListener('pointerout', function(e){ if(hovEl && !hovEl.contains(e.relatedTarget)) hovEl = null; });
  document.addEventListener('keydown', function(e){ if(e.target && e.target.id === 'emaInput' && e.key.length === 1) play('key'); });

  /* ---------- scrolling: a sound for each stop + passing banners ---------- */
  var lastStop = {};
  var stopIO = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      var id = e.target.id, now = Date.now();
      if(lastStop[id] && now - lastStop[id] < 6000) return;
      lastStop[id] = now;
      setTimeout(function(){ play('stop_' + id); }, 250);
    });
  },{threshold:.4});
  $$('.stop').forEach(function(s){ if(s.id && s.id !== 'hero') stopIO.observe(s); });
  var lastMarq = 0;
  var marqIO = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting && Date.now() - lastMarq > 700){ lastMarq = Date.now(); play('marq'); } });
  },{rootMargin:'-35% 0px -35% 0px'});
  $$('.marq').forEach(function(m){ marqIO.observe(m); });

  /* ---------- wind rush that follows scroll speed ---------- */
  var lastY = window.scrollY, vel = 0;
  setInterval(function(){
    var y = window.scrollY; vel = vel*.6 + Math.abs(y - lastY)*.4; lastY = y;
    if(!ready || !S.rushG) return;
    var amt = Math.min(vel / 140, 1);
    S.rushG.gain.rampTo(muted ? 0 : amt * .3, .12);
    S.rushF.frequency.rampTo(500 + amt*2200, .12);
  }, 100);

  /* ---------- wire up clicks (capture, then read state after handlers run) ---------- */
  var lions = $$('#komainu .art svg > g[data-pop]').slice(0,2);
  var litSet = [], fluttered = [];
  document.addEventListener('click', function(e){
    var t = e.target; if(!t || !t.closest) return;
    setTimeout(function(){
      var li, toro, sh;
      if(t.closest('#torii .art')) return play('torii');
      for(var i=0;i<lions.length;i++){ if(lions[i].contains(t)) return play('growl', i); }
      if((li = t.closest('#washSteps li'))){
        var done = $$('#washSteps li.done').length;
        if(done === 0) return play('reset');
        if(!li.classList.contains('done')) return play('wrong');
        return done === 4 ? play('purified') : play('water', done);
      }
      if((toro = t.closest('.toro'))){
        if(litSet.indexOf(toro) < 0){ litSet.push(toro); play('lantern', litSet.length); if(litSet.length === 8) play('pathLit'); }
        else play('lantern', 0);
        return;
      }
      if((sh = t.closest('.shide-s'))){
        play('rustle');
        if(fluttered.indexOf(sh) < 0){ fluttered.push(sh); if(fluttered.length === 3) play('gust'); }
        return;
      }
      if(t.closest('#shimenawa .art')) return play('gust');
      if(t.closest('#kujiBtn')) return play('rattle');
      if(t.closest('.book-btn')) return play('book');
      if(t.closest('.book-close') || t.classList.contains('book-modal')) return play('close');
      if(t.closest('.lantern') || t.closest('#displayBtn') || t.closest('#againBtn')) return play('ui');
    }, 0);
  }, true);
})();
