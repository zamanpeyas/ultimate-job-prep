import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  GraduationCap,
  Clock,
  HelpCircle,
  Award,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  Home,
  TrendingUp,
  Printer,
  CheckCircle2,
  XCircle,
  FileCheck2,
  RotateCcw,
  Percent,
  AlertTriangle
} from 'lucide-react';
import api from '../api';
import { ExamHistory, VocabTopicMeta } from '../types';
import { VOCAB_TOPICS_UPDATED_EVENT } from '../data/defaultSeedData';
import ProgressAnalytics from './ProgressAnalytics';
import MistakeBank from './MistakeBank';
import TopicBreakdownChart, { TopicStatItem } from '../components/TopicBreakdownChart';

interface ExamSessionProps {
  initialTab?: 'exam' | 'analytics' | 'mistakes';
  onBack: () => void;
  onNavigateToHistory?: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
  onRefreshStreak?: () => void;
}

interface Question {
  entry_id: number;
  entry_table: string;
  section_name: string;
  question_text: string;
  options: string[];
  correct_answer: string;
  selected_answer?: string;
}

export default function ExamSession({
  initialTab = 'exam',
  onBack,
  onNavigateToHistory,
  showToast,
  onRefreshStreak
}: ExamSessionProps) {
  const [activeTab, setActiveTab] = useState<'exam' | 'analytics' | 'mistakes'>(initialTab);
  const [step, setStep] = useState<'setup' | 'exam' | 'result'>('setup');
  
  // Setup States
  const [availableCounts, setAvailableCounts] = useState<Record<string, number>>({});
  const [selectedTopics, setSelectedTopics] = useState<Record<string, boolean>>({});
  const [topicQuestions, setTopicQuestions] = useState<Record<string, number>>({});
  const [duration, setDuration] = useState(45); // Default 45 minutes
  const [negativeMarkRate, setNegativeMarkRate] = useState<number>(0); // 0, 0.25, 0.50

  // Active Test States
  const [questions, setQuestions] = useState<Question[]>([]);
  const [timeRemaining, setTimeRemaining] = useState(0); // in seconds
  const [timeLimitSec, setTimeLimitSec] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const warningShownRef = useRef<boolean>(false);

  // Result States
  const [submittedResult, setSubmittedResult] = useState<ExamHistory | null>(null);

  const [vocabTopics, setVocabTopics] = useState<VocabTopicMeta[]>([]);

  const sectionsConfig: { id: string; label: string; isBangla: boolean; isMistakeBank?: boolean }[] = useMemo(
    () => [
      { id: 'mistake-bank', label: 'Mistake Bank (Saved Wrong Answers)', isBangla: false, isMistakeBank: true },
      ...vocabTopics.map(t => ({
        id: t.id,
        label: t.isBangla ? `বাংলা: ${t.label}` : `English: ${t.label}`,
        isBangla: t.isBangla
      }))
    ],
    [vocabTopics]
  );

  // Sync tab when navigated via prop
  useEffect(() => {
    setActiveTab(initialTab);
    setStep('setup');
  }, [initialTab]);

  // Fetch counts for vocabulary sections + Mistake Bank
  const fetchMetadata = async (preserveSelection = false) => {
    try {
      const [topicList, overview, mistakesList] = await Promise.all([
        api.getVocabTopics(),
        api.getSectionsOverview(),
        api.getMistakes()
      ]);

      setVocabTopics(topicList);

      const counts: Record<string, number> = {
        'mistake-bank': mistakesList.length
      };
      const selects: Record<string, boolean> = {
        'mistake-bank': false
      };
      const questionsMap: Record<string, number> = {
        'mistake-bank': mistakesList.length > 0 ? Math.min(mistakesList.length, 10) : 0
      };

      for (const item of overview) {
        counts[item.section] = item.count;
        const valid = item.count >= 4;
        selects[item.section] = valid;
        questionsMap[item.section] = valid ? Math.min(item.count, 10) : 0;
      }

      setAvailableCounts(counts);

      if (!preserveSelection) {
        setSelectedTopics(selects);
        setTopicQuestions(questionsMap);
      } else {
        setSelectedTopics(prev => {
          const next = { ...prev };
          for (const key of Object.keys(counts)) {
            const minReq = key === 'mistake-bank' ? 1 : 4;
            if ((counts[key] || 0) < minReq) {
              next[key] = false;
            }
          }
          return next;
        });
        setTopicQuestions(prev => {
          const next = { ...prev };
          for (const key of Object.keys(counts)) {
            const avail = counts[key] || 0;
            const maxAllowed = avail;
            if (avail === 0) {
              next[key] = 0;
            } else if (!next[key] || next[key] > maxAllowed) {
              next[key] = Math.min(maxAllowed, 10);
            }
          }
          return next;
        });
      }
    } catch (e) {
      showToast('Failed to retrieve sections details.', 'error');
    }
  };

  useEffect(() => {
    fetchMetadata(false);
    const handler = () => fetchMetadata(true);
    window.addEventListener(VOCAB_TOPICS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(VOCAB_TOPICS_UPDATED_EVENT, handler);
  }, []);

  // Keep Mistake Bank & topic counts fresh when switching back to Take Exam setup
  useEffect(() => {
    if (step === 'setup' && activeTab === 'exam') {
      fetchMetadata(true);
    }
  }, [activeTab, step]);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const totalQuestionsRequested = Object.entries(selectedTopics)
    .filter(([_, selected]) => selected)
    .reduce((sum, [sec, _]) => sum + (topicQuestions[sec] || 0), 0);

  const handleTopicCheck = (id: string) => {
    const minRequired = id === 'mistake-bank' ? 1 : 4;
    const avail = availableCounts[id] || 0;
    if (avail < minRequired) return;

    const toggled = !selectedTopics[id];
    setSelectedTopics(prev => ({ ...prev, [id]: toggled }));
    if (toggled && (topicQuestions[id] || 0) === 0) {
      setTopicQuestions(prev => ({ ...prev, [id]: Math.min(avail, 10) }));
    }
  };

  const handleToggleAllTopics = (mode: 'all' | 'none') => {
    const nextSelected: Record<string, boolean> = {};
    const nextCounts: Record<string, number> = { ...topicQuestions };

    for (const sec of sectionsConfig) {
      const minRequired = sec.isMistakeBank ? 1 : 4;
      const avail = availableCounts[sec.id] || 0;
      const canSelect = avail >= minRequired;
      if (mode === 'all' && canSelect) {
        nextSelected[sec.id] = true;
        if (!nextCounts[sec.id] || nextCounts[sec.id] <= 0) {
          nextCounts[sec.id] = Math.min(avail, 10);
        } else if (nextCounts[sec.id] > avail) {
          nextCounts[sec.id] = avail;
        }
      } else {
        nextSelected[sec.id] = false;
      }
    }

    setSelectedTopics(nextSelected);
    if (mode === 'all') {
      setTopicQuestions(nextCounts);
    }
  };

  const handleSliderChange = (id: string, val: number) => {
    setTopicQuestions(prev => ({ ...prev, [id]: val }));
  };

  const startCountdownTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    warningShownRef.current = false;
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          autoSubmit();
          return 0;
        }

        if (prev === 31 && !warningShownRef.current) {
          warningShownRef.current = true;
          showToast('30 Seconds remaining! Submitting exam automatically soon.', 'warning');
        }

        return prev - 1;
      });
    }, 1000);
  };

  // Launch Mixed / Custom Vocabulary + Mistake Bank Exam
  const startExam = async () => {
    const config: Record<string, number> = {};
    for (const [id, selected] of Object.entries(selectedTopics)) {
      if (selected && (topicQuestions[id] || 0) > 0) {
        config[id] = topicQuestions[id];
      }
    }

    if (Object.keys(config).length === 0) {
      showToast('Please select at least one section with at least 1 question.', 'warning');
      return;
    }

    try {
      const res = await api.generateExam(config);
      if (res.questions.length === 0) {
        showToast('No questions could be generated. Add more terms first.', 'warning');
        return;
      }

      setQuestions(res.questions);
      setTimeRemaining(duration * 60);
      setTimeLimitSec(duration * 60);
      setAnsweredCount(0);
      setStep('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      startCountdownTimer();
    } catch (e: any) {
      showToast(e.message || 'Failed to assemble MCQ test paper.', 'error');
    }
  };

  // Launch Standalone Mistake Bank Exam (Selective or All Questions)
  const handleStartMistakeExam = async (count: number) => {
    try {
      const res = await api.generateMistakeExam(count);
      if (res.questions.length === 0) {
        showToast('No unmastered questions found in Mistake Bank.', 'warning');
        return;
      }

      const examDurationMins = Math.max(5, Math.min(60, res.questions.length));
      setSelectedTopics(prev => {
        const reset: Record<string, boolean> = {};
        for (const key of Object.keys(prev)) reset[key] = false;
        reset['mistake-bank'] = true;
        return reset;
      });
      setTopicQuestions(prev => ({ ...prev, 'mistake-bank': res.questions.length }));
      setQuestions(res.questions);
      setTimeRemaining(examDurationMins * 60);
      setTimeLimitSec(examDurationMins * 60);
      setAnsweredCount(0);
      setActiveTab('exam');
      setStep('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      startCountdownTimer();
    } catch (e: any) {
      showToast(e.message || 'Failed to start Mistake Bank exam.', 'error');
    }
  };

  const handleSelectAnswer = (qIndex: number, option: string) => {
    const updated = [...questions];
    updated[qIndex].selected_answer = option;
    setQuestions(updated);

    // Re-calculate answered total
    const count = updated.filter(q => q.selected_answer !== undefined).length;
    setAnsweredCount(count);
  };

  const handleClearAnswer = (qIndex: number) => {
    const updated = [...questions];
    delete updated[qIndex].selected_answer;
    setQuestions(updated);

    const count = updated.filter(q => q.selected_answer !== undefined).length;
    setAnsweredCount(count);
  };

  const autoSubmit = () => {
    showToast('Time is up! Submitting exam automatically.', 'warning');
    submitExamPaper();
  };

  const submitExamPaper = async () => {
    if (timerRef.current) clearInterval(timerRef.current);

    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const questionsData: any[] = [];
    const wrongQuestions: any[] = [];

    for (const q of questions) {
      const isCorrect = q.selected_answer === q.correct_answer;
      if (!q.selected_answer) {
        skipped++;
      } else if (isCorrect) {
        correct++;
      } else {
        wrong++;
        wrongQuestions.push({
          section_name: q.section_name,
          entry_id: q.entry_id,
          entry_table: q.entry_table,
          question_text: q.question_text,
          correct_answer: q.correct_answer
        });
      }

      questionsData.push({
        entry_id: q.entry_id,
        entry_table: q.entry_table,
        section_name: q.section_name,
        question_text: q.question_text,
        options: q.options,
        correct_answer: q.correct_answer,
        selected_answer: q.selected_answer || ''
      });
    }

    const accuracy = questions.length > 0 ? (correct / questions.length) * 100 : 0;
    const negativeMarksDeducted = Math.round(wrong * negativeMarkRate * 100) / 100;
    const marksObtained = Math.max(0, Math.round((correct - negativeMarksDeducted) * 100) / 100);
    const timeTakenSeconds = timeLimitSec - timeRemaining;

    // Compile active topics used
    const activeTopics = Object.entries(selectedTopics)
      .filter(([_, active]) => active)
      .map(([id, _]) => id);

    try {
      const saved = await api.submitExam({
        sections_used: activeTopics.length > 0 ? activeTopics : ['mistake-bank'],
        total_questions: questions.length,
        correct_count: correct,
        wrong_count: wrong,
        skipped_count: skipped,
        accuracy,
        negative_mark_rate: negativeMarkRate,
        marks_obtained: marksObtained,
        negative_marks_deducted: negativeMarksDeducted,
        time_limit_seconds: timeLimitSec,
        time_taken_seconds: timeTakenSeconds,
        questions_data: questionsData,
        wrong_questions: wrongQuestions
      });

      setSubmittedResult(saved);
      setStep('result');
      fetchMetadata(true);
      showToast('Exam submitted successfully! Review your score.', 'success');
    } catch (e: any) {
      showToast(e.message || 'Failed to submit exam paper.', 'error');
    }
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getVocabTopicLabel = (sectionId: string) => {
    if (sectionId === 'mistake-bank') return 'Mistake Bank';
    const customMatch = vocabTopics.find(t => t.id === sectionId);
    if (customMatch?.isCustom) return customMatch.label;
    const labelMap: Record<string, string> = {
      'mistake-bank': 'Mistake Bank',
      'root-words': 'Root Words',
      'general-words': 'General Words',
      'word-smart-1': 'Word Smart 1',
      'word-smart-2': 'Word Smart 2',
      'one-word-sub': 'One Word Sub',
      'phrases-idioms': 'Phrases & Idioms',
      numbers: 'Number',
      gender: 'Gender',
      'bank-vocab': 'Bank Vocab',
      'news-vocab': 'News Vocab',
      'bakko-sankochan': 'বাক্য সংকোচন',
      bagdhara: 'বাগধারা',
      'samartha-shabd': 'সমার্থক শব্দ',
      'biporit-shabd': 'বিপরীত শব্দ',
      poribhasha: 'পারিভাষিক শব্দ',
      shobdartha: 'শব্দার্থ',
      shobdjor: 'শব্দজোড়',
      'probad-probochon': 'প্রবাদ-প্রবচন'
    };
    return labelMap[sectionId] || sectionId.replace(/-/g, ' ');
  };

  const vocabTopicStats: TopicStatItem[] = useMemo(() => {
    if (!submittedResult || !Array.isArray(submittedResult.questions_data)) return [];
    const grouped: Record<string, { label: string; fullLabel: string; total: number; correct: number; wrong: number; skipped: number }> = {};

    for (const q of submittedResult.questions_data) {
      const key = q.section_name || 'general';
      if (!grouped[key]) {
        const matched = sectionsConfig.find(s => s.id === key);
        grouped[key] = {
          label: getVocabTopicLabel(key),
          fullLabel: matched ? matched.label : getVocabTopicLabel(key),
          total: 0,
          correct: 0,
          wrong: 0,
          skipped: 0
        };
      }
      grouped[key].total += 1;
      const userAns = q.selected_answer?.trim() || '';
      if (!userAns) {
        grouped[key].skipped += 1;
      } else if (userAns.toLowerCase() === q.correct_answer.trim().toLowerCase()) {
        grouped[key].correct += 1;
      } else {
        grouped[key].wrong += 1;
      }
    }

    return Object.values(grouped).map(item => ({
      topic: item.label,
      fullTopic: item.fullLabel,
      total: item.total,
      correct: item.correct,
      wrong: item.wrong,
      skipped: item.skipped,
      accuracy: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0
    }));
  }, [submittedResult]);

  return (
    <div className="flex-1 p-3 sm:p-4 max-w-5xl mx-auto w-full min-w-0 animate-fade-up flex flex-col justify-center print:block print:p-0 print:max-w-none">
      
      {/* Top Header Card with Tab Switcher */}
      {step === 'setup' && (
        <div className="bg-white rounded-xl border border-border p-3 sm:p-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={onBack}
              className="btn-pill p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full transition-all cursor-pointer shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-xs shrink-0">
                <GraduationCap className="w-4 h-4 text-amber-200" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-serif font-black text-text-primary tracking-tight flex items-center gap-2 truncate">
                  Vocabulary Exam Mode
                </h1>
                <p className="text-[11px] text-text-secondary">
                  Multi-topic MCQ Exam &bull; Automatic timer &bull; Performance analytics
                </p>
              </div>
            </div>
          </div>

          {/* Tab Switcher: Standalone Outlined Levitating Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 self-start lg:self-auto shrink-0">
            <button
              onClick={() => setActiveTab('exam')}
              className={`card-levitate px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'exam'
                  ? 'bg-primary text-white border-primary shadow-xs shadow-primary/20'
                  : 'bg-white dark:bg-[#202022] text-text-secondary dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-text-primary'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Take Exam</span>
            </button>

            <button
              onClick={() => setActiveTab('mistakes')}
              className={`card-levitate px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'mistakes'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs shadow-rose-600/20'
                  : 'bg-white dark:bg-[#202022] text-text-secondary dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:text-rose-600'
              }`}
            >
              <AlertTriangle className={`w-3.5 h-3.5 ${activeTab === 'mistakes' ? 'text-white' : 'text-rose-500'}`} />
              <span>Mistake Bank</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-mono font-black ${
                  activeTab === 'mistakes'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {availableCounts['mistake-bank'] || 0}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`card-levitate px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs shadow-teal-600/20'
                  : 'bg-white dark:bg-[#202022] text-text-secondary dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:text-teal-700'
              }`}
            >
              <TrendingUp className={`w-3.5 h-3.5 ${activeTab === 'analytics' ? 'text-white' : 'text-teal-600'}`} />
              <span>Analytics & History</span>
            </button>
          </div>
        </div>
      )}

      {/* 1A. ANALYTICS & HISTORY TAB (Inside Exam Mode) */}
      {step === 'setup' && activeTab === 'analytics' && (
        <div className="w-full">
          <ProgressAnalytics
            onBack={() => setActiveTab('exam')}
            showToast={showToast}
            hideHeader={true}
            onOpenPrintableReport={(exam) => {
              setSubmittedResult(exam);
              setStep('result');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}

      {/* 1B. MISTAKE BANK TAB (Inside Exam Mode) */}
      {step === 'setup' && activeTab === 'mistakes' && (
        <div className="w-full">
          <MistakeBank
            hideHeader={true}
            onBack={() => setActiveTab('exam')}
            showToast={showToast}
            onRefreshStreak={() => onRefreshStreak?.()}
            onStartExamWithCount={handleStartMistakeExam}
          />
        </div>
      )}

      {/* 1C. SETUP MODULE PANEL */}
      {step === 'setup' && activeTab === 'exam' && (
        <div className="bg-white border border-border p-3.5 sm:p-4 rounded-xl shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5 border-b border-border pb-2.5">
            <GraduationCap className="w-4 h-4 text-primary shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-serif font-black tracking-tight text-text-primary">Exam Mode Setup</h2>
              <p className="text-[11px] text-text-secondary">Customize active exam questions count (including Mistake Bank) and duration</p>
            </div>
          </div>

          {/* Topics & Sliders Grid */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary">Select Exam Topics</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleAllTopics('all')}
                  className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => handleToggleAllTopics('none')}
                  className="text-[10px] font-bold text-text-secondary hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto bg-slate-50 border border-slate-100 p-2 rounded-xl">
              {sectionsConfig.map((sec) => {
                const isMistakeBank = !!sec.isMistakeBank;
                const minRequired = isMistakeBank ? 1 : 4;
                const count = availableCounts[sec.id] || 0;
                const canSelect = count >= minRequired;
                const selected = !!selectedTopics[sec.id];
                const sliderMax = Math.max(1, count);
                const currentSliderVal = Math.min(
                  Math.max(topicQuestions[sec.id] || 0, selected && canSelect ? 1 : 0),
                  sliderMax
                );

                return (
                  <div
                    key={sec.id}
                    className={`p-2 rounded-lg border flex flex-col gap-1.5 transition-all ${
                      isMistakeBank ? 'md:col-span-2' : ''
                    } ${
                      canSelect
                        ? selected
                          ? isMistakeBank
                            ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 shadow-2xs'
                            : 'bg-white border-primary/25 shadow-2xs'
                          : isMistakeBank
                          ? 'bg-rose-50/25 dark:bg-rose-950/10 border-rose-200/70 dark:border-rose-900/40 hover:bg-rose-50/50'
                          : 'bg-white/80 border-slate-100 hover:bg-white'
                        : 'bg-slate-100/50 border-slate-200/50 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        className={`flex items-center gap-2 cursor-pointer select-none min-w-0 ${
                          canSelect ? 'font-semibold text-text-primary' : 'text-text-secondary cursor-not-allowed'
                        }`}
                        title={
                          !canSelect
                            ? isMistakeBank
                              ? 'No mistakes saved yet in Mistake Bank'
                              : 'Need at least 4 entries to generate MCQ options'
                            : ''
                        }
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={!canSelect}
                          onChange={() => handleTopicCheck(sec.id)}
                          className={`rounded border-slate-300 ${isMistakeBank ? 'accent-rose-600' : 'text-primary accent-primary'}`}
                        />
                        {isMistakeBank && (
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        )}
                        <span className={`text-[11px] truncate ${sec.isBangla ? 'bengali-text' : ''} ${isMistakeBank ? 'text-rose-900 dark:text-rose-200 font-bold' : ''}`}>
                          {sec.label}
                        </span>
                      </label>

                      {!canSelect ? (
                        <span className="text-[9px] bg-slate-200/50 text-text-secondary px-1.5 py-0.2 rounded-full font-semibold shrink-0">
                          {isMistakeBank ? 'Empty' : 'Min 4'}
                        </span>
                      ) : (
                        <span className={`text-[10px] font-mono shrink-0 ${isMistakeBank ? 'font-bold text-rose-700 dark:text-rose-300' : 'text-text-secondary'}`}>
                          Avail: {count}
                        </span>
                      )}
                    </div>

                    {/* Slider under checkbox */}
                    {canSelect && selected && (
                      <div className={`flex flex-wrap sm:flex-nowrap items-center gap-2 px-2 py-1 rounded-md border ${
                        isMistakeBank
                          ? 'bg-white/90 dark:bg-[#202022] border-rose-200/80 dark:border-rose-800/60'
                          : 'bg-slate-50 border-slate-100'
                      }`}>
                        <span className="text-[9.5px] font-bold text-text-secondary shrink-0">Q:</span>
                        <input
                          type="range"
                          min="1"
                          max={sliderMax}
                          value={currentSliderVal}
                          onChange={(e) => handleSliderChange(sec.id, parseInt(e.target.value, 10))}
                          className={`flex-1 min-w-[90px] h-1 bg-slate-200 rounded cursor-pointer ${isMistakeBank ? 'accent-rose-600' : 'accent-primary'}`}
                        />
                        {count > 1 && (
                          <button
                            type="button"
                            onClick={() => handleSliderChange(sec.id, count)}
                            className={`text-[9.5px] font-bold px-2 py-0.2 rounded-full border transition-all cursor-pointer shrink-0 ${
                              currentSliderVal === count
                                ? isMistakeBank
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-primary text-white border-primary'
                                : isMistakeBank
                                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                : 'bg-white text-primary border-primary/25 hover:bg-primary/10'
                            }`}
                          >
                            All ({count})
                          </button>
                        )}
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded shrink-0 ${
                          isMistakeBank
                            ? 'text-rose-700 bg-rose-100 dark:text-rose-300 dark:bg-rose-950/60'
                            : 'text-primary bg-primary/10'
                        }`}>
                          {currentSliderVal}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Duration controller */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary">Exam Duration Limit</label>
              <span className="bg-primary/10 text-primary font-mono font-bold text-[11px] px-2 py-0.5 rounded-full">
                {duration} Minutes
              </span>
            </div>

            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 flex items-center gap-2.5 sm:gap-3">
              <span className="text-[10px] font-mono font-bold text-text-secondary shrink-0">5 Min</span>
              <input
                type="range"
                min="5"
                max="180"
                step="5"
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value))}
                className="flex-1 min-w-0 accent-primary h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[10px] font-mono font-bold text-text-secondary shrink-0">180 Min</span>
            </div>
          </div>

          {/* Negative Marking Selector (0, 0.25, 0.50) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                <Percent className="w-3 h-3 text-rose-600" />
                <span>Negative Marking Penalty</span>
              </label>
              <span className="bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 font-mono font-bold text-[11px] px-2 py-0.5 rounded-full">
                {negativeMarkRate === 0 ? 'No Penalty' : `-${negativeMarkRate} / wrong`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { rate: 0, title: '0.00 (None)', desc: 'No penalty for wrong answers' },
                { rate: 0.25, title: '0.25 Penalty', desc: 'Standard Bank & Primary Exam' },
                { rate: 0.5, title: '0.50 Penalty', desc: 'Standard BCS Preliminary Exam' }
              ].map((opt) => {
                const isSelectedRate = negativeMarkRate === opt.rate;
                return (
                  <button
                    key={opt.rate}
                    type="button"
                    onClick={() => setNegativeMarkRate(opt.rate)}
                    className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelectedRate
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 ring-1 ring-rose-500 shadow-2xs'
                        : 'bg-slate-50 dark:bg-[#242428] border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className={`text-[11px] font-black ${isSelectedRate ? 'text-rose-700 dark:text-rose-300' : 'text-text-primary dark:text-white'}`}>
                      {opt.title}
                    </div>
                    <div className="text-[10px] text-text-secondary dark:text-slate-400">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer stats */}
          <div className="pt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-slate-100">
            <div>
              <span className="text-[11px] text-text-secondary block">Total exam questions</span>
              <span className="text-lg font-extrabold text-slate-800">{totalQuestionsRequested} MCQs</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={onBack}
                className="btn-pill border border-slate-200 hover:bg-slate-50 text-slate-500 font-bold text-xs px-4 py-2 flex-1 sm:flex-initial justify-center"
              >
                Back
              </button>
              <button
                onClick={startExam}
                disabled={totalQuestionsRequested === 0}
                className="btn-pill bg-primary hover:bg-primary-light text-white font-bold text-xs py-2 px-6 shadow-sm shadow-primary/15 disabled:opacity-50 flex-1 sm:flex-initial justify-center"
              >
                Start Exam
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. EXAM INTERFACE SCREEN */}
      {step === 'exam' && questions.length > 0 && (
        <div className="space-y-3.5">
          
          {/* Sticky top timer bar */}
          <div className="sticky top-14 z-20 bg-white/95 backdrop-blur-md border border-border p-2.5 sm:px-3.5 rounded-xl shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 select-none">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg font-bold font-mono tabular-nums text-xs border ${timeRemaining < 60 ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-slate-50 border-slate-200 text-text-primary'}`}>
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Timer: {formatTime(timeRemaining)}</span>
              </div>
              <div className="text-xs text-text-secondary">
                Answered: <span className="font-bold text-text-primary">{answeredCount}</span> / <span className="font-bold text-text-primary">{questions.length}</span>
              </div>
            </div>

            <button
              onClick={submitExamPaper}
              className="btn-pill bg-primary hover:bg-primary-light text-white px-4 py-1.5 text-xs font-bold shadow-xs w-full sm:w-auto justify-center"
            >
              Submit Exam Paper
            </button>
          </div>

          {/* Negative Marking Notice */}
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-lg px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {negativeMarkRate > 0 ? (
                  <>
                    Negative marking active: <strong>-{negativeMarkRate}</strong> deducted per wrong answer. Click &quot;Clear&quot; on any card to skip safely.
                  </>
                ) : (
                  <>No negative marking enabled (0.00 penalty per wrong answer).</>
                )}
              </span>
            </div>
          </div>

          {/* Scrollable Questions list on single page */}
          <div className="space-y-3">
            {questions.map((q, qIndex) => {
              const isSelected = q.selected_answer !== undefined;
              return (
                <div
                  key={qIndex}
                  className={`bg-white border p-3 sm:p-3.5 rounded-xl shadow-2xs space-y-2.5 transition-all ${
                    isSelected ? 'border-primary/20' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="font-mono bg-slate-100 text-text-secondary font-bold text-[10px] px-1.5 py-0.5 rounded mt-0.5 shrink-0">
                        Q{qIndex + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-extrabold text-text-primary leading-snug break-words">
                          {q.question_text}
                        </h4>
                        <span className="inline-block px-1.5 py-0.2 bg-slate-100 text-[8px] font-mono font-bold text-text-secondary/80 rounded uppercase mt-0.5">
                          {q.section_name.replace(/-/g, ' ')}
                        </span>
                      </div>
                    </div>

                    {isSelected && (
                      <button
                        type="button"
                        onClick={() => handleClearAnswer(qIndex)}
                        className="btn-pill shrink-0 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 rounded-full border border-rose-200/60 flex items-center gap-1"
                        title="Clear answer to avoid negative marking"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>

                  {/* Radio options mapping */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                    {q.options.map((option, oIdx) => {
                      const isOptionSelected = q.selected_answer === option;
                      const optionLetter = String.fromCharCode(65 + oIdx); // A, B, C, D

                      return (
                        <label
                          key={oIdx}
                          onClick={() => handleSelectAnswer(qIndex, option)}
                          className={`flex items-center gap-2 p-2 sm:px-2.5 rounded-lg border cursor-pointer select-none transition-all text-xs ${
                            isOptionSelected
                              ? 'bg-primary/5 border-primary text-primary font-bold shadow-2xs'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center font-bold font-mono text-[10px] shrink-0 ${
                            isOptionSelected ? 'bg-primary text-white border-primary' : 'bg-slate-50 text-text-secondary border-slate-200'
                          }`}>
                            {optionLetter}
                          </div>
                          <span className="leading-snug">{option}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Submit panel at bottom */}
          <div className="bg-slate-50 dark:bg-[#202022] p-3 sm:p-4 rounded-xl border border-border dark:border-slate-800 text-center space-y-2.5">
            <p className="text-[11px] text-text-secondary dark:text-slate-400">Are you finished answering all MCQs?</p>
            <button
              onClick={submitExamPaper}
              className="btn-pill w-full sm:w-auto justify-center bg-primary hover:bg-primary-light text-white font-bold text-xs py-2 px-6 shadow-sm shadow-primary/15"
            >
              Submit Answer Sheet
            </button>
          </div>
        </div>
      )}

      {/* 3. EXAM RESULTS SCREEN (PYQ-STYLE FULL REPORT + PRINTABLE PDF) */}
      {step === 'result' && submittedResult && (
        <div
          id="vocab-print-report"
          className="w-full max-w-4xl mx-auto space-y-3.5 animate-fade-up print:p-0 print:max-w-none print:space-y-3"
        >
          {/* Print-only Candidate & Institution Header */}
          <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-black font-serif text-slate-900">
                  Ultimate Job Prep • Vocabulary Exam Report
                </h1>
                <p className="text-sm font-semibold text-slate-700 mt-1 print-subtext">
                  Candidate: <strong className="font-bold">Kamruzzaman Peyas</strong> (BSc. in Textile Engineering)
                </p>
              </div>
              <div className="text-right text-xs text-slate-600 print-subtext">
                <p>Exam Date: {new Date(submittedResult.exam_date).toLocaleString('en-US')}</p>
                <p className="font-bold text-slate-800 mt-0.5">
                  Topics: {submittedResult.sections_used.length} Section{submittedResult.sections_used.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
          </div>

          {/* Action Controls Header (Hidden in Print) */}
          <div className="print:hidden bg-white dark:bg-[#202022] rounded-xl border border-border dark:border-slate-800 p-2.5 sm:px-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors">
            <div className="flex flex-wrap items-center gap-1.5">
              {activeTab === 'analytics' && (
                <button
                  onClick={() => setStep('setup')}
                  className="btn-pill px-3 py-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/60 rounded-full flex items-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Back to History</span>
                </button>
              )}
              <button
                onClick={() => {
                  setActiveTab('exam');
                  setStep('setup');
                }}
                className="btn-pill px-3 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>New Exam</span>
              </button>
              <button
                onClick={onBack}
                className="btn-pill px-3 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 rounded-full flex items-center gap-1"
              >
                <Home className="w-3 h-3" />
                <span>Dashboard</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
              <button
                onClick={() => {
                  setActiveTab('analytics');
                  setStep('setup');
                }}
                className="btn-pill px-3 py-1 bg-primary/10 hover:bg-primary/15 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-primary dark:text-emerald-300 border border-primary/25 dark:border-emerald-800/60 rounded-full text-[11px] font-bold flex items-center gap-1"
              >
                <TrendingUp className="w-3 h-3" />
                <span>Analytics</span>
              </button>

              <button
                onClick={() => window.print()}
                className="btn-pill px-3.5 py-1 bg-primary hover:bg-primary-hover text-white rounded-full text-[11px] font-bold shadow-xs flex items-center gap-1"
                title="Print or Save PDF report"
              >
                <Printer className="w-3 h-3" />
                <span>Print / PDF</span>
              </button>
            </div>
          </div>

          {/* Scorecard Hero Tile */}
          <div className="print-card print-avoid-break bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3.5 sm:p-4 shadow-xs text-center space-y-3 print:rounded-xl print:p-3.5">
            <div>
              <span className="print-pill-neutral px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary dark:bg-emerald-950/70 dark:text-emerald-300">
                Vocabulary Exam Report
              </span>
              <h1 className="text-lg sm:text-xl font-serif font-black text-text-primary dark:text-white mt-1.5">
                Vocabulary Assessment Scorecard
              </h1>
              <p className="print-subtext text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
                Sections: {submittedResult.sections_used.map(s => s.replace(/-/g, ' ')).join(', ')} • {new Date(submittedResult.exam_date).toLocaleDateString()}
              </p>
            </div>

            {/* Primary Score & Accuracy Box */}
            <div className="print-muted-box flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-[#28282c] rounded-xl border border-slate-200/80 dark:border-slate-700">
              <span className="print-subtext text-[10px] font-bold uppercase tracking-wider text-text-secondary dark:text-slate-400">
                Net Score Obtained
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-3xl md:text-4xl font-black text-emerald-600 dark:text-emerald-400 print:text-emerald-700 tabular-nums">
                  {submittedResult.marks_obtained !== undefined ? submittedResult.marks_obtained : submittedResult.correct_count}
                </span>
                <span className="print-subtext text-base text-text-secondary dark:text-slate-400 font-bold tabular-nums">
                  / {submittedResult.total_questions}
                </span>
              </div>
              <div className="print-subtext flex flex-wrap items-center justify-center gap-2.5 mt-1 text-[11px] font-medium text-text-secondary dark:text-slate-400">
                <span>Accuracy: <strong className="text-slate-800 dark:text-white">{Math.round(submittedResult.accuracy)}%</strong></span>
                <span>•</span>
                <span>Answered: <strong className="text-slate-800 dark:text-white">{submittedResult.correct_count + submittedResult.wrong_count} / {submittedResult.total_questions}</strong></span>
                {(submittedResult.negative_mark_rate || 0) > 0 && (
                  <>
                    <span>•</span>
                    <span>Negative: <strong className="text-rose-600 dark:text-rose-400">-{submittedResult.negative_mark_rate}/wrong</strong></span>
                  </>
                )}
              </div>
            </div>

            {/* 4 Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2 text-left">
              <div className="print-correct-box p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
                <span className="text-[9.5px] font-bold uppercase text-emerald-800 dark:text-emerald-300 print:text-emerald-900 block">Correct</span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 print:text-emerald-700 tabular-nums">{submittedResult.correct_count}</span>
                <span className="text-[9.5px] text-emerald-700 dark:text-emerald-400/80 print:text-emerald-800 block">+{submittedResult.correct_count} marks</span>
              </div>

              <div className="print-wrong-box p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg">
                <span className="text-[9.5px] font-bold uppercase text-rose-800 dark:text-rose-300 print:text-rose-900 block">Wrong</span>
                <span className="text-xl font-black text-rose-600 dark:text-rose-400 print:text-rose-700 tabular-nums">{submittedResult.wrong_count}</span>
                <span className="text-[9.5px] text-rose-700 dark:text-rose-400/80 print:text-rose-800 block">
                  {(submittedResult.negative_mark_rate || 0) > 0
                    ? `-${submittedResult.negative_marks_deducted ?? Math.round(submittedResult.wrong_count * (submittedResult.negative_mark_rate || 0) * 100) / 100} penalty`
                    : '0 penalty'}
                </span>
              </div>

              <div className="print-muted-box p-2.5 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-lg">
                <span className="print-subtext text-[9.5px] font-bold uppercase text-slate-700 dark:text-slate-300 block">Skipped</span>
                <span className="text-xl font-black text-slate-700 dark:text-slate-300 print:text-slate-900 tabular-nums">{submittedResult.skipped_count}</span>
                <span className="print-subtext text-[9.5px] text-slate-500 dark:text-slate-400 block">Unanswered</span>
              </div>

              <div className="print-info-box p-2.5 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 rounded-lg">
                <span className="text-[9.5px] font-bold uppercase text-teal-800 dark:text-teal-300 print:text-teal-900 block">Time Spent</span>
                <span className="text-xl font-black text-teal-700 dark:text-teal-300 print:text-teal-800 tabular-nums">
                  {submittedResult.time_taken_seconds !== undefined ? formatTime(submittedResult.time_taken_seconds) : '—'}
                </span>
                <span className="text-[9.5px] text-teal-600 dark:text-teal-400 print:text-teal-800 block">
                  limit: {Math.round((submittedResult.time_limit_seconds || timeLimitSec) / 60)}m
                </span>
              </div>
            </div>
          </div>

          {/* Topic-Wise Correct vs Wrong Bar Graph */}
          <TopicBreakdownChart
            topics={vocabTopicStats}
            title="Topic-Wise Correct vs Wrong Analysis"
            subtitle="Identify which vocabulary topics need more practice based on wrong answers"
          />

          {/* Detailed Questions & Correct Answers Review */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-serif font-black text-text-primary dark:text-white flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-primary dark:text-emerald-400 print:text-slate-900 shrink-0" />
                <span>Complete Questions & Correct Answers</span>
              </h3>
              <span className="print-subtext text-[11px] text-text-secondary dark:text-slate-400 shrink-0">
                {submittedResult.questions_data.length} Questions
              </span>
            </div>

            <div className="space-y-2.5 print:space-y-2">
              {submittedResult.questions_data.map((q, idx) => {
                const userAnswer = q.selected_answer;
                const isAnswered = Boolean(userAnswer && userAnswer.trim() !== '');
                const isCorrect = isAnswered && userAnswer.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
                const isWrong = isAnswered && !isCorrect;
                const isSkipped = !isAnswered;

                return (
                  <div
                    key={`${q.entry_table}-${q.entry_id}-${idx}`}
                    className={`print-card print-avoid-break bg-white dark:bg-[#202022] border rounded-xl p-3 sm:p-3.5 shadow-2xs space-y-2 print:rounded-lg print:p-3 ${
                      isCorrect
                        ? 'border-emerald-300 dark:border-emerald-800/80'
                        : isWrong
                        ? 'border-rose-300 dark:border-rose-800/80'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <span className="print-pill-neutral w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <h4 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white leading-snug break-words">
                            {q.question_text}
                          </h4>
                          <span className="print-info-box inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60">
                            {q.section_name.replace(/-/g, ' ')}
                          </span>
                        </div>
                      </div>

                      {isCorrect && (
                        <span className="print-pill-correct shrink-0 self-start sm:self-auto px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Correct</span>
                        </span>
                      )}

                      {isWrong && (
                        <span className="print-pill-wrong shrink-0 self-start sm:self-auto px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          <span>Wrong{(submittedResult.negative_mark_rate || 0) > 0 ? ` (-${submittedResult.negative_mark_rate})` : ''}</span>
                        </span>
                      )}

                      {isSkipped && (
                        <span className="print-pill-neutral shrink-0 self-start sm:self-auto px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center gap-1">
                          <HelpCircle className="w-3 h-3" />
                          <span>Skipped</span>
                        </span>
                      )}
                    </div>

                    {/* Options List */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-1.5 pt-0.5">
                      {q.options.map((opt, optIdx) => {
                        const isOptionCorrect = opt.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
                        const isOptionSelected = isAnswered && userAnswer === opt;

                        let optClasses = 'print-muted-box border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#28282c] text-text-primary dark:text-slate-200';
                        if (isOptionCorrect) {
                          optClasses = 'print-correct-box border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-semibold ring-1 ring-emerald-500';
                        } else if (isOptionSelected && isWrong) {
                          optClasses = 'print-wrong-box border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 font-semibold ring-1 ring-rose-500';
                        }

                        return (
                          <div key={optIdx} className={`px-2.5 py-1.5 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-1.5 ${optClasses}`}>
                            <span className="break-words min-w-0 flex-1">{opt}</span>
                            {isOptionCorrect && (
                              <span className="print-pill-correct text-[9px] uppercase font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.2 rounded shrink-0">
                                Correct
                              </span>
                            )}
                            {isOptionSelected && isWrong && (
                              <span className="print-pill-wrong text-[9px] uppercase font-bold text-rose-700 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/60 px-1.5 py-0.2 rounded shrink-0">
                                Your Choice
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
