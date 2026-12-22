import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Loader2,
  AlertTriangle,
  Info,
  Lightbulb,
} from 'lucide-react';

export default function RecoveryRecommendations({
  lastResult,
  applying,
  onApplyRecovery,
  onNavigate,
}) {
  const recovery = lastResult?.recovery;
  const interp = lastResult?.interpretation;

  if (!recovery || !interp) {
    return (
      <div className="glass-card rounded-2xl p-12 text-center">
        <Sparkles className="h-10 w-10 text-blue-500/60 mx-auto mb-3" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          No recovery proposal generated yet
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
          Submit a disruption in the AI Disruption Center to view ranked replacement recommendations, conflict checks, and AI explanations.
        </p>
        <button
          onClick={() => onNavigate('disruption')}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold cursor-pointer"
        >
          Go to AI Disruption Center
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Action Bar */}
      <div
        className={`glass-card rounded-2xl p-5 sm:p-6 border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          recovery.status === 'resolved'
            ? 'border-emerald-500/35'
            : recovery.status === 'no_valid_solution'
            ? 'border-rose-500/40'
            : 'border-amber-500/35'
        }`}
      >
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                recovery.status === 'resolved'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : recovery.status === 'no_valid_solution'
                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {recovery.status === 'resolved'
                ? 'Ready to Apply'
                : recovery.status === 'no_valid_solution'
                ? 'No Valid Solution'
                : 'Partial Solution'}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {interp.resourceName} • {interp.timeLabel}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            {recovery.summary}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          {recovery.changes?.length > 0 && (
            <button
              onClick={onApplyRecovery}
              disabled={applying}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-semibold shadow-lg shadow-emerald-600/20 transition cursor-pointer disabled:opacity-60"
            >
              {applying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validating & Applying…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Apply Recovery ({recovery.changes.length})
                </>
              )}
            </button>
          )}
          <button
            onClick={() => onNavigate('disruption')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            New Disruption
          </button>
        </div>
      </div>

      {/* Zero-Clash Independent Validation Banner */}
      {recovery.validation && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Teacher Clash', passed: recovery.validation.checks.teacherClash.passed },
            { label: 'Class Clash', passed: recovery.validation.checks.classClash.passed },
            { label: 'Room Clash', passed: recovery.validation.checks.roomClash.passed },
            {
              label: 'Resource & Lab Rules',
              passed: recovery.validation.checks.resourceIntegrity.passed,
            },
          ].map((chk) => (
            <div
              key={chk.label}
              className={`glass-card rounded-xl p-3.5 flex items-center justify-between border ${
                chk.passed ? 'border-emerald-500/25' : 'border-rose-500/35'
              }`}
            >
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {chk.label}
              </span>
              {chk.passed ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  PASS
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                  <XCircle className="h-4 w-4" />
                  FAIL
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Detailed Recommendation Cards */}
      <div className="space-y-5">
        {recovery.recommendations?.map((rec) => (
          <div key={rec.entryId} className="glass-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {rec.className} — {rec.subject}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Original: <strong>{rec.originalFaculty}</strong> in{' '}
                  <strong>{rec.originalRoom}</strong> • Period{' '}
                  <span className="font-mono">{rec.period}</span>
                  {rec.isLab ? ' • Laboratory session' : ''}
                </p>
              </div>
              {rec.recommended ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                  Match Score {rec.recommended.score}/100
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                  Unresolvable In-Slot
                </span>
              )}
            </div>

            {rec.recommended ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/25">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Recommended Teacher
                  </p>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                    {rec.originalFaculty !== rec.recommended.newFaculty && (
                      <span className="line-through text-slate-400 text-xs font-normal">
                        {rec.originalFaculty}
                      </span>
                    )}
                    {rec.recommended.newFaculty}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {rec.recommended.keepFaculty
                      ? 'Kept unchanged'
                      : rec.recommended.subjectCompatibility?.label}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/25">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                    Recommended Room / Lab
                  </p>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                    {rec.originalRoom !== rec.recommended.newRoom && (
                      <span className="line-through text-slate-400 text-xs font-normal">
                        {rec.originalRoom}
                      </span>
                    )}
                    {rec.recommended.newRoom}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {rec.recommended.keepRoom
                      ? 'Original room retained'
                      : `Matched facility (${rec.recommended.roomType})`}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-violet-500/5 border border-violet-500/25">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    Availability & Clash Check
                  </p>
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-1 inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    Zero Conflicts Verified
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Declared free: {rec.recommended.freeWindowsLabel}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
                    No valid replacement available during {rec.period}
                  </p>
                  <p className="text-xs text-rose-800/90 dark:text-rose-200/90 leading-relaxed">
                    ClassRescue never fabricates unavailable resources or assigns a lab to a classroom. All previously applied valid changes remain safely preserved.
                  </p>
                </div>
              </div>
            )}

            {/* AI Explanation */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 mb-1.5">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                AI Recovery Explanation
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {rec.explanation}
              </p>
            </div>

            {/* Out-of-slot advisory (strictly non-auto-applied) */}
            {rec.outOfSlotAdvisories?.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5">
                <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    Advisory Note (Manual Approval Only — Not Auto-Applied)
                  </p>
                  {rec.outOfSlotAdvisories.map((adv, idx) => (
                    <p key={idx} className="text-xs text-amber-900/90 dark:text-amber-100/85 mt-1">
                      {adv.note}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Rejected Candidates & Alternatives */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {rec.alternatives?.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Other Valid Alternatives
                  </p>
                  <div className="space-y-2">
                    {rec.alternatives.map((alt, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {alt.newFaculty} • {alt.newRoom}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          Score {alt.score} • Free {alt.freeWindowsLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {rec.rejectedCandidates?.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 lg:col-span-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Rejected Resources (Why Skipped)
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    {rec.rejectedCandidates.map((rej, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-slate-600 dark:text-slate-400"
                      >
                        <XCircle className="h-3.5 w-3.5 text-rose-500/80 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-700 dark:text-slate-200">
                            {rej.name}:
                          </strong>{' '}
                          {rej.reason}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
