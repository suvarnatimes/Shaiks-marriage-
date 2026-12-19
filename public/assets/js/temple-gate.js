'use strict';

/* The carved-door entrance, as one continuous camera move.
 *   closed     the doors wait: lamps breathe, a glint crosses the lattice
 *   unlocking  the brass rosette turns once around its centre and releases a ring of light
 *   opening    the leaves swing inward on their outer hinges; light pours through, then the courtyard appears
 *   passing    the camera walks through the doorway: the arch grows past the edges of the screen while the
 *              courtyard beyond comes up to full size (the far scene grows slower than the near doorway)
 *   open       the invitation, at rest; scrolling and focus are handed back
 * The whole doorway is the button; a hand on the brass handle shows where to tap. A guest who comes back to the
 * invitation (the link tapped again, the tab restored from memory, or a long time away) starts again at the doors.
 * Events on document: templegatetap (inside the tap itself, so sound may start), templegateopening (the walk-through
 * starts; detail.arrive = ms until the cover fills the screen), templegateopen (fully revealed), templegateclosed.
 * The file name is inherited from the engine this design was built on. */
(() => {
  const gate = document.querySelector('.temple-gate');
  const content = document.getElementById('invitation-content');
  if (!gate || !content) return;
  const trigger = gate.querySelector('.gate-trigger');
  const invitation = content.querySelector('.invitation');
  const root = document.documentElement;
  const stage = gate.querySelector('.gate-stage');
  const leaves = [...gate.querySelectorAll('.gate-leaf')];
  const part = name => leaves.map(leaf => leaf.querySelector(name));
  const rosettes = part('.leaf-rosette img'), shades = part('.leaf-shade'), rims = part('.leaf-rim'), sheens = part('.leaf-sheen i');
  const glow = gate.querySelector('.gate-glow');
  const bloom = gate.querySelector('.gate-bloom');
  const spill = gate.querySelector('.gate-spill');
  const pulse = gate.querySelector('.gate-pulse');
  const status = gate.querySelector('.gate-status');
  const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');

  // The doorway inside the 1024×1536 painting, and where the eye rests on the cover behind it.
  const DOORWAY = {x: 186 / 1024, y: 318 / 1536, w: 654 / 1024, h: 922 / 1536};
  const FOCUS = 1.22;        // the pavilion's entrance on the cover: this many cover-widths down from its top
  const FAR = 0.8;           // the courtyard starts at this size and grows to 1 as the guest walks in
  const TIME = {turn: 1400, rest: 90, swing: 2500, walkAfter: 950, walk: 2250};
  const HEAVY = 'cubic-bezier(.42,0,.16,1)';   // a heavy door: slow to start, a long glide, a soft stop

  const running = new Set();      // live animations, cancelled on reset
  const timers = new Set();       // pending timeouts, cleared on reset
  let state = 'closed';
  let openedOnce = false;

  const decode = image => (image.decode ? image.decode() : Promise.resolve()).catch(() => {});
  const settle = (promise, ms) => Promise.race([promise, new Promise(resolve => { const t = setTimeout(resolve, ms); timers.add(t); })]);
  // Preload the moving layers and the cover art; a slow or failed asset only delays the sequence by a bounded time.
  const artworkReady = Promise.all([...gate.querySelectorAll('img')].map(decode));
  const coverReady = Promise.all([
    document.fonts.ready.catch(() => {}),
    ...[...invitation.querySelectorAll('.sky-clound-sun-bird-bell img, .temple-background img')].map(decode)
  ]);

  let speed = 1;
  function hurry() {
    if (speed !== 1 || state === 'closed' || state === 'open') return;
    speed = 4;
    for (const animation of running) if (animation.playState !== 'finished') animation.playbackRate = speed;
    for (const t of [...pendingWaits]) { clearTimeout(t.timer); const left = Math.max(0, t.until - performance.now()) / speed; t.timer = setTimeout(t.done, left); }
  }
  const pendingWaits = new Set();
  function track(animation) {
    if (speed !== 1) animation.playbackRate = speed;
    // Kept until the entrance is over: a finished animation still holds its last frame (fill: both),
    // so it has to stay on the list to be cancelled before the doors are shown again.
    running.add(animation);
    animation.finished.catch(() => {});
    return animation;
  }
  const play = (element, frames, options) => track(element.animate(frames, {fill: 'both', ...options}));
  function wait(ms) {
    return new Promise(resolve => {
      const entry = {until: performance.now() + ms, done: null, timer: 0};
      entry.done = () => { pendingWaits.delete(entry); resolve(); };
      entry.timer = setTimeout(entry.done, ms / speed);
      pendingWaits.add(entry);
    });
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let pageTheme = '';
  function lock() {
    if (themeMeta && themeMeta.content !== '#150b05') { pageTheme = themeMeta.content; themeMeta.content = '#150b05'; }
    history.scrollRestoration = 'manual';
    root.classList.add('temple-gate-locked');
    window.scrollTo({top: 0, behavior: 'instant'});
    content.inert = true;
    gate.hidden = false;
  }
  function release() {
    for (const animation of running) animation.cancel();
    running.clear();
  }
  function reveal() {
    state = 'open';
    const replay = openedOnce;
    openedOnce = true;
    gate.hidden = true;
    speed = 1;
    release();   // the doors are out of sight; every layer goes back to its closed pose for the next replay
    delete gate.dataset.phase;
    if (themeMeta && pageTheme) themeMeta.content = pageTheme;
    content.style.removeProperty('transform');
    root.classList.remove('temple-gate-locked');
    content.inert = false;
    window.scrollTo({top: 0, behavior: 'instant'});
    invitation.focus({preventScroll: true});
    if (status) status.textContent = 'Invitation opened';
    document.dispatchEvent(new CustomEvent('templegateopen', {detail: {replay}}));
  }
  // Where the cover sits while it is seen through the doorway, and how far the arch must grow to clear the screen.
  function sightline() {
    const frame = stage.getBoundingClientRect();
    const cover = invitation.getBoundingClientRect();
    if (!frame.width || !cover.width) return null;
    const doorway = {w: frame.width * DOORWAY.w, h: frame.height * DOORWAY.h};
    const centreY = frame.top + frame.height * (DOORWAY.y + DOORWAY.h / 2);
    const far = Math.min(1, Math.max(FAR, doorway.w / cover.width * 1.08));
    const drop = centreY - far * (cover.top + cover.width * FOCUS);
    const reach = Math.max(centreY, innerHeight - centreY);
    const fill = cover.width / doorway.w;                 // the doorway is exactly as wide as the cover at this size
    const grow = Math.max(fill * 1.2, 2 * reach / doorway.h) * 1.04;
    return {far: 'translateY(' + drop.toFixed(2) + 'px) scale(' + far.toFixed(4) + ')', fill: fill * .985, grow};
  }

  async function open() {
    if (state !== 'closed') { hurry(); return; }   // a second tap never restarts the sequence; it quickens it
    state = 'unlocking';
    trigger.setAttribute('aria-disabled', 'true');
    if (status) status.textContent = 'Opening the doors';
    window.scrollTo({top: 0, behavior: 'instant'});
    const instant = prefersReduced.matches || !gate.animate || !stage.animate;
    try {
      if (instant) { gate.dataset.phase = 'passing'; document.dispatchEvent(new CustomEvent('templegateopening', {detail: {arrive: 0, instant: true}})); return; }
      gate.dataset.phase = 'unlocking';
      await settle(artworkReady, 4000);
      if (state !== 'unlocking') return;

      // 1. The rosette turns once; a glint follows it across the lattice and a ring of light is released.
      const turn = rosettes.map(image => play(image, [
        {transform: 'rotate(0deg)', filter: 'drop-shadow(0 2px 3px #030a05b3) brightness(1)', easing: 'cubic-bezier(.62,0,.24,1)'},
        {transform: 'rotate(360deg)', filter: 'drop-shadow(0 2px 3px #030a05b3) brightness(1.26)', offset: .86, easing: 'ease-out'},
        {transform: 'rotate(360deg)', filter: 'drop-shadow(0 2px 3px #030a05b3) brightness(1)'}
      ], {duration: TIME.turn}));
      sheens.forEach((sheen, index) => play(sheen, [{transform: 'translateX(-140%)'}, {transform: 'translateX(320%)'}],
        {duration: 1500, delay: 250 + index * 260, easing: 'cubic-bezier(.4,0,.3,1)'}));
      play(pulse, [
        {transform: 'translate(-50%,-50%) scale(.55)', opacity: 0},
        {opacity: .95, offset: .14},
        {transform: 'translate(-50%,-50%) scale(4.4)', opacity: 0}
      ], {duration: 1150, delay: TIME.turn * .74, easing: 'cubic-bezier(.16,.6,.3,1)'});
      await turn[0].finished;
      await wait(TIME.rest);
      if (state !== 'unlocking') return;

      // 2. The leaves swing inward. Light first, then the courtyard as the eye adjusts.
      await settle(coverReady, 2500);
      if (state !== 'unlocking') return;
      const sight = sightline();
      if (!sight) return;
      state = 'opening';
      content.style.transform = sight.far;
      gate.dataset.phase = 'opening';
      const swings = leaves.map((leaf, index) => {
        const turnTo = index === 0 ? 1 : -1;
        return play(leaf, [
          {transform: 'rotateY(0deg)', easing: 'cubic-bezier(.4,0,.6,1)'},
          {transform: 'rotateY(' + 3.2 * turnTo + 'deg)', offset: .13, easing: HEAVY},
          {transform: 'rotateY(' + 85 * turnTo + 'deg)', offset: .92, easing: 'ease-out'},
          {transform: 'rotateY(' + 86.5 * turnTo + 'deg)'}
        ], {duration: TIME.swing, delay: index * 90}).finished;
      });
      const light = {duration: TIME.swing, easing: 'linear'};
      shades.forEach((shade, index) => play(shade, [{opacity: 0}, {opacity: .1, offset: .16}, {opacity: .5, offset: .7}, {opacity: .62}], {...light, delay: index * 90}));
      rims.forEach((rim, index) => play(rim, [{opacity: 0}, {opacity: 1, offset: .1}, {opacity: .85, offset: .45}, {opacity: .4}], {...light, delay: index * 90}));
      play(glow, [{opacity: 1}, {opacity: 1, offset: .14}, {opacity: .42, offset: .46}, {opacity: 0, offset: .8}, {opacity: 0}], light);
      play(bloom, [{opacity: 0, transform: 'scaleX(.08)'}, {opacity: .24, transform: 'scaleX(.12)', offset: .16}, {opacity: .4, transform: 'scaleX(.75)', offset: .6}, {opacity: .18, transform: 'scaleX(1)'}], light);
      play(spill, [{opacity: 0, transform: 'scaleX(.04)'}, {opacity: .8, transform: 'scaleX(.2)', offset: .22}, {opacity: .85, transform: 'scaleX(.74)', offset: .62}, {opacity: .7, transform: 'scaleX(1)'}], light);
      await wait(TIME.walkAfter);
      if (state !== 'opening') return;

      // 3. The camera walks through: the doorway grows past the screen, the courtyard rises to full size.
      state = 'passing';
      gate.dataset.phase = 'passing';
      // The courtyard reaches full size just as the doorway becomes as wide as the screen (ARRIVE), so the
      // doorway never shows anything but the cover; after that only the arch moves on, past the edges, and fades.
      const ARRIVE = .6;
      document.dispatchEvent(new CustomEvent('templegateopening', {detail: {arrive: TIME.walk * ARRIVE / speed}}));
      const through = play(stage, [
        {transform: 'scale(1)', easing: 'cubic-bezier(.34,0,.7,.62)'},
        {transform: 'scale(' + sight.fill.toFixed(3) + ')', offset: ARRIVE, easing: 'cubic-bezier(.4,.25,.45,1)'},
        {transform: 'scale(' + sight.grow.toFixed(3) + ')'}
      ], {duration: TIME.walk});
      const clear = play(stage, [{opacity: 1}, {opacity: 1, offset: ARRIVE - .04}, {opacity: 0}], {duration: TIME.walk, easing: 'linear'});
      const approach = play(content, [{transform: sight.far}, {transform: 'translateY(0px) scale(1)'}],
        {duration: TIME.walk * ARRIVE, easing: 'cubic-bezier(.32,0,.3,1)'});
      await Promise.all([through.finished, clear.finished, approach.finished, ...swings]);
      if (state !== 'passing') return;
    } catch (error) {
      if (state !== 'closed') console.warn('Entrance: animation skipped', error);
    } finally {
      if (state !== 'closed') reveal();
    }
  }

  function reset({focus = true} = {}) {
    state = 'closed';
    release();
    for (const t of timers) clearTimeout(t);
    timers.clear();
    for (const t of pendingWaits) clearTimeout(t.timer);
    pendingWaits.clear();
    speed = 1;
    delete gate.dataset.phase;
    content.style.removeProperty('transform');
    trigger.removeAttribute('aria-disabled');
    lock();
    if (status) status.textContent = 'Doors closed. Tap the doors to open the invitation.';
    document.dispatchEvent(new Event('templegateclosed'));
    if (focus) trigger.focus({preventScroll: true});
  }

  trigger.addEventListener('click', () => {
    // Sound has to start inside the tap itself (music.js listens).
    if (state === 'closed') document.dispatchEvent(new Event('templegatetap'));
    open();
  });
  // Back to the closed doors when the guest returns: the page restored from the back/forward cache, the link
  // opened again in the same tab, or the invitation left in the background for more than ten minutes.
  let hiddenSince = 0;
  const backToDoors = () => { if (state === 'open') reset({focus: false}); else window.scrollTo({top: 0, behavior: 'instant'}); };
  window.addEventListener('pageshow', event => { if (event.persisted) backToDoors(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenSince = Date.now(); return; }
    if (hiddenSince && Date.now() - hiddenSince > 10 * 60 * 1000) backToDoors();
    hiddenSince = 0;
  });
  // Once the doors are moving, a tap anywhere on them hurries the rest of the entrance.
  gate.addEventListener('pointerdown', event => { if (state !== 'closed' && !trigger.contains(event.target)) hurry(); });
  // The painting fades in once decoded, instead of arriving in pieces on a slow connection.
  settle(artworkReady, 2500).then(() => gate.classList.add('ready'));
  window.addEventListener('pagehide', () => { for (const t of timers) clearTimeout(t); });
  document.addEventListener('templegatereplay', () => reset());
  prefersReduced.addEventListener?.('change', () => { if (prefersReduced.matches && state !== 'closed' && state !== 'open') { for (const a of running) a.finish(); } });

  window.templeGate = {open, reset, get state() { return state; }};
  lock();
})();
