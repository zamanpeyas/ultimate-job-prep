import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  AlertTriangle,
  GraduationCap,
  Download,
  Edit2,
  Trash2,
  CheckSquare,
  ChevronRight,
  FileCheck2,
  ShieldAlert,
  Search,
  Bookmark,
  X,
  Plus
} from 'lucide-react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api from '../api';
import { pyqStorage } from '../services/pyqStorage';
import { backupTracker, BACKUP_META_EVENT } from '../services/backupTracker';
import { downloadFullAppBackup } from '../services/backupActions';
import { VOCAB_TOPICS_UPDATED_EVENT } from '../data/defaultSeedData';
import ManageVocabTopicModal from '../components/ManageVocabTopicModal';
import {
  AnalyticsSummary,
  SectionOverview,
  ExamHistory,
  StudyStats,
  BackupReminderStatus
} from '../types';
import { PYQExamResult } from '../types/pyq';

interface DashboardProps {
  onNavigate: (view: string) => void;
  onRefreshStreak: (streak: number) => void;
  onOpenStudyStreak?: () => void;
  showToast?: (message: string, type: 'success' | 'error' | 'warning') => void;
}

interface PyqBankSummary {
  subjects: number;
  sets: number;
  questions: number;
  mistakes: number;
  bookmarks: number;
}

const BANGLA_LABELS: Record<string, string> = {
  'bakko-sankochan': 'বাক্য সংকোচন',
  bagdhara: 'বাগধারা',
  'samartha-shabd': 'সমার্থক শব্দ',
  'biporit-shabd': 'বিপরীত শব্দ',
  poribhasha: 'পারিভাষিক শব্দ',
  shobdartha: 'শব্দার্থ',
  shobdjor: 'শব্দজোড়',
  'probad-probochon': 'প্রবাদ-প্রবচন'
};

