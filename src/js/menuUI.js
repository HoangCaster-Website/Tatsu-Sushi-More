import menuData from '../data/menu.json';
import { restaurantConfig } from '../config/restaurant.js';
import { formatEUR, escapeHTML } from './formatters.js';
import { getBusinessLunchStatus } from './businessLunch.js';
import { addToCart } from './cart.js';
import { animateDishEntry, launchCartFlyOrb, reducedMotion, revealOnScroll } from './animations.js';
import { openDialog, closeDialog } from './dialogs.js';

let activeCategoryId = 'all';
let activeFilter = 'all';
let searchQuery = '';
let visibleLimit = 8;
const PAGE_STEP = 12;

function getDishPriceLabel(item) {
  if (Array.isArray(item.variants) && item.variants.length > 0) {
    const prices = item.variants.map((v) => v.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? formatEUR(min) : `ab ${formatEUR(min)}`;
  }
  return formatEUR(item.price);
}

function getAllergenBadgeText(allergens = [], additives = []) {
  const parts = [...allergens, ...additives];
  return parts.length > 0 ? parts.join(', ') : '';
}

function isDishOrderable(item, blStatus) {
  if (!restaurantConfig.orderEnabled) return false;
  if (item.availability === 'business_lunch') {
    return blStatus.isAvailable;
  }
  return true;
}

export function renderBusinessLunchBanner() {
  const blStatus = getBusinessLunchStatus();
  const dot = document.getElementById('bl-status-dot');
  const text = document.getElementById('bl-status-text');
  if (dot) {
    dot.className = `w-3 h-3 rounded-full mt-1.5 sm:mt-0 shrink-0 ${
      blStatus.isAvailable ? 'bg-emerald-500 ring-4 ring-emerald-500/20' : 'bg-tatsu-gold'
    }`;
  }
  if (text) {
    text.textContent = blStatus.statusMessage;
  }
  return blStatus;
}

export function renderSignatureDishes() {
  const grid = document.getElementById('signature-dishes-grid');
  if (!grid) return;

  const signatureOrder = ['ramen-36', 'spezial-183', 'spezial-185', 'spezial-181', 'big-crunchy-150', 'menu-2p'];
  const items = signatureOrder
    .map((id) => menuData.items.find((d) => d.id === id))
    .filter(Boolean);

  grid.innerHTML = items
    .map((item) => {
      const priceLabel = getDishPriceLabel(item);
      const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
      const allergenText = getAllergenBadgeText(item.allergens, item.additives);
      const catObj = menuData.categories.find((c) => c.id === item.category);
      const catName = catObj ? catObj.name : 'Spezialität';
      const photoBadge = [item.isSpicy && 'Scharf', item.portion].filter(Boolean).join(' · ');

      return `
        <article class="luxury-card spotlight-card lacquer-plaque group rounded-3xl border border-tatsu-gold/25 overflow-hidden flex flex-col justify-between reveal reveal-scale">
          ${
            item.image
              ? `
                <button type="button" data-dish-photo="${item.id}" aria-label="${escapeHTML(item.name)} – Details ansehen" aria-haspopup="dialog"
                  class="relative w-full shrink-0 aspect-[16/10] overflow-hidden bg-black">
                  <img src="${item.image}" alt="${escapeHTML(item.name)}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                  <span class="absolute inset-0 bg-gradient-to-t from-[#100F0F] via-[#100F0F]/25 to-transparent"></span>
                  <span class="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span class="text-[10px] uppercase tracking-[0.22em] px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-tatsu-gold-light border border-tatsu-gold/35">${escapeHTML(catName)}</span>
                    ${photoBadge ? `<span class="text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-tatsu-red/90 text-white font-semibold">${escapeHTML(photoBadge)}</span>` : ''}
                  </span>
                  <span class="dish-expand absolute bottom-3 right-4 w-9 h-9 rounded-full bg-black/50 border border-tatsu-gold/35 text-tatsu-gold-light grid place-items-center" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6m0-6-6 6M10 20H4v-6m0 6 6-6"/></svg>
                  </span>
                </button>
              `
              : `
                <div class="relative px-6 pt-7 pb-5 border-b border-tatsu-gold/15 seigaiha-dark overflow-hidden">
                  <span class="pointer-events-none absolute -right-2 -top-4 font-display text-8xl font-semibold text-tatsu-gold/[0.08] leading-none select-none">${escapeHTML(item.menuNumber || '★')}</span>
                  <div class="relative flex items-center justify-between gap-3">
                    <span class="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-tatsu-gold font-semibold">
                      <span class="w-1.5 h-1.5 rounded-full bg-tatsu-red"></span>
                      ${escapeHTML(catName)}
                    </span>
                    <div class="flex items-center gap-1.5">
                      ${item.isSpicy ? `<span class="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-tatsu-red/25 text-red-200 border border-tatsu-red/45 font-semibold">Scharf</span>` : ''}
                      ${item.portion ? `<span class="text-[11px] text-tatsu-cream/65 font-medium">${escapeHTML(item.portion)}</span>` : ''}
                    </div>
                  </div>
                  <p class="relative mt-4 font-display text-sm tracking-[0.18em] uppercase text-tatsu-cream/55">Nr. ${escapeHTML(item.menuNumber)}</p>
                </div>
              `
          }

          <div class="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
            <div>
              <div class="flex items-start justify-between gap-4">
                <h3 class="font-display text-2xl sm:text-[1.75rem] font-semibold text-white leading-tight group-hover:text-tatsu-gold-light transition-colors">
                  ${item.image && item.menuNumber ? `<span class="text-tatsu-gold text-xl mr-1.5">${escapeHTML(item.menuNumber)}.</span>` : ''}${escapeHTML(item.name)}
                </h3>
                <span class="font-display text-2xl sm:text-[1.7rem] font-semibold text-tatsu-gold shrink-0 leading-tight">${priceLabel}</span>
              </div>
              <p class="mt-3 text-xs sm:text-sm text-tatsu-cream/70 leading-relaxed line-clamp-3">
                ${escapeHTML(item.description)}
              </p>
              ${
                hasVariants
                  ? `<div class="mt-3.5 flex flex-wrap gap-1.5">${item.variants
                      .slice(0, 4)
                      .map((v) => `<span class="text-[10px] px-2.5 py-0.5 rounded-full bg-white/[0.06] text-tatsu-cream/75 border border-white/10">${escapeHTML(v.label)}</span>`)
                      .join('')}${item.variants.length > 4 ? `<span class="text-[10px] px-2 py-0.5 text-tatsu-gold">+${item.variants.length - 4}</span>` : ''}</div>`
                  : ''
              }
              ${allergenText ? `<p class="mt-3 text-[11px] text-tatsu-cream/40">Allergene / Zusatzstoffe: ${escapeHTML(allergenText)}</p>` : ''}
            </div>

            <button
              type="button"
              data-open-dish="${item.id}"
              class="btn-luxury-red w-full py-3.5 px-5 rounded-full text-white text-xs sm:text-sm font-semibold tracking-wider uppercase border border-tatsu-gold/30 flex items-center justify-center gap-2"
            >
              <span>${hasVariants ? 'Variante wählen' : 'In den Warenkorb'}</span>
              <svg class="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderCategoryTabs() {
  const container = document.getElementById('menu-category-tabs');
  if (!container) return;

  const groupFilters = new Set(['sushi', 'warme-kueche', 'getraenke']);
  const filteredCats = groupFilters.has(activeFilter)
    ? menuData.categories.filter((c) => c.group === activeFilter)
    : menuData.categories;

  const tabs = [{ id: 'all', name: 'Alle' }, ...filteredCats];
  container.innerHTML = tabs
    .map((cat) => {
      const isActive = cat.id === activeCategoryId;
      const lunchTag = cat.isBusinessLunch ? ' · 11–14h' : '';
      return `
        <button
          type="button"
          role="tab"
          aria-selected="${isActive ? 'true' : 'false'}"
          data-category-tab="${cat.id}"
          class="shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border bg-white text-tatsu-charcoal border-tatsu-gold/35 hover:border-tatsu-red hover:text-tatsu-red aria-selected:bg-tatsu-red aria-selected:text-white aria-selected:border-tatsu-red aria-selected:shadow-sm"
        >
          ${escapeHTML(cat.name)}${lunchTag}
        </button>
      `;
    })
    .join('');
  container.scrollLeft = 0;
}

function getFilteredItems() {
  const q = searchQuery.trim().toLowerCase();
  const catGroupMap = new Map(menuData.categories.map((c) => [c.id, c.group]));

  return menuData.items.filter((item) => {
    if (activeCategoryId !== 'all' && item.category !== activeCategoryId) return false;

    if (activeFilter === 'vegetarian') {
      const hasVegVariant = Array.isArray(item.variants) && item.variants.some((v) => v.isVegetarian);
      if (!item.isVegetarian && !hasVegVariant) return false;
    } else if (activeFilter === 'spicy') {
      if (!item.isSpicy) return false;
    } else if (activeFilter !== 'all') {
      if (catGroupMap.get(item.category) !== activeFilter) return false;
    }

    if (q) {
      const haystack = [
        item.menuNumber,
        item.name,
        item.description,
        item.portion,
        ...(item.variants ? item.variants.map((v) => v.label) : []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function renderMenuItems({ append = false, animate = true } = {}) {
  const blStatus = renderBusinessLunchBanner();
  const headerEl = document.getElementById('menu-category-header');
  const container = document.getElementById('menu-items-container');
  const paginationEl = document.getElementById('menu-pagination');
  if (!container) return;

  const items = getFilteredItems();
  const visibleItems = items.slice(0, visibleLimit);
  const remaining = items.length - visibleItems.length;
  const activeCat = menuData.categories.find((c) => c.id === activeCategoryId);

  if (headerEl) {
    const title = activeCat ? activeCat.name : 'Gesamte Speisekarte';
    const note = activeCat?.note || '';
    headerEl.innerHTML = `
      <div>
        <div class="flex flex-wrap items-center gap-2.5">
          <h3 class="font-display text-2xl sm:text-3xl font-semibold text-tatsu-charcoal">${escapeHTML(title)}</h3>
          ${
            activeCat?.isBusinessLunch
              ? `<span class="text-xs font-semibold px-3 py-0.5 rounded-full ${
                  blStatus.isAvailable
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-900 border border-amber-200'
                }">${escapeHTML(restaurantConfig.businessLunchHours.label)}</span>`
              : ''
          }
        </div>
        ${note ? `<p class="text-xs text-tatsu-charcoal/70 mt-1">${escapeHTML(note)}</p>` : ''}
        ${
          activeCat?.isBusinessLunch && !blStatus.isAvailable
            ? `<p class="text-xs font-medium text-tatsu-burgundy mt-1">${escapeHTML(restaurantConfig.businessLunchHours.unavailableNotice)}.</p>`
            : ''
        }
      </div>
      <p class="text-xs text-tatsu-charcoal/60 shrink-0">${visibleItems.length} von ${items.length} ${items.length === 1 ? 'Position' : 'Positionen'}</p>
    `;
  }

  if (items.length === 0) {
    container.innerHTML = `
      <div class="md:col-span-2 bg-white rounded-2xl border border-tatsu-gold/25 p-8 text-center">
        <p class="font-display text-2xl text-tatsu-charcoal">Keine passenden Gerichte gefunden</p>
        <p class="text-sm text-tatsu-charcoal/65 mt-1">Bitte passen Sie Ihre Suche oder die Filterauswahl an.</p>
      </div>
    `;
    if (paginationEl) paginationEl.innerHTML = '';
    return;
  }

  const start = append ? container.childElementCount : 0;
  const cards = visibleItems.slice(start)
    .map((item) => {
      const priceLabel = getDishPriceLabel(item);
      const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
      const allergenText = getAllergenBadgeText(item.allergens, item.additives);
      const orderable = isDishOrderable(item, blStatus);
      const isLunchLocked = item.availability === 'business_lunch' && !blStatus.isAvailable;

      return `
        <article class="luxury-card menu-item-card bg-white rounded-2xl border border-tatsu-gold/30 px-5 py-4 sm:px-6 sm:py-5 flex flex-col justify-between gap-3 shadow-sm ${isLunchLocked ? 'opacity-85' : ''}">
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                ${item.menuNumber ? `<span class="text-xs font-bold tracking-wide px-2 py-0.5 rounded-md bg-tatsu-cream text-tatsu-red border border-tatsu-gold/35">${escapeHTML(item.menuNumber)}</span>` : ''}
                <h4 class="font-display text-[1.35rem] sm:text-[1.5rem] font-bold text-[#111111] leading-snug">
                  ${escapeHTML(item.name)}
                </h4>
              </div>

              ${
                item.portion || item.isVegetarian || item.isSpicy || item.availability === 'business_lunch'
                  ? `<div class="flex flex-wrap items-center gap-1.5 mt-1.5">
                      ${item.portion ? `<span class="text-xs font-medium px-2.5 py-0.5 rounded-full bg-tatsu-cream text-neutral-700">${escapeHTML(item.portion)}</span>` : ''}
                      ${item.isVegetarian ? `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">Vegetarisch</span>` : ''}
                      ${item.isSpicy ? `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-tatsu-red border border-red-200">Scharf</span>` : ''}
                      ${item.availability === 'business_lunch' ? `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">Mo–Fr 11–14 Uhr</span>` : ''}
                    </div>`
                  : ''
              }

              ${item.description ? `<p class="text-[13.5px] sm:text-sm text-neutral-700 mt-2 leading-relaxed">${escapeHTML(item.description)}</p>` : ''}
            </div>

            <div class="text-right shrink-0 pl-2 pt-0.5">
              <p class="font-sans text-base sm:text-lg font-bold tabular-nums text-[#111111] leading-none whitespace-nowrap">${priceLabel}</p>
              ${allergenText ? `<p class="text-[11px] text-neutral-500 mt-1.5 font-medium" title="Allergene & Zusatzstoffe">(${escapeHTML(allergenText)})</p>` : ''}
            </div>
          </div>

          <div class="flex items-center justify-between gap-3 pt-3 border-t border-tatsu-cream">
            <div class="flex items-center gap-2 min-w-0">
              <button
                type="button"
                data-open-dish="${item.id}"
                class="text-xs font-semibold text-neutral-700 hover:text-tatsu-red transition-colors shrink-0 underline-offset-2 hover:underline"
              >
                Details &amp; Allergene
              </button>
              ${hasVariants ? `<span class="text-xs font-medium text-tatsu-burgundy truncate">· ${item.variants.length} Varianten</span>` : ''}
            </div>

            ${
              isLunchLocked
                ? `<span class="text-xs font-medium text-tatsu-burgundy bg-tatsu-cream px-3 py-1.5 rounded-full border border-tatsu-gold/35 shrink-0">Mo–Fr 11–14 Uhr</span>`
                : orderable
                  ? `<button
                      type="button"
                      data-quick-add="${item.id}"
                      class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-tatsu-charcoal hover:bg-tatsu-red text-white text-xs font-semibold tracking-wide transition-all shrink-0 shadow-sm"
                    >
                      ${hasVariants ? 'Auswählen' : '+ Warenkorb'}
                    </button>`
                  : ''
            }
          </div>
        </article>
      `;
    })
    .join('');

  if (!append) container.replaceChildren();
  container.insertAdjacentHTML('beforeend', cards);
  if (animate) revealOnScroll(Array.from(container.children).slice(start));

  if (paginationEl) {
    if (remaining > 0) {
      const nextStep = Math.min(PAGE_STEP, remaining);
      paginationEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-center gap-3">
          <button type="button" id="menu-load-more-btn" class="btn-luxury-red px-7 py-3 rounded-full text-white text-xs sm:text-sm font-semibold tracking-wide border border-tatsu-gold/30">
            +${nextStep} weitere Gerichte anzeigen (${remaining} übrig)
          </button>
          <button type="button" id="menu-show-all-btn" class="px-5 py-3 rounded-full border border-tatsu-charcoal/25 hover:border-tatsu-red text-tatsu-charcoal hover:text-tatsu-red text-xs sm:text-sm font-semibold transition-colors">
            Alle ${items.length} anzeigen
          </button>
        </div>
      `;
    } else if (items.length > 8) {
      paginationEl.innerHTML = `
        <button type="button" id="menu-collapse-btn" class="px-5 py-2.5 rounded-full border border-tatsu-gold/40 bg-white hover:border-tatsu-red text-tatsu-charcoal hover:text-tatsu-red text-xs font-semibold transition-colors">
          Ansicht kompakter machen &uarr;
        </button>
      `;
    } else {
      paginationEl.innerHTML = '';
    }
  }
}

function openDishModal(dishId, sourcePhoto) {
  const item = menuData.items.find((d) => d.id === dishId);
  if (!item) return;

  const blStatus = getBusinessLunchStatus();
  const isLunchLocked = item.availability === 'business_lunch' && !blStatus.isAvailable;
  const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;

  const modal = document.getElementById('dish-modal');
  const numEl = document.getElementById('modal-dish-number');
  const nameEl = document.getElementById('modal-dish-name');
  const bodyEl = document.getElementById('dish-modal-body');
  if (!modal || !bodyEl) return;

  if (numEl) numEl.textContent = item.menuNumber ? `Nr. ${item.menuNumber}${item.portion ? ` · ${item.portion}` : ''}` : item.portion || 'Speisekarte';
  if (nameEl) nameEl.textContent = item.name;

  const allergenList = (item.allergens || [])
    .map((code) => `${code}: ${menuData.allergens[code] || code}`)
    .join(' · ');
  const additiveList = (item.additives || [])
    .map((code) => `${code}: ${menuData.additives[code] || code}`)
    .join(' · ');

  let selectedVariantIdx = 0;
  let qty = 1;

  bodyEl.innerHTML = `
    ${item.image ? `<img src="${item.image}" alt="${escapeHTML(item.name)}" class="w-full h-48 object-cover rounded-2xl border border-tatsu-gold/25" />` : ''}

    <div class="space-y-2">
      ${item.description ? `<p class="text-sm text-tatsu-charcoal/80 leading-relaxed">${escapeHTML(item.description)}</p>` : ''}
      <div class="flex flex-wrap gap-1.5">
        ${item.isVegetarian ? `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">Vegetarisch</span>` : ''}
        ${item.isSpicy ? `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-tatsu-red border border-red-200">Scharf</span>` : ''}
        ${item.availability === 'business_lunch' ? `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">Mittagsmenü · Mo–Fr 11:00–14:00 Uhr</span>` : ''}
      </div>
    </div>

    ${
      hasVariants
        ? `
          <div class="space-y-2">
            <p class="text-xs font-semibold uppercase tracking-wider text-tatsu-charcoal/75">Variante wählen *</p>
            <div id="modal-variants-list" class="space-y-2">
              ${item.variants
                .map(
                  (v, idx) => `
                  <label class="flex items-center justify-between gap-3 p-3 rounded-xl border ${idx === 0 ? 'border-tatsu-red bg-tatsu-cream/60' : 'border-tatsu-gold/30 hover:border-tatsu-gold'} cursor-pointer transition-colors">
                    <span class="flex items-center gap-2.5 text-sm font-medium">
                      <input type="radio" name="dishVariant" value="${idx}" ${idx === 0 ? 'checked' : ''} class="accent-tatsu-red" />
                      <span>${escapeHTML(v.label)}</span>
                    </span>
                    <span class="text-sm font-bold text-tatsu-charcoal shrink-0">${formatEUR(v.price)}</span>
                  </label>
                `
                )
                .join('')}
            </div>
          </div>
        `
        : ''
    }

    <div>
      <label for="modal-dish-note" class="block text-xs font-semibold uppercase tracking-wider text-tatsu-charcoal/75 mb-1.5">Anmerkung zum Gericht (optional)</label>
      <input type="text" id="modal-dish-note" placeholder="z. B. ohne Koriander, wenig scharf…" class="w-full px-3.5 py-2.5 rounded-xl bg-tatsu-cream/50 border border-tatsu-gold/30 text-sm focus:bg-white focus:border-tatsu-red focus:outline-none" />
    </div>

    ${
      allergenList || additiveList
        ? `
          <div class="p-3.5 rounded-xl bg-tatsu-cream/60 border border-tatsu-gold/25 text-[11px] text-tatsu-charcoal/70 space-y-1">
            ${allergenList ? `<p><strong>Allergene:</strong> ${escapeHTML(allergenList)}</p>` : ''}
            ${additiveList ? `<p><strong>Zusatzstoffe:</strong> ${escapeHTML(additiveList)}</p>` : ''}
          </div>
        `
        : ''
    }

    ${
      isLunchLocked
        ? `
          <div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium">
            ${escapeHTML(restaurantConfig.businessLunchHours.unavailableNotice)}.
          </div>
        `
        : `
          <div class="flex items-center gap-3 pt-2">
            <div class="inline-flex items-center rounded-full border border-tatsu-gold/40 bg-tatsu-cream/40">
              <button type="button" id="modal-qty-dec" class="w-10 h-11 font-bold text-lg hover:text-tatsu-red" aria-label="Menge verringern">−</button>
              <span id="modal-qty-val" class="w-8 text-center font-bold text-sm">1</span>
              <button type="button" id="modal-qty-inc" class="w-10 h-11 font-bold text-lg hover:text-tatsu-red" aria-label="Menge erhöhen">+</button>
            </div>
            <button type="button" id="modal-add-btn" class="flex-1 py-3.5 px-5 rounded-full bg-tatsu-red hover:bg-tatsu-burgundy text-white text-sm font-semibold transition-colors shadow-lg">
              In den Warenkorb · ${formatEUR(hasVariants ? item.variants[0].price : item.price)}
            </button>
          </div>
        `
    }
  `;

  const updateModalBtn = () => {
    const unitPrice = hasVariants ? item.variants[selectedVariantIdx].price : item.price;
    const btn = document.getElementById('modal-add-btn');
    if (btn) btn.textContent = `In den Warenkorb · ${formatEUR(unitPrice * qty)}`;
    const qtyEl = document.getElementById('modal-qty-val');
    if (qtyEl && qtyEl.textContent !== String(qty)) {
      const direction = qty > Number(qtyEl.textContent) ? 1 : -1;
      qtyEl.textContent = String(qty);
      if (!reducedMotion.matches) {
        qtyEl.animate?.([
          { transform: `translateY(${direction * 7}px)`, opacity: .35 },
          { transform: 'none', opacity: 1 }
        ], { duration: 200, easing: 'ease-out' });
      }
    }
  };

  bodyEl.querySelectorAll('input[name="dishVariant"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      selectedVariantIdx = Number(e.target.value);
      bodyEl.querySelectorAll('#modal-variants-list label').forEach((lbl, i) => {
        lbl.classList.toggle('border-tatsu-red', i === selectedVariantIdx);
        lbl.classList.toggle('bg-tatsu-cream/60', i === selectedVariantIdx);
        lbl.classList.toggle('border-tatsu-gold/30', i !== selectedVariantIdx);
      });
      updateModalBtn();
    });
  });

  document.getElementById('modal-qty-dec')?.addEventListener('click', () => {
    if (qty > 1) {
      qty--;
      updateModalBtn();
    }
  });
  document.getElementById('modal-qty-inc')?.addEventListener('click', () => {
    if (qty < 50) {
      qty++;
      updateModalBtn();
    }
  });
  document.getElementById('modal-add-btn')?.addEventListener('click', (e) => {
    const chosenVariant = hasVariants ? item.variants[selectedVariantIdx] : null;
    const note = document.getElementById('modal-dish-note')?.value || '';
    launchCartFlyOrb(e.currentTarget, item.image);
    addToCart({
      dishId: item.id,
      menuNumber: item.menuNumber,
      name: item.name,
      variantId: chosenVariant ? chosenVariant.id : '',
      variantLabel: chosenVariant ? chosenVariant.label : '',
      unitPrice: chosenVariant ? chosenVariant.price : item.price,
      quantity: qty,
      note,
    });
    closeDishModal();
  });

  bodyEl.scrollTop = 0;
  modal.classList.toggle('from-photo', Boolean(sourcePhoto));
  openDialog(modal);
  if (sourcePhoto) animateDishEntry(sourcePhoto, modal.firstElementChild, bodyEl.querySelector('img'));
}

function closeDishModal() {
  closeDialog(document.getElementById('dish-modal'));
}

function renderAllergensModal() {
  const body = document.getElementById('allergens-modal-body');
  if (!body) return;

  const allergenRows = Object.entries(menuData.allergens)
    .map(
      ([k, v]) => `
      <div class="flex gap-2.5 py-1.5 border-b border-tatsu-cream">
        <span class="font-bold text-tatsu-red w-6 shrink-0">${escapeHTML(k)})</span>
        <span class="text-tatsu-charcoal/85">${escapeHTML(v)}</span>
      </div>
    `
    )
    .join('');

  const additiveRows = Object.entries(menuData.additives)
    .map(
      ([k, v]) => `
      <div class="flex gap-2.5 py-1.5 border-b border-tatsu-cream">
        <span class="font-bold text-tatsu-burgundy w-6 shrink-0">${escapeHTML(k)}.</span>
        <span class="text-tatsu-charcoal/85">${escapeHTML(v)}</span>
      </div>
    `
    )
    .join('');

  body.innerHTML = `
    <div>
      <h4 class="font-display text-2xl font-semibold text-tatsu-charcoal mb-2">Allergene (A–N)</h4>
      <div class="grid sm:grid-cols-2 gap-x-6">${allergenRows}</div>
    </div>
    <div>
      <h4 class="font-display text-2xl font-semibold text-tatsu-charcoal mb-2">Zusatzstoffe (1–10)</h4>
      <div class="grid sm:grid-cols-2 gap-x-6">${additiveRows}</div>
    </div>
    <p class="p-3.5 rounded-xl bg-tatsu-cream text-xs text-tatsu-charcoal/80 border border-tatsu-gold/30">
      ${escapeHTML(menuData.wineNote)}
    </p>
  `;
}

export function initMenuUI() {
  renderSignatureDishes();
  renderCategoryTabs();
  renderMenuItems();
  renderAllergensModal();

  // Category tab clicks
  document.getElementById('menu-category-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-category-tab]');
    if (!btn || btn.getAttribute('aria-selected') === 'true') return;
    activeCategoryId = btn.getAttribute('data-category-tab');
    visibleLimit = activeCategoryId === 'all' ? 8 : 10;
    const tabs = e.currentTarget;
    tabs.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false');
    btn.setAttribute('aria-selected', 'true');
    const delta = btn.getBoundingClientRect().left - tabs.getBoundingClientRect().left;
    tabs.scrollBy({ left: delta + (btn.offsetWidth - tabs.clientWidth) / 2 });
    renderMenuItems();
  });

  // Pagination controls (Load more / Show all / Collapse)
  document.getElementById('menu-pagination')?.addEventListener('click', (e) => {
    if (e.target.closest('#menu-load-more-btn')) {
      visibleLimit += PAGE_STEP;
      renderMenuItems({ append: true });
    } else if (e.target.closest('#menu-show-all-btn')) {
      visibleLimit = menuData.items.length;
      renderMenuItems({ append: true });
    } else if (e.target.closest('#menu-collapse-btn')) {
      visibleLimit = 8;
      renderMenuItems();
      document.getElementById('menu-category-header')?.scrollIntoView({ block: 'center' });
    }
  });

  // Jump to Business Lunch button
  document.getElementById('jump-to-lunch-btn')?.addEventListener('click', () => {
    activeCategoryId = 'mittagsmenue';
    activeFilter = 'all';
    searchQuery = '';
    visibleLimit = 10;
    const searchInput = document.getElementById('menu-search-input');
    if (searchInput) searchInput.value = '';
    syncFilterChipStyles();
    renderCategoryTabs();
    renderMenuItems();
    document.getElementById('menu-category-header')?.scrollIntoView({ block: 'center' });
  });

  // Search
  document.getElementById('menu-search-input')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    visibleLimit = searchQuery.trim().length > 0 ? 16 : 8;
    if (searchQuery.trim().length > 0 && activeCategoryId !== 'all') {
      activeCategoryId = 'all';
      renderCategoryTabs();
    }
    renderMenuItems({ animate: false });
  });

  // Quick Filter Chips
  const syncFilterChipStyles = () => {
    document.querySelectorAll('.menu-filter-chip').forEach((chip) => {
      const isActive = chip.getAttribute('data-filter') === activeFilter;
      chip.setAttribute('aria-pressed', String(isActive));
      chip.classList.toggle('bg-tatsu-charcoal', isActive);
      chip.classList.toggle('text-white', isActive);
      chip.classList.toggle('bg-tatsu-cream', !isActive);
      chip.classList.toggle('text-tatsu-charcoal', !isActive);
    });
  };

  syncFilterChipStyles();
  document.querySelectorAll('.menu-filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeFilter = chip.getAttribute('data-filter');
      activeCategoryId = 'all';
      visibleLimit = 8;
      syncFilterChipStyles();
      renderCategoryTabs();
      renderMenuItems();
    });
  });

  // Delegated dish clicks (Signature Dishes + Main Menu)
  const handleDishInteraction = (e) => {
    const detailBtn = e.target.closest('[data-open-dish], [data-dish-photo]');
    if (detailBtn) {
      const photo = detailBtn.closest('article')?.querySelector('[data-dish-photo]');
      openDishModal(detailBtn.dataset.openDish || detailBtn.dataset.dishPhoto, photo);
      return;
    }

    const quickBtn = e.target.closest('[data-quick-add]');
    if (quickBtn) {
      const dishId = quickBtn.getAttribute('data-quick-add');
      const item = menuData.items.find((d) => d.id === dishId);
      if (!item) return;

      const blStatus = getBusinessLunchStatus();
      if (!isDishOrderable(item, blStatus)) return;

      if (Array.isArray(item.variants) && item.variants.length > 0) {
        openDishModal(dishId);
      } else {
        launchCartFlyOrb(quickBtn, item.image);
        addToCart({
          dishId: item.id,
          menuNumber: item.menuNumber,
          name: item.name,
          unitPrice: item.price,
          quantity: 1,
        });
      }
    }
  };

  document.getElementById('signature-dishes-grid')?.addEventListener('click', handleDishInteraction);
  document.getElementById('menu-items-container')?.addEventListener('click', handleDishInteraction);

  // Dish modal close
  document.getElementById('dish-modal-close')?.addEventListener('click', closeDishModal);
  document.getElementById('dish-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'dish-modal') closeDishModal();
  });

  // Allergens modal open/close
  const allergensModal = document.getElementById('allergens-modal');
  const closeAllergens = () => closeDialog(allergensModal);
  document.getElementById('open-allergens-btn')?.addEventListener('click', () => {
    openDialog(allergensModal);
  });
  document.getElementById('allergens-modal-close')?.addEventListener('click', closeAllergens);
  allergensModal?.addEventListener('click', (e) => {
    if (e.target.id === 'allergens-modal') closeAllergens();
  });

  // Keep the clock current without replaying animations or losing focus every minute.
  let lunchAvailable = getBusinessLunchStatus().isAvailable;
  setInterval(() => {
    const { isAvailable } = renderBusinessLunchBanner();
    if (isAvailable !== lunchAvailable) renderMenuItems({ animate: false });
    lunchAvailable = isAvailable;
  }, 60000);
}
