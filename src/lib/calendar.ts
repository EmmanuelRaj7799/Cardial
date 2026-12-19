import { INVITATION_CONFIG } from '../config/invitationConfig';

function getISTStartDate(): Date {
  return new Date(INVITATION_CONFIG.date.isoStartIST);
}

function getEndDate(): Date {
  const start = getISTStartDate();
  const minutes =
    INVITATION_CONFIG.date.confirmedDurationMinutes ??
    INVITATION_CONFIG.date.defaultCalendarDurationMinutes;
  return new Date(start.getTime() + minutes * 60 * 1000);
}

function formatICSDateUTC(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function buildDescription(): string {
  const endNote =
    INVITATION_CONFIG.date.confirmedDurationMinutes === null
      ? '\n(Note: Event ending time is not yet confirmed.)'
      : '';
  return [
    INVITATION_CONFIG.invitationMessage,
    '',
    `Invited By: ${INVITATION_CONFIG.hosts.combined}`,
    INVITATION_CONFIG.bibleVerse.text,
    `— ${INVITATION_CONFIG.bibleVerse.reference}`,
    '',
    INVITATION_CONFIG.closing.exclamation1,
    `${INVITATION_CONFIG.closing.exclamation2} ${INVITATION_CONFIG.closing.exclamation3}`,
    endNote,
  ]
    .filter((l) => l !== undefined)
    .join('\n')
    .trim();
}

export function getGoogleCalendarUrl(): string {
  const start = formatICSDateUTC(getISTStartDate());
  const end = formatICSDateUTC(getEndDate());
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: INVITATION_CONFIG.eventTitle,
    dates: `${start}/${end}`,
    details: buildDescription(),
    location: INVITATION_CONFIG.venue.fullAddress,
    ctz: INVITATION_CONFIG.date.timeZone,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function getOutlookCalendarUrl(): string {
  const start = getISTStartDate().toISOString();
  const end = getEndDate().toISOString();
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: INVITATION_CONFIG.eventTitle,
    startdt: start,
    enddt: end,
    body: buildDescription(),
    location: INVITATION_CONFIG.venue.fullAddress,
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

function escapeICS(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function downloadICSFile(filename = 'celebration-of-gods-grace.ics'): void {
  const start = formatICSDateUTC(getISTStartDate());
  const end = formatICSDateUTC(getEndDate());
  const now = formatICSDateUTC(new Date());

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Celebration of Gods Grace//Invitation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:celebration-gods-grace-20261220@sudhaker-deepthi`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeICS(INVITATION_CONFIG.eventTitle)}`,
    `LOCATION:${escapeICS(INVITATION_CONFIG.venue.fullAddress)}`,
    `DESCRIPTION:${escapeICS(buildDescription())}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:Reminder: Celebration of God\'s Grace tomorrow at 11:30 AM',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
