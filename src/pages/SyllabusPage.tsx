import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Circle,
  ChevronRight,
  Printer,
  RotateCcw,
  X,
  ScrollText,
  Award,
  FileText,
  BookOpen
} from 'lucide-react';
import { api } from '../api';
import {
  ExamSyllabus,
  ExamSyllabusPart,
  SyllabusSubject,
  SyllabusTopicItem
} from '../types';

type SyllabusPartKey = 'preliminary' | 'written';

interface SyllabusPageProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

function getPartSummary(part?: ExamSyllabusPart) {
  const subjects = part?.subjects || [];
  let totalTopics = 0;
  let completedTopics = 0;

  subjects.forEach(sub => {
    (sub.topics || []).forEach(top => {
      totalTopics += 1;
      if (top.completed) completedTopics += 1;
    });
  });

  return {
    subjectCount: subjects.length,
    totalTopics,
    completedTopics
  };
}

export function SyllabusPage({ onBack, showToast }: SyllabusPageProps) {
  const [syllabuses, setSyllabuses] = useState<ExamSyllabus[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeExamId, setActiveExamId] = useState<string>('');
  const [openDropdowns, setOpenDropdowns] = useState<Record<SyllabusPartKey, boolean>>({
    preliminary: false,
    written: false
  });
  const [collapsedSubjects, setCollapsedSubjects] = useState<Record<string, boolean>>({});

  // Target part for modals/actions
  const [modalPart, setModalPart] = useState<SyllabusPartKey>('preliminary');

  // Exam modal state
  const [showExamModal, setShowExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamSyllabus | null>(null);
  const [examFormData, setExamFormData] = useState({
    title: '',
    shortCode: '',
    organization: '',
    notes: '',
    preliMarks: '100',
    preliDuration: '1 Hour',
    preliFormat: 'MCQ (0.25 negative marking per incorrect answer)',
    writtenMarks: '200',
    writtenDuration: '2 Hours',
    writtenFormat: 'Descriptive & Problem Solving'
  });

  // Subject modal state
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<{
    id: string;
    name: string;
    totalMarks: string | number;
    notes?: string;
  } | null>(null);
  const [subjectFormData, setSubjectFormData] = useState({
    name: '',
    totalMarks: '',
    notes: ''
  });

  // Topic modal state
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [topicTargetSubjectId, setTopicTargetSubjectId] = useState<string>('');
  const [newSubjectNameForTopic, setNewSubjectNameForTopic] = useState<string>('');
  const [editingTopic, setEditingTopic] = useState<{
    id: string;
    title: string;
    marks: string | number;
    details: string;
  } | null>(null);
  const [topicFormData, setTopicFormData] = useState({
    title: '',
    marks: '',
    details: ''
  });

  const loadSyllabuses = async (keepActiveId?: string) => {
    try {
      setLoading(true);
      const res = await api.getSyllabuses();
      const list = res.syllabuses || [];
      setSyllabuses(list);
      if (list.length > 0) {
        if (keepActiveId && list.some(e => e.id === keepActiveId)) {
          setActiveExamId(keepActiveId);
        } else if (!activeExamId || !list.some(e => e.id === activeExamId)) {
          setActiveExamId(list[0].id);
        }
      } else {
        setActiveExamId('');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Failed to load syllabus data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSyllabuses();
  }, []);

  const activeExam = useMemo(() => {
    return syllabuses.find(e => e.id === activeExamId) || syllabuses[0] || null;
  }, [syllabuses, activeExamId]);

  const handleSelectExam = (examId: string) => {
    setActiveExamId(examId);
    if (examId !== activeExamId) {
      setOpenDropdowns({ preliminary: false, written: false });
    }
  };

  const togglePartDropdown = (part: SyllabusPartKey) => {
    setOpenDropdowns(prev => ({
      ...prev,
      [part]: !prev[part]
    }));
  };

  const toggleSubjectCollapse = (part: SyllabusPartKey, subjectId: string) => {
    const key = `${part}:${subjectId}`;
    setCollapsedSubjects(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleToggleTopic = async (part: SyllabusPartKey, subjectId: string, topicId: string) => {
    if (!activeExam) return;

    try {
      setSyllabuses(prev =>
        prev.map(exam => {
          if (exam.id !== activeExam.id) return exam;
          const partObj = exam[part];
          const updatedSubjects = (partObj.subjects || []).map(sub => {
            if (sub.id !== subjectId) return sub;
            const updatedTopics = (sub.topics || []).map(t => {
              if (t.id !== topicId) return t;
              const nextStatus = !t.completed;
              return {
                ...t,
                completed: nextStatus,
                completed_at: nextStatus ? new Date().toISOString() : null
              };
            });
            return { ...sub, topics: updatedTopics };
          });

          return {
            ...exam,
            [part]: { ...partObj, subjects: updatedSubjects }
          };
        })
      );

      const res = await api.toggleSyllabusTopic(activeExam.id, part, subjectId, topicId);
      if (res.completed) {
        showToast('Topic marked as completed!', 'success');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Failed to update topic status.', 'error');
      loadSyllabuses(activeExam.id);
    }
  };

  // ==================== EXAM MODAL HANDLERS ====================
  const openAddExamModal = () => {
    setEditingExam(null);
    setExamFormData({
      title: '',
      shortCode: '',
      organization: '',
      notes: '',
      preliMarks: '100',
      preliDuration: '1 Hour',
      preliFormat: 'MCQ (0.25 negative marking per incorrect answer)',
      writtenMarks: '200',
      writtenDuration: '2 Hours',
      writtenFormat: 'Descriptive & Problem Solving'
    });
    setShowExamModal(true);
  };

  const openEditExamModal = (exam: ExamSyllabus) => {
    setEditingExam(exam);
    setExamFormData({
      title: exam.title,
      shortCode: exam.shortCode || '',
      organization: exam.organization || '',
      notes: exam.notes || '',
      preliMarks: String(exam.preliminary?.totalMarks ?? 100),
      preliDuration: exam.preliminary?.duration || '1 Hour',
      preliFormat: exam.preliminary?.format || 'MCQ',
      writtenMarks: String(exam.written?.totalMarks ?? 200),
      writtenDuration: exam.written?.duration || '2 Hours',
      writtenFormat: exam.written?.format || 'Descriptive Examination'
    });
    setShowExamModal(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examFormData.title.trim()) {
      showToast('Exam title is required!', 'warning');
      return;
    }

    try {
      if (editingExam) {
        await api.updateSyllabus(editingExam.id, {
          title: examFormData.title.trim(),
          shortCode: examFormData.shortCode.trim() || examFormData.title.trim().substring(0, 6).toUpperCase(),
          organization: examFormData.organization.trim(),
          notes: examFormData.notes.trim(),
          preliminary: {
            ...editingExam.preliminary,
            totalMarks: Number(examFormData.preliMarks) || examFormData.preliMarks,
            duration: examFormData.preliDuration,
            format: examFormData.preliFormat
          },
          written: {
            ...editingExam.written,
            totalMarks: Number(examFormData.writtenMarks) || examFormData.writtenMarks,
            duration: examFormData.writtenDuration,
            format: examFormData.writtenFormat
          }
        });
        showToast('Exam syllabus updated successfully!', 'success');
        loadSyllabuses(editingExam.id);
      } else {
        const res = await api.createSyllabus({
          title: examFormData.title.trim(),
          shortCode: examFormData.shortCode.trim() || examFormData.title.trim().substring(0, 6).toUpperCase(),
          organization: examFormData.organization.trim(),
          notes: examFormData.notes.trim(),
          preliminary: {
            totalMarks: Number(examFormData.preliMarks) || 100,
            duration: examFormData.preliDuration,
            format: examFormData.preliFormat,
            subjects: []
          },
          written: {
            totalMarks: Number(examFormData.writtenMarks) || 200,
            duration: examFormData.writtenDuration,
            format: examFormData.writtenFormat,
            subjects: []
          }
        });
        showToast('New exam syllabus added successfully!', 'success');
        loadSyllabuses(res.syllabus.id);
      }
      setShowExamModal(false);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save exam syllabus.', 'error');
    }
  };

  const handleDeleteExam = async (exam: ExamSyllabus) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${exam.title}" and all its syllabus topics?`);
    if (!confirmed) return;

    try {
      await api.deleteSyllabus(exam.id);
      showToast('Exam syllabus deleted successfully.', 'success');
      loadSyllabuses();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to delete exam.', 'error');
    }
  };

  // ==================== SUBJECT MODAL HANDLERS ====================
  const openAddSubjectModal = (part: SyllabusPartKey) => {
    setModalPart(part);
    setEditingSubject(null);
    setSubjectFormData({ name: '', totalMarks: '', notes: '' });
    setShowSubjectModal(true);
  };

  const openEditSubjectModal = (part: SyllabusPartKey, sub: SyllabusSubject) => {
    setModalPart(part);
    setEditingSubject({ id: sub.id, name: sub.name, totalMarks: sub.totalMarks ?? '', notes: sub.notes ?? '' });
    setSubjectFormData({ name: sub.name, totalMarks: String(sub.totalMarks ?? ''), notes: sub.notes || '' });
    setShowSubjectModal(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam) return;
    if (!subjectFormData.name.trim()) {
      showToast('Subject name is required!', 'warning');
      return;
    }

    try {
      const marksVal = subjectFormData.totalMarks ? (Number(subjectFormData.totalMarks) || subjectFormData.totalMarks) : '';
      if (editingSubject) {
        await api.editSyllabusSubject(activeExam.id, modalPart, editingSubject.id, {
          name: subjectFormData.name.trim(),
          totalMarks: marksVal,
          notes: subjectFormData.notes.trim()
        });
        showToast('Subject updated successfully!', 'success');
      } else {
        await api.addSyllabusSubject(activeExam.id, modalPart, {
          name: subjectFormData.name.trim(),
          totalMarks: marksVal,
          notes: subjectFormData.notes.trim()
        });
        showToast('New subject added successfully!', 'success');
      }
      setOpenDropdowns(prev => ({ ...prev, [modalPart]: true }));
      setShowSubjectModal(false);
      loadSyllabuses(activeExam.id);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save subject.', 'error');
    }
  };

  const handleDeleteSubject = async (part: SyllabusPartKey, subject: SyllabusSubject) => {
    if (!activeExam) return;
    const confirmed = window.confirm(`Are you sure you want to delete "${subject.name}" and all its topics?`);
    if (!confirmed) return;

    try {
      await api.deleteSyllabusSubject(activeExam.id, part, subject.id);
      showToast('Subject deleted successfully.', 'success');
      loadSyllabuses(activeExam.id);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to delete subject.', 'error');
    }
  };

  // ==================== TOPIC MODAL HANDLERS ====================
  const openAddTopicModal = (part: SyllabusPartKey, subjectId?: string) => {
    if (!activeExam) return;
    const partSubjects = activeExam[part]?.subjects || [];
    setModalPart(part);
    setEditingTopic(null);
    setTopicFormData({ title: '', marks: '', details: '' });

    if (subjectId) {
      setTopicTargetSubjectId(subjectId);
      setNewSubjectNameForTopic('');
    } else if (partSubjects.length > 0) {
      setTopicTargetSubjectId(partSubjects[0].id);
      setNewSubjectNameForTopic('');
    } else {
      setTopicTargetSubjectId('__new__');
      setNewSubjectNameForTopic('General');
    }
    setShowTopicModal(true);
  };

  const openEditTopicModal = (part: SyllabusPartKey, subjectId: string, topic: SyllabusTopicItem) => {
    setModalPart(part);
    setTopicTargetSubjectId(subjectId);
    setNewSubjectNameForTopic('');
    setEditingTopic({
      id: topic.id,
      title: topic.title,
      marks: topic.marks ?? '',
      details: topic.details || ''
    });
    setTopicFormData({
      title: topic.title,
      marks: String(topic.marks ?? ''),
      details: topic.details || ''
    });
    setShowTopicModal(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam) return;
    if (!topicFormData.title.trim()) {
      showToast('Topic title is required!', 'warning');
      return;
    }

    try {
      const marksVal = topicFormData.marks ? (Number(topicFormData.marks) || topicFormData.marks) : 0;

      if (editingTopic) {
        if (!topicTargetSubjectId) return;
        await api.editSyllabusTopic(activeExam.id, modalPart, topicTargetSubjectId, editingTopic.id, {
          title: topicFormData.title.trim(),
          marks: marksVal,
          details: topicFormData.details.trim()
        });
        showToast('Topic updated successfully!', 'success');
      } else {
        let resolvedSubjectId = topicTargetSubjectId;
        if (!resolvedSubjectId || resolvedSubjectId === '__new__') {
          const subjectName = newSubjectNameForTopic.trim() || 'General';
          const createdSub = await api.addSyllabusSubject(activeExam.id, modalPart, {
            name: subjectName,
            totalMarks: '',
            notes: ''
          });
          resolvedSubjectId = createdSub.subject.id;
        }

        await api.addSyllabusTopic(activeExam.id, modalPart, resolvedSubjectId, {
          title: topicFormData.title.trim(),
          marks: marksVal,
          details: topicFormData.details.trim()
        });
        showToast('New topic added successfully!', 'success');
      }

      setOpenDropdowns(prev => ({ ...prev, [modalPart]: true }));
      setShowTopicModal(false);
      loadSyllabuses(activeExam.id);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save topic.', 'error');
    }
  };

  const handleDeleteTopic = async (part: SyllabusPartKey, subjectId: string, topic: SyllabusTopicItem) => {
    if (!activeExam) return;
    const confirmed = window.confirm(`Are you sure you want to delete topic "${topic.title}"?`);
    if (!confirmed) return;

    try {
      await api.deleteSyllabusTopic(activeExam.id, part, subjectId, topic.id);
      showToast('Topic deleted successfully.', 'success');
      loadSyllabuses(activeExam.id);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to delete topic.', 'error');
    }
  };

  const handleResetDefaults = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to reset all syllabuses to default BCS, Bank, and Primary Teacher templates? Any custom changes will be overwritten.'
    );
    if (!confirmed) return;

    try {
      await api.resetSyllabusesToDefault();
      showToast('Syllabuses successfully reset to defaults!', 'success');
      loadSyllabuses();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to reset syllabuses.', 'error');
    }
  };

  const modalPartSubjects = useMemo(() => {
    if (!activeExam) return [];
    return activeExam[modalPart]?.subjects || [];
  }, [activeExam, modalPart]);

  const renderPartDropdown = (part: SyllabusPartKey) => {
    if (!activeExam) return null;
    const partData = activeExam[part];
    const subjects = partData?.subjects || [];
    const summary = getPartSummary(partData);
    const isOpen = openDropdowns[part];
    const isPreliminary = part === 'preliminary';
    const label = isPreliminary ? 'Preliminary Topics' : 'Written Topics';
    const totalMarks = partData?.totalMarks ?? (isPreliminary ? 100 : 200);

    return (
      <section
        key={part}
        className="bg-white dark:bg-[#202022] rounded-xl border border-border dark:border-slate-800 shadow-2xs overflow-hidden transition-colors"
      >
        {/* Dropdown Header Bar */}
        <div
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
          onClick={() => togglePartDropdown(part)}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              togglePartDropdown(part);
            }
          }}
          className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer select-none hover:bg-slate-50/70 dark:hover:bg-[#26262a] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <ChevronRight
              className={`w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-150 shrink-0 ${
                isOpen ? 'rotate-90 text-primary dark:text-emerald-400' : ''
              }`}
            />
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                isPreliminary
                  ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {isPreliminary ? <Award className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white">
                  {label}
                </h2>
                <span className="text-[11px] text-text-secondary dark:text-slate-400 tabular-nums">
                  {totalMarks}M · {summary.subjectCount} {summary.subjectCount === 1 ? 'Subject' : 'Subjects'} · {summary.completedTopics}/{summary.totalTopics} Topics
                </span>
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-1.5 self-end sm:self-auto shrink-0"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => openAddSubjectModal(part)}
              className="btn-pill px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Add Subject</span>
            </button>
            <button
              type="button"
              onClick={() => openAddTopicModal(part)}
              className="btn-pill px-3 py-1 bg-primary hover:bg-primary-hover text-white rounded-full text-[11px] font-bold shadow-2xs whitespace-nowrap shrink-0"
            >
              <Plus className="w-3 h-3" />
              <span>Add Topic</span>
            </button>
          </div>
        </div>

        {/* Expanded Dropdown Content */}
        {isOpen && (
          <div className="border-t border-border/70 dark:border-slate-800 p-2 sm:p-2.5 bg-slate-50/40 dark:bg-[#18181a]/50 space-y-2">
            {subjects.length === 0 ? (
              <div className="bg-white dark:bg-[#202022] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center space-y-2">
                <BookOpen className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  No {isPreliminary ? 'Preliminary' : 'Written'} topics added yet.
                </p>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openAddTopicModal(part)}
                    className="btn-pill px-3 py-1 bg-primary hover:bg-primary-hover text-white rounded-full text-[11px] font-bold shadow-2xs"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add {isPreliminary ? 'Preliminary' : 'Written'} Topic</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddSubjectModal(part)}
                    className="btn-pill px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Subject</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {subjects.map(subject => {
                  const isSubjectCollapsed = Boolean(collapsedSubjects[`${part}:${subject.id}`]);
                  const topics = subject.topics || [];
                  const completedCount = topics.filter(t => t.completed).length;
                  const totalCount = topics.length;

                  return (
                    <div
                      key={subject.id}
                      className="bg-white dark:bg-[#202022] rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden"
                    >
                      {/* Subject Header */}
                      <div
                        onClick={() => toggleSubjectCollapse(part, subject.id)}
                        className="p-2.5 bg-white dark:bg-[#202022] hover:bg-slate-50/70 dark:hover:bg-[#26262a] border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-2 cursor-pointer select-none transition-colors"
                      >
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <span className="p-0.5 mt-0.5 text-slate-400 dark:text-slate-500 shrink-0">
                            <ChevronRight
                              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                isSubjectCollapsed ? '' : 'rotate-90'
                              }`}
                            />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white break-words">
                                {subject.name}
                              </h3>
                              {subject.totalMarks !== undefined && subject.totalMarks !== '' && (
                                <span className="text-[10.5px] font-bold text-primary dark:text-emerald-400 shrink-0 tabular-nums">
                                  · {subject.totalMarks} Marks
                                </span>
                              )}
                              <span className="text-[10.5px] text-slate-400 dark:text-slate-500 font-medium shrink-0 tabular-nums">
                                · {completedCount}/{totalCount} topics
                              </span>
                            </div>

                            {subject.notes && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug whitespace-pre-line break-words">
                                {subject.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Subject Actions */}
                        <div
                          className="flex items-center gap-1 self-end sm:self-auto shrink-0 flex-wrap"
                          onClick={e => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openEditSubjectModal(part, subject)}
                            className={`btn-pill px-2.5 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                              subject.notes
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                            title={subject.notes ? 'Edit note' : 'Add note'}
                          >
                            <FileText className={`w-3 h-3 ${subject.notes ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                            <span className="hidden sm:inline">{subject.notes ? 'Edit Note' : 'Note'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openAddTopicModal(part, subject.id)}
                            className="btn-pill px-2.5 py-0.5 bg-primary hover:bg-primary-hover text-white rounded-full text-[11px] font-semibold shadow-2xs"
                            title="Add topic"
                          >
                            <Plus className="w-3 h-3 text-white" />
                            <span className="hidden sm:inline">Add Topic</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditSubjectModal(part, subject)}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                            title="Edit Subject"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteSubject(part, subject)}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors"
                            title="Delete Subject"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Topics List */}
                      {!isSubjectCollapsed && (
                        <div className="p-2 space-y-1.5 bg-slate-50/40 dark:bg-[#18181a]/40">
                          {topics.length === 0 ? (
                            <div className="py-2.5 text-center text-xs text-slate-400 dark:text-slate-500">
                              No topics added yet.
                              <button
                                type="button"
                                onClick={() => openAddTopicModal(part, subject.id)}
                                className="text-primary dark:text-emerald-400 font-semibold hover:underline ml-1"
                              >
                                Add Topic
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              {topics.map((topic, index) => {
                                const isDone = Boolean(topic.completed);

                                return (
                                  <div
                                    key={topic.id}
                                    className={`px-2.5 py-2 rounded-lg border transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-2 ${
                                      isDone
                                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900/50'
                                        : 'bg-white dark:bg-[#252528] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                    }`}
                                  >
                                    <div className="flex items-start gap-2 flex-1 min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleTopic(part, subject.id, topic.id)}
                                        className="mt-0.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors shrink-0"
                                        title={isDone ? 'Completed' : 'Mark completed'}
                                      >
                                        {isDone ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 fill-emerald-100 dark:fill-emerald-950/50" />
                                        ) : (
                                          <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 hover:text-slate-500" />
                                        )}
                                      </button>

                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-baseline gap-1.5 flex-wrap">
                                          <span className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                                            {index + 1}.
                                          </span>
                                          <span
                                            className={`text-xs font-semibold break-words ${
                                              isDone ? 'text-slate-500 dark:text-slate-500 line-through' : 'text-slate-900 dark:text-white'
                                            }`}
                                          >
                                            {topic.title}
                                          </span>
                                        </div>
                                        {topic.details && (
                                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug break-words">
                                            {topic.details}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                                      <span className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/80 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded-lg text-[10.5px] font-bold shrink-0 tabular-nums">
                                        {topic.marks} Marks
                                      </span>

                                      <div className="flex items-center gap-0.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => openEditTopicModal(part, subject.id, topic)}
                                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
                                          title="Edit Topic"
                                        >
                                          <Edit3 className="w-3 h-3" />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleDeleteTopic(part, subject.id, topic)}
                                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md transition-colors"
                                          title="Delete Topic"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    );
  };

  return (
    <>
    <div className="flex-1 p-3 sm:p-4 space-y-3 max-w-6xl mx-auto w-full min-w-0 animate-fade-up">
      {/* Minimal Top Header */}
      <div className="bg-white dark:bg-[#202022] rounded-xl border border-border dark:border-slate-800 px-3 py-2.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            className="btn-pill p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full transition-colors shrink-0"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-7 h-7 rounded-lg bg-primary text-white flex items-center justify-center shadow-2xs shrink-0">
            <ScrollText className="w-3.5 h-3.5 text-amber-200 dark:text-white" />
          </div>
          <h1 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white tracking-tight truncate">
            Exam Syllabus & Marks Distribution
          </h1>
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-pill px-2.5 py-1 text-slate-700 dark:text-slate-200 bg-white dark:bg-[#28282c] hover:bg-slate-50 dark:hover:bg-[#323238] rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-semibold whitespace-nowrap shrink-0"
            title="Print or Save PDF"
          >
            <Printer className="w-3 h-3" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="btn-pill px-2.5 py-1 text-slate-600 dark:text-slate-300 hover:text-amber-800 dark:hover:text-amber-400 bg-white dark:bg-[#28282c] hover:bg-amber-50/70 dark:hover:bg-amber-950/30 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-semibold whitespace-nowrap shrink-0"
            title="Reset to default syllabuses"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={openAddExamModal}
            className="btn-pill px-3 py-1 bg-primary hover:bg-primary-hover text-white rounded-full text-[11px] font-bold shadow-2xs whitespace-nowrap shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>New Exam</span>
          </button>
        </div>
      </div>

      {/* 1. Select Examination Tiles */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-text-secondary dark:text-slate-400 px-0.5">
          <span className="font-semibold uppercase tracking-wider text-[10px]">Select Examination</span>
          <span className="tabular-nums">{syllabuses.length} {syllabuses.length === 1 ? 'Exam' : 'Exams'}</span>
        </div>

        {!loading && syllabuses.length === 0 ? (
          <div className="bg-white dark:bg-[#202022] border border-dashed border-border dark:border-slate-800 rounded-xl p-5 text-center space-y-2.5 shadow-2xs">
            <ScrollText className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-text-primary dark:text-white">
                No Exam Syllabuses Yet
              </h3>
              <p className="text-xs text-text-secondary dark:text-slate-400 max-w-md mx-auto">
                Create a custom exam syllabus or restore the default templates.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={openAddExamModal}
                className="btn-pill px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-bold shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Exam</span>
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="btn-pill px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Defaults</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {syllabuses.map(exam => {
              const isSelected = exam.id === activeExam?.id;
              const preliTotal = exam.preliminary?.totalMarks ?? 100;
              const writtenTotal = exam.written?.totalMarks ?? 200;

              return (
                <div
                  key={exam.id}
                  onClick={() => handleSelectExam(exam.id)}
                  className={`p-2.5 rounded-xl cursor-pointer border transition-colors relative group text-left min-w-0 ${
                    isSelected
                      ? 'bg-white border-primary ring-1 ring-primary/80 dark:bg-[#192721] dark:border-emerald-400 dark:ring-emerald-400'
                      : 'bg-white/90 hover:bg-white border-border hover:border-slate-300 dark:bg-[#202022] dark:border-slate-800 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            isSelected
                              ? 'bg-primary text-white'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {exam.shortCode || 'EXAM'}
                        </span>
                        {exam.organization && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate min-w-0">
                            {exam.organization}
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-xs text-text-primary dark:text-white mt-1 truncate">
                        {exam.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-0.5 opacity-100 sm:opacity-70 sm:group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          openEditExamModal(exam);
                        }}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md transition-colors"
                        title="Edit exam details"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          handleDeleteExam(exam);
                        }}
                        className="p-1 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-colors"
                        title="Delete exam"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 pt-1.5 border-t border-border/70 dark:border-slate-800 flex items-center justify-between text-[10.5px] text-text-secondary dark:text-slate-400 tabular-nums">
                    <span>
                      Preli: <strong className="text-slate-800 dark:text-slate-200">{preliTotal}M</strong>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">·</span>
                    <span>
                      Written: <strong className="text-slate-800 dark:text-slate-200">{writtenTotal}M</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Two Dropdown Boxes for Active Examination (Preliminary & Written) */}
      {activeExam && (
        <div className="space-y-2">
          {renderPartDropdown('preliminary')}
          {renderPartDropdown('written')}
        </div>
      )}
    </div>

      {/* ==================== EXAM MODAL ==================== */}
      {showExamModal && (
        <div className="fixed inset-0 z-[60] bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white dark:bg-[#202022] rounded-2xl sm:rounded-3xl w-full max-w-lg p-4 sm:p-6 shadow-2xl border border-slate-100 dark:border-slate-800 max-h-[90dvh] overflow-y-auto animate-fade-up">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4 gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                {editingExam ? 'Edit Exam Syllabus Information' : 'Create New Exam Syllabus'}
              </h3>
              <button
                type="button"
                onClick={() => setShowExamModal(false)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveExam} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Exam Full Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 47th BCS or Combined Bank Senior Officer"
                  value={examFormData.title}
                  onChange={e => setExamFormData({ ...examFormData, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Short Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BCS, Bank, DPE"
                    value={examFormData.shortCode}
                    onChange={e => setExamFormData({ ...examFormData, shortCode: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Recruiting Organization / Commission
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BPSC, Bangladesh Bank"
                    value={examFormData.organization}
                    onChange={e => setExamFormData({ ...examFormData, organization: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                  />
                </div>
              </div>

              <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-2xl space-y-2.5">
                <span className="font-bold text-blue-900 dark:text-blue-300 block text-xs">
                  Preliminary Structure
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[11px] font-medium mb-1">Total Marks</label>
                    <input
                      type="text"
                      placeholder="e.g. 200"
                      value={examFormData.preliMarks}
                      onChange={e => setExamFormData({ ...examFormData, preliMarks: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[11px] font-medium mb-1">Duration / Time</label>
                    <input
                      type="text"
                      placeholder="e.g. 2 Hours"
                      value={examFormData.preliDuration}
                      onChange={e => setExamFormData({ ...examFormData, preliDuration: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[11px] font-medium mb-1">Exam Format</label>
                    <input
                      type="text"
                      placeholder="e.g. MCQ"
                      value={examFormData.preliFormat}
                      onChange={e => setExamFormData({ ...examFormData, preliFormat: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-2xl space-y-2.5">
                <span className="font-bold text-emerald-900 dark:text-emerald-300 block text-xs">
                  Written Structure
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[11px] font-medium mb-1">Total Marks</label>
                    <input
                      type="text"
                      placeholder="e.g. 900 or 200"
                      value={examFormData.writtenMarks}
                      onChange={e => setExamFormData({ ...examFormData, writtenMarks: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[11px] font-medium mb-1">Duration / Time</label>
                    <input
                      type="text"
                      placeholder="e.g. 3 Hours"
                      value={examFormData.writtenDuration}
                      onChange={e => setExamFormData({ ...examFormData, writtenDuration: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[11px] font-medium mb-1">Exam Format</label>
                    <input
                      type="text"
                      placeholder="e.g. Descriptive"
                      value={examFormData.writtenFormat}
                      onChange={e => setExamFormData({ ...examFormData, writtenFormat: e.target.value })}
                      className="w-full p-2 bg-white dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Exam strategy notes or guidelines..."
                  value={examFormData.notes}
                  onChange={e => setExamFormData({ ...examFormData, notes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                />
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  className="btn-pill flex-1 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-full font-bold shadow-md"
                >
                  {editingExam ? 'Save Changes' : 'Create Exam Syllabus'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowExamModal(false)}
                  className="btn-pill px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== SUBJECT MODAL ==================== */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-[60] bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white dark:bg-[#202022] rounded-2xl sm:rounded-3xl w-full max-w-md p-4 sm:p-6 max-h-[90dvh] overflow-y-auto shadow-2xl border border-slate-100 dark:border-slate-800 animate-fade-up">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingSubject
                  ? `Edit ${modalPart === 'preliminary' ? 'Preliminary' : 'Written'} Subject`
                  : `Add Subject to ${modalPart === 'preliminary' ? 'Preliminary' : 'Written'}`}
              </h3>
              <button
                type="button"
                onClick={() => setShowSubjectModal(false)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bengali Language & Literature, Mathematics"
                  value={subjectFormData.name}
                  onChange={e => setSubjectFormData({ ...subjectFormData, name: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Total Marks
                </label>
                <input
                  type="text"
                  placeholder="e.g. 35, 50, 100"
                  value={subjectFormData.totalMarks}
                  onChange={e => setSubjectFormData({ ...subjectFormData, totalMarks: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Reference books, syllabus strategy, or notes..."
                  value={subjectFormData.notes}
                  onChange={e => setSubjectFormData({ ...subjectFormData, notes: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a] resize-y"
                />
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  className="btn-pill flex-1 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-full font-bold shadow-md"
                >
                  {editingSubject ? 'Save Changes' : 'Add Subject'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="btn-pill px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== TOPIC MODAL ==================== */}
      {showTopicModal && (
        <div className="fixed inset-0 z-[60] bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white dark:bg-[#202022] rounded-2xl sm:rounded-3xl w-full max-w-lg p-4 sm:p-6 max-h-[90dvh] overflow-y-auto shadow-2xl border border-slate-100 dark:border-slate-800 animate-fade-up">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingTopic
                  ? `Edit ${modalPart === 'preliminary' ? 'Preliminary' : 'Written'} Topic`
                  : `Add ${modalPart === 'preliminary' ? 'Preliminary' : 'Written'} Topic`}
              </h3>
              <button
                type="button"
                onClick={() => setShowTopicModal(false)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="space-y-4 text-xs">
              {!editingTopic && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Subject *
                  </label>
                  {modalPartSubjects.length > 0 ? (
                    <select
                      value={topicTargetSubjectId}
                      onChange={e => setTopicTargetSubjectId(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500"
                    >
                      {modalPartSubjects.map(sub => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                      <option value="__new__">+ Create New Subject</option>
                    </select>
                  ) : null}

                  {(modalPartSubjects.length === 0 || topicTargetSubjectId === '__new__') && (
                    <input
                      type="text"
                      required
                      placeholder="Enter subject name (e.g. General, Mathematics)"
                      value={newSubjectNameForTopic}
                      onChange={e => setNewSubjectNameForTopic(e.target.value)}
                      className={`w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 ${
                        modalPartSubjects.length > 0 ? 'mt-2' : ''
                      }`}
                    />
                  )}
                </div>
              )}

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Topic Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bengali Grammar & Usage, Algebra"
                  value={topicFormData.title}
                  onChange={e => setTopicFormData({ ...topicFormData, title: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Marks *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 15, 20, 5"
                  value={topicFormData.marks}
                  onChange={e => setTopicFormData({ ...topicFormData, marks: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Details / Sub-topics (Optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Specific items covered under this topic..."
                  value={topicFormData.details}
                  onChange={e => setTopicFormData({ ...topicFormData, details: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#18181a] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs outline-hidden focus:border-slate-400 dark:focus:border-slate-500 focus:bg-white dark:focus:bg-[#18181a]"
                />
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  className="btn-pill flex-1 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-full font-bold shadow-md"
                >
                  {editingTopic ? 'Save Changes' : 'Add Topic'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTopicModal(false)}
                  className="btn-pill px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default SyllabusPage;
