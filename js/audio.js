(() => {
  'use strict';
  const audio = document.getElementById('nasheed');
  const toggle = document.getElementById('audio-toggle');
  if (!audio || !toggle) return;
  const dock = toggle.closest('.audio-dock');
  const label = toggle.querySelector('span');
  const config = window.WEDDING || {};
  if (config.audioFile && audio.getAttribute('src') !== config.audioFile) audio.src = config.audioFile;
  audio.defaultMuted = false;
  audio.muted = false;
  audio.volume = .8;
  audio.loop = true;
  const gateButton = document.getElementById('gate-open');
  let entryActivated = !gateButton;
  let started = false, optedOut = false, audible = false;
  let lastSoftAttempt = -Infinity;
  function syncSound() {
    const playing = audible && !audio.paused && !audio.ended;
    label.textContent = playing ? 'Sound on' : (started || optedOut ? 'Sound off' : 'Play sound');
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.setAttribute('aria-label', playing ? 'Sound on, turn sound off' : 'Play invitation music');
    dock.classList.toggle('playing', playing);
  }
  function report(error) {
    if (optedOut || audible) return;
    const name = error && error.name || 'MediaError';
    audio.dataset.playbackError = name;
    toggle.title = name === 'NotAllowedError' ? 'Tap to play sound' : 'Audio could not start; tap to retry';
    console.warn('[Wedding audio]', name, error && error.message || '');
    syncSound();
  }
  function playSound() {
    if (optedOut || (audible && !audio.paused)) return;
    audio.muted = false;
    // Call play synchronously in each eligible input event. Do not defer or
    // suppress a trusted gesture just because the initial autoplay is pending.
    try {
      const result = audio.play();
      if (result && typeof result.catch === 'function') result.catch(report);
    } catch (error) { report(error); }
  }
  function onGesture(event) {
    if (!entryActivated || !event.isTrusted || optedOut || (audible && !audio.paused)) return;
    if (event.target instanceof Node && toggle.contains(event.target)) return;
    if (event.type === 'keydown' && (event.key === 'Escape' || event.ctrlKey || event.metaKey || event.altKey)) return;
    if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
    if (event.type === 'pointerup' && event.pointerType === 'mouse') return;
    playSound();
  }
  // touchend is especially important: a swipe may not produce a click, and
  // pointerup can be cancelled by native scrolling. Never prevent scrolling.
  ['mousedown','pointerdown','pointerup','touchend','click','keydown'].forEach(type =>
    window.addEventListener(type, onGesture, {capture:true, passive:true}));
  // Best-effort fallback during native touch/trackpad scrolling. Browsers can
  // reject these events as activation; the next eligible gesture still retries.
  function onSoftGesture(event) {
    if (!entryActivated || !event.isTrusted || optedOut || (audible && !audio.paused)) return;
    if (event.target instanceof Node && toggle.contains(event.target)) return;
    const now = performance.now();
    if (now - lastSoftAttempt < 450) return;
    lastSoftAttempt = now;
    playSound();
  }
  ['touchstart','touchmove','touchcancel','pointercancel','wheel','scroll'].forEach(type =>
    window.addEventListener(type, onSoftGesture, {capture:true, passive:true}));
  audio.addEventListener('playing', () => {
    if (optedOut) { audio.pause(); return; }
    started = true; audible = true;
    delete audio.dataset.playbackError;
    toggle.title = 'Toggle sound';
    syncSound();
  });
  audio.addEventListener('pause', () => { audible = false; syncSound(); });
  audio.addEventListener('ended', () => { audible = false; syncSound(); });
  audio.addEventListener('error', () => { audible = false; report(audio.error); });
  toggle.addEventListener('click', () => {
    if (audible && !audio.paused) {
      optedOut = true;
      audio.autoplay = false;
      audio.pause();
      audible = false;
      syncSound();
    } else {
      optedOut = false;
      playSound();
    }
  });
  if (!audio.paused && !audio.ended && audio.currentTime > 0) { started = true; audible = true; }
  syncSound();
  if (gateButton) {
    gateButton.addEventListener('click', () => {
      entryActivated = true;
      // Native click activation: no timer, awaited promise, or animation callback.
      optedOut = false;
      playSound();
    });
  } else if (!audible) playSound();
})();
