import { motion } from 'framer-motion';

const ACCENT_MAP = {
  blue: 'from-blue-500/15 to-cyan-500/5 text-blue-600 dark:text-cyan-400 border-blue-500/20',
  violet: 'from-violet-500/15 to-indigo-500/5 text-violet-600 dark:text-violet-400 border-violet-500/20',
  emerald: 'from-emerald-500/15 to-teal-500/5 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  amber: 'from-amber-500/15 to-orange-500/5 text-amber-600 dark:text-amber-400 border-amber-500/20',
  rose: 'from-rose-500/15 to-pink-500/5 text-rose-600 dark:text-rose-400 border-rose-500/20',
  cyan: 'from-cyan-500/15 to-sky-500/5 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
};

export default function MetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'blue',
  delay = 0,
}) {
  const accentStyle = ACCENT_MAP[accent] || ACCENT_MAP.blue;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay }}
      whileHover={{ y: -2 }}
      className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 group transition-shadow hover:shadow-md dark:hover:shadow-blue-950/30"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          {label}
        </p>
        {Icon && (
          <div
            className={`h-9 w-9 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${accentStyle}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div>
        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
          {value}
        </p>
        {sublabel && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{sublabel}</p>
        )}
      </div>
    </motion.div>
  );
}
