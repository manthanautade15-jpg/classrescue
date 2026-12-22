import {
  intervalsOverlap,
  isCoveredByWindows,
  formatSlot,
  PERIODS,
} from './constants.js';
import { validateTimetable } from './validator.js';

/**
 * Helper to check if a faculty member is busy in a working timetable snapshot.
 */
function facultyBusyEntry(workingEntries, facultyName, startHour, endHour, ignoreId) {
  return workingEntries.find(
    (e) =>
      e.id !== ignoreId &&
      e.faculty === facultyName &&
      intervalsOverlap(e.startHour, e.endHour, startHour, endHour)
  );
}

function roomBusyEntry(workingEntries, roomName, startHour, endHour, ignoreId) {
  return workingEntries.find(
    (e) =>
      e.id !== ignoreId &&
      e.room === roomName &&
      intervalsOverlap(e.startHour, e.endHour, startHour, endHour)
  );
}

function facultyLoad(workingEntries, facultyName, ignoreId) {
  return workingEntries.filter((e) => e.id !== ignoreId && e.faculty === facultyName).length;
}

function hasAdjacentClass(workingEntries, facultyName, startHour, endHour, ignoreId) {
  return workingEntries.some(
    (e) =>
      e.id !== ignoreId &&
      e.faculty === facultyName &&
      (e.endHour === startHour || e.startHour === endHour)
  );
}

function isResourceDisrupted(resourceType, resourceName, startHour, endHour, disruptions) {
  return disruptions.some(
    (d) =>
      d.resourceName === resourceName &&
      ((resourceType === 'faculty' && d.resourceType === 'faculty') ||
        (resourceType !== 'faculty' && d.resourceType !== 'faculty')) &&
      intervalsOverlap(d.startHour, d.endHour, startHour, endHour)
  );
}

function subjectCompatibility(faculty, subject) {
  const primaries = faculty.primarySubjects || [];
  if (primaries.some((s) => s.toLowerCase() === subject.toLowerCase())) {
    return { level: 'direct', label: 'Direct Subject Match', bonus: 40 };
  }
  if (primaries.length === 0) {
    // Declared free in official sheet without restricting subjects
    return { level: 'general', label: 'Eligible Substitute (unrestricted in dataset)', bonus: 22 };
  }
  // Has a different primary subject (e.g., Maths faculty covering DSA)
  return { level: 'cross', label: `Cross-Subject Backup (primary: ${primaries.join(', ')})`, bonus: 8 };
}

function formatWindows(windows) {
  if (!windows || windows.length === 0) return 'None declared';
  return windows.map((w) => formatSlot(w.start, w.end)).join(', ');
}

/**
 * Evaluate all faculty candidates for an affected entry against the working timetable.
 */
function evaluateFacultyCandidates(entry, workingEntries, facultyList, allDisruptions) {
  const valid = [];
  const rejected = [];

  for (const f of facultyList) {
    if (f.name === entry.faculty) {
      rejected.push({ name: f.name, reason: 'Original faculty (disrupted/unavailable).' });
      continue;
    }

    if (isResourceDisrupted('faculty', f.name, entry.startHour, entry.endHour, allDisruptions)) {
      rejected.push({
        name: f.name,
        reason: `Marked unavailable during ${entry.period} by an active disruption.`,
      });
      continue;
    }

    const busy = facultyBusyEntry(workingEntries, f.name, entry.startHour, entry.endHour, entry.id);
    if (busy) {
      rejected.push({
        name: f.name,
        reason: `Teacher Clash: already teaching ${busy.className} ${busy.subject} (${entry.period}).`,
      });
      continue;
    }

    const available = isCoveredByWindows(f.freeWindows, entry.startHour, entry.endHour);
    if (!available) {
      rejected.push({
        name: f.name,
        reason: `Not declared free during ${entry.period} (declared free: ${formatWindows(f.freeWindows)}).`,
      });
      continue;
    }

    const subj = subjectCompatibility(f, entry.subject);
    const load = facultyLoad(workingEntries, f.name, entry.id);
    const backToBack = hasAdjacentClass(workingEntries, f.name, entry.startHour, entry.endHour, entry.id);

    // Deterministic scoring: subject match + workload balance + fatigue avoidance
    const score = Math.max(
      10,
      Math.min(
        100,
        55 + subj.bonus - load * 12 - (backToBack ? 10 : 0)
      )
    );

    const reasons = [
      `Declared free during ${entry.period} (window: ${formatWindows(f.freeWindows)})`,
      'Zero timetable clash confirmed',
      subj.label,
      load === 0
        ? 'Lowest daily workload (0 other classes)'
        : `Currently assigned ${load} other class${load > 1 ? 'es' : ''}`,
    ];
    if (backToBack) {
      reasons.push('Note: creates a back-to-back teaching slot');
    }

    valid.push({
      faculty: f.name,
      score,
      subjectCompatibility: subj,
      currentLoad: load,
      backToBack,
      freeWindowsLabel: formatWindows(f.freeWindows),
      reasons,
    });
  }

  valid.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.currentLoad !== b.currentLoad) return a.currentLoad - b.currentLoad;
    return a.faculty.localeCompare(b.faculty);
  });

  return { valid, rejected };
}

