import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initDatabase,
  getTimetable,
  getFaculty,
  getRooms,
  getDisruptions,
  getHistory,
  getNotifications,
  recordDisruption,
  saveTimetableUpdate,
  restorePreviousVersion,
  seedOfficialData,
  insertNotifications,
} from './db.js';
import { PERIODS, formatSlot } from './constants.js';
import { analyzeDisruption } from './nlpParser.js';
import { computeRecovery } from './recoveryEngine.js';
import { validateTimetable } from './validator.js';
import { buildStudentNotifications } from './notifier.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;

// Initialize persistent SQLite database and seed official dataset on first run
initDatabase();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

function buildDashboardPayload() {
  const timetable = getTimetable();
  const faculty = getFaculty();
  const rooms = getRooms();
  const disruptions = getDisruptions();
  const history = getHistory();
  const notifications = getNotifications();
  const validation = validateTimetable(timetable, { facultyList: faculty, roomList: rooms });

  const recoveredCount = timetable.filter((e) => e.isModified).length;
  const activeDisruptions = disruptions.filter(
    (d) => d.status === 'applied' || d.status === 'no_valid_solution' || d.status === 'partial'
  );
  const unresolvedCount = disruptions.filter((d) => d.status === 'no_valid_solution').length;

  const classrooms = rooms.filter((r) => r.type === 'classroom');
  const labs = rooms.filter((r) => r.type === 'lab');

  const availableFacultyCount = faculty.filter((f) => f.freeWindows.length > 0).length;
  const availableClassroomCount = classrooms.filter((r) => r.freeWindows.length > 0).length;
  const availableLabCount = labs.filter((r) => r.freeWindows.length > 0).length;

  let healthScore = 100;
  let healthStatus = 'Optimal';
  if (!validation.valid) {
    healthScore = Math.max(0, 100 - validation.totalConflicts * 30);
    healthStatus = 'Conflict Detected';
  } else if (unresolvedCount > 0) {
    healthScore = Math.max(40, 100 - unresolvedCount * 25);
    healthStatus = 'Needs Attention';
  } else if (recoveredCount > 0) {
    healthScore = 96;
    healthStatus = 'Recovered & Valid';
  }

  return {
    timetable,
    periods: PERIODS,
    faculty: faculty.map((f) => ({
      ...f,
      freeWindowsLabel: f.freeWindows.length
        ? f.freeWindows.map((w) => formatSlot(w.start, w.end)).join(', ')
        : 'None declared',
      assignedCount: timetable.filter((e) => e.faculty === f.name).length,
    })),
    rooms: rooms.map((r) => ({
      ...r,
      freeWindowsLabel: r.freeWindows.length
        ? r.freeWindows.map((w) => formatSlot(w.start, w.end)).join(', ')
        : 'None declared',
      assignedCount: timetable.filter((e) => e.room === r.name).length,
    })),
    disruptions,
    notifications,
    historyCount: history.length,
    canUndo: history.length > 1,
    validation,
    metrics: {
      totalClasses: timetable.length,
      activeDisruptions: activeDisruptions.length,
      recoveredClasses: recoveredCount,
      unresolvedDisruptions: unresolvedCount,
      availableFaculty: availableFacultyCount,
      totalFaculty: faculty.length,
      availableClassrooms: availableClassroomCount,
      totalClassrooms: classrooms.length,
      availableLabs: availableLabCount,
      totalLabs: labs.length,
      healthScore,
      healthStatus,
      notificationsCount: notifications.length,
    },
  };
}

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'ClassRescue API',
    aiMode: process.env.GEMINI_API_KEY
      ? 'gemini-llm + deterministic-fallback'
      : process.env.OPENAI_API_KEY
      ? 'openai-llm + deterministic-fallback'
      : 'deterministic-nlp + rule-based-scheduler',
    timestamp: new Date().toISOString(),
  });
});

// GET /api/timetable
app.get('/api/timetable', (req, res) => {
  try {
    res.json(buildDashboardPayload());
  } catch (err) {
    console.error('GET /api/timetable error:', err);
    res.status(500).json({ error: 'Failed to load timetable data.' });
  }
});

// POST /api/disruptions/analyze
app.post('/api/disruptions/analyze', async (req, res) => {
  try {
    const { message } = req.body || {};
    const timetable = getTimetable();
    const facultyList = getFaculty();
    const roomList = getRooms();

    const analysis = await analyzeDisruption(message, {
      timetable,
      facultyList,
      roomList,
    });

    res.json(analysis);
  } catch (err) {
    console.error('POST /api/disruptions/analyze error:', err);
    res.status(500).json({ error: 'Failed to analyze disruption message.' });
  }
});

