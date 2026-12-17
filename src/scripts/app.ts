import Lenis from 'lenis';

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis: Lenis | null = null;
let cleanups: Array<() => void> = [];
let rafId = 0;
const ticks = new Set<(y: number) => void>();

/* ───────────── Intro (einmal pro Sitzung) ───────────── */
function runIntro() {
  if (!html.classList.contains('intro')) return;
  const count = document.querySelector<HTMLElement>('[data-intro-count]');
  const start = performance.now();
  const step = (t: number) => {
    const p = Math.min(1, (t - start) / 1900);
    if (count) count.textContent = String(Math.round(p * 100)).padStart(2, '0');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => {
    html.classList.remove('intro');
    try { sessionStorage.setItem('gb-intro', '1'); } catch {}
    revealHero();
  }, 3000);
}

/* ───────────── Smooth Scroll ───────────── */
function initLenis() {
  if (reduced) return;
  lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  if (html.classList.contains('intro')) lenis.stop();
  const loop = (time: number) => {
    lenis?.raf(time);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

function onScroll(fn: (y: number) => void) {
  ticks.add(fn);
  const handler = () => fn(window.scrollY);
  if (lenis) lenis.on('scroll', handler);
  else window.addEventListener('scroll', handler, { passive: true });
  handler();
  cleanups.push(() => {
    ticks.delete(fn);
    window.removeEventListener('scroll', handler);
  });
}

/* ───────────── Header ───────────── */
function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;
  let last = 0;
  onScroll((y) => {
    header.classList.toggle('is-scrolled', y > 40);
    const down = y > last && y > 240;
    if (!header.classList.contains('menu-open')) header.classList.toggle('is-hidden', down);
    last = y;
  });

  const btn = header.querySelector<HTMLButtonElement>('[data-menu-btn]');
  const menu = header.querySelector<HTMLElement>('[data-menu]');
  const label = header.querySelector<HTMLElement>('[data-open-label]');
  const toggle = (open?: boolean) => {
    const isOpen = open ?? !header.classList.contains('menu-open');
    header.classList.toggle('menu-open', isOpen);
    header.classList.remove('is-hidden');
    btn?.setAttribute('aria-expanded', String(isOpen));
    menu?.setAttribute('aria-hidden', String(!isOpen));
    if (label) label.textContent = isOpen ? 'Schließen' : 'Menü';
    isOpen ? lenis?.stop() : lenis?.start();
  };
  btn?.addEventListener('click', () => toggle());
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && toggle(false);
  window.addEventListener('keydown', esc);
  cleanups.push(() => window.removeEventListener('keydown', esc));
}

/* ───────────── Text splitting ───────────── */
function splitLines(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-split]:not([data-split-done])').forEach((el) => {
    const lines = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = lines
      .map((l, i) => `<span class="line-mask"><span style="--i:${i}">${l.trim()}</span></span>`)
      .join('');
    el.setAttribute('data-split-done', '');
  });
}

function splitWords(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-scrub]').forEach((el) => {
    if (el.dataset.scrubDone) return;
    el.innerHTML = el.textContent!.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
    el.dataset.scrubDone = '1';
  });
}

/* ───────────── Reveal on scroll ───────────── */
function initReveals() {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal], [data-split]');
  // Elemente mit clip-path: inset(100%) gelten für den IntersectionObserver als unsichtbar
  // → stattdessen das Elternelement beobachten.
  const targets = new Map<Element, HTMLElement[]>();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          targets.get(e.target)?.forEach((el) => el.classList.add('in'));
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  els.forEach((el) => {
    if (el.closest('[data-hero]')) return; // hero reveals separately
    const t = el.dataset.reveal === 'clip' && el.parentElement ? el.parentElement : el;
    if (!targets.has(t)) targets.set(t, []);
    targets.get(t)!.push(el);
    io.observe(t);
  });
  cleanups.push(() => io.disconnect());
}

function revealHero() {
  document.querySelectorAll('[data-hero] [data-reveal], [data-hero] [data-split]').forEach((el) => el.classList.add('in'));
  lenis?.start();
}

/* ───────────── Word scrub statement ───────────── */
function initScrub() {
  document.querySelectorAll<HTMLElement>('[data-scrub]').forEach((el) => {
    const words = [...el.querySelectorAll<HTMLElement>('.w')];
    onScroll(() => {
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    });
  });
}

