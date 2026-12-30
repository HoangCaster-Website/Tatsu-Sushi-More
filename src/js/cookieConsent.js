import { restaurantConfig } from '../config/restaurant.js';
import { isWhatsAppConfigured, buildWhatsAppUrl } from './whatsapp.js';
import { showToast } from './formatters.js';
import { openDialog, closeDialog } from './dialogs.js';

const CONSENT_KEY = 'tatsu_consent_v1';

function getConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return { maps: false };
    return { maps: Boolean(JSON.parse(raw).maps) };
  } catch {
    return { maps: false };
  }
}

function saveConsent(consent) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  } catch {
    // Ignore storage errors
  }
}

function applyMapsConsent(enabled) {
  const placeholder = document.getElementById('map-consent-placeholder');
  const mount = document.getElementById('map-iframe-mount');
  if (!placeholder || !mount) return;

  if (enabled) {
    placeholder.classList.add('hidden');
    mount.classList.remove('hidden');
    if (!mount.querySelector('iframe')) {
      const iframe = document.createElement('iframe');
      iframe.src = restaurantConfig.social.googleMapsEmbed;
      iframe.title = 'Standort Tatsu Sushi & More, Westendstr. 148, 80339 München';
      iframe.className = 'w-full h-full min-h-[360px] sm:min-h-[440px] border-0';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      iframe.allowFullscreen = true;
      mount.appendChild(iframe);
    }
  } else {
    mount.innerHTML = '';
    mount.classList.add('hidden');
    placeholder.classList.remove('hidden');
  }
}

function renderContactWhatsApp() {
  const slot = document.getElementById('contact-whatsapp-slot');
  if (!slot) return;

  if (isWhatsAppConfigured()) {
    const url = buildWhatsAppUrl('Hallo Tatsu Sushi & More, ich habe eine Frage.');
    slot.innerHTML = `
      <a href="${url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors">
        Per WhatsApp schreiben
      </a>
    `;
  } else {
    slot.innerHTML = `
      <p class="text-xs text-tatsu-charcoal/60">WhatsApp-Direktkontakt wird in Kürze aktiviert.</p>
    `;
  }
}

export function initCookieConsent() {
  renderContactWhatsApp();

  const current = getConsent();
  applyMapsConsent(current.maps);

  document.getElementById('load-maps-btn')?.addEventListener('click', () => {
    saveConsent({ maps: true });
    applyMapsConsent(true);
    showToast('Google Maps wurde geladen');
  });

  // Cookie Settings Modal
  const modal = document.getElementById('cookie-modal');
  const toggle = document.getElementById('cookie-maps-toggle');

  const openModal = () => {
    const state = getConsent();
    if (toggle) toggle.checked = state.maps;
    openDialog(modal);
  };

  const closeModal = () => closeDialog(modal);

  document.getElementById('open-cookie-settings-btn')?.addEventListener('click', openModal);
  document.getElementById('cookie-modal-close')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target.id === 'cookie-modal') closeModal();
  });

  document.getElementById('cookie-save-btn')?.addEventListener('click', () => {
    const mapsAllowed = Boolean(toggle?.checked);
    saveConsent({ maps: mapsAllowed });
    applyMapsConsent(mapsAllowed);
    closeModal();
    showToast('Datenschutzeinstellungen gespeichert');
  });
}
