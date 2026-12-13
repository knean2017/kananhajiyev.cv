const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Only the two explicit gallery links reverse the artwork transition.
const returnKey='portfolio:return-art';
let returningToWork=false;
for (const link of document.querySelectorAll('[data-back]')) {
  link.addEventListener('click', async event => {
    if(event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if(returningToWork)return;
    returningToWork=true;
    const ref=document.referrer && new URL(document.referrer);
    const home=new URL('./',location.href);
    const fromGallery=ref && ref.origin===home.origin &&
      [home.pathname,home.pathname+'index.html'].includes(ref.pathname) && history.length>1;
    if(!reduced.matches && scrollY>0){
      const distance=scrollY;
      const duration=Math.min(460,170+Math.sqrt(distance)*4);
      const start=performance.now();
      await new Promise(resolve=>{
        function roll(now){
          const t=Math.min(1,Math.max(0,(now-start)/duration));
          window.scrollTo({top:distance*(1-t)**3*(1+3*t),behavior:'instant'});
          if(t<1)requestAnimationFrame(roll);
          else requestAnimationFrame(resolve);
        }
        requestAnimationFrame(roll);
      });
    }
    if(fromGallery)history.back();
    else location.assign(link.href);
  });
}
if(document.body.classList.contains('case')){
  window.addEventListener('pageswap',event=>{
    if(!returningToWork || !event.viewTransition)return;
    try{sessionStorage.setItem(returnKey,location.pathname)}catch{return}
    document.documentElement.classList.add('return-art');
  });
  window.addEventListener('pageshow',()=>{
    returningToWork=false;
    document.documentElement.classList.remove('return-art');
  });
}

function markPixels(){
    const mark = document.createElement('canvas');
    mark.width = 360;
    mark.height = 220;
    const stamp = mark.getContext('2d');
    // The signature and the game sample the same paths as the header.
    stamp.setTransform(.208,0,0,.208,61,32);
    for(const path of document.querySelectorAll('.brand svg path')){
      stamp.fill(new Path2D(path.getAttribute('d')));
    }
    return stamp.getImageData(0, 0, 360, 220).data;
}

const field = document.querySelector('.dot-field canvas');
if (field) {
  const ctx = field.getContext('2d');
  const trigger = document.querySelector('.name-trigger');
  const letters = trigger.querySelectorAll('i');
  const waves = [], destinations = [];
  let width = 0, height = 0, frame, previous = 0, phase = 0, visible = true;
  let pointerX = .5, pointerY = .5, strength = 0, targetStrength = 0;
  let mode = 'wave', resetMode;
  const markMix = {value: 0, speed: 0};
  const orbitMix = {value: 0, speed: 0};
  const nightMix = {value: 0, speed: 0};

  // An exact critically damped step preserves velocity when a new shortcut interrupts a morph.
  function approach(mix, target, dt) {
    const delta = mix.value - target;
    const slope = mix.speed + 9 * delta;
    const decay = Math.exp(-9 * dt);
    mix.value = target + (delta + slope * dt) * decay;
    mix.speed = (mix.speed - 9 * slope * dt) * decay;
    if (Math.abs(mix.value - target) < .0001 && Math.abs(mix.speed) < .001) {
      mix.value = target;
      mix.speed = 0;
    }
  }
  function updateMix(dt) {
    approach(markMix, Number(mode === 'mark'), dt);
    approach(orbitMix, Number(mode === 'orbit'), dt);
    approach(nightMix, Number(document.body.classList.contains('after-hours')), dt);
  }

  // The tracks, sun and planets use the same particles as the lettering and waves.
  const orbitPoints = [];
  const planets = [];
  function disk(count, radius, planet) {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399963;
      const r = radius * Math.sqrt((i + .5) / count);
      orbitPoints.push({x: Math.cos(angle) * r, y: Math.sin(angle) * r, planet, weight: .008});
    }
  }
  disk(340, .165, null);
  for (let i = 0; i < 5; i++) {
    const radius = .32 + i * .154;
    const planet = {radius, x: 0, y: 0};
    planets.push(planet);
    const count = 108 + 46 * i;
    for (let j = 0; j < count; j++) {
      const angle = 2 * Math.PI * j / count;
      orbitPoints.push({x: radius * Math.cos(angle), y: radius * .68 * Math.sin(angle), weight: .0048});
    }
    disk([36, 68, 49, 118, 83][i], [.045,.066,.054,.089,.072][i], planet);
  }
  // Pair nearby points on the sheet and the orbital plane. Reuse the same
  // pairing in both directions, even when a shortcut interrupts the motion.
  const sites = [];
  const slots = Array.from(orbitPoints, (_,i)=>{
    const index=Math.floor((i+.5)*3456/orbitPoints.length);
    const u=index%72/71*2-1, v=Math.floor(index/72)/47*2-1;
    return {index, x:u*Math.sqrt(1-v*v/2), y:v*Math.sqrt(1-u*u/2)};
  });
  const polar=({x,y})=>Math.atan2(y,x);
  const radius2=({x,y})=>x*x+y*y;
  const targets=orbitPoints.map(point=>{
    const i=planets.indexOf(point.planet);
    const r=i<0?0:planets[i].radius;
    return {point,x:point.x+r*Math.cos(i*2.4),y:point.y/.68+r*Math.sin(i*2.4)};
  });
  slots.sort((a,b)=>polar(a)-polar(b));
  targets.sort((a,b)=>polar(a)-polar(b));
  for(let start=0;start<slots.length;start+=32){
    const byRadius=(a,b)=>radius2(a)-radius2(b);
    const sector=slots.slice(start,start+32).sort(byRadius);
    const points=targets.slice(start,start+32).sort(byRadius);
    sector.forEach(({index},j)=>{sites[index]=points[j].point});
  }

  document.fonts.ready.then(() => {
    const pixels = markPixels();
    // Assign wave particles to ink only. Spare particles fade along their wave paths.
    const ink = [];
    for (let y = 2; y < 220; y += 4) {
      for (let x = 2; x < 360; x += 4) {
        if (pixels[(y * 360 + x) * 4 + 3] > 127) ink.push({x, y});
      }
    }
    for (let row = 0; row < 48; row++) {
      const band = ink.slice(Math.floor(ink.length * row / 48), Math.floor(ink.length * (row + 1) / 48));
      band.sort((a, b) => a.x - b.x);
      band.forEach((point, i) => {
        const column = Math.floor((i + .5) * 72 / band.length);
        destinations[row * 72 + column] = point;
      });
    }
    paint();
  });

  // Continue the same surface beyond its 72 by 48 samples. The extra
  // samples have no letter or orbit destination, so they disappear on morph.
  const extraX=8, extraZ=6, stride=72+2*extraX;
  const rim=Float32Array.from({length:stride*(48+2*extraZ)},(_,i)=>{
    const col=i%stride-extraX, row=Math.floor(i/stride)-extraZ;
    const outsideX=Math.max(0,-col,col-71)/extraX;
    const outsideZ=Math.max(0,-row,row-47)/extraZ;
    const t=Math.min(1,Math.hypot(outsideX,outsideZ));
    return 1-t*t*(3-2*t);
  });
  let pad=0;
  function paint() {
    ctx.clearRect(-pad, 0, width+2*pad, height);
    const size = Math.min((width - 10) / 2.42, (height - 10) / 2.16);
    if (size <= 0) return;
    const orbitSize = Math.min(width * .48, height * .59);
    const glyphSize = Math.min(width * .5, height * .77);
    const ink = destinations.length ? markMix.value : 0;
    const space = orbitMix.value;
    const waveWeight = Math.max(0, 1 - ink - space);
    if (space) {
      planets.forEach((planet, i) => {
        const angle = i * 2.4 + phase * (5.5 / (1 + i * .65));
        planet.x = planet.radius * Math.cos(angle);
        planet.y = planet.radius * .68 * Math.sin(angle);
      });
    }
    const extended=waveWeight>.001;
    const rows=extended?extraZ:0, cols=extended?extraX:0;
    for (let row = -rows; row < 48+rows; row++) {
      const z = row / 47 * 2 - 1;
      ctx.beginPath();
      for (let col = -cols; col < 72+cols; col++) {
        const added=row<0 || row>47 || col<0 || col>71;
        const fade=added ? rim[(row+extraZ)*stride+col+extraX] : 1;
        if(fade<.001)continue;
        const x = col / 71 * 2 - 1;
        const px = width * .5 + size * (x * .96 + z * .24);
        const baseline = height * .5 + size * (z * .49 - x * .17);
        const bend = strength * Math.exp(-21 * ((px / width - pointerX) ** 2 + (baseline / height - pointerY) ** 2));
        const wave = Math.sin(4.7 * x + 2.2 * z + phase) * .21 + Math.cos(3.9 * z - phase * .55) * .14;
        const surfaceY = baseline - size * (wave + bend * .28);
        let pulse = 0;
        for (const ripple of waves) {
          const dx = px - ripple.x * width, dy = surfaceY - ripple.y * height;
          const offset = Math.sqrt(dx * dx + dy * dy) / size - ripple.age;
          if (Math.abs(offset) < .55) pulse += .15 * Math.cos(offset * 13) * Math.exp(-24 * offset * offset - ripple.age * .9);
        }
        let py = surfaceY - size * pulse, drawX = px;
        const margin = height / 2 - 6;
        const offset = py - height / 2;
        if (Math.abs(offset) > margin * .8) {
          const edge = (Math.abs(offset) / margin - .8) * 5;
          py = height / 2 + Math.sign(offset) * margin * (.8 + .2 * Math.tanh(edge));
        }
        let dot = Math.max(.7, size * (.0037 + .0016 * (z + 1)));
        const index = added ? -1 : row * 72 + col;
        const point = destinations[index], site = sites[index];
        const markWeight = point ? ink : 0;
        const orbitWeight = site ? space : 0;
        const total = waveWeight + markWeight + orbitWeight;
        if (total < .001) continue;
        // Missing destinations fade in place instead of crossing a rectangular grid.
        let dx = 0, dy = 0;
        dot *= waveWeight * fade;
        if (markWeight) {
          dx += (point.x - 180) * glyphSize / 180 * ink;
          dy += (point.y - 110) * glyphSize / 180 * ink;
          dot += glyphSize * .0077 * ink;
        }
        if (orbitWeight) {
          const ox = site.x + (site.planet?.x ?? 0);
          const oy = site.y + (site.planet?.y ?? 0);
          dx += (ox * .97 + oy * .24) * orbitSize * space;
          dy += (oy * .97 - ox * .24) * orbitSize * space;
          dot += Math.max(.68, orbitSize * site.weight) * space;
        }
        if (dot < .1) continue;
        drawX = width / 2 + ((px - width / 2) * waveWeight + dx) / total;
        py = height / 2 + ((py - height / 2) * waveWeight + dy) / total;
        if(orbitWeight && orbitWeight<total){
          // A gentle tangential arc vanishes at both endpoints.
          const arc=.68*orbitWeight*(total-orbitWeight)/(total*total);
          const rx=drawX-width/2, ry=py-height/2;
          drawX-=ry*arc;
          py+=rx*arc;
        }
        ctx.moveTo(drawX + dot, py);
        ctx.arc(drawX, py, dot, 0, Math.PI * 2);
      }
      ctx.fillStyle = dotColor(row, nightMix.value);
      ctx.fill();
    }
  }

  function tick(now) {
    const dt = Math.min(now - (previous || now), 45);
    previous = now;
    phase += dt * .00026;
    for (const ripple of waves) ripple.age += dt * .00145;
    while (waves.length && waves[0].age > 3.6) waves.shift();
    updateMix(dt / 1000);
    strength += (targetStrength - strength) * (1 - Math.exp(-dt / 100));
    paint();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (reduced.matches) updateMix(10);
    paint();
    if (visible && !document.hidden && !reduced.matches && !document.querySelector('.arcade[open]')) frame = requestAnimationFrame(tick);
  }
  function startWave(x, y) {
    if (reduced.matches) return;
    waves.push({x, y, age: 0});
    if (waves.length > 8) waves.shift();
  }
  function typeName() {
    if (reduced.matches) return;
    startWave(.5, .5);
    letters.forEach((letter, index) => {
      letter.getAnimations().forEach(animation => animation.cancel());
      const delay = index * 68 + (index >= 5 ? 110 : 0);
      if (letter.classList.contains('dot')) {
        letter.animate([{opacity: 0}, {opacity: 1, offset: .01}, {opacity: 1, offset: .65}, {opacity: 0}],
          {delay, duration: 1150, iterations: Infinity, fill: 'backwards'});
      } else {
        letter.animate([{opacity: 0}, {opacity: 1}], {delay, duration: 1, fill: 'backwards'});
      }
    });
  }
  trigger.addEventListener('click', typeName);
  function bend(event) {
    const bounds = field.parentElement.getBoundingClientRect();
    pointerX = (event.clientX - bounds.left) / bounds.width;
    pointerY = (event.clientY - bounds.top) / bounds.height;
    targetStrength = 1;
  }
  field.addEventListener('pointermove', bend);
  field.addEventListener('pointerdown', event => {
    bend(event);
    startWave(pointerX, pointerY);
  });
  field.addEventListener('pointercancel', () => { targetStrength = 0; });
  field.addEventListener('pointerleave', () => { targetStrength = 0; });
  field.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') targetStrength = 0; });
  new ResizeObserver(() => {
    width = field.parentElement.clientWidth;
    pad = (field.clientWidth-width)/2;
    height = field.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    field.width = Math.round(field.clientWidth * ratio);
    field.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, pad*ratio, 0);
    paint();
  }).observe(field);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(field);
  reduced.addEventListener('change', () => {
    if (reduced.matches) letters.forEach(letter => letter.getAnimations().forEach(a => a.cancel()));
    else typeName();
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('arcadechange', sync);
  typeName();

  function selectMode(next) {
    clearTimeout(resetMode);
    mode = next;
    if (reduced.matches) sync();
    if (next !== 'wave') {
      resetMode = setTimeout(() => selectMode('wave'), next === 'orbit' ? 8000 : 3600);
    }
  }
  function showMode(next) {
    const bounds = field.getBoundingClientRect();
    if (bounds.top < document.querySelector('header').offsetHeight || bounds.bottom > innerHeight) {
      field.scrollIntoView({block: 'center'});
    }
    selectMode(next);
  }
  let taps = 0, resetTaps, keys = '';
  document.querySelector('.brand').addEventListener('click', () => {
    clearTimeout(resetTaps);
    resetTaps = setTimeout(() => { taps = 0; }, 1200);
    if (++taps < 3) return;
    taps = 0;
    selectMode('mark');
  });
  const secrets = document.querySelector('#secrets');
  document.querySelector('.secrets').addEventListener('click', () => secrets.showModal());
  const themeSwitch = document.querySelector('.theme-switch');
  function setNight(enabled) {
    document.body.classList.toggle('after-hours', enabled);
    themeSwitch.title = enabled ? 'Switch to light mode' : 'Switch to night mode';
    themeSwitch.setAttribute('aria-label', themeSwitch.title);
    document.querySelector('meta[name="theme-color"]').content = enabled ? '#151518' : '#f6f6f1';
    if (reduced.matches) sync();
  }
  setNight(false);
  themeSwitch.addEventListener('click', () => setNight(!document.body.classList.contains('after-hours')));
  const sequence = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let step = 0, sequenceY = 0;
  const effects = {
    'kh.': () => showMode('mark'),
    orbit: () => showMode('orbit'),
    wave: () => showMode('wave'),
    night: () => setNight(true),
    light: () => setNight(false),
    matrix: () => arcade('matrix'),
    '404': () => arcade('404'),
    konami: () => arcade('konami'),
  };
  secrets.querySelectorAll('[data-effect]').forEach(button => {
    button.addEventListener('click', () => {
      secrets.close();
      effects[button.dataset.effect]();
    });
  });
  document.addEventListener('keydown', event => {
    if (event.target.matches('input,textarea') || event.metaKey || event.ctrlKey || event.altKey || event.repeat || document.querySelector('dialog[open]:not(#secrets)')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === sequence[0] && step !== 1) sequenceY = scrollY;
    if (key === sequence[step]) {
      if (step > 0 && key.startsWith('Arrow')) event.preventDefault();
      if (++step === sequence.length) {
        step = 0;
        keys = '';
        secrets.close();
        effects.konami();
        // The first Up is still a normal key until the sequence is recognized.
        // Its native scroll may finish after the dialog opens.
        const game=document.querySelector('.egg-konami[open]');
        const restore=()=>window.scrollTo({top:sequenceY,behavior:'instant'});
        restore();
        window.addEventListener('scroll',restore,{passive:true});
        game.addEventListener('close',()=>{
          window.removeEventListener('scroll',restore);
          restore();
        },{once:true});
        return;
      }
    } else step = key === sequence[0] ? 1 : 0;
    if (event.key.length !== 1) return;
    if (event.key === '?' && !document.querySelector('dialog[open]')) secrets.showModal();
    keys = (keys + event.key.toLowerCase()).slice(-6);
    const match = Object.keys(effects).find(key => keys.endsWith(key));
    if (match) {
      if (secrets.open) secrets.close();
      effects[match]();
      keys = '';
    }
  });
  const label = document.querySelector('.location span');
  const greetings = [['en','Baku, Azerbaijan'], ['az','Bakıdan salam!'], ['en','Hello from Baku!']];
  let greeting = 0;
  label.parentElement.addEventListener('click', () => {
    greeting = (greeting + 1) % greetings.length;
    [label.lang, label.textContent] = greetings[greeting];
  });
}

const copyEmail = document.querySelector('.copy-email');
if (copyEmail) {
  const address = document.querySelector('.mail span');
  const label = copyEmail.querySelector('span');
  let reset;
  const picker = copyEmail.closest('details');
  const trigger = picker.querySelector('summary');
  trigger.addEventListener('click', () => {
    const rect = trigger.getBoundingClientRect();
    picker.classList.toggle('below', rect.top < 236 && innerHeight - rect.bottom > 160);
  });
  document.addEventListener('click', event => {
    if (!picker.contains(event.target) || event.target.closest('.mail-options a')) picker.open = false;
  });
  document.addEventListener('focusin', event => {
    if (!picker.contains(event.target)) picker.open = false;
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.open) {
      picker.open = false;
      trigger.focus({preventScroll:true});
    }
  });
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(address.textContent);
      label.textContent = 'Copied!';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Selected. Copy manually';
    }
    reset = setTimeout(() => { label.textContent = 'Copy email'; }, 2800);
  });
}

