import React, { useEffect, useState, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Edit3,
  Printer,
  ChevronRight,
  BookMarked,
  FileText,
  Search,
  X,
  Link as LinkIcon,
  GripVertical,
  CornerDownRight,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import api from '../api';
import { SubjectProgress, StudyBook, StudyTopic, StudySubtopic, StudyStats } from '../types';
import StudyResourcesView from '../components/StudyResourcesView';

interface StudyProgressProps {
  onBack: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
}

/**
 * Recursively count total and completed subtopics (leaf items)
 */
function countSubtopicsRecursive(subtopics: StudySubtopic[]): { total: number; completed: number } {
  let total = 0;
  let completed = 0;

  for (const st of subtopics) {
    if (st.subtopics && st.subtopics.length > 0) {
      const childCounts = countSubtopicsRecursive(st.subtopics);
      total += childCounts.total;
      completed += childCounts.completed;
    } else {
      total += 1;
      if (st.completed) completed += 1;
    }
  }

  return { total, completed };
}

/**
 * Flatten recursive subtopics into leaf items for compact print heatmap cells
 */
function flattenLeafSubtopics(
  subtopics: StudySubtopic[],
  prefix = ''
): Array<{ id: string; title: string; completed: boolean }> {
  const result: Array<{ id: string; title: string; completed: boolean }> = [];
  for (const st of subtopics) {
    const label = prefix ? `${prefix} › ${st.title}` : st.title;
    if (st.subtopics && st.subtopics.length > 0) {
      result.push(...flattenLeafSubtopics(st.subtopics, label));
    } else {
      result.push({ id: st.id, title: label, completed: Boolean(st.completed) });
    }
  }
  return result;
}

/**
 * Filter subtopics recursively based on search query and status filter
 */
function filterSubtopicsRecursive(
  subtopics: StudySubtopic[],
  query: string,
  mode: 'all' | 'pending' | 'completed'
): StudySubtopic[] {
  const q = query.toLowerCase().trim();

  return subtopics
    .map(st => {
      const filteredChildren = st.subtopics
        ? filterSubtopicsRecursive(st.subtopics, query, mode)
        : [];

      const selfMatchesText =
        !q ||
        st.title.toLowerCase().includes(q) ||
        (st.notes && st.notes.toLowerCase().includes(q));

      const selfMatchesStatus =
        mode === 'all' || (mode === 'completed' ? st.completed : !st.completed);

      const selfMatches = selfMatchesText && selfMatchesStatus;

      if (selfMatches || filteredChildren.length > 0) {
        return {
          ...st,
          subtopics: filteredChildren
        };
      }
      return null;
    })
    .filter(Boolean) as StudySubtopic[];
}

/**
 * Helper to reorder an array when dragging from `fromId` to `toId`
 */
function reorderArray<T extends { id: string }>(list: T[], fromId: string, toId: string): T[] {
  const fromIndex = list.findIndex(item => item.id === fromId);
  const toIndex = list.findIndex(item => item.id === toId);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return list;

  const result = [...list];
  const [removed] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, removed);
  return result;
}

/**
 * Recursive subtopic reordering within a specific parentId
 */
function reorderSubtopicsInTree(
  subtopics: StudySubtopic[],
  parentId: string,
  fromId: string,
  toId: string
): { updated: StudySubtopic[]; found: boolean } {
  for (let i = 0; i < subtopics.length; i++) {
    const st = subtopics[i];
    if (st.id === parentId) {
      if (st.subtopics && st.subtopics.length > 0) {
        const reordered = reorderArray(st.subtopics, fromId, toId);
        const updated = [...subtopics];
        updated[i] = { ...st, subtopics: reordered };
        return { updated, found: true };
      }
    }
    if (st.subtopics && st.subtopics.length > 0) {
      const res = reorderSubtopicsInTree(st.subtopics, parentId, fromId, toId);
      if (res.found) {
        const updated = [...subtopics];
        updated[i] = { ...st, subtopics: res.updated };
        return { updated, found: true };
      }
    }
  }
  return { updated: subtopics, found: false };
}

interface SubtopicItemProps {
  subtopic: StudySubtopic;
  topicId: string;
  parentId: string;
  depth?: number;
  expandedSubtopics: Record<string, boolean>;
  toggleSubtopicExpand: (id: string) => void;
  onToggle: (id: string) => void;
  onAddSubtopic: (e: React.MouseEvent, parentId: string, parentTitle: string) => void;
  onEdit: (e: React.MouseEvent, parentId: string, subtopic: StudySubtopic) => void;
  onDelete: (e: React.MouseEvent, subtopic: StudySubtopic) => void;
  draggedItem: { type: string; id: string; parentId?: string } | null;
  dragOverTarget: { type: string; id: string; parentId?: string } | null;
  onDragStart: (e: React.DragEvent, id: string, parentId: string) => void;
  onDragOver: (e: React.DragEvent, id: string, parentId: string) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent, targetId: string, parentId: string) => void;
}

const SubtleCollapse: React.FC<{ isOpen: boolean; children: React.ReactNode }> = ({
  isOpen,
  children
}) => (
  <div
    aria-hidden={!isOpen}
    className={`grid transition-[grid-template-rows,opacity] duration-150 ease-out motion-reduce:transition-none ${
      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
    }`}
  >
    <div className="overflow-hidden min-h-0">
      <div
        className={`transition-transform duration-150 ease-out motion-reduce:transition-none ${
          isOpen ? 'translate-y-0' : '-translate-y-1'
        }`}
      >
        {children}
      </div>
    </div>
  </div>
);

