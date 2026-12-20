/**
 * Talks to the Apps Script backend. With no API_URL it falls back to a scripted
 * preview brain so every screen can be clicked through before deployment.
 */
(function () {
  const cfg = window.DEMO_CONFIG || {};

  function apiUrl() {
    const k = new URLSearchParams(location.search).get('k');
    if (k && cfg.DEMOS && cfg.DEMOS[k]) return cfg.DEMOS[k];
    return cfg.API_URL || '';
  }

  async function request(method, params, body, timeoutMs = 45000) {
    const url = apiUrl();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      const res = await fetch(url + qs, {
        method,
        redirect: 'follow',
        signal: ctrl.signal,
        // text/plain keeps this a "simple" request, so Apps Script needs no CORS preflight
        headers: body ? { 'Content-Type': 'text/plain;charset=utf-8' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Request failed.');
      return data;
    } catch (err) {
      if (err.name === 'AbortError') throw new Error('The agent took too long to answer. Please try again.');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------------- Preview mode ---------------- */

  const MOCK_CONFIG = {
    agency_name: 'Sunbelt Nest Realty',
    metro: 'Tampa Bay, FL',
    tagline: 'Find your place in Tampa Bay',
    assistant_name: 'Sunny',
    agents: [
      { name: 'Maya Torres', role: 'Buyer specialist · South Tampa & Westchase' },
      { name: 'Jordan Blake', role: 'Listing specialist · St. Pete & Brandon' }
    ],
    office_hours: 'Mon–Sat 9am–6pm ET',
    booking_link: 'https://cal.com/your-handle/showing',
    demo_label: 'Demo agency. Not a real brokerage.',
    listings: [
      { id: 'SN-101', title: 'Restored 1920s bungalow', area: 'Seminole Heights', price: 485000, beds: 3, baths: 2, sqft: 1620, type: 'Single-family', highlights: 'Wide front porch, original oak floors, detached studio, mature oak trees' },
      { id: 'SN-102', title: 'High-floor bay-view condo', area: 'Downtown / Channel District', price: 389000, beds: 2, baths: 2, sqft: 1140, type: 'Condo', highlights: '14th floor bay views, pool and gym, short walk to the Riverwalk' },
      { id: 'SN-103', title: 'Spacious 4-bed with lanai', area: 'Brandon', price: 435000, beds: 4, baths: 2.5, sqft: 2310, type: 'Single-family', highlights: 'Updated kitchen, screened lanai, fenced yard, 2-car garage' },
      { id: 'SN-104', title: 'End-unit townhome', area: 'Westchase', price: 515000, beds: 3, baths: 2.5, sqft: 1880, type: 'Townhome', highlights: 'End unit, community pool, quiet cul-de-sac, new roof 2024' },
      { id: 'SN-105', title: 'Canal-front home with dock', area: 'St. Petersburg (Northeast)', price: 1150000, beds: 4, baths: 3, sqft: 2750, type: 'Single-family', highlights: 'Private dock, open plan, impact windows, sunset views' },
      { id: 'SN-106', title: 'Move-in-ready starter home', area: 'Riverview', price: 329000, beds: 3, baths: 2, sqft: 1450, type: 'Single-family', highlights: 'Built 2019, low HOA, energy-efficient, move-in ready' }
    ]
  };

  const mockState = {};
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const money = (n) => '$' + Number(n).toLocaleString('en-US');

  function mockBrain(session, text) {
    const c = MOCK_CONFIG;
    const st = (mockState[session] = mockState[session] || { lead: {}, booked: false, turns: 0 });
    const t = text.toLowerCase();
    const lead = st.lead;
    st.turns++;

    if (/\bunsubscribe\b|^\s*(stop|quit|end)\s*[.!]*\s*$/.test(t)) {
      return { reply: 'Done. You\'re unsubscribed and we won\'t message you again.', stopped: true, lead: { ...lead, status: 'opted_out' } };
    }
    if (/(safe|crime|dangerous).{0,40}(neighbou?rhood|area)|(neighbou?rhood|area).{0,40}(safe|crime)|families like (me|mine|us)|who lives|demographic|religio|ethnic/.test(t)) {
      return {
        reply: `That's a question I'll leave to ${c.agents[0].name}, who can point you to public resources so you can research any area yourself. I've flagged it for them. Meanwhile, what price range and timing are you working with?`,
        handoff: true, lead: { ...lead, status: 'handoff' }
      };
    }

    // Learn fields
    if (/\bsell|selling|list my\b/.test(t)) lead.intent = 'sell';
    else if (/\binvest|rental\b/.test(t)) lead.intent = 'invest';
    else if (/\bbuy|buying|looking for|looking to|searching\b/.test(t)) lead.intent = lead.intent || 'buy';
    const areas = ['Seminole Heights', 'Downtown', 'Channel District', 'Brandon', 'Westchase', 'St. Pete', 'St. Petersburg', 'Riverview', 'South Tampa', 'Tampa'];
    const a = areas.find((x) => t.includes(x.toLowerCase()));
    if (a) lead.area = a;
    const b = t.match(/\$?\s?(\d{3})\s?k\b|\$\s?(\d{3}),?(\d{3})|\b(\d{3}),(\d{3})\b|(\d(?:\.\d+)?)\s?(m|million)\b/);
    if (b) lead.budget = b[1] ? `$${b[1]}k` : b[6] ? `$${b[6]}M` : `$${(b[2] || b[4])}k`;
    const tl = t.match(/(asap|this month|next month|this weekend|within (a|one|two|three|\d+) (weeks?|months?)|in (\d+|a few|a couple of) (weeks?|months?)|\d+\s?(months?|weeks?)|next year)/);
    if (tl) lead.timeline = tl[0];
    if (/pre-?approved|preapproved/.test(t)) lead.pre_approved = /not pre|no pre/.test(t) ? 'no' : 'yes';
    if (/\bcash\b/.test(t)) lead.pre_approved = 'cash';

    const soon = /asap|this|next month|weekend|week|\b[1-3]\s?(months?|weeks?)|one month|a month|two months|three months/.test(lead.timeline || '');
    const ready = lead.intent === 'sell' ? lead.area && lead.timeline : lead.area && lead.budget && lead.timeline;
    const hot = !!(ready && soon && (lead.pre_approved === 'yes' || lead.pre_approved === 'cash' || lead.intent === 'sell')) || /see (it|the|this)|showing|tour|book/.test(t);
    lead.status = hot ? 'hot' : lead.status === 'handoff' ? 'handoff' : 'qualifying';

    let reply;
    if (/real person|human|\bbot\b|\bai\b|robot/.test(t)) {
      reply = `I'm ${c.agency_name}'s AI assistant. ${c.agents[0].name} and ${c.agents[1].name} are real people, and I can get either of them for you. Are you thinking about buying or selling?`;
    } else if (/worth|value|valuation|apprais/.test(t)) {
      lead.intent = 'sell';
      reply = `${c.agents[1].name} can do a free, no-pressure price review using recent sales near you. I won't guess a number here. Which area is the home in, and when are you hoping to move?`;
    } else {
      const listing = c.listings.find((l) => {
        const words = l.title.toLowerCase().split(/[\s-]+/).filter((w) => w.length > 4);
        return words.some((w) => t.includes(w)) || t.includes(l.area.toLowerCase().split(' ')[0]);
      });
      const asks = [];
      if (!lead.intent) asks.push('Are you looking to buy or sell?');
      else {
        if (!lead.area) asks.push('Which part of Tampa Bay are you focused on?');
        if (!lead.budget && lead.intent !== 'sell') asks.push('What price range are you working with?');
        if (!lead.timeline) asks.push('When are you hoping to move?');
        if (lead.intent !== 'sell' && lead.budget && lead.pre_approved === undefined) asks.push('Are you pre-approved yet, or paying cash?');
      }
      const opener = listing && /available|price|how much|cost|tell me|still/.test(t)
        ? `Yes, the ${listing.title.toLowerCase()} in ${listing.area} is still available at ${money(listing.price)}: ${listing.beds} bed, ${listing.baths} bath, ${listing.sqft.toLocaleString()} sq ft. `
        : st.turns === 1 ? 'Happy to help! ' : 'Got it, thanks. ';
      reply = opener + asks.slice(0, 2).join(' ');
      if (!asks.length) {
        const match = c.listings.find((l) => lead.area && l.area.toLowerCase().includes(lead.area.toLowerCase().split(' ')[0]));
        reply = match
          ? `Perfect, that timing works. Our ${match.title.toLowerCase()} in ${match.area} at ${money(match.price)} looks like a strong fit.`
          : 'Perfect, that gives us plenty to work with.';
      }
    }

    let booking = '';
    if ((ready || hot) && !st.booked) {
      st.booked = true;
      booking = c.booking_link;
      reply += ` You can grab a time with ${c.agents[0].name.split(' ')[0]} here: ${c.booking_link}`;
    }
    return { reply: reply.trim(), hot, booking, lead: { ...lead } };
  }

  const cfgKey = () => 'demo_cfg_v1:' + apiUrl();

  window.DemoAPI = {
    isLive: () => !!apiUrl(),

    /** Built-in agency data, identical to a fresh Sheet's seed data. */
    defaults: () => JSON.parse(JSON.stringify(MOCK_CONFIG)),

    cachedConfig() {
      if (!apiUrl()) return null;
      try { return JSON.parse(localStorage.getItem(cfgKey()) || 'null'); } catch (_) { return null; }
    },

    saveConfig(c) {
      try { localStorage.setItem(cfgKey(), JSON.stringify(c)); } catch (_) {}
    },

    async config() {
      if (!apiUrl()) return { ...MOCK_CONFIG, preview: true };
      try {
        const data = await request('GET', { action: 'config' });
        return data.config;
      } catch (err) {
        console.warn('Config failed, using preview data', err);
        return { ...MOCK_CONFIG, preview: true, error: true };
      }
    },

    async lead(payload) {
      if (!apiUrl()) {
        const started = performance.now();
        await wait(2600 + Math.random() * 1500);
        return { ok: true, preview: true, seconds: Math.round((performance.now() - started) / 100) / 10 };
      }
      return request('POST', null, { action: 'lead', ...payload }, 60000);
    },

    async chat(session, message) {
      if (!apiUrl()) {
        const started = performance.now();
        await wait(900 + Math.random() * 900);
        const r = mockBrain(session, message);
        return { ok: true, preview: true, seconds: Math.round((performance.now() - started) / 100) / 10, ...r };
      }
      return request('POST', null, { action: 'chat', session, message });
    }
  };
})();
