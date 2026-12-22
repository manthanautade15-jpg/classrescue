import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, AlertTriangle } from 'lucide-react';
import { api } from './api.js';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import Toast from './components/Toast.jsx';
import Dashboard from './pages/Dashboard.jsx';
import DisruptionCenter from './pages/DisruptionCenter.jsx';
import AffectedClasses from './pages/AffectedClasses.jsx';
import RecoveryRecommendations from './pages/RecoveryRecommendations.jsx';
import UpdatedTimetable from './pages/UpdatedTimetable.jsx';
import StudentNotifications from './pages/StudentNotifications.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('classrescue-theme');
    return saved ? saved === 'dark' : true;
  });

  const [data, setData] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [aiMode, setAiMode] = useState('');
  const [initialError, setInitialError] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [initialPrompt, setInitialPrompt] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [generatingNotices, setGeneratingNotices] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((t) => {
    setToast(t);
    setTimeout(() => {
      setToast((prev) => (prev === t ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('classrescue-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('classrescue-theme', 'light');
    }
  }, [darkMode]);

  const loadData = useCallback(async () => {
    try {
      const [tt, health] = await Promise.all([api.getTimetable(), api.getHealth()]);
      setData(tt);
      setAiMode(health.aiMode || '');
      setInitialError('');
    } catch (err) {
      setInitialError(err.message || 'Unable to connect to ClassRescue backend API.');
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api.getHistory();
      setHistoryItems(res.history || []);
    } catch {
      // ignore transient history errors
    }
  }, []);

  useEffect(() => {
    loadData();
    loadHistory();
  }, [loadData, loadHistory]);

  const handleAnalyzeAndRecover = async (message) => {
    setAnalyzing(true);
    try {
      const res = await api.recoverDisruption(message);
      setLastResult(res);

      if (res.needsClarification) {
        showToast({
          type: 'info',
          title: 'Clarification required',
          message: 'Please specify the exact resource or time period.',
        });
      } else if (res.recovery?.status === 'resolved') {
        showToast({
          type: 'success',
          title: 'Zero-clash recovery found',
          message: res.recovery.summary,
        });
      } else if (res.recovery?.status === 'no_valid_solution') {
        // Reload dashboard so logged unresolvable disruption appears immediately
        await loadData();
        showToast({
          type: 'error',
          title: 'No valid solution available',
          message: 'Previous valid timetable remains safely preserved.',
        });
      } else if (res.recovery?.status === 'no_impact') {
        showToast({
          type: 'info',
          title: 'No classes affected',
          message: res.recovery.summary,
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Analysis failed',
        message: err.message,
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyRecovery = async () => {
    if (!lastResult?.recovery?.changes?.length) return;
    setApplying(true);
    try {
      const res = await api.applyRecovery({
        proposedTimetable: lastResult.recovery.proposedTimetable,
        changes: lastResult.recovery.changes,
        interpretation: lastResult.interpretation,
        rawInput: lastResult.rawInput,
      });

      setData(res);
      await loadHistory();
      setLastResult(null);
      setActiveTab('timetable');

      showToast({
        type: 'success',
        title: `Applied (${res.versionLabel})`,
        message: `Timetable updated with zero clashes. ${res.notifications?.length || 0} student notice(s) generated.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Recovery rejected by validator',
        message: err.message,
      });
    } finally {
      setApplying(false);
    }
  };

  const handleUndo = async () => {
    try {
      const res = await api.undoLastChange();
      setData(res);
      await loadHistory();
      showToast({
        type: 'info',
        title: `Restored ${res.restoredTo}`,
        message: `Reverted version ${res.revertedVersion} cleanly.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Undo failed',
        message: err.message,
      });
    }
  };

  const handleReset = async () => {
    try {
      const res = await api.resetDemo();
      setData(res);
      setLastResult(null);
      await loadHistory();
      setActiveTab('dashboard');
      showToast({
        type: 'success',
        title: 'Demo reset complete',
        message: 'Official baseline timetable restored (4 sessions, 0 disruptions).',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Reset failed',
        message: err.message,
      });
    }
  };

  const handleGenerateNotifications = async () => {
    setGeneratingNotices(true);
    try {
      const res = await api.generateNotifications();
      await loadData();
      if (res.generated?.length > 0) {
        showToast({
          type: 'success',
          title: 'Notices generated',
          message: `Created ${res.generated.length} copy-ready student notice(s).`,
        });
      } else {
        showToast({
          type: 'info',
          title: 'Nothing new to notify',
          message: res.message || 'Apply a recovery first to generate notices.',
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Notification error',
        message: err.message,
      });
    } finally {
      setGeneratingNotices(false);
    }
  };

  const handleRunDemoPrompt = (prompt) => {
    setInitialPrompt(prompt);
    setActiveTab('disruption');
    handleAnalyzeAndRecover(prompt);
  };

  if (initialError && !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#070B14]">
        <div className="glass-card rounded-2xl p-8 max-w-md text-center space-y-3">
          <AlertTriangle className="h-10 w-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Cannot reach ClassRescue API
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{initialError}</p>
          <button
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-[#070B14]">
        <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Booting ClassRescue Scheduling Engine…
        </p>
      </div>
    );
  }

  const badges = {
    affected: lastResult?.affectedCount || 0,
    pending: lastResult?.recovery?.changes?.length || 0,
    notifications: data.notifications?.length || 0,
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] bg-grid-pattern text-slate-900 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelect={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        badges={badges}
        healthStatus={data.metrics.healthStatus}
        isValid={data.validation.valid}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Header
          activeTab={activeTab}
          onOpenMobile={() => setMobileOpen(true)}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((v) => !v)}
          canUndo={data.canUndo}
          onUndo={handleUndo}
          onReset={handleReset}
          healthScore={data.metrics.healthScore}
          isValid={data.validation.valid}
          onQuickReport={() => setActiveTab('disruption')}
          aiMode={aiMode}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  data={data}
                  onNavigate={setActiveTab}
                  onRunDemoPrompt={handleRunDemoPrompt}
                />
              )}

              {activeTab === 'disruption' && (
                <DisruptionCenter
                  initialPrompt={initialPrompt}
                  onClearInitialPrompt={() => setInitialPrompt('')}
                  onAnalyzeAndRecover={handleAnalyzeAndRecover}
                  onApplyRecovery={handleApplyRecovery}
                  lastResult={lastResult}
                  loading={analyzing}
                  applying={applying}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'affected' && (
                <AffectedClasses
                  lastResult={lastResult}
                  disruptions={data.disruptions}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'recommendations' && (
                <RecoveryRecommendations
                  lastResult={lastResult}
                  applying={applying}
                  onApplyRecovery={handleApplyRecovery}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'timetable' && (
                <UpdatedTimetable
                  data={data}
                  onUndo={handleUndo}
                  onToast={showToast}
                  historyItems={historyItems}
                  onRefreshHistory={loadHistory}
                />
              )}

              {activeTab === 'notifications' && (
                <StudentNotifications
                  notifications={data.notifications}
                  onGenerate={handleGenerateNotifications}
                  generating={generatingNotices}
                  onToast={showToast}
                  onNavigate={setActiveTab}
                  hasModifiedEntries={data.timetable.some((e) => e.isModified)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