const SubtopicItem: React.FC<SubtopicItemProps> = ({
  subtopic,
  topicId,
  parentId,
  depth = 0,
  expandedSubtopics,
  toggleSubtopicExpand,
  onToggle,
  onAddSubtopic,
  onEdit,
  onDelete,
  draggedItem,
  dragOverTarget,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop
}) => {
  const hasChildren = Boolean(subtopic.subtopics && subtopic.subtopics.length > 0);
  const isExpanded = expandedSubtopics[subtopic.id] ?? true;

  const childCounts = hasChildren
    ? countSubtopicsRecursive(subtopic.subtopics || [])
    : { total: 0, completed: 0 };

  const isDragging = draggedItem?.type === 'subtopic' && draggedItem.id === subtopic.id;
  const isDragOver =
    dragOverTarget?.type === 'subtopic' &&
    dragOverTarget.id === subtopic.id &&
    dragOverTarget.parentId === parentId;

  return (
    <div
      className={`space-y-1 transition-opacity duration-150 ${
        isDragging ? 'opacity-40' : ''
      }`}
    >
      <div
        onDragOver={e => onDragOver(e, subtopic.id, parentId)}
        onDrop={e => onDrop(e, subtopic.id, parentId)}
        className={`group px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-all ${
          isDragOver ? 'ring-2 ring-emerald-500 ring-offset-1 border-emerald-500' : ''
        } ${
          subtopic.completed
            ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900/50'
            : 'bg-white dark:bg-[#252528] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs hover:shadow-xs'
        }`}
        onClick={() => onToggle(subtopic.id)}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {/* Drag Handle Button */}
          <div
            draggable
            onDragStart={e => {
              e.stopPropagation();
              onDragStart(e, subtopic.id, parentId);
            }}
            onDragEnd={onDragEnd}
            onClick={e => e.stopPropagation()}
            className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            title="Drag to reorder subtopic"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>

          {/* Expand/Collapse Toggle if it has children */}
          {hasChildren ? (
            <button
              onClick={e => {
                e.stopPropagation();
                toggleSubtopicExpand(subtopic.id);
              }}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded shrink-0"
              title={isExpanded ? 'Collapse subtopics' : 'Expand subtopics'}
            >
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform duration-150 ease-out motion-reduce:transition-none ${
                  isExpanded ? 'rotate-90' : ''
                }`}
              />
            </button>
          ) : (
            depth > 0 && (
              <CornerDownRight className="w-3 h-3 text-slate-400 dark:text-slate-600 shrink-0" />
            )
          )}

          {/* Checkbox */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggle(subtopic.id);
            }}
            className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all active:scale-90 shrink-0"
            title={subtopic.completed ? 'Mark pending' : 'Mark completed'}
          >
            {subtopic.completed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 fill-emerald-100 dark:fill-emerald-950/50" />
            ) : (
              <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 hover:text-slate-500" />
            )}
          </button>

          {/* Title & Notes */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p
                className={`text-xs font-semibold transition-all ${
                  subtopic.completed
                    ? 'line-through text-slate-500 dark:text-slate-500'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {subtopic.title}
              </p>
              {hasChildren && (
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded font-semibold">
                  {childCounts.completed}/{childCounts.total}
                </span>
              )}
            </div>
            {subtopic.notes && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug font-normal whitespace-pre-line">
                {subtopic.notes}
              </p>
            )}
          </div>
        </div>

        {/* Right Action Buttons */}
        <div
          className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity"
          onClick={e => e.stopPropagation()}
        >
          {subtopic.completed && subtopic.completed_at && (
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md hidden md:inline-block">
              Done{' '}
              {new Date(subtopic.completed_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
              })}
            </span>
          )}

          {/* Add Sub-subtopic Button */}
          <button
            onClick={e => onAddSubtopic(e, subtopic.id, subtopic.title)}
            className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-xs font-semibold flex items-center gap-0.5 transition-all"
            title="Add Sub-topic under this"
          >
            <Plus className="w-3 h-3" />
            <span className="hidden sm:inline text-[10px]">Sub-topic</span>
          </button>

          {/* Edit Button */}
          <button
            onClick={e => onEdit(e, parentId, subtopic)}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all"
            title="Edit Subtopic"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          {/* Delete Button */}
          <button
            onClick={e => onDelete(e, subtopic)}
            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-all"
            title="Delete Subtopic"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recursive Children Container */}
      {hasChildren && (
        <SubtleCollapse isOpen={isExpanded}>
          <div className="pt-1.5">
            <div className="pl-3.5 sm:pl-5 ml-2 sm:ml-3 border-l-2 border-emerald-300/60 dark:border-emerald-700/50 space-y-1.5">
              {subtopic.subtopics!.map(child => (
                <SubtopicItem
                  key={child.id}
                  subtopic={child}
                  topicId={topicId}
                  parentId={subtopic.id}
                  depth={depth + 1}
                  expandedSubtopics={expandedSubtopics}
                  toggleSubtopicExpand={toggleSubtopicExpand}
                  onToggle={onToggle}
                  onAddSubtopic={onAddSubtopic}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  draggedItem={draggedItem}
                  dragOverTarget={dragOverTarget}
                  onDragStart={onDragStart}
                  onDragOver={onDragOver}
                  onDragEnd={onDragEnd}
                  onDrop={onDrop}
                />
              ))}
            </div>
          </div>
        </SubtleCollapse>
      )}
    </div>
  );
};