const gallery = document.querySelector('.gallery');
if (gallery) {
  function selectArtwork(href) {
    for (const card of gallery.querySelectorAll('.project')) {
      card.classList.toggle('selected-art',card.querySelector('.case-link').href === href);
    }
  }
  selectArtwork(history.state?.artwork);
  // Restore the destination before the incoming transition captures the gallery.
  window.addEventListener('pagereveal',event=>{
    let source;
    try{
      source=sessionStorage.getItem(returnKey);
      sessionStorage.removeItem(returnKey);
    }catch{}
    if(!event.viewTransition)return;
    const link=source && [...gallery.querySelectorAll('.case-link')].find(a=>a.pathname.replace(/\.html$/,'')===source.replace(/\.html$/,''));
    const saved=history.state?.galleryY;
    if(Number.isFinite(saved))window.scrollTo({top:saved,behavior:'instant'});
    else if(!link)return;
    if(link){
      const card=link.closest('.project');
      settle(card);
      card.classList.remove('pending-reveal','opening');
      const art=card.querySelector('.journal-window,.screen,.look');
      const rect=art.getBoundingClientRect();
      const top=document.querySelector('header').getBoundingClientRect().bottom;
      const room=innerHeight-top;
      const margin=Math.min(32,room*.06);
      if(!Number.isFinite(saved) || rect.top<top+margin || rect.bottom>innerHeight-margin){
        // A half-scrolled card cannot receive the preview behind the sticky header.
        const y=top+Math.max(margin,(room-rect.height)/2);
        window.scrollBy({top:rect.top-y,behavior:'instant'});
        history.replaceState({...history.state,galleryY:scrollY},'');
      }
      card.classList.add('return-art');
      document.documentElement.classList.add('return-nav');
      const clear=()=>{
        card.classList.remove('return-art');
        document.documentElement.classList.remove('return-nav');
      };
      event.viewTransition.ready.then(clear,clear);
    }
    for (const card of gallery.querySelectorAll('.project')) {
      const rect=card.getBoundingClientRect();
      if (rect.bottom<=0 || rect.top>=innerHeight) continue;
      seen.add(card);
      card.classList.remove('pending-reveal','opening');
      settle(card);
    }
  });
  // Scrolling triggers a reveal, but stopping halfway never leaves a dim card.
  const playing = new Map();
  const seen = new Set();
  const restoring = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  function settle(card) {
    const animations = playing.get(card);
    if (!animations) return;
    playing.delete(card);
    for (const animation of animations) animation.cancel();
  }
  function enter(card, top) {
    card.classList.remove('pending-reveal');
    if (reduced.matches || card.matches(':focus-within') || top < innerHeight * .32) return;
    const animations = [];
    const speed = top < innerHeight * .68 ? .55 : 1;
    function reveal(node, from, duration, delay = 0) {
      animations.push(node.animate([from, {opacity:1,translate:'0 0',scale:'1'}], {
        duration:duration * speed, delay:delay * speed,
        easing:'cubic-bezier(.2,.72,.2,1)',fill:'backwards'
      }));
    }
    reveal(card, {opacity:0,translate:'0 42px',scale:'.966'}, 680);
    reveal(card.querySelector('.journal-window,.screen,.look'),
      {opacity:.42,translate:'0 17%',scale:'1.08'}, 760);
    reveal(card.querySelector('h3'), {opacity:.18,translate:'0 25px'}, 510, 60);
    for (const node of card.querySelectorAll('.projectinfo > small,.projectinfo > p')) {
      reveal(node,{opacity:.2,translate:'0 20px'},480,115);
    }
    playing.set(card,animations);
    animations[1].onfinish = () => {
      if (playing.get(card) === animations) playing.delete(card);
    };
  }
  const revealCards = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = entry.target;
      if (!entry.isIntersecting) {
        settle(card);
        if (entry.boundingClientRect.top >= innerHeight) {
          seen.delete(card);
          card.classList.add('pending-reveal');
        }
      } else if (!seen.has(card) && (entry.intersectionRatio >= .34 || entry.intersectionRect.height >= innerHeight * .29)) {
        seen.add(card);
        enter(card, entry.boundingClientRect.top);
      } else if (entry.intersectionRatio >= .85) {
        // A large scroll can move the next card into reading position in one frame.
        for (const animation of playing.get(card) || []) animation.updatePlaybackRate(2);
      }
    }
  }, {threshold:[0,.15,.25,.30,.34,.85]});
  for (const card of gallery.querySelectorAll('.project')) {
    if (restoring && card.classList.contains('selected-art')) seen.add(card);
    else if (card.getBoundingClientRect().top >= innerHeight) card.classList.add('pending-reveal');
    revealCards.observe(card);
    card.addEventListener('focusin',()=>{
      seen.add(card);
      card.classList.remove('pending-reveal');
      settle(card);
    });
  }
  window.addEventListener('pagehide',()=>playing.forEach((_,card)=>settle(card)));
  // Warm only the small case documents. The gallery already displays the hero images.
  if(!navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType || '')){
    const nearWork=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        nearWork.unobserve(entry.target);
        const url=entry.target.href;
        const hint=document.createElement('link');
        if(hint.relList.supports('prefetch')){
          hint.rel='prefetch';
          hint.href=url;
          document.head.append(hint);
        }else{
          fetch(url,{mode:'same-origin',priority:'low'}).catch(()=>{});
        }
      }
    },{rootMargin:'900px 0px'});
    for(const link of gallery.querySelectorAll('.case-link'))nearWork.observe(link);
  }
  let opening;
  window.addEventListener('pageshow',()=>{
    opening?.classList.remove('opening');
    opening=null;
  });
  gallery.addEventListener('click', event => {
    const link=event.target.closest('.case-link');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if(opening){event.preventDefault();return}
    const artwork = link.href;
    const card=link.closest('.project');
    settle(card);
    selectArtwork(artwork);
    history.replaceState({ ...history.state, artwork, galleryY: scrollY }, '');
    if(reduced.matches)return;
    // Let native navigation run immediately, in parallel with the lift.
    opening=card;
    card.classList.add('opening');
  });
  window.addEventListener('pageshow', event => {
    const returning = event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    if (returning && Number.isFinite(history.state?.galleryY)) {
      requestAnimationFrame(() => window.scrollTo({top: history.state.galleryY, behavior: 'instant'}));
    }
  });
}

