export const INVITATION_CONFIG = {
  eventTitle: "Celebration of God's Grace",
  eventTitleUpperLine1: 'CELEBRATION OF',
  eventTitleUpperLine2: "GOD'S GRACE",
  subtitle: 'A Celebration of Faith, Gratitude and His Endless Love',
  invitationHeading: 'You Are Cordially Invited',
  heartfeltHeading: 'A Heartfelt Invitation',
  invitationMessage:
    'With immense joy and heartfelt gratitude, we warmly invite you and your family to join us in thanking God for His endless love and grace.',
  hosts: {
    first: 'Sudhakar',
    second: 'Deepthi',
    combined: 'Sudhakar & Deepthi',
    heading: 'Cordially Invited By',
    note1:
      'With grateful hearts, we invite you and your family to join us in celebrating the goodness, faithfulness and endless grace of our Almighty God.',
    note2:
      'Your presence and prayers will make this celebration even more special.',
    // Authentic host photographs may be added here later if supplied (never invent portraits)
    photoUrl: '' as string,
  },
  bibleVerse: {
    text: 'O give thanks unto the LORD; for he is good: for his mercy endureth for ever.',
    reference: 'Psalm 107:1 (KJV)',
  },
  date: {
    dayOfWeek: 'Sunday',
    displayDate: '20th December 2026',
    timeDisplay: '11:30 AM',
    // Exact ISO timestamp in Asia/Kolkata (+05:30)
    isoStartIST: '2026-12-20T11:30:00+05:30',
    timeZone: 'Asia/Kolkata',
    // Keep end time configurable; null means no confirmed end time is presented
    confirmedDurationMinutes: null as number | null,
    // Fallback duration used solely for calendar client compatibility (marked tentative in description)
    defaultCalendarDurationMinutes: 120,
  },
  venue: {
    name: 'SPG Church Community Hall',
    addressLines: [
      'SPG Church Premises,',
      'SPG Quarters,',
      'Jammalamadugu, AP.',
    ],
    fullAddress:
      'SPG Church Community Hall, SPG Church Premises, SPG Quarters, Jammalamadugu, AP, India',
    // Allow easy override with a verified Google Maps share URL when available
    verifiedGoogleMapsUrl: '' as string,
  },
  closing: {
    exclamation1: 'All Glory to God!',
    exclamation2: 'Hallelujah!',
    exclamation3: 'Amen!',
    message1:
      'Your Presence and Prayers Will Make This Celebration Even More Special.',
    message2:
      "May God's Endless Love and Grace Be Upon You and Your Family.",
    signOff: 'With Love, Gratitude & Prayers',
    footerVerse: 'Glory to God in the Highest.',
  },
  features: {
    // Backed by live Firebase Firestore (Provisioned)
    blessingsEnabled: true,
    rsvpEnabled: true,
  },
  shareMessage:
    "You and your family are cordially invited to the Celebration of God's Grace on Sunday, 20th December 2026, at 11:30 AM at SPG Church Community Hall, SPG Church Premises, SPG Quarters, Jammalamadugu, AP.\n\nJoin us in thanking God for His endless love and grace.\n\nWith Love & Prayers,\nSudhakar & Deepthi\n\nAll Glory to God! Hallelujah! Amen!",
  assets: {
    heavenlyGarden:
      '/src/assets/images/heavenly_garden_backdrop_1797670680611.jpg',
    floralFrame:
      '/src/assets/images/floral_invitation_frame_1797670681634.jpg',
    biblePedestal:
      '/src/assets/images/bible_marble_pedestal_1797670682602.jpg',
    ivoryTexture:
      '/src/assets/images/ivory_cotton_texture_1797670682751.jpg',
    doveSky:
      '/src/assets/images/white_dove_flight_sky_1797670682990.jpg',
  },
  validation: {
    guestNameMin: 1,
    guestNameMax: 80,
    blessingMessageMin: 2,
    blessingMessageMax: 600,
    rsvpNameMin: 1,
    rsvpNameMax: 100,
    rsvpMessageMax: 500,
    rsvpAttendeesMin: 1,
    rsvpAttendeesMax: 20,
  },
} as const;

export function getGoogleMapsSearchUrl(): string {
  if (INVITATION_CONFIG.venue.verifiedGoogleMapsUrl) {
    return INVITATION_CONFIG.venue.verifiedGoogleMapsUrl;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    INVITATION_CONFIG.venue.fullAddress
  )}`;
}

export function getGoogleMapsDirectionsUrl(): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    INVITATION_CONFIG.venue.fullAddress
  )}`;
}

export function getGoogleMapsEmbedUrl(): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(
    INVITATION_CONFIG.venue.fullAddress
  )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

export function getEventShareUrl(): string {
  if (typeof window !== 'undefined' && window.location.href) {
    return window.location.href.split('#')[0];
  }
  return '';
}
