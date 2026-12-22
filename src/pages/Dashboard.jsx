import { motion } from 'framer-motion';
import {
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Users,
  DoorOpen,
  FlaskConical,
  Sparkles,
  ShieldCheck,
  Activity,
  ArrowRight,
  Clock,
  XCircle,
} from 'lucide-react';
import MetricCard from '../components/MetricCard.jsx';
import TimetableGrid from '../components/TimetableGrid.jsx';

export default function Dashboard({ data, onNavigate, onRunDemoPrompt }) {
  const { metrics, timetable, periods, faculty, rooms, disruptions, validation } = data;
  const classrooms = rooms.filter((r) => r.type === 'classroom');
  const labs = rooms.filter((r) => r.type === 'lab');

  const appliedCount = disruptions.filter((d) => d.status === 'applied').length;
  const blockedCount = disruptions.filter((d) => d.status === 'no_valid_solution').length;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#0B142B] via-[#0F1E42] to-[#161B44] border border-blue-500/20 text-white shadow-xl shadow-slate-900/10"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-cyan-200 mb-4 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Zero-Clash Scheduling Engine Online • AIgnite 2026
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Disruptions happen.{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
                ClassRescue handles them.
              </span>
            </h2>
            <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
              Type any faculty absence, classroom outage, or lab failure in plain English. ClassRescue interprets the disruption, evaluates declared availability, verifies zero teacher/class/room clashes, updates the timetable, and generates student notices.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                onClick={() => onNavigate('disruption')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 transition cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Open AI Disruption Center
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => onRunDemoPrompt('Patil sir is on leave after 11.')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium transition cursor-pointer"
              >
                Try Demo: "Patil leave after 11"
              </button>
            </div>
          </div>

          {/* Health Gauge */}
          <div className="shrink-0 flex sm:flex-row lg:flex-col items-center gap-4 p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md min-w-[200px]">
            <div className="relative h-20 w-20 flex items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r="33"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="7"
                  fill="none"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="33"
                  stroke={validation.valid ? '#22d3ee' : '#fb7185'}
                  strokeWidth="7"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 33}
                  strokeDashoffset={
                    2 * Math.PI * 33 * (1 - metrics.healthScore / 100)
                  }
                />
              </svg>
              <span className="absolute text-lg font-extrabold tabular-nums">
                {metrics.healthScore}%
              </span>
            </div>
            <div className="text-center">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Timetable Health
              </p>
              <p className="text-sm font-bold text-white mt-0.5">{metrics.healthStatus}</p>
              <p className="text-[11px] text-emerald-300 mt-0.5 inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                {validation.totalConflicts} clashes
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <MetricCard
          label="Total Classes"
          value={metrics.totalClasses}
          sublabel="Today (10 AM – 1 PM)"
          icon={Calendar}
          accent="blue"
          delay={0.02}
        />
        <MetricCard
          label="Disruptions"
          value={metrics.activeDisruptions}
          sublabel={`${appliedCount} handled • ${blockedCount} blocked`}
          icon={AlertTriangle}
          accent={metrics.unresolvedDisruptions > 0 ? 'rose' : 'amber'}
          delay={0.06}
        />
        <MetricCard
          label="Recovered"
          value={metrics.recoveredClasses}
          sublabel="Zero-clash updates"
          icon={CheckCircle2}
          accent="emerald"
          delay={0.1}
        />
        <MetricCard
          label="Avail. Faculty"
          value={`${metrics.availableFaculty}/${metrics.totalFaculty}`}
          sublabel="With declared free slots"
          icon={Users}
          accent="violet"
          delay={0.14}
        />
        <MetricCard
          label="Classrooms"
          value={`${metrics.availableClassrooms}/${metrics.totalClassrooms}`}
          sublabel="Room 303 free 10–1"
          icon={DoorOpen}
          accent="cyan"
          delay={0.18}
        />
        <MetricCard
          label="Laboratories"
          value={`${metrics.availableLabs}/${metrics.totalLabs}`}
          sublabel="Lab 1 free 12–1"
          icon={FlaskConical}
          accent="blue"
          delay={0.22}
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Timetable Overview */}
        <div className="xl:col-span-2 glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5 gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Live Timetable Overview
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Updated slots are highlighted with original-to-new diffs.
              </p>
            </div>
            <button
              onClick={() => onNavigate('timetable')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer shrink-0"
            >
              Inspect & Validate
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <TimetableGrid
            entries={timetable}
            periods={periods}
            compact
            onSelectEntry={() => onNavigate('timetable')}
          />
        </div>

        {/* Right Column: Recent Activity & Analytics */}
        <div className="space-y-6">
          {/* Recovery Analytics */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-4 w-4 text-violet-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recovery Analytics
              </h3>
            </div>
            <div className="space-y-3 text-xs">
              {[
                {
                  label: 'Teacher Clash Guard',
                  value: validation.checks.teacherClash.passed ? 'PASS' : 'FAIL',
                  ok: validation.checks.teacherClash.passed,
                },
                {
                  label: 'Class Clash Guard',
                  value: validation.checks.classClash.passed ? 'PASS' : 'FAIL',
                  ok: validation.checks.classClash.passed,
                },
                {
                  label: 'Room Clash Guard',
                  value: validation.checks.roomClash.passed ? 'PASS' : 'FAIL',
                  ok: validation.checks.roomClash.passed,
                },
                {
                  label: 'Lab Compatibility Guard',
                  value: validation.checks.resourceIntegrity.passed ? 'PASS' : 'FAIL',
                  ok: validation.checks.resourceIntegrity.passed,
                },
              ].map((check) => (
                <div
                  key={check.label}
                  className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/80 last:border-0"
                >
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    {check.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider ${
                      check.ok
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {check.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Disruptions & Activity
              </h3>
              <span className="text-[11px] font-mono text-slate-400">
                {disruptions.length} logged
              </span>
            </div>

            {disruptions.length === 0 ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500/60 mx-auto mb-2" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  No disruptions reported yet.
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  All 4 baseline sessions are running on schedule.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                {disruptions.slice(0, 6).map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                        "{d.rawInput}"
                      </p>
                      {d.status === 'applied' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : d.status === 'no_valid_solution' ? (
                        <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                      ) : (
                        <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {d.resourceName} • {d.timeLabel} •{' '}
                      <span
                        className={
                          d.status === 'applied'
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : d.status === 'no_valid_solution'
                            ? 'text-rose-600 dark:text-rose-400 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {d.status === 'applied'
                          ? `Recovered (${d.recoveredCount})`
                          : d.status === 'no_valid_solution'
                          ? 'No Valid Solution'
                          : d.status}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Resource Availability Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Declared Faculty Availability
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                  <th className="pb-2 font-semibold">Faculty</th>
                  <th className="pb-2 font-semibold">Declared Free</th>
                  <th className="pb-2 font-semibold text-right">Assigned Classes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {faculty.map((f) => (
                  <tr key={f.name}>
                    <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-100">
                      {f.name}
                    </td>
                    <td className="py-2.5">
                      {f.freeWindows.length > 0 ? (
                        <span className="font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                          {f.freeWindowsLabel}
                        </span>
                      ) : (
                        <span className="text-slate-400">None declared</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-600 dark:text-slate-300">
                      {f.assignedCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Declared Room & Lab Availability
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                  <th className="pb-2 font-semibold">Facility</th>
                  <th className="pb-2 font-semibold">Type</th>
                  <th className="pb-2 font-semibold">Declared Free</th>
                  <th className="pb-2 font-semibold text-right">Used</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {[...classrooms, ...labs].map((r) => (
                  <tr key={r.name}>
                    <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-100">
                      {r.name}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`capitalize px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          r.type === 'lab'
                            ? 'bg-violet-500/10 text-violet-700 dark:text-violet-300'
                            : 'bg-blue-500/10 text-blue-700 dark:text-cyan-300'
                        }`}
                      >
                        {r.type}
                      </span>
                    </td>
                    <td className="py-2.5">
                      {r.freeWindows.length > 0 ? (
                        <span className="font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                          {r.freeWindowsLabel}
                        </span>
                      ) : (
                        <span className="text-slate-400">None declared</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-600 dark:text-slate-300">
                      {r.assignedCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
