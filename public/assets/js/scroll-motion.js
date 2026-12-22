'use strict';
const within = (number, minimum=0, maximum=1) => Math.min(maximum, Math.max(minimum, number));
const shell = document.querySelector('.invitation');
const scaler = document.querySelector('.design-scaler');
const page = document.querySelector('.design-page');
const root = document.documentElement;
const all = selector => [...document.querySelectorAll(selector)];
const openingAnimations = new Set();
let openingArtReady = false;
let openingPlayed = false;

// The cover's entrance: letters unfold and the temple, sun, clouds and lanterns spring into place.
// arrive = ms until the cover fills the screen; the lanterns get their push once they have dropped onto their cords.
let arrivalTimer = 0, settleTimer = 0;
function startOpening(arrive = 0) {
  root.classList.add('opening-running');
  if (reducedMotion.matches) return;
  for (const animation of openingAnimations) animation.cancel();
  openingAnimations.clear();
  root.classList.remove('opening-replay');
  // Commit the class removal before restarting the CSS letter animations.
  const firstLetter = document.querySelector('.name-letter');
  if (firstLetter) void getComputedStyle(firstLetter).animationName;
  root.classList.add('opening-replay');
  openingPlayed = true;
  clearTimeout(arrivalTimer); clearTimeout(settleTimer);
  arrivalTimer = setTimeout(() => document.dispatchEvent(new Event('coverarrive')), Math.max(0, arrive) + 2000);
  root.classList.remove('opening-settled');
  settleTimer = setTimeout(() => root.classList.add('opening-settled'), Math.max(0, arrive) + 5200);
  const now=document.timeline.currentTime;
  const settingsMap = typeof entranceSettings !== 'undefined' ? entranceSettings : {};
  for (const [selector,settings] of Object.entries(settingsMap)) {
    const layer=document.querySelector('.'+selector);
    if (!layer || !layer.animate || window.scrollY>100) continue;
    const displacement=springSamples[settings.bounce || 0];
    const from=settings.from, center=layer.matches('.flag,.sun')?'translateX(-50%) ':'';
    const frames=displacement.map(progress=>({
      transform:center+'translateY('+((from.y||0)*(1-progress))+'px) scale('+(1+((from.scale??1)-1)*(1-progress))+')',
      opacity:within(1+((from.opacity??1)-1)*(1-progress))
    }));
    const animation=layer.animate(frames,{duration:1000*settings.duration,delay:1000*settings.delay,fill:'backwards'});
    if(now!==null) animation.startTime=now;
    openingAnimations.add(animation);
    animation.finished.catch(()=>{}).finally(()=>openingAnimations.delete(animation));
  }
}
function clearOpening() {
  clearTimeout(arrivalTimer); clearTimeout(settleTimer);
  for (const animation of openingAnimations) animation.cancel();
  openingAnimations.clear();
  root.classList.remove('opening-replay','opening-running');
}
function startOpeningWhenVisible() {
  if (document.hidden) return;
  document.removeEventListener('visibilitychange', startOpeningWhenVisible);
  if (!openingPlayed) startOpening();
}
// The doors start to swing: the cover behind them comes alive, so it is complete once fully revealed.
document.addEventListener('templegateopening', event => {
  openingPlayed = false;
  resize();
  const detail = event.detail || {};
  if (detail.instant) { root.classList.add('opening-running'); openingPlayed = true; return; }
  if (document.hidden) { document.addEventListener('visibilitychange', startOpeningWhenVisible); return; }
  startOpening(detail.arrive || 0);
});
document.addEventListener('templegateopen', () => { root.classList.add('arrived'); resize(); startOpeningWhenVisible(); });
document.addEventListener('templegateclosed', () => { root.classList.remove('arrived'); clearOpening(); });
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    root.classList.remove('opening-replay');
    for (const animation of openingAnimations) animation.cancel();
  }
});
const openingArt = all('.temple img,.bell-frame img,.ring-bell img');
Promise.race([
  Promise.allSettled([document.fonts.ready,...openingArt.map(image=>image.decode())]),
  new Promise(resolve=>setTimeout(resolve,950))
]).then(()=>{ openingArtReady = true; });

