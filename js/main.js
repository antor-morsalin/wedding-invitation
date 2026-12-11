(() => {
  'use strict';
  const config = window.WEDDING || {};
  document.querySelectorAll('[data-field]').forEach(el => { if (config[el.dataset.field]) el.textContent = config[el.dataset.field]; });
  // Optional personalized guest name; insert as text, never as HTML.
  const rawGuest = new URLSearchParams(window.location.search).get('guest') || '';
  const guest = rawGuest.trim().replace(/^(["'])(.*)\1$/, '$2').trim().replace(/\s+/g, ' ').slice(0, 150);
  if (guest) {
    const guestName = document.getElementById('guest-name');
    guestName.textContent = guest;
    if (/[\u0980-\u09ff]/.test(guest) && !/[a-z]/i.test(guest)) guestName.lang = 'bn';
    document.getElementById('guest-dedication').hidden = false;
    document.getElementById('invitation-text').textContent = 'Together, our families warmly invite you and your family to share in the joy of our wedding ceremony. Your presence and heartfelt duas will make this occasion even more meaningful.';
    document.getElementById('invitation-bn').textContent = 'আমাদের দুই পরিবারের পক্ষ থেকে আপনাকে ও আপনার পরিবারকে আমাদের বিবাহ অনুষ্ঠানে সাদর আমন্ত্রণ জানাচ্ছি। আপনার উপস্থিতি ও আন্তরিক দোয়া আমাদের এই আনন্দঘন মুহূর্তকে আরও অর্থবহ করে তুলবে।';
  }
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduceMotion = motionPreference.matches;
  const entrance = document.getElementById('entrance');
  const gateButton = document.getElementById('gate-open');
  const background = [...document.querySelectorAll('main, footer, .audio-dock, .skip')];
  let entranceTimeout, opening = false;
  function finishEntrance() {
    if (entrance.hidden) return;
    entrance.hidden = true;
    document.documentElement.classList.remove('gate-active');
    background.forEach(el => { el.inert = false; });
    clearTimeout(entranceTimeout);
    entrance.removeEventListener('animationend', onGateEnd);
    document.removeEventListener('visibilitychange', onGateVisibility);
    motionPreference.removeEventListener('change', onGatePreference);
    const main = document.getElementById('invitation');
    main.setAttribute('tabindex', '-1');
    main.focus({preventScroll: true});
    document.dispatchEvent(new Event('wedding:entrance-end'));
  }
  function onGateEnd(event) {
    if (event.target === entrance && event.animationName === 'gateDissolve') finishEntrance();
  }
  function onGateVisibility() { if (opening && document.hidden) finishEntrance(); }
  function onGatePreference(event) { if (opening && event.matches) finishEntrance(); }
  // Show a static, closed gate until a genuine tap or keyboard activation.
  document.documentElement.classList.add('gate-active');
  background.forEach(el => { el.inert = true; });
  entrance.hidden = false;
  gateButton.focus({preventScroll: true});
  gateButton.addEventListener('click', () => {
    if (opening) return;
    opening = true;
    // audio.js handles this same native click synchronously, before this handler.
    if (motionPreference.matches) { finishEntrance(); return; }
    entrance.addEventListener('animationend', onGateEnd);
    document.addEventListener('visibilitychange', onGateVisibility);
    motionPreference.addEventListener('change', onGatePreference);
    gateButton.hidden = true;
    entrance.classList.remove('gate-waiting');
    const duration = parseFloat(getComputedStyle(entrance).animationDuration) * 1000;
    entranceTimeout = setTimeout(finishEntrance, (duration || 6150) + 200);
  });
  const target = new Date(config.eventDate || '2027-01-04T19:00:00+06:00').getTime();
  const countdown = document.getElementById('countdown');
  const units = ['days','hours','minutes','seconds'];
  let timer;
  const tick = () => {
    const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
    if (!Number.isFinite(diff)) return;
    const values = [Math.floor(diff/86400), Math.floor(diff/3600)%24, Math.floor(diff/60)%60, diff%60];
    units.forEach((id,i) => document.getElementById(id).textContent = String(values[i]).padStart(2,'0'));
    if (diff === 0) { document.getElementById('countdown-note').textContent = 'The wedding day has arrived'; document.getElementById('countdown-note').hidden = false; clearInterval(timer); }
  };
  timer = setInterval(tick,1000); tick();
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if(entry.isIntersecting){entry.target.classList.add('reveal');observer.unobserve(entry.target);} }), {threshold:0.12});
    document.body.classList.add('reveal-ready');
    document.querySelectorAll('.family-card,.verse-card,.venue-card,.floor-plan,.date-plaque,.guidance-grid article').forEach(el=>observer.observe(el));
  }
  const audio = document.getElementById('nasheed');
  const toggle = document.getElementById('audio-toggle');
  const dock = toggle.closest('.audio-dock');
  // On a small screen the label yields its space to text or controls underneath it.
  // The sound button keeps a 46 × 48 px target at the same edge of the viewport.
  if ('IntersectionObserver' in window) {
    const narrow = matchMedia('(max-width: 700px)');
    const nearDock = new Set();
    let dockObserver;
    function placeSoundButton() {
      dock.classList.toggle('in-margin', narrow.matches && entrance.hidden && nearDock.size > 0);
    }
    function watchDockArea() {
      if (dockObserver) dockObserver.disconnect();
      nearDock.clear();
      placeSoundButton();
      if (!narrow.matches) return;
      const top = Math.max(0, innerHeight - 76);
      const left = Math.max(0, innerWidth - 142);
      dockObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) nearDock.add(entry.target);
          else nearDock.delete(entry.target);
        });
        placeSoundButton();
      }, {rootMargin: '-' + top + 'px 0px -6px -' + left + 'px'});
      const protectedContent = '.hero-content,.section-inner>h2,.section-inner>p,.guest-dedication,.family-card,.verse-card,.date-plaque,.countdown,.venue-card,.floor-plan,.guidance-grid,.contact';
      document.querySelectorAll(protectedContent).forEach(el => dockObserver.observe(el));
    }
    window.addEventListener('resize', watchDockArea);
    document.addEventListener('wedding:entrance-end', placeSoundButton);
    watchDockArea();
  }
  if(config.pdfFile){const pdf=document.getElementById('pdf-link');pdf.href=config.pdfFile;pdf.hidden=false;document.getElementById('pdf-note').hidden=true;}
})();
