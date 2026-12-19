'use strict';

/* Reads window.INVITATION_CONFIG (invitation-config.js) and writes every visible detail into the page.
 * The HTML ships with the same sample content, so the page still reads without JavaScript; with it, the
 * configuration is the single source of truth. Other scripts read window.INVITATION (the checked config). */
(() => {
  const raw = window.INVITATION_CONFIG;
  const config = raw && typeof raw === 'object' ? raw : {};
  const fallbackZone = 'Asia/Kolkata';
  const warn = (...args) => console.warn('[invitation-config]', ...args);

  function zoneWorks(zone) {
    try { new Intl.DateTimeFormat('en', {timeZone: zone}); return true; } catch { return false; }
  }
  const timeZone = typeof config.timeZone === 'string' && zoneWorks(config.timeZone) ? config.timeZone : fallbackZone;
  if (timeZone !== config.timeZone) warn('timeZone "' + config.timeZone + '" is not recognised; using ' + fallbackZone);

  const text = value => (value == null ? '' : String(value)).trim();
  const lines = value => (Array.isArray(value) ? value : [value]).map(text).filter(Boolean);

  // Date helpers shared with the countdown and the RSVP message.
  function parseWhen(value) {
    const time = Date.parse(text(value));
    return Number.isFinite(time) ? time : NaN;
  }
  function parts(time, options) {
    const out = {};
    for (const part of new Intl.DateTimeFormat('en-GB', {timeZone, ...options}).formatToParts(time)) out[part.type] = part.value;
    return out;
  }
  function formatDate(time) {
    const p = parts(time, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'});
    return p.weekday + ', ' + p.day + ' ' + p.month + ' ' + p.year;
  }
  function formatTime(time) {
    const p = parts(time, {hour: 'numeric', minute: '2-digit', hour12: true});
    return p.hour + ':' + p.minute + ' ' + (p.dayPeriod || '').toUpperCase();
  }
  function zoneLabel(time) {
    // Prefer a named abbreviation (IST, PST) over a GMT offset where the locale data has one.
    for (const locale of ['en-IN', 'en-US', 'en-GB']) {
      const name = new Intl.DateTimeFormat(locale, {timeZone, timeZoneName: 'short'}).formatToParts(time).find(part => part.type === 'timeZoneName');
      if (name && !/^(GMT|UTC)[+-]/.test(name.value)) return name.value;
    }
    return parts(time, {timeZoneName: 'short'}).timeZoneName || '';
  }
  function formatLong(time) {
    const p = parts(time, {day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true});
    return p.day + ' ' + p.month + ' ' + p.year + ' at ' + p.hour + ':' + p.minute + ' ' + (p.dayPeriod || '').toUpperCase() + ' ' + zoneLabel(time);
  }

  // Events: keep only usable entries, give every one a stable id.
  const seen = new Set();
  const events = (Array.isArray(config.events) ? config.events : []).map((event, index) => {
    if (!event || typeof event !== 'object') return null;
    const title = text(event.title);
    if (!title) { warn('event #' + (index + 1) + ' has no title and was skipped'); return null; }
    let id = text(event.id) || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event-' + (index + 1);
    while (seen.has(id)) id += '-' + (index + 1);
    seen.add(id);
    const start = parseWhen(event.start);
    const end = event.end ? parseWhen(event.end) : NaN;
    if (!Number.isFinite(start)) warn('event "' + title + '" has an unreadable start date: ' + event.start);
    if (event.end && !Number.isFinite(end)) warn('event "' + title + '" has an unreadable end date: ' + event.end);
    return {
      id, title, start, end,
      venue: text(event.venue),
      rsvp: event.rsvp !== false,
      dateText: Number.isFinite(start) ? formatDate(start) : 'Date to be announced',
      timeText: Number.isFinite(start) ? formatTime(start) + (Number.isFinite(end) ? ' – ' + formatTime(end) : '') : ''
    };
  }).filter(Boolean);

  const countdown = Object.assign({eventId: 'nikah', heading: 'Until the Nikah', afterStart: 'elapsed', afterStartHeading: 'Time since the Nikah', afterStartMessage: ''}, config.countdown || {});
  const countdownEvent = events.find(event => event.id === text(countdown.eventId)) || events.find(event => /nikah/i.test(event.title)) || null;
  if (!countdownEvent) warn('no event matches countdown.eventId "' + countdown.eventId + '"');

  const couple = Object.assign({first: 'Manzoor', second: 'Abida', joiningWord: 'weds'}, config.couple || {});
  const family = Object.assign({groom: {}, bride: {}}, config.family || {});
  const rsvpConfig = Object.assign({heading: 'Please confirm your presence', maxGuests: 50, eventIds: null, messageIntro: ''}, config.rsvp || {});
  const whatsapp = Object.assign({number: '', enabled: false}, rsvpConfig.whatsapp || {});
  whatsapp.number = text(whatsapp.number).replace(/\D/g, '');
  const venue = Object.assign({showMap: true}, config.venue || {});
  const share = Object.assign({url: '', title: '', text: '', image: ''}, config.share || {});
  const contacts = (Array.isArray(config.contacts) ? config.contacts : []).filter(c => c && typeof c === 'object' && (text(c.phone) || text(c.name))).map(c => ({label: text(c.label), name: text(c.name), phone: text(c.phone)}));
  const maxGuests = Math.min(200, Math.max(1, Math.floor(Number(rsvpConfig.maxGuests) || 50)));
  const rsvpEvents = events.filter(event => event.rsvp && (!Array.isArray(rsvpConfig.eventIds) || rsvpConfig.eventIds.includes(event.id)));

  window.INVITATION = {
    timeZone, events, countdown, countdownEvent, couple, family, venue, share, contacts, formatDate, formatTime, formatLong,
    rsvp: {heading: text(rsvpConfig.heading), maxGuests, whatsapp, events: rsvpEvents, messageIntro: text(rsvpConfig.messageIntro)}
  };

  // ---- DOM writers --------------------------------------------------------------------------
  const $ = selector => document.querySelector(selector);
  const field = name => document.querySelector('[data-field="' + name + '"]');

  function setText(name, value) {
    const el = field(name);
    if (el && value) el.textContent = value;
    else if (el && value === '') el.textContent = '';
  }
  function setLines(name, values, className, style) {
    const el = field(name);
    if (!el) return;
    const items = lines(values);
    if (!items.length) { el.hidden = true; return; }
    el.hidden = false;
    el.replaceChildren(...items.map(line => {
      const p = document.createElement('p');
      p.className = className; p.dir = 'auto'; if (style) p.style.cssText = style;
      p.textContent = line; return p;
    }));
  }
  function setBreakLines(name, values) {
    const el = field(name);
    if (!el) return;
    const items = lines(values);
    if (!items.length) { el.hidden = true; return; }
    el.replaceChildren();
    items.forEach((line, index) => {
      if (index) el.append(document.createElement('br'));
      const span = document.createElement('span'); span.textContent = line; el.append(span);
    });
  }
  function letters(container, name) {
    container.replaceChildren();
    [...name].forEach((char, order) => {
      const span = document.createElement('span');
      span.className = 'name-letter'; span.style.setProperty('--order', String(order));
      span.textContent = char === ' ' ? ' ' : char;
      container.append(span);
    });
  }

  // Page metadata
  const page = config.page || {};
  if (text(page.title)) document.title = text(page.title);
  const description = $('meta[name="description"]');
  if (description && text(page.description)) description.content = text(page.description);
  const theme = $('meta[name="theme-color"]');
  if (theme && text(page.themeColor)) theme.content = text(page.themeColor);
  const og = (property, value) => { const el = $('meta[property="' + property + '"]'); if (el && value) el.content = value; };
  if (/^https:\/\//i.test(text(share.url))) { og('og:url', text(share.url)); og('og:title', text(share.title) || text(page.title)); og('og:image', text(share.image)); }

  // Cover names
  const first = text(couple.first), second = text(couple.second), joining = text(couple.joiningWord) || 'weds';
  const heading = $('.couple-name');
  if (heading) heading.setAttribute('aria-label', [first, joining, second].filter(Boolean).join(' '));
  const firstLine = $('[data-name="first"]'), secondLine = $('[data-name="second"]'), joiningEl = $('[data-name="joining"]');
  if (firstLine && first) letters(firstLine, first);
  if (secondLine && second) letters(secondLine, second);
  if (joiningEl) joiningEl.textContent = joining;
  // The names are written in order as the guest steps through the doors: first name, joining word, second name.
  // Times are seconds after the walk-through starts (see TIME.walk in temple-gate.js).
  const nameLead = 1.3, firstSpan = 0.085 * Math.min([...first].length, 10);
  heading?.style.setProperty('--first-delay', nameLead.toFixed(2) + 's');
  heading?.style.setProperty('--join-delay', (nameLead + firstSpan + 0.2).toFixed(2) + 's');
  heading?.style.setProperty('--second-delay', (nameLead + firstSpan + 0.62).toFixed(2) + 's');

  // Invocation: the Bismillah (selectable right-to-left Arabic) and its translation, each on its own line.
  function setOptional(name, value) {
    const el = field(name);
    if (!el) return;
    if (value) { el.textContent = value; el.hidden = false; }
    else if (value === '') el.hidden = true;
  }
  const invocation = config.invocation || {};
  setOptional('bismillah', text(invocation.arabic));
  setOptional('bismillah-translation', text(invocation.translation));
  const godDetails = $('.god-details');
  if (godDetails) godDetails.hidden = !text(invocation.arabic) && !text(invocation.translation);

  // Family card
  setText('blessings-heading', text(family.blessingsHeading));
  setLines('blessings', family.blessings, 'type-late-shri-rajmani-pathak-smt-ambika-', 'color:rgb(170, 88, 29)');
  setBreakLines('invitation-text', family.invitationText);
  setText('family-first-name', text(family.groom?.name) || first);
  setLines('family-first-lines', family.groom?.lines, 'type-g-s-o-shri-rajmani-pathak-smt-ambika', 'text-align:center;color:rgb(143, 65, 20)');
  setText('family-joining', text(family.joiningWord) || 'with');
  setText('family-second-name', text(family.bride?.name) || second);
  setLines('family-second-lines', family.bride?.lines, 'type-g-s-o-shri-rajmani-pathak-smt-ambika', 'text-align:center;color:rgb(143, 65, 20)');
  // The dates at a glance under the names: taken from the first and last celebration unless the config words it.
  function dateRange() {
    const days = events.map(event => event.start).filter(Number.isFinite).sort((a, b) => a - b);
    if (!days.length) return '';
    const from = parts(days[0], {day: 'numeric', month: 'long', year: 'numeric'}), to = parts(days[days.length - 1], {day: 'numeric', month: 'long', year: 'numeric'});
    if (from.year !== to.year) return from.day + ' ' + from.month + ' ' + from.year + ' – ' + to.day + ' ' + to.month + ' ' + to.year;
    if (from.month !== to.month) return from.day + ' ' + from.month + ' – ' + to.day + ' ' + to.month + ' ' + to.year;
    if (from.day !== to.day) return from.day + ' – ' + to.day + ' ' + to.month + ' ' + to.year;
    return to.day + ' ' + to.month + ' ' + to.year;
  }
  const dateLine = family.dateLine == null ? dateRange() : text(family.dateLine);
  const address = text(venue.address);
  const placeLine = family.placeLine == null ? (address.length <= 38 ? address : '') : text(family.placeLine);
  setOptional('family-date-range', dateLine);
  setOptional('family-place', placeLine);
  const familyDates = field('family-dates');
  if (familyDates) familyDates.hidden = !dateLine && !placeLine;
  const rule = $('.family-rule');
  if (rule) rule.hidden = !text(invocation.arabic) && !text(invocation.translation);

  // Entrance and closing words
  const entrance = config.entrance || {};
  setText('entrance-eyebrow', text(entrance.eyebrow));
  setText('entrance-button', text(entrance.tap ?? entrance.button ?? 'Tap to open'));
  const closing = config.closing || {};
  setOptional('closing-line', closing.line == null ? 'We look forward to celebrating with you' : text(closing.line));
  const closingNames = field('closing-names');
  if (closingNames) {
    if (closing.names == null) {
      closingNames.textContent = '';
      [first, first && second ? '&' : '', second].filter(Boolean).forEach((piece, index) => {
        if (index) closingNames.append(' ');
        const span = document.createElement('span');
        span.className = piece === '&' ? 'closing-amp' : 'closing-name';
        span.textContent = piece;
        closingNames.append(span);
      });
      closingNames.hidden = !first && !second;
    } else setOptional('closing-names', text(closing.names));
  }

  // Schedule
  const schedule = config.schedule || {};
  setText('schedule-heading', text(schedule.heading));
  setText('schedule-subheading', text(schedule.subheading));
  const list = document.getElementById('all-events');
  if (list && events.length) {
    const template = list.querySelector('.event-card');
    list.replaceChildren(...events.map(event => {
      const card = template.cloneNode(true);
      card.dataset.eventId = event.id;
      card.querySelector('.event-title p').textContent = event.title;
      const time = card.querySelector('.event-date time');
      time.textContent = event.dateText;
      if (Number.isFinite(event.start)) time.dateTime = new Date(event.start).toISOString(); else time.removeAttribute('datetime');
      const venueEl = card.querySelector('.event-venue');
      venueEl.hidden = !event.venue; venueEl.querySelector('p').textContent = event.venue;
      const timeEl = card.querySelector('.event-time');
      timeEl.hidden = !event.timeText; timeEl.querySelector('p').textContent = event.timeText;
      return card;
    }));
  }

  // Story and gallery
  const story = config.story || {};
  const storyHeading = field('story-heading');
  if (storyHeading && lines(story.heading).length) {
    storyHeading.replaceChildren();
    lines(story.heading).forEach((line, index) => { if (index) storyHeading.append(document.createElement('br')); storyHeading.append(line); });
  }
  const storyNames = field('story-names');
  if (storyNames) {
    const own = story.names == null ? null : text(story.names);
    storyNames.replaceChildren();
    if (own) storyNames.textContent = own;
    else if (own == null && first && second) {
      const amp = document.createElement('span'); amp.className = 'story-amp'; amp.textContent = '&';
      storyNames.append(first, ' ', amp, ' ', second);
    }
    storyNames.hidden = !storyNames.textContent.trim();
  }
  const storyText = field('story-text');
  if (storyText && text(story.text)) {
    storyText.replaceChildren();
    text(story.text).split(/\s+/).forEach((word, index) => {
      if (index) storyText.append(' ');
      const span = document.createElement('span'); span.textContent = word; storyText.append(span);
    });
  }
  const gallery = config.gallery || {};
  const wheel = field('gallery-wheel');
  const photos = (Array.isArray(gallery.photos) ? gallery.photos : []).filter(photo => photo && text(photo.src));
  if (wheel && photos.length) {
    const slots = Math.max(photos.length, 10 - (10 % photos.length));
    const figures = [];
    for (let i = 0; i < slots; i++) {
      const photo = photos[i % photos.length];
      const figure = document.createElement('figure');
      figure.style.setProperty('--angle', (360 * i / slots).toFixed(2) + 'deg');
      const img = document.createElement('img');
      img.src = text(photo.src); img.loading = 'lazy'; img.alt = i < photos.length ? text(photo.alt) : '';
      figure.append(img); figures.push(figure);
    }
    wheel.replaceChildren(...figures);
  } else if (wheel) {
    wheel.replaceChildren();
    wheel.closest('.scroll-photos')?.classList.add('no-wheel');
  }
  const galleryHeading = field('gallery-heading');
  if (galleryHeading && lines(gallery.heading).length) {
    galleryHeading.replaceChildren(...lines(gallery.heading).map(line => {
      const p = document.createElement('p'); p.className = 'type-a-little-glimpse-of'; p.dir = 'auto';
      p.style.cssText = 'text-align:center;color:rgb(95, 37, 15)'; p.textContent = line; return p;
    }));
  }
  const portrait = field('portrait');
  if (portrait && gallery.portrait && text(gallery.portrait.src)) { portrait.src = text(gallery.portrait.src); portrait.alt = text(gallery.portrait.alt); }

  // Venue
  setText('venue-heading', text(venue.heading));
  const venueName = text(venue.name), venueAddress = text(venue.address);
  setText('venue-name', venueName || venueAddress);
  const addressEl = field('venue-address');
  if (addressEl) { addressEl.textContent = venueAddress; addressEl.hidden = !venueName || !venueAddress; }
  setOptional('venue-note', text(venue.note));
  const query = text(venue.mapQuery) || text(venue.address) || text(venue.name);
  const embedUrl = text(venue.mapEmbedUrl) || (query ? 'https://maps.google.com/maps?q=' + encodeURIComponent(query) + '&z=' + (Math.min(20, Math.max(3, Math.round(Number(venue.mapZoom)) || 15))) + '&hl=en&output=embed' : '');
  const directionsUrl = text(venue.directionsUrl) || (query ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(query) : '');
  const frame = $('.venue-map');
  if (frame) {
    frame.title = 'Map of ' + (venueName || venueAddress || 'the venue');
    if (embedUrl && venue.showMap !== false && embedUrl !== frame.getAttribute('src')) frame.src = embedUrl;
    if (!embedUrl || venue.showMap === false) $('.map-panel')?.remove();
  }
  const directions = $('.map-google');
  if (directions) { if (directionsUrl) directions.href = directionsUrl; else directions.remove(); }
  window.INVITATION.venue = {...venue, embedUrl, directionsUrl};

  // RSVP
  setText('rsvp-heading', window.INVITATION.rsvp.heading);
  const options = document.getElementById('event-options');
  if (options) {
    options.replaceChildren(...rsvpEvents.map(event => {
      const label = document.createElement('label');
      const box = document.createElement('input'); box.type = 'checkbox'; box.name = 'event'; box.value = event.id;
      label.append(box, event.title); return label;
    }));
  }
  const people = document.getElementById('rsvp-people');
  if (people) {
    const placeholder = people.querySelector('option[value=""]');
    people.replaceChildren(placeholder);
    for (let i = 1; i <= maxGuests; i++) { const option = document.createElement('option'); option.value = String(i); option.textContent = String(i); people.append(option); }
    placeholder.selected = true;
  }
  const contactRow = field('contacts');
  if (contactRow) {
    contactRow.hidden = !contacts.length;
    contactRow.replaceChildren(...contacts.map(contact => {
      const item = document.createElement('p');
      item.className = 'contact-item';
      const who = [contact.label, contact.name].filter(Boolean).join(': ');
      if (who) { const span = document.createElement('span'); span.textContent = who; item.append(span); }
      if (contact.phone) {
        if (who) item.append(' · ');
        const link = document.createElement('a'); link.href = 'tel:' + contact.phone.replace(/[^\d+]/g, ''); link.textContent = contact.phone; item.append(link);
      }
      return item;
    }));
  }
  if (countdownEvent && Number.isFinite(countdownEvent.start)) {
    const timer = $('.countdown-timer');
    if (timer) timer.setAttribute('aria-label', countdownEvent.title + ' timer');
  }

  // Long names shrink until they fit cleanly inside the open arch between the hanging lanterns.
  function fitNames() {
    for (const el of document.querySelectorAll('.name-line, .fit-name')) {
      const box = el.closest('.typeset') || el.parentElement;
      el.style.fontSize = '';
      const base = parseFloat(getComputedStyle(el).fontSize);
      const available = box.clientWidth;
      const needed = el.scrollWidth;
      const isGroomCover = el.matches('.groom .name-line');
      const isCoverName = Boolean(el.closest('.couple-name'));
      const room = isGroomCover
        ? Math.min(available * 0.93, 238)
        : available * (isCoverName ? 0.93 : 1);
      if (base && room && needed > room) el.style.fontSize = (base * Math.max(0.38, room / needed * 0.985)).toFixed(2) + 'px';
    }
  }
  // The closing names: the longest single name decides the size, so no name is ever cut by the edge.
  function fitClosing() {
    const el = document.querySelector('.closing-names');
    if (!el || el.hidden) return;
    el.style.fontSize = '';
    const pieces = [...el.querySelectorAll('.closing-name')];
    if (!pieces.length) return;
    const base = parseFloat(getComputedStyle(el).fontSize), available = el.clientWidth;
    const widest = Math.max(...pieces.map((piece) => piece.offsetWidth));   // offsetWidth ignores the reveal transform
    if (base && available && widest > available) el.style.fontSize = (base * Math.max(0.4, available / widest * 0.97)).toFixed(2) + 'px';
  }
  // Keep all hanging lanterns visible at their original glowing sizes and cords (names are scaled to fit between them).
  function clearLanterns() {
    document.documentElement.classList.remove('long-names');
  }
  function fitAll() { fitNames(); fitClosing(); clearLanterns(); }
  document.fonts.ready.then(fitAll);
  fitAll();
  // Fonts can finish loading after the first measurement; measure again whenever they do.
  if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitAll);
  window.addEventListener('load', fitAll);
  window.addEventListener('resize', fitClosing);
  window.INVITATION.fitNames = fitAll;
})();
