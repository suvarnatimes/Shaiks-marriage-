/* Configuration for Sheik Manzoor Hussain (Janu) & Sheik Abida's Nikah & Reception Invitation.
 * Swap music.song / music.introSound or add gallery.photos / rsvp.whatsapp.number anytime. */
window.INVITATION_CONFIG = {
  page: {
    title: 'Manzoor weds Abida · Nikah & Reception',
    description: 'Join Sheik Manzoor Hussain (Janu) and Sheik Abida for their Nikah and Reception in Machilipatnam, Krishna District on January 3–4, 2027.',
    themeColor: '#fff0e1'
  },

  entrance: {
    eyebrow: 'You are invited',
    tap: 'Tap to open'
  },

  /* Background song & door-opening audio. */
  music: {
    song: '/assets/aistudio/Mangal_Rang_From_Ramayana_1__1__6b48c2dd.mp3',
    volume: 0.85,
    fadeIn: 1.4,
    introSound: '/assets/audio/intro.aac'
  },

  saveTheDate: {
    eventId: 'nikah',
    heading: 'Save the Date',
    eyebrow: 'Mark your calendar',
    hint: 'Scratch to reveal'
  },

  saveTheDates: [
    {
      eventId: 'nikah',
      heading: 'Save the Date',
      eyebrow: 'Mark your calendar',
      hint: 'Scratch to reveal',
      googleLabel: 'Save Nikah in Google Calendar'
    },
    {
      eventId: 'reception',
      heading: 'Reception Date',
      eyebrow: 'Join us to celebrate',
      hint: 'Scratch to reveal',
      googleLabel: 'Save Reception in Google Calendar'
    }
  ],

  timeZone: 'Asia/Kolkata',

  couple: {
    first: 'Manzoor',
    second: 'Abida',
    joiningWord: 'weds'
  },

  invocation: {
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    translation: 'In the name of Allah, the Most Compassionate, the Most Merciful'
  },

  family: {
    blessingsHeading: 'With the blessings of Allah',
    blessings: ['Together with our families'],
    invitationText: [
      'With immense joy and happiness,',
      'we invite you and your family',
      'to celebrate the Nikah and Reception'
    ],
    groom: {
      name: 'Sheik Manzoor Hussain',
      lines: [
        'Barkhurdar · (Janu)',
        'Only Son of Sri Sheik Masthan & Smt. Sheik Parveen',
        'Valisetti Ravi Shenkar Colony, Talapallem Beach Road,',
        'Bandar Mandal, Krishna Dist.'
      ]
    },
    joiningWord: 'with',
    bride: {
      name: 'Sheik Abida',
      lines: [
        'Noor-E-Chashmi',
        '(Daughter of Sheik Subani & Smt. Sheik Shahina)'
      ]
    },
    dateLine: '3 – 4 January 2027',
    placeLine: 'Machilipatnam, Krishna Dist.'
  },

  schedule: {
    heading: 'A Journey of Celebration',
    subheading: 'Mark Your Calendars, We Can’t Wait to Celebrate'
  },

  /* Note: 3 Jan 2027 falls on Sunday; 4 Jan 2027 falls on Monday. */
  events: [
    {
      id: 'nikah',
      title: 'Insha Allah Nikah',
      start: '2027-01-03T11:30:00+05:30',
      end: null,
      venue: 'Jetti Vari Kalyana Mandapam, Beside Old Age Home, Edepalli, Machilipatnam'
    },
    {
      id: 'reception',
      title: 'Reception',
      start: '2027-01-04T12:00:00+05:30',
      end: null,
      venue: 'Valisetti Ravi Shenkar Colony, Talapallem Beach Road, Bandar Mandal'
    }
  ],

  countdown: {
    eventId: 'nikah',
    heading: 'Until the Nikah',
    afterStart: 'elapsed',
    afterStartHeading: 'Time since the Nikah',
    afterStartMessage: 'Alhamdulillah, the Nikah has taken place.'
  },

  story: {
    heading: ['Meet the', 'BRIDE & GROOM'],
    names: 'Manzoor & Abida',
    text: 'With the blessings of Allah and the love of our families, we are grateful to begin this new chapter together. Join us as we celebrate the Nikah and Reception of Sheik Manzoor Hussain (Janu) and Sheik Abida. Your presence and duas would mean so much to us.'
  },

  gallery: {
    heading: ['A little glimpse of', 'our forever'],
    photos: [],
    portrait: {
      src: '/assets/aistudio/IMG-20261219-WA4158_9027382e.jpg',
      alt: 'Close-up of the bride and groom holding hands with mehndi and bangles'
    }
  },

  venue: {
    heading: 'Where we gather',
    name: 'Reception Location',
    address: 'Valisetti Ravi Shenkar Colony, Talapallem Beach Road, Bandar Mandal, Krishna Dist., Andhra Pradesh 521002',
    mapQuery: '16.2483277,81.2327145',
    mapZoom: 16,
    mapEmbedUrl: 'https://maps.google.com/maps?q=16.2483277,81.2327145&z=16&hl=en&output=embed',
    directionsUrl: 'https://maps.app.goo.gl/3wVPTqwWF77iRELp9',
    showMap: true,
    note: 'Monday, 4 January 2027 at 12:00 PM'
  },

  rsvp: {
    heading: 'Please confirm your presence',
    maxGuests: 50,
    whatsapp: { number: '', enabled: false },
    eventIds: null,
    messageIntro: 'As-salamu alaykum! I’d like to RSVP for Sheik Manzoor Hussain (Janu) & Sheik Abida’s Nikah and Reception.'
  },

  contacts: [],

  closing: {
    line: 'We look forward to celebrating with you',
    names: null
  },

  share: {
    url: '',
    title: 'Manzoor weds Abida',
    text: 'You are invited to the Nikah and Reception of Sheik Manzoor Hussain (Janu) and Sheik Abida on 3–4 January 2027 in Machilipatnam.',
    image: 'assets/images/Nikah-Couple-Portrait.webp'
  }
};
