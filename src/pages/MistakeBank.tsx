import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle,
  HelpCircle,
  Trash2,
  X,
  PlayCircle,
  Smile,
  Inbox,
  ArrowLeft,
  Play,
  Sliders
} from 'lucide-react';
import api from '../api';
import { MistakeBankEntry } from '../types';

interface MistakeBankProps {
  onBack: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
  onRefreshStreak: () => void;
  hideHeader?: boolean;
  onStartExamWithCount?: (count: number) => void;
}

export default function MistakeBank({
  onBack,
  showToast,
  onRefreshStreak,
  hideHeader = false,
  onStartExamWithCount
}: MistakeBankProps) {
  const [mistakes, setMistakes] = useState<MistakeBankEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedExamCount, setSelectedExamCount] = useState<number>(10);

  // Re-examine active state
  const [activePractice, setActivePractice] = useState<MistakeBankEntry | null>(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);

  // Clear confirm
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const fetchMistakes = async () => {
    try {
      setLoading(true);
      const res = await api.getMistakes();
      setMistakes(res);
      setSelectedExamCount(prev => (res.length > 0 ? Math.min(Math.max(1, prev), res.length) : 0));
    } catch (e: any) {
      showToast(e.message || 'Failed to retrieve mistake ledger.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMistakes();
  }, []);

  const handleMarkMastered = async (id: number) => {
    try {
      await api.markMistakeMastered(id, true);
      showToast('Word successfully marked as Mastered! Removed from mistake bank.', 'success');
      onRefreshStreak(); // Increment study streak upon mastery
      fetchMistakes();
    } catch (e: any) {
      showToast(e.message || 'Failed to update mastery index.', 'error');
    }
  };

  const handleClearBank = async () => {
    try {
      await api.clearAllMistakes();
      showToast('Mistake bank cleared successfully.', 'success');
      setShowClearConfirm(false);
      fetchMistakes();
    } catch (e: any) {
      showToast(e.message || 'Failed to clear mistake ledger.', 'error');
    }
  };

  // Launch direct solve practice
  const startReexamine = async (entry: MistakeBankEntry) => {
    try {
      // Fetch 3 wrong random synonyms/meanings to compose dynamic MCQ options for re-examinations
      const res = await api.getSectionData<any>('english', 'general-words', { limit: 100 });
      let pool = res.data.map((item: any) => item.bangla_meaning || item.word || '').filter(Boolean);
      if (pool.length < 3) {
        pool = ['Incorrect alternative #1', 'Incorrect alternative #2', 'Incorrect alternative #3'];
      }

      // Compose 4 options containing the correct answer + 3 random elements
      const options = [entry.correct_answer];
      const shuffledPool = [...pool].sort(() => 0.5 - Math.random());
      
      for (const item of shuffledPool) {
        if (options.length < 4 && !options.includes(item)) {
          options.push(item);
        }
      }

      // Shuffle options Y-axis
      setShuffledOptions(options.sort(() => 0.5 - Math.random()));
      setSelectedOption('');
      setActivePractice(entry);
    } catch (e) {
      // Fallback options
      const options = [
        entry.correct_answer,
        'Incorrect meaning placeholder #1',
        'Incorrect meaning placeholder #2',
        'Incorrect meaning placeholder #3'
      ];
      setShuffledOptions(options.sort(() => 0.5 - Math.random()));
      setSelectedOption('');
      setActivePractice(entry);
    }
  };

  const handlePracticeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePractice) return;

    if (selectedOption === activePractice.correct_answer) {
      showToast('🎉 Absolutely Correct! Word marked as mastered!', 'success');
      try {
        await api.markMistakeMastered(activePractice.id, true);
        onRefreshStreak();
        setActivePractice(null);
        fetchMistakes();
      } catch (err) {}
    } else {
      showToast('Incorrect option selected. Study carefully and try again!', 'error');
    }
  };

  return (
    <div className={`${hideHeader ? 'space-y-3 w-full min-w-0 animate-fade-up' : 'flex-1 p-3 sm:p-4 space-y-3 max-w-5xl mx-auto w-full min-w-0 animate-fade-up'}`}>
      {/* Header Controller Nav */}
      {!hideHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="btn-pill bg-white hover:bg-slate-50 border border-border p-2 flex items-center justify-center text-text-secondary hover:text-text-primary shadow-2xs"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold tracking-tight text-text-primary">Mistake Bank</h2>
                <span className="bg-rose-50 text-rose-600 font-bold text-[10px] px-2 py-0.5 border border-rose-100 rounded-full">
                  {mistakes.length} mistakes
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">Automated queue of incorrect exam replies to re-evaluate and master</p>
            </div>
          </div>

          {mistakes.length > 0 && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="btn-pill bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/50 px-3.5 py-1.5 text-xs font-bold shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Mistake Bank</span>
            </button>
          )}
        </div>
      )}

      {/* Selective / Full Mistake Bank Exam Launcher */}
      {!loading && mistakes.length > 0 && (
        <div className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-3.5 shadow-2xs space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                  <Sliders className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-xs sm:text-sm font-extrabold text-text-primary dark:text-white">
                  Mistake Bank Practice Exam ({mistakes.length} Questions Saved)
                </h3>
              </div>
              <p className="text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
                Take a timed MCQ exam on all mistakes or pick a selective question count.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => setShowClearConfirm(true)}
                className="btn-pill bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/60 px-2.5 py-1 text-[11px] font-bold shadow-2xs"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear All</span>
              </button>
            </div>
          </div>

          {onStartExamWithCount && (
            <div className="p-2.5 sm:p-3 bg-slate-50 dark:bg-[#28282c] border border-slate-200/80 dark:border-slate-700 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-text-primary dark:text-white">
                    Select Question Count:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[5, 10, 20]
                      .filter(n => n < mistakes.length)
                      .map(n => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSelectedExamCount(n)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                            selectedExamCount === n
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white dark:bg-[#202022] border-slate-200 dark:border-slate-700 text-text-secondary'
                          }`}
                        >
                          {n} Qs
                        </button>
                      ))}
                    <button
                      type="button"
                      onClick={() => setSelectedExamCount(mistakes.length)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                        selectedExamCount === mistakes.length
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white dark:bg-[#202022] border-slate-200 dark:border-slate-700 text-text-secondary'
                      }`}
                    >
                      All ({mistakes.length})
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-3">
                  <input
                    type="range"
                    min={1}
                    max={mistakes.length}
                    value={Math.min(Math.max(1, selectedExamCount), mistakes.length)}
                    onChange={(e) => setSelectedExamCount(parseInt(e.target.value, 10))}
                    className="flex-1 min-w-0 accent-rose-600 cursor-pointer"
                  />
                  <input
                    type="number"
                    min={1}
                    max={mistakes.length}
                    value={Math.min(Math.max(1, selectedExamCount), mistakes.length)}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setSelectedExamCount(Number.isNaN(val) ? 1 : Math.min(mistakes.length, Math.max(1, val)));
                    }}
                    className="w-16 shrink-0 text-center py-1 bg-white dark:bg-[#202022] border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-black text-rose-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => onStartExamWithCount(Math.min(Math.max(1, selectedExamCount), mistakes.length))}
                  className="btn-pill bg-rose-600 hover:bg-rose-700 text-white px-4 sm:px-5 py-2.5 text-xs font-bold shadow-md shadow-rose-600/20 flex-1 sm:flex-initial justify-center"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>
                    Start Exam ({Math.min(Math.max(1, selectedExamCount), mistakes.length)} Qs)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartExamWithCount(mistakes.length)}
                  className="btn-pill bg-primary hover:bg-primary-hover text-white px-4 py-2.5 text-xs font-bold shadow-sm flex-1 sm:flex-initial justify-center"
                >
                  All ({mistakes.length})
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="h-48 flex flex-col items-center justify-center space-y-2 bg-white border border-border rounded-2xl shadow-2xs">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-text-secondary">Retrieving mistake indexes...</p>
        </div>
      ) : mistakes.length === 0 ? (
        <div className="bg-white border border-border rounded-2xl p-8 text-center shadow-2xs flex flex-col items-center justify-center">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-500 border border-emerald-100/50 rounded-2xl flex items-center justify-center mb-3">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-text-primary">Pristine Ledger! 🎉</h3>
          <p className="text-xs text-text-secondary max-w-sm mt-1">
            Excellent! Your Mistake Bank is currently empty. Keep maintaining this pristine score across all active exams!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {mistakes.map((entry) => {
            const rawDate = entry.last_wrong_date || (entry as any).wrong_date;
            return (
              <div
                key={entry.id}
                className="bg-white border border-border p-2.5 sm:p-3 rounded-xl shadow-2xs flex flex-col justify-between gap-2 hover:border-primary/20 transition-all group min-w-0"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-block px-1.5 py-0.2 bg-slate-100 text-[8px] font-mono font-bold text-text-secondary uppercase rounded">
                      {entry.section_name.replace(/-/g, ' ')}
                    </span>
                    <span className="text-[9px] font-mono font-semibold text-slate-400">
                      {rawDate ? `Missed: ${new Date(rawDate).toLocaleDateString()}` : `Wrong ×${entry.wrong_count || 1}`}
                    </span>
                  </div>

                <h4 className="text-xs font-extrabold text-text-primary leading-snug break-words">
                  Q: {entry.question_text}
                </h4>

                <div className="bg-emerald-50/50 border border-emerald-100/50 p-2 rounded-lg">
                  <span className="text-[8px] font-bold text-emerald-800 uppercase block">Correct Answer Key</span>
                  <p className="text-xs font-semibold text-emerald-950 mt-0.5 break-words">{entry.correct_answer}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-50">
                <button
                  onClick={() => startReexamine(entry)}
                  className="btn-pill bg-primary hover:bg-primary-light text-white font-bold text-[10px] py-1.5 flex-1 shadow-2xs"
                >
                  <PlayCircle className="w-3 h-3" />
                  <span>Re-Examine</span>
                </button>
                <button
                  onClick={() => handleMarkMastered(entry.id)}
                  className="btn-pill bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[10px] py-1.5 flex-1 border border-emerald-200/50 shadow-2xs"
                >
                  <CheckCircle className="w-3 h-3" />
                  <span>Mastered</span>
                </button>
              </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Re-examine Solve practice Modal */}
      {activePractice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center z-50 p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-100 animate-fade-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-text-primary">Mastery Re-Examination</h3>
                <span className="text-[9px] text-text-secondary uppercase font-mono mt-0.5 block">
                  SECTION: {activePractice.section_name.replace(/-/g, ' ')}
                </span>
              </div>
              <button
                onClick={() => setActivePractice(null)}
                className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePracticeSubmit} className="space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                <h4 className="font-extrabold text-text-primary leading-snug">
                  {activePractice.question_text}
                </h4>
              </div>

              <div className="space-y-2">
                {shuffledOptions.map((opt, oIdx) => {
                  const letter = String.fromCharCode(65 + oIdx);
                  const isChecked = selectedOption === opt;
                  return (
                    <label
                      key={oIdx}
                      className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer select-none transition-all ${
                        isChecked
                          ? 'bg-primary/5 border-primary text-primary font-bold shadow-sm'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="reexamine-opt"
                        checked={isChecked}
                        onChange={() => setSelectedOption(opt)}
                        className="sr-only"
                      />
                      <div className={`w-5 h-5 rounded-lg border flex items-center justify-center font-bold font-mono text-[9px] shrink-0 ${
                        isChecked ? 'bg-primary text-white border-primary' : 'bg-slate-50 text-text-secondary border-slate-200'
                      }`}>
                        {letter}
                      </div>
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-50">
                <button
                  type="submit"
                  disabled={!selectedOption}
                  className="btn-pill bg-primary hover:bg-primary-light text-white flex-1 py-3 font-bold disabled:opacity-50"
                >
                  Submit Solved Answer
                </button>
                <button
                  type="button"
                  onClick={() => setActivePractice(null)}
                  className="btn-pill border border-slate-200 hover:bg-slate-50 text-slate-500 px-5 py-3 font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clear Bank Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white dark:bg-[#202022] rounded-3xl w-full max-w-sm p-4 sm:p-6 shadow-2xl border border-slate-100 dark:border-slate-700 text-center animate-fade-up max-h-[90dvh] overflow-y-auto">
            <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-100/50 dark:border-rose-800/60 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-text-primary dark:text-white">Clear Mistake Bank</h3>
            <p className="text-xs text-text-secondary dark:text-slate-400 mt-1 mb-5">
              Are you sure you want to clear your entire mistake records ledger? This action is irreversible.
            </p>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="btn-pill border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex-1 py-2.5 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleClearBank}
                className="btn-pill bg-rose-600 hover:bg-rose-700 text-white flex-1 py-2.5 text-xs font-bold"
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