export default function StudyProgress({ onBack, showToast }: StudyProgressProps) {
  const [subjects, setSubjects] = useState<SubjectProgress[]>([]);
  const [stats, setStats] = useState<StudyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('bengali');
  const [activeSection, setActiveSection] = useState<'topics' | 'resources'>('topics');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'completed'>('all');

  // Accordion open/close states
  const [expandedBooks, setExpandedBooks] = useState<Record<string, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [expandedSubtopics, setExpandedSubtopics] = useState<Record<string, boolean>>({});

  // Drag and drop state
  const [draggedItem, setDraggedItem] = useState<{
    type: 'book' | 'topic' | 'subtopic';
    id: string;
    parentId?: string;
    subjectId?: string;
  } | null>(null);

  const [dragOverTarget, setDragOverTarget] = useState<{
    type: 'book' | 'topic' | 'subtopic';
    id: string;
    parentId?: string;
  } | null>(null);

  // Modal States
  const [bookModal, setBookModal] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    subjectId: string;
    bookId?: string;
    title: string;
    author: string;
  }>({
    isOpen: false,
    mode: 'add',
    subjectId: 'bengali',
    title: '',
    author: ''
  });

  const [topicModal, setTopicModal] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    bookId: string;
    topicId?: string;
    title: string;
  }>({
    isOpen: false,
    mode: 'add',
    bookId: '',
    title: ''
  });

  const [subtopicModal, setSubtopicModal] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    parentId: string;
    parentTitle: string;
    subtopicId?: string;
    title: string;
    notes: string;
  }>({
    isOpen: false,
    mode: 'add',
    parentId: '',
    parentTitle: '',
    title: '',
    notes: ''
  });

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.getStudyProgress();
      setSubjects(res.subjects);
      setStats(res.stats);

      // Expand all books and topics by default
      const initialBookExp: Record<string, boolean> = {};
      const initialTopicExp: Record<string, boolean> = {};
      const initialSubtopicExp: Record<string, boolean> = {};

      const scanSubtopics = (sts: StudySubtopic[]) => {
        sts.forEach(st => {
          initialSubtopicExp[st.id] = true;
          if (st.subtopics && st.subtopics.length > 0) {
            scanSubtopics(st.subtopics);
          }
        });
      };

      res.subjects.forEach(sub => {
        sub.books.forEach(b => {
          initialBookExp[b.id] = true;
          b.topics.forEach(t => {
            initialTopicExp[t.id] = true;
            scanSubtopics(t.subtopics);
          });
        });
      });

      setExpandedBooks(initialBookExp);
      setExpandedTopics(initialTopicExp);
      setExpandedSubtopics(initialSubtopicExp);
    } catch (e: any) {
      console.error(e);
      showToast(e.message || 'Failed to load study progress.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Selected subject
  const currentSubject = useMemo(() => {
    return subjects.find(s => s.id === selectedSubjectId) || subjects[0] || null;
  }, [subjects, selectedSubjectId]);

  // Recalculate stats recursively
  const computedStats = useMemo(() => {
    if (!subjects.length) {
      return {
        totalBooks: 0,
        totalTopics: 0,
        completedTopics: 0,
        totalSubtopics: 0,
        completedSubtopics: 0,
        overallPercentage: 0,
        subjectStats: {} as Record<
          string,
          { total: number; completed: number; percentage: number; books: number; topics: number }
        >
      };
    }

    let totalBooks = 0;
    let totalTopics = 0;
    let completedTopics = 0;
    let totalSubtopics = 0;
    let completedSubtopics = 0;
    const subStats: Record<
      string,
      { total: number; completed: number; percentage: number; books: number; topics: number }
    > = {};

    subjects.forEach(sub => {
      let sTotal = 0;
      let sCompleted = 0;
      let tCount = 0;
      const bCount = sub.books.length;
      totalBooks += bCount;

      sub.books.forEach(book => {
        tCount += book.topics.length;
        totalTopics += book.topics.length;
        book.topics.forEach(topic => {
          const counts = countSubtopicsRecursive(topic.subtopics);
          sTotal += counts.total;
          sCompleted += counts.completed;
          if (counts.total > 0 && counts.completed === counts.total) {
            completedTopics += 1;
          }
        });
      });

      totalSubtopics += sTotal;
      completedSubtopics += sCompleted;
      subStats[sub.id] = {
        total: sTotal,
        completed: sCompleted,
        percentage: sTotal > 0 ? Math.round((sCompleted / sTotal) * 100) : 0,
        books: bCount,
        topics: tCount
      };
    });

    const overallPercentage =
      totalSubtopics > 0 ? Math.round((completedSubtopics / totalSubtopics) * 100) : 0;

    return {
      totalBooks,
      totalTopics,
      completedTopics,
      totalSubtopics,
      completedSubtopics,
      overallPercentage,
      subjectStats: subStats
    };
  }, [subjects]);

  // Toggle book expansion
  const toggleBook = (bookId: string) => {
    setExpandedBooks(prev => ({ ...prev, [bookId]: !(prev[bookId] ?? true) }));
  };

  // Toggle topic expansion
  const toggleTopic = (topicId: string) => {
    setExpandedTopics(prev => ({ ...prev, [topicId]: !(prev[topicId] ?? true) }));
  };

  // Toggle subtopic expansion
  const toggleSubtopicExpand = (subtopicId: string) => {
    setExpandedSubtopics(prev => ({ ...prev, [subtopicId]: !(prev[subtopicId] ?? true) }));
  };

  // Expand / Collapse All
  const handleExpandAll = (expand: boolean) => {
    const newBookExp: Record<string, boolean> = {};
    const newTopicExp: Record<string, boolean> = {};
    const newSubExp: Record<string, boolean> = {};

    const markSubtopics = (sts: StudySubtopic[]) => {
      sts.forEach(st => {
        newSubExp[st.id] = expand;
        if (st.subtopics && st.subtopics.length > 0) {
          markSubtopics(st.subtopics);
        }
      });
    };

    if (currentSubject) {
      currentSubject.books.forEach(b => {
        newBookExp[b.id] = expand;
        b.topics.forEach(t => {
          newTopicExp[t.id] = expand;
          markSubtopics(t.subtopics);
        });
      });
      setExpandedBooks(prev => ({ ...prev, ...newBookExp }));
      setExpandedTopics(prev => ({ ...prev, ...newTopicExp }));
      setExpandedSubtopics(prev => ({ ...prev, ...newSubExp }));
    }
  };

  // Toggle Subtopic Completion Status
  const handleToggleSubtopic = async (subtopicId: string) => {
    try {
      const res = await api.toggleStudySubtopic(subtopicId);
      if (res.success) {
        if (res.stats) setStats(res.stats);
        fetchData();
      }
    } catch (e: any) {
      console.error(e);
      showToast('Status sync error. Refreshing...', 'error');
      fetchData();
    }
  };

  // ==================== DRAG AND DROP HANDLERS ====================
  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverTarget(null);
  };

  // --- Book Drag & Drop ---
  const handleBookDragStart = (e: React.DragEvent, bookId: string) => {
    setDraggedItem({ type: 'book', id: bookId, subjectId: selectedSubjectId });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', bookId);
  };

  const handleBookDragOver = (e: React.DragEvent, bookId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedItem?.type === 'book' && draggedItem.id !== bookId) {
      setDragOverTarget({ type: 'book', id: bookId });
    }
  };

  const handleBookDrop = async (e: React.DragEvent, targetBookId: string) => {
    e.preventDefault();
    if (!draggedItem || draggedItem.type !== 'book' || draggedItem.id === targetBookId) {
      handleDragEnd();
      return;
    }

    const currentBooks = currentSubject?.books || [];
    const reorderedBooks = reorderArray(currentBooks, draggedItem.id, targetBookId);

    const updatedSubjects = subjects.map(s => {
      if (s.id === selectedSubjectId) {
        return { ...s, books: reorderedBooks };
      }
      return s;
    });

    setSubjects(updatedSubjects);
    handleDragEnd();

    try {
      await api.saveAllStudyProgress(updatedSubjects);
      showToast('Book order rearranged and saved!', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save order.', 'error');
      fetchData();
    }
  };

  // --- Topic Drag & Drop ---
  const handleTopicDragStart = (e: React.DragEvent, bookId: string, topicId: string) => {
    setDraggedItem({ type: 'topic', id: topicId, parentId: bookId });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', topicId);
  };

  const handleTopicDragOver = (e: React.DragEvent, bookId: string, topicId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (
      draggedItem?.type === 'topic' &&
      draggedItem.parentId === bookId &&
      draggedItem.id !== topicId
    ) {
      setDragOverTarget({ type: 'topic', id: topicId, parentId: bookId });
    }
  };

  const handleTopicDrop = async (e: React.DragEvent, bookId: string, targetTopicId: string) => {
    e.preventDefault();
    if (
      !draggedItem ||
      draggedItem.type !== 'topic' ||
      draggedItem.parentId !== bookId ||
      draggedItem.id === targetTopicId
    ) {
      handleDragEnd();
      return;
    }

    const updatedSubjects = subjects.map(s => {
      return {
        ...s,
        books: s.books.map(b => {
          if (b.id === bookId) {
            return {
              ...b,
              topics: reorderArray(b.topics, draggedItem.id, targetTopicId)
            };
          }
          return b;
        })
      };
    });

    setSubjects(updatedSubjects);
    handleDragEnd();

    try {
      await api.saveAllStudyProgress(updatedSubjects);
      showToast('Topic order rearranged and saved!', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save order.', 'error');
      fetchData();
    }
  };

  // --- Subtopic & Sub-subtopic Drag & Drop ---
  const handleSubtopicDragStart = (e: React.DragEvent, subtopicId: string, parentId: string) => {
    setDraggedItem({ type: 'subtopic', id: subtopicId, parentId });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', subtopicId);
  };

  const handleSubtopicDragOver = (e: React.DragEvent, subtopicId: string, parentId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (
      draggedItem?.type === 'subtopic' &&
      draggedItem.parentId === parentId &&
      draggedItem.id !== subtopicId
    ) {
      setDragOverTarget({ type: 'subtopic', id: subtopicId, parentId });
    }
  };

  const handleSubtopicDrop = async (
    e: React.DragEvent,
    targetSubtopicId: string,
    parentId: string
  ) => {
    e.preventDefault();
    if (
      !draggedItem ||
      draggedItem.type !== 'subtopic' ||
      draggedItem.parentId !== parentId ||
      draggedItem.id === targetSubtopicId
    ) {
      handleDragEnd();
      return;
    }

    const updatedSubjects = subjects.map(s => {
      return {
        ...s,
        books: s.books.map(b => {
          return {
            ...b,
            topics: b.topics.map(t => {
              if (t.id === parentId) {
                return {
                  ...t,
                  subtopics: reorderArray(t.subtopics, draggedItem.id, targetSubtopicId)
                };
              }
              const reorderResult = reorderSubtopicsInTree(
                t.subtopics,
                parentId,
                draggedItem.id,
                targetSubtopicId
              );
              if (reorderResult.found) {
                return {
                  ...t,
                  subtopics: reorderResult.updated
                };
              }
              return t;
            })
          };
        })
      };
    });

    setSubjects(updatedSubjects);
    handleDragEnd();

    try {
      await api.saveAllStudyProgress(updatedSubjects);
      showToast('Subtopic order rearranged and saved!', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save order.', 'error');
      fetchData();
    }
  };

  const handleMoveTopic = async (bookId: string, topicId: string, direction: 'up' | 'down') => {
    const currentBook = currentSubject?.books.find(b => b.id === bookId);
    if (!currentBook) return;
    const idx = currentBook.topics.findIndex(t => t.id === topicId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= currentBook.topics.length) return;

    const newTopics = [...currentBook.topics];
    const [item] = newTopics.splice(idx, 1);
    newTopics.splice(targetIdx, 0, item);

    const updatedSubjects = subjects.map(s => {
      if (s.id === selectedSubjectId) {
        return {
          ...s,
          books: s.books.map(b => (b.id === bookId ? { ...b, topics: newTopics } : b))
        };
      }
      return s;
    });

    setSubjects(updatedSubjects);
    try {
      await api.saveAllStudyProgress(updatedSubjects);
      showToast(direction === 'up' ? 'Topic moved up!' : 'Topic moved down!', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save topic order.', 'error');
      fetchData();
    }
  };

  const handleMoveBook = async (bookId: string, direction: 'up' | 'down') => {
    const currentBooks = currentSubject?.books || [];
    const idx = currentBooks.findIndex(b => b.id === bookId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= currentBooks.length) return;

    const newBooks = [...currentBooks];
    const [item] = newBooks.splice(idx, 1);
    newBooks.splice(targetIdx, 0, item);

    const updatedSubjects = subjects.map(s => {
      if (s.id === selectedSubjectId) {
        return { ...s, books: newBooks };
      }
      return s;
    });

    setSubjects(updatedSubjects);
    try {
      await api.saveAllStudyProgress(updatedSubjects);
      showToast(direction === 'up' ? 'Book moved up!' : 'Book moved down!', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save book order.', 'error');
      fetchData();
    }
  };

  // ==================== BOOK ACTIONS ====================
  const handleOpenAddBook = () => {
    setBookModal({
      isOpen: true,
      mode: 'add',
      subjectId: selectedSubjectId,
      title: '',
      author: ''
    });
  };

  const handleOpenEditBook = (e: React.MouseEvent, book: StudyBook) => {
    e.stopPropagation();
    setBookModal({
      isOpen: true,
      mode: 'edit',
      subjectId: selectedSubjectId,
      bookId: book.id,
      title: book.title,
      author: book.author || ''
    });
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookModal.title.trim()) {
      showToast('Please enter book title', 'warning');
      return;
    }

    try {
      if (bookModal.mode === 'add') {
        const res = await api.addStudyBook(bookModal.subjectId, bookModal.title, bookModal.author);
        if (res.success) {
          showToast(`"${bookModal.title}" added successfully!`, 'success');
          setExpandedBooks(prev => ({ ...prev, [res.book.id]: true }));
        }
      } else if (bookModal.bookId) {
        const res = await api.editStudyBook(bookModal.bookId, {
          title: bookModal.title,
          author: bookModal.author
        });
        if (res.success) {
          showToast('Book details updated!', 'success');
        }
      }
      setBookModal(prev => ({ ...prev, isOpen: false }));
      fetchData();
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to save book!', 'error');
    }
  };

  const handleDeleteBook = async (e: React.MouseEvent, book: StudyBook) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Are you sure you want to delete "${book.title}" and all its topics?`
    );
    if (!confirmed) return;

    try {
      const res = await api.deleteStudyBook(book.id);
      if (res.success) {
        showToast(`"${book.title}" deleted!`, 'success');
        fetchData();
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to delete book!', 'error');
    }
  };

  // ==================== TOPIC ACTIONS ====================
  const handleOpenAddTopic = (e: React.MouseEvent, bookId: string) => {
    e.stopPropagation();
    setTopicModal({
      isOpen: true,
      mode: 'add',
      bookId,
      title: ''
    });
  };

  const handleOpenEditTopic = (e: React.MouseEvent, bookId: string, topic: StudyTopic) => {
    e.stopPropagation();
    setTopicModal({
      isOpen: true,
      mode: 'edit',
      bookId,
      topicId: topic.id,
      title: topic.title
    });
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicModal.title.trim()) {
      showToast('Please enter topic title', 'warning');
      return;
    }

    try {
      if (topicModal.mode === 'add') {
        const res = await api.addStudyTopic(topicModal.bookId, topicModal.title);
        if (res.success) {
          showToast(`"${topicModal.title}" topic added!`, 'success');
          setExpandedTopics(prev => ({ ...prev, [res.topic.id]: true }));
        }
      } else if (topicModal.topicId) {
        const res = await api.editStudyTopic(topicModal.topicId, {
          title: topicModal.title
        });
        if (res.success) {
          showToast('Topic updated!', 'success');
        }
      }
      setTopicModal(prev => ({ ...prev, isOpen: false }));
      fetchData();
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to save topic!', 'error');
    }
  };

  const handleDeleteTopic = async (e: React.MouseEvent, topic: StudyTopic) => {
    e.stopPropagation();
    const confirmed = window.confirm(`Are you sure you want to delete "${topic.title}"?`);
    if (!confirmed) return;

    try {
      const res = await api.deleteStudyTopic(topic.id);
      if (res.success) {
        showToast(`"${topic.title}" deleted!`, 'success');
        fetchData();
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to delete topic!', 'error');
    }
  };

  // ==================== SUBTOPIC ACTIONS ====================
  const handleOpenAddSubtopic = (
    e: React.MouseEvent,
    parentId: string,
    parentTitle: string
  ) => {
    e.stopPropagation();
    setSubtopicModal({
      isOpen: true,
      mode: 'add',
      parentId,
      parentTitle,
      title: '',
      notes: ''
    });
  };

  const handleOpenEditSubtopic = (
    e: React.MouseEvent,
    parentId: string,
    subtopic: StudySubtopic
  ) => {
    e.stopPropagation();
    setSubtopicModal({
      isOpen: true,
      mode: 'edit',
      parentId,
      parentTitle: '',
      subtopicId: subtopic.id,
      title: subtopic.title,
      notes: subtopic.notes || ''
    });
  };

  const handleSaveSubtopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtopicModal.title.trim()) {
      showToast('Please enter subtopic title', 'warning');
      return;
    }

    try {
      if (subtopicModal.mode === 'add') {
        const res = await api.addStudySubtopic(
          subtopicModal.parentId,
          subtopicModal.title,
          subtopicModal.notes
        );
        if (res.success) {
          showToast(`"${subtopicModal.title}" added!`, 'success');
          setExpandedSubtopics(prev => ({ ...prev, [subtopicModal.parentId]: true }));
        }
      } else if (subtopicModal.subtopicId) {
        const res = await api.editStudySubtopic(subtopicModal.subtopicId, {
          title: subtopicModal.title,
          notes: subtopicModal.notes
        });
        if (res.success) {
          showToast('Subtopic updated!', 'success');
        }
      }
      setSubtopicModal(prev => ({ ...prev, isOpen: false }));
      fetchData();
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to save subtopic!', 'error');
    }
  };

  const handleDeleteSubtopic = async (e: React.MouseEvent, subtopic: StudySubtopic) => {
    e.stopPropagation();
    const confirmed = window.confirm(`Are you sure you want to delete "${subtopic.title}"?`);
    if (!confirmed) return;

    try {
      const res = await api.deleteStudySubtopic(subtopic.id);
      if (res.success) {
        showToast('Subtopic deleted!', 'success');
        fetchData();
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to delete subtopic!', 'error');
    }
  };

  if (loading && subjects.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full space-y-4">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-text-secondary">
          Loading your comprehensive study progress...
        </p>
      </div>
    );
  }

  // Filter books and topics based on search query & completion filter
  const filteredBooks = (currentSubject?.books || []).map(book => {
    const matchingTopics = book.topics
      .map(topic => {
        const filteredSubtopics = filterSubtopicsRecursive(
          topic.subtopics,
          searchQuery,
          filterMode
        );

        return {
          ...topic,
          subtopics: filteredSubtopics,
          originalCount: topic.subtopics.length
        };
      })
      .filter(
        topic => topic.subtopics.length > 0 || (searchQuery === '' && filterMode === 'all')
      );

    return {
      ...book,
      topics: matchingTopics,
      originalTopicCount: book.topics.length
    };
  });

  return (
    <div className="flex-1 p-3 sm:p-4 max-w-6xl mx-auto w-full animate-fade-up print:p-0 print:max-w-none">
      <div className="space-y-3 print:hidden">
      {/* Minimal Top Header Card */}
      <div className="bg-white dark:bg-[#202022] rounded-xl border border-border dark:border-slate-800 p-3 sm:p-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onBack}
            className="btn-pill p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-full transition-all"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-xs shrink-0">
              <BookOpen className="w-4 h-4 text-amber-200 dark:text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-serif font-black text-text-primary dark:text-white tracking-tight flex items-center gap-2">
                Study Progress & Book Completion
              </h1>
              <p className="text-[11px] text-text-secondary dark:text-slate-400">
                Track textbooks, chapters, topics, and subtopics across all preparation subjects
              </p>
            </div>
          </div>
        </div>

        {/* Header Action Buttons with Levitating Animations */}
        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <button
            onClick={() => window.print()}
            className="btn-pill px-3 py-1 text-slate-700 dark:text-slate-200 bg-white dark:bg-[#28282c] hover:bg-slate-50 dark:hover:bg-[#323238] rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-semibold shadow-2xs"
            title="Print or Save PDF"
          >
            <Printer className="w-3 h-3" />
            <span>Print</span>
          </button>

          {activeSection === 'topics' && (
            <button
              onClick={handleOpenAddBook}
              className="btn-pill px-3.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-[11px] font-bold shadow-xs"
            >
              <Plus className="w-3 h-3" />
              <span>+ New Book</span>
            </button>
          )}
        </div>
      </div>

      {/* Clean Combined Switcher and Search/Filter Toolbar (Pinned at Top right below Header) */}
      <section className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 p-2 rounded-xl shadow-2xs space-y-2 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {/* Section Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-[#18181a] p-0.5 rounded-lg">
            <button
              onClick={() => setActiveSection('topics')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                activeSection === 'topics'
                  ? 'bg-white dark:bg-[#2a2a2e] text-text-primary dark:text-white shadow-2xs'
                  : 'text-text-secondary dark:text-slate-400 hover:text-text-primary dark:hover:text-white'
              }`}
            >
              <BookMarked className="w-3 h-3 text-primary dark:text-emerald-400" />
              <span>Books & Chapters ({currentSubject?.name})</span>
              <span className="text-[9.5px] bg-primary/10 dark:bg-emerald-950/60 text-primary dark:text-emerald-300 border border-primary/25 dark:border-emerald-800 px-1.5 py-0.2 rounded font-semibold">
                {currentSubject?.books.length || 0}
              </span>
            </button>

            <button
              onClick={() => setActiveSection('resources')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                activeSection === 'resources'
                  ? 'bg-white dark:bg-[#2a2a2e] text-text-primary dark:text-white shadow-2xs'
                  : 'text-text-secondary dark:text-slate-400 hover:text-text-primary dark:hover:text-white'
              }`}
            >
              <LinkIcon className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Classes & Resources</span>
            </button>
          </div>

          {/* Quick Subject Progress Mini Bar */}
          <div className="flex items-center gap-3 text-xs text-text-secondary dark:text-slate-400 px-1">
            <span className="font-semibold text-text-primary dark:text-white">
              {computedStats.subjectStats[selectedSubjectId]?.completed || 0} / {computedStats.subjectStats[selectedSubjectId]?.total || 0} items
            </span>
            <div className="w-20 bg-slate-100 dark:bg-[#28282c] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all"
                style={{ width: `${computedStats.subjectStats[selectedSubjectId]?.percentage || 0}%` }}
              />
            </div>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {computedStats.subjectStats[selectedSubjectId]?.percentage || 0}%
            </span>
          </div>
        </div>

        {/* Filter and Single Search Bar (When viewing topics) */}
        {activeSection === 'topics' && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-2 border-t border-border/70 dark:border-slate-800">
            {/* Search input */}
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={`Search in ${currentSubject?.name || 'subject'} books, topics, notes...`}
                className="w-full bg-slate-50 dark:bg-[#28282c] hover:bg-slate-100 dark:hover:bg-[#303036] focus:bg-white dark:focus:bg-[#28282c] border border-border dark:border-slate-700 pl-8.5 pr-8 py-1.5 rounded-xl text-xs text-text-primary dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-primary dark:focus:border-emerald-500 outline-hidden transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter and Expand/Collapse Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex bg-slate-100 dark:bg-[#18181a] p-0.5 rounded-lg text-[11px] font-semibold text-text-secondary dark:text-slate-400">
                <button
                  onClick={() => setFilterMode('all')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    filterMode === 'all'
                      ? 'bg-white dark:bg-[#2a2a2e] text-text-primary dark:text-white shadow-2xs font-bold'
                      : 'hover:text-text-primary dark:hover:text-white'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilterMode('pending')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    filterMode === 'pending'
                      ? 'bg-white dark:bg-[#2a2a2e] text-amber-600 dark:text-amber-400 shadow-2xs font-bold'
                      : 'hover:text-text-primary dark:hover:text-white'
                  }`}
                >
                  Pending
                </button>
                <button
                  onClick={() => setFilterMode('completed')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    filterMode === 'completed'
                      ? 'bg-white dark:bg-[#2a2a2e] text-emerald-600 dark:text-emerald-400 shadow-2xs font-bold'
                      : 'hover:text-text-primary dark:hover:text-white'
                  }`}
                >
                  Done
                </button>
              </div>

              <div className="h-4 w-px bg-border dark:bg-slate-700 mx-0.5" />

              <button
                onClick={() => handleExpandAll(true)}
                className="btn-pill text-[11px] font-semibold px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-text-secondary dark:text-slate-300 rounded-lg transition-all"
              >
                Expand
              </button>
              <button
                onClick={() => handleExpandAll(false)}
                className="btn-pill text-[11px] font-semibold px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-text-secondary dark:text-slate-300 rounded-lg transition-all"
              >
                Collapse
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Subject Selection Grid (Compact like Dashboard) */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-text-secondary dark:text-slate-400 px-0.5">
          <span className="font-semibold uppercase tracking-wider text-[10px]">Preparation Subjects</span>
          <span>{subjects.length} Subjects</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {subjects.map(sub => {
            const sStat = computedStats.subjectStats[sub.id] || {
              total: 0,
              completed: 0,
              percentage: 0,
              books: 0,
              topics: 0
            };
            const isSelected = selectedSubjectId === sub.id;

            return (
              <div
                key={sub.id}
                onClick={() => setSelectedSubjectId(sub.id)}
                className={`card-levitate p-2 rounded-xl cursor-pointer border transition-all text-left ${
                  isSelected
                    ? 'bg-white border-primary shadow-sm ring-1 ring-primary/80 dark:bg-[#192721] dark:border-emerald-400 dark:ring-emerald-400'
                    : 'bg-white/80 hover:bg-white border-border hover:border-slate-300 dark:bg-[#202022] dark:border-slate-800 dark:hover:border-slate-700 shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded transition-colors tabular-nums ${
                      isSelected
                        ? 'bg-primary text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {sStat.percentage}%
                  </span>
                  {isSelected && (
                    <span className="text-[8.5px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 px-1 py-0.2 rounded border border-emerald-200/70 dark:border-emerald-800/80">
                      Active
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-[11px] leading-tight text-text-primary dark:text-white truncate">
                  {sub.name}
                </h3>

                <div className="w-full bg-slate-100 dark:bg-[#28282c] rounded-full h-1 overflow-hidden mt-1.5">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${sStat.percentage}%` }}
                  />
                </div>

                <p className="text-[9.5px] text-text-secondary dark:text-slate-400 mt-1 truncate tabular-nums">
                  {sStat.completed}/{sStat.total} · {sStat.books} {sStat.books === 1 ? 'Book' : 'Books'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Content View: Resources or Books & Topics */}
      {activeSection === 'resources' ? (
        <StudyResourcesView
          subjectId={selectedSubjectId}
          subjectName={currentSubject?.name || ''}
          subjectBengaliName={currentSubject?.bengaliName || ''}
          books={currentSubject?.books || []}
          showToast={showToast}
        />
      ) : (
        <section className="space-y-2.5">
          {!currentSubject || currentSubject.books.length === 0 ? (
            <div className="bg-white dark:bg-[#202022] rounded-xl border border-dashed border-border dark:border-slate-800 p-6 text-center space-y-2.5">
              <BookOpen className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-xs sm:text-sm font-bold text-text-primary dark:text-slate-200">
                {searchQuery ? 'No books or topics found' : `No books added yet (${currentSubject?.name})`}
              </h3>
              <p className="text-[11px] text-text-secondary dark:text-slate-400 max-w-md mx-auto">
                {searchQuery
                  ? 'Try searching with another keyword or clear search filters.'
                  : 'Add textbooks or study guides to begin tracking chapters, topics, and subtopics.'}
              </p>
              {!searchQuery && (
                <button
                  onClick={handleOpenAddBook}
                  className="btn-pill px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Book</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredBooks.map((book, bIndex) => {
                const isBookExpanded = expandedBooks[book.id] ?? true;
                const isFirstBook = bIndex === 0;
                const isLastBook = bIndex === filteredBooks.length - 1;

                // Calculate Book completion metrics recursively
                let bookTotal = 0;
                let bookCompleted = 0;
                book.topics.forEach(t => {
                  const counts = countSubtopicsRecursive(t.subtopics);
                  bookTotal += counts.total;
                  bookCompleted += counts.completed;
                });
                const bookPct = bookTotal > 0 ? Math.round((bookCompleted / bookTotal) * 100) : 0;

                const isDraggingThisBook =
                  draggedItem?.type === 'book' && draggedItem.id === book.id;
                const isDragOverThisBook =
                  dragOverTarget?.type === 'book' && dragOverTarget.id === book.id;

                return (
                  <div
                    key={book.id}
                    onDragOver={e => handleBookDragOver(e, book.id)}
                    onDrop={e => handleBookDrop(e, book.id)}
                    className={`bg-white dark:bg-[#202022] rounded-xl border border-border dark:border-slate-800 shadow-2xs overflow-hidden transition-colors ${
                      isDraggingThisBook ? 'opacity-40 border-dashed border-primary ring-2 ring-primary/30' : ''
                    } ${isDragOverThisBook ? 'ring-2 ring-emerald-500 ring-offset-2 border-emerald-500 bg-emerald-50/10' : ''}`}
                  >
                    {/* Book Card Header */}
                    <div
                      onClick={() => toggleBook(book.id)}
                      className={`p-2.5 sm:p-3 bg-white dark:bg-[#202022] hover:bg-slate-50/70 dark:hover:bg-[#26262a] flex flex-col md:flex-row md:items-center justify-between gap-2 cursor-pointer select-none transition-colors ${
                        isBookExpanded ? 'border-b border-border/60 dark:border-slate-800' : ''
                      }`}
                    >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {/* Drag Handle for Book */}
                          <div
                            draggable
                            onDragStart={e => {
                              e.stopPropagation();
                              handleBookDragStart(e, book.id);
                            }}
                            onDragEnd={handleDragEnd}
                            onClick={e => e.stopPropagation()}
                            className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                            title="Drag to reorder book"
                          >
                            <GripVertical className="w-4 h-4" />
                          </div>

                          {/* Quick Move Up/Down for Book */}
                          <div
                            className="flex items-center gap-0.5"
                            onClick={e => e.stopPropagation()}
                          >
                            <button
                              disabled={isFirstBook}
                              onClick={() => handleMoveBook(book.id, 'up')}
                              className={`p-1 rounded-lg transition-all ${
                                isFirstBook
                                  ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                              title="Move book up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              disabled={isLastBook}
                              onClick={() => handleMoveBook(book.id, 'down')}
                              className={`p-1 rounded-lg transition-all ${
                                isLastBook
                                  ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                              title="Move book down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-all shrink-0"
                          >
                            <ChevronRight
                              className={`w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-150 ease-out motion-reduce:transition-none ${
                                isBookExpanded ? 'rotate-90' : ''
                              }`}
                            />
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-sm text-text-primary dark:text-white truncate">
                                {book.title}
                              </h3>
                              {book.author && (
                                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium border border-border dark:border-slate-700">
                                  {book.author}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-text-secondary dark:text-slate-500 mt-0.5 font-medium">
                              {book.topics.length} Chapters · {bookCompleted}/{bookTotal} Items Done
                            </p>
                          </div>
                        </div>

                        {/* Book Right Side Actions & Progress Bar */}
                        <div
                          className="flex items-center gap-3 shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          <div className="text-right min-w-[90px]">
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="text-[10px] font-semibold text-text-secondary dark:text-slate-400">
                                Progress
                              </span>
                              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                {bookPct}%
                              </span>
                            </div>
                            <div className="w-24 bg-slate-100 dark:bg-[#28282c] rounded-full h-1.5 overflow-hidden mt-1 ml-auto">
                              <div
                                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                                style={{ width: `${bookPct}%` }}
                              />
                            </div>
                          </div>

                          {/* Levitating Add Topic Button */}
                          <button
                            onClick={e => handleOpenAddTopic(e, book.id)}
                            className="btn-pill px-3 py-1 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-semibold shadow-2xs"
                            title="Add Topic to Book"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Add Topic</span>
                          </button>

                          <button
                            onClick={e => handleOpenEditBook(e, book)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-all"
                            title="Edit Book"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={e => handleDeleteBook(e, book)}
                            className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-all"
                            title="Delete Book"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Topics Container */}
                      <SubtleCollapse isOpen={isBookExpanded}>
                        <div className="p-2.5 sm:p-3 space-y-2">
                          {book.topics.length === 0 ? (
                            <div className="p-4 text-center bg-slate-50/50 dark:bg-[#252528] rounded-lg border border-dashed border-border dark:border-slate-800 space-y-1.5">
                              <p className="text-xs font-semibold text-text-secondary dark:text-slate-400">
                                No topics or chapters added to this book yet.
                              </p>
                              <button
                                onClick={e => handleOpenAddTopic(e, book.id)}
                                className="btn-pill px-3 py-1 bg-primary hover:bg-primary-hover text-white rounded-full font-bold text-[11px] shadow-2xs"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add Topic</span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {book.topics.map((topic, tIndex) => {
                                const isTopicExpanded = expandedTopics[topic.id] ?? true;
                                const isFirstTopic = tIndex === 0;
                                const isLastTopic = tIndex === book.topics.length - 1;
                                const tCounts = countSubtopicsRecursive(topic.subtopics);
                                const tTotal = tCounts.total;
                                const tCompleted = tCounts.completed;
                                const tPct =
                                  tTotal > 0 ? Math.round((tCompleted / tTotal) * 100) : 0;

                                const isDraggingTopic =
                                  draggedItem?.type === 'topic' && draggedItem.id === topic.id;
                                const isDragOverTopic =
                                  dragOverTarget?.type === 'topic' &&
                                  dragOverTarget.id === topic.id &&
                                  dragOverTarget.parentId === book.id;

                                return (
                                  <div
                                    key={topic.id}
                                    onDragOver={e => handleTopicDragOver(e, book.id, topic.id)}
                                    onDrop={e => handleTopicDrop(e, book.id, topic.id)}
                                    className={`rounded-lg border border-border/80 dark:border-slate-800 overflow-hidden bg-slate-50/40 dark:bg-[#252528] transition-colors ${
                                      isDraggingTopic ? 'opacity-40 border-dashed border-primary ring-2 ring-primary/30' : ''
                                    } ${isDragOverTopic ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/10' : ''}`}
                                  >
                                    {/* Topic Bar */}
                                    <div
                                      onClick={() => toggleTopic(topic.id)}
                                      className={`px-2.5 py-2 bg-slate-50/80 dark:bg-[#252528] hover:bg-slate-100/60 dark:hover:bg-[#2a2a2e] flex items-center justify-between gap-2 cursor-pointer select-none transition-colors ${
                                        isTopicExpanded ? 'border-b border-border/60 dark:border-slate-800' : ''
                                      }`}
                                    >
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          {/* Drag Handle for Topic */}
                                          <div
                                            draggable
                                            onDragStart={e => {
                                              e.stopPropagation();
                                              handleTopicDragStart(e, book.id, topic.id);
                                            }}
                                            onDragEnd={handleDragEnd}
                                            onClick={e => e.stopPropagation()}
                                            className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                                            title="Drag to reorder topic"
                                          >
                                            <GripVertical className="w-3.5 h-3.5" />
                                          </div>

                                          {/* Quick Move Up/Down for Topic */}
                                          <div
                                            className="flex items-center gap-0.5"
                                            onClick={e => e.stopPropagation()}
                                          >
                                            <button
                                              disabled={isFirstTopic}
                                              onClick={() => handleMoveTopic(book.id, topic.id, 'up')}
                                              className={`p-0.5 rounded-md transition-all ${
                                                isFirstTopic
                                                  ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                                              }`}
                                              title="Move topic up"
                                            >
                                              <ArrowUp className="w-3 h-3" />
                                            </button>
                                            <button
                                              disabled={isLastTopic}
                                              onClick={() => handleMoveTopic(book.id, topic.id, 'down')}
                                              className={`p-0.5 rounded-md transition-all ${
                                                isLastTopic
                                                  ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                                              }`}
                                              title="Move topic down"
                                            >
                                              <ArrowDown className="w-3 h-3" />
                                            </button>
                                          </div>

                                          <button
                                            type="button"
                                            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md transition-all shrink-0"
                                          >
                                            <ChevronRight
                                              className={`w-3.5 h-3.5 text-slate-400 dark:text-slate-500 transition-transform duration-150 ease-out motion-reduce:transition-none ${
                                                isTopicExpanded ? 'rotate-90' : ''
                                              }`}
                                            />
                                          </button>

                                          <div className="min-w-0 flex-1">
                                            <h4 className="text-xs md:text-sm font-bold text-text-primary dark:text-white flex items-center gap-2 truncate">
                                              <span className="truncate">{topic.title}</span>
                                              {tTotal > 0 && tCompleted === tTotal && (
                                                <span className="text-[9px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.2 rounded-md font-bold shrink-0">
                                                  Completed
                                                </span>
                                              )}
                                            </h4>
                                          </div>
                                        </div>

                                        <div
                                          className="flex items-center gap-1.5 sm:gap-2 shrink-0"
                                          onClick={e => e.stopPropagation()}
                                        >
                                          <span className="text-[11px] font-bold text-text-secondary dark:text-slate-300 bg-white dark:bg-[#202022] border border-border dark:border-slate-700 px-2 py-0.5 rounded-md shadow-2xs">
                                            {tCompleted} / {tTotal} ({tPct}%)
                                          </span>

                                          {/* Levitating Add Subtopic button */}
                                          <button
                                            onClick={e => handleOpenAddSubtopic(e, topic.id, topic.title)}
                                            className="btn-pill px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-semibold shadow-2xs"
                                            title="Add Subtopic"
                                          >
                                            <Plus className="w-3 h-3" />
                                            <span className="hidden sm:inline text-[11px]">
                                              Add Subtopic
                                            </span>
                                          </button>

                                          <button
                                            onClick={e => handleOpenEditTopic(e, book.id, topic)}
                                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md transition-all"
                                            title="Edit Topic"
                                          >
                                            <Edit3 className="w-3.5 h-3.5" />
                                          </button>

                                          <button
                                            onClick={e => handleDeleteTopic(e, topic)}
                                            className="p-1 hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-all"
                                            title="Delete Topic"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>

                                      {/* Subtopics Checklist List (Recursive Tree) */}
                                      <SubtleCollapse isOpen={isTopicExpanded}>
                                        <div className="p-2 space-y-1">
                                          {topic.subtopics.length === 0 ? (
                                            <div className="p-2 text-center text-xs text-text-secondary dark:text-slate-400">
                                              No subtopics added yet.{' '}
                                              <button
                                                onClick={e =>
                                                  handleOpenAddSubtopic(e, topic.id, topic.title)
                                                }
                                                className="text-emerald-600 dark:text-emerald-400 font-bold underline hover:text-emerald-700"
                                              >
                                                Add First Subtopic
                                              </button>
                                            </div>
                                          ) : (
                                            topic.subtopics.map(subtopic => (
                                              <SubtopicItem
                                                key={subtopic.id}
                                                subtopic={subtopic}
                                                topicId={topic.id}
                                                parentId={topic.id}
                                                depth={0}
                                                expandedSubtopics={expandedSubtopics}
                                                toggleSubtopicExpand={toggleSubtopicExpand}
                                                onToggle={handleToggleSubtopic}
                                                onAddSubtopic={handleOpenAddSubtopic}
                                                onEdit={handleOpenEditSubtopic}
                                                onDelete={handleDeleteSubtopic}
                                                draggedItem={draggedItem}
                                                dragOverTarget={dragOverTarget}
                                                onDragStart={handleSubtopicDragStart}
                                                onDragOver={handleSubtopicDragOver}
                                                onDragEnd={handleDragEnd}
                                                onDrop={handleSubtopicDrop}
                                              />
                                            ))
                                          )}
                                        </div>
                                      </SubtleCollapse>
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      </SubtleCollapse>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {/* ==================== BOOK MODAL ==================== */}
      {bookModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto z-50 animate-fade-in">
          <div className="bg-white dark:bg-[#202022] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-border dark:border-slate-800 space-y-5 animate-scale-up text-text-primary dark:text-white">
            <div className="flex items-center justify-between pb-3 border-b border-border/70 dark:border-slate-800">
              <h3 className="text-base font-bold text-text-primary dark:text-white">
                {bookModal.mode === 'add' ? 'Add New Book' : 'Edit Book'}
              </h3>
              <button
                onClick={() => setBookModal(prev => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Book Title *
                </label>
                <input
                  type="text"
                  required
                  value={bookModal.title}
                  onChange={e => setBookModal(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Professor's BCS Job Solution / Essential English Grammar"
                  className="w-full bg-slate-50 dark:bg-[#28282c] border border-border dark:border-slate-700 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-text-primary dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-primary dark:focus:border-emerald-500 outline-hidden transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Author / Publisher
                </label>
                <input
                  type="text"
                  value={bookModal.author}
                  onChange={e => setBookModal(prev => ({ ...prev, author: e.target.value }))}
                  placeholder="e.g. Raymond Murphy / Dr. Saumitra Shekhar"
                  className="w-full bg-slate-50 dark:bg-[#28282c] border border-border dark:border-slate-700 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-text-primary dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-primary dark:focus:border-emerald-500 outline-hidden transition-all"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setBookModal(prev => ({ ...prev, isOpen: false }))}
                  className="btn-pill px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-pill px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-md shadow-emerald-600/20"
                >
                  Save Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== TOPIC MODAL ==================== */}
      {topicModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto z-50 animate-fade-in">
          <div className="bg-white dark:bg-[#202022] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-border dark:border-slate-800 space-y-5 animate-scale-up text-text-primary dark:text-white">
            <div className="flex items-center justify-between pb-3 border-b border-border/70 dark:border-slate-800">
              <h3 className="text-base font-bold text-text-primary dark:text-white">
                {topicModal.mode === 'add' ? 'Add Chapter / Topic' : 'Edit Chapter / Topic'}
              </h3>
              <button
                onClick={() => setTopicModal(prev => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Topic Title *
                </label>
                <input
                  type="text"
                  required
                  value={topicModal.title}
                  onChange={e => setTopicModal(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Percentage & Profit-Loss / Voice Change"
                  className="w-full bg-slate-50 dark:bg-[#28282c] border border-border dark:border-slate-700 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-text-primary dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-primary dark:focus:border-emerald-500 outline-hidden transition-all"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setTopicModal(prev => ({ ...prev, isOpen: false }))}
                  className="btn-pill px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-pill px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-md shadow-emerald-600/20"
                >
                  Save Topic
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== SUBTOPIC MODAL ==================== */}
      {subtopicModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto z-50 animate-fade-in">
          <div className="bg-white dark:bg-[#202022] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-border dark:border-slate-800 space-y-5 animate-scale-up text-text-primary dark:text-white">
            <div className="flex items-center justify-between pb-3 border-b border-border/70 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-text-primary dark:text-white">
                  {subtopicModal.mode === 'add' ? 'Add Subtopic' : 'Edit Subtopic'}
                </h3>
                {subtopicModal.parentTitle && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                    Under: {subtopicModal.parentTitle}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSubtopicModal(prev => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubtopic} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Subtopic Title *
                </label>
                <input
                  type="text"
                  required
                  value={subtopicModal.title}
                  onChange={e =>
                    setSubtopicModal(prev => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Basic Formulas / Rule 1-10 / Previous Year Questions"
                  className="w-full bg-slate-50 dark:bg-[#28282c] border border-border dark:border-slate-700 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-text-primary dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-primary dark:focus:border-emerald-500 outline-hidden transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text-secondary dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Optional Notes / Tips
                </label>
                <textarea
                  rows={2}
                  value={subtopicModal.notes}
                  onChange={e =>
                    setSubtopicModal(prev => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="e.g. Need to review 42nd BCS questions"
                  className="w-full bg-slate-50 dark:bg-[#28282c] border border-border dark:border-slate-700 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm text-text-primary dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-primary dark:focus:border-emerald-500 outline-hidden transition-all resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setSubtopicModal(prev => ({ ...prev, isOpen: false }))}
                  className="btn-pill px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full text-xs font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-pill px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold shadow-md shadow-emerald-600/20"
                >
                  Save Subtopic
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>

      {/* ==================== A4 COMPACT PRINT HEATMAP (ALL SUBJECTS) ==================== */}
      <div id="study-progress-print-report" className="hidden print:block w-full text-slate-900">
        {/* Ultra-compact Print Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-800 pb-1 mb-1.5">
          <div className="flex items-baseline gap-2">
            <h1 className="text-[13px] font-black tracking-tight text-slate-900 leading-none">
              Study Progress Heatmap
            </h1>
            <span className="text-[8px] text-slate-600 font-medium tabular-nums">
              {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[8px] font-semibold text-slate-700 tabular-nums">
            <span>
              Overall: <strong className="text-slate-900">{computedStats.completedSubtopics}/{computedStats.totalSubtopics}</strong> Items ({computedStats.overallPercentage}%) ·{' '}
              <strong className="text-slate-900">{computedStats.completedTopics}/{computedStats.totalTopics}</strong> Topics
            </span>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 bg-emerald-200 border border-emerald-600 rounded-[1px]" />
                <span>Done</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 bg-amber-100 border border-amber-500 rounded-[1px]" />
                <span>Partial</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 bg-slate-50 border border-slate-300 rounded-[1px]" />
                <span>Pending</span>
              </span>
            </div>
          </div>
        </div>

        {/* All Subjects Compact Table-Style Heatmap */}
        <table className="w-full border-collapse table-fixed text-[8px] leading-tight">
          <colgroup>
            <col className="w-[24%]" />
            <col className="w-[10%]" />
            <col className="w-[66%]" />
          </colgroup>
          <thead>
            <tr className="bg-slate-100 text-slate-800 uppercase tracking-wider text-[7.5px]">
              <th className="border border-slate-400 px-1.5 py-1 text-left font-bold">Subject / Topic</th>
              <th className="border border-slate-400 px-1 py-1 text-center font-bold">Progress</th>
              <th className="border border-slate-400 px-1.5 py-1 text-left font-bold">Topic Heatmap Matrix</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map(sub => {
              const sStat = computedStats.subjectStats[sub.id] || {
                total: 0,
                completed: 0,
                percentage: 0,
                books: 0,
                topics: 0
              };
              const isSubjectDone = sStat.total > 0 && sStat.completed === sStat.total;
              const subjectTopics = sub.books.flatMap(book =>
                book.topics.map(topic => ({
                  bookTitle: book.title,
                  topic,
                  leaves: flattenLeafSubtopics(topic.subtopics || [])
                }))
              );
              const allSubjectLeaves = subjectTopics.flatMap(t => t.leaves);

              return (
                <React.Fragment key={sub.id}>
                  {/* Subject Summary Row */}
                  <tr className={isSubjectDone ? 'bg-emerald-100' : 'bg-slate-100'}>
                    <td className="border border-slate-400 px-1.5 py-0.5 font-extrabold text-[8.5px] text-slate-900">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate">
                          {isSubjectDone ? '✓ ' : ''}{sub.name}
                        </span>
                        <span className="text-[7px] font-medium text-slate-600 shrink-0 tabular-nums">
                          {subjectTopics.length}T
                        </span>
                      </div>
                    </td>
                    <td className="border border-slate-400 px-1 py-0.5 text-center font-extrabold text-[8px] tabular-nums">
                      <span className={isSubjectDone ? 'text-emerald-900' : 'text-slate-900'}>
                        {sStat.completed}/{sStat.total} ({sStat.percentage}%)
                      </span>
                    </td>
                    <td className="border border-slate-400 px-1.5 py-0.5">
                      {allSubjectLeaves.length === 0 ? (
                        <span className="text-[7px] text-slate-500">No topics</span>
                      ) : (
                        <div className="flex items-center gap-[1.5px] flex-wrap">
                          {allSubjectLeaves.map(leaf => (
                            <span
                              key={leaf.id}
                              className={`inline-block w-2 h-2 rounded-[1px] border ${
                                leaf.completed
                                  ? 'bg-emerald-600 border-emerald-700'
                                  : 'bg-white border-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>

                  {/* Topic Rows under Subject */}
                  {subjectTopics.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="border border-slate-300 px-2 py-0.5 text-[7.5px] text-slate-500 italic">
                        No chapters or topics added under {sub.name}
                      </td>
                    </tr>
                  ) : (
                    subjectTopics.map(({ bookTitle, topic, leaves }) => {
                      const tTotal = leaves.length;
                      const tCompleted = leaves.filter(l => l.completed).length;
                      const tPct = tTotal > 0 ? Math.round((tCompleted / tTotal) * 100) : 0;
                      const isTopicDone = tTotal > 0 && tCompleted === tTotal;
                      const isTopicPartial = tCompleted > 0 && tCompleted < tTotal;

                      return (
                        <tr
                          key={topic.id}
                          className={`print-avoid-break ${isTopicDone ? 'bg-emerald-50' : 'bg-white'}`}
                        >
                          <td className="border border-slate-300 px-1.5 py-0.5 align-top">
                            <div
                              className={`text-[8px] leading-[1.2] break-words ${
                                isTopicDone ? 'font-bold text-emerald-950' : 'font-semibold text-slate-800'
                              }`}
                            >
                              {isTopicDone ? '✓ ' : ''}{topic.title}
                            </div>
                            {sub.books.length > 1 && (
                              <div className="text-[6.5px] text-slate-500 truncate">
                                {bookTitle}
                              </div>
                            )}
                          </td>

                          <td className="border border-slate-300 px-1 py-0.5 text-center align-middle tabular-nums">
                            <span
                              className={`inline-block px-1 py-[1px] rounded-[2px] text-[7.5px] font-bold leading-none ${
                                isTopicDone
                                  ? 'bg-emerald-600 text-white'
                                  : isTopicPartial
                                    ? 'bg-amber-100 text-amber-950 border border-amber-400'
                                    : 'text-slate-600'
                              }`}
                            >
                              {tCompleted}/{tTotal} · {tPct}%
                            </span>
                          </td>

                          <td className="border border-slate-300 p-[3px] align-top">
                            {leaves.length === 0 ? (
                              <span className="text-[7px] text-slate-400 px-1">No subtopics</span>
                            ) : (
                              <div className="grid grid-cols-3 gap-[2px]">
                                {leaves.map(leaf => (
                                  <div
                                    key={leaf.id}
                                    className={`px-1 py-[1.5px] rounded-[2px] border text-[7px] leading-[1.15] break-words flex items-start gap-0.5 ${
                                      leaf.completed
                                        ? 'bg-emerald-200 border-emerald-600 text-emerald-950 font-bold'
                                        : 'bg-slate-50 border-slate-300 text-slate-700 font-normal'
                                    }`}
                                  >
                                    <span className="shrink-0">{leaf.completed ? '✓' : '○'}</span>
                                    <span className="min-w-0 break-words">{leaf.title}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
