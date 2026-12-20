'use strict';

/* Save the Date: a scratch card before the venue.
 * The date of one celebration (config saveTheDate.eventId, normally the Nikah) waits under an emerald foil with
 * a gold lattice of eight-pointed stars, the doors' own pattern, framed by a double gold line that follows the card's
 * arch, with "Scratch to reveal" painted in the middle. The guest rubs the foil away with a finger or the mouse; after
 * about two seconds of scratching (or a quarter of the foil cleared) the rest melts away and the date stays revealed. "Reveal the date" does the
 * same for keyboards and screen readers. The two calendar buttons work at any time, scratched or not:
 * Google Calendar opens straight away in a new tab; the second button saves an .ics file for Apple / Outlook.
 * Reads window.INVITATION (dates) and window.invitationCalendar (interactions.js). */
(() => {
  const sections = [...document.querySelectorAll('.save-date')];
  if (!sections.length) return;
  const rawConfig = window.INVITATION_CONFIG || {};
  const data = window.INVITATION || {};
  const calendar = window.invitationCalendar;
  const events = (data.events || []).filter(event => Number.isFinite(event.start));
  const listConfig = Array.isArray(rawConfig.saveTheDates) ? rawConfig.saveTheDates : null;

  function setupCard(section, index) {
    const requestedId = section.dataset.eventId || '';
    const cardConfig = listConfig
      ? (listConfig.find(item => item && item.eventId === requestedId) || listConfig[index] || {})
      : (index === 0 ? (rawConfig.saveTheDate || {}) : {});
    const settings = Object.assign(
      {eventId: requestedId || 'nikah', heading: 'Save the Date', eyebrow: 'Mark your calendar', hint: 'Scratch to reveal', googleLabel: ''},
      cardConfig
    );
    const event = rawConfig.saveTheDate === null && !listConfig ? null
      : events.find(item => item.id === settings.eventId)
        || (index === 0 && data.countdownEvent && Number.isFinite(data.countdownEvent.start) ? data.countdownEvent : null)
        || (!listConfig && index === 0 ? events[0] : null);
    if (!event || !calendar) { section.hidden = true; return; }

    // ---- The date face ---------------------------------------------------------------------------
    const zone = data.timeZone || 'Asia/Kolkata';
    const part = (options) => new Intl.DateTimeFormat('en-GB', {timeZone: zone, ...options}).format(event.start);
    const set = (name, value) => { const el = section.querySelector('[data-field="' + name + '"]'); if (el) { el.textContent = value || ''; el.hidden = !value; } };
    set('sd-event', event.title);
    set('sd-weekday', part({weekday: 'long'}));
    set('sd-day', part({day: 'numeric'}));
    set('sd-month', part({month: 'long', year: 'numeric'}));
    set('sd-time', event.timeText || (data.formatTime ? data.formatTime(event.start) : ''));
    set('sd-place', calendar.placeOf(event));
    const title = section.querySelector('.save-date-title'), eyebrow = section.querySelector('.save-date-eyebrow');
    if (title && settings.heading) title.textContent = settings.heading;
    if (eyebrow) { eyebrow.textContent = settings.eyebrow || ''; eyebrow.hidden = !settings.eyebrow; }

    // ---- Calendar buttons (always active) ---------------------------------------------------------------
    const google = section.querySelector('.save-google');
    const icsButton = section.querySelector('.save-ics');
    const longDate = calendar.longDate(event.start);
    google.href = calendar.googleLink(event);
    const googleSpan = google.querySelector('span');
    if (googleSpan && settings.googleLabel) googleSpan.textContent = settings.googleLabel;
    google.setAttribute('aria-label', 'Save the ' + event.title + ', ' + longDate + ', in Google Calendar (opens in a new tab)');
    icsButton.setAttribute('aria-label', 'Save the ' + event.title + ' to Apple or Outlook calendar (downloads an .ics file)');
    const names = [data.couple && data.couple.first, data.couple && data.couple.second].filter(Boolean).join(' ');
    icsButton.addEventListener('click', () => calendar.download([event], calendar.slug((names ? names + ' ' : '') + event.title) || 'save-the-date'));

    // ---- The foil ---------------------------------------------------------------------------------------
    const card = section.querySelector('.scratch-card');
    const canvas = section.querySelector('.scratch-foil');
    const fallback = section.querySelector('.scratch-reveal');
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    let W = 0, H = 0, dpr = 1, revealed = false, drawing = false, lastX = 0, lastY = 0, touched = false, strokes = 0;
    let scratchMs = 0, lastMove = 0, lastCheck = 0;
    const REVEAL_AFTER_MS = 2000, REVEAL_CLEARED = .25;

  function star(x, y, r) {                 // an eight-pointed star: two squares, one turned 45°
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI / 8 * i - Math.PI / 2, rad = i % 2 ? r * 0.72 : r;
      ctx.lineTo(x + Math.cos(angle) * rad, y + Math.sin(angle) * rad);
    }
    ctx.closePath();
  }
  // The card's outline: the CSS border-radius 165px 165px 22px 22px / 118px 118px 22px 22px, scaled down the way the
  // browser scales it on narrow cards, then inset by `i` so the gold lines run parallel to the card's own edge.
  function arch(i) {
    const f = Math.min(1, W / 330, H / 140);
    const rx = Math.max(1, 165 * f - i), ry = Math.max(1, 118 * f - i), rb = Math.max(1, 22 * f - i);
    ctx.beginPath();
    ctx.moveTo(i, H - i - rb);
    ctx.lineTo(i, i + ry);
    ctx.ellipse(i + rx, i + ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
    ctx.lineTo(W - i - rx, i);
    ctx.ellipse(W - i - rx, i + ry, rx, ry, 0, Math.PI * 1.5, Math.PI * 2);
    ctx.lineTo(W - i, H - i - rb);
    ctx.arcTo(W - i, H - i, W - i - rb, H - i, rb);
    ctx.lineTo(i + rb, H - i);
    ctx.arcTo(i, H - i, i, H - i - rb, rb);
    ctx.closePath();
  }
  // Spaced capitals drawn letter by letter (canvas letterSpacing is not in every Safari), centred on x.
  function spaced(text, x, y, spacing) {
    const chars = [...text], widths = chars.map(ch => ctx.measureText(ch).width);
    let left = x - (widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)) / 2;
    ctx.textAlign = 'left';
    chars.forEach((ch, n) => { ctx.fillText(ch, left, y); left += widths[n] + spacing; });
  }
  function paint() {
    const box = card.getBoundingClientRect();
    if (!box.width) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    W = card.offsetWidth; H = card.offsetHeight;          // layout size: the reveal animation may be scaling the card
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // Emerald lacquer, lit from above.
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, '#1b5a3c'); base.addColorStop(.55, '#124430'); base.addColorStop(1, '#0b2c1f');
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
    const light = ctx.createRadialGradient(W / 2, H * .18, 0, W / 2, H * .18, W * .75);
    light.addColorStop(0, '#ffffff1f'); light.addColorStop(1, '#ffffff00');
    ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
    // The gold lattice, centred on the card so both sides mirror each other.
    const gold = ctx.createLinearGradient(0, 0, W, H);
    gold.addColorStop(0, '#f6dc9c'); gold.addColorStop(.5, '#d3a75a'); gold.addColorStop(1, '#f0cf88');
    const cols = W < 300 ? 6 : 7, step = W / cols, cx = W / 2, cy = H * .55;
    // Only whole stars that sit fully inside the inner gold line, so the edges stay clean and even.
    const inside = new Path2D(); { const i = 21, f = Math.min(1, W / 330, H / 140), rx = Math.max(1, 165 * f - i), ry = Math.max(1, 118 * f - i), rb = Math.max(1, 22 * f - i);
      inside.moveTo(i, H - i - rb); inside.lineTo(i, i + ry); inside.ellipse(i + rx, i + ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
      inside.lineTo(W - i - rx, i); inside.ellipse(W - i - rx, i + ry, rx, ry, 0, Math.PI * 1.5, Math.PI * 2);
      inside.lineTo(W - i, H - i - rb); inside.arcTo(W - i, H - i, W - i - rb, H - i, rb); inside.lineTo(i + rb, H - i); inside.arcTo(i, H - i, i, H - i - rb, rb); inside.closePath(); }
    const fits = (x, y, r) => [[0, -r], [r, 0], [0, r], [-r, 0], [r * .7, -r * .7], [-r * .7, -r * .7], [r * .7, r * .7], [-r * .7, r * .7]]
      .every(([dx, dy]) => ctx.isPointInPath(inside, (x + dx) * dpr, (y + dy) * dpr));
    ctx.save();
    ctx.strokeStyle = gold; ctx.lineWidth = 1; ctx.globalAlpha = .42;
    for (let row = -Math.ceil(cy / (step / 2)) - 1; row * step / 2 + cy < H + step; row++) {
      const y = cy + row * step / 2, shift = (row & 1) ? step / 2 : 0;
      for (let k = -Math.ceil(cols / 2) - 1; k <= Math.ceil(cols / 2) + 1; k++) {
        const x = cx + shift + k * step;
        if (!fits(x, y, step * .2)) continue;
        if (((x - cx) / (W * .44)) ** 2 + ((y - cy - 4) / 50) ** 2 < 1) continue;   // a clear space around the words
        star(x, y, step * .2); ctx.stroke();
      }
    }
    ctx.restore();
    // Quiet the middle so the words read.
    const hush = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * .5);
    hush.addColorStop(0, '#0b2c1ff0'); hush.addColorStop(.5, '#0b2c1fb3'); hush.addColorStop(1, '#0b2c1f00');
    ctx.fillStyle = hush; ctx.fillRect(0, 0, W, H);
    // Double gold line along the arch, the same distance from the edge all the way round.
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.6; arch(10); ctx.stroke();
    ctx.lineWidth = .8; arch(15.5); ctx.stroke();
    // A star at the crown of the arch and one in each lower corner, on the inner line.
    ctx.fillStyle = '#e8c47c';
    for (const [x, y, r] of [[W / 2, 15.5, 6.5], [27, H - 27, 5], [W - 27, H - 27, 5]]) { star(x, y, r); ctx.fill(); }
    // "Scratch to reveal", centred: a small star, the words, a fine rule each side.
    const words = String(settings.hint || 'Scratch to reveal').toUpperCase();
    ctx.fillStyle = '#f3d590';
    star(cx, cy - 22, 8); ctx.fill();
    ctx.font = '600 ' + (W < 300 ? 12 : 13) + 'px "Minion Pro Semibold", Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fbe7b8';
    spaced(words, cx, cy + 6, W < 300 ? 3 : 3.6);
    const half = Math.min(W * .26, 84);
    const rule = (from, to) => { const g = ctx.createLinearGradient(from, 0, to, 0); g.addColorStop(0, '#e8c47c00'); g.addColorStop(1, '#e8c47c'); ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(from, cy + 30); ctx.lineTo(to, cy + 30); ctx.stroke(); };
    rule(cx - half, cx - 7); rule(cx + half, cx + 7);
    ctx.fillStyle = '#e8c47c'; star(cx, cy + 30, 3.2); ctx.fill();
  }
  const repaint = () => { if (!revealed && !touched) paint(); };
  new ResizeObserver(repaint).observe(card);
  // The painted words need the page font: paint again once it has loaded.
  if (document.fonts && document.fonts.load) document.fonts.load('600 13px "Minion Pro Semibold"').then(repaint, () => {});

  function brush(x, y) {
    ctx.globalCompositeOperation = 'destination-out';
    const r = Math.max(26, W * .12);
    const soft = ctx.createRadialGradient(x, y, r * .35, x, y, r);
    soft.addColorStop(0, '#000'); soft.addColorStop(1, '#0000');
    ctx.fillStyle = soft; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function cleared() {
    const step = Math.round(8 * dpr), pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0, clear = 0;
    for (let y = 0; y < canvas.height; y += step) for (let x = 0; x < canvas.width; x += step) { n++; if (pixels[(y * canvas.width + x) * 4 + 3] < 60) clear++; }
    return n ? clear / n : 0;
  }
  function reveal() {
    if (revealed) return;
    revealed = true;
    section.classList.add('revealed');
    canvas.style.pointerEvents = 'none';
    fallback.setAttribute('aria-expanded', 'true');
    fallback.textContent = 'Date revealed';
    fallback.disabled = true;
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch {} }
  }
  const at = e => { const box = canvas.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
  canvas.addEventListener('pointerdown', e => {
    if (revealed) return;
    drawing = true; touched = true; strokes++; lastMove = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    [lastX, lastY] = at(e);
    section.classList.add('scratching');
    brush(lastX, lastY);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing || revealed) return;
    const [x, y] = at(e), dx = x - lastX, dy = y - lastY, dist = Math.hypot(dx, dy);
    if (dist < 2) return;
    const steps = Math.ceil(dist / Math.max(6, W * .03));
    for (let i = 1; i <= steps; i++) brush(lastX + dx * i / steps, lastY + dy * i / steps);
    lastX = x; lastY = y;
    // Time spent actually scratching (pauses with the finger resting do not count). After about two seconds, or a
    // quarter of the foil cleared, the rest melts away at once.
    const now = performance.now();
    scratchMs += Math.min(now - lastMove, 80); lastMove = now;
    if (scratchMs >= REVEAL_AFTER_MS) { drawing = false; reveal(); return; }
    if (now - lastCheck > 220) { lastCheck = now; if (cleared() > REVEAL_CLEARED) { drawing = false; reveal(); } }
  });
  const end = () => {
    if (!drawing) return;
    drawing = false;
    if (cleared() > REVEAL_CLEARED * .8 || strokes >= 4) reveal();
  };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);
    fallback.addEventListener('click', reveal);
  }

  sections.forEach(setupCard);
})();