// POST /api/disruptions/recover
app.post('/api/disruptions/recover', async (req, res) => {
  try {
    const { message, interpretation: suppliedInterpretation, recordUnresolvable = true } = req.body || {};
    const timetable = getTimetable();
    const facultyList = getFaculty();
    const roomList = getRooms();
    const existingDisruptions = getDisruptions().filter((d) => d.status === 'applied');

    let analysis = null;
    let interpretation = suppliedInterpretation;

    if (!interpretation) {
      analysis = await analyzeDisruption(message, {
        timetable,
        facultyList,
        roomList,
      });
      if (analysis.needsClarification) {
        return res.json({
          ...analysis,
          recovery: null,
        });
      }
      interpretation = analysis.interpretation;
    }

    const recovery = computeRecovery({
      interpretation,
      timetable,
      facultyList,
      roomList,
      activeDisruptions: existingDisruptions,
    });

    // Log unresolvable disruptions cleanly so dashboard reflects real status without modifying timetable
    let loggedDisruption = null;
    if (recovery.status === 'no_valid_solution' && recordUnresolvable) {
      const id = `dis-${crypto.randomUUID().slice(0, 8)}`;
      loggedDisruption = recordDisruption({
        id,
        rawInput: message || interpretation.summary,
        resourceType: interpretation.resourceType,
        resourceName: interpretation.resourceName,
        disruptionType: interpretation.disruptionType,
        startHour: interpretation.startHour,
        endHour: interpretation.endHour,
        status: 'no_valid_solution',
        summary: recovery.summary,
        affectedCount: recovery.affectedClasses.length,
        recoveredCount: 0,
        details: { unresolvable: recovery.unresolvable },
      });
    }

    res.json({
      ok: true,
      needsClarification: false,
      engine: analysis?.engine || 'deterministic-nlp',
      rawInput: message || interpretation.summary,
      interpretation,
      affectedClasses: recovery.affectedClasses,
      affectedCount: recovery.affectedClasses.length,
      recovery,
      loggedDisruption,
    });
  } catch (err) {
    console.error('POST /api/disruptions/recover error:', err);
    res.status(500).json({ error: 'Failed to compute recovery proposal.' });
  }
});

// POST /api/timetable/validate
app.post('/api/timetable/validate', (req, res) => {
  try {
    const { entries, checkAvailability = false, activeDisruptions = [] } = req.body || {};
    const targetEntries = Array.isArray(entries) ? entries : getTimetable();
    const facultyList = getFaculty();
    const roomList = getRooms();
    const current = getTimetable();

    const validation = validateTimetable(targetEntries, {
      facultyList,
      roomList,
      activeDisruptions,
      baselineEntries: checkAvailability ? current : null,
    });

    res.json(validation);
  } catch (err) {
    console.error('POST /api/timetable/validate error:', err);
    res.status(500).json({ error: 'Validation check failed.' });
  }
});

// POST /api/timetable/apply
app.post('/api/timetable/apply', (req, res) => {
  try {
    const { proposedTimetable, changes = [], interpretation, rawInput } = req.body || {};

    if (!Array.isArray(proposedTimetable) || proposedTimetable.length === 0) {
      return res.status(400).json({ error: 'proposedTimetable must be a non-empty array.' });
    }

    const currentTimetable = getTimetable();
    const facultyList = getFaculty();
    const roomList = getRooms();

    // Build active disruption constraints including this one
    const existingDisruptions = getDisruptions().filter((d) => d.status === 'applied');
    const validationDisruptions = interpretation
      ? [
          ...existingDisruptions,
          {
            resourceType: interpretation.resourceType,
            resourceName: interpretation.resourceName,
            disruptionType: interpretation.disruptionType,
            startHour: interpretation.startHour,
            endHour: interpretation.endHour,
          },
        ]
      : existingDisruptions;

    // Independent server-side validation — reject any conflicting change!
    const validation = validateTimetable(proposedTimetable, {
      facultyList,
      roomList,
      baselineEntries: currentTimetable,
      activeDisruptions: validationDisruptions,
    });

    if (!validation.valid) {
      return res.status(409).json({
        applied: false,
        error: 'Validation failed. Proposed timetable introduces conflicts and was rejected.',
        validation,
      });
    }

    const disruptionId = `dis-${crypto.randomUUID().slice(0, 8)}`;

    // Merge with originalFaculty/originalRoom preserved from current DB state
    const currentMap = new Map(currentTimetable.map((e) => [e.id, e]));
    const normalizedEntries = proposedTimetable.map((e) => {
      const orig = currentMap.get(e.id);
      return {
        ...e,
        originalFaculty: orig ? orig.originalFaculty : e.originalFaculty || e.faculty,
        originalRoom: orig ? orig.originalRoom : e.originalRoom || e.room,
      };
    });

    // Compute exact diff if caller didn't supply changes
    const effectiveChanges =
      changes.length > 0
        ? changes
        : normalizedEntries
            .filter((e) => {
              const prev = currentMap.get(e.id);
              return prev && (prev.faculty !== e.faculty || prev.room !== e.room);
            })
            .map((e) => {
              const prev = currentMap.get(e.id);
              return {
                entryId: e.id,
                className: e.className,
                subject: e.subject,
                period: e.period || formatSlot(e.startHour, e.endHour),
                startHour: e.startHour,
                endHour: e.endHour,
                originalFaculty: prev.faculty,
                newFaculty: e.faculty,
                originalRoom: prev.room,
                newRoom: e.room,
                reason: e.modificationReason || interpretation?.summary || 'Timetable recovery update',
              };
            });

    if (effectiveChanges.length === 0) {
      return res.status(400).json({
        applied: false,
        error: 'No actual timetable changes detected to apply.',
      });
    }

    const description = interpretation
      ? `Recovered ${effectiveChanges.length} class${effectiveChanges.length > 1 ? 'es' : ''} after ${interpretation.resourceName} (${interpretation.disruptionType}, ${interpretation.timeLabel}).`
      : `Applied ${effectiveChanges.length} validated timetable change${effectiveChanges.length > 1 ? 's' : ''}.`;

    if (interpretation) {
      recordDisruption({
        id: disruptionId,
        rawInput: rawInput || interpretation.summary,
        resourceType: interpretation.resourceType,
        resourceName: interpretation.resourceName,
        disruptionType: interpretation.disruptionType,
        startHour: interpretation.startHour,
        endHour: interpretation.endHour,
        status: 'applied',
        summary: description,
        affectedCount: effectiveChanges.length,
        recoveredCount: effectiveChanges.length,
        details: { changes: effectiveChanges },
      });
    }

    const saved = saveTimetableUpdate({
      updatedEntries: normalizedEntries,
      description,
      disruptionId: interpretation ? disruptionId : null,
      changes: effectiveChanges,
      actionType: 'recovery',
    });

    // Automatically generate student notifications for every modified entry
    const generated = buildStudentNotifications(effectiveChanges, {
      disruptionId: interpretation ? disruptionId : null,
      reason: interpretation?.summary || '',
    });
    const savedNotifications = insertNotifications(generated);

    res.json({
      applied: true,
      versionLabel: saved.versionLabel,
      disruptionId: interpretation ? disruptionId : null,
      validation,
      notifications: savedNotifications,
      ...buildDashboardPayload(),
    });
  } catch (err) {
    console.error('POST /api/timetable/apply error:', err);
    res.status(500).json({ error: 'Failed to apply timetable recovery.' });
  }
});

