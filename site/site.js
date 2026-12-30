import { redFilter } from './redfilter.js';
const $ = (s) => document.querySelector(s), clamp = (x) => Math.min(1, Math.max(0, x));
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// Scrolling moves the two blinds, then the black disc in front of the sun. At the end the disc
// shrinks away and a red moon is left: a zero next to "Free forever" read like "0 free forever".
const blind = $('.blind'), stage = $('.blind .stage'), zero = $('.zero'), sky = $('.zero .stage'), words = $('.words');
const HALF = 0.46, REST = 0.08;       // share of the way for each blind, and a pause between them
const picture = $('.day img'), install = $('#install');
const range = (el) => el.offsetHeight - innerHeight;
const sill = () => (picture.offsetTop + 1) / stage.offsetHeight;
let queued = false;
function draw() {
  queued = false;
  const top = (el) => el.getBoundingClientRect().top, bottom = (el) => el.getBoundingClientRect().bottom;
  const lit = calm.matches ? bottom($('.day')) > 0 : top(blind) > -2;
  document.documentElement.dataset.top = lit ? 'day' : top(install) <= 0 && bottom(install) > 0 ? 'red' : 'dark';
  if (calm.matches) return;
  const p = clamp(-blind.getBoundingClientRect().top / range(blind));
  // Dark mode leaves pictures alone, so the black blind ends where the picture begins.
  stage.style.setProperty('--a', (clamp(p / HALF) * sill()).toFixed(4));
  stage.style.setProperty('--b', clamp((p - HALF - REST) / HALF).toFixed(4));
  stage.classList.toggle('done', p >= HALF);
  stage.classList.toggle('second', p >= HALF + REST / 2);
  const q = clamp(-zero.getBoundingClientRect().top / range(zero));
  sky.style.setProperty('--c', (1 - (1 - clamp(q / 0.3)) ** 2).toFixed(4));
  sky.style.setProperty('--d', clamp((q - 0.7) / 0.1).toFixed(3));
  words.dataset.n = q < 0.16 ? '' : q < 0.34 ? 0 : q < 0.48 ? 1 : q < 0.62 ? 2 : q < 0.7 ? 3 : q < 0.78 ? '' : 'end';
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); calm.addEventListener('change', queue);
draw();

// The rings can be pulled. Pulling only scrolls, so there is one truth about where the blind is.
document.querySelectorAll('.pull').forEach((ring, i) => {
  const top = () => blind.getBoundingClientRect().top + scrollY, to = (share) => top() + range(blind) * (i * (HALF + REST) + HALF * share);
  let from = null, moved = false;
  ring.onpointerdown = (e) => { from = { y: e.clientY, at: scrollY }; moved = false; ring.setPointerCapture(e.pointerId); };
  ring.onpointermove = (e) => {
    if (!from) return;
    const dy = e.clientY - from.y;
    if (Math.abs(dy) > 5) moved = true;
    if (moved) scrollTo({ top: Math.max(to(0), Math.min(to(1), from.at + (dy / (innerHeight * (i ? 1 : sill()))) * range(blind) * HALF)), behavior: 'instant' });
  };
  ring.onpointerup = ring.onpointercancel = () => { from = null; };
  ring.onclick = () => { if (!moved) scrollTo({ top: to(1) + 2, behavior: 'smooth' }); moved = false; };
});

// The sample page uses the extension's own filter.
const sample = $('#sample'), panel = $('#panel'), red = $('#red');
function show() {
  const dark = $('#dark').checked, dim = $('#dim').checked, text = panel.elements.text.value, n = +red.value;
  sample.className = `sample${dark ? ' night' : ''}${dark && text !== 'normal' ? ' ' + text : ''}${dim ? ' dim' : ''}`;
  sample.style.filter = redFilter(n, dark, text !== 'normal');
  panel.style.filter = redFilter(n, true, false);
  $('#much').value = `${n} %`;
  const say = n === 100 ? 'Pure red. Green and blue are exactly 0, in text and in pictures.'
    : n ? 'The further you go, the less green and blue is left.'
      : !dark ? 'This is how the page looks without Redshade.'
        : text !== 'normal' ? 'Softer text, with large titles a step darker.'
          : dim ? 'The white cup is dimmed a lot, the evening lake only a little.'
            : 'The page is black now. Pictures keep their colours.';
  if ($('#fact').textContent !== say) $('#fact').textContent = say;
}
panel.addEventListener('input', show); panel.addEventListener('submit', (e) => e.preventDefault());
show();
