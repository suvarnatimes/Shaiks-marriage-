'use strict';

/* Sound (same approach as the Ram Mandir invitation). The tap on the carved doors plays the door-opening sound
 * (config music.introSound) and, inside the same tap, starts the song silently so the browser lets it play later;
 * the song begins from its start, fading in over music.fadeIn seconds, the moment the first slide fills the screen,
 * as the door sound fades under it (config music.song, looping). The round button switches the song off and on.
 * Nothing plays before the guest's tap. Both are plain <audio> elements: on some phones Web Audio routing stays silent. */
(() => {
  const settings = Object.assign({song: '', volume: 0.8, fadeIn: 2.4, introSound: ''}, (window.INVITATION_CONFIG || {}).music || {});
  const button = document.querySelector('.music-toggle');
  const holder = button && button.closest('.motion-controls');
  const songSrc = String(settings.song || '').trim();
  const introSrc = String(settings.introSound || '').trim();
  if (!songSrc) { if (holder) holder.remove(); }

  const level = Math.min(1, Math.max(0, Number(settings.volume) || 0.8));
  const fadeMs = Math.max(0, Number(settings.fadeIn) || 0) * 1000;
  const song = songSrc ? new Audio(songSrc) : null;
  const intro = introSrc ? new Audio(introSrc) : null;
  if (song) { song.loop = true; song.preload = 'none'; song.volume = level; }
  if (intro) { intro.preload = 'auto'; intro.volume = 1; }

  let wanted = true;     // the guest's choice; the button flips it
  let opened = false;    // the invitation is showing
  let blocked = false;   // the browser refused to start the song without a fresh tap
  let fade = 0;

  function show() {
    if (!button) return;
    const playing = Boolean(song) && wanted && opened && !blocked;
    button.classList.toggle('is-playing', playing);
    button.classList.toggle('is-blocked', blocked && wanted);
    button.setAttribute('aria-pressed', String(!wanted));
    const label = wanted && !blocked ? 'Pause music' : 'Play music';
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  function fadeIn() {
    cancelAnimationFrame(fade);
    const start = performance.now();
    song.volume = 0;
    const step = now => {
      const k = fadeMs ? Math.max(0, Math.min(1, (now - start) / fadeMs)) : 1;
      song.volume = Math.min(1, level * k * k);     // an ear-friendly curve: a soft start that swells
      if (k < 1) fade = requestAnimationFrame(step);
    };
    fade = requestAnimationFrame(step);
  }
  function play(fromStart) {
    if (!song || !wanted) return;
    if (fromStart) { try { song.currentTime = 0; } catch {} }
    song.muted = false;
    // iOS ignores volume on media elements: there the song starts at full level (its own first second is a fade).
    const started = song.play();
    fadeIn();
    if (started && started.then) {
      started.then(() => { blocked = false; show(); }, () => { blocked = true; show(); });
    }
    show();
  }
  function stop() {
    if (!song) return;
    cancelAnimationFrame(fade);
    song.pause();
    show();
  }

  // The tap on the doors (temple-gate.js): door sound now, and unlock the song for later.
  document.addEventListener('templegatetap', () => {
    opened = false;
    if (intro) { try { intro.currentTime = 0; } catch {} intro.volume = 1; const p = intro.play(); if (p && p.catch) p.catch(() => {}); }
    if (song && wanted) {
      song.preload = 'auto';
      song.muted = true;
      const p = song.play();
      if (p && p.then) p.then(() => { if (!opened) song.pause(); }, () => {});
    }
  });
  // The song starts once the doors clear and the home page arrives (templegateopen),
  // letting the full door-opening click + entrance music (intro.aac) play uninterrupted first.
  let arrival = 0;
  function begin() {
    clearTimeout(arrival);
    if (opened) return;
    opened = true;
    if (holder) holder.hidden = false;
    if (intro && !intro.paused) duck();
    play(true);
  }
  function duck() {
    const from = intro.volume, start = performance.now();
    const step = now => {
      const k = Math.max(0, Math.min(1, (now - start) / 1400));
      intro.volume = Math.max(0, Math.min(1, from * (1 - k)));
      if (k < 1) requestAnimationFrame(step); else intro.pause();
    };
    requestAnimationFrame(step);
  }
  document.addEventListener('templegateopening', event => {
    const detail = event.detail || {};
    clearTimeout(arrival);
    if (detail.instant) { begin(); return; }
  });
  // Start the home-page song as the doors finish opening and the courtyard fills the screen.
  document.addEventListener('templegateopen', begin);
  // Back at the closed doors (a return visit): silence until the next tap.
  document.addEventListener('templegateclosed', () => {
    clearTimeout(arrival);
    opened = false;
    if (intro) intro.pause();
    stop();
  });

  if (button) button.addEventListener('click', () => {
    if (blocked) { blocked = false; wanted = true; play(false); return; }
    wanted = !wanted;
    if (wanted) play(false); else stop();
  });
  // If the browser refused the song, the next tap anywhere starts it.
  document.addEventListener('pointerup', event => {
    if (blocked && wanted && opened && !(button && button.contains(event.target))) { blocked = false; play(false); }
  });
  // Quiet while the page is in the background; back on return if the guest had it on.
  document.addEventListener('visibilitychange', () => {
    if (!song || !opened) return;
    if (document.hidden) { cancelAnimationFrame(fade); song.pause(); }
    else if (wanted && !blocked) play(false);
  });
  window.addEventListener('pagehide', () => { if (song) song.pause(); if (intro) intro.pause(); });
  window.invitationMusic = {song, intro, get wanted() { return wanted; }, get blocked() { return blocked; }};
  show();
})();
