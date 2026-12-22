import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initDatabase,
  seedOfficialData,
  getTimetable,
  getFaculty,
  getRooms,
  getDisruptions,
  getNotifications,
  saveTimetableUpdate,
  recordDisruption,
  insertNotifications,
} from '../server/db.js';
import { analyzeDisruption } from '../server/nlpParser.js';
import { computeRecovery } from '../server/recoveryEngine.js';
import { validateTimetable } from '../server/validator.js';
import { buildStudentNotifications } from '../server/notifier.js';

function freshEnv() {
  const db = initDatabase(':memory:');
  seedOfficialData(db);
  return {
    db,
    timetable: getTimetable(db),
    faculty: getFaculty(db),
    rooms: getRooms(db),
  };
}

test('NLP variations produce equivalent interpretations', async () => {
  const { timetable, faculty, rooms } = freshEnv();
  const phrases = [
    'Patil sir is on leave after 11.',
    "Patil won't be available post 11.",
    'Patil is absent from 11 AM onwards.',
  ];
  for (const p of phrases) {
    const res = await analyzeDisruption(p, {
      timetable,
      facultyList: faculty,
      roomList: rooms,
      useLLM: false,
    });
    assert.equal(res.needsClarification, false, `Failed for: ${p}`);
    assert.equal(res.interpretation.resourceType, 'faculty');
    assert.equal(res.interpretation.resourceName, 'Patil');
    assert.equal(res.interpretation.startHour, 11);
    assert.equal(res.interpretation.endHour, 13);
    assert.equal(res.affectedCount, 1);
    assert.equal(res.affectedClasses[0].className, 'SY-B');
    assert.equal(res.affectedClasses[0].subject, 'DSA');
  }
});

