import { restaurantConfig } from '../config/restaurant.js';
import { formatEUR, escapeHTML, showToast } from './formatters.js';
import { openDialog, closeDialog } from './dialogs.js';
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
  buildMailtoFallbackUrl,
  isWhatsAppConfigured,
} from './whatsapp.js';

const STORAGE_KEY = 'tatsu_cart_v1';

let cartItems = loadCart();

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCartItems() {
  return cartItems;
}

export function getCartCount() {
  return cartItems.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal() {
  const cents = cartItems.reduce(
    (sum, item) => sum + Math.round(item.unitPrice * 100) * item.quantity,
    0
  );
  return cents / 100;
}

export function addToCart({ dishId, menuNumber, name, variantId = '', variantLabel = '', unitPrice, quantity = 1, note = '' }) {
  const cleanNote = note.trim();
  const key = `${dishId}::${variantId}::${cleanNote}`;
  const existing = cartItems.find((item) => item.key === key);

  if (existing) {
    existing.quantity += quantity;
  } else {
    cartItems.push({
      key,
      dishId,
      menuNumber: menuNumber || '',
      name,
      variantId,
      variantLabel,
      unitPrice: Number(unitPrice),
      quantity: Number(quantity) || 1,
      note: cleanNote,
    });
  }

  saveCart();
  renderCartUI(true);
  const label = variantLabel ? `${name} (${variantLabel})` : name;
  showToast(`${quantity}× ${label} zum Warenkorb hinzugefügt`);
}

export function updateQuantity(key, delta) {
  const idx = cartItems.findIndex((item) => item.key === key);
  if (idx === -1) return;
  cartItems[idx].quantity += delta;
  if (cartItems[idx].quantity <= 0) {
    cartItems.splice(idx, 1);
  }
  saveCart();
  renderCartUI();
}

export function removeFromCart(key) {
  cartItems = cartItems.filter((item) => item.key !== key);
  saveCart();
  renderCartUI();
}

export function clearCart() {
  cartItems = [];
  saveCart();
  renderCartUI();
}

export function openCartDrawer(step = 'items') {
  const drawer = document.getElementById('cart-drawer');
  if (!drawer) return;
  setDrawerStep(step);
  openDialog(drawer);
}

export function closeCartDrawer() {
  closeDialog(document.getElementById('cart-drawer'));
}

function setDrawerStep(step) {
  const stepItems = document.getElementById('cart-step-items');
  const stepCheckout = document.getElementById('cart-step-checkout');
  const title = document.getElementById('cart-drawer-title');
  const feedback = document.getElementById('co-feedback');

  if (feedback) feedback.classList.add('hidden');

  if (step === 'checkout') {
    stepItems?.classList.add('hidden');
    stepCheckout?.classList.remove('hidden');
    if (title) title.textContent = 'Bestellung abschließen';
    updateCheckoutSummary();
  } else {
    stepCheckout?.classList.add('hidden');
    stepItems?.classList.remove('hidden');
    if (title) title.textContent = 'Dein Warenkorb';
  }
}

function updateCheckoutSummary() {
  const countEl = document.getElementById('checkout-summary-count');
  const totalEl = document.getElementById('checkout-summary-total');
  const count = getCartCount();
  if (countEl) countEl.textContent = count === 1 ? '1 Artikel' : `${count} Artikel`;
  if (totalEl) totalEl.textContent = formatEUR(getCartTotal());
}

export function renderCartUI(animateBadge = false) {
  const count = getCartCount();
  const total = getCartTotal();

  const headerCount = document.getElementById('header-cart-count');
  if (headerCount) {
    headerCount.textContent = String(count);
    headerCount.closest('button')?.setAttribute('aria-label', `Warenkorb öffnen – ${count} Artikel`);
    if (animateBadge) {
      headerCount.classList.remove('cart-badge-pop');
      void headerCount.offsetWidth;
      headerCount.classList.add('cart-badge-pop');
    }
  }

  // Mobile floating bar
  const mobileBar = document.getElementById('mobile-cart-bar');
  const mobileBarCount = document.getElementById('mobile-bar-count');
  const mobileBarTotal = document.getElementById('mobile-bar-total');
  if (mobileBar) {
    mobileBar.classList.toggle('hidden', count === 0);
    if (mobileBarCount) mobileBarCount.textContent = String(count);
    if (mobileBarTotal) mobileBarTotal.textContent = formatEUR(total);
  }

  const totalDisplay = document.getElementById('cart-total-display');
  if (totalDisplay) totalDisplay.textContent = formatEUR(total);

  const checkoutBtn = document.getElementById('cart-checkout-btn');
  const clearBtn = document.getElementById('cart-clear-btn');
  if (checkoutBtn) {
    checkoutBtn.disabled = count === 0;
    checkoutBtn.classList.toggle('opacity-50', count === 0);
    checkoutBtn.classList.toggle('cursor-not-allowed', count === 0);
  }
  if (clearBtn) {
    clearBtn.classList.toggle('invisible', count === 0);
  }

  const list = document.getElementById('cart-items-list');
  if (!list) return;

  if (count === 0) {
    list.innerHTML = `
      <div class="h-full flex flex-col items-center justify-center text-center py-12 px-4">
        <div class="w-16 h-16 rounded-full bg-tatsu-cream border border-tatsu-gold/30 flex items-center justify-center mb-4 text-tatsu-gold">
          <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272" /></svg>
        </div>
        <p class="font-display text-2xl text-tatsu-charcoal">Ihr Warenkorb ist leer</p>
        <p class="text-xs text-tatsu-charcoal/65 mt-1.5 max-w-xs">Entdecken Sie unsere frischen Sushi-Kreationen, Ramen und asiatischen Spezialitäten in der Speisekarte.</p>
      </div>
    `;
    return;
  }

  list.innerHTML = cartItems
    .map(
      (item) => `
      <div class="p-3.5 rounded-2xl border border-tatsu-gold/25 bg-tatsu-cream/35 flex flex-col gap-2.5" data-cart-key="${escapeHTML(item.key)}">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="font-semibold text-sm text-tatsu-charcoal leading-snug">
              ${item.menuNumber ? `<span class="text-tatsu-red mr-1">${escapeHTML(item.menuNumber)}.</span>` : ''}${escapeHTML(item.name)}
            </p>
            ${item.variantLabel ? `<p class="text-xs text-tatsu-burgundy font-medium mt-0.5">${escapeHTML(item.variantLabel)}</p>` : ''}
            ${item.note ? `<p class="text-[11px] text-tatsu-charcoal/65 italic mt-1">Hinweis: ${escapeHTML(item.note)}</p>` : ''}
          </div>
          <p class="text-sm font-bold text-tatsu-charcoal shrink-0">${formatEUR(item.unitPrice * item.quantity)}</p>
        </div>
        <div class="flex items-center justify-between">
          <div class="inline-flex items-center rounded-full border border-tatsu-gold/40 bg-white">
            <button type="button" data-action="dec" data-key="${escapeHTML(item.key)}" aria-label="Menge verringern" class="w-8 h-7 flex items-center justify-center text-tatsu-charcoal hover:text-tatsu-red font-bold">−</button>
            <span class="w-7 text-center text-xs font-bold">${item.quantity}</span>
            <button type="button" data-action="inc" data-key="${escapeHTML(item.key)}" aria-label="Menge erhöhen" class="w-8 h-7 flex items-center justify-center text-tatsu-charcoal hover:text-tatsu-red font-bold">+</button>
          </div>
          <button type="button" data-action="remove" data-key="${escapeHTML(item.key)}" class="text-xs text-tatsu-charcoal/55 hover:text-tatsu-red transition-colors">
            Entfernen
          </button>
        </div>
      </div>
    `
    )
    .join('');

  updateCheckoutSummary();
}

export function initCart() {
  // Configure Delivery toggle strictly from restaurantConfig
  const deliveryRadio = document.getElementById('co-delivery-radio');
  const deliveryLabel = document.getElementById('co-delivery-label');
  const addressWrapper = document.getElementById('co-address-wrapper');
  const addressInput = document.getElementById('co-address');

  if (restaurantConfig.allowDelivery && deliveryRadio && deliveryLabel) {
    deliveryRadio.disabled = false;
    deliveryLabel.classList.remove('bg-gray-100', 'text-tatsu-charcoal/45', 'cursor-not-allowed');
    deliveryLabel.classList.add('bg-tatsu-cream/50', 'cursor-pointer', 'font-semibold');
  }

  document.querySelectorAll('input[name="orderType"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      const isDelivery = e.target.value === 'Lieferung';
      addressWrapper?.classList.toggle('hidden', !isDelivery);
      if (addressInput) addressInput.required = isDelivery;
    });
  });

  document.getElementById('header-cart-btn')?.addEventListener('click', () => openCartDrawer('items'));
  document.getElementById('mobile-cart-bar-btn')?.addEventListener('click', () => openCartDrawer('items'));
  document.getElementById('cart-close-btn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cart-backdrop')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cart-continue-btn')?.addEventListener('click', closeCartDrawer);

  document.getElementById('cart-clear-btn')?.addEventListener('click', () => {
    clearCart();
    showToast('Warenkorb wurde geleert');
  });

  document.getElementById('cart-checkout-btn')?.addEventListener('click', () => {
    if (getCartCount() > 0) {
      setDrawerStep('checkout');
      document.getElementById('checkout-back-btn')?.focus({ preventScroll: true });
    }
  });

  document.getElementById('checkout-back-btn')?.addEventListener('click', () => {
    setDrawerStep('items');
    document.getElementById('cart-checkout-btn')?.focus({ preventScroll: true });
  });

  document.getElementById('cart-items-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const key = btn.getAttribute('data-key');
    const action = btn.getAttribute('data-action');
    if (action === 'inc') updateQuantity(key, 1);
    else if (action === 'dec') updateQuantity(key, -1);
    else if (action === 'remove') removeFromCart(key);
  });

  document.getElementById('checkout-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleCheckoutSubmit(e.currentTarget);
  });

  renderCartUI();
}

