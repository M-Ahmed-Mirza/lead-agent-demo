(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const API = window.DemoAPI;
  const money = (n) => '$' + Number(n).toLocaleString('en-US');
  const STORE = 'sn_chat_v1' + (new URLSearchParams(location.search).get('k') || '');

  let C = null; // agency config from the API (or preview data)

  /* =============== Site =============== */

  /**
   * Apps Script takes 3-6s to answer, so paint at once from the last config seen (or the built-in
   * defaults), then swap in the live Sheet data when it arrives. Personalised demos (?k=) never
   * flash the default agency: they wait for their own config.
   */
  async function init() {
    const personalised = !!new URLSearchParams(location.search).get('k');
    const quick = API.cachedConfig() || (personalised || !API.isLive() ? null : API.defaults());
    if (quick) start(quick);
    else renderSkeleton();

    const fresh = await API.config();
    if (fresh.error && C) return; // live call failed: keep what's on screen
    if (!fresh.preview) API.saveConfig(fresh);
    if (!C) start(fresh);
    else if (JSON.stringify(fresh) !== JSON.stringify(C)) { C = fresh; renderSite(); }
  }

  function start(config) {
    C = config;
    renderSite();
    restoreChat();
    if (!sessionStorage.getItem('sn_teaser_done') && !state.messages.some((m) => m.type === 'user')) {
      setTimeout(() => { if ($('#chat').hidden) $('#teaser').hidden = false; }, 2500);
    }
  }

  function renderSite() {
    applyBrand();
    renderListings();
    renderTeam();
  }

  function applyBrand() {
    const short = C.agency_name.replace(/\s+(Realty|Real Estate|Properties|Group|Homes)$/i, '');
    document.title = C.agency_name + ' · ' + C.demo_label;
    $$('[data-agency]').forEach((el) => (el.textContent = short));
    $$('[data-agency-full]').forEach((el) => (el.textContent = C.agency_name));
    $$('[data-metro]').forEach((el) => (el.textContent = C.metro));
    $$('[data-assistant]').forEach((el) => (el.textContent = C.assistant_name));
    $$('[data-assistant-initial]').forEach((el) => (el.textContent = C.assistant_name[0]));
    $$('[data-demo-label]').forEach((el) => (el.textContent = C.demo_label));
    $$('[data-agent1-first]').forEach((el) => (el.textContent = C.agents[0].name.split(' ')[0]));
    $('#demoLabel').textContent = C.demo_label;
    $('#tagline').textContent = C.tagline || ('Find your place in ' + C.metro.split(',')[0]);
    $('#officeHours').textContent = C.office_hours;
    $('#chat').setAttribute('aria-label', 'Chat with ' + C.agency_name);

    const k = new URLSearchParams(location.search).get('k');
    if (k) $('#backLink').href = 'index.html?k=' + encodeURIComponent(k);

    const areas = [...new Set(C.listings.map((l) => l.area))];
    const sel = $('#areaSelect');
    while (sel.options.length > 1) sel.remove(1); // safe to re-run when live config arrives
    areas.forEach((a) => { const o = document.createElement('option'); o.textContent = a; sel.appendChild(o); });
  }

  function renderSkeleton() {
    $('#listingGrid').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  }

  function renderListings() {
    const grid = $('#listingGrid');
    grid.innerHTML = '';
    C.listings.forEach((l, i) => {
      const card = document.createElement('article');
      card.className = 'listing';
      const art = document.createElement('div');
      art.className = 'listing-art';
      if (l.image_url) {
        const img = document.createElement('img');
        img.src = l.image_url; img.alt = l.title; img.loading = 'lazy';
        img.onerror = () => { art.innerHTML = listingArt(l.type, i, l.title) + art.innerHTML.replace(/<img[^>]*>/, ''); };
        art.appendChild(img);
      } else {
        art.innerHTML = listingArt(l.type, i, l.title);
      }
      const tag = document.createElement('span'); tag.className = 'listing-tag'; tag.textContent = l.type;
      const price = document.createElement('span'); price.className = 'listing-price'; price.textContent = money(l.price);
      art.append(tag, price);

      const body = document.createElement('div');
      body.className = 'listing-body';
      body.innerHTML = `
        <h3 class="listing-title"></h3>
        <div class="listing-area"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span></span></div>
        <div class="listing-specs"><span><b>${l.beds}</b> bd</span><span><b>${l.baths}</b> ba</span><span><b>${Number(l.sqft).toLocaleString()}</b> sq ft</span></div>
        <p class="listing-hl"></p>
        <button class="ask-btn" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/></svg>Ask about this home</button>`;
      $('.listing-title', body).textContent = l.title;
      $('.listing-area span', body).textContent = l.area;
      $('.listing-hl', body).textContent = l.highlights;
      $('.ask-btn', body).addEventListener('click', () => openChat(`Hi! Is the ${l.title.toLowerCase()} in ${l.area} still available?`));
      card.append(art, body);
      grid.appendChild(card);
    });
  }

  function renderTeam() {
    const grid = $('#teamGrid');
    const colors = ['linear-gradient(135deg,#1B5E5C,#0F3D3E)', 'linear-gradient(135deg,#F2A65A,#D9653B)'];
    grid.innerHTML = '';
    C.agents.forEach((a, i) => {
      const el = document.createElement('article');
      el.className = 'agent-card';
      el.innerHTML = '<div class="agent-photo"></div><div><h3></h3><p></p><button type="button"></button></div>';
      $('.agent-photo', el).style.background = colors[i % 2];
      $('.agent-photo', el).textContent = a.name.split(' ').map((w) => w[0]).join('');
      $('h3', el).textContent = a.name;
      $('p', el).textContent = a.role;
      $('button', el).textContent = 'Ask for ' + a.name.split(' ')[0];
      $('button', el).addEventListener('click', () => openChat(`Can I talk to ${a.name}?`));
      grid.appendChild(el);
    });
  }

  /** Illustrated listing "photos": sunset sky + building by property type. */
  function listingArt(type, i, title) {
    const skies = [['#FAD7B4', '#F3A977'], ['#CDE7E4', '#8CC2BE'], ['#F9E1C8', '#E9B48C'], ['#D9E6F2', '#A9C3DD'], ['#FBD3C2', '#E99A80'], ['#E3EBD8', '#B8CBA0']];
    const [s1, s2] = skies[i % skies.length];
    const id = 'g' + i;
    const t = String(type + ' ' + title).toLowerCase();
    let building;
    if (/condo|tower|apartment/.test(t)) {
      let win = '';
      for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) win += `<rect x="${172 + c * 18}" y="${54 + r * 18}" width="10" height="10" rx="1.5" fill="${(r + c + i) % 3 ? '#FFF6E8' : '#F2A65A'}" opacity=".9"/>`;
      building = `<rect x="160" y="40" width="84" height="150" rx="4" fill="#0F3D3E"/>${win}<rect x="250" y="96" width="56" height="94" rx="3" fill="#1B5E5C"/><rect x="104" y="110" width="50" height="80" rx="3" fill="#2A6F6C"/>`;
    } else if (/town/.test(t)) {
      building = [0, 1, 2].map((n) => {
        const x = 110 + n * 62, col = ['#0F3D3E', '#1B5E5C', '#2A6F6C'][n];
        return `<path d="M${x} 110 l31 -28 l31 28 v80 h-62z" fill="${col}"/><rect x="${x + 22}" y="150" width="18" height="40" rx="2" fill="#D9653B"/><rect x="${x + 10}" y="118" width="14" height="14" rx="2" fill="#FFF6E8"/><rect x="${x + 38}" y="118" width="14" height="14" rx="2" fill="#FFF6E8"/>`;
      }).join('');
    } else if (/canal|water|dock/.test(t)) {
      building = `<path d="M120 120 l70 -50 l70 50 v56 h-140z" fill="#0F3D3E"/><rect x="140" y="130" width="40" height="26" rx="2" fill="#FFF6E8"/><rect x="200" y="130" width="40" height="26" rx="2" fill="#FFF6E8"/><rect x="100" y="176" width="200" height="6" fill="#7A5A44"/><rect x="250" y="170" width="70" height="5" fill="#7A5A44"/>
        <path d="M0 192 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V220 H0z" fill="#5FA8B5" opacity=".85"/>`;
    } else {
      building = `<path d="M110 118 l90 -64 l90 64 z" fill="#D9653B"/><rect x="124" y="116" width="152" height="74" fill="#0F3D3E"/><rect x="186" y="146" width="28" height="44" rx="2" fill="#F2A65A"/><rect x="140" y="130" width="30" height="24" rx="2" fill="#FFF6E8"/><rect x="230" y="130" width="30" height="24" rx="2" fill="#FFF6E8"/><rect x="118" y="186" width="164" height="6" fill="#0B2E2F"/>`;
    }
    const palm = `<g stroke="#0F3D3E" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".8"><path d="M330 192 C328 160 332 130 340 104"/><path d="M340 104 c-20 -4 -36 4 -46 16 M340 104 c18 -8 34 -6 48 6 M340 104 c-6 -16 -22 -24 -38 -24 M340 104 c10 -14 26 -20 42 -16"/></g>`;
    return `<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of ${escapeAttr(title)}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs>
      <rect width="400" height="250" fill="url(#${id})"/>
      <circle cx="${300 - (i % 3) * 60}" cy="70" r="30" fill="#FFF1DC" opacity=".85"/>
      <path d="M0 190 C 90 176 180 186 260 182 S 360 176 400 184 V250 H0Z" fill="#A9C08A" opacity=".55"/>
      ${building}${palm}
      <rect y="190" width="400" height="60" fill="#E8DCC6" opacity=".45"/>
    </svg>`;
  }

  function escapeAttr(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /* Hero search → becomes a chat message */
  $('#searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const mode = fd.get('mode'), area = fd.get('area'), budget = fd.get('budget');
    let msg;
    if (mode === 'sell') msg = `I'm thinking about selling my home${area ? ' in ' + area : ''}. Can you help?`;
    else msg = `I'm looking to buy${area ? ' in ' + area : ' in ' + C.metro.split(',')[0]}${budget ? ', budget ' + budget : ''}. What do you have?`;
    openChat(msg);
  });
  $$('input[name="mode"]').forEach((r) => r.addEventListener('change', () => {
    $('#budgetField').style.display = $('input[name="mode"]:checked').value === 'sell' ? 'none' : '';
  }));

  /* =============== Chat =============== */

  const state = { session: '', messages: [], lead: {}, stopped: false, hotShown: false, busy: false };
  const body = $('#chatBody');
  const input = $('#chatInput');
  const sendBtn = $('#sendBtn');

  function newSession() {
    const rnd = (window.crypto && crypto.getRandomValues)
      ? Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    return 'web_' + rnd;
  }

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch (_) {}
  }

  function restoreChat() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (_) {}
    if (saved && saved.session) Object.assign(state, saved, { busy: false });
    else startFresh(false);
    renderAll();
  }

  function startFresh(render = true) {
    state.session = newSession();
    state.messages = [];
    state.lead = {};
    state.stopped = false;
    state.hotShown = false;
    if (C.preview) state.messages.push({ type: 'sys', kind: 'preview', text: 'Preview mode · scripted replies' });
    state.messages.push({
      type: 'agent',
      text: `Hi! I'm ${C.assistant_name}, ${C.agency_name}'s AI assistant. Looking to buy, sell, or just browsing? Ask me anything about our homes.`,
      at: Date.now()
    });
    save();
    if (render) renderAll();
  }

  function renderAll() {
    body.innerHTML = '<div class="day-sep">Today</div>';
    state.messages.forEach((m) => body.appendChild(renderMessage(m)));
    renderChips();
    renderLead(false);
    setComposer();
    scrollDown();
  }

  function renderMessage(m) {
    if (m.type === 'sys') {
      const el = document.createElement('div');
      el.className = 'sys ' + (m.kind || '');
      el.textContent = m.text;
      return el;
    }
    if (m.type === 'booking') {
      const el = document.createElement('div');
      el.className = 'booking';
      el.innerHTML = `<div class="booking-top"><div class="booking-ic"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></div>
        <div><b></b><small>15-minute intro · pick any open slot</small></div></div><a target="_blank" rel="noopener">Pick a time</a>`;
      $('b', el).textContent = 'Book a showing with ' + C.agents[0].name.split(' ')[0];
      $('a', el).href = safeUrl(m.url);
      return el;
    }
    const row = document.createElement('div');
    row.className = 'msg ' + m.type;
    if (m.type === 'agent') {
      const av = document.createElement('div');
      av.className = 'msg-avatar';
      av.textContent = C.assistant_name[0];
      row.appendChild(av);
    }
    const wrap = document.createElement('div');
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    appendLinkified(bubble, m.text);
    wrap.appendChild(bubble);
    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const time = m.at ? new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
    meta.textContent = time;
    if (m.type === 'agent' && m.seconds) {
      const sp = document.createElement('span');
      sp.className = 'speed';
      sp.textContent = '⚡ replied in ' + m.seconds + 's';
      meta.appendChild(sp);
    }
    wrap.appendChild(meta);
    row.appendChild(wrap);
    return row;
  }

  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : '#'; }

  function appendLinkified(el, text) {
    const parts = String(text).split(/(https?:\/\/[^\s]+[^\s.,;:!?)\]])/g);
    parts.forEach((p, i) => {
      if (i % 2) {
        const a = document.createElement('a');
        a.href = p; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = p.replace(/^https?:\/\//, '');
        el.appendChild(a);
      } else if (p) {
        el.appendChild(document.createTextNode(p));
      }
    });
  }

  function renderChips() {
    const chips = $('#chips');
    chips.innerHTML = '';
    if (state.messages.some((m) => m.type === 'user') || state.stopped) { chips.hidden = true; return; }
    chips.hidden = false;
    const condo = C.listings.find((l) => /condo/i.test(l.type)) || C.listings[0];
    [
      'I\'m looking to buy',
      'What\'s my home worth?',
      condo ? `Is the ${condo.title.toLowerCase()} still available?` : 'What homes do you have?',
      'Are you a real person?'
    ].forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = t;
      b.addEventListener('click', () => send(t));
      chips.appendChild(b);
    });
  }

  const LABELS = { new: 'New', qualifying: 'Qualifying', chatting: 'Qualifying', engaged: 'Qualifying', hot: 'Hot lead', handoff: 'Handoff', opted_out: 'Opted out' };

  function renderLead(animate) {
    const L = state.lead || {};
    let any = false;
    $$('[data-f]').forEach((dd) => {
      const k = dd.dataset.f;
      const v = L[k] ? String(L[k]) : '';
      const nice = k === 'intent' ? v.replace(/^\w/, (c) => c.toUpperCase()) : k === 'pre_approved' ? v.replace(/^\w/, (c) => c.toUpperCase()) : v;
      if (v) any = true;
      if (dd.textContent !== (nice || '—')) {
        dd.textContent = nice || '—';
        dd.classList.toggle('filled', !!v);
        if (animate && v) { dd.classList.remove('filled'); void dd.offsetWidth; dd.classList.add('filled'); }
      }
    });
    const status = L.hot ? 'hot' : (L.status || (any ? 'qualifying' : 'new'));
    const pill = $('#leadStatus');
    pill.className = 'status-pill ' + (status === 'chatting' || status === 'engaged' ? 'qualifying' : status);
    pill.textContent = LABELS[status] || status;
    const lastAgent = [...state.messages].reverse().find((m) => m.type === 'agent' && m.seconds);
    $('#leadSpeed').textContent = lastAgent ? lastAgent.seconds + 's' : '—';
    return any;
  }

  function setComposer() {
    input.disabled = state.stopped;
    input.placeholder = state.stopped ? 'Chat ended. Use ↻ to start over.' : 'Ask about a home, price, or showing…';
    sendBtn.disabled = state.busy || state.stopped || !input.value.trim();
  }

  function scrollDown() { requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; }); }

  function push(m) {
    state.messages.push(m);
    body.appendChild(renderMessage(m));
    save();
    scrollDown();
  }

  async function send(text) {
    text = String(text || '').trim();
    if (!text || state.busy || state.stopped) return;
    state.busy = true;
    input.value = '';
    autoGrow();
    push({ type: 'user', text, at: Date.now() });
    renderChips();
    setComposer();

    const typing = document.createElement('div');
    typing.className = 'msg agent';
    typing.innerHTML = '<div class="msg-avatar"></div><div class="bubble typing" aria-label="Typing"><i></i><i></i><i></i></div>';
    typing.firstChild.textContent = C.assistant_name[0];
    body.appendChild(typing);
    scrollDown();

    try {
      const t0 = performance.now();
      const r = await API.chat(state.session, text);
      const waited = Math.round((performance.now() - t0) / 100) / 10; // what the visitor actually waited
      typing.remove();
      push({ type: 'agent', text: r.reply, seconds: r.capped || r.stopped ? 0 : waited, at: Date.now() });

      if (r.lead) {
        const before = JSON.stringify(state.lead);
        state.lead = Object.assign({}, state.lead, r.lead, { hot: r.hot || r.lead.hot || state.lead.hot });
        const any = renderLead(true);
        if (JSON.stringify(state.lead) !== before && any) {
          if ($('#leadCard').hidden && !state.leadAutoOpened) { toggleLead(true); state.leadAutoOpened = true; }
          else if ($('#leadCard').hidden) $('#leadDot').hidden = false;
        }
      }
      if (r.booking) push({ type: 'booking', url: r.booking });
      if (r.handoff) push({ type: 'sys', kind: 'handoff', text: `Flagged for ${C.agents[0].name}. A human will follow up.` });
      if ((r.hot || (r.lead && r.lead.hot)) && !state.hotShown) {
        state.hotShown = true;
        push({ type: 'sys', kind: 'hot', text: `🔥 Hot lead: ${C.agents[0].name} just got an alert with a summary` });
      }
      if (r.stopped) {
        state.stopped = true;
        state.lead.status = 'opted_out';
        renderLead(false);
        push({ type: 'sys', kind: 'stopped', text: 'Unsubscribed. No more messages will be sent.' });
      }
    } catch (err) {
      typing.remove();
      push({ type: 'sys', kind: 'error', text: err.message || 'Couldn\'t reach the assistant. Try again.' });
      input.value = text;
    } finally {
      state.busy = false;
      save();
      setComposer();
      if (window.matchMedia('(pointer: fine)').matches) input.focus();
    }
  }

  /* Open / close */
  function openChat(prefill) {
    const chat = $('#chat');
    $('#teaser').hidden = true;
    sessionStorage.setItem('sn_teaser_done', '1');
    chat.hidden = false;
    $('#launcher').setAttribute('aria-expanded', 'true');
    document.body.classList.add('chat-open');
    scrollDown();
    if (prefill) send(prefill);
    else if (window.matchMedia('(pointer: fine)').matches) setTimeout(() => input.focus(), 50);
  }

  function closeChat() {
    $('#chat').hidden = true;
    $('#launcher').setAttribute('aria-expanded', 'false');
    document.body.classList.remove('chat-open');
  }

  function toggleLead(force) {
    const card = $('#leadCard');
    const show = typeof force === 'boolean' ? force : card.hidden;
    card.hidden = !show;
    $('#leadToggle').setAttribute('aria-pressed', String(show));
    if (show) $('#leadDot').hidden = true;
  }

  function autoGrow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  }

  $('#launcher').addEventListener('click', () => ($('#chat').hidden ? openChat() : closeChat()));
  $('#closeChat').addEventListener('click', closeChat);
  $('#leadToggle').addEventListener('click', () => toggleLead());
  $('#resetChat').addEventListener('click', () => { if (!state.busy) { toggleLead(false); state.leadAutoOpened = false; startFresh(); } });
  $('.teaser-body').addEventListener('click', () => openChat());
  $('.teaser-close').addEventListener('click', () => { $('#teaser').hidden = true; sessionStorage.setItem('sn_teaser_done', '1'); });
  $$('[data-open-chat]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); openChat(el.dataset.openChat || ''); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#chat').hidden) closeChat(); });

  $('#composer').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('input', () => { autoGrow(); setComposer(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); }
  });

  init();
})();
