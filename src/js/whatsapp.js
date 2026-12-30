import { restaurantConfig } from '../config/restaurant.js';
import { formatEUR } from './formatters.js';

export function getSanitizedWhatsAppNumber() {
  return (restaurantConfig.whatsappNumber || '').replace(/[^\d]/g, '');
}

export function isWhatsAppConfigured() {
  return getSanitizedWhatsAppNumber().length >= 8;
}

export function buildOrderWhatsAppMessage(cartItems, totalAmount, customer) {
  const itemLines = cartItems.map((item) => {
    const variantSuffix = item.variantLabel ? ` (${item.variantLabel})` : '';
    const lineTotal = formatEUR(item.unitPrice * item.quantity);
    const noteLine = item.note ? `\n   Hinweis: ${item.note}` : '';
    return `${item.quantity}x ${item.name}${variantSuffix} – ${lineTotal}${noteLine}`;
  });

  const lines = [
    'Hallo Tatsu Sushi & More,',
    'ich möchte gerne folgende Bestellung aufgeben:',
    '',
    'BESTELLUNG:',
    ...itemLines,
    '',
    `Gesamtbetrag: ${formatEUR(totalAmount)}`,
    '',
    `Name: ${customer.name}`,
    `Telefon: ${customer.phone}`,
    `Bestellart: ${customer.orderType}`,
  ];

  if (customer.orderType === 'Lieferung' && customer.address) {
    lines.push(`Adresse: ${customer.address}`);
  }

  lines.push(`Wunschzeit: ${customer.desiredTime}`);
  if (customer.notes) {
    lines.push(`Anmerkungen: ${customer.notes}`);
  }
  lines.push('', 'Vielen Dank!');

  return lines.join('\n');
}

export function buildReservationWhatsAppMessage(data) {
  const [y, m, d] = (data.date || '').split('-');
  const formattedDate = y && m && d ? `${d}.${m}.${y}` : data.date;

  const lines = [
    'Hallo Tatsu Sushi & More,',
    'ich möchte gerne einen Tisch reservieren.',
    '',
    `Name: ${data.name}`,
    `Telefon: ${data.phone}`,
    `Datum: ${formattedDate}`,
    `Uhrzeit: ${data.time} Uhr`,
    `Personen: ${data.guests}`,
  ];

  if (data.notes) {
    lines.push(`Besondere Wünsche: ${data.notes}`);
  }

  lines.push('', 'Bitte bestätigen Sie meine Reservierungsanfrage.', 'Vielen Dank!');
  return lines.join('\n');
}

export function buildWhatsAppUrl(message) {
  const num = getSanitizedWhatsAppNumber();
  if (!num) return null;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoFallbackUrl(subject, message) {
  return `mailto:${restaurantConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}
