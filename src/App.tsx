import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import VocabularySection from './pages/VocabularySection';
import FlashcardSession from './pages/FlashcardSession';
import ExamSession from './pages/ExamSession';
import ProgressAnalytics from './pages/ProgressAnalytics';
import StudyProgress from './pages/StudyProgress';
import SyllabusPage from './pages/SyllabusPage';
import PYQPractice from './pages/PYQPractice';
import { Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import PdfExportModal from './components/PdfExportModal';
import StudyStreakModal from './components/StudyStreakModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import api from './api';
import { pyqStorage } from './services/pyqStorage';
import { backupTracker } from './services/backupTracker';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning';
}

export default function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showStudyStreakModal, setShowStudyStreakModal] = useState(false);
  const [fetchingPdfData, setFetchingPdfData] = useState(false);
  const [exportingData, setExportingData] = useState<any | null>(null);

  const [streak, setStreak] = useState(1);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return true;
  });
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Sync sidebar open/closed state automatically when resizing across the 768px breakpoint
  useEffect(() => {
    let wasDesktop = window.innerWidth >= 768;
    const handleResize = () => {
      const isDesktop = window.innerWidth >= 768;
      if (isDesktop !== wasDesktop) {
        wasDesktop = isDesktop;
        setSidebarOpen(isDesktop);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'warning') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto-dismiss after 3 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const handleTriggerPdfExport = async () => {
    try {
      setFetchingPdfData(true);
      const [backupRes, historyRes, performanceRes, analyticsRes, progressRes] = await Promise.all([
        api.exportBackup(),
        api.getExamHistory().catch(() => [] as any[]),
        api.getSectionPerformance().catch(() => [] as any[]),
        api.getAnalyticsSummary().catch(() => null as any),
        api.getStudyProgress().catch(() => null as any)
      ]);

      const studySubjects = Array.isArray(progressRes) ? progressRes : (progressRes?.subjects || backupRes.data?.study_progress || []);

      setExportingData({
        ...backupRes.data,
        examHistory: historyRes,
        sectionPerformance: performanceRes,
        analyticsSummary: analyticsRes,
        studyProgress: studySubjects
      });
      setShowPdfModal(true);
    } catch (e) {
      console.error(e);
      showToast('Failed to retrieve vocabulary data. Please check your connection.', 'error');
    } finally {
      setFetchingPdfData(false);
    }
  };

  // Load streak from localStorage on mount
  useEffect(() => {
    const savedStreak = localStorage.getItem('study_streak_count');
    if (savedStreak) {
      setStreak(parseInt(savedStreak, 10));
    } else {
      setStreak(1);
      localStorage.setItem('study_streak_count', '1');
    }
  }, []);

  const refreshStreak = (newStreak?: number) => {
    if (typeof newStreak === 'number') {
      setStreak(newStreak);
      localStorage.setItem('study_streak_count', newStreak.toString());
      return;
    }
    const currentStreak = parseInt(localStorage.getItem('study_streak_count') || '1', 10);
    const updated = currentStreak + 1;
    setStreak(updated);
    localStorage.setItem('study_streak_count', updated.toString());
    showToast(`Study streak updated to ${updated} Days! Keep it up! 🔥`, 'success');
  };

  const handleClearAllData = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to clear all data?\n\nThis will permanently delete your vocabulary, exam history, mistake bank, study progress, and all PYQ Practice data (subjects, topics, model sets, bookmarks, and history). This action cannot be undone!'
    );
    if (!confirmed) return;

    try {
      const [res] = await Promise.all([
        api.clearAllDatabaseData(),
        pyqStorage.clearAllPYQData()
      ]);
      backupTracker.resetAll();
      if (res.success) {
        showToast('All data (including PYQ Practice) has been cleared successfully!', 'success');
        setRefreshTrigger(prev => prev + 1);
        handleNavigate('dashboard');
      } else {
        showToast('Failed to clear database data.', 'error');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Database error. Please try again.', 'error');
    }
  };

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (window.innerWidth < 768) {
        setSidebarOpen(false);
      }
    }
  };

  // Render Page Content conditionally
  const renderContent = () => {
    const activeKey = `${currentView}-${refreshTrigger}`;
    if (currentView === 'dashboard') {
      return (
        <div key={activeKey} className="contents">
          <Dashboard
            onNavigate={handleNavigate}
            onRefreshStreak={refreshStreak}
            onOpenStudyStreak={() => setShowStudyStreakModal(true)}
            showToast={showToast}
          />
        </div>
      );
    }

    if (currentView === 'study-progress') {
      return (
        <div key={activeKey} className="contents">
          <StudyProgress
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
          />
        </div>
      );
    }

    if (currentView === 'syllabus') {
      return (
        <div key={activeKey} className="contents">
          <SyllabusPage
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
          />
        </div>
      );
    }

    if (currentView === 'flashcards') {
      return (
        <div key={activeKey} className="contents">
          <FlashcardSession
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
          />
        </div>
      );
    }

    if (currentView === 'exam') {
      return (
        <div key={activeKey} className="contents">
          <ExamSession
            initialTab="exam"
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
            onRefreshStreak={refreshStreak}
          />
        </div>
      );
    }

    if (currentView === 'pyq-practice') {
      return (
        <div key={activeKey} className="contents">
          <PYQPractice
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
          />
        </div>
      );
    }

    if (currentView === 'analytics') {
      return (
        <div key={activeKey} className="contents">
          <ExamSession
            initialTab="analytics"
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
            onRefreshStreak={refreshStreak}
          />
        </div>
      );
    }

    if (currentView === 'mistakes') {
      return (
        <div key={activeKey} className="contents">
          <ExamSession
            initialTab="mistakes"
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
            onRefreshStreak={refreshStreak}
          />
        </div>
      );
    }

    if (currentView.startsWith('section-')) {
      const sectionId = currentView.replace('section-', '');
      return (
        <div key={activeKey} className="contents">
          <VocabularySection
            sectionId={sectionId}
            onBack={() => handleNavigate('dashboard')}
            showToast={showToast}
          />
        </div>
      );
    }

    return (
      <div className="p-6 text-center">
        <p className="text-sm font-semibold text-text-secondary">Page not found</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-bg-main flex flex-col font-sans antialiased text-text-primary print:block print:min-h-0 print:bg-white">
        {/* Top Header Navigation */}
        <Header
          onToggleSidebar={() => setSidebarOpen(prev => !prev)}
          isSidebarOpen={sidebarOpen}
        />

        <div className="flex flex-1 items-stretch relative print:block">
          {/* Mobile Backdrop */}
          {sidebarOpen && (
            <div
              id="mobile-sidebar-backdrop"
              className="fixed inset-0 bg-[#0B1310]/45 backdrop-blur-xs z-30 md:hidden print:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* Responsive Collapsible Left Sidebar */}
          {sidebarOpen && (
            <div className="fixed top-12 bottom-0 left-0 z-[35] md:static md:z-10 md:shrink-0 md:bg-[#FAFBF8] md:dark:bg-[#131E19] md:border-r md:border-border md:dark:border-[#25372F] print:hidden">
              <Sidebar
                currentView={currentView}
                onNavigate={handleNavigate}
                streak={streak}
                onTriggerPdfExport={handleTriggerPdfExport}
                fetchingPdfData={fetchingPdfData}
                onClearAllData={handleClearAllData}
                onBackupImported={() => {
                  showToast('Data imported/synchronized successfully!', 'success');
                  const prevView = currentView;
                  setCurrentView('dashboard');
                  setTimeout(() => setCurrentView(prevView), 50);
                }}
                showToast={showToast}
                onOpenStudyStreak={() => setShowStudyStreakModal(true)}
              />
            </div>
          )}

          {/* Center Main Stage Content */}
          <main
            className={
              showPdfModal
                ? 'flex-1 min-w-0 w-full overflow-x-clip min-h-[calc(100dvh-48px)] pb-12 print:hidden'
                : 'flex-1 min-w-0 w-full overflow-x-clip min-h-[calc(100dvh-48px)] pb-12 print:overflow-visible print:min-h-0 print:pb-0 print:w-full print:block'
            }
          >
            {renderContent()}
          </main>
        </div>

        {/* Study Streak Modal */}
        <StudyStreakModal
          isOpen={showStudyStreakModal}
          onClose={() => setShowStudyStreakModal(false)}
          onRefreshStreak={refreshStreak}
          showToast={showToast}
        />

        {/* PDF Study Guide Export Modal */}
        <PdfExportModal
          isOpen={showPdfModal}
          onClose={() => setShowPdfModal(false)}
          exportingData={exportingData}
        />

        {/* Floating Bottom-Right Toast Notification stack */}
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-[110] flex flex-col items-end gap-2.5 sm:max-w-sm pointer-events-none print:hidden">
          {toasts.map((toast) => {
            let toastBg = 'bg-white border-slate-200/50 text-slate-900';
            let icon = <Sparkles className="w-4 h-4 text-primary shrink-0" />;

            if (toast.type === 'success') {
              toastBg = 'bg-emerald-50 border-emerald-200 text-emerald-950';
              icon = <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />;
            } else if (toast.type === 'error') {
              toastBg = 'bg-rose-50 border-rose-200 text-rose-950';
              icon = <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />;
            } else if (toast.type === 'warning') {
              toastBg = 'bg-amber-50 border-amber-200 text-amber-950';
              icon = <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />;
            }

            return (
              <div
                key={toast.id}
                className={`flex items-center gap-3 p-4 rounded-2xl border shadow-xl shadow-slate-900/5 pointer-events-auto animate-fade-up ${toastBg}`}
              >
                {icon}
                <span className="text-[11px] font-bold leading-snug">{toast.message}</span>
              </div>
            );
          })}
        </div>
        {/* Offline Connectivity Indicator */}
        <OfflineIndicator />
    </div>
  );
}
