import { Menu, Sun, Moon, Undo2, RotateCcw, ShieldCheck, AlertOctagon, Sparkles } from 'lucide-react';

const TAB_TITLES = {
  dashboard: {
    title: 'Command Dashboard',
    subtitle: 'Disruptions happen. ClassRescue handles them.',
  },
  disruption: {
    title: 'AI Disruption Center',
    subtitle: 'Report a disruption in everyday language for instant recovery analysis.',
  },
  affected: {
    title: 'Affected Classes',
    subtitle: 'Sessions impacted by the latest analyzed or active disruptions.',
  },
  recommendations: {
    title: 'Recovery Plan & Validation',
    subtitle: 'Independently verified zero-clash recommendations with AI explanations.',
  },
  timetable: {
    title: 'Updated Timetable',
    subtitle: 'Interactive schedule with change tracking, live clash tester & version history.',
  },
  notifications: {
    title: 'Student Notifications',
    subtitle: 'Auto-generated, copy-ready notices for every modified class.',
  },
};

export default function Header({
  activeTab,
  onOpenMobile,
  darkMode,
  onToggleDark,
  canUndo,
  onUndo,
  onReset,
  healthScore = 100,
  isValid = true,
  onQuickReport,
  aiMode = '',
}) {
  const meta = TAB_TITLES[activeTab] || TAB_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-20 h-16 glass-panel border-b border-slate-200/80 dark:border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {meta.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Health Pill */}
        <div
          className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
            isValid
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
              : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20'
          }`}
          title={aiMode ? `AI Engine: ${aiMode}` : 'Zero-clash validator active'}
        >
          {isValid ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <AlertOctagon className="h-3.5 w-3.5" />
          )}
          <span className="tabular-nums">Health {healthScore}%</span>
        </div>

        {/* Quick Report CTA */}
        {activeTab !== 'disruption' && (
          <button
            onClick={onQuickReport}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-sm shadow-blue-600/20 transition cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Report Disruption</span>
          </button>
        )}

        {/* Undo */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo last timetable change"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
            canUndo
              ? 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
              : 'border-slate-200/50 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
          }`}
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Undo</span>
        </button>

        {/* Reset demo */}
        <button
          onClick={onReset}
          title="Reset to official baseline timetable"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Reset</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={onToggleDark}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
