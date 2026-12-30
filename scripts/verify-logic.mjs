import assert from 'node:assert/strict';
import { getBusinessLunchStatus, getReservationSlotsForDate } from '../src/js/businessLunch.js';
import { buildOrderWhatsAppMessage, buildReservationWhatsAppMessage, isWhatsAppConfigured } from '../src/js/whatsapp.js';

// 1. Business Lunch CET (Winter: UTC+1) - Wednesday 12:30 Berlin = 11:30 UTC
const cetInside = getBusinessLunchStatus(new Date('2026-01-14T11:30:00Z'));
assert.equal(cetInside.isAvailable, true, 'CET Wed 12:30 Berlin should be available');

// 2. Business Lunch CET (Winter: UTC+1) - Wednesday 14:05 Berlin = 13:05 UTC
const cetOutside = getBusinessLunchStatus(new Date('2026-01-14T13:05:00Z'));
assert.equal(cetOutside.isAvailable, false, 'CET Wed 14:05 Berlin should NOT be available');

// 3. Business Lunch CEST (Summer: UTC+2) - Friday 11:15 Berlin = 09:15 UTC
const cestInside = getBusinessLunchStatus(new Date('2026-07-17T09:15:00Z'));
assert.equal(cestInside.isAvailable, true, 'CEST Fri 11:15 Berlin should be available');

// 4. Business Lunch Weekend - Saturday 12:30 Berlin = 10:30 UTC (Summer)
const weekendOutside = getBusinessLunchStatus(new Date('2026-07-18T10:30:00Z'));
assert.equal(weekendOutside.isAvailable, false, 'Saturday 12:30 Berlin should NOT be available');

// 5. Reservation Slots: Weekday vs Weekend
const weekdaySlots = getReservationSlotsForDate('2026-12-30', new Date('2026-12-29T10:00:00Z'));
assert.ok(weekdaySlots.includes('11:00'), 'Weekday should include 11:00');
assert.ok(weekdaySlots.includes('14:00'), 'Weekday should include 14:00 (30m before 14:30)');
assert.ok(!weekdaySlots.includes('15:00'), 'Weekday should exclude 15:00 break');
assert.ok(weekdaySlots.includes('17:00') && weekdaySlots.includes('21:30'), 'Weekday evening 17:00-21:30');

const weekendSlots = getReservationSlotsForDate('2027-01-02', new Date('2026-12-29T10:00:00Z'));
assert.ok(!weekendSlots.includes('12:00'), 'Weekend should exclude lunch hours');
assert.ok(weekendSlots.includes('17:00') && weekendSlots.includes('21:30'), 'Weekend evening 17:00-21:30');

// 6. WhatsApp Guard & Templates
assert.equal(isWhatsAppConfigured(), false, 'WhatsApp should be unconfigured by default');

const orderMsg = buildOrderWhatsAppMessage(
  [
    { name: 'Tiger Roll', variantLabel: '', unitPrice: 14.9, quantity: 2, note: '' },
    { name: 'Tatsu Ramen (scharf)', variantLabel: 'Tofu', unitPrice: 13.5, quantity: 1, note: '' },
  ],
  43.3,
  {
    name: 'Max Mustermann',
    phone: '+49 170 1234567',
    orderType: 'Abholung',
    desiredTime: '18:30 Uhr',
    notes: 'Bitte mit Stäbchen',
  }
);
assert.ok(orderMsg.includes('2x Tiger Roll – 29,80'), 'Order message should format 2x Tiger Roll');
assert.ok(orderMsg.includes('1x Tatsu Ramen (scharf) (Tofu) – 13,50'), 'Order message should include variant');
assert.ok(orderMsg.includes('Gesamtbetrag: 43,30'), 'Order message should include exact German total');

const resMsg = buildReservationWhatsAppMessage({
  name: 'Max Mustermann',
  phone: '+49 170 1234567',
  date: '2026-12-30',
  time: '19:00',
  guests: '4',
  notes: 'Fensterplatz',
});
assert.ok(resMsg.includes('Datum: 30.12.2026'), 'Reservation date should be DD.MM.YYYY');
assert.ok(resMsg.includes('Bitte bestätigen Sie meine Reservierungsanfrage.'), 'Reservation confirmation line present');

console.log('All business logic assertions PASSED (CET/CEST Business Lunch, Reservation Slots, WhatsApp Templates).');
