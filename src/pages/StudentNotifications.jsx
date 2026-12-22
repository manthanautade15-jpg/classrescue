import { useState } from 'react';
import { Bell, Copy, Check, Sparkles, RefreshCw, ArrowRight } from 'lucide-react';
import NotificationCard from '../components/NotificationCard.jsx';

export default function StudentNotifications({
  notifications = [],
  onGenerate,
  generating,
  onToast,
  onNavigate,
  hasModifiedEntries,
}) {
  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopyAll = async () => {
    const combined = notifications.map((n) => n.message).join('\n\n────────────────────────\n\n');
    try {
      await navigator.clipboard.writeText(combined);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = combined;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedAll(true);
    onToast?.({
      type: 'success',
      title: 'All notices copied',
      message: `Copied ${notifications.length} student notice${notifications.length === 1 ? '' : 's'} to clipboard.`,
    });
    setTimeout(() => setCopiedAll(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500/15 to-violet-500/15 border border-blue-500/20 flex items-center justify-center">
            <Bell className="h-5 w-5 text-blue-600 dark:text-cyan-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Student Notification Center
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ready-to-broadcast notices for WhatsApp groups, CR channels, and student portals.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
            Generate from Latest Changes
          </button>

          {notifications.length > 0 && (
            <button
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              {copiedAll ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedAll ? 'Copied All' : 'Copy All'}
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <Bell className="h-10 w-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            No student notices generated yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {hasModifiedEntries
              ? 'Click "Generate from Latest Changes" above to create notices for your updated classes.'
              : 'Notices are generated automatically whenever you apply a validated timetable recovery.'}
          </p>
          {!hasModifiedEntries && (
            <button
              onClick={() => onNavigate('disruption')}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Report a Disruption
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {notifications.map((notice) => (
            <NotificationCard
              key={notice.id}
              notice={notice}
              onCopied={(n) =>
                onToast?.({
                  type: 'success',
                  title: 'Copied to clipboard',
                  message: `Notice for ${n.className} ${n.subject} (${n.period}) ready to paste.`,
                })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
