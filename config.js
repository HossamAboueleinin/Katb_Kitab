/* ─────────────────────────────────────────────────────────────
   EDIT THIS FILE with your own details. Everything on the site
   (names, date, venue, directions, calendar) comes from here.
   ───────────────────────────────────────────────────────────── */
window.CONFIG = {
  groom: { en: 'Hossam', ar: 'حسام' },
  bride: { en: 'Sujude', ar: 'سجود' },

  // Hand-lettered Arabic names (gold Diwani calligraphy). Set to '' to use the typed Arabic names instead.
  calligraphy: 'assets/names-diwani.webp',

  // Event date & time, in the venue's local time
  date: '2027-05-09',          // YYYY-MM-DD
  time: '14:00',               // 24h HH:MM
  utcOffset: '-04:00',         // venue's UTC offset on that date (e.g. -04:00 Toronto in summer, -05:00 in winter, +08:00 Malaysia)
  timeLabel: '2:00 PM',        // how the time is shown on the card
  durationHours: 3,            // used for calendar invites

  venue: {
    name: 'Cambridge Islamic Centre',
    address: '64 Winston Blvd, Cambridge, ON N3C 1L6',
    mapsQuery: 'Cambridge Islamic Centre, 64 Winston Blvd, Cambridge, ON N3C 1L6, Canada', // what to search for in the maps app
  },

  rsvpBy: 'April 18, 2027',
  maxGuests: 6,                // max party size someone can RSVP for

  // Paste your Google Apps Script Web App URL here (see README.md).
  // Leave empty to test the site without saving responses.
  sheetUrl: 'https://script.google.com/macros/s/AKfycbyVqC4bQT3v4_rfWGuJNSmBy35lFlcm9PpSR7CxJGQW2BiswtLQpPz_yrUyzTV1YoxR/exec',
};
