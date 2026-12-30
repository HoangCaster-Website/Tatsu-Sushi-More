import { openDialog, closeDialog } from './dialogs.js';

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Only stagger siblings entering together. Scrolling to a single card never
// incurs a delay based on its position in a long menu.
const reveals = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  const groups = new Map();
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    const parent = target.parentElement;
    const index = groups.get(parent) || 0;
    groups.set(parent, index + 1);
    if (index) target.style.setProperty('--order', Math.min(index, 3));
    target.classList.remove('reveal-pending');
    target.classList.add('is-visible');
    reveals.unobserve(target);
  }
}, { rootMargin: '0px 0px 20px' });

export function revealOnScroll(elements) {
  if (!reveals || reducedMotion.matches) return;
  for (const el of elements) {
    el.classList.add('reveal-pending');
    reveals.observe(el);
  }
}

function initHeroSlides() {
  const hero = document.getElementById('startseite');
  const template = document.getElementById('hero-slides');
  const pause = document.getElementById('hero-pause');
  if (!hero || !template || !pause || navigator.connection?.saveData) return;

  // Load the two optional photographs only after the first one has painted.
  async function start() {
    if (reducedMotion.matches) return;
    reducedMotion.removeEventListener('change', start);
    const slides = document.importNode(template.content, true);
    try {
      await Promise.all([...slides.querySelectorAll('img')].map(img => img.decode()));
    } catch {
      return; // The original background remains usable on a slow or failed connection.
    }
    template.replaceWith(slides);
    pause.hidden = false;
  }
  pause.addEventListener('click', () => {
    const stopped = hero.classList.toggle('is-still');
    pause.setAttribute('aria-label', stopped ? 'Animation fortsetzen' : 'Animation pausieren');
  });
  window.addEventListener('load', () => {
    if (reducedMotion.matches) reducedMotion.addEventListener('change', start);
    else start();
  }, { once: true });
}

function initViewportMotion() {
  const header = document.getElementById('site-header');
  const progressBar = document.getElementById('scroll-progress');
  const hero = document.querySelector('[data-parallax]');
  const inset = document.querySelector('[data-scroll-float]');
  const speed = Number(hero?.dataset.parallax) || 0.16;
  let frame;

  function update() {
    frame = null;
    const y = Math.max(0, window.scrollY);
    const height = window.innerHeight;
    const distance = document.documentElement.scrollHeight - height;
    const parallax = finePointer.matches && window.innerWidth >= 768 && !reducedMotion.matches;
    const top = parallax && inset ? inset.parentElement.getBoundingClientRect().bottom : 0;

    header?.classList.toggle('is-scrolled', y > 40);
    if (progressBar) progressBar.style.transform = `scaleX(${distance > 0 ? Math.min(1, y / distance) : 0})`;
    if (hero) hero.style.transform = parallax ? `translateY(${Math.min(y, height) * speed}px)` : '';
    if (inset) inset.style.transform = parallax ? `translateY(${clamp((height * 0.6 - top) * 0.07, -28, 28)}px)` : '';
  }
  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  update();
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  reducedMotion.addEventListener('change', scheduleUpdate);
  finePointer.addEventListener('change', scheduleUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleUpdate).observe(document.body);

  // Stop decorative motion away from the viewport. User-controlled reels are separate.
  const film = document.querySelector('#ueber-uns video');
  let inView = !('IntersectionObserver' in window);
  function syncFilm() {
    if (!film) return;
    if (!inView || reducedMotion.matches || document.hidden) film.pause();
    else film.play().catch(() => {}); // Retain the poster if autoplay is blocked.
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (target === film) {
          inView = isIntersecting;
          syncFilm();
        } else {
          target.classList.toggle('motion-paused', !isIntersecting);
        }
      }
    });
    document.querySelectorAll('#startseite, #ueber-uns video, .video-card').forEach(el => observer.observe(el));
  }
  syncFilm();
  reducedMotion.addEventListener('change', syncFilm);
  document.addEventListener('visibilitychange', syncFilm);
}

function initPointerMotion() {
  // Coalesce pointer samples and reset even if the pointer type or OS setting changes.
  const targets = document.querySelectorAll('.spotlight-card, .btn-luxury-red, #startseite');
  for (const el of targets) {
    let frame;
    const reset = () => {
      cancelAnimationFrame(frame);
      el.style.removeProperty('transform');
      el.style.removeProperty('--pan-x');
      el.style.removeProperty('--pan-y');
    };
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || !finePointer.matches || reducedMotion.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        if (el.id === 'startseite') {
          el.style.setProperty('--pan-x', `${x * 24}px`);
          el.style.setProperty('--pan-y', `${y * 18}px`);
        } else if (el.classList.contains('spotlight-card')) {
          el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          el.style.setProperty('--my', `${e.clientY - rect.top}px`);
          el.style.transform = `perspective(900px) rotateX(${y * -4.5}deg) rotateY(${x * 4.5}deg) translateY(-5px)`;
        } else {
          el.style.transform = `translate(${x * 8}px, ${y * 6 - 2}px)`;
        }
      });
    });
    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointercancel', reset);
    reducedMotion.addEventListener('change', reset);
    finePointer.addEventListener('change', reset);
  }
}

