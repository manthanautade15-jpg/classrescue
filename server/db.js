import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
  OFFICIAL_FACULTY,
  OFFICIAL_ROOMS,
  OFFICIAL_TIMETABLE,
  formatSlot,
} from './constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDbPath = process.env.VERCEL
  ? path.join('/tmp', 'classrescue.db')
  : path.join(__dirname, '..', 'data', 'classrescue.db');

let dbInstance = null;

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function initDatabase(customPath = null) {
  const dbPath = customPath || process.env.DB_PATH || defaultDbPath;
  let db;
  try {
    if (dbPath !== ':memory:') {
      ensureDir(dbPath);
    }
    db = new DatabaseSync(dbPath);
  } catch (err) {
    console.warn(`SQLite file open failed at ${dbPath}; falling back to :memory:.`, err.message);
    db = new DatabaseSync(':memory:');
  }

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS faculty (
      name TEXT PRIMARY KEY,
      primary_subjects_json TEXT NOT NULL,
      free_windows_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rooms (
      name TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('classroom', 'lab')),
      free_windows_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS timetable (
      id TEXT PRIMARY KEY,
      start_hour INTEGER NOT NULL,
      end_hour INTEGER NOT NULL,
      class_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      faculty TEXT NOT NULL,
      room TEXT NOT NULL,
      is_lab INTEGER NOT NULL DEFAULT 0,
      original_faculty TEXT NOT NULL,
      original_room TEXT NOT NULL,
      is_modified INTEGER NOT NULL DEFAULT 0,
      modification_reason TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS disruptions (
      id TEXT PRIMARY KEY,
      raw_input TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_name TEXT NOT NULL,
      disruption_type TEXT NOT NULL,
      start_hour INTEGER NOT NULL,
      end_hour INTEGER NOT NULL,
      status TEXT NOT NULL,
      summary TEXT,
      affected_count INTEGER NOT NULL DEFAULT 0,
      recovered_count INTEGER NOT NULL DEFAULT 0,
      details_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS timetable_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      version_label TEXT NOT NULL,
      action_type TEXT NOT NULL,
      description TEXT NOT NULL,
      disruption_id TEXT,
      snapshot_json TEXT NOT NULL,
      changes_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      disruption_id TEXT,
      class_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      period TEXT NOT NULL,
      original_faculty TEXT,
      new_faculty TEXT NOT NULL,
      original_room TEXT,
      new_room TEXT NOT NULL,
      reason TEXT,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const count = db.prepare('SELECT COUNT(*) AS cnt FROM timetable').get().cnt;
  if (count === 0) {
    seedOfficialData(db);
  }

  dbInstance = db;
  return db;
}

export function getDb() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function seedOfficialData(db = getDb()) {
  const now = new Date().toISOString();

  db.exec('BEGIN TRANSACTION');
  try {
    db.exec(`
      DELETE FROM notifications;
      DELETE FROM timetable_history;
      DELETE FROM disruptions;
      DELETE FROM timetable;
      DELETE FROM faculty;
      DELETE FROM rooms;
    `);

    const insertFaculty = db.prepare(
      'INSERT INTO faculty (name, primary_subjects_json, free_windows_json) VALUES (?, ?, ?)'
    );
    for (const f of OFFICIAL_FACULTY) {
      insertFaculty.run(
        f.name,
        JSON.stringify(f.primarySubjects),
        JSON.stringify(f.freeWindows)
      );
    }

    const insertRoom = db.prepare(
      'INSERT INTO rooms (name, type, free_windows_json) VALUES (?, ?, ?)'
    );
    for (const r of OFFICIAL_ROOMS) {
      insertRoom.run(r.name, r.type, JSON.stringify(r.freeWindows));
    }

    const insertTT = db.prepare(`
      INSERT INTO timetable (
        id, start_hour, end_hour, class_name, subject, faculty, room, is_lab,
        original_faculty, original_room, is_modified, modification_reason, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
    `);
    for (const entry of OFFICIAL_TIMETABLE) {
      insertTT.run(
        entry.id,
        entry.startHour,
        entry.endHour,
        entry.className,
        entry.subject,
        entry.faculty,
        entry.room,
        entry.isLab ? 1 : 0,
        entry.faculty,
        entry.room,
        now
      );
    }

    const snapshot = readTimetableRaw(db);
    db.prepare(`
      INSERT INTO timetable_history (version_label, action_type, description, disruption_id, snapshot_json, changes_json, created_at)
      VALUES (?, ?, ?, NULL, ?, ?, ?)
    `).run(
      'v1.0',
      'initial',
      'Official baseline timetable loaded (4 sessions, 4 faculty, 5 rooms/labs).',
      JSON.stringify(snapshot),
      JSON.stringify([]),
      now
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function mapTimetableRow(row) {
  return {
    id: row.id,
    startHour: row.start_hour,
    endHour: row.end_hour,
    period: formatSlot(row.start_hour, row.end_hour),
    className: row.class_name,
    subject: row.subject,
    faculty: row.faculty,
    room: row.room,
    isLab: Boolean(row.is_lab),
    originalFaculty: row.original_faculty,
    originalRoom: row.original_room,
    isModified: Boolean(row.is_modified),
    modificationReason: row.modification_reason,
    updatedAt: row.updated_at,
  };
}

function readTimetableRaw(db = getDb()) {
  const rows = db
    .prepare(
      'SELECT * FROM timetable ORDER BY start_hour ASC, class_name ASC, subject ASC'
    )
    .all();
  return rows.map(mapTimetableRow);
}

export function getTimetable(db = getDb()) {
  return readTimetableRaw(db);
}

export function getFaculty(db = getDb()) {
  return db
    .prepare('SELECT * FROM faculty ORDER BY name ASC')
    .all()
    .map((r) => ({
      name: r.name,
      primarySubjects: JSON.parse(r.primary_subjects_json),
      freeWindows: JSON.parse(r.free_windows_json),
    }));
}

export function getRooms(db = getDb()) {
  return db
    .prepare('SELECT * FROM rooms ORDER BY type ASC, name ASC')
    .all()
    .map((r) => ({
      name: r.name,
      type: r.type,
      freeWindows: JSON.parse(r.free_windows_json),
    }));
}

export function getDisruptions(db = getDb()) {
  return db
    .prepare('SELECT * FROM disruptions ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: r.id,
      rawInput: r.raw_input,
      resourceType: r.resource_type,
      resourceName: r.resource_name,
      disruptionType: r.disruption_type,
      startHour: r.start_hour,
      endHour: r.end_hour,
      timeLabel: formatSlot(r.start_hour, r.end_hour),
      status: r.status,
      summary: r.summary,
      affectedCount: r.affected_count,
      recoveredCount: r.recovered_count,
      details: r.details_json ? JSON.parse(r.details_json) : null,
      createdAt: r.created_at,
    }));
}

export function getHistory(db = getDb()) {
  return db
    .prepare('SELECT * FROM timetable_history ORDER BY id DESC')
    .all()
    .map((r) => ({
      id: r.id,
      versionLabel: r.version_label,
      actionType: r.action_type,
      description: r.description,
      disruptionId: r.disruption_id,
      snapshot: JSON.parse(r.snapshot_json),
      changes: r.changes_json ? JSON.parse(r.changes_json) : [],
      createdAt: r.created_at,
    }));
}

export function getNotifications(db = getDb()) {
  return db
    .prepare('SELECT * FROM notifications ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: r.id,
      disruptionId: r.disruption_id,
      className: r.class_name,
      subject: r.subject,
      period: r.period,
      originalFaculty: r.original_faculty,
      newFaculty: r.new_faculty,
      originalRoom: r.original_room,
      newRoom: r.new_room,
      reason: r.reason,
      message: r.message,
      createdAt: r.created_at,
    }));
}

export function recordDisruption(entry, db = getDb()) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO disruptions (
      id, raw_input, resource_type, resource_name, disruption_type,
      start_hour, end_hour, status, summary, affected_count, recovered_count,
      details_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    entry.id,
    entry.rawInput,
    entry.resourceType,
    entry.resourceName,
    entry.disruptionType,
    entry.startHour,
    entry.endHour,
    entry.status,
    entry.summary || null,
    entry.affectedCount || 0,
    entry.recoveredCount || 0,
    entry.details ? JSON.stringify(entry.details) : null,
    now
  );
  return { ...entry, createdAt: now };
}

export function saveTimetableUpdate({ updatedEntries, description, disruptionId, changes, actionType = 'recovery' }, db = getDb()) {
  const now = new Date().toISOString();
  const historyCount = db.prepare('SELECT COUNT(*) AS cnt FROM timetable_history').get().cnt;
  const versionLabel = `v1.${historyCount}`;

  db.exec('BEGIN TRANSACTION');
  try {
    const updateStmt = db.prepare(`
      UPDATE timetable
      SET faculty = ?, room = ?, is_modified = ?, modification_reason = ?, updated_at = ?
      WHERE id = ?
    `);
    for (const item of updatedEntries) {
      const isModified =
        item.faculty !== item.originalFaculty || item.room !== item.originalRoom ? 1 : 0;
      updateStmt.run(
        item.faculty,
        item.room,
        isModified,
        item.modificationReason || null,
        now,
        item.id
      );
    }

    const fresh = readTimetableRaw(db);
    db.prepare(`
      INSERT INTO timetable_history (version_label, action_type, description, disruption_id, snapshot_json, changes_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      versionLabel,
      actionType,
      description,
      disruptionId || null,
      JSON.stringify(fresh),
      JSON.stringify(changes || []),
      now
    );

    db.exec('COMMIT');
    return { timetable: fresh, versionLabel };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function restorePreviousVersion(db = getDb()) {
  const latestTwo = db
    .prepare('SELECT * FROM timetable_history ORDER BY id DESC LIMIT 2')
    .all();

  if (latestTwo.length < 2) {
    return { restored: false, reason: 'Already at the baseline timetable (no earlier version to restore).' };
  }

  const current = latestTwo[0];
  const previous = latestTwo[1];
  const prevSnapshot = JSON.parse(previous.snapshot_json);
  const now = new Date().toISOString();

  db.exec('BEGIN TRANSACTION');
  try {
    const updateStmt = db.prepare(`
      UPDATE timetable
      SET faculty = ?, room = ?, is_modified = ?, modification_reason = ?, updated_at = ?
      WHERE id = ?
    `);
    for (const item of prevSnapshot) {
      updateStmt.run(
        item.faculty,
        item.room,
        item.isModified ? 1 : 0,
        item.modificationReason || null,
        now,
        item.id
      );
    }

    db.prepare('DELETE FROM timetable_history WHERE id = ?').run(current.id);
    if (current.disruption_id) {
      db.prepare('UPDATE disruptions SET status = ? WHERE id = ?').run('undone', current.disruption_id);
      db.prepare('DELETE FROM notifications WHERE disruption_id = ?').run(current.disruption_id);
    }

    db.exec('COMMIT');
    return {
      restored: true,
      restoredTo: previous.version_label,
      revertedVersion: current.version_label,
      timetable: readTimetableRaw(db),
    };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function insertNotifications(records, db = getDb()) {
  const stmt = db.prepare(`
    INSERT INTO notifications (
      id, disruption_id, class_name, subject, period,
      original_faculty, new_faculty, original_room, new_room,
      reason, message, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  const saved = [];
  for (const r of records) {
    const createdAt = r.createdAt || now;
    stmt.run(
      r.id,
      r.disruptionId || null,
      r.className,
      r.subject,
      r.period,
      r.originalFaculty || null,
      r.newFaculty,
      r.originalRoom || null,
      r.newRoom,
      r.reason || null,
      r.message,
      createdAt
    );
    saved.push({ ...r, createdAt });
  }
  return saved;
}