/**
 * Evaluate all room/lab candidates for an affected entry against the working timetable.
 */
function evaluateRoomCandidates(entry, workingEntries, roomList, allDisruptions) {
  const valid = [];
  const rejected = [];

  for (const r of roomList) {
    if (r.name === entry.room) {
      rejected.push({ name: r.name, type: r.type, reason: 'Original room (disrupted/unavailable).' });
      continue;
    }

    // Lab sessions strictly require a laboratory
    if (entry.isLab && r.type !== 'lab') {
      rejected.push({
        name: r.name,
        type: r.type,
        reason: `Incompatible type: ${entry.subject} requires a laboratory, but ${r.name} is a classroom.`,
      });
      continue;
    }

    if (isResourceDisrupted(r.type, r.name, entry.startHour, entry.endHour, allDisruptions)) {
      rejected.push({
        name: r.name,
        type: r.type,
        reason: `Marked unavailable during ${entry.period} by an active disruption.`,
      });
      continue;
    }

    const busy = roomBusyEntry(workingEntries, r.name, entry.startHour, entry.endHour, entry.id);
    if (busy) {
      rejected.push({
        name: r.name,
        type: r.type,
        reason: `Room Clash: occupied by ${busy.className} ${busy.subject} (${entry.period}).`,
      });
      continue;
    }

    const available = isCoveredByWindows(r.freeWindows, entry.startHour, entry.endHour);
    if (!available) {
      rejected.push({
        name: r.name,
        type: r.type,
        reason: `Not declared free during ${entry.period} (declared free: ${formatWindows(r.freeWindows)}).`,
      });
      continue;
    }

    // Prefer classroom for lecture sessions so labs stay reserved for labs
    const exactTypeMatch = entry.isLab ? r.type === 'lab' : r.type === 'classroom';
    const score = exactTypeMatch ? 95 : 70;
    const reasons = [
      `Declared free during ${entry.period} (window: ${formatWindows(r.freeWindows)})`,
      'Zero room clash confirmed',
      exactTypeMatch
        ? `Exact facility match (${r.type})`
        : `Fallback facility (assigning lab for non-lab lecture)`,
    ];

    valid.push({
      room: r.name,
      roomType: r.type,
      score,
      exactTypeMatch,
      freeWindowsLabel: formatWindows(r.freeWindows),
      reasons,
    });
  }

  valid.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.room.localeCompare(b.room);
  });

  return { valid, rejected };
}

/**
 * Find optional advisory note when no in-slot replacement exists
 * (e.g., Lab 1, Kulkarni, and SY-A are all free at 12–1).
 * NEVER auto-applied and clearly marked as out-of-slot manual advisory.
 */
function findOutOfSlotAdvisory(entry, workingEntries, facultyList, roomList, allDisruptions) {
  const options = [];
  for (const period of PERIODS) {
    if (period.start === entry.startHour && period.end === entry.endHour) continue;

    // Class must be free
    const classBusy = workingEntries.some(
      (e) =>
        e.id !== entry.id &&
        e.className === entry.className &&
        intervalsOverlap(e.startHour, e.endHour, period.start, period.end)
    );
    if (classBusy) continue;

    // Original faculty must be free & declared available (or another free faculty)
    const facInfo = facultyList.find((f) => f.name === entry.faculty);
    const facAvailable =
      facInfo &&
      !isResourceDisrupted('faculty', entry.faculty, period.start, period.end, allDisruptions) &&
      !facultyBusyEntry(workingEntries, entry.faculty, period.start, period.end, entry.id) &&
      isCoveredByWindows(facInfo.freeWindows, period.start, period.end);
    if (!facAvailable) continue;

    // Matching room type must be free & declared available
    const candidateRoom = roomList.find(
      (r) =>
        (entry.isLab ? r.type === 'lab' : r.type === 'classroom') &&
        !isResourceDisrupted(r.type, r.name, period.start, period.end, allDisruptions) &&
        !roomBusyEntry(workingEntries, r.name, period.start, period.end, entry.id) &&
        isCoveredByWindows(r.freeWindows, period.start, period.end)
    );
    if (!candidateRoom) continue;

    options.push({
      suggestedPeriod: period.label,
      faculty: entry.faculty,
      room: candidateRoom.name,
      note: `Manual option only (outside original ${entry.period} slot): ${entry.className}, ${entry.faculty}, and ${candidateRoom.name} are all declared free during ${period.label}.`,
    });
  }
  return options;
}