function initNavUnderline() {
  const line = document.querySelector('.nav-underline');
  if (!line) return;
  const nav = line.parentElement;
  const links = [...nav.querySelectorAll('.nav-link')];
  let active = links[0];
  let hovered;
  function moveLine() {
    const link = hovered || nav.querySelector(':focus-visible') || active;
    line.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth})`;
  }
  for (const link of links) {
    link.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      hovered = link;
      moveLine();
    });
  }
  nav.addEventListener('pointerleave', () => { hovered = null; moveLine(); });
  nav.addEventListener('focusin', moveLine);
  nav.addEventListener('focusout', () => requestAnimationFrame(moveLine));
  if ('ResizeObserver' in window) new ResizeObserver(moveLine).observe(nav);
  moveLine();

  if (!('IntersectionObserver' in window)) return;
  const sections = new Map(links.map(link => [link.hash, link]));
  sections.set('#spezialitaeten', sections.get('#speisekarte'));
  const spy = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      active = sections.get(`#${entry.target.id}`);
      links.forEach(link => link.classList.toggle('is-active', link === active));
      moveLine();
    }
  }, { rootMargin: '-38% 0px -52% 0px' });
  for (const hash of sections.keys()) {
    const section = document.querySelector(hash);
    if (section) spy.observe(section);
  }
}

export function initAnimations() {
  const intro = document.getElementById('intro-veil');
  if (reducedMotion.matches || location.hash) intro?.remove();
  else intro?.addEventListener('animationend', e => {
    if (e.target === intro) intro.remove();
  });

  initHeroSlides();
  initViewportMotion();
  initPointerMotion();
  initNavUnderline();
  revealOnScroll(document.querySelectorAll(
    '.reveal, .story-cards > div, .photo-grid button, .video-card, footer .grid > div'
  ));

  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const closeMobileNav = () => closeDialog(mobileDrawer);
  mobileBtn?.addEventListener('click', () => openDialog(mobileDrawer));
  document.getElementById('mobile-nav-close')?.addEventListener('click', closeMobileNav);
  document.getElementById('mobile-nav-backdrop')?.addEventListener('click', closeMobileNav);
  document.querySelectorAll('.mobile-nav-link').forEach(link => link.addEventListener('click', closeMobileNav));
  window.matchMedia('(min-width: 1024px)').addEventListener('change', closeMobileNav);
}

// Begin with only the photo visible. Open the rest of the panel as it settles.
export function animateDishEntry(source, panel, photo) {
  if (reducedMotion.matches || !panel.animate || !photo) return;
  const from = source.getBoundingClientRect();
  const box = panel.getBoundingClientRect();
  const to = photo.getBoundingClientRect();
  if (!to.width || !from.width) return;
  const scale = from.width / to.width;
  const x = from.left - box.left - (to.left - box.left) * scale;
  const y = from.top - box.top + from.height / 2 - (to.top - box.top + to.height / 2) * scale;
  const inset = [to.top - box.top, box.right - to.right, box.bottom - to.bottom, to.left - box.left];
  panel.animate([
    {
      transformOrigin: '0 0',
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      clipPath: `inset(${inset.map(v => v + 'px').join(' ')} round 18px)`
    },
    { transformOrigin: '0 0', transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 24px)' }
  ], { duration: 490, easing: 'cubic-bezier(.22,1,.36,1)' });
}

// Use the dish itself when available, or a gold dot for text-only menu items.
export function launchCartFlyOrb(sourceEl, image) {
  const target = document.getElementById('header-cart-btn');
  if (reducedMotion.matches || !sourceEl || !target || !sourceEl.animate) return;
  const from = sourceEl.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const dx = to.left + to.width / 2 - x;
  const dy = to.top + to.height / 2 - y;
  const bend = Math.min(108, x * .6, Math.abs(dy) * .24);
  const orb = document.createElement('span');
  orb.className = 'fly-orb';
  orb.setAttribute('aria-hidden', 'true');
  orb.style.left = `${x}px`;
  orb.style.top = `${y}px`;
  if (image) {
    const thumb = new Image();
    thumb.src = image;
    thumb.alt = '';
    orb.appendChild(thumb);
  }
  document.body.appendChild(orb);

  const path = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20;
    const arc = 4 * t * (1 - t);
    const scale = .65 + arc * .62 - t * .5;
    return { transform: `translate(${dx * t - bend * arc}px, ${dy * t - bend * arc * .65}px) scale(${scale})` };
  });
  const flight = orb.animate(path, { duration: 560, easing: 'cubic-bezier(.4,0,.35,1)' });
  flight.onfinish = flight.oncancel = () => orb.remove();
}