/* ───────────── Parallax ───────────── */
function initParallax() {
  if (reduced) return;
  const els = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  if (!els.length) return;
  onScroll(() => {
    const vh = innerHeight;
    for (const el of els) {
      const r = el.parentElement!.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const speed = parseFloat(el.dataset.parallax || '0.12');
      const center = r.top + r.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(-center * speed).toFixed(2)}px, 0) scale(${1 + speed * 0.9})`;
    }
  });
}

/* ───────────── Custom cursor ───────────── */
function initCursor() {
  if (!finePointer) return;
  const cur = document.querySelector<HTMLElement>('[data-cursor-el]');
  const label = document.querySelector<HTMLElement>('[data-cursor-label]');
  if (!cur || !label) return;
  let x = -200, y = -200, tx = x, ty = y;
  const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; };
  window.addEventListener('pointermove', move, { passive: true });
  let run = true;
  const loop = () => {
    x += (tx - x) * 0.2;
    y += (ty - y) * 0.2;
    cur.style.setProperty('--x', `${x}px`);
    cur.style.setProperty('--y', `${y}px`);
    if (run) requestAnimationFrame(loop);
  };
  loop();
  const targets = document.querySelectorAll<HTMLElement>('[data-cursor]');
  targets.forEach((t) => {
    t.addEventListener('pointerenter', () => { label.textContent = t.dataset.cursor || 'Ansehen'; cur.classList.add('on'); });
    t.addEventListener('pointerleave', () => cur.classList.remove('on'));
  });
  cleanups.push(() => { run = false; cur.classList.remove('on'); window.removeEventListener('pointermove', move); });
}

/* ───────────── Hero slider ───────────── */
function initHero() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const slides = [...hero.querySelectorAll<HTMLElement>('[data-slide]')];
  const captions = [...hero.querySelectorAll<HTMLElement>('[data-caption]')];
  const bar = hero.querySelector<HTMLElement>('[data-progress]');
  const idx = hero.querySelector<HTMLElement>('[data-idx]');
  if (slides.length < 2) return;
  const DURATION = 6500;
  let i = 0, t0 = performance.now(), run = true, paused = false;
  const go = (n: number) => {
    slides[i].classList.remove('is-active');
    captions[i]?.classList.remove('is-active');
    slides[i].classList.add('is-leaving');
    const prev = slides[i];
    setTimeout(() => prev.classList.remove('is-leaving'), 1600);
    i = (n + slides.length) % slides.length;
    slides[i].classList.add('is-active');
    captions[i]?.classList.add('is-active');
    if (idx) idx.textContent = String(i + 1).padStart(2, '0');
    t0 = performance.now();
  };
  const loop = (t: number) => {
    if (!run) return;
    if (paused || html.classList.contains('intro')) t0 = t - (bar ? parseFloat(bar.dataset.p || '0') * DURATION : 0);
    const p = Math.min(1, (t - t0) / DURATION);
    if (bar) { bar.style.transform = `scaleX(${p})`; bar.dataset.p = String(p); }
    if (p >= 1) go(i + 1);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  hero.querySelector('[data-next]')?.addEventListener('click', () => go(i + 1));
  hero.querySelector('[data-prev]')?.addEventListener('click', () => go(i - 1));
  const vis = () => { paused = document.hidden; };
  document.addEventListener('visibilitychange', vis);
  cleanups.push(() => { run = false; document.removeEventListener('visibilitychange', vis); });
  if (!html.classList.contains('intro')) requestAnimationFrame(() => revealHero());
}

/* ───────────── Projekte: Filter, Ansicht, Index-Hover ───────────── */
function initProjects() {
  const root = document.querySelector<HTMLElement>('[data-projects]');
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>('[data-cat]')];
  const counter = document.querySelector<HTMLElement>('[data-count-visible]');
  root.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      const f = b.dataset.filter!;
      root.querySelectorAll('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      let n = 0;
      items.forEach((it) => {
        const show = f === 'all' || it.dataset.cat!.split(' ').includes(f);
        it.classList.toggle('is-out', !show);
        if (show && it.closest('[data-view="grid"]')) {
          it.dataset.pos = String(n % 4);
          it.querySelectorAll('[data-reveal]').forEach((r) => r.classList.add('in'));
          n++;
        }
      });
      if (counter) counter.textContent = String(n);
      lenis?.resize();
    }),
  );
  root.querySelectorAll<HTMLButtonElement>('[data-view-btn]').forEach((b) =>
    b.addEventListener('click', () => {
      root.dataset.mode = b.dataset.viewBtn!;
      root.querySelectorAll('[data-view-btn]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      requestAnimationFrame(() => lenis?.resize());
    }),
  );

  // floating preview in index view
  const preview = root.querySelector<HTMLElement>('[data-preview]');
  if (preview && finePointer) {
    const imgs = [...preview.querySelectorAll<HTMLElement>('[data-preview-img]')];
    let x = 0, y = 0, tx = 0, ty = 0, run = true;
    const loop = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      preview.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (run) requestAnimationFrame(loop);
    };
    loop();
    root.querySelectorAll<HTMLElement>('[data-row]').forEach((row) => {
      row.addEventListener('pointerenter', () => {
        imgs.forEach((im) => im.classList.toggle('is-on', im.dataset.previewImg === row.dataset.row));
        preview.classList.add('on');
      });
      row.addEventListener('pointerleave', () => preview.classList.remove('on'));
      row.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
    });
    cleanups.push(() => { run = false; });
  }
}

/* ───────────── Lightbox ───────────── */
function initLightbox() {
  const box = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  const triggers = [...document.querySelectorAll<HTMLElement>('[data-lb]')];
  if (!box || !triggers.length) return;
  const img = box.querySelector<HTMLImageElement>('img')!;
  const cap = box.querySelector<HTMLElement>('[data-lb-cap]')!;
  const num = box.querySelector<HTMLElement>('[data-lb-num]')!;
  let i = 0;
  const show = (n: number) => {
    i = (n + triggers.length) % triggers.length;
    const t = triggers[i];
    img.classList.remove('is-loaded');
    img.onload = () => img.classList.add('is-loaded');
    img.src = t.dataset.lb!;
    img.alt = t.dataset.lbAlt || '';
    cap.textContent = t.dataset.lbAlt || '';
    num.textContent = `${String(i + 1).padStart(2, '0')} / ${String(triggers.length).padStart(2, '0')}`;
  };
  triggers.forEach((t, n) => t.addEventListener('click', (e) => { e.preventDefault(); show(n); box.showModal(); lenis?.stop(); }));
  box.addEventListener('close', () => lenis?.start());
  box.querySelector('[data-lb-close]')?.addEventListener('click', () => box.close());
  box.querySelector('[data-lb-next]')?.addEventListener('click', () => show(i + 1));
  box.querySelector('[data-lb-prev]')?.addEventListener('click', () => show(i - 1));
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  const key = (e: KeyboardEvent) => {
    if (!box.open) return;
    if (e.key === 'ArrowRight') show(i + 1);
    if (e.key === 'ArrowLeft') show(i - 1);
  };
  window.addEventListener('keydown', key);
  let sx = 0;
  box.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); });
  cleanups.push(() => window.removeEventListener('keydown', key));
}

/* ───────────── Count up ───────────── */
function initCounters() {
  const els = document.querySelectorAll<HTMLElement>('[data-count]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      io.unobserve(el);
      const to = parseInt(el.dataset.count!, 10);
      const from = parseInt(el.dataset.from || '0', 10);
      const start = performance.now();
      const dur = 1800;
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / dur);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = String(Math.round(from + (to - from) * eased));
        if (p < 1) requestAnimationFrame(step);
      };
      reduced ? (el.textContent = String(to)) : requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
  cleanups.push(() => io.disconnect());
}

function initToTop() {
  document.querySelector('[data-totop]')?.addEventListener('click', () => {
    lenis ? lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ───────────── Lifecycle (Astro View Transitions) ───────────── */
function init() {
  html.classList.remove('no-js');
  html.classList.add('js');
  initLenis();
  splitLines(document);
  splitWords(document);
  initHeader();
  initReveals();
  initScrub();
  initParallax();
  initCursor();
  initHero();
  initProjects();
  initLightbox();
  initCounters();
  initToTop();
  runIntro();
}

function destroy() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  ticks.clear();
  cancelAnimationFrame(rafId);
  lenis?.destroy();
  lenis = null;
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', destroy);
document.addEventListener('astro:after-swap', () => {
  html.classList.remove('no-js');
  html.classList.add('js');
  window.scrollTo(0, 0);
});
