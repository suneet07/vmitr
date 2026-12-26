import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { holdWheel, scrollToTarget, setLenis } from './scroll';
import { centres, drawThread, stackedSteps } from './thread';

/* All page motion: GSAP with ScrollTrigger and SplitText, and Lenis for smooth scrolling.
   With "reduce motion" on, none of it runs and the pages are static and complete. */

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

const $ = (selector, el = document) => el.querySelector(selector);
const $$ = (selector, el = document) => [...el.querySelectorAll(selector)];
const lightIn = el => $('canvas.light', el || document)?.light;

/* Runs once for each page. Returns the clean-up. */
export function startMotion() {
  const root = document.documentElement;

  const mm = gsap.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 1000px)', pin: '(min-width: 1000px) and (min-height: 640px)', stacked: stackedSteps }, ctx => {
    const { motion, wide, pin, stacked } = ctx.conditions;
    if (!motion) return;
    const stopLenis = glide();
    root.classList.toggle('pinned', pin);
    const has = (selector, run) => $(selector) && run();
    let undo;
    has('.hero:not(.sub)', () => hero(wide));
    has('.hero.sub', subHero);
    has('.services', () => { undo = pin ? services() : cards('.slide'); });
    has('.panels', () => cards('.panel', wide ? { y: 140 } : { x: 90, y: 0 }, '.panels'));
    has('.about', () => about(wide));
    has('.path', () => join(stacked));
    numbers();
    headings();
    has('.pills', () => cards('.pills li', { y: 34 }, '.pills'));
    has('.rail', () => cards('.rail li', { x: 90, y: 0 }, '.rail'));
    has('.voice-grid', () => cards('.voice-grid > *', undefined, '.voice-grid'));
    has('.pair', () => pair(wide));
    has('.team', () => cards('.team li', { y: 70 }, '.team ul'));
    ['.who-grid', '.points', '.tour-box', '.tab-panels', '.all-voices > div', '.reach'].forEach(s => has(s, () => cards(s + ' > *', { y: 60 }, s)));
    $$('.rows ul').forEach(row => cards($$('li', row), { y: 60 }, row));
    $$('.compare tbody').forEach(part => cards($$('tr', part), { y: 20 }, part));
    has('.chapter.alone', () => gsap.from('.chapter.alone', { scale: .86, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: '.chapter.alone', start: 'top bottom', end: 'bottom 95%', scrub: .5 } }));
    has('.one-voice', () => SplitText.create('.one-voice blockquote', { type: 'words', autoSplit: true, onSplit: s => gsap.from(s.words, { opacity: .16, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.one-voice', start: 'top 80%', end: 'top 30%', scrub: .4 } }) }));
    has('.closing', () => {
      sweep('.closing');
      has('.closing img', () => gsap.from('.closing img', { y: 90, ease: 'none', scrollTrigger: { trigger: '.closing', start: 'top bottom', end: 'bottom bottom', scrub: .5 } }));
    });
    has('.tour-view', () => sweep('.tour-view'));

    /* On phones the header steps aside while scrolling down (see .down in globals.css) */
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => root.classList.toggle('down', self.direction > 0 && self.scroll() > 260) });

    const refresh = () => ScrollTrigger.refresh();
    document.fonts.ready.then(refresh);
    return () => { undo?.(); stopLenis?.(); root.classList.remove('pinned', 'down'); };
  });

  root.classList.remove('opening');

  /* Arriving at a section from another page: go there once the page has its full height */
  const arrive = requestAnimationFrame(() => {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target && target.id !== 'home') { ScrollTrigger.refresh(); scrollToTarget(target, { instant: true }); }
  });

  return () => { cancelAnimationFrame(arrive); mm.revert(); };
}

/* Lenis smooths the page scroll; it runs on GSAP's clock so both stay in step */
function glide() {
  const lenis = new Lenis({ lerp: .1, stopInertiaOnNavigate: true, virtualScroll: holdWheel });
  const tick = time => lenis.raf(time * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  setLenis(lenis);
  return () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); setLenis(null); lenis.destroy(); };
}

/* The light moves across a panel as it passes through the screen */
function sweep(panel) {
  const light = lightIn($(panel));
  if (light) gsap.fromTo(light, { shift: -.35 }, { shift: .12, ease: 'none', scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: .5 } });
}

