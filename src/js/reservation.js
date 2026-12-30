import { getBerlinNow, getReservationSlotsForDate } from './businessLunch.js';
import {
  buildReservationWhatsAppMessage,
  buildWhatsAppUrl,
  buildMailtoFallbackUrl,
  isWhatsAppConfigured,
} from './whatsapp.js';
import { showToast } from './formatters.js';

export function initReservation() {
  const form = document.getElementById('reservation-form');
  const dateInput = document.getElementById('res-date');
  const timeSelect = document.getElementById('res-time');
  const feedback = document.getElementById('res-feedback');
  if (!form || !dateInput || !timeSelect) return;

  const todayBerlin = getBerlinNow().dateISO;
  dateInput.min = todayBerlin;
  dateInput.value = todayBerlin;

  const populateTimeSlots = () => {
    const selectedDate = dateInput.value;
    const slots = getReservationSlotsForDate(selectedDate);

    if (slots.length === 0) {
      timeSelect.innerHTML = `<option value="">Für dieses Datum keine Zeiten mehr verfügbar</option>`;
      return;
    }

    timeSelect.innerHTML =
      `<option value="">Uhrzeit wählen</option>` +
      slots.map((slot) => `<option value="${slot}">${slot} Uhr</option>`).join('');
  };

  populateTimeSlots();
  dateInput.addEventListener('change', () => {
    const currentBerlin = getBerlinNow().dateISO;
    dateInput.min = currentBerlin;
    if (dateInput.value && dateInput.value < currentBerlin) {
      dateInput.value = currentBerlin;
    }
    populateTimeSlots();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!feedback) return;

    const formData = new FormData(form);
    const data = {
      name: String(formData.get('name') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      date: String(formData.get('date') || '').trim(),
      time: String(formData.get('time') || '').trim(),
      guests: String(formData.get('guests') || '').trim(),
      notes: String(formData.get('notes') || '').trim(),
    };

    const currentBerlin = getBerlinNow().dateISO;

    if (!data.name || data.name.length < 2) {
      return showResFeedback(feedback, 'error', 'Bitte geben Sie Ihren Namen ein.');
    }
    if (!data.phone || data.phone.replace(/[^\d+]/g, '').length < 6) {
      return showResFeedback(feedback, 'error', 'Bitte geben Sie eine gültige Telefonnummer ein.');
    }
    if (!data.date || data.date < currentBerlin) {
      return showResFeedback(feedback, 'error', 'Bitte wählen Sie ein gültiges Datum ab heute.');
    }
    const validSlots = getReservationSlotsForDate(data.date);
    if (!data.time || !validSlots.includes(data.time)) {
      return showResFeedback(feedback, 'error', 'Bitte wählen Sie eine gültige Uhrzeit innerhalb unserer Öffnungszeiten.');
    }

    const message = buildReservationWhatsAppMessage(data);

    if (isWhatsAppConfigured()) {
      const waUrl = buildWhatsAppUrl(message);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      showResFeedback(
        feedback,
        'info',
        'WhatsApp wurde mit Ihrer Reservierungsanfrage geöffnet. <strong>Die Reservierung ist erst nach Bestätigung durch unser Team gültig.</strong>'
      );
    } else {
      const mailUrl = buildMailtoFallbackUrl('Tischreservierung – Tatsu Sushi & More', message);
      feedback.className = 'rounded-xl p-4 text-xs sm:text-sm bg-tatsu-cream border border-tatsu-gold/50 text-tatsu-charcoal space-y-3';
      feedback.innerHTML = `
        <p class="font-semibold text-tatsu-burgundy">WhatsApp-Nummer noch nicht aktiviert</p>
        <p class="text-tatsu-charcoal/80">Sobald unsere offizielle WhatsApp-Nummer hinterlegt ist, startet der Chat automatisch. Bis dahin senden Sie Ihre Anfrage gerne direkt per E-Mail oder kopieren Sie den Text:</p>
        <div class="flex flex-wrap gap-2">
          <a href="${mailUrl}" class="inline-flex items-center justify-center px-4 py-2 rounded-full bg-tatsu-charcoal hover:bg-tatsu-red text-white text-xs font-semibold transition-colors">
            Per E-Mail anfragen
          </a>
          <button type="button" id="res-copy-msg-btn" class="inline-flex items-center justify-center px-4 py-2 rounded-full border border-tatsu-charcoal/30 hover:border-tatsu-red text-xs font-semibold transition-colors">
            Anfrage kopieren
          </button>
        </div>
      `;
      feedback.classList.remove('hidden');

      document.getElementById('res-copy-msg-btn')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(message);
          showToast('Reservierungsanfrage kopiert');
        } catch {
          showToast('Kopieren fehlgeschlagen', 'error');
        }
      });
    }
  });
}

function showResFeedback(el, type, html) {
  el.className =
    type === 'error'
      ? 'rounded-xl p-4 text-xs sm:text-sm bg-red-50 border border-red-200 text-red-800'
      : 'rounded-xl p-4 text-xs sm:text-sm bg-tatsu-cream border border-tatsu-gold/40 text-tatsu-charcoal';
  el.innerHTML = html;
  el.classList.remove('hidden');
}
