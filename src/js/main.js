import { initAnimations } from './animations.js';
import { initCart } from './cart.js';
import { initMenuUI } from './menuUI.js';
import { initReservation } from './reservation.js';
import { initGallery } from './gallery.js';
import { initCookieConsent } from './cookieConsent.js';

document.addEventListener('DOMContentLoaded', () => {
  initCart();
  initMenuUI();
  initReservation();
  initGallery();
  initCookieConsent();
  initAnimations();
});
