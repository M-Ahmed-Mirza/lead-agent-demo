(function () {
  const cfg = window.DEMO_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- Apply config ---------- */
  $$('[data-cfg]').forEach((el) => { const v = cfg[el.dataset.cfg]; if (v) el.textContent = v; });
  const callFallback = cfg.CONTACT_EMAIL
    ? 'mailto:' + cfg.CONTACT_EMAIL + '?subject=' + encodeURIComponent('15-minute call about ' + (cfg.SERVICE_NAME || 'the demo'))
    : '#try';
  $$('[data-href]').forEach((el) => {
    const v = cfg[el.dataset.href] || (el.dataset.href === 'CALL_BOOKING_URL' ? callFallback : '');
    if (!v) return;
    el.href = v;
    if (v.startsWith('mailto:') || v.startsWith('#')) el.removeAttribute('target');
  });
  $('#year').textContent = new Date().getFullYear();

  const initials = String(cfg.FOUNDER_NAME || '').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  if (initials) $('#founderInitials').textContent = initials;

  const list = $('#included');
  (cfg.INCLUDED || []).forEach((t) => { const li = document.createElement('li'); li.textContent = t; list.appendChild(li); });

  if (cfg.VIDEO_EMBED_URL) {
    const iframe = document.createElement('iframe');
    iframe.src = cfg.VIDEO_EMBED_URL;
    iframe.title = '2-minute demo walkthrough';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.loading = 'lazy';
    const frame = $('#videoFrame');
    frame.innerHTML = '';
    frame.appendChild(iframe);
  }

  if (!window.DemoAPI.isLive()) $('#previewBar').hidden = false;

  // Keep a personalised ?k= key when jumping to the chat demo
  const k = new URLSearchParams(location.search).get('k');
  if (k) $$('.chat-link').forEach((a) => { a.href = 'agency.html?k=' + encodeURIComponent(k); });

  /* ---------- Lead form ---------- */
  const form = $('#leadForm');
  const err = $('#formError');
  const working = $('#stateWorking');
  const done = $('#stateDone');
  const sw = $('#sw');
  const steps = $$('.progress li');
  let timer, stepTimers = [];

  function showError(msg) { err.textContent = msg; err.hidden = false; }

  function setStep(i) {
    steps.forEach((li, j) => {
      li.classList.toggle('done', j < i);
      li.classList.toggle('active', j === i);
    });
  }

  function startWorking() {
    working.hidden = false;
    const t0 = performance.now();
    sw.textContent = '0.0';
    timer = setInterval(() => { sw.textContent = ((performance.now() - t0) / 1000).toFixed(1); }, 100);
    setStep(0);
    stepTimers = [
      setTimeout(() => setStep(1), 600),
      setTimeout(() => setStep(2), 1700),
      setTimeout(() => setStep(3), 3400)
    ];
  }

  function stopWorking() {
    clearInterval(timer);
    stepTimers.forEach(clearTimeout);
    setStep(4);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    data.consent = fd.get('consent') === 'on';

    if (!data.name.trim()) return showError('Please add your name.');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(data.email.trim())) return showError('Please add a valid email so the agent can reply.');
    if (!data.consent) return showError('Please tick the box so we can email you the demo reply.');

    $('#submitBtn').disabled = true;
    startWorking();
    try {
      const t0 = performance.now();
      const res = await window.DemoAPI.lead(data);
      const waited = Math.round((performance.now() - t0) / 100) / 10; // real round trip, incl. Google overhead
      stopWorking();
      await new Promise((r) => setTimeout(r, 450));
      working.hidden = true;
      $('#doneSeconds').textContent = res.duplicate ? '—' : waited;
      if (res.duplicate) {
        $('.done-time').textContent = 'Already replied today';
        $('#doneMsg').textContent = res.message;
      } else if (res.preview) {
        $('#doneMsg').textContent = 'Preview mode: no email was sent. Once the Apps Script URL is added, this sends a real reply to ' + data.email + '.';
      } else {
        $('#doneMsg').textContent = 'Check ' + data.email + '. If it\'s not in Primary, look in Promotions. Reply to the email to keep the conversation going.';
      }
      done.hidden = false;
    } catch (ex) {
      stopWorking();
      working.hidden = true;
      showError(ex.message || 'Something went wrong. Please try again.');
    } finally {
      $('#submitBtn').disabled = false;
    }
  });

  $('#againBtn').addEventListener('click', () => {
    done.hidden = true;
    $('.done-time').innerHTML = 'Replied in <b id="doneSeconds">0</b> seconds';
    form.reset();
    form.querySelector('input[name="name"]').focus();
  });
})();
