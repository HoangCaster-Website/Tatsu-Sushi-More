import { reducedMotion } from './animations.js';
import { openDialog, closeDialog } from './dialogs.js';

function initLightbox() {
  const lightbox = document.getElementById('lightbox-modal');
  const photo = document.getElementById('lightbox-img');
  const caption = document.getElementById('lightbox-caption');
  const count = document.getElementById('lightbox-count');
  const triggers = [...document.querySelectorAll('[data-lightbox-src]')];
  if (!lightbox || !photo || !triggers.length) return;

  const easing = 'cubic-bezier(.22,1,.36,1)';
  const number = value => String(value).padStart(2, '0');
  let index = 0;
  let request = 0;
  let drag;

  function display(trigger) {
    photo.onload = null;
    photo.style.transform = '';
    photo.src = trigger.dataset.lightboxSrc;
    photo.alt = trigger.dataset.lightboxAlt || '';
    caption.textContent = photo.alt;
    count.textContent = `${number(index + 1)} / ${number(triggers.length)}`;
  }

  triggers.forEach((trigger, position) => {
    trigger.addEventListener('click', () => {
      request++;
      drag = null;
      index = position;
      display(trigger);
      openDialog(lightbox);

      // Start at the clicked photograph, including the collage's caption link.
      const source = trigger.querySelector('img') || trigger.closest('figure')?.querySelector('img');
      if (reducedMotion.matches || !source || !photo.animate) return;
      const zoom = () => {
        if (lightbox.inert || reducedMotion.matches) return;
        photo.getAnimations().forEach(animation => animation.cancel());
        const from = source.getBoundingClientRect();
        const to = photo.getBoundingClientRect();
        if (!to.width || !to.height) return;
        const dx = from.left - to.left + (from.width - to.width) / 2;
        const dy = from.top - to.top + (from.height - to.height) / 2;
        const scale = Math.min(from.width / to.width, from.height / to.height, 1);
        photo.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          { transform: 'none' }
        ], { duration: 460, easing });
      };
      if (photo.complete) zoom();
      else photo.onload = zoom;
    });
  });

  async function navigate(direction) {
    const current = ++request;
    index = (index + direction + triggers.length) % triggers.length;
    const next = triggers[index];
    photo.onload = null;
    photo.getAnimations?.().forEach(animation => animation.cancel());
    if (reducedMotion.matches || !photo.animate) {
      display(next);
      return;
    }

    // Only switch once the new image is ready. Fast taps supersede older loads.
    const preload = new Image();
    preload.src = next.dataset.lightboxSrc;
    try {
      await preload.decode();
    } catch {
      if (current === request) {
        index = triggers.findIndex(t => t.dataset.lightboxSrc === photo.getAttribute('src'));
        photo.style.transform = '';
      }
      return;
    }
    if (current !== request || lightbox.inert) return;
    const offset = direction * Math.min(120, window.innerWidth * .25);
    const exit = photo.animate([
      { transform: photo.style.transform || 'none', opacity: 1 },
      { transform: `translateX(${-offset}px) scale(.96)`, opacity: 0 }
    ], { duration: 140, easing: 'ease-in', fill: 'forwards' });
    await exit.finished.catch(() => {});
    exit.cancel();
    if (current !== request || lightbox.inert) return;
    display(next);
    if (reducedMotion.matches) return;
    photo.animate([
      { opacity: 0, transform: `translateX(${offset}px) scale(.96)` },
      { opacity: 1, transform: 'none' }
    ], { duration: 380, easing });
    caption.animate([
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 300, easing });
  }

  photo.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    photo.setPointerCapture(e.pointerId);
  });
  photo.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId || reducedMotion.matches) return;
    const dx = (e.clientX - drag.x) * .55;
    photo.style.transform = `translateX(${Math.max(-90, Math.min(90, dx))}px)`;
  });
  function endDrag(e) {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag = null;
    if (e.type === 'pointerup' && Math.abs(dx) > Math.max(38, Math.abs(dy))) {
      navigate(dx < 0 ? 1 : -1);
    } else {
      const transform = photo.style.transform;
      photo.style.transform = '';
      if (transform && !reducedMotion.matches) {
        photo.animate?.([{ transform }, { transform: 'none' }], { duration: 230, easing });
      }
    }
  }
  photo.addEventListener('pointerup', endDrag);
  photo.addEventListener('pointercancel', endDrag);

  document.getElementById('lightbox-prev').addEventListener('click', () => navigate(-1));
  document.getElementById('lightbox-next').addEventListener('click', () => navigate(1));
  // A pointer drag on the image can move keyboard focus to the document.
  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('is-open') || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    navigate(e.key === 'ArrowLeft' ? -1 : 1);
  });
  document.getElementById('lightbox-close').addEventListener('click', () => closeDialog(lightbox));
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeDialog(lightbox);
  });
}

export function initGallery() {
  initLightbox();

  // Video Reels Play/Pause & Mute controls
  const videoCards = Array.from(document.querySelectorAll('.video-card'));

  const setCardPlayingUI = (card, isPlaying) => {
    card.classList.toggle('is-playing', isPlaying);
    card.querySelector('.icon-play')?.classList.toggle('hidden', isPlaying);
    card.querySelector('.icon-pause')?.classList.toggle('hidden', !isPlaying);
    const playBtn = card.querySelector('.video-play-btn');
    if (playBtn) {
      playBtn.classList.toggle('opacity-0', isPlaying);
      playBtn.classList.toggle('group-hover:opacity-100', isPlaying);
    }
  };

  videoCards.forEach((card) => {
    const video = card.querySelector('.gallery-video');
    const playBtn = card.querySelector('.video-play-btn');
    const muteBtn = card.querySelector('.video-mute-btn');
    if (!video) return;

    playBtn?.addEventListener('click', async () => {
      if (video.paused) {
        // Pause all other gallery videos
        videoCards.forEach((other) => {
          if (other !== card) {
            const ov = other.querySelector('.gallery-video');
            if (ov && !ov.paused) {
              ov.pause();
              setCardPlayingUI(other, false);
            }
          }
        });
        try {
          await video.play();
          setCardPlayingUI(card, true);
        } catch {
          setCardPlayingUI(card, false);
        }
      } else {
        video.pause();
        setCardPlayingUI(card, false);
      }
    });

    muteBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      muteBtn.setAttribute('data-muted', String(video.muted));
      muteBtn.querySelector('.icon-muted')?.classList.toggle('hidden', !video.muted);
      muteBtn.querySelector('.icon-unmuted')?.classList.toggle('hidden', video.muted);
    });
  });
}

