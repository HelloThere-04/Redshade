// Small moving things on the guide pages. Everything here is decoration:
// all text that matters is in the HTML, and the pages are complete without this file.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const after = (el, ...kids) => { el.after(...kids); };
const seen = (el, go, share = 0.6) => new IntersectionObserver((x, o) => { if (x.some((i) => i.isIntersecting)) { o.disconnect(); go(); } }, { threshold: share }).observe(el);
const page = location.pathname.split('/').filter(Boolean).pop();

// Every page: the blind from the start page comes down over the pictures. A tap plays it again.
$$('.shots').forEach((row) => {
  const figs = $$('figure', row).filter((f) => !$('img', f).src.includes('page-white'));
  figs.forEach((f, i) => {
    const img = $('img', f), box = make('span', { className: 'drop' });
    img.replaceWith(box);
    const day = make('img', { src: img.src.replace(/page-\w+/, 'page-white'), alt: '', width: 780, height: 1200, className: 'over' });
    box.append(img, day, make('i'));
    const play = () => {
      if (calm.matches) return box.classList.add('down');
      box.classList.remove('down', 'play'); void box.offsetWidth; box.classList.add('play');
      box.style.setProperty('--late', `${i * 0.35}s`);
    };
    if (calm.matches) box.classList.add('down'); else seen(row, play, 0.4);
    box.addEventListener('click', () => { play(); box.style.setProperty('--late', '0s'); });
  });
});

