import { useState } from 'react';
import { Copy, Check, Bell, Clock, ArrowRight, User, MapPin } from 'lucide-react';

export default function NotificationCard({ notice, onCopied }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notice.message);
      setCopied(true);
      onCopied?.(notice);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = notice.message;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      onCopied?.(notice);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const teacherChanged = notice.originalFaculty && notice.originalFaculty !== notice.newFaculty;
  const roomChanged = notice.originalRoom && notice.originalRoom !== notice.newRoom;

  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col gap-4 hover:border-blue-400/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500/15 to-violet-500/15 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Bell className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {notice.className} • {notice.subject}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                <Clock className="h-3 w-3" />
                {notice.period}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3" />
                {teacherChanged ? (
                  <>
                    <span className="line-through">{notice.originalFaculty}</span>
                    <ArrowRight className="h-3 w-3 text-cyan-500" />
                    <strong className="text-slate-800 dark:text-slate-200">{notice.newFaculty}</strong>
                  </>
                ) : (
                  <strong className="text-slate-800 dark:text-slate-200">{notice.newFaculty}</strong>
                )}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {roomChanged ? (
                  <>
                    <span className="line-through">{notice.originalRoom}</span>
                    <ArrowRight className="h-3 w-3 text-cyan-500" />
                    <strong className="text-slate-800 dark:text-slate-200">{notice.newRoom}</strong>
                  </>
                ) : (
                  <strong className="text-slate-800 dark:text-slate-200">{notice.newRoom}</strong>
                )}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer shrink-0 ${
            copied
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:text-blue-600 dark:hover:text-cyan-300'
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300">
        {notice.message}
      </pre>
    </div>
  );
}
