'use strict';

/* Guest interactions that sit on top of the artwork:
 *   - each celebration card opens a sheet to save that event to a calendar (Google Calendar or an .ics file
 *     for Apple / Outlook) and to get directions; the sheet can also save every celebration at once
 *   - photographs (the portrait, and the wheel when the config lists photos) open full size
 *   - the two floating controls step aside while the guest scrolls or types
 *   - the drifting petals rest over the venue, RSVP and countdown, where guests read and type
 * Everything reads window.INVITATION (invitation-config.js). */
(() => {
  const data = window.INVITATION || {};
  const events = (data.events || []).filter(event => Number.isFinite(event.start));
  const zone = data.timeZone || 'Asia/Kolkata';
  const couple = data.couple || {};
  const names = [couple.first, couple.second].filter(Boolean).join(' & ');
  const venue = data.venue || {};
  const pageUrl = /^https?:/i.test(location.href) ? (data.share && data.share.url) || location.href.split('#')[0] : '';

  // ---- Calendar ---------------------------------------------------------------------------
  const stamp = time => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const longDate = time => new Intl.DateTimeFormat('en-GB', {timeZone: zone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(time);
  const zoneName = time => {
    const part = new Intl.DateTimeFormat('en-IN', {timeZone: zone, timeZoneName: 'short'}).formatToParts(time).find(p => p.type === 'timeZoneName');
    return part ? part.value : '';
  };
  const titleOf = event => event.title + (names ? ' · ' + names : '');
  const placeOf = event => event.venue || [venue.name, venue.address].filter(Boolean).join(', ');
  const detailsOf = event => [
    'You are warmly invited to the ' + event.title + (names ? ' of ' + names : '') + '.',
    pageUrl ? 'Invitation: ' + pageUrl : ''
  ].filter(Boolean).join('\n');
  // No end time in the config means none is invented: the entry starts and ends at the start time.
  const endOf = event => Number.isFinite(event.end) ? event.end : event.start;

  function googleLink(event) {
    const params = new URLSearchParams({action: 'TEMPLATE', text: titleOf(event), dates: stamp(event.start) + '/' + stamp(endOf(event)),
      details: detailsOf(event), location: placeOf(event), ctz: zone});
    return 'https://calendar.google.com/calendar/render?' + params.toString();
  }
  const icsText = value => String(value).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(line) {           // RFC 5545: lines longer than 75 octets continue on the next line after a space
    const out = []; let rest = line;
    while (rest.length > 68) { out.push(rest.slice(0, 68)); rest = " " + rest.slice(68); }
    out.push(rest); return out.join('\r\n');
  }
  function ics(list) {
    const now = stamp(Date.now());
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ManzoorAbida//Nikah Invitation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    for (const event of list) {
      lines.push('BEGIN:VEVENT', 'UID:' + event.id + '-' + stamp(event.start) + '@invitation', 'DTSTAMP:' + now,
        'DTSTART:' + stamp(event.start), 'DTEND:' + stamp(endOf(event)), 'SUMMARY:' + icsText(titleOf(event)),
        'LOCATION:' + icsText(placeOf(event)), 'DESCRIPTION:' + icsText(detailsOf(event)));
      if (pageUrl) lines.push('URL:' + pageUrl);
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function download(list, name) {
    const url = URL.createObjectURL(new Blob([ics(list)], {type: 'text/calendar;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url; a.download = name + '.ics'; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function directionsFor(event) {
    const own = event.venue && event.venue !== venue.address && event.venue !== venue.name;
    return own ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(event.venue) : venue.directionsUrl || '';
  }

  // Shared with save-date.js.
  window.invitationCalendar = {events, zone, googleLink, download, slug, longDate, placeOf};

  // ---- Event sheet ------------------------------------------------------------------------
  const cards = [...document.querySelectorAll('.event-card[data-event-id]')];
  const byId = new Map(events.map(event => [event.id, event]));
  let sheet;
  function buildSheet() {
    sheet = document.createElement('dialog');
    sheet.className = 'event-sheet';
    sheet.setAttribute('aria-labelledby', 'event-sheet-title');
    sheet.innerHTML = `
      <span class="sheet-grip" aria-hidden="true"></span>
      <img class="sheet-star" src="assets/images/Nikah-Star.png" alt="" width="26" height="26">
      <h2 id="event-sheet-title" class="sheet-title"></h2>
      <p class="sheet-when"><span class="sheet-date"></span><span class="sheet-time"></span></p>
      <p class="sheet-place"></p>
      <div class="sheet-actions">
        <a class="sheet-button primary sheet-google" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
          Add to Google Calendar</a>
        <button class="sheet-button sheet-ics" type="button">Apple / Outlook calendar (.ics)</button>
        <a class="sheet-button sheet-directions" target="_blank" rel="noopener noreferrer">Directions</a>
      </div>
      <button class="sheet-all" type="button"></button>
      <p class="sheet-status" role="status" aria-live="polite"></p>
      <button class="sheet-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>`;
    document.body.append(sheet);
    sheet.querySelector('.sheet-close').addEventListener('click', () => closeDialog(sheet));
    sheet.addEventListener('click', e => { if (e.target === sheet) closeDialog(sheet); });   // a tap on the dimmed backdrop
    const all = sheet.querySelector('.sheet-all');
    all.hidden = events.length < 2;
    all.textContent = 'Save all ' + (events.length === 2 ? 'both' : events.length) + ' celebrations (.ics)';
    all.addEventListener('click', () => { download(events, slug(names || 'celebrations') + '-celebrations'); say('Calendar file with every celebration downloaded.'); });
  }
  function say(text) { const s = sheet.querySelector('.sheet-status'); s.textContent = text; clearTimeout(s._t); s._t = setTimeout(() => { s.textContent = ''; }, 5000); }
  function openSheet(event, from) {
    if (!sheet) buildSheet();
    sheet._from = from;
    sheet.querySelector('.sheet-title').textContent = event.title;
    sheet.querySelector('.sheet-date').textContent = longDate(event.start);
    sheet.querySelector('.sheet-time').textContent = event.timeText + (zoneName(event.start) ? ' ' + zoneName(event.start) : '');
    const place = placeOf(event);
    sheet.querySelector('.sheet-place').textContent = place;
    sheet.querySelector('.sheet-place').hidden = !place;
    sheet.querySelector('.sheet-google').href = googleLink(event);
    const ics = sheet.querySelector('.sheet-ics');
    ics.onclick = () => { download([event], slug(event.title + ' ' + (names || ''))); say(event.title + ' calendar file downloaded.'); };
    const directions = sheet.querySelector('.sheet-directions');
    const where = directionsFor(event);
    directions.hidden = !where; if (where) directions.href = where;
    sheet.querySelector('.sheet-status').textContent = '';
    showDialog(sheet);
  }
  if (cards.length && events.length) {
    for (const card of cards) {
      const event = byId.get(card.dataset.eventId);
      if (!event) continue;
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-haspopup', 'dialog');
      card.setAttribute('aria-label', event.title + ', ' + event.dateText + ', ' + event.timeText + '. Add to calendar or get directions');
      card.classList.add('is-action');
      card.addEventListener('click', () => openSheet(event, card));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet(event, card); } });
    }
    const sub = document.querySelector('.timeline-subtext');
    if (sub && !document.querySelector('.events-hint')) {
      const hint = document.createElement('p');
      hint.className = 'events-hint';
      hint.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>Tap a celebration to add it to your calendar';
      sub.after(hint);
    }
  }

  // ---- Shared dialog behaviour --------------------------------------------------------------
  const motionOk = () => document.documentElement.classList.contains('motion-enabled');
  let scrollY = 0;
  function showDialog(dialog) {
    scrollY = window.scrollY;
    document.documentElement.classList.add('dialog-open');
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
    dialog.classList.remove('closing');
  }
  function closeDialog(dialog) {
    if (!dialog.open) return;
    const done = () => { dialog.classList.remove('closing'); if (dialog.open) dialog.close(); };
    if (motionOk()) { dialog.classList.add('closing'); setTimeout(done, 240); } else done();
  }
  document.addEventListener('close', e => {
    const dialog = e.target;
    if (!(dialog instanceof HTMLDialogElement)) return;
    document.documentElement.classList.remove('dialog-open');
    if (Math.abs(window.scrollY - scrollY) > 2) window.scrollTo({top: scrollY, behavior: 'instant'});
    dialog._from?.focus({preventScroll: true});
  }, true);
  document.addEventListener('cancel', e => {           // Esc: the same soft close as the button
    if (!(e.target instanceof HTMLDialogElement)) return;
    e.preventDefault(); closeDialog(e.target);
  }, true);

  // ---- Photographs, full size ------------------------------------------------------------------
  let box;
  const photos = () => {
    const seen = new Set(), list = [];
    for (const img of document.querySelectorAll('.gallery-wheel img, .main-couple-photo img')) {
      if (!img.currentSrc && !img.src) continue;
      const key = img.getAttribute('src');
      if (seen.has(key)) continue;
      seen.add(key); list.push(img);
    }
    return list;
  };
  function buildBox() {
    box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', 'Photograph');
    box.innerHTML = `
      <figure class="lightbox-figure"><img alt=""><figcaption></figcaption></figure>
      <button class="lightbox-nav prev" type="button" aria-label="Previous photograph"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button class="lightbox-nav next" type="button" aria-label="Next photograph"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button class="lightbox-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>`;
    document.body.append(box);
    box.querySelector('.lightbox-close').addEventListener('click', () => closeDialog(box));
    box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('lightbox-figure')) closeDialog(box); });
    box.querySelector('.prev').addEventListener('click', () => step(-1));
    box.querySelector('.next').addEventListener('click', () => step(1));
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    let startX = null;
    box.addEventListener('pointerdown', e => { startX = e.clientX; });
    box.addEventListener('pointerup', e => { if (startX != null && Math.abs(e.clientX - startX) > 48) step(e.clientX < startX ? 1 : -1); startX = null; });
  }
  let list = [], index = 0;
  function show(i) {
    index = (i + list.length) % list.length;
    const source = list[index];
    const img = box.querySelector('img');
    img.src = source.currentSrc || source.src;
    img.alt = source.alt || '';
    box.querySelector('figcaption').textContent = source.alt || '';
    box.querySelector('figcaption').hidden = !source.alt;
    box.querySelectorAll('.lightbox-nav').forEach(b => { b.hidden = list.length < 2; });
  }
  function step(d) { if (list.length > 1) show(index + d); }
  function openPhoto(img, from) {
    list = photos();
    if (!list.length) return;
    if (!box) buildBox();
    box._from = from;
    show(Math.max(0, list.findIndex(item => item.getAttribute('src') === img.getAttribute('src'))));
    showDialog(box);
  }
  const portraitArea = document.querySelector('.couple-photo-venue-background');
  const portrait = document.querySelector('.main-couple-photo img');
  if (portraitArea && portrait) {
    portraitArea.classList.add('is-action');
    portraitArea.tabIndex = 0;
    portraitArea.setAttribute('role', 'button');
    portraitArea.setAttribute('aria-label', 'View the portrait full size');
    portraitArea.addEventListener('click', () => openPhoto(portrait, portraitArea));
    portraitArea.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPhoto(portrait, portraitArea); } });
  }
  document.querySelector('.gallery-wheel')?.addEventListener('click', e => {
    const img = e.target.closest('img');
    if (img) openPhoto(img, img);
  });

  // ---- Floating controls: out of the way while scrolling ------------------------------------------
  const controls = document.querySelector('.motion-controls');
  if (controls) {
    let idle;
    window.addEventListener('scroll', () => {
      controls.classList.add('scrolling');
      clearTimeout(idle);
      idle = setTimeout(() => controls.classList.remove('scrolling'), 900);
    }, {passive: true});
  }

  // ---- Petals rest where guests read and type ------------------------------------------------------
  const garden = document.querySelector('.falling-garden');
  const quiet = document.querySelector('.section-3-location-countdown');
  if (garden && quiet && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => garden.classList.toggle('resting', entry.isIntersecting), {rootMargin: '0px 0px -35% 0px'}).observe(quiet);
  }
})();
