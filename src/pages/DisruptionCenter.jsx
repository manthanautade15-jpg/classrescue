import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Send,
  UserX,
  DoorClosed,
  FlaskConical,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  Brain,
  HelpCircle,
  ShieldCheck,
  Wand2,
} from 'lucide-react';

const QUICK_DEMOS = [
  {
    label: 'Teacher Absent',
    prompt: 'Patil sir is on leave after 11.',
    desc: 'Reassigns SY-B DSA to Deshmukh (keeps 302)',
    icon: UserX,
    tone: 'blue',
  },
  {
    label: 'Classroom Unavailable',
    prompt: 'Room 302 is unavailable from 12 to 1.',
    desc: 'Moves SY-B Maths to Room 303 (keeps Joshi)',
    icon: DoorClosed,
    tone: 'cyan',
  },
  {
    label: 'Laboratory Failure',
    prompt: 'Lab 2 computers are not working today.',
    desc: 'Tests strict lab rule & no-solution reporting',
    icon: FlaskConical,
    tone: 'violet',
  },
  {
    label: 'Kulkarni Absent Today',
    prompt: 'Kulkarni sir is absent today.',
    desc: 'Great sequential test after Patil absence',
    icon: UserX,
    tone: 'amber',
  },
];

const VARIATIONS = [
  "Patil won't be available post 11.",
  'Patil is absent from 11 AM onwards.',
  'Patil sir is absent',
  'Someone is unavailable today',
];

