import { intervalsOverlap, isCoveredByWindows, formatSlot } from './constants.js';

/**
 * Independent Zero-Clash Validation Engine.
 * Checks three mandatory hard constraints:
 *  1. TEACHER CLASH: A teacher cannot conduct two overlapping classes.
 *  2. CLASS CLASH: A class cannot attend two overlapping lectures.
 *  3. ROOM CLASH: A room cannot host two overlapping classes.
 *
 * Also enforces resource integrity rules when rooms/faculty metadata are supplied:
 *  4. LAB COMPATIBILITY: A laboratory session must be hosted in a laboratory room.
 *  5. DECLARED AVAILABILITY: Any newly assigned replacement must fall within declared free periods.
 *  6. ACTIVE DISRUPTIONS: No entry may use a resource currently marked unavailable in that window.
 */
export function validateTimetable(
  entries,
  { facultyList = [], roomList = [], activeDisruptions = [], baselineEntries = null } = {}
) {
  const conflicts = [];
  const roomMap = new Map(roomList.map((r) => [r.name, r]));
  const facultyMap = new Map(facultyList.map((f) => [f.name, f]));
  const baselineMap = baselineEntries
    ? new Map(baselineEntries.map((e) => [e.id, e]))
    : null;

  // Pairwise clash checks
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      if (!intervalsOverlap(a.startHour, a.endHour, b.startHour, b.endHour)) {
        continue;
      }

      const overlapStart = Math.max(a.startHour, b.startHour);
      const overlapEnd = Math.min(a.endHour, b.endHour);
      const period = formatSlot(overlapStart, overlapEnd);

      // 1. Teacher clash
      if (a.faculty && b.faculty && a.faculty === b.faculty) {
        conflicts.push({
          type: 'TEACHER_CLASH',
          severity: 'error',
          resource: a.faculty,
          period,
          entries: [a.id, b.id],
          message: `Teacher Clash: ${a.faculty} is double-booked during ${period} (${a.className} ${a.subject} & ${b.className} ${b.subject}).`,
        });
      }

      // 2. Class clash
      if (a.className && b.className && a.className === b.className) {
        conflicts.push({
          type: 'CLASS_CLASH',
          severity: 'error',
          resource: a.className,
          period,
          entries: [a.id, b.id],
          message: `Class Clash: ${a.className} has two overlapping sessions during ${period} (${a.subject} & ${b.subject}).`,
        });
      }

      // 3. Room clash
      if (a.room && b.room && a.room === b.room) {
        conflicts.push({
          type: 'ROOM_CLASH',
          severity: 'error',
          resource: a.room,
          period,
          entries: [a.id, b.id],
          message: `Room Clash: ${a.room} is assigned to two sessions during ${period} (${a.className} ${a.subject} & ${b.className} ${b.subject}).`,
        });
      }
    }
  }

  // Per-entry resource & integrity checks
  for (const entry of entries) {
    const period = formatSlot(entry.startHour, entry.endHour);
    const roomInfo = roomMap.get(entry.room);
    const facultyInfo = facultyMap.get(entry.faculty);

    // Unknown resource check (if catalogs supplied)
    if (facultyList.length > 0 && !facultyInfo) {
      conflicts.push({
        type: 'UNKNOWN_FACULTY',
        severity: 'error',
        resource: entry.faculty,
        period,
        entries: [entry.id],
        message: `Faculty "${entry.faculty}" does not exist in the official resource registry.`,
      });
    }

    if (roomList.length > 0 && !roomInfo) {
      conflicts.push({
        type: 'UNKNOWN_ROOM',
        severity: 'error',
        resource: entry.room,
        period,
        entries: [entry.id],
        message: `Room "${entry.room}" does not exist in the official resource registry.`,
      });
    }

    // 4. Lab compatibility
    if (entry.isLab && roomInfo && roomInfo.type !== 'lab') {
      conflicts.push({
        type: 'LAB_TYPE_MISMATCH',
        severity: 'error',
        resource: entry.room,
        period,
        entries: [entry.id],
        message: `Room Type Mismatch: ${entry.className} ${entry.subject} is a laboratory session and cannot be hosted in classroom ${entry.room}.`,
      });
    }

    // 5. Declared availability check for reassigned faculty/room
    if (baselineMap) {
      const prev = baselineMap.get(entry.id);
      if (prev && entry.faculty !== prev.faculty && facultyInfo) {
        const covered = isCoveredByWindows(
          facultyInfo.freeWindows,
          entry.startHour,
          entry.endHour
        );
        if (!covered) {
          conflicts.push({
            type: 'FACULTY_UNAVAILABLE',
            severity: 'error',
            resource: entry.faculty,
            period,
            entries: [entry.id],
            message: `${entry.faculty} has no declared free availability covering ${period}.`,
          });
        }
      }

      if (prev && entry.room !== prev.room && roomInfo) {
        const covered = isCoveredByWindows(
          roomInfo.freeWindows,
          entry.startHour,
          entry.endHour
        );
        if (!covered) {
          conflicts.push({
            type: 'ROOM_UNAVAILABLE',
            severity: 'error',
            resource: entry.room,
            period,
            entries: [entry.id],
            message: `${entry.room} has no declared free availability covering ${period}.`,
          });
        }
      }
    }

    // 6. Active disruptions check
    for (const d of activeDisruptions) {
      if (!intervalsOverlap(entry.startHour, entry.endHour, d.startHour, d.endHour)) {
        continue;
      }
      if (d.resourceType === 'faculty' && entry.faculty === d.resourceName) {
        conflicts.push({
          type: 'DISRUPTED_FACULTY',
          severity: 'error',
          resource: entry.faculty,
          period,
          entries: [entry.id],
          message: `${entry.faculty} is marked unavailable during ${formatSlot(d.startHour, d.endHour)} (${d.disruptionType}).`,
        });
      }
      if (
        (d.resourceType === 'room' || d.resourceType === 'lab') &&
        entry.room === d.resourceName
      ) {
        conflicts.push({
          type: 'DISRUPTED_ROOM',
          severity: 'error',
          resource: entry.room,
          period,
          entries: [entry.id],
          message: `${entry.room} is marked unavailable during ${formatSlot(d.startHour, d.endHour)} (${d.disruptionType}).`,
        });
      }
    }
  }

  const teacherClashes = conflicts.filter((c) => c.type === 'TEACHER_CLASH');
  const classClashes = conflicts.filter((c) => c.type === 'CLASS_CLASH');
  const roomClashes = conflicts.filter((c) => c.type === 'ROOM_CLASH');
  const resourceViolations = conflicts.filter(
    (c) => !['TEACHER_CLASH', 'CLASS_CLASH', 'ROOM_CLASH'].includes(c.type)
  );

  return {
    valid: conflicts.length === 0,
    totalConflicts: conflicts.length,
    checks: {
      teacherClash: { passed: teacherClashes.length === 0, count: teacherClashes.length },
      classClash: { passed: classClashes.length === 0, count: classClashes.length },
      roomClash: { passed: roomClashes.length === 0, count: roomClashes.length },
      resourceIntegrity: {
        passed: resourceViolations.length === 0,
        count: resourceViolations.length,
      },
    },
    conflicts,
  };
}
