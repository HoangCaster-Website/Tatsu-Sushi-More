export const restaurantConfig = {
  name: "Tatsu Sushi & More",
  tagline: "Japanische Genussmomente im Herzen Münchens",
  address: {
    street: "Westendstr. 148",
    postalCode: "80339",
    city: "München",
    country: "Deutschland",
    full: "Westendstr. 148, 80339 München, Deutschland",
  },
  email: "tatsusushimore@gmail.com",
  // Zentrale WhatsApp-Konfiguration: internationale Nummer ohne "+" oder Leerzeichen eintragen, z. B. "49891234567"
  whatsappNumber: "",
  timezone: "Europe/Berlin",
  allowPickup: true,
  allowDelivery: false, // Erst aktivieren, sobald Liefergebiet & Liefergebühr bestätigt sind
  reservationEnabled: true,
  orderEnabled: true,
  reservationLastSeatingMinutesBeforeClose: 30,
  reservationSlotIntervalMinutes: 15,
  openingHoursText: {
    weekday: "Montag – Freitag: 11:00–14:30 & 17:00–22:00 Uhr",
    weekend: "Samstag – Sonntag: 17:00–22:00 Uhr",
    weekdayShort: "Mo–Fr: 11:00–14:30 & 17:00–22:00 Uhr",
    weekendShort: "Sa–So: 17:00–22:00 Uhr",
  },
  openingHours: {
    weekday: [
      { open: "11:00", close: "14:30" },
      { open: "17:00", close: "22:00" },
    ],
    weekend: [
      { open: "17:00", close: "22:00" },
    ],
  },
  businessLunchHours: {
    days: [1, 2, 3, 4, 5], // 1 = Montag ... 5 = Freitag
    start: "11:00",
    end: "14:00",
    label: "Mo–Fr · 11:00–14:00 Uhr",
    unavailableNotice: "Nur werktags von 11:00 bis 14:00 Uhr bestellbar",
  },
  social: {
    facebook: "https://www.facebook.com/share/1E1t9NwES2/?mibextid=wwXIfr",
    instagram: "https://www.instagram.com/tatsusushimore",
    googleMaps: "https://maps.app.goo.gl/ELSYmd6kctbZZr7b7",
    googleMapsEmbed:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2662.5684175699116!2d11.529907999999999!3d48.1378458!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x479dd93c288df1d1%3A0x25f098970a6b3328!2sTatsu%20Sushi%20%26%20More!5e0!3m2!1sde!2sde!4v1798550728645!5m2!1sde!2sde",
  },
  pdfMenuPath: "./assets/menu/tatsu-speisekarte.pdf",
};
