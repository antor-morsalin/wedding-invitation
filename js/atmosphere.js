(() => {
  'use strict';

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const entrance = document.getElementById('entrance');
  const wingArt = document.querySelector('.butterfly-shape');
  const sheets = new Map();
  const visibleSheets = new Set();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const roses = [
    ['#ecc1bd', '#c48793', '#92596d'],
    ['#f2d7aa', '#d1af7a', '#a78451'],
    ['#e1abb1', '#ac697f', '#83435f'],
    ['#ffefd0', '#e6cfa7', '#bda074'],
    ['#d49aa8', '#ad687d', '#804458']
  ];
  let frame = 0;
  let lastDraw = 0;

  function decoration(className) {
    const node = document.createElement('div');
    node.className = className;
    node.setAttribute('aria-hidden', 'true');
    return node;
  }

  function preparePetals(section, index) {
    let layer = section.querySelector('.petal-layer');
    if (!layer) {
      layer = decoration('petal-layer');
      section.prepend(layer);
    }
    const originalCount = section.classList.contains('verses') ? 4 : 5;
    while (layer.children.length < originalCount + 1) layer.append(document.createElement('i'));
    Array.from(layer.children).forEach((petal, n) => {
      const side = (n + index) % 2 ? ' from-right' : '';
      petal.className = 'petal' + side;
      const style = petal.style;
      const colors = n === originalCount
        ? ['#ec9a93', '#bd424d', '#862b3b']
        : roses[(n + index) % roses.length];
      style.setProperty('--petal-rim', colors[0]);
      style.setProperty('--petal-color', colors[1]);
      style.setProperty('--petal-fold', colors[2]);
      style.setProperty('--petal-alpha', section.classList.contains('light-section') ? '.87' : '.79');
      const inset = 4 + (index + n * 2) % 7;
      const fraction = .055 + ((n * 3 + index) % 9) * .042;
      style.setProperty('--petal-inset', 'clamp(' + inset + 'px, calc(' + inset + 'px + (100% - 840px) * ' + fraction + '), 236px)');
      style.setProperty('--petal-size', 'clamp(' + (6.5 + n * .6) + 'px, 1.05vw, ' + (9.5 + n * .8) + 'px)');
      style.setProperty('--fall-time', (13 + n * 1.35 + index * .63) + 's');
      style.setProperty('--fall-offset', -(2.2 + n * 3.12 + index * 1.61) + 's');
    });
    return layer;
  }

  function prepareSheet(section, index) {
    const blooms = preparePetals(section, index);
    const field = decoration('motion-field');
    const originals = Array.from(section.querySelectorAll('.butterfly'));
    const count = index === 0 || section.classList.contains('closing') ? 2 : 1;
    const flyers = [];
    for (let i = 0; i < count; i++) {
      const node = originals[i] || decoration('butterfly');
      if (!originals[i]) node.append(wingArt.cloneNode(true));
      field.append(node);
      const seed = index * 1.43 + i * 2.67;
      node.style.setProperty('--wing-tone', (index + i) % 2 ? '#e0bd82' : '#cd9e5b');
      node.style.setProperty('--beat', (.65 + ((index + i) % 4) * .085) + 's');
      node.style.setProperty('--wing-offset', -(.12 + seed * .23) + 's');
      flyers.push({ node, seed, right: count === 2 ? i === 1 : index % 2 === 0,
        size: i === 1 ? .82 : .98 + (index % 3) * .05, trips: 0, route: null, point: null, last: null, lastDust: 0 });
    }
    section.append(field);
    return { section, field, blooms, flyers, dirty: true, bounds: [] };
  }

  function measure(sheet) {
    const box = sheet.section.getBoundingClientRect();
    sheet.width = box.width;
    sheet.height = box.height;
    sheet.pageTop = box.top + window.scrollY;
    sheet.blooms.style.setProperty('--fall-distance', (box.height + 35) + 'px');
    const bounds = [];
    function add(rect, revealTravel = 0) {
      if (rect.width && rect.height) bounds.push({
        left: rect.left - box.left, right: box.right - rect.right,
        top: rect.top - box.top - revealTravel, bottom: rect.bottom - box.top + revealTravel
      });
    }
    // Protect the whole verse, controls and cards, including their internal whitespace.
    const panels = '.family-card,.family-bridge,.verse-card,.date-plaque,.countdown,.venue-card,.floor-plan,.guidance-grid,.guest-dedication,.contact,.flourish';
    const risingPanels = '.family-card,.verse-card,.date-plaque,.venue-card,.floor-plan,.guidance-grid';
    sheet.section.querySelectorAll(panels).forEach(el => {
      // A card may be partway through its 12px reveal when the flight route is measured.
      add(el.getBoundingClientRect(), el.matches(risingPanels) ? 12 : 0);
    });
    // Elsewhere the flight corridor can widen beside short, centered lines.
    const lines = '.hero-content p,h1 span,h1 em,.hero-date span,.hero-date time,.section-inner>h2,.section-inner>p';
    const range = document.createRange();
    sheet.section.querySelectorAll(lines).forEach(el => {
      range.selectNodeContents(el);
      Array.from(range.getClientRects()).forEach(rect => add(rect));
    });
    sheet.bounds = bounds.sort((a, b) => a.top - b.top);
    // Each clear band offers a way across the page between the protected lines.
    sheet.bands = [];
    let edge = 0;
    for (const rect of sheet.bounds) {
      if (rect.top > edge) sheet.bands.push({top: edge, bottom: rect.top});
      edge = Math.max(edge, rect.bottom);
    }
    if (edge < box.height) sheet.bands.push({top: edge, bottom: box.height});
    clearDust(sheet);
    sheet.dirty = false;
  }

  function sideSpace(sheet, y, radius, right) {
    let available = Math.min(sheet.width * .245, 255);
    for (const box of sheet.bounds) {
      const distance = Math.max(box.top - y, y - box.bottom, 0);
      const gutter = right ? box.right : box.left;
      // Approach the edge gradually before arriving alongside a wider paragraph.
      available = Math.min(available, gutter - 3 + Math.max(0, distance - radius) * .48);
    }
    return Math.max(0, available);
  }

  function leaveDust(sheet, x, y) {
    if (sheet.field.childElementCount >= sheet.flyers.length * 19) return;
    const mote = document.createElement('i');
    const size = Math.random() < .22 ? 2.85 : 1.45 + Math.random() * .8;
    mote.className = 'gold-mote';
    mote.style.width = mote.style.height = size + 'px';
    mote.style.left = (x - size / 2 + (Math.random() - .5) * 3) + 'px';
    mote.style.top = (y - size / 2 + (Math.random() - .5) * 4) + 'px';
    mote.style.setProperty('--life', (1.13 + Math.random() * .47) + 's');
    mote.addEventListener('animationend', () => mote.remove(), {once: true});
    sheet.field.append(mote);
  }

  function beginFlight(sheet, bird, top, bottom, joining) {
    const span = clamp(sheet.width * .034, 26, 44) * bird.size;
    const pad = span * .66 + 5;
    const trip = bird.trips++;
    const reverse = bird.right !== (trip % 2 === 1);
    const fraction = ((bird.right ? .76 : .22) + trip * .382 + bird.seed * .035) % 1;
    const target = top + (bottom - top) * fraction;
    let band = null;
    let bestScore = Infinity;
    let low, high;
    for (const gap of sheet.bands) {
      const a = Math.max(gap.top, top) + pad;
      const b = Math.min(gap.bottom, bottom) - pad;
      if (b - a < 5 || sheet.flyers.some(other => other !== bird && other.route?.band === gap)) continue;
      const repeat = gap === bird.previousBand ? (bottom - top) * .65 : 0;
      const score = Math.abs((a + b) / 2 - target) - Math.min(b - a, 140) * .25 + repeat;
      if (score < bestScore) {
        band = gap;
        bestScore = score;
        low = a;
        high = b;
      }
    }
    const speed = clamp(sheet.width * .17, 66, 122) * (1 + .065 * Math.sin(trip + bird.seed));
    bird.route = {
      band, reverse, span, pad, top, bottom, low, high,
      bend: (trip + Math.floor(bird.seed)) % 2 ? -1 : 1,
      duration: ((band ? sheet.width : bottom - top) + 2 * span) / speed,
      progress: joining ? (bird.right ? .29 : .14) : 0, age: 0
    };
    bird.previousBand = band;
    bird.point = bird.last = null;
  }

  function crossingPoint(sheet, route, t) {
    const along = route.reverse ? 1 - t : t;
    const x = -route.span + (sheet.width + 2 * route.span) * along;
    const mid = (route.low + route.high) / 2;
    const amplitude = Math.min((route.high - route.low) / 2, 130);
    const a = 1 - t;
    // Four heights of a cubic Bézier sweep. Both ends extend into the open margins.
    const curve = -.76 * a ** 3 + 2.97 * a * a * t + 1.02 * a * t * t - .65 * t ** 3;
    const base = mid + route.bend * amplitude * curve;
    const lift = route.bend * Math.min(135, (route.bottom - route.top) * .23) * (a ** 3 - t ** 3);
    const down = lift > 0;
    let room = down ? sheet.height - base - route.pad : base - route.pad;
    for (const box of sheet.bounds) {
      if (down ? box.top < mid : box.bottom > mid) continue;
      const beside = Math.max(box.left - x, x - (sheet.width - box.right), 0);
      const vertical = down ? box.top - base : base - box.bottom;
      room = Math.min(room, vertical - route.pad + Math.max(0, beside - route.pad) * .75);
    }
    return {x, y: base + Math.sign(lift) * Math.min(Math.abs(lift), Math.max(0, room)), width: route.span};
  }

  function marginPoint(sheet, route, t) {
    // When a tall card fills the view, continue past it in one direction.
    const along = route.reverse ? 1 - t : t;
    const y = route.top - route.span + (route.bottom - route.top + 2 * route.span) * along;
    const room = sideSpace(sheet, y, route.pad, route.reverse);
    const width = Math.min(route.span, Math.max(8, (room - 2) / 1.4));
    const inset = width * .67 + 1 + Math.max(0, room - width * 1.34 - 1) * (.18 + .65 * Math.sin(Math.PI * t));
    return {x: route.reverse ? sheet.width - inset : inset, y, width};
  }

  function fly(sheet, bird, dt, now, top, bottom) {
    if (bottom - top < 64) {
      bird.node.style.setProperty('--flight-opacity', '0');
      bird.route = bird.point = bird.last = null;
      return;
    }
    const prior = bird.route;
    const p = bird.point;
    const scrolledAway = prior && p && (p.y < top - 50 || p.y > bottom + 50) &&
      Math.abs(prior.top - top) + Math.abs(prior.bottom - bottom) > 140;
    if (!prior || prior.progress >= 1 || scrolledAway) beginFlight(sheet, bird, top, bottom, !prior || scrolledAway);
    const route = bird.route;
    route.age += dt;
    route.progress = Math.min(1, route.progress + dt / route.duration);
    const t = route.progress;
    const eased = t * .7 + .3 * t * t * (3 - 2 * t);
    const point = route.band ? crossingPoint(sheet, route, eased) : marginPoint(sheet, route, eased);
    const {x, y, width} = point;
    if (bird.point) {
      const heading = Math.atan2(y - bird.point.y, x - bird.point.x) * 180 / Math.PI + 90;
      const turn = ((heading - bird.heading + 540) % 360) - 180;
      bird.heading += turn * Math.min(1, dt * 8);
    } else {
      bird.heading = route.band ? (route.reverse ? -90 : 90) : (route.reverse ? 0 : 180);
    }
    bird.point = point;
    const viewY = sheet.pageTop + y - window.scrollY;
    const dockClear = Math.max((sheet.width - 115 - x) / 27, (innerHeight - 64 - viewY) / 20);
    const opacity = clamp(route.age / .32, 0, 1) * clamp(dockClear, 0, 1);
    bird.node.style.setProperty('--flight-opacity', (.92 * opacity).toFixed(2));
    bird.node.style.setProperty('--wing-span', width.toFixed(1) + 'px');
    bird.node.style.transform = 'translate3d(' + (x - width / 2).toFixed(1) + 'px,' +
      (y - width * .375).toFixed(1) + 'px,0) rotate(' + bird.heading.toFixed(1) + 'deg)';
    const last = bird.last;
    if (!last || Math.hypot(x - last.x, y - last.y) > 35) {
      bird.last = {x, y};
      bird.lastDust = now;
    } else if (now - bird.lastDust >= 92 + bird.size * 16 && Math.hypot(x - last.x, y - last.y) > 2.5) {
      // Deposit at the previous position in the section. The particle only fades from here.
      if (opacity > .6) leaveDust(sheet, last.x, last.y);
      bird.last = {x, y};
      bird.lastDust = now;
    }
  }

  function clearDust(sheet) {
    sheet.field.querySelectorAll('.gold-mote').forEach(mote => mote.remove());
    sheet.flyers.forEach(bird => { bird.route = bird.point = bird.last = null; });
  }

  function render(now) {
    frame = requestAnimationFrame(render);
    if (now - lastDraw < 32) return;
    const dt = lastDraw ? Math.min((now - lastDraw) / 1000, .09) : 0;
    lastDraw = now;
    const scroll = window.scrollY;
    const height = window.innerHeight;
    for (const sheet of visibleSheets) {
      if (sheet.dirty) measure(sheet);
      const top = Math.max(0, scroll - sheet.pageTop);
      const bottom = Math.min(sheet.height, scroll + height - sheet.pageTop);
      if (bottom > top) sheet.flyers.forEach(bird => fly(sheet, bird, dt, now, top, bottom));
    }
  }

  function schedule() {
    document.body.classList.toggle('reduced-motion', preference.matches);
    const rest = preference.matches || document.hidden || !entrance.hidden;
    document.body.classList.toggle('motion-resting', rest);
    if (!rest && visibleSheets.size) {
      if (!frame) frame = requestAnimationFrame(render);
    } else {
      cancelAnimationFrame(frame);
      frame = lastDraw = 0;
      visibleSheets.forEach(clearDust);
    }
  }

  function setVisible(sheet, visible) {
    sheet.section.classList.toggle('in-view', visible);
    if (visible) {
      sheet.dirty = true;
      visibleSheets.add(sheet);
    } else {
      visibleSheets.delete(sheet);
      clearDust(sheet);
    }
  }

  document.querySelectorAll('main > section').forEach((el, index) => sheets.set(el, prepareSheet(el, index)));
  document.body.classList.add('motion-managed');
  const closing = document.querySelector('.closing');
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      entries.forEach(e => setVisible(sheets.get(e.target), e.isIntersecting));
      schedule();
    });
    sheets.forEach(sheet => visibility.observe(sheet.section));
    const finale = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        closing.classList.add('has-arrived');
        finale.disconnect();
      }
    }, {threshold: .75});
    finale.observe(closing.querySelector('.closing-headpiece'));
  } else {
    const updateVisible = () => {
      sheets.forEach(sheet => {
        const box = sheet.section.getBoundingClientRect();
        const visible = box.top < innerHeight && box.bottom > 0;
        if (visible !== visibleSheets.has(sheet)) setVisible(sheet, visible);
      });
      if (visibleSheets.has(sheets.get(closing))) closing.classList.add('has-arrived');
      schedule();
    };
    window.addEventListener('scroll', updateVisible, {passive: true});
    window.addEventListener('resize', updateVisible);
    updateVisible();
  }
  function invalidateLayout() { sheets.forEach(sheet => { sheet.dirty = true; }); }
  window.addEventListener('resize', invalidateLayout);
  if ('ResizeObserver' in window) {
    const geometry = new ResizeObserver(invalidateLayout);
    sheets.forEach(sheet => geometry.observe(sheet.section));
  }
  if (document.fonts) document.fonts.ready.then(invalidateLayout);
  document.addEventListener('wedding:entrance-end', schedule);
  document.addEventListener('visibilitychange', schedule);
  preference.addEventListener('change', schedule);
  schedule();
})();
