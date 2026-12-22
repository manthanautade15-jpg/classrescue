import crypto from 'node:crypto';
import { formatSlot, formatSlotVerbose } from './constants.js';

/**
 * Generates concise, student-ready notices from applied timetable changes.
 */
export function buildStudentNotifications(changes, { disruptionId = null, reason = '' } = {}) {
  return changes.map((change) => {
    const period = change.period || formatSlot(change.startHour, change.endHour);
    const verboseTime =
      change.startHour != null && change.endHour != null
        ? formatSlotVerbose(change.startHour, change.endHour)
        : period;

    const teacherChanged = change.originalFaculty !== change.newFaculty;
    const roomChanged = change.originalRoom !== change.newRoom;

    const parts = [
      `Notice — ${change.className} (${change.subject})`,
      `Period: ${period} (${verboseTime})`,
    ];

    if (teacherChanged) {
      parts.push(`Faculty: ${change.newFaculty} (replacing ${change.originalFaculty})`);
    } else {
      parts.push(`Faculty: ${change.newFaculty} (unchanged)`);
    }

    if (roomChanged) {
      parts.push(`Room: ${change.newRoom} (moved from ${change.originalRoom})`);
    } else {
      parts.push(`Room: ${change.newRoom} (unchanged)`);
    }

    const cause = change.reason || reason;
    if (cause) {
      parts.push(`Update: ${cause}`);
    }

    parts.push('Please arrive on time. — ClassRescue Coordinator Desk');

    return {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      disruptionId,
      className: change.className,
      subject: change.subject,
      period,
      originalFaculty: change.originalFaculty,
      newFaculty: change.newFaculty,
      originalRoom: change.originalRoom,
      newRoom: change.newRoom,
      reason: cause || null,
      message: parts.join('\n'),
    };
  });
}
