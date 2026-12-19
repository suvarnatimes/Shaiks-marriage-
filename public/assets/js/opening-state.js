'use strict';

// Shared motion switch. reducedMotion.matches is true while the guest has paused motion
// (or prefers reduced motion on their device); every animated part listens for 'change'.
const reducedMotion = new EventTarget();
let motionPaused = false;

Object.defineProperty(reducedMotion, 'matches', {
  get: () => motionPaused
});

function setMotionPaused(paused) {
  if (paused === motionPaused) return;
  motionPaused = paused;
  document.documentElement.classList.toggle('motion-enabled', !paused);
  reducedMotion.dispatchEvent(new Event('change'));
}

document.documentElement.classList.add('has-js', 'motion-enabled');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) setMotionPaused(true);

// Continuous CSS effects pause while the tab is hidden (the canvas/JS effects already stop on their own).
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('page-hidden', document.hidden));