const pages = {
  // The longer it stays dark, the more stars you see. White light takes them away, red light doesn't.
  'red-mode'() {
    const cv = make('canvas', { width: 1, height: 1 }), say = make('p', { className: 'note' }), white = make('button', { type: 'button', textContent: 'White lamp' }), red = make('button', { type: 'button', textContent: 'Red lamp' });
    say.setAttribute('aria-live', 'polite'); cv.setAttribute('aria-hidden', 'true');
    const glow = make('i'), sky = make('div', { className: 'sky' }, cv, glow, make('div', { className: 'keys' }, white, red));
    after($$('h2')[1].previousElementSibling, sky, say);
    const START = 'Wait in the dark and watch the stars come out. Then try the two lamps. It is an illustration, much faster than real eyes.';
    say.textContent = START;
    // The last stars form a constellation: a coffee cup from the café by the water.
    const CUP = [[0.70, 0.30], [0.72, 0.58], [0.77, 0.70], [0.85, 0.70], [0.90, 0.58], [0.92, 0.30]], EAR = [[0.915, 0.36], [0.965, 0.40], [0.96, 0.54], [0.905, 0.55]];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: 170 }, () => ({ x: rnd(), y: rnd(), r: 0.4 + rnd() ** 3 * 1.3, at: 0.04 + rnd() * 0.86 }));
    [...CUP, ...EAR].forEach(([x, y]) => stars.push({ x, y, r: 1.6, at: 0.5 }));
    let eyes = 0, last = 0, on = false, found = false, busy = false;
    const draw = () => {
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1), c = cv.getContext('2d');
      if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.fillStyle = '#fff';
      for (const s of stars) { const a = Math.min(1, Math.max(0, (eyes - s.at) / 0.1)); if (a) { c.globalAlpha = a; c.beginPath(); c.arc(s.x * w, s.y * h, s.r, 0, 7); c.fill(); } }
      const line = Math.max(0, (eyes - 0.93) / 0.07);
      if (line) { c.globalAlpha = line * 0.8; c.strokeStyle = '#f00'; c.lineWidth = 1.5; for (const p of [[...CUP, CUP[0]], EAR]) { c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * w, y * h)); c.stroke(); } }
    };
    const tick = (t) => {
      if (!on) return;
      eyes = Math.min(1, eyes + Math.min(0.1, (t - last) / 1000) / 24); last = t; draw();
      if (eyes === 1 && !found) { found = true; say.textContent = 'You found the Coffee Cup. Astronomers have never heard of it.'; }
      if (eyes < 1) requestAnimationFrame(tick); else on = false;
    };
    const run = () => { if (!on && eyes < 1) { on = true; last = performance.now(); requestAnimationFrame(tick); } };
    const lamp = (kind, text) => () => { if (busy) return; busy = true; sky.dataset.lamp = kind; say.textContent = text; if (kind === 'white') { eyes = 0; found = false; draw(); } setTimeout(() => { delete sky.dataset.lamp; busy = false; if (!calm.matches) run(); }, 1600); };
    white.onclick = lamp('white', 'All gone. A few seconds of bright light are enough, and your eyes start again.');
    red.onclick = lamp('red', 'The stars are still there. Dim red light hardly touches your night vision.');
    if (calm.matches) { eyes = 0.92; draw(); } else new IntersectionObserver(([e]) => { if (e.isIntersecting) run(); else on = false; }).observe(sky);
    addEventListener('resize', draw);
    // Red ink on white paper disappears under a red lamp.
    const slip = $('.slip'), light = make('button', { type: 'button', textContent: 'Red lamp' }); light.setAttribute('aria-pressed', 'false');
    after(slip, make('div', { className: 'keys' }, light));
    light.onclick = () => light.setAttribute('aria-pressed', slip.classList.toggle('lamp'));
  },

  // A lamp cord switches this page to white. Pull it too often and the bulb gives up.
  'safari-dark-mode'() {
    const cord = make('button', { type: 'button', className: 'cord' }), say = make('p', { className: 'bulb' }); let pulls = 0;
    cord.setAttribute('aria-label', 'Switch the light on or off'); say.setAttribute('role', 'status');
    $('main').append(cord); after($('.by'), say);
    const TEXT = ['', 'This is a website without dark mode. Pull again.', 'Better.', 'You like that cord.', 'Careful, it is an old lamp.', 'One more and it breaks.'];
    cord.onclick = () => {
      cord.classList.remove('tug'); void cord.offsetWidth; cord.classList.add('tug');
      if (pulls > 5) return;
      pulls++;
      const broke = pulls > 5; document.documentElement.classList.toggle('lit', !broke && pulls % 2 === 1);
      say.textContent = broke ? 'The bulb is gone. It stays dark now, which was the idea.' : TEXT[pulls];
    };
  },

  // One evening on a slider: the page changes with the clock.
  'dark-mode-or-red-mode'() {
    const row = $('.shots'), pic = (n) => make('img', { src: `../img/page-${n}.webp`, alt: '', width: 780, height: 1200, className: n });
    const view = make('div', { className: 'clockview' }, pic('white'), pic('dark'), pic('red')), out = make('output'), range = make('input', { type: 'range', min: 0, max: 36, value: 0, id: 'clock' });
    const say = make('p'); say.setAttribute('aria-live', 'polite');
    const label = make('label', { htmlFor: 'clock' }, 'One evening, ', out);
    row.before(make('div', { className: 'evening' }, view, make('div', {}, label, range, say)));
    const STEPS = [[0, 'white', 'Still light outside. The page can stay as it is.'], [8, 'warm', 'Night Shift. The page is warmer, and still bright.'], [16, 'dark', 'Dark mode. The background is black, pictures keep their colours.'], [25, 'red', 'Red mode. No green and no blue left, the stars can come.'], [36, 'red', 'Three o’clock. No website is this important. Good night.']];
    const show = () => {
      const n = +range.value, m = 18 * 60 + n * 15, step = STEPS.filter((s) => n >= s[0]).pop();
      out.textContent = `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; range.setAttribute('aria-valuetext', out.textContent);
      view.dataset.now = step[1]; view.classList.toggle('asleep', n === 36); if (say.textContent !== step[2]) say.textContent = step[2];
    };
    range.oninput = show; show();
  },

  // Tap the word Noir.
  'noir-alternative'() {
    const h = $('h1'), at = h.firstChild, i = at.data.indexOf('Noir'); if (i < 0) return;
    const word = at.splitText(i); word.splitText(4);
    const b = make('button', { type: 'button', className: 'noir', textContent: 'Noir' }), say = make('p', { className: 'bulb' }); say.setAttribute('role', 'status'); word.replaceWith(b); after($('.by'), say);
    const slats = make('div', { className: 'slats' }); slats.setAttribute('aria-hidden', 'true'); document.body.append(slats);
    const LINES = ['The night was dark. The website wasn’t.', 'She had a white background and no settings page.', 'I pulled the blind. It was the only thing I knew how to do.', 'Case closed.'];
    let n = 0;
    b.onclick = () => { say.textContent = LINES[n++ % LINES.length]; if (calm.matches) return void slats.classList.toggle('on'); slats.classList.remove('on'); void slats.offsetWidth; slats.classList.add('on'); };
  },

  // Dimming by glare, to try out. The café closes in the end.
  'dark-reader-alternative'() {
    const list = $$('.dots')[0], cup = make('img', { src: '../img/cup.svg', alt: 'A white cup on a white table', width: 800, height: 380 }), lake = make('img', { src: '../img/lake-small.webp', alt: 'The lake at dusk', width: 1000, height: 575 });
    const b = make('button', { type: 'button', textContent: 'Dim bright pictures' }), say = make('p', { className: 'note' }), box = make('div', { className: 'glare' }, cup, lake); let n = 0;
    say.setAttribute('aria-live', 'polite'); say.textContent = 'The brighter a picture, the more it is dimmed.'; b.setAttribute('aria-pressed', 'false');
    after(list, box, make('p', { className: 'go keys' }, b), say);
    b.onclick = () => {
      n++; const dim = n % 2 === 1; box.classList.toggle('dim', dim); b.setAttribute('aria-pressed', dim);
      const closed = n >= 7; box.classList.toggle('closed', closed);
      say.textContent = closed ? 'The café is closed. Somebody kept playing with the lights.' : dim ? 'The white cup drops to 40 % brightness, the evening lake only to 90 %.' : 'Both at full brightness again.';
    };
  },
};
pages[page]?.();