const eventViewer = document.querySelector('#event-viewer');
if (eventViewer) {
  const links = document.querySelectorAll('.beyond nav a');
  for (const button of document.querySelectorAll('.event-photo')) {
    button.addEventListener('click', () => {
      const image = button.querySelector('img');
      const credit = button.closest('article').querySelector('figcaption a');
      const enlarged = eventViewer.querySelector('img');
      enlarged.src = image.src;
      enlarged.alt = image.alt;
      const source = eventViewer.querySelector('a');
      source.href = credit.href;
      source.textContent = credit.textContent;
      eventViewer.showModal();
    });
  }
  eventViewer.addEventListener('click', event => {
    if (event.target === eventViewer) eventViewer.close();
  });
  const trackEvent = new IntersectionObserver(changes => {
    for (const change of changes) {
      if (!change.isIntersecting) continue;
      links.forEach(link => {
        if (link.hash === '#' + change.target.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-30% 0px -40% 0px' });
  document.querySelectorAll('.event-story').forEach(story => trackEvent.observe(story));
}
const detailViewer = document.querySelector('#detail-viewer');
if (detailViewer) {
  const image = detailViewer.querySelector('img');
  for (const button of document.querySelectorAll('.detail-photo')) {
    button.addEventListener('click', () => {
      const original = button.querySelector('img');
      image.src = original.src;
      image.alt = original.alt;
      detailViewer.querySelector('p').textContent = original.alt;
      detailViewer.showModal();
    });
  }
  detailViewer.addEventListener('click', event => {
    if (event.target === detailViewer) detailViewer.close();
  });
}


function dotColor(row,night){
  const light=62-row*.47;
  return 'hsl('+(238-row*.25+night*3)+' 88% '+(light+night*(78-light+row*.13))+'%)';
}

// Paint over the page without trapping focus, clicks or scrolling.
function matrixRain(){
  const canvas=document.createElement('canvas');
  canvas.className='egg-matrix';
  canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);
  const ctx=canvas.getContext('2d');
  const symbols='01<>/{}KH.0123456789';
  let frame, timer, done=false;
  function stop(){
    if(done)return;
    done=true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    document.removeEventListener('keydown',escape);
    if(reduced.matches)canvas.remove();
    else canvas.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'}).onfinish=()=>canvas.remove();
  }
  function escape(e){if(e.key==='Escape')stop()}
  canvas.stopRain=stop;
  document.addEventListener('keydown',escape);
  function paint(now){
    const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      ctx.setTransform(d,0,0,d,0,0);
    }
    const night=Number(document.body.classList.contains('after-hours'));
    ctx.clearRect(0,0,w,h);
    ctx.font='14px Plex,monospace';
    const colors=Array.from({length:18},(_,i)=>dotColor(i*2.7,night));
    for(let x=8;x<w;x+=23){
      const head=(now*(.09+.11*Math.sin(x*9)**2)+x*719)%(h+306);
      for(let i=0;i<18;i++){
        const y=head-i*17;
        if(y<0||y>h+15)continue;
        ctx.globalAlpha=i ? .58*(1-i/18)**1.5 : .92;
        ctx.fillStyle=colors[i];
        ctx.fillText(symbols[(Math.floor(now/170)+x*9+i*17)%symbols.length],x,y);
      }
    }
    if(!reduced.matches)frame=requestAnimationFrame(paint);
  }
  paint(performance.now());
  timer=setTimeout(stop,3600);
}

function arcade(mode){
  if(document.querySelector('dialog[open]'))return;
  const rain=document.querySelector('.egg-matrix');
  rain?.stopRain();
  if(mode==='matrix')return rain?undefined:matrixRain();
  const box=document.createElement('dialog');
  box.className='arcade egg-'+mode;
  box.setAttribute('aria-label',mode==='404'?'Page recovery':'Brick Breaker');
  box.innerHTML='<button class="exit" aria-label="Close">&times;</button>';
  document.body.append(box);
  let frame,timer,closing=false;
  function dismiss(){
    if(closing)return;
    closing=true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if(reduced.matches)box.close();
    else box.animate([{opacity:1},{opacity:0}],{duration:350,fill:'forwards'}).onfinish=()=>box.close();
  }
  box.querySelector('.exit').onclick=dismiss;
  box.oncancel=e=>{e.preventDefault();dismiss()};
  box.onclose=()=>{cancelAnimationFrame(frame);clearTimeout(timer);box.remove();document.dispatchEvent(new Event("arcadechange"))};
  box.showModal();
  document.dispatchEvent(new Event("arcadechange"));
  if(mode==='404'){
    box.insertAdjacentHTML('beforeend','<div class="lost"><small>kananhajiyev.cv / lost</small><div class="codes"><strong>4<i>0</i>4</strong><strong>200</strong></div><p aria-live="polite">The page took a coffee break.</p><div class="recovery"><div><span>Finding the page</span><output aria-hidden="true">0%</output></div><div class="track"><i></i></div></div></div>');
    const label=box.querySelector('.recovery span'),percent=box.querySelector('output'),bar=box.querySelector('.track i');
    const start=performance.now();
    function load(now){
      const t=Math.min(1,(now-start)/4200);
      const progress=Math.round(100*(t+.045*Math.sin(4*Math.PI*t)));
      percent.textContent=progress+'%';
      bar.style.transform='scaleX('+progress/100+')';
      const text=progress<35?'Finding the page':progress<75?'Brewing coffee':progress<100?'Restoring portfolio':'Ready';
      if(label.textContent!==text)label.textContent=text;
      if(t<1){frame=requestAnimationFrame(load);return}
      box.classList.add('recovered');
      box.querySelector('.lost small').textContent='kananhajiyev.cv / home';
      box.querySelector('.lost p').textContent='Back online. Coffee secured.';
      timer=setTimeout(dismiss,1450);
    }
    frame=requestAnimationFrame(load);
    return;
  }

  box.insertAdjacentHTML('beforeend',`
    <div class="game">
      <button class="pause" aria-label="Pause game" title="Pause (Space)" hidden><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="1" width="3.5" height="14" rx="1"/><rect x="9.5" y="1" width="3.5" height="14" rx="1"/></svg></button>
      <div class="game-head"><b>Brick Breaker<span>.</span></b><output></output></div>
      <div class="board"><canvas width="1280" height="1040" aria-label="Clear the kh. logo by bouncing the ball off your paddle"></canvas></div>
      <div class="meter" aria-hidden="true"><i></i><i></i></div>
      <small aria-live="polite"></small>
      <p>Move with A / D, arrows, mouse or touch.</p><button class="serve">Start</button>
    </div>`);
  const game=box.querySelector('.game'),status=game.querySelector('output'),button=game.querySelector('.serve');
  const pauseButton=game.querySelector('.pause');
  const canvas=game.querySelector('canvas'),ctx=canvas.getContext('2d'),hint=game.querySelector('p');
  ctx.scale(2,2);
  const night=Number(document.body.classList.contains('after-hours'));
  const style=getComputedStyle(box);
  const paper=style.getPropertyValue('--paper'),ink=style.getPropertyValue('--ink'),blue=style.getPropertyValue('--blue');
  // Sample the same Instrument glyph mask as the hero, at brick resolution.
  const pixels=markPixels(),bricks=[];
  for(let row=0;row<11;row++){
    for(let col=0;col<17;col++){
      // Omit the extra stem sample and close the gap at both arms of the k.
      if(col===7)continue;
      const sample=(43+row*13)*360+64+col*14;
      if(pixels[sample*4+3]<128)continue;
      const dot=col>=15;
      const gridCol=col>7?col-1:col;
      bricks.push({x:82+gridCol*30,y:27+row*21,color:dot?blue:dotColor(row*4.7,night),active:true,dot});
    }
  }
  const [wideBar,slowBar]=game.querySelectorAll('.meter i'),label=game.querySelector('small');
  const types=['wide','slow','multi'],drops=[],balls=[];
  const dropChance=.12, maxBalls=5;
  const timers={wide:0,slow:0};
  const reach=()=>timers.wide?96:57;
  const paddleY=469, capRadius=7, ballRadius=9;
  const contact=capRadius+ballRadius;
  function showPower(){
    wideBar.style.transform='scaleX('+(timers.wide/8)+')';
    slowBar.style.transform='scaleX('+(timers.slow/8)+')';
    const effects=[];
    if(balls.length>1)effects.push('Multiball × '+balls.length);
    if(timers.wide)effects.push('Wide '+Math.ceil(timers.wide)+'s');
    if(timers.slow)effects.push('Slow '+Math.ceil(timers.slow)+'s');
    const text=effects.join(' · ') || 'Catch falling power-ups with your paddle';
    if(label.textContent!==text)label.textContent=text;
  }
  function fall(dt){
    for(let i=drops.length-1;i>=0;i--){
      const drop=drops[i];
      drop.y+=dt*245;
      if(drop.y>=448 && drop.y<=490 && Math.abs(drop.x-player)<=reach()+36){
        if(drop.type==='multi'){
          const speed=350+score*1.45;
          for(const direction of [-1,1]){
            if(balls.length>=maxBalls)break;
            const angle=direction*(.52+Math.random()*.26);
            balls.push({x:player+direction*16,y:449,vx:Math.sin(angle)*speed,vy:-Math.cos(angle)*speed,trail:[]});
          }
        }else{
          timers[drop.type]=8;
        }
        drops.splice(i,1);
        player=clamp(player);
        showPower();
      }else if(drop.y>535)drops.splice(i,1);
    }
  }
  let player=320,target=320,score=0,lives=3,last=0,running=false,left=false,right=false;
  const clamp=n=>Math.max(reach(),Math.min(640-reach(),n));
  function rect(a,b,w,h,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(a,b,w,h,r);ctx.fill();
  }
  function draw(){
    ctx.clearRect(0,0,640,520);

    for(const brick of bricks)if(brick.active){
      rect(brick.x,brick.y,27,18,4,brick.color);
      if(brick.dot)rect(brick.x+11,brick.y+6,5,5,2.5,'#fff');
    }
    ctx.font='700 17px Instrument, sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    for(const drop of drops){
      rect(drop.x-38,drop.y-15,76,30,15,ink);
      ctx.fillStyle=paper;
      ctx.fillText(drop.type.toUpperCase(),drop.x,drop.y,66);
    }
    rect(player-reach(),paddleY-capRadius,2*reach(),2*capRadius,capRadius,timers.wide||timers.slow?blue:ink);
    for(const {x,y,trail} of balls){
      trail.forEach(([a,b],i)=>{ctx.globalAlpha=(i+1)/24;rect(a-5,b-5,10,10,5,blue)});
      ctx.globalAlpha=1;
      rect(x-ballRadius,y-ballRadius,2*ballRadius,2*ballRadius,ballRadius,blue);
    }
  }
  function update(){status.textContent=score+' / '+bricks.length+' · '+lives+(lives===1?' life':' lives')}
  function wait(message,action){
    running=false;release();
    pauseButton.hidden=true;
    hint.textContent=message;button.textContent=action;button.hidden=false;button.focus({preventScroll:true});
  }
  function serve(){
    drops.length=0;timers.wide=timers.slow=0;
    player=target=320;
    balls.length=0;
    balls.push({x:320,y:447,vx:lives===2?-156:156,vy:-310,trail:[]});
    showPower();
  }
  let countingDown=false;
  function resumeCountdown(){
    countingDown=true;
    running=true;
    canvas.focus({preventScroll:true});
    const start=performance.now();
    function count(now){
      const elapsed=Math.max(0,(now-start)/700);
      draw();
      if(elapsed>=3){
        countingDown=false;
        last=now;
        frame=requestAnimationFrame(tick);
        return;
      }
      const phase=elapsed%1;
      const fade=reduced.matches?1:Math.min(1,phase*7,(1-phase)*5);
      ctx.save();
      ctx.globalAlpha=.8*(reduced.matches?1:Math.min(1,elapsed*6,(3-elapsed)*4));
      ctx.fillStyle=paper;
      ctx.fillRect(0,0,640,520);
      ctx.translate(320,260);
      const scale=reduced.matches?1:1-.14*(1-phase)**4+.05*phase;
      ctx.scale(scale,scale);
      ctx.globalAlpha=fade;
      ctx.fillStyle=blue;
      ctx.font='700 168px Instrument, sans-serif';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillText(String(3-Math.floor(elapsed)),0,0);
      ctx.restore();
      frame=requestAnimationFrame(count);
    }
    frame=requestAnimationFrame(count);
  }
  function showGameScreen(state){
    const won=state==='won',paused=state==='paused';
    if(paused && (!running||closing))return;
    cancelAnimationFrame(frame);
    countingDown=false;
    running=false;
    release();
    const result=document.createElement(won?'button':'section');
    result.className='victory';
    result.innerHTML=`<strong>${paused?'Paused':won?'You won':'Game over'}<span>.</span></strong>
      <small>${won?'All '+score:score+' of '+bricks.length} bricks cleared</small>`;
    result.prepend(document.querySelector('.brand svg').cloneNode(true));
    const exit=box.querySelector('.exit');
    if(won){
      controls.abort();
      result.insertAdjacentHTML('beforeend','<span class="return-label">Back to portfolio &rarr;</span>');
      result.onclick=dismiss;
    }else{
      result.insertAdjacentHTML('beforeend',`<div class="end-actions">
        <button class="return-label">${paused?'Continue':'Play again'}</button>
        ${paused?'<button class="restart">Restart</button>':''}
        <button class="leave-game">Back to portfolio &rarr;</button>
      </div>`);
      result.querySelector('.leave-game').onclick=dismiss;
      function resume(restart){
        if(closing)return;
        box.replaceChildren(exit,game);
        if(restart)startGame(true);
        else resumeCountdown();
      }
      result.querySelector('.return-label').onclick=()=>resume(!paused);
      if(paused)result.querySelector('.restart').onclick=()=>resume(true);
    }
    box.replaceChildren(result);
    box.scrollTop=0;
    (won?result:result.querySelector('button')).focus({preventScroll:true});
  }
  function move(ball,dt){
    let {x,y,vx,vy}=ball;
    const px=x,py=y;
    x+=vx*dt;y+=vy*dt;
    if(x<9||x>631){x=Math.max(9,Math.min(631,x));vx=-vx}
    if(y<9){y=9;vy=Math.abs(vy)}
    // The paddle is a line segment with circular ends. Expand it by the ball radius.
    const dx=Math.max(0,Math.abs(x-player)-(reach()-capRadius));
    const dy=y-paddleY;
    if(dx*dx+dy*dy<=contact*contact){
      if(dy<=capRadius){
        // A sideways save should clear the paddle even if it keeps moving under the ball.
        y=paddleY-contact;
        if(vy>0){
          const offset=(x-player)/(reach()+ballRadius);
          const angle=Math.abs(offset)<.07 ? Math.sign(vx||1)*.08 : offset*1.09;
          const speed=350+score*1.45;
          vx=Math.sin(angle)*speed;vy=-Math.cos(angle)*speed;
        }
      }else{
        // A ball already below the paddle cannot be rescued from underneath.
        y=paddleY+contact;
        vy=Math.abs(vy);
      }
    }
    for(const brick of bricks){
      if(!brick.active||x<brick.x-9||x>brick.x+36||y<brick.y-9||y>brick.y+27)continue;
      if(px<brick.x-9||px>brick.x+36){vx=-vx;x=px}
      else {vy=-vy;y=py}
      if(Math.random()<dropChance){
        const count=balls.length>=maxBalls?2:types.length;
        const type=types[Math.floor(Math.random()*count)];
        drops.push({x:brick.x+13.5,y:brick.y+9,type});
      }
      brick.active=false;score++;update();
      if(score===bricks.length)showGameScreen('won');
      break;
    }
    ball.x=x;ball.y=y;ball.vx=vx;ball.vy=vy;
  }
  function advance(dt){
    for(let n=balls.length-1;n>=0&&running;n--){
      move(balls[n],dt);
      if(balls[n].y>529){
        balls.splice(n,1);
        showPower();
      }
    }
    if(!balls.length && running){
      lives--;update();serve();
      if(lives)wait('Ball lost. Ready for another serve?','Serve');
      else showGameScreen('lost');
    }
  }
  function tick(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(timers.wide||timers.slow){
      timers.wide=Math.max(0,timers.wide-dt);
      timers.slow=Math.max(0,timers.slow-dt);
      showPower();
    }
    if(left||right)target=clamp(target+(Number(right)-Number(left))*600*dt);
    target=clamp(target);
    const destination=clamp(player+(target-player)*(1-Math.exp(-32*dt)));
    if(!reduced.matches)for(const {x,y,trail} of balls){
      trail.push([x,y]);
      if(trail.length>7)trail.shift();
    }
    // Sample paddle travel too, including quick pointer swipes between frames.
    const steps=Math.max(1,Math.ceil(dt*200),Math.ceil(Math.abs(destination-player)/4));
    for(let i=0;i<steps&&running;i++){
      player=clamp(player+(destination-player)/(steps-i));
      fall(dt/steps);
      advance(dt/steps*(timers.slow ? .55 : 1));
    }
    draw();
    if(running)frame=requestAnimationFrame(tick);
  }
  canvas.onpointermove=canvas.onpointerdown=e=>{
    if(running&&!countingDown)target=clamp(e.offsetX*640/canvas.clientWidth);
    if(e.type==='pointerdown')canvas.setPointerCapture(e.pointerId);
  };
  const controls=new AbortController();
  const options={capture:true,signal:controls.signal};
  const held=new Set();
  function release(){
    held.clear();left=right=false;
  }
  function keyboard(e){
    if(!box.open||!game.isConnected||closing||e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.key.toLowerCase(),down=e.type==='keydown';
    if(key===' '||key==='enter'){
      if(e.target.closest('.exit,.pause') && e.target.matches(':focus-visible'))return;
      e.preventDefault();
      if(down&&!e.repeat){
        if(!running)button.click();
        else if(key===' ')showGameScreen('paused');
      }
      return;
    }
    if(!['a','d','arrowleft','arrowright'].includes(key))return;
    e.preventDefault();
    if(countingDown)return;
    if(down){
      if(e.repeat)return;
      if(!running)button.click();
      held.add(key);
      target=clamp(player+(key==='a'||key==='arrowleft'?-28:28));
    }else held.delete(key);
    left=held.has('a')||held.has('arrowleft');
    right=held.has('d')||held.has('arrowright');
  }
  // Capture before focus can leave the dialog when the serve button hides.
  window.addEventListener('keydown',keyboard,options);
  window.addEventListener('keyup',keyboard,options);
  window.addEventListener('blur',()=>{
    if(running)showGameScreen('paused');
    else release();
  },{signal:controls.signal});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && running)showGameScreen('paused');
  },options);
  box.addEventListener('close',()=>controls.abort(),{once:true});
  button.focus({preventScroll:true});
  pauseButton.onclick=()=>showGameScreen('paused');
  button.onclick=()=>startGame(false);
  function startGame(restart){
    if(running||closing)return;
    if(restart){
      for(const brick of bricks)brick.active=true;
      score=0;lives=3;serve();update();draw();
    }
    running=true;button.hidden=true;pauseButton.hidden=false;
    canvas.tabIndex=-1;canvas.focus({preventScroll:true});
    hint.textContent='Move with A / D, arrows, mouse or touch.';
    if(restart)return resumeCountdown();
    last=performance.now();frame=requestAnimationFrame(tick);
  }
  serve();update();draw();
}
