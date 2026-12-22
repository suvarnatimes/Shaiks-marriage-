import { useEffect, useState } from 'react';

declare global {
  interface Window {
    __nikahScriptsBooted?: boolean;
    __nikahScriptsReady?: boolean;
  }
}

const INVITATION_SCRIPTS: Array<{ src: string; dataset?: Record<string, string> }> = [
  { src: '/assets/js/invitation-data.js' },
  { src: '/assets/js/temple-gate.js' },
  { src: '/assets/js/entrance.js' },
  { src: '/assets/js/scroll-motion.js' },
  { src: '/assets/js/effects.js' },
  { src: '/assets/js/countdown.js' },
  { src: '/assets/js/venue-and-rsvp.js' },
  { src: '/assets/js/interactions.js' },
  { src: '/assets/js/save-date.js' },
  { src: '/assets/js/music.js' },
  {
    src: '/assets/js/auto-scroll.js',
    dataset: {
      ready: '.opening-settled',
      bg: '#24543f',
      ring: '#f1dca8',
    },
  },
];

function injectOrderedScript(src: string, dataset?: Record<string, string>): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[data-invitation-script="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.invitationScript = src;
    if (dataset) {
      for (const [key, value] of Object.entries(dataset)) {
        script.dataset[key] = value;
      }
    }
    script.onload = () => resolve();
    script.onerror = (err) => {
      console.error(`Failed to load ${src}`, err);
      resolve();
    };
    document.body.appendChild(script);
  });
}

