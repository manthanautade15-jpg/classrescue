import { AlertTriangle, FlaskConical, BookOpen, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

export default function AffectedClasses({ lastResult, disruptions = [], onNavigate }) {
  const affected = lastResult?.affectedClasses || [];
  const interp = lastResult?.interpretation;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {interp
                ? `Impact Analysis: ${interp.resourceName} (${interp.timeLabel})`
                : 'No Active Analysis Loaded'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {interp
                ? `${affected.length} scheduled session${affected.length === 1 ? '' : 's'} impacted by "${interp.disruptionType}".`
                : 'Report a disruption in the AI Disruption Center to inspect affected classes here.'}
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate(affected.length > 0 ? 'recommendations' : 'disruption')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold shadow-sm transition cursor-pointer shrink-0"
        >
          {affected.length > 0 ? (
            <>
              View Recovery Plan
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Analyze Disruption
            </>
          )}
        </button>
      </div>

      {/* Affected Classes Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Affected Sessions Table
          </h3>
          <span className="text-xs font-mono text-slate-400">
            {affected.length} record{affected.length === 1 ? '' : 's'}
          </span>
        </div>

        {affected.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-500/60 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No affected classes in the current analysis
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              When you report a faculty absence, classroom outage, or lab failure, all overlapping classes appear here with their original assignments and disruption reason.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Original Teacher</th>
                  <th className="px-5 py-3">Original Room</th>
                  <th className="px-5 py-3">Period</th>
                  <th className="px-5 py-3">Disruption Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {affected.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                      {entry.className}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
                        {entry.isLab ? (
                          <FlaskConical className="h-4 w-4 text-violet-500" />
                        ) : (
                          <BookOpen className="h-4 w-4 text-blue-500" />
                        )}
                        {entry.subject}
                        {entry.isLab && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300">
                            LAB
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">
                      {entry.faculty}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-700 dark:text-slate-200">
                      {entry.room}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {entry.period}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                        {interp
                          ? `${interp.resourceName} — ${interp.disruptionType}`
                          : 'Active disruption'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Historical Disruptions Log */}
      {disruptions.length > 0 && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Recorded Disruption History
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                  <th className="px-5 py-3">Reported Message</th>
                  <th className="px-5 py-3">Resource</th>
                  <th className="px-5 py-3">Window</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {disruptions.map((d) => (
                  <tr key={d.id}>
                    <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-100">
                      "{d.rawInput}"
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-300">
                      {d.resourceName} ({d.resourceType})
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600 dark:text-slate-300">
                      {d.timeLabel}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          d.status === 'applied'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : d.status === 'no_valid_solution'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {d.status === 'applied'
                          ? 'Applied'
                          : d.status === 'no_valid_solution'
                          ? 'No Valid Solution'
                          : d.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                      {d.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