test('NLP asks clarification when resource or timing is ambiguous', async () => {
  const { timetable, faculty, rooms } = freshEnv();
  const r1 = await analyzeDisruption('Someone is absent today', {
    timetable,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  assert.equal(r1.needsClarification, true);

  const r2 = await analyzeDisruption('Patil sir is absent', {
    timetable,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  assert.equal(r2.needsClarification, true);
});

test('Test 1: Teacher absence (Patil after 11 -> assigns Deshmukh, keeps Room 302)', async () => {
  const { timetable, faculty, rooms } = freshEnv();
  const analysis = await analyzeDisruption('Patil sir is on leave after 11.', {
    timetable,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  const recovery = computeRecovery({
    interpretation: analysis.interpretation,
    timetable,
    facultyList: faculty,
    roomList: rooms,
  });

  assert.equal(recovery.status, 'resolved');
  assert.equal(recovery.changes.length, 1);
  assert.equal(recovery.changes[0].className, 'SY-B');
  assert.equal(recovery.changes[0].subject, 'DSA');
  assert.equal(recovery.changes[0].newFaculty, 'Deshmukh');
  assert.equal(recovery.changes[0].newRoom, '302');
  assert.equal(recovery.validation.valid, true);
});

test('Test 2: Classroom unavailability (Room 302 from 12 to 1 -> assigns Room 303, keeps Joshi)', async () => {
  const { timetable, faculty, rooms } = freshEnv();
  const analysis = await analyzeDisruption('Room 302 is unavailable from 12 to 1.', {
    timetable,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  const recovery = computeRecovery({
    interpretation: analysis.interpretation,
    timetable,
    facultyList: faculty,
    roomList: rooms,
  });

  assert.equal(recovery.status, 'resolved');
  assert.equal(recovery.changes.length, 1);
  assert.equal(recovery.changes[0].className, 'SY-B');
  assert.equal(recovery.changes[0].subject, 'Maths');
  assert.equal(recovery.changes[0].newFaculty, 'Joshi');
  assert.equal(recovery.changes[0].newRoom, '303');
  assert.equal(recovery.validation.valid, true);
});

test('Test 3 & 8: Laboratory unavailability (Lab 2 today -> NO valid solution, never assigns Lab 1 at 11-12)', async () => {
  const { timetable, faculty, rooms } = freshEnv();
  const analysis = await analyzeDisruption('Lab 2 computers are not working today.', {
    timetable,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  const recovery = computeRecovery({
    interpretation: analysis.interpretation,
    timetable,
    facultyList: faculty,
    roomList: rooms,
  });

  assert.equal(recovery.status, 'no_valid_solution');
  assert.equal(recovery.changes.length, 0);
  assert.equal(recovery.unresolvable.length, 1);
  assert.equal(recovery.unresolvable[0].subject, 'DBMS Lab');
  // Ensure Lab 2 is still preserved in proposedTimetable (no fake assignment!)
  const dbmsEntry = recovery.proposedTimetable.find((e) => e.subject === 'DBMS Lab');
  assert.equal(dbmsEntry.room, 'Lab 2');
  // Advisory should mention Lab 1 at 12-1 as manual-only out-of-slot note
  assert.ok(recovery.unresolvable[0].outOfSlotAdvisories.length > 0);
  assert.equal(recovery.unresolvable[0].outOfSlotAdvisories[0].suggestedPeriod, '12–1');
});

test('Test 4: Teacher clash detection catches double-booked faculty', () => {
  const { timetable, faculty, rooms } = freshEnv();
  const bad = timetable.map((e) =>
    e.id === 'tt-3' ? { ...e, faculty: 'Kulkarni' } : e
  );
  const check = validateTimetable(bad, { facultyList: faculty, roomList: rooms });
  assert.equal(check.valid, false);
  assert.equal(check.checks.teacherClash.passed, false);
  assert.ok(check.conflicts.some((c) => c.type === 'TEACHER_CLASH' && c.resource === 'Kulkarni'));
});

test('Test 5: Class clash detection catches overlapping lectures for same class', () => {
  const { timetable, faculty, rooms } = freshEnv();
  const bad = timetable.map((e) =>
    e.id === 'tt-3' ? { ...e, className: 'SY-A' } : e
  );
  const check = validateTimetable(bad, { facultyList: faculty, roomList: rooms });
  assert.equal(check.valid, false);
  assert.equal(check.checks.classClash.passed, false);
  assert.ok(check.conflicts.some((c) => c.type === 'CLASS_CLASH' && c.resource === 'SY-A'));
});

test('Test 6: Room clash detection catches double-booked rooms', () => {
  const { timetable, faculty, rooms } = freshEnv();
  const bad = timetable.map((e) =>
    e.id === 'tt-3' ? { ...e, room: 'Lab 2' } : e
  );
  const check = validateTimetable(bad, { facultyList: faculty, roomList: rooms });
  assert.equal(check.valid, false);
  assert.equal(check.checks.roomClash.passed, false);
  assert.ok(check.conflicts.some((c) => c.type === 'ROOM_CLASH' && c.resource === 'Lab 2'));
});

test('Test 7: Second consecutive disruption preserves first valid change and rejects invalid Lab 1 shift', async () => {
  const { db, timetable, faculty, rooms } = freshEnv();

  // First disruption: Patil on leave after 11
  const a1 = await analyzeDisruption('Patil sir is on leave after 11.', {
    timetable,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  const r1 = computeRecovery({
    interpretation: a1.interpretation,
    timetable,
    facultyList: faculty,
    roomList: rooms,
  });
  assert.equal(r1.status, 'resolved');

  recordDisruption({
    id: 'dis-1',
    rawInput: 'Patil sir is on leave after 11.',
    resourceType: 'faculty',
    resourceName: 'Patil',
    disruptionType: 'Absent / On Leave',
    startHour: 11,
    endHour: 13,
    status: 'applied',
    summary: 'Assigned Deshmukh to SY-B DSA',
    affectedCount: 1,
    recoveredCount: 1,
  }, db);

  saveTimetableUpdate({
    updatedEntries: r1.proposedTimetable,
    description: 'Patil recovery',
    disruptionId: 'dis-1',
    changes: r1.changes,
  }, db);

  // Second disruption starts from latest saved timetable
  const latest = getTimetable(db);
  const active = getDisruptions(db).filter((d) => d.status === 'applied');
  const a2 = await analyzeDisruption('Lab 2 computers are not working today.', {
    timetable: latest,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  const r2 = computeRecovery({
    interpretation: a2.interpretation,
    timetable: latest,
    facultyList: faculty,
    roomList: rooms,
    activeDisruptions: active,
  });

  assert.equal(r2.status, 'no_valid_solution');
  // Verify previously applied change (Deshmukh in SY-B DSA) is preserved!
  const persistedAfter = getTimetable(db);
  const sybDsa = persistedAfter.find((e) => e.id === 'tt-3');
  assert.equal(sybDsa.faculty, 'Deshmukh');
  assert.equal(sybDsa.room, '302');
  assert.equal(sybDsa.isModified, true);
});

test('Test 9 & 10: Sequential faculty disruption (Kulkarni after Patil) + notification generation', async () => {
  const { db, timetable, faculty, rooms } = freshEnv();

  // First: Patil after 11 -> Deshmukh takes SY-B DSA (11-12)
  const a1 = await analyzeDisruption('Patil sir is on leave after 11.', {
    timetable,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  const r1 = computeRecovery({
    interpretation: a1.interpretation,
    timetable,
    facultyList: faculty,
    roomList: rooms,
  });
  saveTimetableUpdate({
    updatedEntries: r1.proposedTimetable,
    description: 'Patil recovery',
    disruptionId: 'dis-p',
    changes: r1.changes,
  }, db);

  // Second: Kulkarni absent today -> Deshmukh is now busy 11-12, so engine MUST pick Joshi!
  const latest = getTimetable(db);
  const a2 = await analyzeDisruption('Kulkarni sir is absent today.', {
    timetable: latest,
    facultyList: faculty,
    roomList: rooms,
    useLLM: false,
  });
  const r2 = computeRecovery({
    interpretation: a2.interpretation,
    timetable: latest,
    facultyList: faculty,
    roomList: rooms,
    activeDisruptions: [
      { resourceType: 'faculty', resourceName: 'Patil', startHour: 11, endHour: 13 },
    ],
  });

  assert.equal(r2.status, 'resolved');
  assert.equal(r2.changes[0].newFaculty, 'Joshi');
  assert.equal(r2.changes[0].newRoom, 'Lab 2');
  assert.equal(r2.validation.valid, true);

  // Generate & store student notifications
  const notices = buildStudentNotifications(r2.changes, { disruptionId: 'dis-k' });
  insertNotifications(notices, db);
  const stored = getNotifications(db);
  assert.equal(stored.length, 1);
  assert.match(stored[0].message, /SY-A/);
  assert.match(stored[0].message, /DBMS Lab/);
  assert.match(stored[0].message, /Joshi/);
  assert.match(stored[0].message, /Lab 2/);
  assert.match(stored[0].message, /11–12/);
});

test('Lab type mismatch is rejected by validator', () => {
  const { timetable, faculty, rooms } = freshEnv();
  const bad = timetable.map((e) =>
    e.id === 'tt-2' ? { ...e, room: '303' } : e
  );
  const check = validateTimetable(bad, {
    facultyList: faculty,
    roomList: rooms,
    baselineEntries: timetable,
  });
  assert.equal(check.valid, false);
  assert.ok(check.conflicts.some((c) => c.type === 'LAB_TYPE_MISMATCH'));
});
