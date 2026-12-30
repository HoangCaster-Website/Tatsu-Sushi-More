import { restaurantConfig } from '../config/restaurant.js';

const WEEKDAY_MAP = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 0,
};

const WEEKDAY_DE = {
  0: 'Sonntag',
  1: 'Montag',
  2: 'Dienstag',
  3: 'Mittwoch',
  4: 'Donnerstag',
  5: 'Freitag',
  6: 'Samstag',
};

function parseTimeToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function getBerlinNow(referenceDate = new Date()) {
  const tz = restaurantConfig.timezone;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(referenceDate);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = Number(map.hour) === 24 ? 0 : Number(map.hour);
  const minute = Number(map.minute);
  const dayOfWeek = WEEKDAY_MAP[map.weekday] ?? 0;

  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    dateISO: `${map.year}-${map.month}-${map.day}`,
    dayOfWeek,
    weekdayNameDE: WEEKDAY_DE[dayOfWeek],
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
    timeString: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  };
}

export function getBusinessLunchStatus(referenceDate = new Date()) {
  const now = getBerlinNow(referenceDate);
  const { days, start, end, label, unavailableNotice } = restaurantConfig.businessLunchHours;
  const startMin = parseTimeToMinutes(start);
  const endMin = parseTimeToMinutes(end);

  const isWeekday = days.includes(now.dayOfWeek);
  const isWithinTime = now.totalMinutes >= startMin && now.totalMinutes < endMin;
  const isAvailable = isWeekday && isWithinTime;

  return {
    isAvailable,
    berlinTime: now.timeString,
    weekdayNameDE: now.weekdayNameDE,
    label,
    statusMessage: isAvailable
      ? `Aktuell bestellbar (München: ${now.weekdayNameDE}, ${now.timeString} Uhr · ${label}).`
      : `${unavailableNotice}. Aktuelle Ortszeit München: ${now.weekdayNameDE}, ${now.timeString} Uhr.`,
  };
}

export function getReservationSlotsForDate(dateISO, referenceDate = new Date()) {
  if (!dateISO) return [];
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return [];

  // Determine day of week for the selected calendar date (noon UTC avoids DST edge cases)
  const dow = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
  const isWeekend = dow === 0 || dow === 6;
  const ranges = isWeekend
    ? restaurantConfig.openingHours.weekend
    : restaurantConfig.openingHours.weekday;

  const now = getBerlinNow(referenceDate);
  const isToday = dateISO === now.dateISO;
  const cutoff = restaurantConfig.reservationLastSeatingMinutesBeforeClose || 30;
  const step = restaurantConfig.reservationSlotIntervalMinutes || 15;

  const slots = [];
  for (const range of ranges) {
    const openMin = parseTimeToMinutes(range.open);
    const lastMin = parseTimeToMinutes(range.close) - cutoff;
    for (let t = openMin; t <= lastMin; t += step) {
      if (isToday && t <= now.totalMinutes + 15) continue;
      const hh = String(Math.floor(t / 60)).padStart(2, '0');
      const mm = String(t % 60).padStart(2, '0');
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}