export default function Dashboard({
  onNavigate,
  onRefreshStreak,
  showToast
}: DashboardProps) {
  const [stats, setStats] = useState<AnalyticsSummary | null>(null);
  const [studyStats, setStudyStats] = useState<StudyStats | null>(null);
  const [sections, setSections] = useState<SectionOverview[]>([]);
  const [examHistory, setExamHistory] = useState<ExamHistory[]>([]);
  const [pyqHistory, setPyqHistory] = useState<PYQExamResult[]>([]);
  const [pyqSummary, setPyqSummary] = useState<PyqBankSummary>({
    subjects: 0,
    sets: 0,
    questions: 0,
    mistakes: 0,
    bookmarks: 0
  });

  const [vocabFilter, setVocabFilter] = useState<'all' | 'english' | 'bangla'>('all');
  const [vocabSearch, setVocabSearch] = useState('');
  const [showAddTopicModal, setShowAddTopicModal] = useState(false);
  const [editingTopic, setEditingTopic] = useState<{ id: string; label: string; isBangla: boolean } | null>(null);

  const [backupStatus, setBackupStatus] = useState<BackupReminderStatus>(() => backupTracker.getStatus());
  const [exportingBackup, setExportingBackup] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [
        summaryRes,
        sectionsRes,
        historyRes,
        studyStatsRes,
        pyqHistoryRes,
        pyqSubjectsRes,
        pyqMistakesRes,
        pyqBookmarksRes
      ] = await Promise.all([
        api.getAnalyticsSummary(),
        api.getSectionsOverview(),
        api.getExamHistory(),
        api.getStudyStats().catch(() => null),
        pyqStorage.getExamHistory().catch(() => []),
        pyqStorage.getSubjects().catch(() => []),
        pyqStorage.getMistakes().catch(() => []),
        pyqStorage.getBookmarks().catch(() => [])
      ]);

      let setsCount = 0;
      let questionsCount = 0;
      pyqSubjectsRes.forEach((subj) => {
        (subj.topics || []).forEach((top) => {
          (top.modelSets || []).forEach((mSet) => {
            setsCount += 1;
            questionsCount += mSet.totalQuestions || mSet.questions?.length || 0;
          });
        });
      });

      setPyqSummary({
        subjects: pyqSubjectsRes.length,
        sets: setsCount,
        questions: questionsCount,
        mistakes: pyqMistakesRes.length,
        bookmarks: pyqBookmarksRes.length
      });

      setStats(summaryRes);
      setSections(sectionsRes);
      setExamHistory(historyRes);
      setStudyStats(studyStatsRes);
      setPyqHistory(pyqHistoryRes);
      setBackupStatus(backupTracker.getStatus());

      onRefreshStreak(summaryRes.study_streak);
    } catch (e) {
      console.error('Failed to load dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const syncBackup = () => setBackupStatus(backupTracker.getStatus());
    const syncTopics = () => fetchDashboardData();
    window.addEventListener(BACKUP_META_EVENT, syncBackup);
    window.addEventListener(VOCAB_TOPICS_UPDATED_EVENT, syncTopics);
    return () => {
      window.removeEventListener(BACKUP_META_EVENT, syncBackup);
      window.removeEventListener(VOCAB_TOPICS_UPDATED_EVENT, syncTopics);
    };
  }, []);

  const handleQuickBackup = async () => {
    try {
      setExportingBackup(true);
      await downloadFullAppBackup();
      setBackupStatus(backupTracker.getStatus());
      showToast?.('Complete JSON backup exported successfully!', 'success');
    } catch {
      showToast?.('Failed to export backup.', 'error');
    } finally {
      setExportingBackup(false);
    }
  };

  const handleSnoozeBackup = () => {
    backupTracker.snoozeReminder(24);
    setBackupStatus(backupTracker.getStatus());
  };

  const handleDeleteTopic = async (
    e: React.MouseEvent,
    isBangla: boolean,
    sectionName: string,
    displayName: string,
    count: number
  ) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      isBangla
        ? `"${displayName}" টপিকটি এবং এর ${count}টি শব্দ স্থায়ীভাবে মুছে ফেলতে চান?`
        : `Are you sure you want to delete the topic "${displayName}" and its ${count} entries?\n\nThis action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      const res = await api.deleteVocabTopic(sectionName);
      if (res.success) {
        showToast?.(
          isBangla ? `"${displayName}" টপিকটি মুছে ফেলা হয়েছে।` : `Topic "${displayName}" deleted.`,
          'success'
        );
        fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
      showToast?.('Failed to delete topic.', 'error');
    }
  };

  const greetingLabel = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good Morning';
    if (hr < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
  }, []);

  // 1. Vocabulary Exam Progress Chart Data
  const vocabChartData = examHistory
    .slice(0, 7)
    .reverse()
    .map((item, index) => ({
      name: `#${index + 1}`,
      examId: item.id,
      accuracy: Math.round(item.accuracy),
      score: `${item.correct_count}/${item.total_questions}`,
      date: new Date(item.exam_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }));

  // 3. PYQ Exam Progress Chart Data
  const pyqChartData = pyqHistory
    .slice(0, 7)
    .reverse()
    .map((item, index) => ({
      name: `#${index + 1}`,
      title: item.modelSetTitle,
      subject: item.subjectName,
      scorePct: item.percentageScore,
      marks: `${item.marksObtained}/${item.totalPossibleMarks}`,
      accuracy: item.accuracy,
      date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }));

  const avgPyqScore =
    pyqHistory.length > 0
      ? Math.round(pyqHistory.reduce((acc, curr) => acc + curr.percentageScore, 0) / pyqHistory.length)
      : 0;

  const filteredSections = useMemo(() => {
    const matched = sections.filter((sec) => {
      if (vocabFilter === 'english' && sec.isBangla) return false;
      if (vocabFilter === 'bangla' && !sec.isBangla) return false;
      if (vocabSearch.trim()) {
        const q = vocabSearch.trim().toLowerCase();
        const bName = (BANGLA_LABELS[sec.section] || '').toLowerCase();
        return (
          sec.displayName.toLowerCase().includes(q) ||
          sec.section.toLowerCase().includes(q) ||
          bName.includes(q)
        );
      }
      return true;
    });
    return [...matched.filter((s) => !s.isBangla), ...matched.filter((s) => s.isBangla)];
  }, [sections, vocabFilter, vocabSearch]);

  const englishSectionCount = useMemo(
    () => sections.filter((s) => !s.isBangla).length,
    [sections]
  );
  const banglaSectionCount = useMemo(
    () => sections.filter((s) => s.isBangla).length,
    [sections]
  );

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full space-y-4 py-16">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-text-secondary">
          Loading Calm Forest dashboard...
        </p>
      </div>
    );
  }

  const totalVocabTerms = (stats?.total_english || 0) + (stats?.total_bangla || 0);
  const totalMistakesQueue = (stats?.mistake_count || 0) + pyqSummary.mistakes;
  const overallSyllabusPct = studyStats?.overallPercentage || 0;

  return (
    <div className="flex-1 p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-5 max-w-6xl mx-auto w-full min-w-0 animate-fade-up">
      {/* Smart Backup Reminder Banner (shown only when overdue) */}
      {backupStatus.is_overdue && (
        <div
          id="smart-backup-banner"
          className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/70 rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
        >
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-amber-950 dark:text-amber-200">
                Smart Backup Reminder • {backupStatus.changes_since_backup} unsaved update
                {backupStatus.changes_since_backup === 1 ? '' : 's'} since your last backup
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-300/90 mt-0.5">
                {backupStatus.last_backup_at
                  ? `Last backed up ${backupStatus.days_since_backup === 0 ? 'today' : `${backupStatus.days_since_backup} day(s) ago`}. Export a JSON snapshot to keep your IndexedDB data safe.`
                  : 'You have not created a local JSON backup yet. Export one copy so your progress stays protected.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              onClick={handleSnoozeBackup}
              className="btn-pill px-3 py-1.5 text-[11px] font-semibold text-amber-900 dark:text-amber-300 bg-white/85 dark:bg-[#192721] border border-amber-200 dark:border-amber-800 rounded-full hover:bg-white cursor-pointer"
            >
              Remind Later
            </button>
            <button
              onClick={handleQuickBackup}
              disabled={exportingBackup}
              className="btn-pill px-3.5 py-1.5 text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-full shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingBackup ? 'Exporting...' : 'Backup Now'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== TOP HEADER: DATE, GREETING & QUICK TOPIC SEARCH ==================== */}
      <header className="px-1 pt-0.5 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary dark:text-emerald-400">
            {todayFormatted}
          </p>
          <h1 className="text-xl sm:text-2xl font-serif font-black text-text-primary tracking-tight mt-0.5">
            {greetingLabel}, Kamruzzaman
          </h1>
        </div>

        {/* Top Quick Search Bar */}
        <div className="relative w-full sm:w-72 md:w-80 shrink-0">
          <Search className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={vocabSearch}
            onChange={(e) => setVocabSearch(e.target.value)}
            placeholder="Filter topics by English or Bangla..."
            className="w-full pl-8.5 pr-8 py-2 bg-white dark:bg-[#131E19] border border-border rounded-xl text-xs text-text-primary placeholder:text-text-secondary/70 focus:border-primary outline-hidden transition-colors shadow-2xs"
          />
          {vocabSearch && (
            <button
              onClick={() => setVocabSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Instant Top Search Results (Shown immediately at top while searching) */}
      {vocabSearch.trim() !== '' && (
        <section className="bg-white dark:bg-[#131E19] border border-primary/35 rounded-xl p-3 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-text-primary">
              Matching Topics ({filteredSections.length})
            </span>
            <button
              onClick={() => setVocabSearch('')}
              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
            >
              Clear Filter
            </button>
          </div>
          {filteredSections.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {filteredSections.map((sec) => {
                const title = sec.displayName || (sec.isBangla ? BANGLA_LABELS[sec.section] || sec.section : sec.section);
                return (
                  <button
                    key={sec.section}
                    onClick={() => onNavigate(`section-${sec.section}`)}
                    className="card-levitate text-left bg-[#F7F9F4] dark:bg-[#192721] hover:bg-white dark:hover:bg-[#1E2E27] border border-border hover:border-primary/45 p-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider block leading-none ${
                          sec.isBangla ? 'text-teal-700 dark:text-teal-400' : 'text-primary dark:text-emerald-400'
                        }`}
                      >
                        {sec.isBangla ? 'Bangla' : 'English'}
                      </span>
                      <span className={`text-[11px] font-bold text-text-primary truncate block mt-0.5 ${sec.isBangla ? 'bengali-text' : ''}`}>
                        {title}
                      </span>
                    </div>
                    <span className="text-xs font-black text-text-primary tabular-nums shrink-0">
                      {sec.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-text-secondary py-2">
              No vocabulary topics match &ldquo;{vocabSearch}&rdquo;.
            </p>
          )}
        </section>
      )}

      {/* ==================== PRIORITY 1: 3 CORE STAT TILES ==================== */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {/* Tile 1: Vocabulary Vault */}
        <div
          onClick={() => onNavigate('analytics')}
          className="card-levitate bg-white dark:bg-[#131E19] border border-border hover:border-primary/50 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-2xs cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            <span>Vocabulary Vault</span>
            <BookOpen className="w-3.5 h-3.5 text-primary dark:text-emerald-400 shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl sm:text-2xl font-black text-text-primary tabular-nums leading-none">
              {totalVocabTerms}
            </span>
            <span className="text-[11px] font-medium text-text-secondary tabular-nums">
              ({stats?.total_english || 0} EN · {stats?.total_bangla || 0} BN)
            </span>
          </div>
          <p className="text-[11px] text-primary dark:text-emerald-400 font-semibold mt-1 tabular-nums truncate">
            {stats?.overall_accuracy || 0}% avg exam accuracy ({stats?.total_exams || 0} tests)
          </p>
        </div>

        {/* Tile 2: PYQ Question Bank */}
        <div
          onClick={() => onNavigate('pyq-practice')}
          className="card-levitate bg-white dark:bg-[#131E19] border border-border hover:border-teal-500/50 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-2xs cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            <span>PYQ Question Bank</span>
            <Bookmark className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl sm:text-2xl font-black text-teal-700 dark:text-teal-300 tabular-nums leading-none">
              {pyqSummary.questions}
            </span>
            <span className="text-[11px] font-medium text-text-secondary tabular-nums">
              MCQs in {pyqSummary.sets} sets
            </span>
          </div>
          <p className="text-[11px] text-teal-700 dark:text-teal-400 font-semibold mt-1 tabular-nums truncate">
            {avgPyqScore}% avg score · {pyqSummary.bookmarks} bookmarked
          </p>
        </div>

        {/* Tile 3: Mistake Review Queue */}
        <div
          onClick={() => onNavigate(pyqSummary.mistakes > (stats?.mistake_count || 0) ? 'pyq-practice' : 'mistakes')}
          className="card-levitate bg-white dark:bg-[#131E19] border border-border hover:border-rose-400/60 dark:hover:border-rose-700 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-2xs cursor-pointer transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            <span>Mistake Review Queue</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums leading-none">
              {totalMistakesQueue}
            </span>
            <span className="text-[11px] font-medium text-text-secondary">
              items to master
            </span>
          </div>
          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1 tabular-nums truncate">
            {stats?.mistake_count || 0} Vocab · {pyqSummary.mistakes} PYQ mistakes
          </p>
        </div>
      </section>

      {/* ==================== PRIORITY 2: OVERALL & SUBJECT-WISE SYLLABUS & BOOK COMPLETION ==================== */}
      <section className="bg-white dark:bg-[#131E19] border border-border rounded-xl p-3 sm:p-3.5 shadow-2xs transition-colors space-y-2.5">
        <div
          onClick={() => onNavigate('study-progress')}
          className="cursor-pointer group space-y-2 pb-2 border-b border-border/70"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <div className="space-y-0.5">
              <h2 className="text-sm font-serif font-black text-text-primary tracking-tight flex items-center gap-1.5 group-hover:text-primary dark:group-hover:text-emerald-400 transition-colors">
                <CheckSquare className="w-3.5 h-3.5 text-primary dark:text-emerald-400 shrink-0" />
                <span>Overall &amp; Subject-wise Syllabus &amp; Book Completion</span>
              </h2>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-semibold text-text-secondary tabular-nums">
                <span className="text-text-primary">7 Subjects</span>
                <span>·</span>
                <span>{studyStats?.totalBooks || 0} Books</span>
                <span>·</span>
                <span>{studyStats?.totalTopics || 0} Topics</span>
                <span>·</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  {studyStats?.completedSubtopics || 0}/{studyStats?.totalSubtopics || 0} Subtopics
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-1 self-start sm:self-center shrink-0">
              <span className="text-lg sm:text-xl font-black text-primary dark:text-emerald-400 tabular-nums leading-none">
                {overallSyllabusPct}%
              </span>
              <span className="text-[11px] font-semibold text-text-secondary">Overall</span>
            </div>
          </div>

          {/* Overall Progress Bar */}
          <div className="w-full bg-[#E3E9DC] dark:bg-[#24352E] rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-primary dark:bg-emerald-500 rounded-full transition-all duration-700"
              style={{ width: `${overallSyllabusPct}%` }}
            />
          </div>
        </div>

        {/* Subject-Wise Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {studyStats && studyStats.subjectStats ? (
            Object.values(studyStats.subjectStats).map((s: any) => (
              <div
                key={s.id}
                onClick={() => onNavigate('study-progress')}
                className="bg-[#F7F9F4] dark:bg-[#192721] hover:bg-white dark:hover:bg-[#1E2E27] border border-border/80 hover:border-primary/50 p-2 rounded-xl transition-all cursor-pointer shadow-2xs card-levitate flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: s.color || '#1B5E43' }}
                    />
                    <span className="text-[11px] font-black text-primary dark:text-emerald-400 tabular-nums leading-none">
                      {s.percentage}%
                    </span>
                  </div>
                  <h4
                    className="font-bold text-text-primary text-[11px] leading-tight truncate group-hover:text-primary dark:group-hover:text-emerald-400 transition-colors"
                    title={s.name}
                  >
                    {s.name}
                  </h4>
                  <p className="text-[9.5px] text-text-secondary font-medium truncate mt-0.5 tabular-nums">
                    {s.bookCount} {s.bookCount === 1 ? 'Book' : 'Books'}
                  </p>
                </div>

                <div className="mt-1.5 space-y-1">
                  <div className="w-full bg-[#E3E9DC] dark:bg-[#24352E] rounded-full h-1 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${s.percentage}%`,
                        backgroundColor: s.color || '#1B5E43'
                      }}
                    />
                  </div>
                  <p className="text-[9px] text-text-secondary text-right font-medium tabular-nums leading-none">
                    {s.completedSubtopics}/{s.totalSubtopics}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-4 text-xs text-text-secondary">
              Loading preparation subjects...
            </div>
          )}
        </div>
      </section>

      {/* ==================== PRIORITY 3: PERFORMANCE ANALYTICS GRAPHS ==================== */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
        {/* Graph 1: Vocabulary Exam Progress */}
        <div
          onClick={() => onNavigate('analytics')}
          className="card-levitate bg-white dark:bg-[#131E19] border border-border rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between transition-colors hover:border-teal-400/50 cursor-pointer group select-none min-w-0 overflow-hidden"
          title="Click to view Vocabulary Exam Analytics"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-serif font-black text-text-primary tracking-tight flex items-center gap-2 min-w-0">
              <GraduationCap className="w-4 h-4 text-teal-700 dark:text-teal-400 group-hover:scale-110 transition-transform shrink-0" />
              <span className="truncate">Vocabulary Exam Progress</span>
            </h2>
            <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 shrink-0 tabular-nums">
              {stats?.overall_accuracy || 0}% Avg Acc
            </span>
          </div>

          <div className="h-44 mt-3 w-full min-w-0">
            {vocabChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={vocabChartData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="vocabGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F766E" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#6B8275" fontSize={9} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#6B8275" fontSize={9} tickLine={false} ticks={[0, 50, 100]} />
                  <Tooltip
                    formatter={(v: any, _name: any, item: any) => [
                      `${v}% Accuracy (${item.payload.score})`,
                      `Exam ${item.payload.examId} • ${item.payload.date}`
                    ]}
                    contentStyle={{
                      borderRadius: '10px',
                      fontSize: '11px',
                      backgroundColor: '#131E19',
                      border: '1px solid #25372F',
                      color: '#ECF3EE'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="accuracy"
                    stroke="#0F766E"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#vocabGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-center p-3 bg-[#F7F9F4] dark:bg-[#192721] rounded-xl border border-dashed border-border">
                <p className="text-xs text-text-secondary">Take vocabulary exams to track accuracy!</p>
              </div>
            )}
          </div>

          <div className="mt-2 pt-2 border-t border-border/60 flex items-center justify-between text-[10px] text-text-secondary">
            <span className="tabular-nums">{examHistory.length} exams recorded</span>
            <span className="font-semibold text-teal-700 dark:text-teal-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
              <span>Analytics</span>
              <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Graph 2: PYQ Exam Progress */}
        <div
          onClick={() => onNavigate('pyq-practice')}
          className="card-levitate bg-white dark:bg-[#131E19] border border-border rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between transition-colors hover:border-primary/40 cursor-pointer group select-none min-w-0 overflow-hidden"
          title="Click to open PYQ Practice & Model Sets"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-serif font-black text-text-primary tracking-tight flex items-center gap-2 min-w-0">
              <FileCheck2 className="w-4 h-4 text-primary dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
              <span className="truncate">PYQ Exam Progress</span>
            </h2>
            <span className="text-[11px] font-bold text-primary dark:text-emerald-300 shrink-0 tabular-nums">
              {avgPyqScore}% Avg Score
            </span>
          </div>

          <div className="h-44 mt-3 w-full min-w-0">
            {pyqChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={pyqChartData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pyqGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1B5E43" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#1B5E43" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#6B8275" fontSize={9} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#6B8275" fontSize={9} tickLine={false} ticks={[0, 50, 100]} />
                  <Tooltip
                    formatter={(v: any, _name: any, item: any) => [
                      `${v}% Score (${item.payload.marks})`,
                      `${item.payload.subject} • ${item.payload.title}`
                    ]}
                    contentStyle={{
                      borderRadius: '10px',
                      fontSize: '11px',
                      backgroundColor: '#131E19',
                      border: '1px solid #25372F',
                      color: '#ECF3EE'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="scorePct"
                    stroke="#1B5E43"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#pyqGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-center p-3 bg-[#F7F9F4] dark:bg-[#192721] rounded-xl border border-dashed border-border">
                <p className="text-xs text-text-secondary">Take PYQ model sets to plot your scores!</p>
              </div>
            )}
          </div>

          <div className="mt-2 pt-2 border-t border-border/60 flex items-center justify-between text-[10px] text-text-secondary">
            <span className="tabular-nums">{pyqHistory.length} PYQ exams completed</span>
            <span className="font-semibold text-primary dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
              <span>Practice</span>
              <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </section>

      {/* ==================== VOCABULARY VAULT EXPLORER (COMPACT) ==================== */}
      <section className="bg-white dark:bg-[#131E19] border border-border rounded-xl p-3 sm:p-3.5 shadow-2xs space-y-2.5 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/70">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-serif font-black text-text-primary tracking-tight flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-primary dark:text-emerald-400 shrink-0" />
              <span>Vocabulary Vault ({sections.length} Topics)</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-center">
            <button
              onClick={() => setVocabFilter('all')}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                vocabFilter === 'all'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'bg-[#F7F9F4] dark:bg-[#192721] text-text-secondary border border-border hover:border-primary/40'
              }`}
            >
              All ({sections.length})
            </button>
            <button
              onClick={() => setVocabFilter('english')}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                vocabFilter === 'english'
                  ? 'bg-primary text-white shadow-2xs'
                  : 'bg-[#F7F9F4] dark:bg-[#192721] text-text-secondary border border-border hover:border-primary/40'
              }`}
            >
              English ({englishSectionCount})
            </button>
            <button
              onClick={() => setVocabFilter('bangla')}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer tabular-nums ${
                vocabFilter === 'bangla'
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'bg-[#F7F9F4] dark:bg-[#192721] text-text-secondary border border-border hover:border-teal-500/40'
              }`}
            >
              Bangla ({banglaSectionCount})
            </button>
            <button
              onClick={() => setShowAddTopicModal(true)}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 hover:bg-primary text-primary hover:text-white border border-primary/30 transition-all cursor-pointer flex items-center gap-1"
              title="Add custom English or Bangla topic"
            >
              <Plus className="w-3 h-3" />
              <span>Add Topic</span>
            </button>
          </div>
        </div>

        {/* Sections Ultra-Compact Bento Grid */}
        {filteredSections.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {filteredSections.map((sec) => {
              const title = sec.displayName || (sec.isBangla ? BANGLA_LABELS[sec.section] || sec.section : sec.section);
              return (
                <div
                  key={sec.section}
                  onClick={() => onNavigate(`section-${sec.section}`)}
                  className="card-levitate bg-[#F7F9F4] dark:bg-[#192721] hover:bg-white dark:hover:bg-[#1E2E27] border border-border hover:border-primary/45 p-2.5 rounded-xl shadow-2xs cursor-pointer select-none flex flex-col justify-between relative group transition-colors"
                >
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 z-10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTopic({ id: sec.section, label: title, isBangla: sec.isBangla });
                      }}
                      className="p-1 rounded-md text-slate-400 hover:text-primary hover:bg-primary/10 transition-all cursor-pointer"
                      title={sec.isBangla ? `নাম পরিবর্তন করুন: ${title}` : `Rename topic ${title}`}
                      aria-label={sec.isBangla ? `নাম পরিবর্তন করুন: ${title}` : `Rename topic ${title}`}
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteTopic(e, sec.isBangla, sec.section, title, sec.count)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                      title={`Delete topic ${title}`}
                      aria-label={`Delete topic ${title}`}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>

                  <div className="pr-11">
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider block leading-none ${
                        sec.isBangla
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-primary dark:text-emerald-400'
                      }`}
                    >
                      {sec.isBangla ? 'Bangla' : 'English'}
                    </span>
                    <h4
                      className={`text-[11px] font-extrabold text-text-primary mt-1 leading-snug truncate ${
                        sec.isBangla ? 'bengali-text font-bold' : ''
                      }`}
                      title={title}
                    >
                      {title}
                    </h4>
                  </div>

                  <div className="border-t border-border/60 pt-1.5 flex items-baseline justify-between gap-1.5 mt-1.5">
                    <div>
                      <span className="text-sm font-black text-text-primary tabular-nums leading-none">
                        {sec.count}
                      </span>
                      <span className="text-[9px] text-text-secondary font-semibold ml-1 uppercase">
                        Terms
                      </span>
                    </div>
                    <span className="text-[9px] text-text-secondary/80 font-medium font-mono truncate">
                      {sec.lastUpdated}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-text-secondary bg-[#F7F9F4] dark:bg-[#192721] rounded-xl border border-dashed border-border">
            No vocabulary topics match &ldquo;{vocabSearch}&rdquo;.
          </div>
        )}
      </section>

      <ManageVocabTopicModal
        isOpen={showAddTopicModal || Boolean(editingTopic)}
        initialIsBangla={vocabFilter === 'bangla'}
        editingTopic={editingTopic}
        onClose={() => {
          setShowAddTopicModal(false);
          setEditingTopic(null);
        }}
        onCreated={() => fetchDashboardData()}
        onUpdated={() => fetchDashboardData()}
        showToast={showToast || (() => {})}
      />
    </div>
  );
}