// Layout-space positions, independent of the moving elements' painted bounds.
// Elements inside the scaled design page are measured in design pixels and multiplied by the scale;
// elements in the flowing sections below it are measured in real pixels.
function layoutTopWithin(el, boundary) {
  let top=0;
  while (el && el!==boundary) { top+=el.offsetTop; el=el.offsetParent; }
  return top;
}
const tracks=[];
const revealGroups = new Map();
const neutral={translate:'0px 0px',rotate:'0deg',scale:'1',opacity:1};
function pose(x,y,angle,scale,opacity) {
  return {translate:x+'px '+y+'px',rotate:angle+'deg',scale:String(scale),opacity};
}
function addTrack(el,frames,{anchor=el,mode='background'}={}) {
  if (!el || !el.animate) return;
  const animation=el.animate(frames,{duration:1000,fill:'both',easing:'linear'});
  animation.pause();
  animation.currentTime=0;
  tracks.push({anchor,mode,animation,last:-1,top:0,height:1});
}
// One-time reveals (as in the Ram Mandir invitation): a piece waits unseen in its starting pose (class rv, see
// layout.css) and eases into place when its anchor scrolls into view. Only compositor properties move.
// With motion paused the classes do nothing and everything is simply there.
const revealObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    revealObserver.unobserve(entry.target);
    for (const element of revealGroups.get(entry.target) || []) {
      element.classList.add('rv-in');
      element.addEventListener('transitionend', e => { if (e.target === element && e.propertyName === 'translate') element.classList.add('rv-done'); });
    }
    revealGroups.delete(entry.target);
  }
}, {rootMargin: '0px 0px -9% 0px', threshold: 0.04});
function reveal(element, {anchor = element, delay = 0, x = 0, y = 26, rotate = 0, scale = 1, opacity = 0, duration = 1050} = {}) {
  if (!element || element.classList.contains('rv')) return;
  element.classList.add('rv');
  const set = (name, value) => element.style.setProperty(name, value);
  set('--rv-delay', delay + 'ms'); set('--rv-d', duration + 'ms');
  set('--rv-x', x + 'px'); set('--rv-y', y + 'px'); set('--rv-r', rotate + 'deg');
  set('--rv-s', String(scale)); set('--rv-o', String(opacity));
  if (!revealGroups.has(anchor)) { revealGroups.set(anchor, []); revealObserver.observe(anchor); }
  revealGroups.get(anchor).push(element);
}
// The reference design's reveals: the family card's lines rise in turn with the two names coming in from either
// side, headings lift and straighten, the celebration cards swing in from alternate sides with their lines
// following, the countdown tiles rise one after another and the sign-off is written in.
function makeReveals() {
  all('.god-details > *, .family-details > *').forEach((el, i) => {
    const name = el.matches('.groom-name,.bride-name');
    reveal(el, {x: name ? (el.matches('.groom-name') ? -28 : 28) : 0, y: name ? 36 : 28, scale: name ? .94 : 1, opacity: .25, delay: Math.min(i * 55, 330), duration: 780});
  });
  all('.timeline-heading,.meet-couple-heading,.save-date-title,.map-heading,.countdown-panel .timer-heading').forEach(el =>
    reveal(el, {y: 50, rotate: -2, scale: .91, opacity: .2, duration: 820}));
  all('.timeline-subtext,.events-hint,.photo-gallery-text p,.story-names,.story-copy,.save-date-eyebrow').forEach(el =>
    reveal(el, {y: 30, scale: .98, opacity: .25, duration: 780}));
  all('.all-events > *').forEach((card, i) => {
    const side = i % 2 ? 1 : -1;
    reveal(card, {x: 52 * side, y: 64, rotate: 7 * side, scale: .88, opacity: .25, duration: 950});
    [...card.querySelectorAll('[role="heading"],.event-details > div')].forEach((part, n) =>
      reveal(part, {anchor: card, y: 20, opacity: .2, delay: 160 + n * 80, duration: 780}));
  });
  all('.lotus-icon-event,.top-design-image,.bottom-design-image,.countdown-divider,.story-star').forEach(el =>
    reveal(el, {y: 28, rotate: -6, scale: .78, opacity: .3, duration: 780}));
  // Save the Date: each card rises with a slight turn, its buttons follow.
  all('.save-date').forEach(section => {
    const scratch = section.querySelector('.scratch-card');
    if (scratch) {
      reveal(scratch, {y: 46, rotate: -3, scale: .9, opacity: .2, duration: 950});
      section.querySelectorAll('.scratch-reveal,.save-date-actions').forEach((el, i) => reveal(el, {anchor: scratch, y: 20, delay: 260 + i * 120, duration: 780}));
    }
  });
  // Venue and RSVP.
  // The portrait pops in as it comes into view and pops out as it leaves (layout.css .pop / .pop-in), every time.
  const portrait = document.querySelector('.couple-photo-venue-background');
  if (portrait) {
    portrait.classList.add('pop');
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .35) portrait.classList.add('pop-in');
      else if (entry.intersectionRatio <= .1) portrait.classList.remove('pop-in');
    }, {threshold: [0, .1, .35, .6]}).observe(portrait);
  }
  all('.map-panel,.address-panel,.rsvp-form form,.share-row').forEach(el => reveal(el, {y: 30}));
  // The sign-off: the star turns in, "We look forward…" rises, the names are written in.
  const closing = document.querySelector('.closing');
  if (closing) [...closing.children].forEach((el, i) => reveal(el, {anchor: closing,
    y: el.matches('.closing-names') ? 30 : 18, rotate: el.matches('.closing-star') ? -30 : 0,
    scale: el.matches('.closing-names') ? .94 : el.matches('.closing-star') ? .6 : 1, delay: 120 + i * 160, duration: 1000}));
  // Countdown: the date, then the four tiles rising one after another; the credit last.
  all('.countdown-panel .timer-date,.timer-message').forEach(el => reveal(el, {y: 22, delay: 120}));
  const timer = document.querySelector('.countdown-timer');
  all('.countdown-timer > [data-unit]').forEach((el, i) => reveal(el, {anchor: timer, y: 30, scale: .86, delay: 120 + i * 95, duration: 900}));
  all('.credit').forEach(el => reveal(el, {anchor: timer || el, y: 10, delay: 900, duration: 1200}));
  all('.creator-card').forEach(el => reveal(el, {y: 26, scale: .96, opacity: .18, duration: 900}));
}
const story=document.querySelector('.story-copy');
const words=[...story.children];
const wheel=document.querySelector('.gallery-wheel');
const stage=document.querySelector('.gallery-stage');
const cue=document.querySelector('.scroll-cue');
function makeTracks() {
  tracks.forEach(track=>track.animation.cancel());
  tracks.length=0;
  if(reducedMotion.matches) return;
  // The names part as the guest scrolls on (as in the reference design): Zayd up-left, Amina up-right.
  for (const [selector,x,y,angle,sz,opacity] of [
    ['.groom',-38,-38,-3,.94,.95],['.joining-text',0,-29,0,.96,.96],['.bride',38,-38,3,.94,.95],
    ['.temple',0,42,0,1.035,1],['.mountain',0,98,0,1.09,1],['.sun',-22,120,0,1.16,1],
    ['.cloud',38,72,0,1.1,.92],['.birds',-22,82,0,1.04,1],
    ['.bell-frame',0,-22,0,1.1,1],['.spray-left',-9,16,14,1.09,1],['.spray-right',9,15,-14,1.09,1]
  ]) { const el=document.querySelector(selector); if(el) addTrack(el,[neutral,pose(x,y,angle,sz,opacity)],{mode:'hero'}); }
  all('.ring-bell').forEach((el,i)=>{
    const a=i%2?-1:1;
    addTrack(el,[{rotate:'0deg'},{rotate:(7*a)+'deg',offset:.29},{rotate:(-6*a)+'deg',offset:.66},{rotate:(4*a)+'deg'}],{mode:'hero'});
  });
  all('.frame-background > .fill img,.main-couple-photo img,.venue-background-photo-frame-arch img').forEach(el=>{
    const anchor=el.closest('.frame-background,.main-couple-photo,.venue-background-photo-frame-arch');
    if(anchor) addTrack(el,[pose(0,12,0,1.035,1),neutral,pose(0,-9,0,1.035,1)],{mode:'background',anchor});
  });
  // Long scenes have continuous reversible scroll parallax rather than one-time reveals.
  for(const [selector,range] of [['.peacock-background-2',18],['.peacock-pillar-background',14]]) {
    const el=document.querySelector(selector);
    if(el) addTrack(el,[{translate:'0px '+range+'px',scale:'1.015'},{translate:'0px '+(-range)+'px',scale:'1.005'}],{mode:'background'});
  }
  // Keep the top of the mandap artwork at or above the section boundary.
  const mandap = document.querySelector('.mandap-background');
  addTrack(mandap, [
    {translate:'0px 0px',scale:'1.021'},
    {translate:'0px -23px',scale:'1.021'}
  ]);
}
let scale=1,viewHeight=0,scrollLimit=0,storyTop=0,galleryTop=0,galleryHeight=0;
let queued=false,dirty=true,wordCount=-1;
function topOf(el) {
  if (page.contains(el)) return scaler.offsetTop+layoutTopWithin(shell,document.body)+layoutTopWithin(el,page)*scale;
  return layoutTopWithin(el,document.body);
}
function heightOf(el) { return el.offsetHeight*(page.contains(el)?scale:1); }
function measure() {
  const width=shell.clientWidth, designWidth=page.offsetWidth;
  const height=document.documentElement.clientHeight;
  // A collapsed viewport (hidden tab, pane being resized) must not poison the layout.
  if(!width || !designWidth || !height) { dirty=true; return; }
  scale=Math.min(1, width/designWidth);
  // --k is how much the artwork is shrunk: text inside it uses max(design size, real size * --k) so it never
  // drops below a readable size on narrow phones.
  page.style.setProperty('--k',(1/scale).toFixed(4));
  page.style.transform='scale('+scale+')';
  scaler.style.height=Math.ceil(page.offsetHeight*scale)+'px';
  viewHeight=height;
  scrollLimit=Math.max(0,document.documentElement.scrollHeight-viewHeight);
  storyTop=topOf(story);
  galleryTop=topOf(stage);
  galleryHeight=heightOf(stage);
  for(const track of tracks){
    track.top=topOf(track.anchor);
    track.height=Math.max(1,heightOf(track.anchor));
  }
  dirty=false;
}
function progressAt(track,y) {
  if(track.mode==='hero') return within(y/Math.max(230,Math.min(viewHeight*.63,490*scale)));
  return within((y+viewHeight-track.top)/(viewHeight+track.height));
}
function render() {
  queued=false;
  if(dirty) measure();
  if(dirty) return;
  const y=within(window.scrollY,0,scrollLimit);
  for(const track of tracks){
    const time=Math.round(progressAt(track,y)*1000);
    if(Number.isFinite(time) && time!==track.last){ track.animation.currentTime=time; track.last=time; }
  }
  cue.style.opacity=String(1-within(y/95));
  cue.style.visibility=y>=95?'hidden':'visible';
  const galleryProgress=within((y+viewHeight*.94-galleryTop)/(viewHeight*.74+galleryHeight));
  wheel.style.transform='rotate('+((reducedMotion.matches?0:galleryProgress*180))+'deg)';
  const storyProgress=within((y+viewHeight*.93-storyTop)/(viewHeight*.38+story.offsetHeight*scale));
  const next=Math.floor(storyProgress*words.length);
  if(next!==wordCount) {
    const lo=wordCount<0?0:Math.min(wordCount,next),hi=wordCount<0?words.length:Math.max(wordCount,next);
    for(let i=lo;i<hi;i++) words[i].style.color=i<next?'#5f250f':'#8b5035';
    wordCount=next;
  }
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(render);}}
function resize(){dirty=true;schedule();}
makeTracks();
makeReveals();
render();
const sizes=new ResizeObserver(resize);
sizes.observe(page); sizes.observe(shell);
document.fonts.ready.then(resize);
window.addEventListener('resize',resize,{passive:true});
window.addEventListener('orientationchange',resize);
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('pageshow',resize);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) resize(); });
document.addEventListener('templegateopen',resize);
reducedMotion.addEventListener('change',()=>{makeTracks();resize();});
