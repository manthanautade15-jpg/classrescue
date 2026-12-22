import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  CalendarClock,
  Bell,
  ShieldCheck,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'disruption', label: 'AI Disruption Center', icon: Sparkles, accent: true },
  { id: 'affected', label: 'Affected Classes', icon: AlertTriangle, badgeKey: 'affected' },
  { id: 'recommendations', label: 'Recovery Plan', icon: CheckCircle2, badgeKey: 'pending' },
  { id: 'timetable', label: 'Updated Timetable', icon: CalendarClock },
  { id: 'notifications', label: 'Student Notices', icon: Bell, badgeKey: 'notifications' },
];

export default function Sidebar({
  activeTab,
  onSelect,
  mobileOpen,
  onCloseMobile,
  badges = {},
  healthStatus = 'Optimal',
  isValid = true,
}) {
  const renderNav = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200/70 dark:border-slate-800/70">
        <button
          onClick={() => onSelect('dashboard')}
          className="flex items-center gap-3 group text-left"
        >
          <div className="relative h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-600/25">
            <ShieldCheck className="h-5 w-5 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-white dark:border-[#0B1120]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[15px] tracking-tight text-slate-900 dark:text-white">
                ClassRescue
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-cyan-400 border border-blue-500/20">
                AI
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
              Smart Recovery OS
            </p>
          </div>
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeVal = item.badgeKey ? badges[item.badgeKey] : 0;

          return (
            <button
              key={item.id}
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'text-blue-700 dark:text-white bg-blue-50 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-500/30 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    isActive
                      ? 'text-blue-600 dark:text-cyan-400'
                      : item.accent
                      ? 'text-violet-500 dark:text-violet-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {badgeVal > 0 && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                    item.badgeKey === 'affected'
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : item.badgeKey === 'pending'
                      ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                      : 'bg-blue-500/15 text-blue-600 dark:text-cyan-300'
                  }`}
                >
                  {badgeVal}
                </span>
              )}
              {isActive && (
                <motion.div
                  layoutId="sidebarActiveBar"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-blue-500 to-cyan-400"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Footer status */}
      <div className="p-3 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="rounded-xl p-3 bg-gradient-to-br from-slate-900 to-slate-800 dark:from-slate-900/90 dark:to-[#0F172A] border border-slate-700/60 text-white">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
              Scheduler Guard
            </span>
            <span
              className={`h-2 w-2 rounded-full ${
                isValid ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-rose-400'
              }`}
            />
          </div>
          <p className="text-xs font-medium text-white">{healthStatus}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            AIgnite 2026 • JSPM RSCOE
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:z-30 glass-panel border-r border-slate-200/80 dark:border-slate-800/80">
        {renderNav()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full glass-panel shadow-2xl z-10">
            {renderNav()}
          </aside>
        </div>
      )}
    </>
  );
}