/* Inner pages: same light and headline, then the rest settles in */
function subHero() {
  const light = lightIn($('.hero'));
  const tl = gsap.timeline({ delay: .1 });
  if (light) tl.fromTo(light, { shift: -.6 }, { shift: 0, duration: 1.7 }, 0);
  riseTitle();
  tl.from($$('.hero .name, .hero .intro, .hero .plan-copy > .btn, .perks li'), { y: 26, autoAlpha: 0, stagger: .07 }, .55);
  if ($('.welcome')) welcome();
  if ($('.hero .card')) tl.from('.hero .card', { y: 80, autoAlpha: 0, duration: 1.15 }, .45);
  if ($('.offers')) tl.from('.offer', { y: 110, autoAlpha: 0, stagger: .12, duration: 1.15 }, .45);
  if (light) gsap.fromTo(light, { shift: 0 }, { shift: .3, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* The welcome line rises like the headline, then its key words catch the light one after another */
function welcome() {
  SplitText.create('.welcome', { type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true, onSplit: s => gsap.timeline({ delay: .45 })
    .from(s.lines, { yPercent: 115, duration: 1.2, stagger: .13, ease: 'power4.out' })
    .fromTo($$('.welcome em'), { '--lit': 0 }, { '--lit': 1, duration: 1.3, stagger: .22, ease: 'power2.inOut' }, .75) });
}

function riseTitle() {
  SplitText.create('.hero h1', { type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 115, duration: 1.15, stagger: .11, delay: .25, ease: 'power4.out' }) });
}

/* Light sweeps in, headline rises, photo and cards settle; the 100 dots light one by one */
function hero(wide) {
  const light = lightIn($('.hero'));
  const tl = gsap.timeline({ delay: .1 });
  if (light) tl.fromTo(light, { shift: -.75 }, { shift: 0, duration: 2, ease: 'power3.out' }, 0);
  riseTitle();
  tl.from('.main-photo', { y: 90, autoAlpha: 0, duration: 1.2 }, .5)
    .from('.delegates', { x: 60, autoAlpha: 0 }, .85)
    .from('.motto', { y: 50, rotation: 10, autoAlpha: 0, ease: 'back.out(1.5)' }, 1)
    .from('.dots i', { opacity: .22, duration: .3, stagger: { each: .011, from: 'start' }, ease: 'none' }, 1.15)
    .from('.ask > *', { y: 28, autoAlpha: 0, stagger: .08 }, .7);

  const out = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  if (light) gsap.fromTo(light, { shift: 0 }, { shift: .3, ease: 'none', immediateRender: false, scrollTrigger: out });
  if (wide) {
    gsap.to('.cluster', { y: -70, ease: 'none', scrollTrigger: out });
    gsap.to('.hero h1', { y: 90, ease: 'none', scrollTrigger: out });
  }
}

/* The list turns and the photo changes as you scroll */
function services() {
  const items = $$('.wheel li');
  const slides = $$('.slide');
  const bars = $$('.bars b');
  const last = items.length - 1;
  const state = { at: 0 };
  const gap = () => Math.min(76, ($('.wheel ul').offsetHeight / 2 - 26) / last);
  let on = -1;

  const place = () => {
    const g = gap();
    items.forEach((li, i) => {
      const d = i - state.at;
      gsap.set(li, { y: d * g, scale: 1 - Math.min(Math.abs(d) * .07, .25), opacity: 1 - Math.min(Math.abs(d) * .16, .5) });
    });
    const now = Math.round(state.at);
    if (now !== on) {
      on = now;
      items.forEach((li, i) => { li.classList.toggle('on', i === now); $('button', li).toggleAttribute('aria-current', i === now); });
    }
  };

  gsap.set(slides, { zIndex: i => i });
  gsap.set($$('.slide div').slice(1), { autoAlpha: 0 });
  const curve = getComputedStyle(slides[0].firstElementChild).clipPath.match(/round (.+)\)/)?.[1] || '20px';
  gsap.set(slides.slice(1).map(s => s.firstElementChild), { clipPath: `inset(100% 0% 0% 0% round ${curve})` });
  place();

  /* One unit per service: hold, then change */
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.services', start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true, onRefresh: place } });
  bars.forEach((bar, i) => tl.to(bar, { scaleX: 1, duration: 1 }, i));
  for (let i = 1; i <= last; i++) {
    tl.to(state, { at: i, duration: .5, ease: 'power2.inOut', onUpdate: place }, i - .25)
      .to(slides[i].firstElementChild, { clipPath: `inset(0% 0% 0% 0% round ${curve})`, duration: .5, ease: 'power2.inOut' }, i - .25)
      .to($('div', slides[i - 1]), { autoAlpha: 0, duration: .15 }, i - .2)
      .to($('div', slides[i]), { autoAlpha: 1, duration: .15 }, i + .02);
  }

  const jump = items.map((li, i) => {
    const go = () => {
      const st = tl.scrollTrigger;
      const top = st.start + (st.end - st.start) * (i + .5) / items.length;
      scrollToTarget(top);
    };
    li.addEventListener('click', go);
    return () => li.removeEventListener('click', go);
  });
  return () => jump.forEach(f => f());
}

