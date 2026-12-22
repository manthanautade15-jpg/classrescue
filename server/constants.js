// Official ClassRescue dataset constants & time helpers
// Strictly matches the official problem specification — no fabricated resources.

export const DAY_START = 10; // 10:00 AM
export const DAY_END = 13; // 1:00 PM (13:00)

export const PERIODS = [
  { id: '10-11', start: 10, end: 11, label: '10–11', display: '10:00 – 11:00 AM' },
  { id: '11-12', start: 11, end: 12, label: '11–12', display: '11:00 – 12:00 PM' },
  { id: '12-13', start: 12, end: 13, label: '12–1', display: '12:00 – 1:00 PM' },
];

export const OFFICIAL_FACULTY = [
  {
    name: 'Patil',
    primarySubjects: ['DSA'],
    // No extra free period declared beyond scheduled assignments
    freeWindows: [],
  },
  {
    name: 'Kulkarni',
    primarySubjects: ['DBMS Lab'],
    freeWindows: [{ start: 12, end: 13 }], // 12–1
  },
  {
    name: 'Joshi',
    primarySubjects: ['Maths'],
    freeWindows: [{ start: 10, end: 12 }], // 10–12
  },
  {
    name: 'Deshmukh',
    // Dataset declares free period 11–1 without restricting subject specialization
    primarySubjects: [],
    freeWindows: [{ start: 11, end: 13 }], // 11–1
  },
];

export const OFFICIAL_ROOMS = [
  { name: '301', type: 'classroom', freeWindows: [] },
  { name: '302', type: 'classroom', freeWindows: [] },
  { name: '303', type: 'classroom', freeWindows: [{ start: 10, end: 13 }] }, // 10–1
  { name: 'Lab 1', type: 'lab', freeWindows: [{ start: 12, end: 13 }] }, // 12–1
  { name: 'Lab 2', type: 'lab', freeWindows: [] },
];

export const OFFICIAL_TIMETABLE = [
  {
    id: 'tt-1',
    startHour: 10,
    endHour: 11,
    className: 'SY-A',
    subject: 'DSA',
    faculty: 'Patil',
    room: '301',
    isLab: false,
  },
  {
    id: 'tt-2',
    startHour: 11,
    endHour: 12,
    className: 'SY-A',
    subject: 'DBMS Lab',
    faculty: 'Kulkarni',
    room: 'Lab 2',
    isLab: true,
  },
  {
    id: 'tt-3',
    startHour: 11,
    endHour: 12,
    className: 'SY-B',
    subject: 'DSA',
    faculty: 'Patil',
    room: '302',
    isLab: false,
  },
  {
    id: 'tt-4',
    startHour: 12,
    endHour: 13,
    className: 'SY-B',
    subject: 'Maths',
    faculty: 'Joshi',
    room: '302',
    isLab: false,
  },
];

/**
 * Format 24-hour integers (10..13) into concise display labels like "10–11", "12–1".
 */
export function formatHour(hour) {
  if (hour === 13) return '1';
  if (hour > 13) return String(hour - 12);
  return String(hour);
}

export function formatSlot(start, end) {
  return `${formatHour(start)}–${formatHour(end)}`;
}

export function formatSlotVerbose(start, end) {
  const fmt = (h) => {
    if (h < 12) return `${h}:00 AM`;
    if (h === 12) return '12:00 PM';
    return `${h - 12}:00 PM`;
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

export function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

export function isCoveredByWindows(windows, start, end) {
  if (!Array.isArray(windows) || windows.length === 0) return false;
  return windows.some((w) => w.start <= start && w.end >= end);
}

export function normalizeHour(rawHour, meridiem = '') {
  const h = Number(rawHour);
  if (Number.isNaN(h)) return null;
  const m = String(meridiem || '').toLowerCase();
  if (m === 'pm' && h < 12) return h + 12;
  if (m === 'am' && h === 12) return 0;
  // Heuristic for college day (10–1): 1, 2, 3 without am/pm mean 13, 14, 15
  if (!m && h >= 1 && h <= 6) return h + 12;
  return h;
}
