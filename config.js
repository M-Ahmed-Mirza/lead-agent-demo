/**
 * The only file you edit to point the site at your backend and brand the landing page.
 * Leave API_URL empty to run in preview mode (scripted replies, no emails sent).
 */
window.DEMO_CONFIG = {
  // Apps Script web app URL (Deploy → Web app → copy the URL ending in /exec)
  API_URL: 'https://script.google.com/macros/s/AKfycbyXhsPmayYcPpRZm9XG4PHv3_wMEWzC-JO7TWvD0MrsaqKFYEvXG4oO779V9CFkrQnn/exec',

  // Personalised demos for warm prospects: agency.html?k=acme uses that deployment instead.
  // Each value is the /exec URL of that prospect's copied Sheet + script.
  DEMOS: {
    // acme: 'https://script.google.com/macros/s/XXXX/exec'
  },

  // Landing page (index.html): your service, not the fictional agency
  SERVICE_NAME: 'Instant Lead Agent',
  FOUNDER_NAME: 'Muhammad Ahmed',
  FOUNDER_BIO: 'I\'m an AI engineer with 3 years of experience building AI agents, copilots and chatbots, most recently in healthcare, where answers have to be accurate and safe. I started in data engineering, building data pipelines, APIs and Power BI dashboards end to end, so every lead lands somewhere your team can actually use it.',
  // Your own 15-min call link. Until it's set, "Book a call" buttons open an email to CONTACT_EMAIL.
  CALL_BOOKING_URL: '',
  CONTACT_EMAIL: 'contact.ahmed.ai@gmail.com',

  // YouTube (unlisted) or Loom embed URL, e.g. https://www.youtube.com/embed/VIDEO_ID
  VIDEO_EMBED_URL: '',

  // Founding (first 3): $750 + $149/mo. Standard later: $1,500 + $197/mo.
  OFFER_LINE: 'Founding-client offer for the first 3 agencies: $750 setup + $149/month (standard $1,500 + $197/month).',
  INCLUDED: [
    'Instant replies to every website and portal lead, by email and chat',
    'Qualifies buy/sell, area, budget, timeline and pre-approval',
    'Hands over your booking link when the lead is ready',
    'Hot-lead alert to your agent with a one-paragraph summary',
    'Every lead logged to a Google Sheet you own',
    'Fair Housing guardrails and instant opt-out on "stop"'
  ]
};
