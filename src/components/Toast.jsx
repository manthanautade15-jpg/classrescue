import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    icon: CheckCircle2,
    classes:
      'bg-emerald-950/90 text-emerald-100 border-emerald-500/40 shadow-emerald-900/30',
    iconClass: 'text-emerald-400',
  },
  error: {
    icon: AlertTriangle,
    classes: 'bg-rose-950/90 text-rose-100 border-rose-500/40 shadow-rose-900/30',
    iconClass: 'text-rose-400',
  },
  info: {
    icon: Info,
    classes: 'bg-slate-900/95 text-slate-100 border-blue-500/40 shadow-blue-950/30',
    iconClass: 'text-cyan-400',
  },
};

export default function Toast({ toast, onDismiss }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className="fixed bottom-5 right-5 z-50 max-w-md"
        >
          {(() => {
            const cfg = STYLES[toast.type] || STYLES.info;
            const Icon = cfg.icon;
            return (
              <div
                className={`flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-xl shadow-2xl ${cfg.classes}`}
              >
                <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${cfg.iconClass}`} />
                <div className="min-w-0 flex-1">
                  {toast.title && (
                    <p className="text-sm font-semibold leading-tight">{toast.title}</p>
                  )}
                  <p className="text-xs opacity-90 mt-0.5 leading-relaxed">
                    {toast.message}
                  </p>
                </div>
                <button
                  onClick={onDismiss}
                  className="p-0.5 rounded hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })()}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