/* The sentence fills in as it is read, then the chapter photo widens */
function about(wide) {
  SplitText.create('.statement', { type: 'words', autoSplit: true, onSplit: s => gsap.from(s.words, { opacity: .16, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 82%', end: 'bottom 48%', scrub: .4 } }) });
  gsap.from('.chapter', { scale: wide ? .72 : .88, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: '.chapter', start: 'top bottom', end: 'bottom 92%', scrub: .5 } });
}

/* A dot travels along the amber line, and each photo arrives as the dot reaches it */
function join(stacked) {
  const box = $('.path'), path = $('.thread path'), dot = $('.thread circle');
  const at = { p: 0 };
  let length = 0;
  const move = () => {
    const { x, y } = path.getPointAtLength(length * at.p);
    gsap.set(dot, { attr: { cx: x, cy: y } });
    gsap.set(path, { strokeDasharray: length, strokeDashoffset: length * (1 - at.p) });
  };
  const measure = () => { drawThread(box); length = path.getTotalLength(); move(); };
  measure();
  gsap.set(dot, { visibility: 'visible' });

  /* How far along the line each photo sits, from 0 to 1 */
  const samples = Array.from({ length: 201 }, (_, i) => path.getPointAtLength(length * i / 200));
  const reached = centres(box).map(([x, y]) => {
    const gaps = samples.map(p => (stacked ? 0 : Math.abs(p.x - x)) + Math.abs(p.y - y));
    return gaps.indexOf(Math.min(...gaps)) / 200;
  });

  const tl = gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 72%', end: stacked ? 'bottom 85%' : 'bottom 88%', scrub: .5, onRefresh: measure } });
  tl.to(at, { p: 1, ease: 'none', duration: 1, onUpdate: move });
  $$('.path li').forEach((li, i) => {
    tl.from($('.spot', li), { ...(stacked ? { x: 50 } : { scale: .55, rotation: -40 }), autoAlpha: 0, duration: .2, ease: 'power2.out' }, Math.max(0, reached[i] - .17))
      .from($$('h3, p', li), { y: 30, autoAlpha: 0, duration: .14, stagger: .03 }, Math.min(.83, reached[i] - .04));
  });
}

/* The two plans tilt in from the sides and close into one shape */
function pair(wide) {
  $$('.plan').forEach((half, i) => {
    const side = i ? 1 : -1;
    gsap.from(half, { ...(wide ? { xPercent: side * 22, rotation: side * 5 } : { yPercent: i ? 8 : -6 }), ease: 'none', scrollTrigger: { trigger: '.pair', start: 'top 95%', end: 'top 35%', scrub: .5 } });
  });
}

function numbers() {
  $$('[data-count]').forEach(el => {
    const n = { v: 0 }, to = +el.dataset.count;
    gsap.to(n, { v: to, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(n.v); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
}

function headings() {
  $$('main h2').filter(h => !h.closest('.card, .hero, .offers, .points, .reach')).forEach(h => SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 110, duration: 1, stagger: .09, scrollTrigger: { trigger: h, start: 'top 88%', once: true } }) }));
}

function cards(what, from = { y: 54 }, trigger) {
  const list = typeof what === 'string' ? $$(what) : [what].flat();
  if (!trigger && list.length > 1) return void list.forEach(el => cards(el, from, el));
  gsap.from(list, { ...from, autoAlpha: 0, stagger: .07, clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: trigger || list[0], start: 'top 86%', once: true } });
}