export default function App() {
  const [scriptsReady, setScriptsReady] = useState<boolean>(() => Boolean(window.__nikahScriptsReady));

  useEffect(() => {
    if (window.__nikahScriptsReady) {
      setScriptsReady(true);
      return;
    }
    if (window.__nikahScriptsBooted) {
      const check = window.setInterval(() => {
        if (window.__nikahScriptsReady) {
          window.clearInterval(check);
          setScriptsReady(true);
        }
      }, 50);
      return () => window.clearInterval(check);
    }
    window.__nikahScriptsBooted = true;

    let cancelled = false;
    // Append all scripts together with async=false so they download in parallel
    // and execute strictly in order—guaranteeing scroll-motion.js, entrance.js,
    // and music.js are all attached before the guest can tap the carved doors.
    Promise.all(INVITATION_SCRIPTS.map((item) => injectOrderedScript(item.src, item.dataset))).then(() => {
      window.__nikahScriptsReady = true;
      if (!cancelled) setScriptsReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const groomLetters = ['M', 'a', 'n', 'z', 'o', 'o', 'r'];
  const brideLetters = ['A', 'b', 'i', 'd', 'a'];

  return (
    <>
      {/* Carved green-and-gold double doors entrance */}
      <div
        className="temple-gate"
        role="dialog"
        aria-modal="true"
        aria-label="Invitation entrance"
        data-loading={scriptsReady ? undefined : 'true'}
      >
        <div className="gate-stage">
          <div className="gate-glow" aria-hidden="true" />
          <div className="gate-leaf gate-leaf-left" aria-hidden="true">
            <img src="/assets/images/Nikah-Door-Left.webp" width={327} height={922} alt="" referrerPolicy="no-referrer" />
            <span className="leaf-rim" />
            <span className="leaf-rosette">
              <img src="/assets/images/Nikah-Door-Rosette.webp" width={204} height={204} alt="" referrerPolicy="no-referrer" />
            </span>
            <span className="leaf-sheen"><i /></span>
            <span className="leaf-shade" />
          </div>
          <div className="gate-leaf gate-leaf-right" aria-hidden="true">
            <img src="/assets/images/Nikah-Door-Right.webp" width={327} height={922} alt="" referrerPolicy="no-referrer" />
            <span className="leaf-rim" />
            <span className="leaf-rosette">
              <img src="/assets/images/Nikah-Door-Rosette.webp" width={204} height={204} alt="" referrerPolicy="no-referrer" />
            </span>
            <span className="leaf-sheen"><i /></span>
            <span className="leaf-shade" />
          </div>
          <img
            className="gate-wall"
            src="/assets/images/Nikah-Door-Wall.webp"
            width={1024}
            height={2400}
            fetchPriority="high"
            alt="Carved green doors with a brass rosette inside a marble arch"
            referrerPolicy="no-referrer"
          />
          <div className="gate-lamp gate-lamp-left" aria-hidden="true" />
          <div className="gate-lamp gate-lamp-right" aria-hidden="true" />
          <div className="gate-spill" aria-hidden="true" />
          <div className="gate-bloom" aria-hidden="true" />
          <div className="gate-pulse" aria-hidden="true" />
          <div className="tap-cue" aria-hidden="true">
            <span className="tap-ring" />
            <span className="tap-ripple" />
            <span className="tap-ripple" />
            <svg className="tap-hand" viewBox="0 0 64 64" width="64" height="64">
              <path
                d="M25.5 33.5V12.8a4.3 4.3 0 018.6 0v15.4l.2-3.4a4.1 4.1 0 018.2.2v4.1a4 4 0 017.9.6v3.2a3.9 3.9 0 017.7.6v8.9c0 9.5-6.6 15.6-15.9 15.6h-3.3c-5.3 0-8.6-2.2-11.6-6.1l-8.4-11a4.2 4.2 0 016.4-5.4z"
                fill="#fff6e2"
                stroke="#3b220d"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path d="M34.1 28.2v8M42.5 29.2v7.2M50.4 33.1v5.4" stroke="#3b220d" strokeWidth="2.3" strokeLinecap="round" />
            </svg>
          </div>
          <p className="tap-label" aria-hidden="true">
            <span className="tap-label-text" data-field="entrance-button">Tap to open</span>
          </p>
        </div>
        <p className="gate-invite" aria-hidden="true">
          <span className="gate-invite-line" data-field="entrance-eyebrow">You are invited</span>
        </p>
        <button
          className="gate-trigger"
          type="button"
          aria-label="Open the invitation"
          aria-describedby="gate-hint"
          disabled={!scriptsReady}
        />
        <p id="gate-hint" className="sr-only">
          Tap the brass handle on the doors: they swing open and you step through to the Nikah and Reception invitation.
        </p>
        <p className="gate-status sr-only" role="status" aria-live="polite" />
      </div>

      {/* Main Invitation Content */}
      <div id="invitation-content">
        <main className="invitation" tabIndex={-1} aria-label="Nikah and Reception invitation">
          <div className="design-scaler">
            <div className="design-page">
              <div className="main-group">
                <div className="sub-group">
                  <section className="section-1-details-event">
                    <div className="details">
                      <div className="main-1-details">
                        {/* Cover Couple Names */}
                        <div className="couple-name" role="heading" aria-level={1} aria-label="Manzoor weds Abida">
                          <div className="groom typeset">
                            <p className="type-akash" dir="auto" style={{ textAlign: 'center', color: 'rgba(151, 72, 33, 0.90)' }}>
                              <span className="name-line" data-name="first" aria-hidden="true">
                                {groomLetters.map((char, idx) => (
                                  <span key={idx} className="name-letter" style={{ '--order': idx } as React.CSSProperties}>
                                    {char}
                                  </span>
                                ))}
                              </span>
                            </p>
                          </div>
                          <div className="joining-text typeset">
                            <p className="type-weds" dir="auto" style={{ textAlign: 'center', color: 'rgba(151, 72, 33, 0.90)' }}>
                              <span className="joining-script" data-name="joining" aria-hidden="true">weds</span>
                            </p>
                          </div>
                          <div className="bride typeset">
                            <p className="type-akash" dir="auto" style={{ textAlign: 'center', color: 'rgba(151, 72, 33, 0.90)' }}>
                              <span className="name-line" data-name="second" aria-hidden="true">
                                {brideLetters.map((char, idx) => (
                                  <span key={idx} className="name-letter" style={{ '--order': idx } as React.CSSProperties}>
                                    {char}
                                  </span>
                                ))}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Bismillah & Family Details */}
                        <div className="invitation-details">
                          <div className="god-details">
                            <div className="vakratunda-shlok typeset">
                              <p className="bismillah" lang="ar" dir="rtl" data-field="bismillah">
                                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                              </p>
                              <p className="type--detail bismillah-translation" dir="auto" data-field="bismillah-translation">
                                In the name of Allah, the Most Compassionate, the Most Merciful
                              </p>
                            </div>
                            <div className="family-rule" aria-hidden="true">
                              <img src="/assets/images/Nikah-Star.png" width={130} height={130} alt="" loading="lazy" referrerPolicy="no-referrer" />
                            </div>
                          </div>

                          <div className="family-details">
                            <div className="heavenly-heading typeset">
                              <p className="type-with-the-heavenly-blessings-from" dir="auto" data-field="blessings-heading">
                                With the blessings of Allah
                              </p>
                            </div>
                            <div className="heavenly-names typeset" data-field="blessings">
                              <p className="type-late-shri-rajmani-pathak-smt-ambika-" dir="auto" style={{ color: 'rgb(170, 88, 29)' }}>
                                Together with our families
                              </p>
                            </div>
                            <div className="invitation-text-para typeset">
                              <p
                                className="type-with-immense-joy-and-happiness-the-p"
                                dir="auto"
                                style={{ textAlign: 'center', color: 'rgb(95, 37, 15)' }}
                                data-field="invitation-text"
                              >
                                <span>With immense joy and happiness,</span>
                                <br />
                                <span>we invite you and your family</span>
                                <br />
                                <span>to celebrate the Nikah and Reception</span>
                              </p>
                            </div>
                            <div className="groom-name typeset">
                              <p className="type-akash-detail fit-name" dir="auto" style={{ textAlign: 'center', color: 'rgb(181, 85, 29)' }} data-field="family-first-name">
                                Sheik Manzoor Hussain
                              </p>
                            </div>
                            <div className="groom-parents-name typeset" data-field="family-first-lines">
                              <p className="type-g-s-o-shri-rajmani-pathak-smt-ambika" dir="auto" style={{ textAlign: 'center', color: 'rgb(143, 65, 20)' }}>
                                Barkhurdar · (Janu)
                              </p>
                              <p className="type-g-s-o-shri-rajmani-pathak-smt-ambika" dir="auto" style={{ textAlign: 'center', color: 'rgb(143, 65, 20)' }}>
                                Only Son of Sri Sheik Masthan &amp; Smt. Sheik Parveen
                              </p>
                              <p className="type-g-s-o-shri-rajmani-pathak-smt-ambika" dir="auto" style={{ textAlign: 'center', color: 'rgb(143, 65, 20)' }}>
                                Valisetti Ravi Shenkar Colony, Talapallem Beach Road,
                              </p>
                              <p className="type-g-s-o-shri-rajmani-pathak-smt-ambika" dir="auto" style={{ textAlign: 'center', color: 'rgb(143, 65, 20)' }}>
                                Bandar Mandal, Krishna Dist.
                              </p>
                            </div>
                            <div className="joining-word typeset">
                              <p className="type-with" dir="auto" style={{ textAlign: 'center', color: 'rgb(201, 115, 64)' }}>
                                <mark data-field="family-joining">with</mark>
                              </p>
                            </div>
                            <div className="bride-name typeset">
                              <p className="type-akash-detail fit-name" dir="auto" style={{ textAlign: 'center', color: 'rgb(181, 85, 29)' }} data-field="family-second-name">
                                Sheik Abida
                              </p>
                            </div>
                            <div className="bride-parents typeset" data-field="family-second-lines">
                              <p className="type-g-s-o-shri-rajmani-pathak-smt-ambika" dir="auto" style={{ textAlign: 'center', color: 'rgb(143, 65, 20)' }}>
                                Noor-E-Chashmi
                              </p>
                              <p className="type-g-s-o-shri-rajmani-pathak-smt-ambika" dir="auto" style={{ textAlign: 'center', color: 'rgb(143, 65, 20)' }}>
                                (Daughter of Sheik Subani &amp; Smt. Sheik Shahina)
                              </p>
                            </div>
                            <div className="family-dates typeset" data-field="family-dates">
                              <p className="family-dates-range" data-field="family-date-range">3 – 4 January 2027</p>
                              <p className="family-dates-place" data-field="family-place">Machilipatnam, Krishna Dist.</p>
                            </div>
                          </div>
                        </div>

                        {/* Parallax Sky, Sun, Hills, Clouds, Birds, Floral Arch & Lanterns */}
                        <div className="sky-clound-sun-bird-bell">
                          <div className="sky">
                            <div className="fill">
                              <img decoding="async" width={1200} height={968} src="/assets/images/f69b92b57c84f33c.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                            </div>
                          </div>
                          <div className="sun" style={{ width: 'auto', aspectRatio: '1.1799410029498525', transform: 'translateX(-50%)' }}>
                            <div className="fill">
                              <img decoding="async" width={400} height={339} src="/assets/images/53dc1e2c1f490c6c.webp" alt="" className="contain-image" draggable={false} referrerPolicy="no-referrer" />
                            </div>
                          </div>
                          <div className="mountain">
                            <div className="fill">
                              <img decoding="async" width={1080} height={1070} src="/assets/images/e4bb8a5ad1d80195.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                            </div>
                          </div>
                          <div className="cloud">
                            <div className="fill">
                              <img decoding="async" width={1200} height={968} src="/assets/images/379b2080d1cb528a.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                            </div>
                          </div>
                          <div className="birds">
                            <canvas className="bird-flock" aria-hidden="true" />
                          </div>
                          <div className="bell-frame">
                            <svg className="arch-crown" viewBox="0 0 1080 65" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                              <defs>
                                <linearGradient id="crown-gold" x2="0" y2="1" gradientUnits="objectBoundingBox">
                                  <stop stopColor="#bd8755" />
                                  <stop offset=".25" stopColor="#f2d6a0" />
                                  <stop offset=".72" stopColor="#e6ba7d" />
                                  <stop offset="1" stopColor="#ac7544" />
                                </linearGradient>
                                <pattern id="crown-inlay" width="28" height="22" patternUnits="userSpaceOnUse">
                                  <path d="M14 3 21 11 14 19 7 11Z" fill="none" stroke="#794721" strokeOpacity=".48" strokeWidth="1.4" />
                                  <circle cx="14" cy="11" r="1.8" fill="#fff0cd" />
                                </pattern>
                              </defs>
                              <path d="M0 0H1080V65H596Q558 46 540 28Q522 46 483 65H0Z" fill="url(#crown-gold)" />
                              <path d="M0 8H1080V24H0Z" fill="url(#crown-inlay)" />
                              <path d="M0 3H1080M0 27H1080M483 65Q522 46 540 28Q558 46 596 65" fill="none" stroke="#ac7544" strokeWidth="4" />
                              <path d="M0 7H1080M483 64Q522 43 540 25Q558 43 596 64" fill="none" stroke="#f9e6b9" strokeWidth="2" />
                            </svg>
                            <div className="fill">
                              <img decoding="async" width={1080} height={566} src="/assets/images/d8cd37499c76797b.webp" alt="" className="contain-image" draggable={false} referrerPolicy="no-referrer" />
                            </div>
                            <div className="arch-spray spray-left" aria-hidden="true">
                              <img className="painted-sprig" src="/assets/images/67543c9d969d2588.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                              <img className="painted-flower" src="/assets/images/888814fec15a85ae.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                            </div>
                            <div className="arch-spray spray-right" aria-hidden="true">
                              <img className="painted-sprig" src="/assets/images/67543c9d969d2588.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                              <img className="painted-flower" src="/assets/images/191da7b849b4a5ad.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                            </div>
                          </div>
                          <div className="bell-1">
                            <button className="ring-bell" type="button" aria-label="Chime lantern 1">
                              <img src="/assets/images/Hanging-Lantern.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                            </button>
                          </div>
                          <div className="bell-2">
                            <button className="ring-bell" type="button" aria-label="Chime lantern 2">
                              <img src="/assets/images/Hanging-Lantern.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                            </button>
                          </div>
                          <div className="bell-3">
                            <button className="ring-bell" type="button" aria-label="Chime lantern 3">
                              <img src="/assets/images/Hanging-Lantern.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                            </button>
                          </div>
                          <div className="bell-4">
                            <button className="ring-bell" type="button" aria-label="Chime lantern 4">
                              <img src="/assets/images/Hanging-Lantern.webp" alt="" draggable={false} referrerPolicy="no-referrer" />
                            </button>
                          </div>
                        </div>

                        {/* Courtyard Pavilion Layer */}
                        <div className="temple-background">
                          <div className="temple">
                            <div className="fill">
                              <img
                                decoding="async"
                                width={1080}
                                height={3891}
                                src="/assets/images/Nikah-Courtyard-Layer.webp"
                                alt="Bride and groom walking toward a lantern-lit domed pavilion, seen from behind"
                                className="contain-image"
                                draggable={false}
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="adjust-peacock-spacer" />

                    {/* Schedule / Celebration Timeline */}
                    <div className="timeline">
                      <div className="peacock-background">
                        <div className="peacock-background-2" style={{ height: 'auto', aspectRatio: '0.20064724919093851' }}>
                          <div className="fill">
                            <img decoding="async" loading="lazy" width={868} height={4326} src="/assets/images/e9e033ae2a0b6c51.webp" alt="" className="contain-image" draggable={false} referrerPolicy="no-referrer" />
                          </div>
                        </div>
                        <div className="peacock-pillar-background" style={{ height: 'auto', aspectRatio: '0.9168081494057725' }}>
                          <div className="fill">
                            <img decoding="async" loading="lazy" width={1080} height={1178} src="/assets/images/6ce192c9e34cd5cc.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                          </div>
                        </div>
                      </div>

                      <div className="event-main-group">
                        <div className="event-heading">
                          <div className="timeline-heading typeset" role="heading" aria-level={2}>
                            <p className="type-a-journey-of-celebration" dir="auto" style={{ textAlign: 'center', color: 'rgb(95, 37, 15)' }} data-field="schedule-heading">
                              A Journey of Celebration
                            </p>
                          </div>
                          <div className="timeline-subtext typeset">
                            <p className="type-mark-your-calendars-we-can-t-wait-to" dir="auto" style={{ textAlign: 'center', color: 'rgb(95, 37, 15)' }} data-field="schedule-subheading">
                              Mark Your Calendars, We Can’t Wait to Celebrate
                            </p>
                          </div>
                        </div>

                        <div className="event">
                          <div className="all-events" id="all-events">
                            <article className="event-card" data-event-id="nikah">
                              <div className="fill">
                                <img decoding="async" loading="lazy" width={450} height={696} src="/assets/images/aa6a63860da615cf.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                              </div>
                              <div className="event-card-data">
                                <div className="event-title typeset" role="heading" aria-level={3}>
                                  <p className="type-ring-ceremony" dir="auto">Insha Allah Nikah</p>
                                </div>
                                <div className="event-details">
                                  <div className="event-date typeset">
                                    <p className="type-event-date" dir="auto">
                                      <time dateTime="2027-01-03T11:30:00+05:30">Sun, 3 Jan 2027</time>
                                    </p>
                                  </div>
                                  <div className="event-venue typeset">
                                    <p className="type-pune-maharashtra" dir="auto">Jetti Vari Kalyana Mandapam, Edepalli, Machilipatnam</p>
                                  </div>
                                  <div className="event-time typeset">
                                    <p className="type-pune-maharashtra" dir="auto">11:30 AM</p>
                                  </div>
                                </div>
                              </div>
                            </article>

                            <article className="event-card" data-event-id="reception">
                              <div className="fill">
                                <img decoding="async" loading="lazy" width={450} height={696} src="/assets/images/aa6a63860da615cf.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                              </div>
                              <div className="event-card-data">
                                <div className="event-title typeset" role="heading" aria-level={3}>
                                  <p className="type-ring-ceremony" dir="auto">Reception</p>
                                </div>
                                <div className="event-details">
                                  <div className="event-date typeset">
                                    <p className="type-event-date" dir="auto">
                                      <time dateTime="2027-01-04T12:00:00+05:30">Mon, 4 Jan 2027</time>
                                    </p>
                                  </div>
                                  <div className="event-venue typeset">
                                    <p className="type-pune-maharashtra" dir="auto">Valisetti Ravi Shenkar Colony, Talapallem Beach Road</p>
                                  </div>
                                  <div className="event-time typeset">
                                    <p className="type-pune-maharashtra" dir="auto">12:00 PM</p>
                                  </div>
                                </div>
                              </div>
                            </article>
                          </div>
                        </div>

                        <div className="lotus-icon-event">
                          <div className="fill">
                            <img decoding="async" loading="lazy" width={330} height={130} src="/assets/images/Nikah-Divider.png" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Meet the Bride & Groom + Portrait */}
                  <section className="section-2-meet-photo">
                    <div className="main-group-meet">
                      <div className="mandap-background" style={{ height: 'auto', aspectRatio: '0.2669962917181706' }}>
                        <div className="fill">
                          <img decoding="async" loading="lazy" width={1080} height={4045} src="/assets/images/08f85f5e142fab4a.webp" alt="" className="cover-image" style={{ objectPosition: 'center top' }} draggable={false} referrerPolicy="no-referrer" />
                        </div>
                      </div>

                      <div className="meet-heading">
                        <div className="meet-couple-heading typeset" role="heading" aria-level={2}>
                          <p className="type-meet-thebride-groom" dir="auto" style={{ textAlign: 'center', color: 'rgb(95, 37, 15)' }} data-field="story-heading">
                            Meet the<br />BRIDE &amp; GROOM
                          </p>
                        </div>
                      </div>

                      <div className="meet-story-group">
                        <div className="frame-background">
                          <div className="fill">
                            <img decoding="async" loading="lazy" width={674} height={830} src="/assets/images/Story-Frame.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                          </div>
                          <img className="story-star" decoding="async" loading="lazy" width={130} height={130} src="/assets/images/Nikah-Star.png" alt="" draggable={false} referrerPolicy="no-referrer" />
                          <div className="meet-story-text">
                            <p className="story-names" data-field="story-names">
                              Manzoor <span className="story-amp">&amp;</span> Abida
                            </p>
                            <p className="story-copy" data-field="story-text">
                              With the blessings of Allah and the love of our families, we are grateful to begin this new chapter together. Join us as we celebrate the Nikah and Reception of Sheik Manzoor Hussain (Janu) and Sheik Abida. Your presence and duas would mean so much to us.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="scroll-photos no-wheel">
                        <div className="photo-gallery">
                          <div className="gallery-stage">
                            <div className="gallery-mask">
                              <div className="gallery-wheel" data-field="gallery-wheel" />
                            </div>
                          </div>
                        </div>
                        <div className="photo-gallery-text typeset" role="heading" aria-level={2} data-field="gallery-heading">
                          <p className="type-a-little-glimpse-of" dir="auto" style={{ textAlign: 'center', color: 'rgb(95, 37, 15)' }}>
                            A little glimpse of
                          </p>
                          <p className="type-a-little-glimpse-of" dir="auto" style={{ textAlign: 'center', color: 'rgb(95, 37, 15)' }}>
                            our forever
                          </p>
                        </div>
                        <div className="couple-photo-venue-background">
                          <div className="main-couple-photo">
                            <div className="fill">
                              <img
                                decoding="async"
                                loading="lazy"
                                width={862}
                                height={575}
                                src="/assets/aistudio/IMG-20261219-WA4158_9027382e.jpg"
                                alt="Close-up of the bride and groom holding hands with mehndi and bangles"
                                className="cover-image"
                                style={{ objectPosition: '50% 50%' }}
                                data-field="portrait"
                                draggable={false}
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>
                          <div className="background-images">
                            <div className="venue-background-photo-frame-arch" style={{ height: 'auto', aspectRatio: '1.4594594594594594' }}>
                              <div className="fill">
                                <img decoding="async" loading="lazy" width={864} height={592} src="/assets/images/Portrait-Frame.png" alt="" className="cover-image" style={{ objectPosition: 'center top' }} draggable={false} referrerPolicy="no-referrer" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Save the Date Scratch Card, Venue Map, RSVP & Countdown */}
          <section className="section-3-location-countdown flow-section">
            <div className="main-group-location">
              <div className="sub-group-location">
                <div className="content-group-location">
                  {/* Interactive Scratch-to-Reveal Save the Date (Nikah) */}
                  <section className="save-date" id="save-the-date" data-event-id="nikah" aria-labelledby="save-date-title">
                    <p className="save-date-eyebrow">Mark your calendar</p>
                    <h2 className="save-date-title" id="save-date-title">Save the Date</h2>
                    <div className="scratch">
                      <div className="scratch-card" id="scratch-card">
                        <div className="scratch-date" aria-live="polite">
                          <span className="sd-event" data-field="sd-event">Insha Allah Nikah</span>
                          <span className="sd-weekday" data-field="sd-weekday">Sunday</span>
                          <span className="sd-day" data-field="sd-day">3</span>
                          <span className="sd-month" data-field="sd-month">January 2027</span>
                          <span className="sd-rule" aria-hidden="true">
                            <i />
                            <img src="/assets/images/Nikah-Star.png" width={130} height={130} alt="" loading="lazy" referrerPolicy="no-referrer" />
                            <i />
                          </span>
                          <span className="sd-time" data-field="sd-time">11:30 AM</span>
                          <span className="sd-place" data-field="sd-place">Jetti Vari Kalyana Mandapam, Machilipatnam</span>
                        </div>
                        <canvas className="scratch-foil" aria-hidden="true" />
                      </div>
                      <button className="scratch-reveal" type="button" aria-controls="scratch-card" aria-expanded="false">
                        Reveal the date
                      </button>
                      <div className="save-date-actions">
                        <a className="save-google" href="https://calendar.google.com/calendar/render" target="_blank" rel="noopener noreferrer">
                          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                            <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            <path d="M12 12.6v5M9.5 15.1h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                          </svg>
                          <span>Save Nikah in Google Calendar</span>
                        </a>
                        <button className="save-ics" type="button">Apple or Outlook calendar</button>
                      </div>
                    </div>
                  </section>

                  {/* Interactive Scratch-to-Reveal Reception Date */}
                  <section className="save-date save-date-reception" id="save-the-reception" data-event-id="reception" aria-labelledby="save-date-reception-title">
                    <p className="save-date-eyebrow">Join us to celebrate</p>
                    <h2 className="save-date-title" id="save-date-reception-title">Reception Date</h2>
                    <div className="scratch">
                      <div className="scratch-card" id="scratch-card-reception">
                        <div className="scratch-date" aria-live="polite">
                          <span className="sd-event" data-field="sd-event">Reception</span>
                          <span className="sd-weekday" data-field="sd-weekday">Monday</span>
                          <span className="sd-day" data-field="sd-day">4</span>
                          <span className="sd-month" data-field="sd-month">January 2027</span>
                          <span className="sd-rule" aria-hidden="true">
                            <i />
                            <img src="/assets/images/Nikah-Star.png" width={130} height={130} alt="" loading="lazy" referrerPolicy="no-referrer" />
                            <i />
                          </span>
                          <span className="sd-time" data-field="sd-time">12:00 PM</span>
                          <span className="sd-place" data-field="sd-place">Valisetti Ravi Shenkar Colony, Talapallem Beach Road, Bandar Mandal</span>
                        </div>
                        <canvas className="scratch-foil" aria-hidden="true" />
                      </div>
                      <button className="scratch-reveal" type="button" aria-controls="scratch-card-reception" aria-expanded="false">
                        Reveal the date
                      </button>
                      <div className="save-date-actions">
                        <a className="save-google" href="https://calendar.google.com/calendar/render" target="_blank" rel="noopener noreferrer">
                          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                            <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            <path d="M12 12.6v5M9.5 15.1h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                          </svg>
                          <span>Save Reception in Google Calendar</span>
                        </a>
                        <button className="save-ics" type="button">Apple or Outlook calendar</button>
                      </div>
                    </div>
                  </section>

                  {/* Venue & Map */}
                  <div className="map" id="venue">
                    <div className="map-heading typeset" role="heading" aria-level={2}>
                      <p className="type-looking-forward-to-see-you" dir="auto" style={{ textAlign: 'center', color: 'rgb(95, 37, 15)' }} data-field="venue-heading">
                        Where we gather
                      </p>
                    </div>
                    <div className="map-details">
                      <div className="venue-widget">
                        <div className="map-panel">
                          <iframe
                            className="venue-map"
                            title="Map of Reception Location"
                            loading="lazy"
                            allowFullScreen
                            referrerPolicy="no-referrer-when-downgrade"
                            src="https://maps.google.com/maps?q=16.2483277,81.2327145&z=16&hl=en&output=embed"
                          />
                          <p className="map-fallback" hidden>
                            The map could not load right now. Use the directions button or copy the address below.
                          </p>
                        </div>
                        <div className="address-panel">
                          <div className="venue-title" data-field="venue-name">Reception Location</div>
                          <div className="venue-address" data-field="venue-address">
                            Valisetti Ravi Shenkar Colony, Talapallem Beach Road, Bandar Mandal, Krishna Dist., Andhra Pradesh 521002
                          </div>
                          <p className="venue-note" data-field="venue-note">
                            Monday, 4 January 2027 at 12:00 PM
                          </p>
                          <div className="map-actions">
                            <a
                              className="map-google"
                              href="https://maps.app.goo.gl/3wVPTqwWF77iRELp9"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Google Maps directions
                            </a>
                            <button className="copy-address" type="button">Copy address</button>
                          </div>
                          <span className="sr-only" role="status" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Garden Finale: RSVP + Closing + Fountain Countdown */}
                  <div className="garden-finale">
                    <div className="rsvp" id="rsvp">
                      <div className="top-design-image" style={{ transform: 'rotate(180deg)' }}>
                        <div className="fill">
                          <img decoding="async" loading="lazy" width={684} height={112} src="/assets/images/7f9ef64c37e5cdde.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                        </div>
                      </div>
                      <div className="rsvp-form">
                        <form id="rsvp-form" aria-label="Nikah and Reception RSVP" noValidate>
                          <div className="rsvp-title" data-field="rsvp-heading">Please confirm your presence</div>
                          <label className="sr-only" htmlFor="rsvp-name">Full name</label>
                          <input
                            type="text"
                            id="rsvp-name"
                            className="rsvp-input"
                            placeholder="Full Name"
                            name="guest"
                            autoComplete="name"
                            autoCapitalize="words"
                            enterKeyHint="done"
                            spellCheck={false}
                            maxLength={120}
                            required
                          />
                          <div className="rsvp-row">
                            <div className="rsvp-events">
                              <button
                                type="button"
                                className="rsvp-input rsvp-select"
                                id="event-toggle"
                                aria-expanded="false"
                                aria-controls="event-options"
                                aria-haspopup="true"
                              >
                                <span>Select Event</span>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                  <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                              <div id="event-options" hidden data-lenis-prevent="" role="group" aria-label="Events you will attend">
                                <label><input type="checkbox" name="event" value="nikah" />Insha Allah Nikah</label>
                                <label><input type="checkbox" name="event" value="reception" />Reception</label>
                              </div>
                            </div>
                            <div className="rsvp-people">
                              <label className="sr-only" htmlFor="rsvp-people">Number of people</label>
                              <select className="rsvp-input" id="rsvp-people" name="people" defaultValue="" required>
                                <option value="" disabled>No. of People</option>
                                {Array.from({ length: 10 }, (_, i) => (
                                  <option key={i + 1} value={String(i + 1)}>{i + 1}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <p className="rsvp-status" role="status" aria-live="polite" />
                          <a className="rsvp-send whatsapp" target="_blank" rel="noopener noreferrer" id="rsvp-send" aria-disabled="true" hidden>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                              <path
                                d="M17.6 6.32A7.85 7.85 0 0012.05 4a7.94 7.94 0 00-6.9 11.9L4 20l4.2-1.1a7.9 7.9 0 003.85 1h.01a7.94 7.94 0 005.54-13.58zM12.05 18.4a6.6 6.6 0 01-3.36-.92l-.24-.14-2.5.65.67-2.43-.16-.25a6.6 6.6 0 1112.24-3.5 6.55 6.55 0 01-6.65 6.6zm3.6-4.93c-.2-.1-1.17-.58-1.35-.64-.18-.07-.32-.1-.45.1-.13.2-.5.64-.62.77-.11.13-.23.14-.43.05-.2-.1-.83-.31-1.58-.98a5.9 5.9 0 01-1.1-1.36c-.11-.2-.01-.3.09-.4.09-.09.2-.23.3-.35.1-.11.13-.2.2-.33.07-.13.03-.25-.02-.35-.05-.1-.45-1.08-.61-1.48-.16-.39-.33-.33-.45-.34h-.38c-.13 0-.35.05-.53.25-.18.2-.7.68-.7 1.66 0 .98.71 1.93.81 2.06.1.13 1.4 2.14 3.4 3 .47.2.84.33 1.13.42.47.15.9.13 1.24.08.38-.06 1.17-.48 1.33-.94.17-.46.17-.86.12-.94-.05-.09-.18-.14-.38-.24z"
                                fill="currentColor"
                              />
                            </svg>
                            Send via WhatsApp
                          </a>
                          <button className="rsvp-send copy" type="button" id="rsvp-copy">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" />
                              <path d="M15 9V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7a2 2 0 002 2h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            </svg>
                            Copy RSVP message
                          </button>
                          <label className="sr-only" htmlFor="rsvp-draft">Your RSVP message</label>
                          <textarea id="rsvp-draft" className="rsvp-draft" rows={4} readOnly hidden />
                          <p className="rsvp-note">
                            Copying does not send anything yet. Paste the message into WhatsApp or a text to the family. Your RSVP reaches them only once you send it.
                          </p>
                        </form>
                        <div className="contact-row" hidden data-field="contacts" />
                        <div className="share-row" hidden>
                          <button className="share-invitation" type="button">Share invitation</button>
                          <span className="sr-only" role="status" />
                        </div>
                      </div>
                    </div>

                    <div className="closing">
                      <img className="closing-star" decoding="async" loading="lazy" width={130} height={130} src="/assets/images/Nikah-Star.png" alt="" referrerPolicy="no-referrer" />
                      <p className="closing-line" data-field="closing-line">We look forward to celebrating with you</p>
                      <p className="closing-names" data-field="closing-names">Manzoor &amp; Abida</p>
                    </div>

                    <section className="countdown-scene" id="countdown" aria-labelledby="nikah-countdown-title">
                      <img className="countdown-art" decoding="async" loading="lazy" width={1122} height={1402} src="/assets/images/Garden-Fountain-Countdown.webp" alt="" referrerPolicy="no-referrer" />
                      <div className="countdown-panel">
                        <h2 id="nikah-countdown-title" className="timer-heading">Until the Nikah</h2>
                        <time className="timer-date" hidden />
                        <div className="countdown-divider">
                          <div className="fill">
                            <img decoding="async" loading="lazy" width={428} height={24} src="/assets/images/3fcdaaa47747054a.webp" alt="" className="cover-image" draggable={false} referrerPolicy="no-referrer" />
                          </div>
                        </div>
                        <div className="countdown-timer" role="timer" aria-label="Nikah timer">
                          <div data-unit="days"><span className="timer-value">–</span><span className="timer-unit">Days</span></div>
                          <div data-unit="hours"><span className="timer-value">–</span><span className="timer-unit">Hours</span></div>
                          <div data-unit="minutes"><span className="timer-value">–</span><span className="timer-unit">Minutes</span></div>
                          <div data-unit="seconds"><span className="timer-value">–</span><span className="timer-unit">Seconds</span></div>
                        </div>
                        <p className="timer-message" hidden />
                      </div>
                      <div className="credit-bar">
                        <p className="credit-note">With prayers &amp; blessings · 3–4 January 2027</p>
                      </div>
                    </section>

                    <footer className="creator-slide" id="studio-credit" aria-label="Created by AltarVision">
                      <div className="creator-card">
                        <div className="creator-ornament" aria-hidden="true">
                          <i />
                          <img decoding="async" loading="lazy" width={130} height={130} src="/assets/images/Nikah-Star.png" alt="" referrerPolicy="no-referrer" />
                          <i />
                        </div>
                        <p className="creator-eyebrow">Digital Invitation Crafted By</p>
                        <h3 className="creator-brand">AltarVision</h3>
                        <p className="creator-tagline">
                          Creating timeless digital invitations for weddings, nikahs &amp; celebrations.
                        </p>
                        <div className="creator-divider" aria-hidden="true" />
                        <p className="creator-cta-label">For similar creations, reach us on</p>
                        <div className="creator-actions">
                          <a
                            className="creator-btn creator-btn-call"
                            href="tel:+916302596477"
                            aria-label="Call AltarVision on 6302596477"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path
                                d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>63025 96477</span>
                          </a>
                          <a
                            className="creator-btn creator-btn-whatsapp"
                            href="https://wa.me/916302596477?text=Hi%20AltarVision%2C%20I%20saw%20the%20Manzoor%20%26%20Abida%20invitation%20and%20would%20like%20to%20create%20a%20similar%20digital%20invitation."
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Message AltarVision on WhatsApp at 6302596477"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path
                                d="M17.6 6.32A7.85 7.85 0 0012.05 4a7.94 7.94 0 00-6.9 11.9L4 20l4.2-1.1a7.9 7.9 0 003.85 1h.01a7.94 7.94 0 005.54-13.58zM12.05 18.4a6.6 6.6 0 01-3.36-.92l-.24-.14-2.5.65.67-2.43-.16-.25a6.6 6.6 0 1112.24-3.5 6.55 6.55 0 01-6.65 6.6zm3.6-4.93c-.2-.1-1.17-.58-1.35-.64-.18-.07-.32-.1-.45.1-.13.2-.5.64-.62.77-.11.13-.23.14-.43.05-.2-.1-.83-.31-1.58-.98a5.9 5.9 0 01-1.1-1.36c-.11-.2-.01-.3.09-.4.09-.09.2-.23.3-.35.1-.11.13-.2.2-.33.07-.13.03-.25-.02-.35-.05-.1-.45-1.08-.61-1.48-.16-.39-.33-.33-.45-.34h-.38c-.13 0-.35.05-.53.25-.18.2-.7.68-.7 1.66 0 .98.71 1.93.81 2.06.1.13 1.4 2.14 3.4 3 .47.2.84.33 1.13.42.47.15.9.13 1.24.08.38-.06 1.17-.48 1.33-.94.17-.46.17-.86.12-.94-.05-.09-.18-.14-.38-.24z"
                                fill="currentColor"
                              />
                            </svg>
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </footer>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        <p className="scroll-cue">Scroll to explore</p>

        <div className="motion-controls" hidden>
          <button className="music-toggle" type="button" aria-pressed="false" aria-label="Pause music" title="Pause music">
            <svg className="icon-sound" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" />
              <path d="M15.5 9a4.2 4.2 0 010 6M18.2 6.6a7.6 7.6 0 010 10.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <svg className="icon-muted" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" />
              <path d="M16 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span className="music-bars" aria-hidden="true"><i /><i /><i /></span>
          </button>
        </div>

        <div className="falling-garden" aria-hidden="true">
          <i className="fall-path" style={{ '--x': '7%', '--size': '13px', '--period': '21s', '--phase': '-3.8s', '--drift': '13px' } as React.CSSProperties}><i className="falling-piece petal" /></i>
          <i className="fall-path" style={{ '--x': '19%', '--size': '10px', '--period': '26s', '--phase': '-14.1s', '--drift': '-14px' } as React.CSSProperties}><i className="falling-piece petal" /></i>
          <i className="fall-path" style={{ '--x': '84%', '--size': '12px', '--period': '23s', '--phase': '-10.7s', '--drift': '-12px' } as React.CSSProperties}><i className="falling-piece petal" /></i>
          <i className="fall-path" style={{ '--x': '94%', '--size': '14px', '--period': '27s', '--phase': '-18.7s', '--drift': '-15px' } as React.CSSProperties}><i className="falling-piece petal" /></i>
          <i className="fall-path" style={{ '--x': '12%', '--size': '11px', '--period': '29s', '--phase': '-22.4s', '--drift': '16px' } as React.CSSProperties}><i className="falling-piece leaf" /></i>
        </div>
      </div>
    </>
  );
}