export default function DisruptionCenter({
  initialPrompt = '',
  onClearInitialPrompt,
  onAnalyzeAndRecover,
  onApplyRecovery,
  lastResult,
  loading,
  applying,
  onNavigate,
}) {
  const [input, setInput] = useState(initialPrompt);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt, onClearInitialPrompt]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!input.trim() || loading) return;
    onAnalyzeAndRecover(input.trim());
  };

  const handleQuickDemo = (prompt) => {
    setInput(prompt);
    onAnalyzeAndRecover(prompt);
  };

  const interp = lastResult?.interpretation;
  const recovery = lastResult?.recovery;

  return (
    <div className="space-y-6">
      {/* Main Natural Language Input Card */}
      <div className="relative overflow-hidden glass-card rounded-3xl p-6 sm:p-8 border-blue-500/20">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                <Brain className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  What went wrong today?
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Describe the disruption naturally. Our hybrid NLP parser + scheduling engine handles the rest.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
              {lastResult?.engine || 'NLP + Constraint Solver'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <textarea
                rows={3}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder='e.g., "Patil sir is on leave after 11." or "Lab 2 computers are not working today."'
                className="w-full rounded-2xl px-4 py-3.5 pr-4 sm:pr-44 text-sm sm:text-base bg-white dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition resize-none shadow-inner"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="sm:absolute sm:right-3 sm:bottom-3.5 mt-2 sm:mt-0 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Analyze & Recover
                  </>
                )}
              </button>
            </div>

            {/* Quick Demo Buttons */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                Quick Demo Scenarios
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {QUICK_DEMOS.map((demo) => {
                  const Icon = demo.icon;
                  return (
                    <button
                      key={demo.prompt}
                      type="button"
                      onClick={() => handleQuickDemo(demo.prompt)}
                      className="text-left p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-blue-400/60 dark:hover:border-cyan-400/50 hover:bg-blue-50/50 dark:hover:bg-blue-500/10 transition group cursor-pointer"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          {demo.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {demo.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Phrasing variations & ambiguity tester */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <Wand2 className="h-3 w-3" />
                Try phrasing / ambiguity checks:
              </span>
              {VARIATIONS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleQuickDemo(v)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-violet-400/50 hover:text-violet-600 dark:hover:text-violet-300 transition cursor-pointer"
                >
                  "{v}"
                </button>
              ))}
            </div>
          </form>
        </div>
      </div>

      {/* Analysis Result Area */}
      <AnimatePresence mode="wait">
        {lastResult?.needsClarification && (
          <motion.div
            key="clarification"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass-card rounded-2xl p-6 border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/20"
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                <HelpCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Clarification Needed — ClassRescue Refuses to Guess
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-amber-800 dark:text-amber-100/90">
                  {lastResult.clarificationQuestions?.map((q, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>

                {lastResult.suggestions?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700/80 dark:text-amber-300/80 mb-2">
                      Click a clarified example:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {lastResult.suggestions.map((s) => (
                        <button
                          key={s}
                          onClick={() => handleQuickDemo(s)}
                          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-500/30 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/30 transition cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {interp && recovery && (
          <motion.div
            key="parsed"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-5"
          >
            {/* Step 1: AI Interpretation */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-cyan-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    1. Structured AI Interpretation
                  </h3>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/20">
                  High Confidence
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Resource Type
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white capitalize mt-1">
                    {interp.resourceLabel || interp.resourceType}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Unavailable Resource
                  </p>
                  <p className="text-sm font-bold text-blue-700 dark:text-cyan-300 mt-1">
                    {interp.resourceName}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Affected Window
                  </p>
                  <p className="text-sm font-bold font-mono text-slate-900 dark:text-white mt-1">
                    {interp.timeLabel}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Disruption Type
                  </p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                    {interp.disruptionType}
                  </p>
                </div>
              </div>
            </div>

            {/* Step 2: Recovery Proposal Summary */}
            <div
              className={`glass-card rounded-2xl p-6 border ${
                recovery.status === 'resolved'
                  ? 'border-emerald-500/35'
                  : recovery.status === 'no_valid_solution'
                  ? 'border-rose-500/40 bg-rose-50/30 dark:bg-rose-950/15'
                  : 'border-amber-500/40'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
                      recovery.status === 'resolved'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : recovery.status === 'no_valid_solution'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {recovery.status === 'resolved' ? (
                      <CheckCircle2 className="h-6 w-6" />
                    ) : recovery.status === 'no_valid_solution' ? (
                      <XCircle className="h-6 w-6" />
                    ) : (
                      <AlertTriangle className="h-6 w-6" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {recovery.status === 'resolved'
                        ? 'Valid Zero-Clash Recovery Ready'
                        : recovery.status === 'no_valid_solution'
                        ? 'No Valid In-Slot Solution Exists'
                        : recovery.status === 'no_impact'
                        ? 'No Scheduled Classes Affected'
                        : 'Partial Recovery Available'}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                      {recovery.summary}
                    </p>
                    {recovery.validation?.valid && recovery.changes?.length > 0 && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-2 inline-flex items-center gap-1.5 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Passed Teacher Clash, Class Clash, Room Clash & Lab Integrity checks
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    onClick={() => onNavigate('recommendations')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    View Full Plan
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  {recovery.changes?.length > 0 && (
                    <button
                      onClick={onApplyRecovery}
                      disabled={applying}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition cursor-pointer disabled:opacity-60"
                    >
                      {applying ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Applying…
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Apply Recovery Now
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Inline Change Diff Cards */}
              {recovery.recommendations?.length > 0 && (
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recovery.recommendations.map((rec) => (
                    <div
                      key={rec.entryId}
                      className="p-4 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {rec.className} • {rec.subject}
                        </span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {rec.period}
                        </span>
                      </div>

                      {rec.recommended ? (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mb-2">
                          <span>
                            Faculty:{' '}
                            <span className="line-through text-slate-400">
                              {rec.originalFaculty}
                            </span>{' '}
                            <ArrowRight className="inline h-3 w-3 text-cyan-500" />{' '}
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              {rec.recommended.newFaculty}
                            </strong>
                          </span>
                          <span>
                            Room:{' '}
                            <span
                              className={
                                rec.originalRoom !== rec.recommended.newRoom
                                  ? 'line-through text-slate-400'
                                  : ''
                              }
                            >
                              {rec.originalRoom}
                            </span>
                            {rec.originalRoom !== rec.recommended.newRoom && (
                              <>
                                {' '}
                                <ArrowRight className="inline h-3 w-3 text-cyan-500" />{' '}
                                <strong className="text-emerald-700 dark:text-emerald-400">
                                  {rec.recommended.newRoom}
                                </strong>
                              </>
                            )}
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mb-2">
                          Cannot recover during {rec.period} — previous valid timetable preserved.
                        </p>
                      )}

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {rec.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