// GET /api/history
app.get('/api/history', (req, res) => {
  try {
    res.json({
      history: getHistory(),
      disruptions: getDisruptions(),
    });
  } catch (err) {
    console.error('GET /api/history error:', err);
    res.status(500).json({ error: 'Failed to fetch history.' });
  }
});

// POST /api/timetable/undo
app.post('/api/timetable/undo', (req, res) => {
  try {
    const result = restorePreviousVersion();
    if (!result.restored) {
      return res.status(400).json(result);
    }
    res.json({
      ...result,
      ...buildDashboardPayload(),
    });
  } catch (err) {
    console.error('POST /api/timetable/undo error:', err);
    res.status(500).json({ error: 'Failed to undo last change.' });
  }
});

// POST /api/timetable/reset
app.post('/api/timetable/reset', (req, res) => {
  try {
    seedOfficialData();
    res.json({
      reset: true,
      ...buildDashboardPayload(),
    });
  } catch (err) {
    console.error('POST /api/timetable/reset error:', err);
    res.status(500).json({ error: 'Failed to reset timetable to baseline.' });
  }
});

// GET /api/notifications
app.get('/api/notifications', (req, res) => {
  try {
    res.json({ notifications: getNotifications() });
  } catch (err) {
    console.error('GET /api/notifications error:', err);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

// POST /api/notifications/generate
app.post('/api/notifications/generate', (req, res) => {
  try {
    const { changes, save = true, reason = '' } = req.body || {};
    let sourceChanges = Array.isArray(changes) ? changes : [];

    if (sourceChanges.length === 0) {
      // Derive from currently modified timetable entries
      const modified = getTimetable().filter((e) => e.isModified);
      sourceChanges = modified.map((e) => ({
        entryId: e.id,
        className: e.className,
        subject: e.subject,
        period: e.period,
        startHour: e.startHour,
        endHour: e.endHour,
        originalFaculty: e.originalFaculty,
        newFaculty: e.faculty,
        originalRoom: e.originalRoom,
        newRoom: e.room,
        reason: e.modificationReason || reason,
      }));
    }

    if (sourceChanges.length === 0) {
      return res.json({
        generated: [],
        message: 'No modified timetable entries found yet. Apply a recovery first to generate student notices.',
      });
    }

    const notices = buildStudentNotifications(sourceChanges, { reason });
    const saved = save ? insertNotifications(notices) : notices;

    res.json({
      generated: saved,
      count: saved.length,
    });
  } catch (err) {
    console.error('POST /api/notifications/generate error:', err);
    res.status(500).json({ error: 'Failed to generate notifications.' });
  }
});

// Serve built frontend in standalone Node production mode (Vercel serves dist via CDN)
if (!process.env.VERCEL) {
  const distPath = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`ClassRescue API running on http://localhost:${PORT}`);
  });
}

export default app;

