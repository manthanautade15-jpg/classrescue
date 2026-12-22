import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  XCircle,
  History,
  Undo2,
  ArrowRight,
  FlaskConical,
  BookOpen,
  Play,
  RotateCcw,
} from 'lucide-react';
import TimetableGrid from '../components/TimetableGrid.jsx';
import { api } from '../api.js';

export default function UpdatedTimetable({
  data,
  onUndo,
  onToast,
  historyItems = [],
  onRefreshHistory,
}) {
  const { timetable, periods, faculty, rooms, canUndo } = data;
  const [viewMode, setViewMode] = useState('grid'); // grid | table
  const [validatorEntries, setValidatorEntries] = useState(timetable);
  const [valResult, setValResult] = useState(data.validation);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    setValidatorEntries(timetable);
    setValResult(data.validation);
  }, [timetable, data.validation]);

  useEffect(() => {
    onRefreshHistory?.();
  }, [onRefreshHistory]);

  const handleSandboxEdit = async (entryId, field, value) => {
    const next = validatorEntries.map((e) =>
      e.id === entryId ? { ...e, [field]: value } : e
    );
    setValidatorEntries(next);
    setValidating(true);
    try {
      const res = await api.validateTimetable(next, { checkAvailability: false });
      setValResult(res);
    } catch (err) {
      onToast?.({ type: 'error', title: 'Validation error', message: err.message });
    } finally {
      setValidating(false);
    }
  };

  const handleResetSandbox = () => {
    setValidatorEntries(timetable);
    setValResult(data.validation);
  };

  const simulateTeacherClash = async () => {
    // Assign Kulkarni to SY-B DSA (11-12) while Kulkarni already teaches SY-A DBMS Lab (11-12)
    const next = timetable.map((e) =>
      e.id === 'tt-3' ? { ...e, faculty: 'Kulkarni' } : e
    );
    setValidatorEntries(next);
    const res = await api.validateTimetable(next, { checkAvailability: false });
    setValResult(res);
    onToast?.({
      type: 'info',
      title: 'Live Conflict Test Triggered',
      message: 'Assigned Kulkarni to two overlapping 11–12 sessions to demonstrate Teacher Clash detection.',
    });
  };

  const simulateRoomClash = async () => {
    const next = timetable.map((e) =>
      e.id === 'tt-3' ? { ...e, room: 'Lab 2' } : e
    );
    setValidatorEntries(next);
    const res = await api.validateTimetable(next, { checkAvailability: false });
    setValResult(res);
  };

  const simulateClassClash = async () => {
    const next = timetable.map((e) =>
      e.id === 'tt-3' ? { ...e, className: 'SY-A' } : e
    );
    setValidatorEntries(next);
    const res = await api.validateTimetable(next, { checkAvailability: false });
    setValResult(res);
  };

  return (
    <div className="space-y-6">
      {/* Main Timetable Card */}
      <div className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Current Persistent Timetable
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Stored in SQLite. Modified entries show both original and updated assignments.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Grid View
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Diff Table
              </button>
            </div>
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                canUndo
                  ? 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                  : 'border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo Last
            </button>
          </div>
        </div>

        {viewMode === 'grid' ? (
          <TimetableGrid entries={timetable} periods={periods} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Faculty (Orig → New)</th>
                  <th className="px-4 py-3">Room (Orig → New)</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {timetable.map((entry) => {
                  const tc = entry.faculty !== entry.originalFaculty;
                  const rc = entry.room !== entry.originalRoom;
                  return (
                    <tr
                      key={entry.id}
                      className={
                        entry.isModified
                          ? 'bg-blue-500/5 dark:bg-cyan-500/5'
                          : ''
                      }
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {entry.period}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                        {entry.className}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          {entry.isLab ? (
                            <FlaskConical className="h-3.5 w-3.5 text-violet-500" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5 text-blue-500" />
                          )}
                          {entry.subject}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {tc ? (
                          <span className="inline-flex items-center gap-1.5 text-xs">
                            <span className="line-through text-slate-400">
                              {entry.originalFaculty}
                            </span>
                            <ArrowRight className="h-3 w-3 text-cyan-500" />
                            <strong className="text-blue-700 dark:text-cyan-300">
                              {entry.faculty}
                            </strong>
                          </span>
                        ) : (
                          <span>{entry.faculty}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {rc ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="line-through text-slate-400">
                              {entry.originalRoom}
                            </span>
                            <ArrowRight className="h-3 w-3 text-cyan-500" />
                            <strong className="text-blue-700 dark:text-cyan-300">
                              {entry.room}
                            </strong>
                          </span>
                        ) : (
                          <span>{entry.room}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {entry.isModified ? (
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                            Modified
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">Original</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Live Conflict Detection Sandbox */}
      <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Live Zero-Clash Validator Sandbox
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Test our independent backend validator (`POST /api/timetable/validate`). Sandbox edits never overwrite your saved timetable.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={simulateTeacherClash}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25 hover:bg-rose-500/20 transition cursor-pointer"
            >
              <Play className="h-3 w-3" />
              Test Teacher Clash
            </button>
            <button
              onClick={simulateClassClash}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 hover:bg-amber-500/20 transition cursor-pointer"
            >
              <Play className="h-3 w-3" />
              Test Class Clash
            </button>
            <button
              onClick={simulateRoomClash}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/25 hover:bg-violet-500/20 transition cursor-pointer"
            >
              <Play className="h-3 w-3" />
              Test Room Clash
            </button>
            <button
              onClick={handleResetSandbox}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Sync
            </button>
          </div>
        </div>

        {/* Status Bar */}
        {valResult && (
          <div
            className={`p-4 rounded-xl border ${
              valResult.valid
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-bold">
                {valResult.valid ? (
                  <>
                    <ShieldCheck className="h-5 w-5 text-emerald-500" />
                    ZERO CLASHES DETECTED — Timetable Valid
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-500" />
                    {valResult.totalConflicts} CONFLICT
                    {valResult.totalConflicts > 1 ? 'S' : ''} DETECTED — Rejected
                  </>
                )}
              </div>
              {validating && <span className="text-xs opacity-75">Checking…</span>}
            </div>
            {valResult.conflicts?.length > 0 && (
              <ul className="mt-2.5 space-y-1 text-xs">
                {valResult.conflicts.map((c, i) => (
                  <li key={i} className="font-mono">
                    • {c.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Quick Editable Matrix */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2 pr-3">Period</th>
                <th className="py-2 pr-3">Class</th>
                <th className="py-2 pr-3">Subject</th>
                <th className="py-2 pr-3">Faculty</th>
                <th className="py-2 pr-3">Room</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {validatorEntries.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2 pr-3 font-mono">{entry.period}</td>
                  <td className="py-2 pr-3">
                    <select
                      value={entry.className}
                      onChange={(e) => handleSandboxEdit(entry.id, 'className', e.target.value)}
                      className="rounded-lg px-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <option value="SY-A">SY-A</option>
                      <option value="SY-B">SY-B</option>
                    </select>
                  </td>
                  <td className="py-2 pr-3 font-medium">{entry.subject}</td>
                  <td className="py-2 pr-3">
                    <select
                      value={entry.faculty}
                      onChange={(e) => handleSandboxEdit(entry.id, 'faculty', e.target.value)}
                      className="rounded-lg px-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      {faculty.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 pr-3">
                    <select
                      value={entry.room}
                      onChange={(e) => handleSandboxEdit(entry.id, 'room', e.target.value)}
                      className="rounded-lg px-2 py-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      {rooms.map((r) => (
                        <option key={r.name} value={r.name}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Version History */}
      <div className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-violet-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Timetable Version History
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {historyItems.length} snapshot{historyItems.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="space-y-2.5">
          {historyItems.map((item, idx) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                idx === 0
                  ? 'bg-blue-500/5 border-blue-500/30'
                  : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900">
                    {item.versionLabel}
                  </span>
                  {idx === 0 && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                      Current
                    </span>
                  )}
                  <span className="text-xs text-slate-400 capitalize">
                    {item.actionType}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 mt-1">
                  {item.description}
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                {new Date(item.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
