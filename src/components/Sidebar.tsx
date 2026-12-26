import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  LayoutDashboard,
  Brain,
  GraduationCap,
  TrendingUp,
  ChevronDown,
  ChevronRight,
  Globe,
  Settings,
  Flame,
  FileText,
  Edit2,
  Trash2,
  CheckSquare,
  Download,
  Upload,
  Database,
  AlertCircle,
  ScrollText,
  FileCheck2,
  Plus
} from 'lucide-react';
import api from '../api';
import { pyqStorage } from '../services/pyqStorage';
import { backupTracker, BACKUP_META_EVENT } from '../services/backupTracker';
import { downloadFullAppBackup } from '../services/backupActions';
import { VOCAB_TOPICS_UPDATED_EVENT } from '../data/defaultSeedData';
import { VocabTopicMeta } from '../types';
import ManageVocabTopicModal from './ManageVocabTopicModal';
import peyasPortrait from '../assets/images/peyas_portrait_new_1783015892651.jpg';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  streak: number;
  onTriggerPdfExport: () => void;
  fetchingPdfData: boolean;
  onClearAllData: () => void;
  onBackupImported: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
  onOpenStudyStreak?: () => void;
}

export default function Sidebar({
  currentView,
  onNavigate,
  streak,
  onTriggerPdfExport,
  fetchingPdfData,
  onClearAllData,
  onBackupImported,
  showToast,
  onOpenStudyStreak
}: SidebarProps) {
  const [englishOpen, setEnglishOpen] = useState(true);
  const [banglaOpen, setBanglaOpen] = useState(true);
  const [vocabTopics, setVocabTopics] = useState<VocabTopicMeta[]>([]);
  const [showAddTopicModal, setShowAddTopicModal] = useState(false);
  const [addTopicIsBangla, setAddTopicIsBangla] = useState(false);
  const [editingTopic, setEditingTopic] = useState<{ id: string; label: string; isBangla: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadVocabTopics = async () => {
    try {
      const list = await api.getVocabTopics();
      setVocabTopics(list);
    } catch (err) {
      console.error('Failed to load vocab topics:', err);
    }
  };

  useEffect(() => {
    loadVocabTopics();
    const handler = () => loadVocabTopics();
    window.addEventListener(VOCAB_TOPICS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(VOCAB_TOPICS_UPDATED_EVENT, handler);
  }, []);

  const [importingFile, setImportingFile] = useState<any | null>(null);
  const [importStats, setImportStats] = useState<{
    english: number;
    bangla: number;
    exams: number;
    mistakes: number;
    studySubjects: number;
    studyTopics: number;
    studyCompleted: number;
    studyResources: number;
    dailyCheckins: number;
    dailyTargets: number;
    syllabuses?: number;
    pyqSubjects?: number;
    pyqSets?: number;
    pyqQuestions?: number;
    pyqBookmarks?: number;
  } | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [loadingImport, setLoadingImport] = useState(false);
  const [backupOverdue, setBackupOverdue] = useState(() => backupTracker.getStatus().is_overdue);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'forest');
    const syncBackupMeta = () => setBackupOverdue(backupTracker.getStatus().is_overdue);
    window.addEventListener(BACKUP_META_EVENT, syncBackupMeta);
    return () => window.removeEventListener(BACKUP_META_EVENT, syncBackupMeta);
  }, []);

  // Trigger JSON download with complete IndexedDB backup (App data + PYQ practice bank)
  const handleExport = async () => {
    try {
      showToast('Preparing complete JSON backup from IndexedDB (including PYQ Practice & all sections)...', 'success');
      await downloadFullAppBackup();
      showToast('Exported complete JSON backup from IndexedDB!', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to export IndexedDB backup.', 'error');
    }
  };

  // Helper to count subtopics recursively
  const countSubtopicsRecursive = (subtopics: any[]): { total: number; completed: number } => {
    let total = 0;
    let completed = 0;
    if (!Array.isArray(subtopics)) return { total, completed };
    for (const st of subtopics) {
      if (Array.isArray(st.subtopics) && st.subtopics.length > 0) {
        const childStats = countSubtopicsRecursive(st.subtopics);
        total += childStats.total;
        completed += childStats.completed;
      } else {
        total += 1;
        if (st.completed) completed += 1;
      }
    }
    return { total, completed };
  };

  // Trigger file selection
  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Process selected file
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.app !== 'Ultimate Job Prep') {
          showToast('Invalid backup file. Must be an Ultimate Job Prep backup.', 'error');
          return;
        }

        const data = json.data || {};

        const customTopics: VocabTopicMeta[] = Array.isArray(data.custom_vocab_topics) ? data.custom_vocab_topics : [];
        const customEntries: Record<string, any[]> =
          data.custom_vocab_entries && typeof data.custom_vocab_entries === 'object' ? data.custom_vocab_entries : {};
        const customEnglishCount = customTopics
          .filter(t => !t.isBangla)
          .reduce((sum, t) => sum + (Array.isArray(customEntries[t.id]) ? customEntries[t.id].length : 0), 0);
        const customBanglaCount = customTopics
          .filter(t => t.isBangla)
          .reduce((sum, t) => sum + (Array.isArray(customEntries[t.id]) ? customEntries[t.id].length : 0), 0);

        const englishCount = (
          (data.root_words?.length || 0) +
          (data.general_words?.length || 0) +
          (data.word_smart_1?.length || 0) +
          (data.word_smart_2?.length || 0) +
          (data.bank_vocab?.length || 0) +
          (data.news_vocab?.length || 0) +
          (data.one_word_substitution?.length || 0) +
          (data.phrases_idioms?.length || 0) +
          (data.numbers?.length || 0) +
          (data.gender?.length || 0) +
          customEnglishCount
        );

        const banglaCount = (
          (data.bakko_sankochan?.length || 0) +
          (data.bagdhara?.length || 0) +
          (data.samartha_shabd?.length || 0) +
          (data.biporit_shabd?.length || 0) +
          (data.poribhasha?.length || 0) +
          (data.shobdartha?.length || 0) +
          (data.shobdjor?.length || 0) +
          (data.probad_probochon?.length || 0) +
          customBanglaCount
        );

        const examCount = data.exam_history?.length || 0;
        const mistakeCount = data.mistake_bank?.length || 0;
        const studySubjectsList = data.study_progress || [];
        const studyResourcesCount = data.study_resources?.length || 0;
        const checkinsCount = data.daily_checkins?.length || 0;
        const targetsCount = data.daily_targets?.length || 0;

        let totalStudyTopics = 0;
        let completedStudyTopics = 0;
        if (Array.isArray(studySubjectsList)) {
          studySubjectsList.forEach((subject: any) => {
            const books = subject.books || [];
            books.forEach((book: any) => {
              const topics = book.topics || [];
              topics.forEach((topic: any) => {
                const subtopics = topic.subtopics || [];
                if (subtopics.length > 0) {
                  const sStats = countSubtopicsRecursive(subtopics);
                  totalStudyTopics += sStats.total;
                  completedStudyTopics += sStats.completed;
                } else {
                  totalStudyTopics += 1;
                  if (topic.completed) completedStudyTopics += 1;
                }
              });
            });
          });
        }

        // Check for PYQ practice data
        const pyqBackup = data.pyq_practice || (data.pyq_subjects ? { subjects: data.pyq_subjects, history: data.pyq_history || [] } : null);
        let pyqSubjectsCount = 0;
        let pyqSetsCount = 0;
        let pyqQuestionsCount = 0;

        if (pyqBackup?.subjects && Array.isArray(pyqBackup.subjects)) {
          pyqSubjectsCount = pyqBackup.subjects.length;
          pyqBackup.subjects.forEach((subj: any) => {
            (subj.topics || []).forEach((top: any) => {
              (top.modelSets || []).forEach((set: any) => {
                pyqSetsCount++;
                pyqQuestionsCount += (set.questions || []).length;
              });
            });
          });
        }

        setImportingFile(json);
        setImportStats({
          english: englishCount,
          bangla: banglaCount,
          exams: examCount,
          mistakes: mistakeCount,
          studySubjects: Array.isArray(studySubjectsList) ? studySubjectsList.length : 0,
          studyTopics: totalStudyTopics,
          studyCompleted: completedStudyTopics,
          studyResources: studyResourcesCount,
          dailyCheckins: checkinsCount,
          dailyTargets: targetsCount,
          syllabuses: data.syllabuses?.length || 0,
          pyqSubjects: pyqSubjectsCount,
          pyqSets: pyqSetsCount,
          pyqQuestions: pyqQuestionsCount,
          pyqBookmarks: pyqBackup?.bookmarks?.length || 0
        });
        setShowImportModal(true);
      } catch (err) {
        showToast('Failed to parse backup JSON file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = async (mergeOption: 'replace' | 'merge') => {
    if (!importingFile) return;
    setLoadingImport(true);
    try {
      const res = await api.importBackup(importingFile, mergeOption);
      
      // Also restore PYQ Practice IndexedDB data if present in the backup
      const data = importingFile.data || {};
      const pyqBackup = data.pyq_practice || (data.pyq_subjects ? { subjects: data.pyq_subjects, history: data.pyq_history || [] } : null);
      if (pyqBackup) {
        try {
          await pyqStorage.importPYQData(pyqBackup, mergeOption);
        } catch (pyqErr) {
          console.error('Failed to import PYQ data from backup:', pyqErr);
        }
      }

      if (res.success) {
        showToast(
          mergeOption === 'replace'
            ? 'Full database & PYQ practice restore completed successfully!'
            : 'Database & PYQ practice merge completed successfully!',
          'success'
        );
        setShowImportModal(false);
        setImportingFile(null);
        onBackupImported();
      } else {
        showToast(res.message || 'Import failed.', 'error');
      }
    } catch (e: any) {
      showToast(e.message || 'Import failed.', 'error');
    } finally {
      setLoadingImport(false);
    }
  };

  const englishSections = vocabTopics.filter(t => !t.isBangla);
  const banglaSections = vocabTopics.filter(t => t.isBangla);

  const handleOpenAddTopic = (isBangla: boolean) => {
    setAddTopicIsBangla(isBangla);
    setShowAddTopicModal(true);
  };

  const handleDeleteTopic = async (e: React.MouseEvent, topic: VocabTopicMeta) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      topic.isBangla
        ? `"${topic.label}" টপিকটি এবং এর সব শব্দ মুছে ফেলতে চান?`
        : `Delete topic "${topic.label}" and all entries inside it?`
    );
    if (!confirmed) return;

    try {
      await api.deleteVocabTopic(topic.id);
      showToast(
        topic.isBangla ? `"${topic.label}" টপিকটি মুছে ফেলা হয়েছে।` : `Topic "${topic.label}" deleted.`,
        'success'
      );
      if (currentView === `section-${topic.id}`) {
        onNavigate('dashboard');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete topic.', 'error');
    }
  };

  const handleSectionClick = (sectionId: string) => {
    onNavigate(`section-${sectionId}`);
  };

  const activeClass = (id: string) => {
    return currentView === id
      ? 'bg-primary/12 text-primary ring-1 ring-primary/20 font-semibold dark:bg-emerald-900/35 dark:text-emerald-300 dark:ring-emerald-700/40'
      : 'text-text-secondary hover:bg-secondary/70 hover:text-text-primary dark:hover:bg-[#192721]';
  };

  return (
    <>
      <aside id="app-sidebar" className="w-56 max-w-[85vw] bg-[#FAFBF8] dark:bg-[#131E19] border-r border-border md:border-r-0 h-full md:h-[calc(100dvh-48px)] overflow-y-auto md:sticky md:top-12 select-none flex flex-col justify-between shrink-0">
        <div className="p-3 space-y-3.5">
          {/* User Profile Card */}
          <div className="flex items-center gap-2.5 p-2.5 bg-secondary/75 dark:bg-[#192721] border border-border/90 rounded-2xl shadow-2xs">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-primary/25 shrink-0 shadow-2xs">
              <img src={peyasPortrait} alt="Kamruzzaman Peyas" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs font-black text-text-primary truncate leading-tight">
                Kamruzzaman Peyas
              </h3>
              <p className="text-[9px] text-text-secondary font-medium truncate mt-0.5">
                BSc. in Textile Engineering
              </p>
              <span className="inline-block text-[8px] font-bold text-primary dark:text-emerald-400 uppercase tracking-wider mt-0.5">
                BCS & Bank Aspirant
              </span>
            </div>
          </div>

          {/* Interactive Streak Indicator */}
          <button
            id="sidebar-streak-btn"
            onClick={() => {
              if (onOpenStudyStreak) {
                onOpenStudyStreak();
              } else {
                onNavigate('dashboard');
              }
            }}
            className="w-full text-left flex items-center justify-between bg-amber-50/80 hover:bg-amber-100/90 border border-amber-200/70 p-2 rounded-xl transition-all cursor-pointer shadow-2xs group"
            title="View Daily Check-in & Study Streak"
          >
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0 group-hover:scale-110 transition-transform" />
              <div>
                <p className="text-[9px] text-amber-800 font-bold uppercase tracking-wider leading-none">Daily Streak</p>
                <p className="text-xs font-black text-amber-900 mt-0.5">{streak} {streak === 1 ? 'Day' : 'Days'} 🔥</p>
              </div>
            </div>
            <span className="text-[9px] bg-amber-200/80 text-amber-900 border border-amber-300 font-bold px-1.5 py-0.5 rounded shadow-2xs group-hover:bg-amber-500 group-hover:text-white transition-colors">
              Streak
            </span>
          </button>

          {/* Core Navigation */}
          <div className="space-y-0.5">
            <button
              onClick={() => onNavigate('dashboard')}
              className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all text-xs ${activeClass('dashboard')}`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            
            <button
              onClick={() => onNavigate('study-progress')}
              className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all text-xs ${activeClass('study-progress')}`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Study progress</span>
            </button>

            <button
              id="sidebar-syllabus-btn"
              onClick={() => onNavigate('syllabus')}
              className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all text-xs ${activeClass('syllabus')}`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              <span>Syllabus</span>
            </button>

            <button
              onClick={() => onNavigate('flashcards')}
              className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all text-xs ${activeClass('flashcards')}`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span>Flashcard Mode</span>
            </button>

            <button
              onClick={() => onNavigate('exam')}
              className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all text-xs ${activeClass('exam')}`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Exam Mode</span>
            </button>

            <button
              id="sidebar-pyq-practice-btn"
              onClick={() => onNavigate('pyq-practice')}
              className={`w-full text-left flex items-center justify-between px-2.5 py-2 rounded-xl transition-all text-xs group ${activeClass('pyq-practice')}`}
            >
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="w-3.5 h-3.5 text-primary dark:text-emerald-400 group-hover:scale-110 transition-transform" />
                <span>PYQ Practice</span>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-emerald-900/60 dark:text-emerald-300">
                MCQ
              </span>
            </button>

            <button
              onClick={onTriggerPdfExport}
              disabled={fetchingPdfData}
              className="w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-all text-xs text-text-secondary hover:bg-slate-50 hover:text-text-primary font-medium disabled:opacity-50"
            >
              {fetchingPdfData ? (
                <div className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span>PDF Export</span>
            </button>
          </div>

          <hr className="border-border" />

          {/* English Section Header */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 py-1">
              <button
                onClick={() => setEnglishOpen(!englishOpen)}
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-text-secondary hover:text-text-primary cursor-pointer"
              >
                {englishOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                <span>English Vocab</span>
              </button>
              <button
                onClick={() => handleOpenAddTopic(false)}
                className="p-0.5 rounded-md text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                title="Add English Vocab topic"
                aria-label="Add English Vocab topic"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {englishOpen && (
              <div className="pl-1.5 space-y-0.5 border-l border-slate-100 ml-2">
                {englishSections.map((sec) => (
                  <div key={sec.id} className="group flex items-center gap-0.5">
                    <button
                      onClick={() => handleSectionClick(sec.id)}
                      className={`flex-1 min-w-0 truncate text-left px-2 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${activeClass(`section-${sec.id}`)}`}
                      title={sec.label}
                    >
                      {sec.label}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTopic({ id: sec.id, label: sec.label, isBangla: sec.isBangla });
                      }}
                      className="p-1 rounded-md text-slate-400 hover:text-primary hover:bg-primary/10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0 cursor-pointer"
                      title={`Rename ${sec.label}`}
                      aria-label={`Rename ${sec.label}`}
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteTopic(e, sec)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0 cursor-pointer"
                      title={`Delete ${sec.label}`}
                      aria-label={`Delete ${sec.label}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bangla Section Header */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 py-1">
              <button
                onClick={() => setBanglaOpen(!banglaOpen)}
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-text-secondary hover:text-text-primary cursor-pointer"
              >
                {banglaOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                <span>Bangla Vocab</span>
              </button>
              <button
                onClick={() => handleOpenAddTopic(true)}
                className="p-0.5 rounded-md text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                title="Add Bangla Vocab topic"
                aria-label="Add Bangla Vocab topic"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {banglaOpen && (
              <div className="pl-1.5 space-y-0.5 border-l border-slate-100 ml-2">
                {banglaSections.map((sec) => (
                  <div key={sec.id} className="group flex items-center gap-0.5">
                    <button
                      onClick={() => handleSectionClick(sec.id)}
                      className={`flex-1 min-w-0 truncate text-left px-2 py-1.5 rounded-lg text-xs transition-all bengali-text cursor-pointer ${activeClass(`section-${sec.id}`)}`}
                      title={sec.label}
                    >
                      {sec.label}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTopic({ id: sec.id, label: sec.label, isBangla: sec.isBangla });
                      }}
                      className="p-1 rounded-md text-slate-400 hover:text-primary hover:bg-primary/10 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0 cursor-pointer"
                      title={`নাম পরিবর্তন করুন: ${sec.label}`}
                      aria-label={`নাম পরিবর্তন করুন: ${sec.label}`}
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteTopic(e, sec)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all shrink-0 cursor-pointer"
                      title={`Delete ${sec.label}`}
                      aria-label={`Delete ${sec.label}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Action Utilities: Backup, Import & Clear */}
        <div className="p-3 space-y-2 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={handleExport}
              className={`relative btn-pill px-2 py-1.5 text-xs font-semibold flex items-center justify-center gap-1 border transition-colors ${
                backupOverdue
                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
              title={
                backupOverdue
                  ? 'Backup Recommended: You have unsaved changes since your last backup!'
                  : 'Download full JSON backup of your study logs'
              }
            >
              <Download className={`w-3 h-3 shrink-0 ${backupOverdue ? 'text-amber-600' : 'text-slate-600'}`} />
              <span>Backup</span>
              {backupOverdue && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
              )}
            </button>

            <button
              onClick={handleImportClick}
              className="btn-pill bg-primary text-white hover:bg-primary-light px-2 py-1.5 text-xs font-semibold flex items-center justify-center gap-1 shadow-xs"
              title="Import and restore study logs from JSON backup"
            >
              <Upload className="w-3 h-3 shrink-0" />
              <span>Import</span>
            </button>
          </div>

          <button
            onClick={onClearAllData}
            className="w-full text-center flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl transition-all text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 border border-rose-100/50 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove All Data</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json"
            className="hidden"
          />
        </div>
      </aside>

      {/* Backup Import Modal */}
      {showImportModal && importStats && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center z-50 p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-xl p-4 sm:p-6 shadow-2xl border border-slate-100 animate-fade-up max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center gap-3 text-primary mb-4">
              <Database className="w-6 h-6 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-bold text-slate-800">Import Complete Backup Preview</h3>
                <p className="text-xs text-text-secondary">Full application data detected</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 p-3.5 sm:p-4 rounded-2xl space-y-3 mb-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-slate-700 font-bold text-xs uppercase tracking-wider">Verified App Data in Backup:</p>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                  ✓ Full Application Data
                </span>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
                <div className="bg-white border border-slate-200/60 p-2.5 rounded-xl shadow-2xs">
                  <span className="block text-lg font-extrabold text-primary">{importStats.english}</span>
                  <span className="text-[10px] text-text-secondary font-semibold uppercase">English Words</span>
                </div>
                <div className="bg-white border border-slate-200/60 p-2.5 rounded-xl shadow-2xs">
                  <span className="block text-lg font-extrabold text-teal-600">{importStats.bangla}</span>
                  <span className="text-[10px] text-text-secondary font-semibold uppercase">Bangla Words</span>
                </div>
                <div className="bg-white border border-slate-200/60 p-2.5 rounded-xl shadow-2xs">
                  <span className="block text-lg font-extrabold text-rose-600">{importStats.mistakes}</span>
                  <span className="text-[10px] text-text-secondary font-semibold uppercase">Mistake Bank</span>
                </div>
                <div className="bg-white border border-slate-200/60 p-2.5 rounded-xl shadow-2xs">
                  <span className="block text-lg font-extrabold text-primary tabular-nums">
                    {importStats.studyCompleted}/{importStats.studyTopics}
                  </span>
                  <span className="text-[10px] text-text-secondary font-semibold uppercase">
                    Study Progress ({importStats.studySubjects} Subjects)
                  </span>
                </div>
                <div className="bg-white border border-slate-200/60 p-2.5 rounded-xl shadow-2xs">
                  <span className="block text-lg font-extrabold text-emerald-700 tabular-nums">{importStats.studyResources}</span>
                  <span className="text-[10px] text-text-secondary font-semibold uppercase">Study Resources</span>
                </div>
                <div className="bg-white border border-slate-200/60 p-2.5 rounded-xl shadow-2xs">
                  <span className="block text-lg font-extrabold text-amber-500 tabular-nums">{importStats.exams}</span>
                  <span className="text-[10px] text-text-secondary font-semibold uppercase">Exam Logs</span>
                </div>
                {((importStats.pyqQuestions ?? 0) > 0 || (importStats.pyqSets ?? 0) > 0) && (
                  <div className="bg-white border border-emerald-200/80 p-2.5 rounded-xl shadow-2xs col-span-2 sm:col-span-3 bg-emerald-50/40">
                    <span className="block text-base sm:text-lg font-extrabold text-primary tabular-nums">
                      {importStats.pyqQuestions} Questions ({importStats.pyqSets} Sets • {importStats.pyqSubjects} Subjects)
                    </span>
                    <span className="text-[10px] text-emerald-900 font-semibold uppercase tracking-wider">
                      PYQ Practice Bank (IndexedDB)
                    </span>
                  </div>
                )}
              </div>

              {(importStats.dailyCheckins > 0 || importStats.dailyTargets > 0 || (importStats.pyqBookmarks ?? 0) > 0) && (
                <div className="bg-white border border-slate-200/60 px-3 py-2 rounded-xl text-xs flex flex-wrap justify-between items-center gap-2 text-slate-600">
                  <span className="font-medium">Activity &amp; Bookmarks:</span>
                  <span className="font-bold text-slate-800">
                    {importStats.dailyCheckins} Check-ins • {importStats.dailyTargets} Targets • {importStats.pyqBookmarks || 0} Bookmarks
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-rose-50 border border-rose-100/50 text-rose-800 rounded-2xl text-xs flex gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <div>
                  <span className="font-bold block mb-0.5">Warning for Replace All (Full Restore)</span>
                  If you choose "Replace All", current vocabulary, study checklist progress, mistake bank records, and exams will be replaced with this backup file.
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  disabled={loadingImport}
                  onClick={() => handleConfirmImport('merge')}
                  className="btn-pill bg-slate-100 hover:bg-slate-200 text-slate-800 w-full py-3 text-xs font-bold transition-all cursor-pointer"
                >
                  {loadingImport ? 'Processing...' : 'Merge with current database (Keep Existing + Add New)'}
                </button>

                <button
                  disabled={loadingImport}
                  onClick={() => handleConfirmImport('replace')}
                  className="btn-pill bg-rose-600 hover:bg-rose-700 text-white w-full py-3 text-xs font-bold shadow-lg shadow-rose-600/15 transition-all cursor-pointer"
                >
                  {loadingImport ? 'Processing...' : 'Replace All (Full Application Restore)'}
                </button>

                <button
                  disabled={loadingImport}
                  onClick={() => {
                    setShowImportModal(false);
                    setImportingFile(null);
                  }}
                  className="btn-pill border border-slate-200 hover:bg-slate-50 text-slate-500 w-full py-2.5 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ManageVocabTopicModal
        isOpen={showAddTopicModal || Boolean(editingTopic)}
        initialIsBangla={addTopicIsBangla}
        editingTopic={editingTopic}
        onClose={() => {
          setShowAddTopicModal(false);
          setEditingTopic(null);
        }}
        onCreated={(topic) => {
          onNavigate(`section-${topic.id}`);
        }}
        showToast={showToast}
      />
    </>
  );
}