function handleCheckoutSubmit(form) {
  const feedback = document.getElementById('co-feedback');
  if (!feedback) return;

  if (getCartCount() === 0) {
    showCheckoutFeedback(feedback, 'error', 'Ihr Warenkorb ist leer.');
    return;
  }

  const formData = new FormData(form);
  const customer = {
    name: String(formData.get('name') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
    orderType: String(formData.get('orderType') || 'Abholung'),
    address: String(formData.get('address') || '').trim(),
    desiredTime: String(formData.get('desiredTime') || '').trim(),
    notes: String(formData.get('notes') || '').trim(),
  };

  if (!customer.name || customer.name.length < 2) {
    showCheckoutFeedback(feedback, 'error', 'Bitte geben Sie Ihren Vor- und Nachnamen ein.');
    return;
  }
  if (!customer.phone || customer.phone.replace(/[^\d+]/g, '').length < 6) {
    showCheckoutFeedback(feedback, 'error', 'Bitte geben Sie eine gültige Telefonnummer ein.');
    return;
  }
  if (customer.orderType === 'Lieferung' && (!restaurantConfig.allowDelivery || !customer.address)) {
    showCheckoutFeedback(feedback, 'error', 'Bitte geben Sie eine gültige Lieferadresse an.');
    return;
  }
  if (!customer.desiredTime) {
    showCheckoutFeedback(feedback, 'error', 'Bitte geben Sie eine gewünschte Abholzeit an.');
    return;
  }

  const message = buildOrderWhatsAppMessage(cartItems, getCartTotal(), customer);

  if (isWhatsAppConfigured()) {
    const waUrl = buildWhatsAppUrl(message);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    showCheckoutFeedback(
      feedback,
      'info',
      'WhatsApp wurde mit Ihrer Bestellanfrage geöffnet. Ihr Warenkorb bleibt gespeichert, bis Ihre Bestellung von uns bestätigt wurde. <strong>Ihre Bestellung ist erst nach unserer Bestätigung verbindlich.</strong>'
    );
  } else {
    const mailUrl = buildMailtoFallbackUrl('Bestellanfrage – Tatsu Sushi & More', message);
    feedback.className = 'rounded-xl p-4 text-xs sm:text-sm bg-tatsu-cream border border-tatsu-gold/50 text-tatsu-charcoal space-y-3';
    feedback.innerHTML = `
      <p class="font-semibold text-tatsu-burgundy">WhatsApp-Bestellnummer noch nicht hinterlegt</p>
      <p class="text-tatsu-charcoal/80">Der direkte WhatsApp-Versand wird in Kürze aktiviert. Sie können Ihre vorbereitete Bestellanfrage direkt per E-Mail senden oder den Text kopieren:</p>
      <div class="flex flex-wrap gap-2">
        <a href="${mailUrl}" class="inline-flex items-center justify-center px-4 py-2 rounded-full bg-tatsu-charcoal hover:bg-tatsu-red text-white text-xs font-semibold transition-colors">
          Per E-Mail anfragen
        </a>
        <button type="button" id="co-copy-msg-btn" class="inline-flex items-center justify-center px-4 py-2 rounded-full border border-tatsu-charcoal/30 hover:border-tatsu-red text-xs font-semibold transition-colors">
          Bestelltext kopieren
        </button>
      </div>
    `;
    feedback.classList.remove('hidden');

    document.getElementById('co-copy-msg-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(message);
        showToast('Bestelltext in die Zwischenablage kopiert');
      } catch {
        showToast('Kopieren fehlgeschlagen', 'error');
      }
    });
  }
}

function showCheckoutFeedback(el, type, html) {
  el.className =
    type === 'error'
      ? 'rounded-xl p-3.5 text-xs sm:text-sm bg-red-50 border border-red-200 text-red-800'
      : 'rounded-xl p-3.5 text-xs sm:text-sm bg-tatsu-cream border border-tatsu-gold/40 text-tatsu-charcoal';
  el.innerHTML = html;
  el.classList.remove('hidden');
}
