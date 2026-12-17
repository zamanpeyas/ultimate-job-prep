import React, { useEffect, useState, useMemo } from 'react';
import {
  TrendingUp,
  Award,
  Calendar,
  Layers,
  ChevronRight,
  ArrowLeft,
  X,
  FileText,
  AlertTriangle,
  Smile,
  Frown,
  Inbox,
  HelpCircle,
  Printer,
  Search
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell
} from 'recharts';
import api from '../api';
import { ExamHistory, SectionPerformance } from '../types';

interface ProgressAnalyticsProps {
  onBack: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
  hideHeader?: boolean;
  onOpenPrintableReport?: (exam: ExamHistory) => void;
}

export default function ProgressAnalytics({ onBack, showToast, hideHeader = false, onOpenPrintableReport }: ProgressAnalyticsProps) {
  const [examHistory, setExamHistory] = useState<ExamHistory[]>([]);
  const [sectionPerformance, setSectionPerformance] = useState<SectionPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [historySearchQuery, setHistorySearchQuery] = useState('');

  // Modal State for reviewing specific exam
  const [reviewExam, setReviewExam] = useState<ExamHistory | null>(null);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const [historyRes, performanceRes] = await Promise.all([
        api.getExamHistory(),
        api.getSectionPerformance()
      ]);
      setExamHistory(historyRes);
      setSectionPerformance(performanceRes);
    } catch (e: any) {
      showToast(e.message || 'Failed to load progress telemetry.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  // Calculate summary stats
  const totalExams = examHistory.length;
  const accuracies = examHistory.map(h => h.accuracy);
  const bestScore = totalExams > 0 ? Math.max(...accuracies) : 0;
  const lowestScore = totalExams > 0 ? Math.min(...accuracies) : 0;
  const averageAccuracy = totalExams > 0 ? accuracies.reduce((sum, val) => sum + val, 0) / totalExams : 0;
  const totalAttempted = examHistory.reduce((sum, h) => sum + h.total_questions, 0);
  const lastExamDate = totalExams > 0 ? new Date(examHistory[0].exam_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never';

  // Format Recharts data
  const lineChartData = [...examHistory]
    .reverse()
    .map(h => ({
      name: new Date(h.exam_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      accuracy: Math.round(h.accuracy)
    }));

  const barChartData = sectionPerformance
    .filter(p => p.total_questions > 0)
    .map(p => ({
      name: p.displayName,
      accuracy: p.accuracy
    }));

  // Bar coloring function based on performance thresholds
  const getBarColor = (accuracy: number) => {
    if (accuracy >= 80) return '#22C55E'; // green
    if (accuracy >= 50) return '#F59E0B'; // yellow/orange
    return '#EF4444'; // red
  };


  // Filtered exam history by search query (topic name, slug, or date)
  const filteredExamHistory = useMemo(() => {
    const q = historySearchQuery.trim().toLowerCase();
    if (!q) return examHistory;
    return examHistory.filter(exam => {
      const dateStr = new Date(exam.exam_date)
        .toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        .toLowerCase();
      if (dateStr.includes(q)) return true;

      const sectionMatch = (exam.sections_used || []).some(sec => {
        const raw = sec.toLowerCase();
        const spaced = raw.replace(/-/g, ' ');
        return raw.includes(q) || spaced.includes(q);
      });
      if (sectionMatch) return true;

      return (exam.questions_data || []).some(qd => {
        const s = (qd.section_name || '').toLowerCase();
        return s.includes(q) || s.replace(/-/g, ' ').includes(q);
      });
    });
  }, [examHistory, historySearchQuery]);


  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full space-y-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-text-secondary">Crunching study telemetry...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 p-3 sm:p-4 space-y-3 max-w-6xl mx-auto w-full min-w-0 animate-fade-up">
      {/* Header View */}
      {!hideHeader && (
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="btn-pill bg-white hover:bg-slate-50 border border-border p-2 flex items-center justify-center text-text-secondary hover:text-text-primary shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-text-primary">Exam Analytics</h2>
            <p className="text-xs text-text-secondary mt-0.5">Evaluate study streaks, exam histories, and topic proficiency</p>
          </div>
        </div>
      )}

      {examHistory.length === 0 ? (
        <div className="bg-white border border-border rounded-2xl p-8 text-center shadow-2xs flex flex-col items-center justify-center">
          <div className="w-12 h-12 bg-slate-50 text-slate-400 border border-slate-100 rounded-2xl flex items-center justify-center mb-3">
            <Inbox className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-text-primary">No progress recorded yet</h3>
          <p className="text-xs text-text-secondary max-w-sm mt-1 mb-4">
            Take your first MCQ test in Exam Mode to activate detailed progress tracking and chart visualizers!
          </p>
        </div>
      ) : (
        <>
          {/* Summary Stats Cards Grid */}
          <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
            <div className="bg-white border border-border px-2.5 py-2 rounded-xl shadow-2xs hover:border-emerald-300 transition-colors">
              <span className="text-[9px] font-bold text-text-secondary uppercase">Best Score</span>
              <span className="block text-lg font-black text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">{Math.round(bestScore)}%</span>
            </div>
            <div className="bg-white border border-border px-2.5 py-2 rounded-xl shadow-2xs hover:border-rose-300 transition-colors">
              <span className="text-[9px] font-bold text-text-secondary uppercase">Lowest Score</span>
              <span className="block text-lg font-black text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">{Math.round(lowestScore)}%</span>
            </div>
            <div className="bg-white border border-border px-2.5 py-2 rounded-xl shadow-2xs hover:border-primary/40 transition-colors">
              <span className="text-[9px] font-bold text-text-secondary uppercase">Avg Accuracy</span>
              <span className="block text-lg font-black text-primary dark:text-emerald-400 mt-0.5 tabular-nums">{Math.round(averageAccuracy)}%</span>
            </div>
            <div className="bg-white border border-border px-2.5 py-2 rounded-xl shadow-2xs hover:border-teal-300 transition-colors">
              <span className="text-[9px] font-bold text-text-secondary uppercase">Questions</span>
              <span className="block text-lg font-black text-teal-700 dark:text-teal-400 mt-0.5 tabular-nums">{totalAttempted}</span>
            </div>
            <div className="bg-white border border-border px-2.5 py-2 rounded-xl shadow-2xs hover:border-primary/30 transition-colors">
              <span className="text-[9px] font-bold text-text-secondary uppercase">Total Exams</span>
              <span className="block text-lg font-black text-text-primary mt-0.5 tabular-nums">{totalExams}</span>
            </div>
            <div className="bg-white border border-border px-2.5 py-2 rounded-xl shadow-2xs hover:border-amber-300 transition-colors">
              <span className="text-[9px] font-bold text-text-secondary uppercase">Last Exam</span>
              <span className="block text-xs font-bold text-amber-700 dark:text-amber-400 mt-1 font-mono truncate">{lastExamDate}</span>
            </div>
          </section>

          {/* Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Trend Chart */}
            <div className="bg-white border border-border p-3 sm:p-3.5 rounded-xl shadow-2xs space-y-2 min-w-0 overflow-hidden">
              <div>
                <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">Accuracy Over Time</h3>
                <p className="text-[11px] text-text-secondary mt-0.5">Review progress trend across past exam attempts</p>
              </div>
              <div className="h-48 w-full min-w-0 pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={lineChartData}>
                    <XAxis dataKey="name" fontSize={9} tickLine={false} stroke="#6B8275" />
                    <YAxis domain={[0, 100]} fontSize={9} tickLine={false} stroke="#6B8275" />
                    <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} formatter={(v) => [`${v}%`, 'Accuracy']} />
                    <Line type="monotone" dataKey="accuracy" stroke="#1B5E43" strokeWidth={2.5} dot={{ r: 3, fill: '#1B5E43' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Proficiency Bar Chart */}
            <div className="bg-white border border-border p-3 sm:p-3.5 rounded-xl shadow-2xs space-y-2 min-w-0 overflow-hidden">
              <div>
                <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">Proficiency by Section</h3>
                <p className="text-[11px] text-text-secondary mt-0.5">Review average correct percentage split by categories</p>
              </div>
              <div className="h-48 w-full min-w-0 pt-1">
                {barChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barChartData} layout="vertical" margin={{ left: 5, right: 5 }}>
                      <XAxis type="number" domain={[0, 100]} fontSize={9} tickLine={false} stroke="#9CA3AF" />
                      <YAxis type="category" dataKey="name" fontSize={8} tickLine={false} stroke="#9CA3AF" width={85} />
                      <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} formatter={(v) => [`${v}%`, 'Accuracy']} />
                      <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} barSize={10}>
                        {barChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={getBarColor(entry.accuracy)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center">
                    <p className="text-xs text-text-secondary">Take an exam on multiple topics to unlock section-wise proficiency reports!</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Exam History Table */}
          <section className="space-y-2.5 min-w-0">
            <div className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-2.5 sm:p-3 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-text-primary tracking-tight">Exam History Logbook</h3>
                    <span className="text-[11px] font-medium text-text-secondary tabular-nums">
                      · {filteredExamHistory.length}{historySearchQuery.trim() ? ` of ${examHistory.length}` : ''} {filteredExamHistory.length === 1 ? 'attempt' : 'attempts'}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">Click any exam record to view the full report, topic graph & answers</p>
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-72 shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={historySearchQuery}
                    onChange={e => setHistorySearchQuery(e.target.value)}
                    placeholder="Search topic or date (e.g. root words)..."
                    className="w-full pl-8 pr-7 py-1.5 bg-slate-50 dark:bg-[#28282c] border border-border dark:border-slate-700 rounded-lg text-xs text-text-primary dark:text-white placeholder:text-slate-400 outline-hidden focus:border-primary transition-colors"
                  />
                  {historySearchQuery && (
                    <button
                      type="button"
                      onClick={() => setHistorySearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white border border-border rounded-xl overflow-hidden shadow-2xs">
              {filteredExamHistory.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs font-semibold text-text-secondary">
                    No exam records found matching "{historySearchQuery}"
                  </p>
                  <button
                    type="button"
                    onClick={() => setHistorySearchQuery('')}
                    className="btn-pill px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-semibold text-text-primary"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="bg-slate-50 text-text-secondary font-bold border-b border-border select-none">
                    <tr>
                      <th className="px-3 py-2.5">Date & Time</th>
                      <th className="px-3 py-2.5">Topics Attempted</th>
                      <th className="px-3 py-2.5 text-center">Total Qs</th>
                      <th className="px-3 py-2.5 text-center text-emerald-600">Correct</th>
                      <th className="px-3 py-2.5 text-center text-rose-600">Wrong</th>
                      <th className="px-3 py-2.5 text-center text-slate-500">Skipped</th>
                      <th className="px-3 py-2.5 text-right">Net Score</th>
                      <th className="px-3 py-2.5 text-right">Accuracy %</th>
                      <th className="px-3 py-2.5 w-24 text-center">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-text-primary">
                    {filteredExamHistory.map((exam) => {
                      const dateStr = new Date(exam.exam_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                      const netScore = exam.marks_obtained !== undefined ? exam.marks_obtained : exam.correct_count;
                      return (
                        <tr
                          key={exam.id}
                          onClick={() => {
                            if (onOpenPrintableReport) {
                              onOpenPrintableReport(exam);
                            } else {
                              setReviewExam(exam);
                            }
                          }}
                          className="hover:bg-slate-50/70 cursor-pointer transition-colors group"
                        >
                          <td className="px-3 py-2.5 font-mono font-bold text-slate-700 whitespace-nowrap">{dateStr}</td>
                          <td className="px-3 py-2.5 min-w-[160px] max-w-xs">
                            <div className="flex flex-wrap gap-1">
                              {exam.sections_used.map((sec, i) => (
                                <span key={i} className="inline-block px-1.5 py-0.2 rounded bg-slate-100 text-[8px] font-bold text-text-secondary uppercase">
                                  {sec.replace(/-/g, ' ')}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono">{exam.total_questions}</td>
                          <td className="px-3 py-2.5 text-center font-mono text-emerald-600">{exam.correct_count}</td>
                          <td className="px-3 py-2.5 text-center font-mono text-rose-600">{exam.wrong_count}</td>
                          <td className="px-3 py-2.5 text-center font-mono text-slate-400">{exam.skipped_count}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-700 font-mono">
                            {netScore}/{exam.total_questions}
                            {(exam.negative_mark_rate || 0) > 0 && (
                              <span className="block text-[9px] text-rose-500 font-normal">-{exam.negative_mark_rate}/w</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-primary font-mono">{Math.round(exam.accuracy)}%</td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary dark:bg-emerald-950/60 dark:text-emerald-300 group-hover:bg-primary group-hover:text-white transition-colors text-[10px] font-bold">
                              <span>View</span>
                              <ChevronRight className="w-3 h-3" />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* 4. Sliding Modal Review Answers */}
      {reviewExam && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-end z-50">
          <div className="bg-white w-full max-w-2xl h-full max-h-[100dvh] shadow-2xl flex flex-col justify-between animate-fade-up">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-text-primary tracking-tight">Review MCQ Answers sheet</h3>
                <p className="text-[11px] text-text-secondary mt-0.5 font-mono truncate">
                  EXAM TAKEN: {new Date(reviewExam.exam_date).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <button
                onClick={() => setReviewExam(null)}
                className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Question Breakdown List */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-center mb-4 text-xs font-bold">
                <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-2xl">
                  <span className="block text-lg font-black text-slate-800">{reviewExam.total_questions}</span>
                  <span className="text-[9px] text-text-secondary uppercase">Questions</span>
                </div>
                <div className="bg-emerald-50 border border-emerald-100/50 p-2.5 rounded-2xl">
                  <span className="block text-lg font-black text-emerald-600">{reviewExam.correct_count}</span>
                  <span className="text-[9px] text-emerald-700 uppercase">Correct</span>
                </div>
                <div className="bg-rose-50 border border-rose-100/50 p-2.5 rounded-2xl">
                  <span className="block text-lg font-black text-rose-600">{reviewExam.wrong_count}</span>
                  <span className="text-[9px] text-rose-700 uppercase">Wrong</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-2xl">
                  <span className="block text-lg font-black text-slate-600">{reviewExam.skipped_count}</span>
                  <span className="text-[9px] text-slate-500 uppercase">Skipped</span>
                </div>
              </div>

              {reviewExam.questions_data.map((q, idx) => {
                const isCorrect = q.selected_answer === q.correct_answer;
                const isSkipped = !q.selected_answer;

                return (
                  <div key={idx} className="border border-slate-100 rounded-3xl p-4 space-y-3 bg-white text-xs">
                    <div className="flex items-start gap-2">
                      <span className="font-mono bg-slate-100 text-text-secondary font-bold text-[9px] px-1.5 py-0.5 rounded mt-0.5 shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <h4 className="font-extrabold text-text-primary leading-tight">{q.question_text}</h4>
                        <span className="inline-block text-[8px] font-bold text-text-secondary bg-slate-50 px-1 py-0.5 rounded font-mono uppercase mt-1">
                          {q.section_name.replace(/-/g, ' ')}
                        </span>
                      </div>
                    </div>

                    {/* Displays */}
                    <div className="space-y-1.5">
                      {q.options && q.options.map((opt, oIdx) => {
                        const optionLetter = String.fromCharCode(65 + oIdx);
                        const isCorrectOpt = opt === q.correct_answer;
                        const isSelectedOpt = opt === q.selected_answer;

                        let cardStyle = 'bg-white border-slate-100 text-text-secondary';
                        let circleStyle = 'bg-slate-50 text-text-secondary border-slate-200';

                        if (isCorrectOpt) {
                          cardStyle = 'bg-emerald-50/50 border-emerald-200 text-emerald-900 font-semibold';
                          circleStyle = 'bg-emerald-600 text-white border-emerald-600';
                        } else if (isSelectedOpt && !isCorrectOpt) {
                          cardStyle = 'bg-rose-50/50 border-rose-200 text-rose-900 font-semibold';
                          circleStyle = 'bg-rose-600 text-white border-rose-600';
                        }

                        return (
                          <div key={oIdx} className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-colors ${cardStyle}`}>
                            <div className={`w-5 h-5 rounded-lg border flex items-center justify-center font-bold font-mono text-[9px] shrink-0 ${circleStyle}`}>
                              {optionLetter}
                            </div>
                            <span>{opt}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Indicators */}
                    <div className="flex items-center gap-2 text-[10px] border-t border-slate-50 pt-2 font-semibold">
                      {isSkipped ? (
                        <span className="text-slate-500 flex items-center gap-1">
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>Skipped MCQ Question</span>
                        </span>
                      ) : isCorrect ? (
                        <span className="text-emerald-600 flex items-center gap-1">
                          <Smile className="w-3.5 h-3.5" />
                          <span>You got this right!</span>
                        </span>
                      ) : (
                        <span className="text-rose-600 flex items-center gap-1">
                          <Frown className="w-3.5 h-3.5" />
                          <span>Incorrect: Correct is "{q.correct_answer}"</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
              {onOpenPrintableReport && (
                <button
                  onClick={() => {
                    const selected = reviewExam;
                    setReviewExam(null);
                    onOpenPrintableReport(selected);
                  }}
                  className="btn-pill bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 text-xs font-bold shadow-sm shadow-emerald-600/20 flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Full Report & Print PDF</span>
                </button>
              )}
              <button
                onClick={() => setReviewExam(null)}
                className="btn-pill bg-primary hover:bg-primary-light text-white px-6 py-2.5 text-xs font-bold"
              >
                Close Review Sheet
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
