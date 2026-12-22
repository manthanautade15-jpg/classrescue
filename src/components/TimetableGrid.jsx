import { FlaskConical, BookOpen, ArrowRight, User, MapPin, Clock, Sparkles } from 'lucide-react';

export default function TimetableGrid({
  entries = [],
  periods = [],
  compact = false,
  highlightIds = [],
  onSelectEntry = null,
}) {
  const highlightSet = new Set(highlightIds);
  const classes = [...new Set(entries.map((e) => e.className))].sort();

  const getCell = (className, period) =>
    entries.filter(
      (e) =>
        e.className === className &&
        e.startHour === period.start &&
        e.endHour === period.end
    );

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        {/* Header Row */}
        <div
          className="grid gap-3 mb-3"
          style={{ gridTemplateColumns: `110px repeat(${classes.length || 2}, minmax(0, 1fr))` }}
        >
          <div className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            <span>Time</span>
          </div>
          {classes.map((cls) => (
            <div
              key={cls}
              className="px-4 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between"
            >
              <span className="text-xs font-bold tracking-wide text-slate-800 dark:text-slate-100">
                {cls}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {entries.filter((e) => e.className === cls).length} sessions
              </span>
            </div>
          ))}
        </div>

        {/* Period Rows */}
        <div className="space-y-3">
          {periods.map((period) => (
            <div
              key={period.id}
              className="grid gap-3 items-stretch"
              style={{
                gridTemplateColumns: `110px repeat(${classes.length || 2}, minmax(0, 1fr))`,
              }}
            >
              <div className="px-3 py-3 rounded-xl bg-slate-100/60 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/70 flex flex-col justify-center">
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 font-mono">
                  {period.label}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {period.display}
                </span>
              </div>

              {classes.map((cls) => {
                const items = getCell(cls, period);
                if (items.length === 0) {
                  return (
                    <div
                      key={`${cls}-${period.id}`}
                      className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center p-4 text-xs text-slate-400 dark:text-slate-600"
                    >
                      Free Period
                    </div>
                  );
                }

                return (
                  <div key={`${cls}-${period.id}`} className="space-y-2">
                    {items.map((item) => {
                      const isAffected = highlightSet.has(item.id);
                      const teacherChanged = item.faculty !== item.originalFaculty;
                      const roomChanged = item.room !== item.originalRoom;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectEntry?.(item)}
                          className={`w-full text-left rounded-xl p-3.5 border transition-all duration-150 ${
                            onSelectEntry ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default'
                          } ${
                            isAffected
                              ? 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/20'
                              : item.isModified
                              ? 'bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-cyan-500/10 border-blue-500/35 dark:border-cyan-400/40 shadow-sm shadow-blue-500/10'
                              : 'bg-white dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  item.isLab
                                    ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400'
                                    : 'bg-blue-500/15 text-blue-600 dark:text-cyan-400'
                                }`}
                              >
                                {item.isLab ? (
                                  <FlaskConical className="h-3.5 w-3.5" />
                                ) : (
                                  <BookOpen className="h-3.5 w-3.5" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                  {item.subject}
                                </p>
                                {!compact && (
                                  <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-medium">
                                    {item.isLab ? 'Laboratory' : 'Lecture'}
                                  </p>
                                )}
                              </div>
                            </div>

                            {item.isModified && !isAffected && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
                                <Sparkles className="h-2.5 w-2.5" />
                                Updated
                              </span>
                            )}
                            {isAffected && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                                Affected
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                              <User className="h-3.5 w-3.5 text-slate-400" />
                              {teacherChanged ? (
                                <span className="inline-flex items-center gap-1">
                                  <span className="line-through text-slate-400 text-[11px]">
                                    {item.originalFaculty}
                                  </span>
                                  <ArrowRight className="h-3 w-3 text-cyan-500" />
                                  <span className="text-blue-700 dark:text-cyan-300 font-semibold">
                                    {item.faculty}
                                  </span>
                                </span>
                              ) : (
                                <span>{item.faculty}</span>
                              )}
                            </span>

                            <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              {roomChanged ? (
                                <span className="inline-flex items-center gap-1">
                                  <span className="line-through text-slate-400 text-[11px]">
                                    {item.originalRoom}
                                  </span>
                                  <ArrowRight className="h-3 w-3 text-cyan-500" />
                                  <span className="text-blue-700 dark:text-cyan-300 font-semibold">
                                    {item.room}
                                  </span>
                                </span>
                              ) : (
                                <span>{item.room}</span>
                              )}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