/**
 * Compute ranked, conflict-free recovery proposals for a parsed disruption.
 * Starts from the LATEST saved timetable and respects all previously active disruptions.
 */
export function computeRecovery({
  interpretation,
  timetable,
  facultyList,
  roomList,
  activeDisruptions = [],
}) {
  const newDisruption = {
    resourceType: interpretation.resourceType,
    resourceName: interpretation.resourceName,
    disruptionType: interpretation.disruptionType,
    startHour: interpretation.startHour,
    endHour: interpretation.endHour,
  };
  const allDisruptions = [...activeDisruptions, newDisruption];

  const affectedEntries = timetable.filter((entry) => {
    const overlaps = intervalsOverlap(
      entry.startHour,
      entry.endHour,
      interpretation.startHour,
      interpretation.endHour
    );
    if (!overlaps) return false;
    return interpretation.resourceType === 'faculty'
      ? entry.faculty === interpretation.resourceName
      : entry.room === interpretation.resourceName;
  });

  if (affectedEntries.length === 0) {
    const validation = validateTimetable(timetable, {
      facultyList,
      roomList,
      activeDisruptions: allDisruptions,
    });
    return {
      status: 'no_impact',
      summary: `No scheduled classes are affected by ${interpretation.resourceName} being unavailable during ${interpretation.timeLabel}.`,
      affectedClasses: [],
      recommendations: [],
      proposedTimetable: timetable,
      changes: [],
      validation,
      unresolvable: [],
    };
  }

  // Deep clone working timetable so sequential updates within the same disruption never clash
  const workingTimetable = timetable.map((e) => ({ ...e }));
  const recommendations = [];
  const unresolvable = [];
  const changes = [];

  // Process earliest / most constrained entries first (labs have fewer options than lectures)
  const orderedAffected = [...affectedEntries].sort((a, b) => {
    if (a.startHour !== b.startHour) return a.startHour - b.startHour;
    return (b.isLab ? 1 : 0) - (a.isLab ? 1 : 0);
  });

  for (const affected of orderedAffected) {
    const idx = workingTimetable.findIndex((e) => e.id === affected.id);
    const needFaculty = interpretation.resourceType === 'faculty';
    const needRoom = !needFaculty;

    if (needFaculty) {
      const { valid, rejected } = evaluateFacultyCandidates(
        affected,
        workingTimetable,
        facultyList,
        allDisruptions
      );

      if (valid.length === 0) {
        const advisory = findOutOfSlotAdvisory(
          affected,
          workingTimetable,
          facultyList,
          roomList,
          allDisruptions
        );
        unresolvable.push({
          entryId: affected.id,
          className: affected.className,
          subject: affected.subject,
          period: affected.period,
          originalFaculty: affected.faculty,
          originalRoom: affected.room,
          reason: `No valid replacement faculty is available during ${affected.period} with the supplied resource data.`,
          rejectedCandidates: rejected,
          outOfSlotAdvisories: advisory,
        });
        recommendations.push({
          entryId: affected.id,
          className: affected.className,
          subject: affected.subject,
          period: affected.period,
          isLab: affected.isLab,
          originalFaculty: affected.faculty,
          originalRoom: affected.room,
          status: 'no_valid_solution',
          recommended: null,
          alternatives: [],
          rejectedCandidates: rejected,
          outOfSlotAdvisories: advisory,
          explanation: `Unable to recover ${affected.className} ${affected.subject} (${affected.period}): all other faculty are either busy, disrupted, or not declared free during ${affected.period}.`,
        });
        continue;
      }

      // Test candidates with independent full-timetable validator before accepting
      let chosen = null;
      let chosenValidation = null;
      const verifiedAlternatives = [];

      for (const candidate of valid) {
        const trial = workingTimetable.map((e, i) =>
          i === idx
            ? {
                ...e,
                faculty: candidate.faculty,
                room: affected.room,
                modificationReason: `${interpretation.resourceName} ${interpretation.disruptionType} (${interpretation.timeLabel})`,
              }
            : e
        );
        const check = validateTimetable(trial, {
          facultyList,
          roomList,
          baselineEntries: timetable,
        });
        if (check.valid) {
          const proposalObj = {
            newFaculty: candidate.faculty,
            newRoom: affected.room,
            keepRoom: true,
            score: candidate.score,
            subjectCompatibility: candidate.subjectCompatibility,
            currentLoad: candidate.currentLoad,
            backToBack: candidate.backToBack,
            freeWindowsLabel: candidate.freeWindowsLabel,
            reasons: candidate.reasons,
            validation: check,
          };
          if (!chosen) {
            chosen = proposalObj;
            chosenValidation = check;
          } else {
            verifiedAlternatives.push(proposalObj);
          }
        } else {
          rejected.push({
            name: candidate.faculty,
            reason: check.conflicts.map((c) => c.message).join(' '),
          });
        }
      }

      if (!chosen) {
        unresolvable.push({
          entryId: affected.id,
          className: affected.className,
          subject: affected.subject,
          period: affected.period,
          originalFaculty: affected.faculty,
          originalRoom: affected.room,
          reason: `All candidate replacements failed independent zero-clash validation.`,
          rejectedCandidates: rejected,
          outOfSlotAdvisories: [],
        });
        continue;
      }

      // Commit chosen change into workingTimetable so subsequent entries see updated load/clashes
      const reasonText = `${interpretation.resourceName} unavailable (${interpretation.disruptionType}, ${interpretation.timeLabel})`;
      workingTimetable[idx] = {
        ...workingTimetable[idx],
        faculty: chosen.newFaculty,
        room: chosen.newRoom,
        isModified: true,
        modificationReason: reasonText,
      };

      const explanation = `${chosen.newFaculty} is recommended for ${affected.className} ${affected.subject} (${affected.period}) because they are declared free (${chosen.freeWindowsLabel}), introduce zero teacher/class/room clashes, and keep room ${affected.room} unchanged (${chosen.currentLoad === 0 ? 'lowest daily workload' : `${chosen.currentLoad} existing class`}; ${chosen.subjectCompatibility.label}).`;

      recommendations.push({
        entryId: affected.id,
        className: affected.className,
        subject: affected.subject,
        period: affected.period,
        startHour: affected.startHour,
        endHour: affected.endHour,
        isLab: affected.isLab,
        originalFaculty: affected.faculty,
        originalRoom: affected.room,
        status: 'resolved',
        recommended: chosen,
        alternatives: verifiedAlternatives,
        rejectedCandidates: rejected,
        conflictCheck: chosenValidation.checks,
        explanation,
      });

      changes.push({
        entryId: affected.id,
        className: affected.className,
        subject: affected.subject,
        period: affected.period,
        startHour: affected.startHour,
        endHour: affected.endHour,
        originalFaculty: affected.faculty,
        newFaculty: chosen.newFaculty,
        originalRoom: affected.room,
        newRoom: chosen.newRoom,
        reason: reasonText,
      });
    } else if (needRoom) {
      const { valid, rejected } = evaluateRoomCandidates(
        affected,
        workingTimetable,
        roomList,
        allDisruptions
      );

      if (valid.length === 0) {
        const advisory = findOutOfSlotAdvisory(
          affected,
          workingTimetable,
          facultyList,
          roomList,
          allDisruptions
        );
        const typeNote = affected.isLab
          ? `Because ${affected.subject} is a laboratory session, only laboratories are eligible. Other labs are either occupied or outside their declared free window during ${affected.period}.`
          : `All other classrooms are either occupied or not declared free during ${affected.period}.`;

        unresolvable.push({
          entryId: affected.id,
          className: affected.className,
          subject: affected.subject,
          period: affected.period,
          originalFaculty: affected.faculty,
          originalRoom: affected.room,
          reason: `No valid replacement ${affected.isLab ? 'laboratory' : 'room'} exists during ${affected.period} in the supplied resource data. ${typeNote}`,
          rejectedCandidates: rejected,
          outOfSlotAdvisories: advisory,
        });

        recommendations.push({
          entryId: affected.id,
          className: affected.className,
          subject: affected.subject,
          period: affected.period,
          startHour: affected.startHour,
          endHour: affected.endHour,
          isLab: affected.isLab,
          originalFaculty: affected.faculty,
          originalRoom: affected.room,
          status: 'no_valid_solution',
          recommended: null,
          alternatives: [],
          rejectedCandidates: rejected,
          outOfSlotAdvisories: advisory,
          explanation: `No valid replacement ${affected.isLab ? 'laboratory' : 'room'} is available during ${affected.period}. ${typeNote}${advisory.length ? ` (Advisory: ${advisory[0].note})` : ''}`,
        });
        continue;
      }

      let chosen = null;
      let chosenValidation = null;
      const verifiedAlternatives = [];

      for (const candidate of valid) {
        const trial = workingTimetable.map((e, i) =>
          i === idx
            ? {
                ...e,
                faculty: affected.faculty,
                room: candidate.room,
                modificationReason: `${interpretation.resourceName} ${interpretation.disruptionType} (${interpretation.timeLabel})`,
              }
            : e
        );
        const check = validateTimetable(trial, {
          facultyList,
          roomList,
          baselineEntries: timetable,
        });
        if (check.valid) {
          const proposalObj = {
            newFaculty: affected.faculty,
            newRoom: candidate.room,
            roomType: candidate.roomType,
            keepFaculty: true,
            score: candidate.score,
            exactTypeMatch: candidate.exactTypeMatch,
            freeWindowsLabel: candidate.freeWindowsLabel,
            reasons: candidate.reasons,
            validation: check,
          };
          if (!chosen) {
            chosen = proposalObj;
            chosenValidation = check;
          } else {
            verifiedAlternatives.push(proposalObj);
          }
        } else {
          rejected.push({
            name: candidate.room,
            type: candidate.roomType,
            reason: check.conflicts.map((c) => c.message).join(' '),
          });
        }
      }

      if (!chosen) {
        unresolvable.push({
          entryId: affected.id,
          className: affected.className,
          subject: affected.subject,
          period: affected.period,
          originalFaculty: affected.faculty,
          originalRoom: affected.room,
          reason: `All candidate rooms failed independent zero-clash validation.`,
          rejectedCandidates: rejected,
          outOfSlotAdvisories: [],
        });
        continue;
      }

      const reasonText = `${interpretation.resourceName} unavailable (${interpretation.disruptionType}, ${interpretation.timeLabel})`;
      workingTimetable[idx] = {
        ...workingTimetable[idx],
        faculty: chosen.newFaculty,
        room: chosen.newRoom,
        isModified: true,
        modificationReason: reasonText,
      };

      const explanation = `Room ${chosen.newRoom} (${chosen.roomType}) is recommended for ${affected.className} ${affected.subject} (${affected.period}) because it is declared free (${chosen.freeWindowsLabel}), matches session type, keeps faculty ${affected.faculty} unchanged, and passes all zero-clash checks.`;

      recommendations.push({
        entryId: affected.id,
        className: affected.className,
        subject: affected.subject,
        period: affected.period,
        startHour: affected.startHour,
        endHour: affected.endHour,
        isLab: affected.isLab,
        originalFaculty: affected.faculty,
        originalRoom: affected.room,
        status: 'resolved',
        recommended: chosen,
        alternatives: verifiedAlternatives,
        rejectedCandidates: rejected,
        conflictCheck: chosenValidation.checks,
        explanation,
      });

      changes.push({
        entryId: affected.id,
        className: affected.className,
        subject: affected.subject,
        period: affected.period,
        startHour: affected.startHour,
        endHour: affected.endHour,
        originalFaculty: affected.faculty,
        newFaculty: chosen.newFaculty,
        originalRoom: affected.room,
        newRoom: chosen.newRoom,
        reason: reasonText,
      });
    }
  }

  // Final independent validation on the complete proposed timetable
  const finalValidation = validateTimetable(workingTimetable, {
    facultyList,
    roomList,
    baselineEntries: timetable,
  });

  let status = 'resolved';
  let summary = '';
  if (unresolvable.length === affectedEntries.length) {
    status = 'no_valid_solution';
    summary = `No valid solution exists with the supplied resource data. ${unresolvable[0].reason} Previous timetable remains preserved.`;
  } else if (unresolvable.length > 0) {
    status = 'partial';
    summary = `Recovered ${changes.length} of ${affectedEntries.length} affected classes. ${unresolvable.length} could not be resolved in-slot with supplied resources.`;
  } else {
    status = 'resolved';
    summary = `Successfully prepared zero-clash recovery for all ${changes.length} affected class${changes.length > 1 ? 'es' : ''}.`;
  }

  return {
    status,
    summary,
    affectedClasses: affectedEntries,
    recommendations,
    unresolvable,
    changes,
    proposedTimetable: workingTimetable,
    validation: finalValidation,
  };
}
