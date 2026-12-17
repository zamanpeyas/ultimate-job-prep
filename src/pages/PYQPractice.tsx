import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Folder,
  FolderPlus,
  FileText,
  Upload,
  Plus,
  Play,
  Trash2,
  Edit2,
  Printer,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Award,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Search,
  RotateCcw,
  AlertTriangle,
  Download,
  BookOpen,
  Calendar,
  Check,
  FileCheck2,
  X,
  History,
  Layers,
  Percent,
  Sliders,
  Star,
  Shuffle,
  StickyNote,
  Save,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  PYQSubject,
  PYQTopic,
  PYQModelSet,
  PYQQuestion,
  PYQExamConfig,
  PYQExamResult,
  PYQMistake,
  PYQBookmark,
  PYQSearchMatch
} from '../types/pyq';
import { pyqStorage } from '../services/pyqStorage';
import TopicBreakdownChart, { TopicStatItem } from '../components/TopicBreakdownChart';

interface PYQPracticeProps {
  onBack: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
}

export default function PYQPractice({ onBack, showToast }: PYQPracticeProps) {
  // Navigation & Hierarchy State
  const [activeTab, setActiveTab] = useState<'bank' | 'search' | 'mock-builder' | 'bookmarks' | 'history' | 'mistakes'>('bank');
  const [subjects, setSubjects] = useState<PYQSubject[]>([]);
  const [mistakes, setMistakes] = useState<PYQMistake[]>([]);
  const [bookmarks, setBookmarks] = useState<PYQBookmark[]>([]);
  const [expandedMistakeSubject, setExpandedMistakeSubject] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Global Search State
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [globalSearchSubjectId, setGlobalSearchSubjectId] = useState('all');
  const [globalSearchOnlyBookmarked, setGlobalSearchOnlyBookmarked] = useState(false);
  const [searchResults, setSearchResults] = useState<PYQSearchMatch[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [expandedSearchAnswers, setExpandedSearchAnswers] = useState<Record<string, boolean>>({});

  // Bookmarks Manager State
  const [bookmarkSubjectFilter, setBookmarkSubjectFilter] = useState('all');
  const [bookmarkSearchQuery, setBookmarkSearchQuery] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [expandedBookmarkAnswers, setExpandedBookmarkAnswers] = useState<Record<string, boolean>>({});

  // Custom Mock Builder State
  const [mockTitle, setMockTitle] = useState('Full-Length Custom Mixed Mock Test');
  const [mockAllocations, setMockAllocations] = useState<Record<string, number>>({});
  const [mockShuffle, setMockShuffle] = useState(true);
  const [mockPrioritizeMistakes, setMockPrioritizeMistakes] = useState(false);

  // Exam Session State
  const [activeExamSet, setActiveExamSet] = useState<PYQModelSet | null>(null);
  const [examConfig, setExamConfig] = useState<PYQExamConfig>({
    timerMinutes: 20,
    negativeMarkRate: 0.50
  });
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [targetSetForExam, setTargetSetForExam] = useState<{
    subject: PYQSubject;
    topic: PYQTopic;
    modelSet: PYQModelSet;
  } | null>(null);

  const [isExamActive, setIsExamActive] = useState(false);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState(0);
  const [examStartTime, setExamStartTime] = useState<number>(0);
  const [examResult, setExamResult] = useState<PYQExamResult | null>(null);
  const [examHistory, setExamHistory] = useState<PYQExamResult[]>([]);
  const [historySearchQuery, setHistorySearchQuery] = useState('');

  // Modals State
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<PYQSubject | null>(null);
  const [subjectForm, setSubjectForm] = useState({ name: '', bengaliName: '', color: '#2563eb' });

  const [showTopicModal, setShowTopicModal] = useState(false);
  const [editingTopic, setEditingTopic] = useState<PYQTopic | null>(null);
  const [topicForm, setTopicForm] = useState({ name: '', description: '' });

  const [showModelSetModal, setShowModelSetModal] = useState(false);
  const [editingModelSet, setEditingModelSet] = useState<PYQModelSet | null>(null);
  const [modelSetForm, setModelSetForm] = useState({ title: '', description: '', year: '' });

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadText, setUploadText] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [parsedPreview, setParsedPreview] = useState<{
    title: string;
    description?: string;
    year?: string;
    questions: PYQQuestion[];
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load Subjects, Exam History, Mistake Bank and Bookmarks on mount
  const loadData = async () => {
    try {
      setLoading(true);
      const [subjList, histList, mistakeList, bookmarkList] = await Promise.all([
        pyqStorage.getSubjects(),
        pyqStorage.getExamHistory(),
        pyqStorage.getMistakes(),
        pyqStorage.getBookmarks()
      ]);
      setSubjects(subjList);
      setExamHistory(histList);
      setMistakes(mistakeList);
      setBookmarks(bookmarkList);
    } catch (e: any) {
      console.error(e);
      showToast('Failed to load PYQ question bank from IndexedDB.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Run Global Search whenever search tab inputs change
  useEffect(() => {
    if (activeTab !== 'search') return;
    let cancelled = false;
    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await pyqStorage.searchAllQuestions(globalSearchQuery, {
          subjectId: globalSearchSubjectId,
          onlyBookmarked: globalSearchOnlyBookmarked
        });
        if (!cancelled) {
          setSearchResults(res);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeTab, globalSearchQuery, globalSearchSubjectId, globalSearchOnlyBookmarked, subjects, bookmarks]);

  // Timer Countdown during Exam
  useEffect(() => {
    if (!isExamActive || timeRemainingSeconds <= 0) return;

    const timer = setInterval(() => {
      setTimeRemainingSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam(true); // Auto-submit when time expires
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isExamActive, timeRemainingSeconds]);

  // Derived selected subject & topic
  const currentSubject = useMemo(() => {
    if (!selectedSubjectId) return null;
    return subjects.find(s => s.id === selectedSubjectId) || null;
  }, [subjects, selectedSubjectId]);

  const currentTopic = useMemo(() => {
    if (!currentSubject || !selectedTopicId) return null;
    return currentSubject.topics.find(t => t.id === selectedTopicId) || null;
  }, [currentSubject, selectedTopicId]);

  // Quick stats
  const totalStats = useMemo(() => {
    let setsCount = 0;
    let questionsCount = 0;
    subjects.forEach(s => {
      s.topics.forEach(t => {
        setsCount += t.modelSets.length;
        t.modelSets.forEach(m => {
          questionsCount += m.totalQuestions;
        });
      });
    });
    return {
      subjectsCount: subjects.length,
      setsCount,
      questionsCount
    };
  }, [subjects]);

  // Group mistakes by subject
  const mistakesBySubject = useMemo(() => {
    const map: Record<string, PYQMistake[]> = {};
    mistakes.forEach(m => {
      const s = m.subjectName || 'General';
      if (!map[s]) map[s] = [];
      map[s].push(m);
    });
    return map;
  }, [mistakes]);

  // Fast bookmark lookup by question ID & normalized text
  const bookmarkLookup = useMemo(() => {
    const idSet = new Set<string>();
    const textSet = new Set<string>();
    bookmarks.forEach(b => {
      if (b.questionId) idSet.add(b.questionId);
      if (b.question) textSet.add(b.question.trim().toLowerCase());
    });
    return { idSet, textSet };
  }, [bookmarks]);

  const isQuestionBookmarked = (questionId: string, questionText: string) => {
    return (
      bookmarkLookup.idSet.has(questionId) ||
      bookmarkLookup.textSet.has(questionText.trim().toLowerCase())
    );
  };

  // Available question counts per subject for Mock Builder
  const subjectQuestionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    subjects.forEach(s => {
      let count = 0;
      (s.topics || []).forEach(t => {
        (t.modelSets || []).forEach(m => {
          count += (m.questions || []).length;
        });
      });
      map[s.id] = count;
    });
    return map;
  }, [subjects]);

  const totalSelectedMockQuestions = useMemo(() => {
    return subjects.reduce((sum, s) => {
      const avail = subjectQuestionCounts[s.id] || 0;
      const requested = mockAllocations[s.id] || 0;
      return sum + Math.min(avail, Math.max(0, requested));
    }, 0);
  }, [subjects, subjectQuestionCounts, mockAllocations]);

  // Filtered bookmarks list for Bookmarks tab
  const bookmarkSubjectsList = useMemo(() => {
    const set = new Set<string>();
    bookmarks.forEach(b => {
      if (b.subjectName) set.add(b.subjectName);
    });
    return Array.from(set).sort();
  }, [bookmarks]);

  const filteredBookmarks = useMemo(() => {
    const q = bookmarkSearchQuery.trim().toLowerCase();
    return bookmarks.filter(b => {
      if (bookmarkSubjectFilter !== 'all' && b.subjectName !== bookmarkSubjectFilter) {
        return false;
      }
      if (q) {
        const fields = [
          b.question,
          b.correct_answer,
          b.explanation || '',
          b.personalNote || '',
          b.source || '',
          b.pattern || '',
          b.subjectName,
          b.topicName
        ];
        return fields.some(f => f.toLowerCase().includes(q));
      }
      return true;
    });
  }, [bookmarks, bookmarkSubjectFilter, bookmarkSearchQuery]);

  // ==================== HIERARCHY HANDLERS ====================
  const handleSelectSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setSelectedTopicId(null);
  };

  const handleSelectTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
  };

  const handleBackToSubjects = () => {
    setSelectedSubjectId(null);
    setSelectedTopicId(null);
  };

  const handleBackToTopics = () => {
    setSelectedTopicId(null);
  };

  // ==================== SUBJECT HANDLERS ====================
  const handleOpenCreateSubject = () => {
    setEditingSubject(null);
    setSubjectForm({ name: '', bengaliName: '', color: '#2563eb' });
    setShowSubjectModal(true);
  };

  const handleOpenEditSubject = (e: React.MouseEvent, subject: PYQSubject) => {
    e.stopPropagation();
    setEditingSubject(subject);
    setSubjectForm({
      name: subject.name,
      bengaliName: subject.bengaliName || '',
      color: subject.color || '#2563eb'
    });
    setShowSubjectModal(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectForm.name.trim()) {
      showToast('Subject name is required', 'warning');
      return;
    }
    try {
      if (editingSubject) {
        await pyqStorage.editSubject(
          editingSubject.id,
          subjectForm.name.trim(),
          subjectForm.bengaliName.trim(),
          subjectForm.color
        );
        showToast(`Subject "${subjectForm.name.trim()}" updated!`, 'success');
      } else {
        const created = await pyqStorage.addSubject(
          subjectForm.name.trim(),
          subjectForm.bengaliName.trim(),
          subjectForm.color
        );
        showToast(`Subject "${created.name}" created!`, 'success');
        setSelectedSubjectId(created.id);
      }
      setShowSubjectModal(false);
      setEditingSubject(null);
      setSubjectForm({ name: '', bengaliName: '', color: '#2563eb' });
      await loadData();
    } catch (e: any) {
      showToast(editingSubject ? 'Failed to update subject.' : 'Failed to create subject.', 'error');
    }
  };

  const handleDeleteSubject = async (e: React.MouseEvent, subject: PYQSubject) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Are you sure you want to delete subject "${subject.name}" and all its topics and question sets?`
    );
    if (!confirmed) return;
    try {
      await pyqStorage.deleteSubject(subject.id);
      showToast(`Subject "${subject.name}" deleted.`, 'success');
      if (selectedSubjectId === subject.id) {
        setSelectedSubjectId(null);
        setSelectedTopicId(null);
      }
      await loadData();
    } catch (e: any) {
      showToast('Failed to delete subject.', 'error');
    }
  };

  // ==================== TOPIC HANDLERS ====================
  const handleOpenCreateTopic = () => {
    setEditingTopic(null);
    setTopicForm({ name: '', description: '' });
    setShowTopicModal(true);
  };

  const handleOpenEditTopic = (e: React.MouseEvent, topic: PYQTopic) => {
    e.stopPropagation();
    setEditingTopic(topic);
    setTopicForm({
      name: topic.name,
      description: topic.description || ''
    });
    setShowTopicModal(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !topicForm.name.trim()) {
      showToast('Topic name is required', 'warning');
      return;
    }
    try {
      if (editingTopic) {
        await pyqStorage.editTopic(
          selectedSubjectId,
          editingTopic.id,
          topicForm.name.trim(),
          topicForm.description.trim()
        );
        showToast(`Topic "${topicForm.name.trim()}" updated!`, 'success');
      } else {
        const created = await pyqStorage.addTopic(
          selectedSubjectId,
          topicForm.name.trim(),
          topicForm.description.trim()
        );
        if (created) {
          showToast(`Topic "${created.name}" created!`, 'success');
          setSelectedTopicId(created.id);
        }
      }
      setShowTopicModal(false);
      setEditingTopic(null);
      setTopicForm({ name: '', description: '' });
      await loadData();
    } catch (e: any) {
      showToast(editingTopic ? 'Failed to update topic.' : 'Failed to create topic.', 'error');
    }
  };

  const handleDeleteTopic = async (e: React.MouseEvent, topic: PYQTopic) => {
    e.stopPropagation();
    if (!selectedSubjectId) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete topic "${topic.name}" and all its question sets?`
    );
    if (!confirmed) return;
    try {
      await pyqStorage.deleteTopic(selectedSubjectId, topic.id);
      showToast(`Topic "${topic.name}" deleted.`, 'success');
      if (selectedTopicId === topic.id) {
        setSelectedTopicId(null);
      }
      await loadData();
    } catch (e: any) {
      showToast('Failed to delete topic.', 'error');
    }
  };

  // ==================== MODEL SET EDIT HANDLERS ====================
  const handleOpenEditModelSet = (e: React.MouseEvent, modelSet: PYQModelSet) => {
    e.stopPropagation();
    setEditingModelSet(modelSet);
    setModelSetForm({
      title: modelSet.title,
      description: modelSet.description || '',
      year: modelSet.year || ''
    });
    setShowModelSetModal(true);
  };

  const handleSaveModelSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !selectedTopicId || !editingModelSet) return;
    if (!modelSetForm.title.trim()) {
      showToast('Model set title is required', 'warning');
      return;
    }
    try {
      await pyqStorage.editModelSet(selectedSubjectId, selectedTopicId, editingModelSet.id, {
        title: modelSetForm.title.trim(),
        description: modelSetForm.description.trim(),
        year: modelSetForm.year.trim()
      });
      showToast(`Model set "${modelSetForm.title.trim()}" updated!`, 'success');
      setShowModelSetModal(false);
      setEditingModelSet(null);
      setModelSetForm({ title: '', description: '', year: '' });
      await loadData();
    } catch (e: any) {
      showToast('Failed to update model set.', 'error');
    }
  };

  // Delete Model Set
  const handleDeleteModelSet = async (e: React.MouseEvent, modelSet: PYQModelSet) => {
    e.stopPropagation();
    if (!selectedSubjectId || !selectedTopicId) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete model set "${modelSet.title}"?`
    );
    if (!confirmed) return;
    try {
      await pyqStorage.deleteModelSet(selectedSubjectId, selectedTopicId, modelSet.id);
      showToast(`Model set "${modelSet.title}" deleted.`, 'success');
      await loadData();
    } catch (e: any) {
      showToast('Failed to delete model set.', 'error');
    }
  };

  // Export single model set to JSON file
  const handleExportModelSet = (e: React.MouseEvent, modelSet: PYQModelSet) => {
    e.stopPropagation();
    try {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(modelSet, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `${modelSet.title.replace(/\s+/g, '_')}_PYQ.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast(`Exported "${modelSet.title}" JSON!`, 'success');
    } catch (e: any) {
      showToast('Failed to export model set JSON.', 'error');
    }
  };

  // ==================== UPLOAD JSON HANDLERS ====================
  const handleOpenFilePicker = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setUploadText(content);
      validateJSON(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const validateJSON = (text: string) => {
    setUploadError(null);
    setParsedPreview(null);
    if (!text.trim()) return;

    try {
      const parsed = pyqStorage.parseModelSetJSON(text);
      setParsedPreview(parsed);
    } catch (err: any) {
      setUploadError(err.message || 'Invalid JSON format.');
    }
  };

  const handleConfirmUpload = async () => {
    if (!selectedSubjectId || !selectedTopicId) {
      showToast('Please select a subject and topic first.', 'warning');
      return;
    }
    if (!parsedPreview || parsedPreview.questions.length === 0) {
      showToast('Please provide valid JSON questions to upload.', 'warning');
      return;
    }

    try {
      const added = await pyqStorage.addModelSet(selectedSubjectId, selectedTopicId, {
        title: parsedPreview.title,
        description: parsedPreview.description,
        year: parsedPreview.year,
        questions: parsedPreview.questions
      });

      if (added) {
        showToast(`Successfully uploaded "${added.title}" with ${added.totalQuestions} questions!`, 'success');
        setShowUploadModal(false);
        setUploadText('');
        setUploadFileName('');
        setParsedPreview(null);
        await loadData();
      }
    } catch (e: any) {
      showToast('Failed to save model set: ' + e.message, 'error');
    }
  };

  // ==================== EXAM SESSION HANDLERS ====================
  const handleOpenExamConfig = (
    modelSet: PYQModelSet,
    overrideSubject?: PYQSubject,
    overrideTopic?: PYQTopic
  ) => {
    const subj = overrideSubject || currentSubject;
    const top = overrideTopic || currentTopic;
    if (!subj || !top) return;
    setTargetSetForExam({
      subject: subj,
      topic: top,
      modelSet
    });
    // Set default timer based on questions (approx 0.8 min per question, capped between 5 and 180)
    const suggestedMinutes = Math.min(180, Math.max(5, Math.ceil(modelSet.questions.length * 0.8)));
    setExamConfig({
      timerMinutes: suggestedMinutes,
      negativeMarkRate: 0.50
    });
    setShowConfigModal(true);
  };

  const handleStartExam = () => {
    if (!targetSetForExam) return;
    setActiveExamSet(targetSetForExam.modelSet);
    setUserAnswers({});
    setTimeRemainingSeconds(examConfig.timerMinutes * 60);
    setExamStartTime(Date.now());
    setIsExamActive(true);
    setExamResult(null);
    setShowConfigModal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAnswer = (questionId: string, optionText: string) => {
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: optionText
    }));
  };

  const handleDeselectAnswer = (questionId: string) => {
    setUserAnswers(prev => {
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
  };

  const handleSubmitExam = async (isAutoSubmit = false) => {
    if (!activeExamSet || !targetSetForExam) return;

    if (!isAutoSubmit) {
      const answeredCount = Object.keys(userAnswers).length;
      const unAnsweredCount = activeExamSet.questions.length - answeredCount;
      const confirmMsg = unAnsweredCount > 0
        ? `You have answered ${answeredCount} of ${activeExamSet.questions.length} questions (${unAnsweredCount} skipped).\n\nAre you sure you want to submit the exam?`
        : `Are you sure you want to submit the exam?`;
      const confirmed = window.confirm(confirmMsg);
      if (!confirmed) return;
    }

    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - examStartTime) / 1000));
    let correctCount = 0;
    let wrongCount = 0;
    let answeredCount = 0;

    activeExamSet.questions.forEach(q => {
      const chosen = userAnswers[q.id];
      if (chosen !== undefined && chosen !== null) {
        answeredCount++;
        if (chosen.trim().toLowerCase() === q.correct_answer.trim().toLowerCase()) {
          correctCount++;
        } else {
          wrongCount++;
        }
      }
    });

    const skippedCount = activeExamSet.questions.length - answeredCount;
    const totalPossibleMarks = activeExamSet.questions.reduce((sum, q) => sum + (q.marks || 1), 0);
    const negativePenalty = wrongCount * examConfig.negativeMarkRate;
    const rawMarks = correctCount * 1 - negativePenalty;
    const marksObtained = Math.max(0, Math.round(rawMarks * 100) / 100);
    const percentageScore = totalPossibleMarks > 0 ? Math.round((marksObtained / totalPossibleMarks) * 100) : 0;
    const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

    const result: PYQExamResult = {
      id: `result-${Date.now()}`,
      modelSetId: activeExamSet.id,
      modelSetTitle: activeExamSet.title,
      subjectName: targetSetForExam.subject.name,
      topicName: targetSetForExam.topic.name,
      totalQuestions: activeExamSet.questions.length,
      answeredCount,
      correctCount,
      wrongCount,
      skippedCount,
      marksObtained,
      totalPossibleMarks,
      negativeMarkRate: examConfig.negativeMarkRate,
      negativeMarksDeducted: Math.round(negativePenalty * 100) / 100,
      percentageScore,
      accuracy,
      timeLimitMinutes: examConfig.timerMinutes,
      timeSpentSeconds,
      userAnswers,
      questionsSnapshot: activeExamSet.questions,
      date: new Date().toISOString()
    };

    try {
      await pyqStorage.saveExamResult(result);
      if (wrongCount > 0) {
        await pyqStorage.addMistakesFromExam(result);
        const updatedMistakes = await pyqStorage.getMistakes();
        setMistakes(updatedMistakes);
      }
      setExamResult(result);
      setIsExamActive(false);
      const updatedHistory = await pyqStorage.getExamHistory();
      setExamHistory(updatedHistory);
      showToast(isAutoSubmit ? 'Time expired! Exam auto-submitted.' : 'Exam submitted successfully!', 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      console.error(e);
      showToast('Error saving exam result.', 'error');
    }
  };

  const handleRetakeExam = () => {
    if (!examResult || !targetSetForExam) return;
    setExamResult(null);
    handleOpenExamConfig(targetSetForExam.modelSet);
  };

  const handleExitExamView = () => {
    setIsExamActive(false);
    setExamResult(null);
    setActiveExamSet(null);
    setTargetSetForExam(null);
  };

  const handleDeleteHistory = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const confirmed = window.confirm('Delete this exam record?');
    if (!confirmed) return;
    await pyqStorage.deleteExamResult(id);
    const updated = await pyqStorage.getExamHistory();
    setExamHistory(updated);
    showToast('Record deleted.', 'success');
  };

  const handleViewHistoricalResult = (result: PYQExamResult) => {
    setExamResult(result);
    setTargetSetForExam(null);
    // Find target model set to allow retakes if needed
    for (const sub of subjects) {
      for (const top of sub.topics) {
        const set = top.modelSets.find(m => m.id === result.modelSetId);
        if (set) {
          setTargetSetForExam({ subject: sub, topic: top, modelSet: set });
          break;
        }
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Mistake Bank Exam Handler (Subject-wise or All)
  const handleStartMistakeExam = (subjectName?: string) => {
    const listToPractice = subjectName
      ? mistakes.filter(m => m.subjectName.toLowerCase() === subjectName.toLowerCase())
      : mistakes;

    if (listToPractice.length === 0) {
      showToast('No mistake questions available to practice.', 'warning');
      return;
    }

    const testSubject: PYQSubject = {
      id: `subj-mistake-${Date.now()}`,
      name: subjectName || 'Subject Mistake Bank',
      color: '#e11d48',
      topics: [],
      created_at: new Date().toISOString()
    };

    const testTopic: PYQTopic = {
      id: `topic-mistake-${Date.now()}`,
      name: 'Mistake Revision',
      modelSets: [],
      created_at: new Date().toISOString()
    };

    const mistakeModelSet: PYQModelSet = {
      id: `set-mistake-${Date.now()}`,
      title: subjectName ? `${subjectName} - Mistake Re-Exam` : 'Comprehensive Mistake Re-Exam',
      description: `Practicing ${listToPractice.length} previously missed questions for mastery.`,
      totalQuestions: listToPractice.length,
      questions: listToPractice.map((m, idx) => ({
        id: m.questionId || `mq-${idx}-${Date.now()}`,
        question: m.question,
        options: m.options,
        correct_answer: m.correct_answer,
        explanation: m.explanation,
        source: m.source || (m.modelSetTitle ? `${m.modelSetTitle}` : undefined),
        pattern: m.pattern,
        marks: m.marks || 1,
        subjectName: m.subjectName,
        topicName: m.topicName,
        modelSetTitle: m.modelSetTitle
      })),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    handleOpenExamConfig(mistakeModelSet, testSubject, testTopic);
  };

  const handleDeleteMistake = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await pyqStorage.deleteMistake(id);
    const updated = await pyqStorage.getMistakes();
    setMistakes(updated);
    showToast('Question removed from mistake bank.', 'success');
  };

  const handleClearSubjectMistakes = async (subjectName: string) => {
    const confirmed = window.confirm(`Clear all mistake questions for "${subjectName}"?`);
    if (!confirmed) return;
    await pyqStorage.clearSubjectMistakes(subjectName);
    const updated = await pyqStorage.getMistakes();
    setMistakes(updated);
    showToast(`Mistake bank cleared for ${subjectName}.`, 'success');
  };

  // ==================== BOOKMARKS HANDLERS ====================
  const handleToggleBookmark = async (
    e: React.MouseEvent,
    question: PYQQuestion,
    meta: {
      subjectId?: string;
      subjectName: string;
      topicId?: string;
      topicName: string;
      modelSetId?: string;
      modelSetTitle: string;
    }
  ) => {
    e.stopPropagation();
    try {
      const { bookmarked, bookmarks: updatedList } = await pyqStorage.toggleBookmark({
        question,
        ...meta
      });
      setBookmarks(updatedList);
      showToast(
        bookmarked ? 'Question added to Bookmarks.' : 'Question removed from Bookmarks.',
        'success'
      );
    } catch (err) {
      console.error(err);
      showToast('Failed to update bookmark.', 'error');
    }
  };

  const handleSaveBookmarkNote = async (bookmarkId: string) => {
    try {
      const updated = await pyqStorage.updateBookmarkNote(bookmarkId, editingNoteText);
      setBookmarks(updated);
      setEditingNoteId(null);
      setEditingNoteText('');
      showToast('Personal note saved.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to save note.', 'error');
    }
  };

  const handleDeleteBookmark = async (e: React.MouseEvent, bookmarkId: string) => {
    e.stopPropagation();
    try {
      const updated = await pyqStorage.deleteBookmark(bookmarkId);
      setBookmarks(updated);
      showToast('Bookmark removed.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to remove bookmark.', 'error');
    }
  };

  const handleStartCustomExamFromQuestions = (
    questionsList: PYQQuestion[],
    title: string,
    subjectName = 'Mixed Subjects',
    topicName = 'Custom Practice'
  ) => {
    if (questionsList.length === 0) {
      showToast('No questions available to start practice exam.', 'warning');
      return;
    }

    const customSubj: PYQSubject = {
      id: `subj-custom-${Date.now()}`,
      name: subjectName,
      color: '#4f46e5',
      topics: [],
      created_at: new Date().toISOString()
    };

    const customTopic: PYQTopic = {
      id: `topic-custom-${Date.now()}`,
      name: topicName,
      modelSets: [],
      created_at: new Date().toISOString()
    };

    const customSet: PYQModelSet = {
      id: `set-custom-${Date.now()}`,
      title,
      description: `${questionsList.length} curated questions.`,
      totalQuestions: questionsList.length,
      questions: questionsList,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    handleOpenExamConfig(customSet, customSubj, customTopic);
  };

  // ==================== CUSTOM MOCK BUILDER HANDLERS ====================
  const handleUpdateMockAllocation = (subjectId: string, rawVal: number) => {
    const avail = subjectQuestionCounts[subjectId] || 0;
    const clamped = Math.max(0, Math.min(avail, Number.isNaN(rawVal) ? 0 : rawVal));
    setMockAllocations(prev => ({ ...prev, [subjectId]: clamped }));
  };

  const handleApplyMockPreset = (preset: 'bcs' | 'bank' | 'equal' | 'clear') => {
    if (preset === 'clear') {
      setMockAllocations({});
      return;
    }
    const next: Record<string, number> = {};
    subjects.forEach(s => {
      const avail = subjectQuestionCounts[s.id] || 0;
      if (avail === 0) {
        next[s.id] = 0;
        return;
      }
      if (preset === 'equal') {
        next[s.id] = Math.min(avail, 10);
      } else if (preset === 'bcs') {
        const lower = s.name.toLowerCase();
        let target = 15;
        if (lower.includes('bangla') && !lower.includes('affair')) target = 35;
        else if (lower.includes('english')) target = 35;
        else if (lower.includes('bangladesh') || lower.includes('affair')) target = 30;
        else if (lower.includes('international')) target = 20;
        else if (lower.includes('math')) target = 15;
        else if (lower.includes('ict') || lower.includes('computer')) target = 15;
        else if (lower.includes('science')) target = 15;
        else if (lower.includes('mental') || lower.includes('analytical')) target = 15;
        next[s.id] = Math.min(avail, target);
      } else if (preset === 'bank') {
        const lower = s.name.toLowerCase();
        let target = 10;
        if (lower.includes('math') || lower.includes('analytical')) target = 25;
        else if (lower.includes('english')) target = 25;
        else if (lower.includes('bangla')) target = 20;
        else if (lower.includes('ict') || lower.includes('computer')) target = 10;
        next[s.id] = Math.min(avail, target);
      }
    });
    setMockAllocations(next);
  };

  const handleBuildAndStartMock = async () => {
    const allocations = (Object.entries(mockAllocations) as [string, number][])
      .filter(([, count]) => count > 0)
      .map(([subjectId, count]) => ({ subjectId, count }));

    if (allocations.length === 0) {
      showToast('Please select at least 1 question from any subject.', 'warning');
      return;
    }

    try {
      const mockSet = await pyqStorage.buildCustomMockSet(allocations, {
        title: mockTitle.trim() || undefined,
        shuffle: mockShuffle,
        prioritizeMistakes: mockPrioritizeMistakes
      });

      if (mockSet.questions.length === 0) {
        showToast('No matching questions found in the selected subjects.', 'warning');
        return;
      }

      const mixedSubject: PYQSubject = {
        id: 'subj-mixed-mock',
        name: allocations.length === 1
          ? (subjects.find(s => s.id === allocations[0].subjectId)?.name || 'Custom Mock')
          : `Mixed Mock (${allocations.length} Subjects)`,
        color: '#4f46e5',
        topics: [],
        created_at: new Date().toISOString()
      };

      const mixedTopic: PYQTopic = {
        id: 'topic-mixed-mock',
        name: mockPrioritizeMistakes ? 'Custom Mock • Mistakes Prioritized' : 'Full-Length Custom Mock',
        modelSets: [],
        created_at: new Date().toISOString()
      };

      handleOpenExamConfig(mockSet, mixedSubject, mixedTopic);
    } catch (err) {
      console.error(err);
      showToast('Failed to assemble custom mock test.', 'error');
    }
  };

  // Helper formatting mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Aggregate topic-wise Correct / Wrong / Skipped stats for PYQ Exam Results
  const aggregatePyqTopics = (results: PYQExamResult[]): TopicStatItem[] => {
    const map: Record<string, { topic: string; subtitle?: string; total: number; correct: number; wrong: number; skipped: number }> = {};
    const genericNames = new Set(['custom practice', 'full-length custom mock', 'mistake revision', 'bookmark revision', 'custom mock • mistakes prioritized']);

    for (const res of results) {
      for (const q of res.questionsSnapshot || []) {
        const rawTopic = (q.topicName || res.topicName || '').trim();
        const rawSubject = (q.subjectName || res.subjectName || 'General').trim();
        const useSubjectAsTopic = !rawTopic || genericNames.has(rawTopic.toLowerCase());
        const topicName = useSubjectAsTopic ? rawSubject : rawTopic;
        const key = `${rawSubject.toLowerCase()}::${topicName.toLowerCase()}`;

        if (!map[key]) {
          map[key] = {
            topic: topicName,
            subtitle: rawSubject && rawSubject !== topicName ? rawSubject : undefined,
            total: 0,
            correct: 0,
            wrong: 0,
            skipped: 0
          };
        }

        map[key].total += 1;
        const userAns = (res.userAnswers || {})[q.id];
        if (userAns === undefined || userAns === null || String(userAns).trim() === '') {
          map[key].skipped += 1;
        } else if (String(userAns).trim().toLowerCase() === q.correct_answer.trim().toLowerCase()) {
          map[key].correct += 1;
        } else {
          map[key].wrong += 1;
        }
      }
    }

    return Object.values(map).map(item => ({
      topic: item.topic,
      fullTopic: item.topic,
      subtitle: item.subtitle,
      total: item.total,
      correct: item.correct,
      wrong: item.wrong,
      skipped: item.skipped,
      accuracy: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0
    }));
  };

  const pyqResultTopicStats = useMemo(
    () => (examResult ? aggregatePyqTopics([examResult]) : []),
    [examResult]
  );

  const pyqAllHistoryTopicStats = useMemo(
    () => aggregatePyqTopics(examHistory),
    [examHistory]
  );

  const filteredExamHistory = useMemo(() => {
    const q = historySearchQuery.trim().toLowerCase();
    if (!q) return examHistory;
    return examHistory.filter(hist => {
      const dateStr = `${new Date(hist.date).toLocaleDateString()} ${new Date(hist.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`.toLowerCase();
      if (
        (hist.subjectName || '').toLowerCase().includes(q) ||
        (hist.topicName || '').toLowerCase().includes(q) ||
        (hist.modelSetTitle || '').toLowerCase().includes(q) ||
        dateStr.includes(q)
      ) {
        return true;
      }
      return (hist.questionsSnapshot || []).some(
        item =>
          (item.topicName || '').toLowerCase().includes(q) ||
          (item.subjectName || '').toLowerCase().includes(q) ||
          (item.modelSetTitle || '').toLowerCase().includes(q)
      );
    });
  }, [examHistory, historySearchQuery]);

  const filteredPyqHistoryTopicStats = useMemo(
    () => (historySearchQuery.trim() ? aggregatePyqTopics(filteredExamHistory) : pyqAllHistoryTopicStats),
    [historySearchQuery, filteredExamHistory, pyqAllHistoryTopicStats]
  );

  // ==================== RENDER: ACTIVE EXAM SESSION (OMR STYLE) ====================
  if (isExamActive && activeExamSet && targetSetForExam) {
    const answeredCount = Object.keys(userAnswers).length;
    const progressPct = Math.round((answeredCount / activeExamSet.questions.length) * 100);
    const isUrgentTime = timeRemainingSeconds <= 120 && timeRemainingSeconds > 0;

    return (
      <div className="flex-1 p-3 sm:p-4 max-w-4xl mx-auto w-full min-w-0 space-y-3 animate-fade-up">
        {/* Sticky Exam Progress & Countdown Header */}
        <div className="sticky top-14 z-30 bg-white/95 dark:bg-[#202022]/95 backdrop-blur-md border border-border dark:border-slate-800 rounded-xl p-2.5 sm:p-3 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-primary/10 text-primary dark:bg-emerald-950/70 dark:text-emerald-300">
                {targetSetForExam.subject.name}
              </span>
              <span className="text-xs text-text-secondary dark:text-slate-400 font-medium truncate">
                • {targetSetForExam.topic.name}
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white truncate mt-0.5">
              {activeExamSet.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-2.5 shrink-0">
            {/* Timer Display */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono tabular-nums font-bold text-xs shadow-2xs ${
                isUrgentTime
                  ? 'bg-rose-50 border-rose-300 text-rose-600 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-400'
                  : 'bg-slate-50 border-slate-200 text-slate-800 dark:bg-[#28282c] dark:border-slate-700 dark:text-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTime(timeRemainingSeconds)}</span>
            </div>

            {/* Answered Counter */}
            <div className="text-xs font-semibold text-text-secondary dark:text-slate-400">
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{answeredCount}</span>
              <span> / {activeExamSet.questions.length} answered</span>
            </div>

            {/* Submit Button */}
            <button
              onClick={() => handleSubmitExam(false)}
              className="btn-pill px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-sm shadow-emerald-600/20"
            >
              Submit Exam
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Instructions banner */}
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-xl px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0" />
            <span>
              Negative marking: <strong>-{examConfig.negativeMarkRate}</strong> per incorrect answer. Use &quot;Clear&quot; to deselect and skip a question.
            </span>
          </div>
          <span className="font-semibold shrink-0 self-start sm:self-auto text-[10px] bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded">
            Single-Page OMR
          </span>
        </div>

        {/* Questions List (Single-page OMR Style with Radio Buttons) */}
        <div className="space-y-3">
          {activeExamSet.questions.map((q, qIndex) => {
            const chosenAnswer = userAnswers[q.id];
            const isAnswered = chosenAnswer !== undefined && chosenAnswer !== null;

            return (
              <div
                key={q.id}
                id={`q-card-${qIndex + 1}`}
                className={`bg-white dark:bg-[#202022] border rounded-xl p-3 sm:p-3.5 shadow-2xs transition-all ${
                  isAnswered
                    ? 'border-emerald-300 dark:border-emerald-700/80'
                    : 'border-border dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {/* Question Header & Clear / Deselect Button */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                      {qIndex + 1}
                    </span>
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-text-primary dark:text-white leading-snug break-words">
                        {q.question}
                      </p>

                      {/* Question Source, Subject & Exam Pattern Badges */}
                      {(q.subjectName || q.source || q.pattern || activeExamSet.year || activeExamSet.title) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {q.subjectName && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                              <span>{q.subjectName}</span>
                            </span>
                          )}

                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60"
                            title="Exam Source / Previous Question Reference"
                          >
                            <BookOpen className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              Source: {q.source || (activeExamSet.year ? `${activeExamSet.title} (${activeExamSet.year})` : activeExamSet.title)}
                            </span>
                          </span>

                          {q.pattern && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60"
                              title="Question Pattern / Type"
                            >
                              <Sparkles className="w-2.5 h-2.5 shrink-0" />
                              <span>Pattern: {q.pattern}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) =>
                        handleToggleBookmark(e, q, {
                          subjectId: targetSetForExam.subject.id,
                          subjectName: q.subjectName || targetSetForExam.subject.name,
                          topicId: targetSetForExam.topic.id,
                          topicName: q.topicName || targetSetForExam.topic.name,
                          modelSetId: activeExamSet.id,
                          modelSetTitle: q.modelSetTitle || activeExamSet.title
                        })
                      }
                      className={`print:hidden p-1.5 rounded-full border transition-colors ${
                        isQuestionBookmarked(q.id, q.question)
                          ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-500'
                          : 'bg-slate-50 dark:bg-[#28282c] border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                      }`}
                      title={isQuestionBookmarked(q.id, q.question) ? 'Remove Bookmark' : 'Bookmark Question'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isQuestionBookmarked(q.id, q.question) ? 'fill-amber-400' : ''}`} />
                    </button>

                    {isAnswered && (
                      <button
                        onClick={() => handleDeselectAnswer(q.id)}
                        className="btn-pill shrink-0 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-full border border-rose-200/60 dark:border-rose-800/60 flex items-center gap-1"
                        title="Clear answer to avoid negative marking"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Options (OMR Style Radio Buttons) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 pt-0.5">
                  {q.options.map((opt, optIndex) => {
                    const isSelected = chosenAnswer === opt;
                    const optionLetter = String.fromCharCode(65 + optIndex); // A, B, C, D

                    return (
                      <label
                        key={optIndex}
                        onClick={() => handleSelectAnswer(q.id, opt)}
                        className={`flex items-center gap-2.5 p-2 sm:px-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-all select-none ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold shadow-xs ring-1 ring-emerald-500'
                            : 'bg-slate-50/60 hover:bg-slate-100/80 dark:bg-[#28282c] dark:hover:bg-[#323238] border-slate-200/80 dark:border-slate-700/80 text-text-primary dark:text-slate-200'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-400 dark:border-slate-500 bg-white dark:bg-[#202022]'
                          }`}
                        >
                          {isSelected ? (
                            <Check className="w-3 h-3 stroke-[3]" />
                          ) : (
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                              {optionLetter}
                            </span>
                          )}
                        </div>
                        <span className="flex-1 break-words">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Submit Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 pb-6 sm:pb-8">
          <button
            onClick={() => {
              if (window.confirm('Cancel exam and return to Question Bank? Your progress will be lost.')) {
                handleExitExamView();
              }
            }}
            className="btn-pill px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold justify-center"
          >
            Cancel Exam
          </button>

          <button
            onClick={() => handleSubmitExam(false)}
            className="btn-pill px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Finish & Submit Exam</span>
          </button>
        </div>
      </div>
    );
  }

  // ==================== RENDER: EXAM RESULT & PRINT REPORT ====================
  if (examResult) {
    return (
      <div
        id="pyq-print-report"
        className="flex-1 p-3 sm:p-4 max-w-4xl mx-auto w-full min-w-0 space-y-3 animate-fade-up print:p-0 print:max-w-none print:space-y-4"
      >
        {/* Print-only Candidate & Institution Header */}
        <div className="hidden print:block border-b-2 border-slate-800 pb-4 mb-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black font-serif text-slate-900">
                Ultimate Job Prep • PYQ Practice Report
              </h1>
              <p className="text-sm font-semibold text-slate-700 mt-1 print-subtext">
                Candidate: <strong className="font-bold">Kamruzzaman Peyas</strong> (BSc. in Textile Engineering)
              </p>
            </div>
            <div className="text-right text-xs text-slate-600 print-subtext">
              <p>Exam Date: {new Date(examResult.date).toLocaleString('en-US')}</p>
              <p className="font-bold text-slate-800 mt-0.5">Subject: {examResult.subjectName}</p>
            </div>
          </div>
        </div>

        {/* Action Controls Header (Hidden in Print) */}
        <div className="print:hidden bg-white dark:bg-[#202022] rounded-xl border border-border dark:border-slate-800 p-2.5 sm:p-3 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors">
          <button
            onClick={handleExitExamView}
            className="btn-pill px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full flex items-center gap-1.5 self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{activeTab === 'history' ? 'Back to Exam History' : 'Back to Question Bank'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {targetSetForExam && (
              <button
                onClick={handleRetakeExam}
                className="btn-pill px-3 py-1.5 bg-primary/10 hover:bg-primary/15 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-primary dark:text-emerald-300 border border-primary/25 dark:border-emerald-800/60 rounded-full text-xs font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake Exam</span>
              </button>
            )}

            <button
              onClick={() => window.print()}
              className="btn-pill px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-bold shadow-sm shadow-primary/20 flex items-center gap-1.5"
              title="Print or Save PDF report"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {/* Scorecard Hero Tile */}
        <div className="print-card print-avoid-break bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3.5 sm:p-4 shadow-xs text-center space-y-3 print:rounded-2xl print:p-4">
          <div>
            <span className="print-pill-neutral px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary dark:bg-emerald-950/70 dark:text-emerald-300">
              Exam Performance Report
            </span>
            <h1 className="text-base sm:text-lg font-serif font-black text-text-primary dark:text-white mt-1.5 break-words">
              {examResult.modelSetTitle}
            </h1>
            <p className="print-subtext text-xs text-text-secondary dark:text-slate-400 mt-0.5 break-words">
              {examResult.subjectName} • {examResult.topicName} • Taken on {new Date(examResult.date).toLocaleDateString()}
            </p>
          </div>

          {/* Primary Marks Counter */}
          <div className="print-muted-box flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-[#28282c] rounded-xl border border-slate-200/80 dark:border-slate-700">
            <span className="print-subtext text-[10px] font-bold uppercase tracking-wider text-text-secondary dark:text-slate-400">
              Score Obtained
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 print:text-emerald-700">
                {examResult.marksObtained}
              </span>
              <span className="print-subtext text-base text-text-secondary dark:text-slate-400 font-bold">
                / {examResult.totalPossibleMarks}
              </span>
            </div>
            <div className="print-subtext flex flex-wrap items-center justify-center gap-x-3 gap-y-1 mt-1 text-xs font-medium text-text-secondary dark:text-slate-400">
              <span>Percentage: <strong className="text-slate-800 dark:text-white">{examResult.percentageScore}%</strong></span>
              <span>•</span>
              <span>Accuracy: <strong className="text-slate-800 dark:text-white">{examResult.accuracy}%</strong></span>
            </div>
          </div>

          {/* 4 Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2 text-left">
            <div className="print-correct-box p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
              <span className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300 print:text-emerald-900 block">Correct</span>
              <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 print:text-emerald-700">{examResult.correctCount}</span>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400/80 print:text-emerald-800 block mt-0.5">+{examResult.correctCount * 1} marks</span>
            </div>

            <div className="print-wrong-box p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg">
              <span className="text-[10px] font-bold uppercase text-rose-800 dark:text-rose-300 print:text-rose-900 block">Wrong</span>
              <span className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400 print:text-rose-700">{examResult.wrongCount}</span>
              <span className="text-[10px] text-rose-700 dark:text-rose-400/80 print:text-rose-800 block mt-0.5">-{examResult.negativeMarksDeducted} penalty</span>
            </div>

            <div className="print-muted-box p-2.5 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-lg">
              <span className="print-subtext text-[10px] font-bold uppercase text-slate-700 dark:text-slate-300 block">Skipped</span>
              <span className="text-lg sm:text-xl font-black text-slate-700 dark:text-slate-300 print:text-slate-900">{examResult.skippedCount}</span>
              <span className="print-subtext text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">0 penalty</span>
            </div>

            <div className="print-info-box p-2.5 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 rounded-lg">
              <span className="text-[10px] font-bold uppercase text-teal-800 dark:text-teal-300 print:text-teal-900 block">Time Spent</span>
              <span className="text-lg sm:text-xl font-black text-teal-700 dark:text-teal-300 print:text-teal-800 tabular-nums">{formatTime(examResult.timeSpentSeconds)}</span>
              <span className="text-[10px] text-teal-600 dark:text-teal-400 print:text-teal-800 block mt-0.5">limit: {examResult.timeLimitMinutes}m</span>
            </div>
          </div>
        </div>

        {/* Topic-Wise Correct vs Wrong Bar Graph */}
        <TopicBreakdownChart
          topics={pyqResultTopicStats}
          title="Topic-Wise Correct vs Wrong Analysis"
          subtitle="Compare correct and wrong answers across topics to spot weak areas"
        />

        {/* Detailed Solutions & Explanations */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-primary dark:text-emerald-400 print:text-slate-900 shrink-0" />
              <span>Question Solutions & Explanations</span>
            </h3>
            <span className="print-subtext text-xs text-text-secondary dark:text-slate-400">
              {examResult.questionsSnapshot.length} Questions Review
            </span>
          </div>

          <div className="space-y-2.5 print:space-y-3">
            {examResult.questionsSnapshot.map((q, idx) => {
              const userAnswer = examResult.userAnswers[q.id];
              const isAnswered = userAnswer !== undefined && userAnswer !== null;
              const isCorrect = isAnswered && userAnswer.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
              const isWrong = isAnswered && !isCorrect;
              const isSkipped = !isAnswered;

              return (
                <div
                  key={q.id}
                  className={`print-card print-avoid-break bg-white dark:bg-[#202022] border rounded-xl p-3 sm:p-3.5 shadow-2xs space-y-2 print:rounded-xl print:p-3.5 ${
                    isCorrect
                      ? 'border-emerald-300 dark:border-emerald-800/80'
                      : isWrong
                      ? 'border-rose-300 dark:border-rose-800/80'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Status Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="print-pill-neutral w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="space-y-1 min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white leading-snug break-words">
                          {q.question}
                        </h4>
                        {(q.subjectName || q.source || q.pattern) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {q.subjectName && (
                              <span className="print-pill-neutral inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                                <span>{q.subjectName}</span>
                              </span>
                            )}
                            {q.source && (
                              <span className="print-info-box inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60">
                                <span>Source: {q.source}</span>
                              </span>
                            )}
                            {q.pattern && (
                              <span className="print-explanation-box inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                                <span>Pattern: {q.pattern}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) =>
                          handleToggleBookmark(e, q, {
                            subjectName: q.subjectName || examResult.subjectName,
                            topicName: q.topicName || examResult.topicName,
                            modelSetId: examResult.modelSetId,
                            modelSetTitle: q.modelSetTitle || examResult.modelSetTitle
                          })
                        }
                        className={`print:hidden p-1.5 rounded-full border transition-colors ${
                          isQuestionBookmarked(q.id, q.question)
                            ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-500'
                            : 'bg-slate-50 dark:bg-[#28282c] border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                        }`}
                        title={isQuestionBookmarked(q.id, q.question) ? 'Remove Bookmark' : 'Bookmark Question'}
                      >
                        <Star className={`w-3.5 h-3.5 ${isQuestionBookmarked(q.id, q.question) ? 'fill-amber-400' : ''}`} />
                      </button>

                      {isCorrect && (
                        <span className="print-pill-correct shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Correct</span>
                        </span>
                      )}

                      {isWrong && (
                        <span className="print-pill-wrong shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Wrong (-{examResult.negativeMarkRate})</span>
                        </span>
                      )}

                      {isSkipped && (
                        <span className="print-pill-neutral shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center gap-1">
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>Skipped</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Options List */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt, optIdx) => {
                      const isOptionCorrect = opt.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
                      const isOptionSelected = userAnswer === opt;

                      let optClasses = 'print-muted-box border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-[#28282c] text-text-primary dark:text-slate-200';
                      if (isOptionCorrect) {
                        optClasses = 'print-correct-box border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-semibold ring-1 ring-emerald-500';
                      } else if (isOptionSelected && isWrong) {
                        optClasses = 'print-wrong-box border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 font-semibold ring-1 ring-rose-500';
                      }

                      return (
                        <div key={optIdx} className={`p-2 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${optClasses}`}>
                          <span className="break-words min-w-0 flex-1">{opt}</span>
                          {isOptionCorrect && (
                            <span className="print-pill-correct text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded shrink-0">
                              Correct Answer
                            </span>
                          )}
                          {isOptionSelected && isWrong && (
                            <span className="print-pill-wrong text-[10px] uppercase font-bold text-rose-700 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/60 px-1.5 py-0.5 rounded shrink-0">
                              Your Choice
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation Box */}
                  {q.explanation && (
                    <div className="print-explanation-box p-2.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 rounded-lg text-xs space-y-0.5">
                      <span className="font-bold text-amber-900 dark:text-amber-300 print:text-amber-950 block">
                        💡 Explanation & Analysis:
                      </span>
                      <p className="text-amber-950 dark:text-amber-200/90 print:text-slate-900 leading-relaxed font-sans">
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ==================== RENDER: MAIN QUESTION BANK & HIERARCHY ====================
  return (
    <div className="flex-1 p-3 sm:p-4 space-y-3 max-w-6xl mx-auto w-full min-w-0 animate-fade-up">
      {/* Top Header Card */}
      <div className="bg-white dark:bg-[#202022] rounded-xl border border-border dark:border-slate-800 p-3 sm:p-3.5 shadow-2xs flex flex-col gap-2.5 transition-colors">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="btn-pill p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full transition-all shrink-0"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-xs shrink-0">
              <FileCheck2 className="w-4 h-4 text-amber-200 dark:text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-serif font-black text-text-primary dark:text-white tracking-tight break-words leading-tight">
                PYQ Practice & Model Sets
              </h1>
              <p className="text-[11px] text-text-secondary dark:text-slate-400">
                Hierarchical Previous Year Questions • IndexedDB Local Storage • OMR Exam Mode
              </p>
            </div>
          </div>
        </div>

        {/* Individual Outlined Levitating Navigation Buttons (no #f1f5f9 oval backdrop) */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 pt-2 border-t border-border/60 dark:border-slate-800/80">
          <button
            onClick={() => setActiveTab('bank')}
            className={`card-levitate inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'bank'
                ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20'
                : 'bg-white dark:bg-[#242428] border-border dark:border-slate-700 text-text-primary dark:text-slate-200 hover:border-primary/50 dark:hover:border-emerald-600 shadow-2xs'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Question Bank</span>
          </button>

          <button
            onClick={() => setActiveTab('search')}
            className={`card-levitate inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'search'
                ? 'bg-teal-700 text-white border-teal-700 shadow-sm shadow-teal-700/20'
                : 'bg-white dark:bg-[#242428] border-teal-300 dark:border-teal-800/80 text-teal-800 dark:text-teal-300 hover:border-teal-600 shadow-2xs'
            }`}
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Global Search</span>
          </button>

          <button
            onClick={() => setActiveTab('mock-builder')}
            className={`card-levitate inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'mock-builder'
                ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20'
                : 'bg-white dark:bg-[#242428] border-primary/40 dark:border-emerald-800/80 text-primary dark:text-emerald-300 hover:border-primary shadow-2xs'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Mock Builder</span>
          </button>

          <button
            onClick={() => setActiveTab('bookmarks')}
            className={`card-levitate inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'bookmarks'
                ? 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/20'
                : 'bg-white dark:bg-[#242428] border-amber-300 dark:border-amber-800/80 text-amber-700 dark:text-amber-300 hover:border-amber-500 shadow-2xs'
            }`}
          >
            <Star className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'bookmarks' ? 'fill-white' : 'fill-amber-400 text-amber-500'}`} />
            <span className="truncate">Bookmarks ({bookmarks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`card-levitate inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/20'
                : 'bg-white dark:bg-[#242428] border-emerald-300 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 hover:border-emerald-500 shadow-2xs'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Exam History ({examHistory.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('mistakes')}
            className={`card-levitate inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'mistakes'
                ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/20'
                : 'bg-white dark:bg-[#242428] border-rose-300 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 hover:border-rose-500 shadow-2xs'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Mistake Bank ({mistakes.length})</span>
          </button>
        </div>
      </div>

      {/* Overview Analytics Cards (Shown above Question Bank, below Header; on other tabs inputs come first) */}
      {activeTab === 'bank' && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="card-levitate bg-white dark:bg-[#202022] border border-border dark:border-slate-800 px-3 py-2.5 rounded-xl shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary dark:text-slate-400">
                PYQ Subjects
              </span>
              <Folder className="w-3.5 h-3.5 text-primary dark:text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-lg sm:text-xl font-black text-primary dark:text-emerald-400 tabular-nums">{totalStats.subjectsCount}</span>
              <span className="text-[10px] text-text-secondary dark:text-slate-400">folders</span>
            </div>
          </div>

          <div className="card-levitate bg-white dark:bg-[#202022] border border-border dark:border-slate-800 px-3 py-2.5 rounded-xl shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary dark:text-slate-400">
                Model Sets
              </span>
              <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{totalStats.setsCount}</span>
              <span className="text-[10px] text-text-secondary dark:text-slate-400">sets</span>
            </div>
          </div>

          <div className="card-levitate bg-white dark:bg-[#202022] border border-border dark:border-slate-800 px-3 py-2.5 rounded-xl shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary dark:text-slate-400">
                MCQ Questions
              </span>
              <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-lg sm:text-xl font-black text-teal-600 dark:text-teal-400 tabular-nums">{totalStats.questionsCount}</span>
              <span className="text-[10px] text-text-secondary dark:text-slate-400">with solutions</span>
            </div>
          </div>

          {/* Replaced Storage Engine with Subject-Wise Mistake Bank Tile */}
          <div 
            onClick={() => setActiveTab('mistakes')}
            className="card-levitate bg-white dark:bg-[#202022] border border-border dark:border-slate-800 hover:border-rose-400 dark:hover:border-rose-700/80 px-3 py-2.5 rounded-xl shadow-2xs flex flex-col justify-between cursor-pointer group transition-all"
            title="Open Subject-Wise Mistake Bank"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Mistake Bank
              </span>
              <div className="p-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 group-hover:scale-110 transition-transform">
                <AlertTriangle className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-1.5 mt-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400 tabular-nums">{mistakes.length}</span>
                <span className="text-[10px] text-text-secondary dark:text-slate-400">questions</span>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300">
                Re-Exam
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB: GLOBAL QUESTION SEARCH ==================== */}
      {activeTab === 'search' && (
        <section className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-2xs space-y-3 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/80 dark:border-slate-800">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-primary dark:text-emerald-400 shrink-0" />
                <span>Global PYQ Question Search</span>
              </h3>
              <p className="text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
                Search across all {totalStats.questionsCount} questions, options, explanations, and past exam sources.
              </p>
            </div>

            {searchResults.length > 0 && (
              <button
                onClick={() =>
                  handleStartCustomExamFromQuestions(
                    searchResults.map((r, i) => ({
                      ...r.question,
                      id: `sr-${r.question.id}-${i}`,
                      subjectName: r.subjectName,
                      topicName: r.topicName,
                      modelSetTitle: r.modelSetTitle
                    })),
                    globalSearchQuery.trim()
                      ? `Search Exam: "${globalSearchQuery.trim()}" (${searchResults.length} Qs)`
                      : `Filtered Bank Practice (${searchResults.length} Qs)`
                  )
                }
                className="btn-pill px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-600/20 flex items-center gap-1.5 self-start sm:self-auto shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Practice Matching ({searchResults.length})</span>
              </button>
            )}
          </div>

          {/* Search & Filter Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
            <div className="md:col-span-6 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                placeholder="Search keyword, exam source (e.g. 45th BCS), answer or topic..."
                className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {globalSearchQuery && (
                <button
                  onClick={() => setGlobalSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <select
                value={globalSearchSubjectId}
                onChange={(e) => setGlobalSearchSubjectId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-text-primary dark:text-white"
              >
                <option value="all">All Subjects ({subjects.length})</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <label className="md:col-span-3 flex items-center gap-2 px-3 py-2 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 rounded-xl cursor-pointer select-none">
              <input
                type="checkbox"
                checked={globalSearchOnlyBookmarked}
                onChange={(e) => setGlobalSearchOnlyBookmarked(e.target.checked)}
                className="accent-amber-500 rounded"
              />
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
              <span className="text-xs font-bold text-amber-900 dark:text-amber-300">Bookmarked Only</span>
            </label>
          </div>

          {/* Search Results */}
          {searchLoading ? (
            <div className="py-8 text-center text-xs text-text-secondary dark:text-slate-400">
              Searching questions...
            </div>
          ) : searchResults.length > 0 ? (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-text-secondary dark:text-slate-400">
                Showing {Math.min(searchResults.length, 100)} of {searchResults.length} matching questions
              </div>
              {searchResults.slice(0, 100).map((match, idx) => {
                const q = match.question;
                const key = `${match.modelSetId}-${q.id}-${idx}`;
                const isRevealed = !!expandedSearchAnswers[key];
                const bookmarked = isQuestionBookmarked(q.id, q.question);

                return (
                  <div
                    key={key}
                    className="p-2.5 sm:p-3 bg-slate-50/60 dark:bg-[#252529] border border-slate-200 dark:border-slate-800 rounded-xl space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                            style={{ backgroundColor: match.subjectColor || '#2563eb' }}
                          >
                            {match.subjectName}
                          </span>
                          <span className="text-[11px] font-medium text-text-secondary dark:text-slate-400 break-words">
                            {match.topicName} • {match.modelSetTitle}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-text-primary dark:text-white leading-snug break-words">
                          {q.question}
                        </p>
                        {(q.source || q.pattern) && (
                          <div className="flex flex-wrap gap-1.5">
                            {q.source && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60">
                                Source: {q.source}
                              </span>
                            )}
                            {q.pattern && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                                Pattern: {q.pattern}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto">
                        <button
                          onClick={(e) =>
                            handleToggleBookmark(e, q, {
                              subjectId: match.subjectId,
                              subjectName: match.subjectName,
                              topicId: match.topicId,
                              topicName: match.topicName,
                              modelSetId: match.modelSetId,
                              modelSetTitle: match.modelSetTitle
                            })
                          }
                          className={`p-1.5 rounded-full border transition-colors ${
                            bookmarked
                              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-500'
                              : 'bg-white dark:bg-[#323238] border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                          }`}
                          title={bookmarked ? 'Remove Bookmark' : 'Bookmark Question'}
                        >
                          <Star className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-400' : ''}`} />
                        </button>

                        <button
                          onClick={() => setExpandedSearchAnswers(prev => ({ ...prev, [key]: !prev[key] }))}
                          className="btn-pill px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-[#323238] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-full flex items-center gap-1"
                        >
                          {isRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          <span>{isRevealed ? 'Hide Answer' : 'View Answer'}</span>
                        </button>
                      </div>
                    </div>

                    {isRevealed && (
                      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {q.options.map((opt, oi) => {
                            const isAns = opt.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
                            return (
                              <div
                                key={oi}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                                  isAns
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold'
                                    : 'bg-white dark:bg-[#202022] border-slate-200 dark:border-slate-700 text-text-secondary dark:text-slate-300'
                                }`}
                              >
                                {opt}
                              </div>
                            );
                          })}
                        </div>
                        {q.explanation && (
                          <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 rounded-lg text-xs text-amber-950 dark:text-amber-200">
                            <strong className="block mb-0.5">💡 Explanation:</strong>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-text-secondary dark:text-slate-400 space-y-2">
              <Search className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-semibold">No matching questions found.</p>
              <p className="text-xs">Try clearing filters or searching with a broader term.</p>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB: CUSTOM FULL-LENGTH MOCK TEST BUILDER ==================== */}
      {activeTab === 'mock-builder' && (
        <section className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-2xs space-y-3 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/80 dark:border-slate-800">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-primary dark:text-emerald-400 shrink-0" />
                <span>Full-Length Custom Mock Test Builder</span>
              </h3>
              <p className="text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
                Mix questions across subjects just like real BCS / Bank Preliminary exams. Wrong answers automatically save to each question&apos;s true subject folder!
              </p>
            </div>

            <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl shrink-0 self-start sm:self-auto">
              <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">Selected:</span>
              <span className="text-base font-black text-primary dark:text-emerald-400 tabular-nums">{totalSelectedMockQuestions} Qs</span>
            </div>
          </div>

          {/* Exam Title & Presets */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 space-y-1">
              <label className="text-xs font-bold text-text-primary dark:text-white">Mock Test Title</label>
              <input
                type="text"
                value={mockTitle}
                onChange={(e) => setMockTitle(e.target.value)}
                placeholder="e.g., 47th BCS Full-Length Simulation"
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-text-primary dark:text-white"
              />
            </div>

            <div className="lg:col-span-7 space-y-1">
              <label className="text-xs font-bold text-text-primary dark:text-white block">Quick Exam Presets</label>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyMockPreset('bcs')}
                  className="btn-pill px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-full text-[11px] font-bold"
                >
                  BCS Proportions
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyMockPreset('bank')}
                  className="btn-pill px-2.5 py-1 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-full text-[11px] font-bold"
                >
                  Bank Officer Mix
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyMockPreset('equal')}
                  className="btn-pill px-2.5 py-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 rounded-full text-[11px] font-bold"
                >
                  Equal Mix (10 / Subject)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyMockPreset('clear')}
                  className="btn-pill px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full text-[11px] font-semibold"
                >
                  Clear All
                </button>
              </div>
            </div>
          </div>

          {/* Options Toggles */}
          <div className="flex flex-wrap items-center gap-3 p-2.5 bg-slate-50 dark:bg-[#28282c] rounded-xl border border-slate-200/80 dark:border-slate-700">
            <label className="flex items-center gap-2 text-xs font-bold text-text-primary dark:text-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={mockShuffle}
                onChange={(e) => setMockShuffle(e.target.checked)}
                className="accent-primary"
              />
              <Shuffle className="w-3.5 h-3.5 text-primary dark:text-emerald-400" />
              <span>Shuffle Mixed Questions Order</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-text-primary dark:text-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={mockPrioritizeMistakes}
                onChange={(e) => setMockPrioritizeMistakes(e.target.checked)}
                className="accent-rose-600"
              />
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Prioritize My Mistake Bank Questions First</span>
            </label>
          </div>

          {/* Subject Question Allocation Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
            {subjects.map(s => {
              const avail = subjectQuestionCounts[s.id] || 0;
              const currentCount = Math.min(avail, mockAllocations[s.id] || 0);

              return (
                <div
                  key={s.id}
                  className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                    currentCount > 0
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/35 border-primary/40 dark:border-emerald-700'
                      : 'bg-slate-50/60 dark:bg-[#252529] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: s.color || '#2563eb' }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-text-primary dark:text-white truncate">{s.name}</p>
                        {s.bengaliName && (
                          <p className="text-[10px] text-text-secondary dark:text-slate-400 truncate bengali-text">
                            {s.bengaliName}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-[#323238] border border-slate-200 dark:border-slate-700 text-text-secondary dark:text-slate-300 shrink-0">
                      {avail} avail
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={currentCount <= 0}
                        onClick={() => handleUpdateMockAllocation(s.id, currentCount - 5)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-[#323238] border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
                      >
                        -5
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={avail}
                        value={currentCount}
                        disabled={avail === 0}
                        onChange={(e) => handleUpdateMockAllocation(s.id, parseInt(e.target.value, 10))}
                        className="w-16 text-center py-1 rounded-lg bg-white dark:bg-[#202022] border border-slate-200 dark:border-slate-700 text-xs font-black text-text-primary dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={currentCount >= avail}
                        onClick={() => handleUpdateMockAllocation(s.id, currentCount + 5)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-[#323238] border border-slate-200 dark:border-slate-700 text-xs font-bold disabled:opacity-40"
                      >
                        +5
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={avail === 0}
                      onClick={() => handleUpdateMockAllocation(s.id, currentCount === avail ? 0 : avail)}
                      className="text-[11px] font-bold text-primary dark:text-emerald-400 hover:underline disabled:opacity-40"
                    >
                      {currentCount === avail && avail > 0 ? 'Reset' : 'Max'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/80 dark:border-slate-800">
            <p className="text-xs text-text-secondary dark:text-slate-400">
              Suggested Timer: <strong>{Math.min(180, Math.max(5, Math.ceil(totalSelectedMockQuestions * 0.8)))} mins</strong> (adjustable up to 180 min in setup modal)
            </p>
            <button
              type="button"
              disabled={totalSelectedMockQuestions === 0}
              onClick={handleBuildAndStartMock}
              className="btn-pill px-5 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white rounded-full text-xs sm:text-sm font-bold shadow-md shadow-primary/20 flex items-center justify-center gap-2 w-full sm:w-auto"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Configure & Start Mock Exam ({totalSelectedMockQuestions} Qs)</span>
            </button>
          </div>
        </section>
      )}

      {/* ==================== TAB: BOOKMARKS & PERSONAL NOTES ==================== */}
      {activeTab === 'bookmarks' && (
        <section className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-2xs space-y-3 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/80 dark:border-slate-800">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
                <span>Bookmarked Questions & Personal Notes</span>
              </h3>
              <p className="text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
                Star high-yield or tricky questions during exams or search, add personal memory tricks, and revise anytime.
              </p>
            </div>

            {filteredBookmarks.length > 0 && (
              <button
                onClick={() =>
                  handleStartCustomExamFromQuestions(
                    filteredBookmarks.map((b, i) => ({
                      id: b.questionId || `bmk-q-${i}`,
                      question: b.question,
                      options: b.options,
                      correct_answer: b.correct_answer,
                      explanation: b.explanation,
                      source: b.source || b.modelSetTitle,
                      pattern: b.pattern,
                      marks: b.marks || 1,
                      subjectName: b.subjectName,
                      topicName: b.topicName,
                      modelSetTitle: b.modelSetTitle
                    })),
                    bookmarkSubjectFilter === 'all'
                      ? `Bookmarked Questions Practice (${filteredBookmarks.length} Qs)`
                      : `${bookmarkSubjectFilter} Bookmarks Exam (${filteredBookmarks.length} Qs)`,
                    bookmarkSubjectFilter === 'all' ? 'Bookmarked Questions' : bookmarkSubjectFilter,
                    'Bookmark Revision'
                  )
                }
                className="btn-pill px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-sm shadow-amber-500/20 flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Practice Bookmarked ({filteredBookmarks.length})</span>
              </button>
            )}
          </div>

          {bookmarks.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bookmarkSearchQuery}
                  onChange={(e) => setBookmarkSearchQuery(e.target.value)}
                  placeholder="Filter bookmarks by keyword or personal note..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setBookmarkSubjectFilter('all')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                    bookmarkSubjectFilter === 'all'
                      ? 'bg-primary text-white'
                      : 'bg-slate-100 dark:bg-[#28282c] text-text-secondary dark:text-slate-300'
                  }`}
                >
                  All ({bookmarks.length})
                </button>
                {bookmarkSubjectsList.map(subj => (
                  <button
                    key={subj}
                    onClick={() => setBookmarkSubjectFilter(subj)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                      bookmarkSubjectFilter === subj
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-100 dark:bg-[#28282c] text-text-secondary dark:text-slate-300'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredBookmarks.length > 0 ? (
            <div className="space-y-2.5">
              {filteredBookmarks.map((b, idx) => {
                const showAns = !!expandedBookmarkAnswers[b.id];
                const isEditingNote = editingNoteId === b.id;

                return (
                  <div
                    key={b.id}
                    className="p-2.5 sm:p-3 bg-slate-50/60 dark:bg-[#252529] border border-slate-200 dark:border-slate-800 rounded-xl space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                            #{idx + 1} • {b.subjectName}
                          </span>
                          <span className="text-[11px] text-text-secondary dark:text-slate-400 break-words">
                            {b.topicName} • {b.modelSetTitle}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-text-primary dark:text-white leading-snug break-words">
                          {b.question}
                        </p>
                        {(b.source || b.pattern) && (
                          <div className="flex flex-wrap gap-1.5">
                            {b.source && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60">
                                Source: {b.source}
                              </span>
                            )}
                            {b.pattern && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                                Pattern: {b.pattern}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto">
                        <button
                          onClick={() => setExpandedBookmarkAnswers(prev => ({ ...prev, [b.id]: !prev[b.id] }))}
                          className="btn-pill px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-[#323238] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-full flex items-center gap-1"
                        >
                          {showAns ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          <span>{showAns ? 'Hide Answer' : 'View Answer'}</span>
                        </button>
                        <button
                          onClick={(e) => handleDeleteBookmark(e, b.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors"
                          title="Remove bookmark"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {showAns && (
                      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {b.options.map((opt, oi) => {
                            const isAns = opt.trim().toLowerCase() === b.correct_answer.trim().toLowerCase();
                            return (
                              <div
                                key={oi}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                                  isAns
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold'
                                    : 'bg-white dark:bg-[#202022] border-slate-200 dark:border-slate-700 text-text-secondary dark:text-slate-300'
                                }`}
                              >
                                {opt}
                              </div>
                            );
                          })}
                        </div>
                        {b.explanation && (
                          <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 rounded-lg text-xs text-amber-950 dark:text-amber-200">
                            <strong className="block mb-0.5">💡 Explanation:</strong>
                            {b.explanation}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Personal Note Box */}
                    <div className="p-2.5 bg-white dark:bg-[#202022] border border-slate-200/80 dark:border-slate-700/80 rounded-lg space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-text-primary dark:text-slate-200 flex items-center gap-1.5">
                          <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                          <span>Personal Revision Note</span>
                        </span>
                        {!isEditingNote && (
                          <button
                            onClick={() => {
                              setEditingNoteId(b.id);
                              setEditingNoteText(b.personalNote || '');
                            }}
                            className="text-[11px] font-bold text-primary dark:text-emerald-400 hover:underline flex items-center gap-1"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>{b.personalNote ? 'Edit Note' : 'Add Note'}</span>
                          </button>
                        )}
                      </div>

                      {isEditingNote ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={editingNoteText}
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            placeholder="Write mnemonic, formula shortcut, or common trap..."
                            className="w-full p-2 text-xs bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-lg text-text-primary dark:text-white"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setEditingNoteId(null);
                                setEditingNoteText('');
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSaveBookmarkNote(b.id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
                            >
                              <Save className="w-3 h-3" />
                              <span>Save Note</span>
                            </button>
                          </div>
                        </div>
                      ) : b.personalNote ? (
                        <p className="text-xs text-text-secondary dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {b.personalNote}
                        </p>
                      ) : (
                        <p className="text-[11px] italic text-slate-400">No personal note added yet.</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-text-secondary dark:text-slate-400 space-y-2">
              <Star className="w-8 h-8 mx-auto text-amber-400" />
              <p className="text-sm font-semibold">
                {bookmarks.length === 0 ? 'No bookmarked questions yet.' : 'No bookmarks match your filter.'}
              </p>
              <p className="text-xs max-w-md mx-auto">
                Click the star icon on any question inside an exam, solution report, mistake bank, or Global Search to bookmark it here.
              </p>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB: SUBJECT-WISE MISTAKE BANK ==================== */}
      {activeTab === 'mistakes' && (
        <section className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-2xs space-y-3 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/80 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-lg bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <h3 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white">
                  PYQ Subject-Wise Mistake Bank
                </h3>
              </div>
              <p className="text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
                All questions answered incorrectly in PYQ Practice exams organized into subject folders. Take subject-wise re-exams to master every concept!
              </p>
            </div>

            {mistakes.length > 0 && (
              <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                <button
                  onClick={() => handleStartMistakeExam()}
                  className="btn-pill px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/20 flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Start All Mistakes Exam ({mistakes.length})</span>
                </button>
              </div>
            )}
          </div>

          {mistakes.length > 0 ? (
            <div className="space-y-2.5">
              {Object.keys(mistakesBySubject).map((subjName) => {
                const subjMistakes = mistakesBySubject[subjName];
                const isExpanded = expandedMistakeSubject === subjName;
                const matchedSubject = subjects.find(s => s.name.toLowerCase() === subjName.toLowerCase());

                return (
                  <div
                    key={subjName}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-3 bg-slate-50/50 dark:bg-[#252529] space-y-2.5 transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold shadow-2xs shrink-0"
                          style={{ backgroundColor: matchedSubject?.color || '#e11d48' }}
                        >
                          <Folder className="w-4 h-4 text-white" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white break-words">
                              {subjName}
                            </h4>
                            {matchedSubject?.bengaliName && (
                              <span className="text-[11px] text-text-secondary dark:text-slate-400 font-medium bengali-text">
                                ({matchedSubject.bengaliName})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                            {subjMistakes.length} {subjMistakes.length === 1 ? 'mistake recorded' : 'mistakes recorded'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
                        {/* Start Subject Mistake Exam Button */}
                        <button
                          onClick={() => handleStartMistakeExam(subjName)}
                          className="btn-pill px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold shadow-xs shadow-rose-600/20 flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Play className="w-3 h-3 fill-white" />
                          <span>Take {subjName} Mistake Exam</span>
                        </button>

                        {/* Toggle questions preview */}
                        <button
                          onClick={() => setExpandedMistakeSubject(isExpanded ? null : subjName)}
                          className="btn-pill px-2.5 py-1 bg-white dark:bg-[#323238] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-semibold cursor-pointer transition-all"
                        >
                          {isExpanded ? 'Hide Questions' : `Review (${subjMistakes.length})`}
                        </button>

                        {/* Clear subject mistakes */}
                        <button
                          onClick={() => handleClearSubjectMistakes(subjName)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors cursor-pointer"
                          title={`Clear all mistakes for ${subjName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Mistake Questions List */}
                    {isExpanded && (
                      <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                        {subjMistakes.map((m, idx) => (
                          <div
                            key={m.id || idx}
                            className="p-2.5 sm:p-3 bg-white dark:bg-[#202022] border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 shadow-2xs relative group"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <span className="w-5 h-5 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-400 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-text-primary dark:text-white leading-snug break-words">
                                    {m.question}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 mt-1">
                                    <span className="text-[10px] text-text-secondary dark:text-slate-400 font-medium break-words">
                                      Topic: {m.topicName} • Set: {m.modelSetTitle}
                                    </span>
                                    {m.source && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.5 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800/60 rounded">
                                        Source: {m.source}
                                      </span>
                                    )}
                                    {m.pattern && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.5 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 rounded">
                                        Pattern: {m.pattern}
                                      </span>
                                    )}
                                    {m.timesWrong > 1 && (
                                      <span className="text-[9px] font-bold px-1.5 py-0.2 bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 rounded">
                                        Missed {m.timesWrong} times
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
                                <button
                                  onClick={(e) =>
                                    handleToggleBookmark(
                                      e,
                                      {
                                        id: m.questionId,
                                        question: m.question,
                                        options: m.options,
                                        correct_answer: m.correct_answer,
                                        explanation: m.explanation,
                                        source: m.source,
                                        pattern: m.pattern,
                                        marks: m.marks
                                      },
                                      {
                                        subjectName: m.subjectName,
                                        topicName: m.topicName,
                                        modelSetTitle: m.modelSetTitle
                                      }
                                    )
                                  }
                                  className={`p-1 rounded-lg transition-colors cursor-pointer ${
                                    isQuestionBookmarked(m.questionId, m.question)
                                      ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60'
                                      : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                  }`}
                                  title={isQuestionBookmarked(m.questionId, m.question) ? 'Remove Bookmark' : 'Bookmark Question'}
                                >
                                  <Star className={`w-3.5 h-3.5 ${isQuestionBookmarked(m.questionId, m.question) ? 'fill-amber-400' : ''}`} />
                                </button>

                                <button
                                  onClick={(e) => handleDeleteMistake(e, m.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors cursor-pointer shrink-0"
                                  title="Remove question from mistake bank"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Answers Breakdown */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div className="p-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-300">
                                <span className="block text-[9px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-0.5">
                                  Your Wrong Answer:
                                </span>
                                <span className="font-medium">{m.userWrongAnswer || 'Skipped'}</span>
                              </div>

                              <div className="p-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-300">
                                <span className="block text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-0.5">
                                  Correct Answer:
                                </span>
                                <span className="font-bold">{m.correct_answer}</span>
                              </div>
                            </div>

                            {/* Explanation if present */}
                            {m.explanation && (
                              <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 rounded-lg text-xs space-y-0.5">
                                <span className="font-bold text-amber-900 dark:text-amber-300 block">
                                  💡 Explanation & Reference:
                                </span>
                                <p className="text-amber-950 dark:text-amber-200/90 leading-relaxed font-sans">
                                  {m.explanation}
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-text-secondary dark:text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-text-primary dark:text-white">
                No PYQ Mistakes Recorded Yet!
              </h4>
              <p className="text-xs max-w-md mx-auto text-text-secondary dark:text-slate-400 leading-relaxed">
                Whenever you take a model set exam in PYQ Practice, any questions you get wrong will be automatically organized here into subject folders so you can review and retake them until mastered.
              </p>
              <button
                onClick={() => setActiveTab('bank')}
                className="btn-pill px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Go to Question Bank</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 2: EXAM HISTORY & REPORTS ==================== */}
      {activeTab === 'history' && (
        <section className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/80 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-serif font-black text-text-primary dark:text-white">
                  Exam History & Score Records
                </h3>
                <span className="text-xs font-semibold text-text-secondary dark:text-slate-400 tabular-nums shrink-0">
                  · {filteredExamHistory.length}{historySearchQuery.trim() ? ` of ${examHistory.length}` : ''} attempts
                </span>
              </div>
              <p className="text-[11px] text-text-secondary dark:text-slate-400 mt-0.5">
                Saved attempts with full scorecard and detailed answers
              </p>
            </div>

            {examHistory.length > 0 && (
              <div className="relative w-full sm:w-72 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearchQuery}
                  onChange={e => setHistorySearchQuery(e.target.value)}
                  placeholder="Search topic, subject, set or date..."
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
            )}
          </div>

          {examHistory.length > 0 ? (
            <div className="space-y-3">
              {filteredExamHistory.length === 0 ? (
                <div className="py-8 text-center text-text-secondary dark:text-slate-400 space-y-2 border border-dashed border-border dark:border-slate-700 rounded-xl">
                  <p className="text-xs font-semibold">
                    No exam records found matching "{historySearchQuery}"
                  </p>
                  <button
                    type="button"
                    onClick={() => setHistorySearchQuery('')}
                    className="btn-pill px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-semibold text-text-primary dark:text-white"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <>
                  {/* Cumulative Topic Correct vs Wrong Bar Graph */}
                  <TopicBreakdownChart
                    topics={filteredPyqHistoryTopicStats}
                    title={historySearchQuery.trim() ? `Topic Analysis — "${historySearchQuery.trim()}"` : 'Cumulative Topic-Wise Analysis (All PYQ History)'}
                    subtitle="Combined correct vs wrong breakdown across matching past exams — click any exam record below to see its full report"
                  />

                  <div className="divide-y divide-border/60 dark:divide-slate-800">
                  {filteredExamHistory.map(hist => (
                    <div
                      key={hist.id}
                      onClick={() => handleViewHistoricalResult(hist)}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-[#28282c] px-2.5 rounded-xl transition-all cursor-pointer group"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-primary/10 text-primary dark:bg-emerald-950 dark:text-emerald-300">
                            {hist.subjectName}
                          </span>
                          <span className="text-xs font-medium text-text-secondary dark:text-slate-400 break-words">
                            {hist.topicName}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-text-primary dark:text-white group-hover:text-primary dark:group-hover:text-emerald-400 transition-colors break-words">
                          {hist.modelSetTitle}
                        </h4>
                        <p className="text-[11px] text-text-secondary dark:text-slate-400">
                          Date: {new Date(hist.date).toLocaleDateString()} {new Date(hist.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Time: {formatTime(hist.timeSpentSeconds)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 sm:gap-4 shrink-0 pt-2 sm:pt-0 border-t border-slate-100 dark:border-slate-800/80 sm:border-t-0">
                        <div className="text-left sm:text-right">
                          <div className="flex items-baseline gap-1">
                            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                              {hist.marksObtained}
                            </span>
                            <span className="text-xs text-text-secondary dark:text-slate-400">
                              / {hist.totalPossibleMarks}
                            </span>
                          </div>
                          <span className="text-[10px] text-text-secondary dark:text-slate-400 font-medium">
                            Accuracy: {hist.accuracy}%
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewHistoricalResult(hist);
                            }}
                            className="btn-pill px-3 py-1.5 text-xs font-semibold bg-white dark:bg-[#323238] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 rounded-full flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          <button
                            onClick={(e) => handleDeleteHistory(e, hist.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-full transition-colors"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-text-secondary dark:text-slate-400 space-y-2">
              <History className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-semibold">No exam history recorded yet.</p>
              <p className="text-xs">Take an exam from any model set to see detailed results and scorecards here.</p>
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 1: QUESTION BANK & HIERARCHY ==================== */}
      {activeTab === 'bank' && (
        <section className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-3 sm:p-4 shadow-2xs space-y-3 transition-colors">
          {/* Breadcrumb Hierarchy Navigation Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-border/80 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-text-secondary dark:text-slate-400 flex-wrap min-w-0">
              <button
                onClick={handleBackToSubjects}
                className={`hover:text-primary dark:hover:text-white transition-colors flex items-center gap-1.5 ${
                  !selectedSubjectId ? 'text-text-primary dark:text-white font-bold' : ''
                }`}
              >
                <Folder className="w-3.5 h-3.5 shrink-0" />
                <span>All Subjects</span>
              </button>

              {currentSubject && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <button
                    onClick={handleBackToTopics}
                    className={`hover:text-primary dark:hover:text-white transition-colors truncate max-w-[180px] sm:max-w-none ${
                      !selectedTopicId ? 'text-text-primary dark:text-white font-bold' : ''
                    }`}
                  >
                    {currentSubject.name}
                  </button>
                </>
              )}

              {currentTopic && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-text-primary dark:text-white font-bold truncate max-w-[180px] sm:max-w-none">
                    {currentTopic.name}
                  </span>
                </>
              )}
            </div>

            {/* Context-aware Add / Upload Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!selectedSubjectId && (
                <button
                  onClick={handleOpenCreateSubject}
                  className="btn-pill px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ New Subject</span>
                </button>
              )}

              {selectedSubjectId && !selectedTopicId && (
                <button
                  onClick={handleOpenCreateTopic}
                  className="btn-pill px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>+ New Topic</span>
                </button>
              )}

              {selectedSubjectId && selectedTopicId && (
                <button
                  onClick={() => {
                    setUploadText('');
                    setUploadFileName('');
                    setParsedPreview(null);
                    setUploadError(null);
                    setShowUploadModal(true);
                  }}
                  className="btn-pill px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs shadow-emerald-600/20"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>+ Upload Model Set (.json)</span>
                </button>
              )}
            </div>
          </div>

          {/* LEVEL 1: ALL SUBJECTS VIEW */}
          {!selectedSubjectId && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary dark:text-slate-400">
                <span className="font-semibold uppercase tracking-wider text-[10px]">
                  Select a Subject Folder
                </span>
                <span>{subjects.length} Subjects available</span>
              </div>

              {subjects.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {subjects.map(subj => {
                    let totalSets = 0;
                    let totalQs = 0;
                    subj.topics.forEach(t => {
                      totalSets += t.modelSets.length;
                      t.modelSets.forEach(m => {
                        totalQs += m.totalQuestions;
                      });
                    });

                    return (
                      <div
                        key={subj.id}
                        onClick={() => handleSelectSubject(subj.id)}
                        className="card-levitate bg-slate-50/80 hover:bg-white dark:bg-[#28282c] dark:hover:bg-[#303036] border border-border/80 dark:border-slate-800 hover:border-primary/40 dark:hover:border-emerald-500/40 p-2.5 rounded-xl transition-all cursor-pointer shadow-2xs group flex flex-col justify-between select-none min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                                style={{ backgroundColor: subj.color || '#1B5E43' }}
                              />
                              <span className="text-[9px] font-bold uppercase tracking-wider text-text-secondary dark:text-slate-400 truncate">
                                {subj.topics.length} {subj.topics.length === 1 ? 'Topic' : 'Topics'}
                              </span>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                onClick={(e) => handleOpenEditSubject(e, subj)}
                                className="p-1 text-slate-400 hover:text-primary dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-md transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                title="Edit subject"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteSubject(e, subj)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-md transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                title="Delete subject"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <h4 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white group-hover:text-primary dark:group-hover:text-emerald-400 transition-colors truncate">
                            {subj.name}
                          </h4>
                          {subj.bengaliName && subj.bengaliName !== subj.name && (
                            <p className="text-[10px] text-text-secondary dark:text-slate-400 mt-0.5 bengali-text truncate">
                              {subj.bengaliName}
                            </p>
                          )}
                        </div>

                        <div className="border-t border-slate-200/80 dark:border-slate-700/80 pt-1.5 mt-2 flex items-center justify-between text-[10px] text-text-secondary dark:text-slate-400 font-medium">
                          <span>{totalSets} Sets</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200 tabular-nums">{totalQs} Qs</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-text-secondary dark:text-slate-400 space-y-2.5">
                  <FolderPlus className="w-7 h-7 mx-auto text-slate-400" />
                  <p className="text-xs font-semibold">No PYQ subjects available yet.</p>
                  <button
                    onClick={handleOpenCreateSubject}
                    className="btn-pill px-3.5 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-bold"
                  >
                    + Create First Subject
                  </button>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 2: TOPICS VIEW (Inside selected subject) */}
          {selectedSubjectId && currentSubject && !selectedTopicId && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary dark:text-slate-400">
                <span className="font-semibold uppercase tracking-wider text-[10px] break-words">
                  Topics inside "{currentSubject.name}"
                </span>
                <span className="shrink-0">{currentSubject.topics.length} Topics</span>
              </div>

              {currentSubject.topics.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {currentSubject.topics.map(topic => {
                    const totalQs = topic.modelSets.reduce((sum, m) => sum + m.totalQuestions, 0);

                    return (
                      <div
                        key={topic.id}
                        onClick={() => handleSelectTopic(topic.id)}
                        className="card-levitate bg-slate-50/80 hover:bg-white dark:bg-[#28282c] dark:hover:bg-[#303036] border border-border/80 dark:border-slate-800 hover:border-emerald-500/40 p-2.5 rounded-xl transition-all cursor-pointer shadow-2xs group flex flex-col justify-between select-none min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 px-1.5 py-0.2 rounded border border-emerald-200/60 dark:border-emerald-800/60">
                              {topic.modelSets.length} {topic.modelSets.length === 1 ? 'Set' : 'Sets'}
                            </span>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                onClick={(e) => handleOpenEditTopic(e, topic)}
                                className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-md transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                title="Edit topic"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteTopic(e, topic)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-md transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                                title="Delete topic"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <h4 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                            {topic.name}
                          </h4>
                          {topic.description && (
                            <p className="text-[10px] text-text-secondary dark:text-slate-400 mt-0.5 line-clamp-1">
                              {topic.description}
                            </p>
                          )}
                        </div>

                        <div className="border-t border-slate-200/80 dark:border-slate-700/80 pt-1.5 mt-2 flex items-center justify-between text-[10px]">
                          <span className="text-text-secondary dark:text-slate-400">Total MCQs</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{totalQs} Qs</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-text-secondary dark:text-slate-400 space-y-2.5">
                  <FolderPlus className="w-7 h-7 mx-auto text-slate-400" />
                  <p className="text-xs font-semibold">No topics created in this subject yet.</p>
                  <button
                    onClick={handleOpenCreateTopic}
                    className="btn-pill px-3.5 py-1 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-bold"
                  >
                    + Create First Topic
                  </button>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 3: MODEL SETS VIEW (Inside selected topic) */}
          {selectedSubjectId && currentSubject && selectedTopicId && currentTopic && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary dark:text-slate-400">
                <span className="font-semibold uppercase tracking-wider text-[10px] break-words">
                  Model Sets for "{currentTopic.name}"
                </span>
                <span className="shrink-0">{currentTopic.modelSets.length} Sets available</span>
              </div>

              {currentTopic.modelSets.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                  {currentTopic.modelSets.map(mSet => (
                    <div
                      key={mSet.id}
                      className="bg-white dark:bg-[#28282c] border border-border/80 dark:border-slate-800 rounded-xl p-2.5 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between group select-none"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1">
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {mSet.year || 'Model Set'}
                            </span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                              {mSet.totalQuestions} Qs
                            </span>
                          </div>

                          <div className="flex items-center gap-0.5">
                            <button
                              onClick={(e) => handleOpenEditModelSet(e, mSet)}
                              className="p-1 text-slate-400 hover:text-primary dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-md transition-colors"
                              title="Edit model set"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>

                            <button
                              onClick={(e) => handleExportModelSet(e, mSet)}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-md transition-colors"
                              title="Export set to JSON"
                            >
                              <Download className="w-3 h-3" />
                            </button>

                            <button
                              onClick={(e) => handleDeleteModelSet(e, mSet)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-md transition-colors"
                              title="Delete model set"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <h4 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white truncate">
                          {mSet.title}
                        </h4>
                        {mSet.description && (
                          <p className="text-[10px] text-text-secondary dark:text-slate-400 mt-0.5 line-clamp-1">
                            {mSet.description}
                          </p>
                        )}
                      </div>

                      {/* Start Exam Action Button */}
                      <div className="border-t border-slate-100 dark:border-slate-700/60 pt-2 mt-2 flex items-center justify-between text-[10px]">
                        <span className="text-text-secondary dark:text-slate-400 font-mono text-[9px]">
                          {new Date(mSet.created_at).toLocaleDateString()}
                        </span>

                        <button
                          onClick={() => handleOpenExamConfig(mSet)}
                          className="btn-pill px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-xs shadow-emerald-600/20 flex items-center gap-1 cursor-pointer transition-all"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>Start Exam</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-text-secondary dark:text-slate-400 space-y-3">
                  <FileText className="w-8 h-8 mx-auto text-slate-400" />
                  <p className="text-sm font-semibold">No model sets found in this topic.</p>
                  <button
                    onClick={() => {
                      setUploadText('');
                      setUploadFileName('');
                      setParsedPreview(null);
                      setUploadError(null);
                      setShowUploadModal(true);
                    }}
                    className="btn-pill px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold flex items-center gap-1.5 mx-auto"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload First Model Set (.json)</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ==================== MODAL: EXAM SETUP CONFIGURATION ==================== */}
      {showConfigModal && targetSetForExam && (
        <div className="fixed inset-0 bg-[#0B1310]/60 backdrop-blur-xs flex items-start justify-center z-50 p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white dark:bg-[#202022] rounded-3xl w-full max-w-md p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-fade-up space-y-5 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-primary/10 text-primary dark:bg-emerald-950 dark:text-emerald-300">
                  {targetSetForExam.subject.name}
                </span>
                <h3 className="text-lg font-serif font-black text-text-primary dark:text-white mt-1">
                  Configure Exam
                </h3>
                <p className="text-xs text-text-secondary dark:text-slate-400 mt-0.5 break-words">
                  {targetSetForExam.modelSet.title} • {targetSetForExam.modelSet.totalQuestions} Questions
                </p>
              </div>

              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1. Timer Slider (1-60 or 1-180 minutes for Full-Length Mocks) */}
            <div className="space-y-2 p-3.5 bg-slate-50 dark:bg-[#28282c] rounded-2xl border border-slate-200/80 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-text-primary dark:text-white flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary dark:text-emerald-400" />
                  <span>Time Limit (Minutes)</span>
                </label>
                <span className="text-base font-black text-primary dark:text-emerald-400 tabular-nums">
                  {examConfig.timerMinutes} min
                </span>
              </div>

              {/* Slider Input */}
              <input
                type="range"
                min="1"
                max={targetSetForExam.modelSet.questions.length > 60 ? 180 : 60}
                step="1"
                value={examConfig.timerMinutes}
                onChange={(e) => setExamConfig(prev => ({ ...prev, timerMinutes: parseInt(e.target.value, 10) }))}
                className="w-full accent-primary cursor-pointer"
              />

              {/* Instant Preset Buttons */}
              <div className="flex items-center flex-wrap gap-1.5 pt-1">
                {(targetSetForExam.modelSet.questions.length > 60
                  ? [30, 60, 90, 120, 150, 180]
                  : [10, 15, 20, 30, 45, 60]
                ).map(mins => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setExamConfig(prev => ({ ...prev, timerMinutes: mins }))}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                      examConfig.timerMinutes === mins
                        ? 'bg-primary text-white'
                        : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Negative Marking Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                <span>Negative Marking Penalty</span>
              </label>

              <select
                value={examConfig.negativeMarkRate}
                onChange={(e) => setExamConfig(prev => ({ ...prev, negativeMarkRate: parseFloat(e.target.value) }))}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-text-primary dark:text-white"
              >
                <option value="0">0.00 — No negative marking (Practice Mode)</option>
                <option value="0.25">0.25 — Standard Bank & Primary Teacher Exam</option>
                <option value="0.50">0.50 — Standard BCS Preliminary Exam (BPSC)</option>
              </select>
              <p className="text-[11px] text-text-secondary dark:text-slate-400">
                Points deducted for every incorrect MCQ response.
              </p>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="btn-pill px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleStartExam}
                className="btn-pill px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-md shadow-emerald-600/25 flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Begin Test</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: UPLOAD MODEL SET (.JSON) ==================== */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center z-50 p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white dark:bg-[#202022] rounded-3xl w-full max-w-lg p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-fade-up space-y-4 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-serif font-black text-text-primary dark:text-white">
                  Upload Model Set JSON
                </h3>
                <p className="text-xs text-text-secondary dark:text-slate-400 mt-0.5">
                  Upload .json file containing questions, options, and explanations
                </p>
              </div>

              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* File Drag/Drop Picker Area */}
            <div
              onClick={handleOpenFilePicker}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-2xl p-4 sm:p-6 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-[#28282c]/50 space-y-2"
            >
              <Upload className="w-8 h-8 mx-auto text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-white break-all">
                  {uploadFileName ? uploadFileName : 'Click to select or drop a .json file'}
                </p>
                <p className="text-[10px] text-text-secondary dark:text-slate-400 mt-0.5">
                  Supports question list with options, correct_answer & explanation
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
            />

            {/* Direct JSON Text Area */}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="font-bold text-text-primary dark:text-white">
                  Or paste JSON content directly:
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const sample = JSON.stringify({
                      title: "Sample 45th BCS Model Set",
                      description: "Sample test set with explanations",
                      year: "2023",
                      questions: [
                        {
                          question: "মুজিবনগর সরকার কোন তারিখে শপথ গ্রহণ করে?",
                          options: ["১০ এপ্রিল ১৯৭১", "১৭ এপ্রিল ১৯৭১", "২৫ মার্চ ১৯৭১", "২৬ মার্চ ১৯৭১"],
                          correct_answer: "১৭ এপ্রিল ১৯৭১",
                          source: "45th BCS Preliminary (2023)",
                          pattern: "Direct Historical Fact",
                          explanation: "১০ এপ্রিল ১৯৭১ সালে গঠিত হয়ে ১৭ এপ্রিল মেহেরপুরের বৈদ্যনাথতলায় শপথ গ্রহণ করে।"
                        }
                      ]
                    }, null, 2);
                    setUploadText(sample);
                    validateJSON(sample);
                  }}
                  className="text-[11px] text-primary dark:text-emerald-400 font-semibold hover:underline"
                >
                  Load Sample Format
                </button>
              </div>

              <textarea
                rows={5}
                value={uploadText}
                onChange={(e) => {
                  setUploadText(e.target.value);
                  validateJSON(e.target.value);
                }}
                placeholder='{"title": "...", "questions": [{"question": "...", "options": [...], "correct_answer": "...", "source": "45th BCS (2023)", "pattern": "BCS Pattern", "explanation": "..."}]}'
                className="w-full p-3 font-mono text-[11px] bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-text-primary dark:text-white"
              />
            </div>

            {/* Parsing Error or Success Preview */}
            {uploadError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {parsedPreview && (
              <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs rounded-xl space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span>✓ Valid Model Set Detected</span>
                  <span className="bg-emerald-200/80 dark:bg-emerald-900/80 px-2 py-0.5 rounded text-[10px]">
                    {parsedPreview.questions.length} Questions
                  </span>
                </div>
                <p className="font-semibold text-slate-800 dark:text-white">Title: {parsedPreview.title}</p>
                {parsedPreview.description && <p className="text-[11px] text-text-secondary dark:text-slate-400">{parsedPreview.description}</p>}
                <p className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
                  Source/Pattern Tags Detected: {parsedPreview.questions.filter(q => q.source || q.pattern).length} / {parsedPreview.questions.length} questions
                </p>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="btn-pill px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmUpload}
                disabled={!parsedPreview || parsedPreview.questions.length === 0}
                className="btn-pill px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-full text-xs font-bold shadow-md shadow-emerald-600/25 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save to IndexedDB</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT SUBJECT ==================== */}
      {showSubjectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center z-50 p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <form onSubmit={handleSaveSubject} className="bg-white dark:bg-[#202022] rounded-3xl w-full max-w-md p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-fade-up space-y-4 max-h-[90dvh] overflow-y-auto">
            <h3 className="text-lg font-serif font-black text-text-primary dark:text-white">
              {editingSubject ? 'Edit PYQ Subject Folder' : 'Add New PYQ Subject Folder'}
            </h3>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Subject Name (English)
              </label>
              <input
                type="text"
                required
                value={subjectForm.name}
                onChange={e => setSubjectForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Bangladesh Affairs, Mathematics"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Bengali Title (Optional)
              </label>
              <input
                type="text"
                value={subjectForm.bengaliName}
                onChange={e => setSubjectForm(prev => ({ ...prev, bengaliName: e.target.value }))}
                placeholder="e.g. বাংলাদেশ বিষয়াবলী"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Theme Color Accent
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {['#1B5E43', '#0F766E', '#059669', '#d97706', '#2563eb', '#e11d48'].map(col => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setSubjectForm(prev => ({ ...prev, color: col }))}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      subjectForm.color === col ? 'scale-125 ring-2 ring-offset-2 ring-primary' : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowSubjectModal(false);
                  setEditingSubject(null);
                }}
                className="btn-pill px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-pill px-5 py-2 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-bold shadow-xs"
              >
                {editingSubject ? 'Save Changes' : 'Create Subject'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT TOPIC ==================== */}
      {showTopicModal && currentSubject && (
        <div className="fixed inset-0 bg-[#0B1310]/60 backdrop-blur-xs flex items-start justify-center z-50 p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <form onSubmit={handleSaveTopic} className="bg-white dark:bg-[#202022] rounded-3xl w-full max-w-md p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-fade-up space-y-4 max-h-[90dvh] overflow-y-auto">
            <div>
              <span className="text-[10px] font-bold uppercase text-primary dark:text-emerald-400">
                Inside {currentSubject.name}
              </span>
              <h3 className="text-lg font-serif font-black text-text-primary dark:text-white mt-0.5">
                {editingTopic ? 'Edit Topic Folder' : 'Add New Topic Folder'}
              </h3>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Topic Title
              </label>
              <input
                type="text"
                required
                value={topicForm.name}
                onChange={e => setTopicForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. 1971 Liberation War, Parts of Speech"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Description (Optional)
              </label>
              <textarea
                rows={3}
                value={topicForm.description}
                onChange={e => setTopicForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Short description of questions covered in this topic"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowTopicModal(false);
                  setEditingTopic(null);
                }}
                className="btn-pill px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-pill px-5 py-2 bg-primary text-white rounded-full text-xs font-bold shadow-xs"
              >
                {editingTopic ? 'Save Changes' : 'Create Topic'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDIT MODEL SET ==================== */}
      {showModelSetModal && editingModelSet && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center z-50 p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <form onSubmit={handleSaveModelSet} className="bg-white dark:bg-[#202022] rounded-3xl w-full max-w-md p-4 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-fade-up space-y-4 max-h-[90dvh] overflow-y-auto">
            <div>
              <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                Edit Model Set Info
              </span>
              <h3 className="text-lg font-serif font-black text-text-primary dark:text-white mt-0.5 break-words">
                Edit "{editingModelSet.title}"
              </h3>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Model Set Title
              </label>
              <input
                type="text"
                required
                value={modelSetForm.title}
                onChange={e => setModelSetForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. 45th BCS Preliminary (Bangla)"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Year / Exam Tag (Optional)
              </label>
              <input
                type="text"
                value={modelSetForm.year}
                onChange={e => setModelSetForm(prev => ({ ...prev, year: e.target.value }))}
                placeholder="e.g. 2023, 45th BCS, 2024 Exam"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-primary dark:text-white">
                Description (Optional)
              </label>
              <textarea
                rows={3}
                value={modelSetForm.description}
                onChange={e => setModelSetForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Short description or source details of this question set"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#28282c] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-text-primary dark:text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowModelSetModal(false);
                  setEditingModelSet(null);
                }}
                className="btn-pill px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-pill px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-xs shadow-emerald-600/20"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
