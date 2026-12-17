import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Link as LinkIcon,
  ExternalLink,
  Video,
  FileText,
  Globe,
  Folder,
  FileSpreadsheet,
  Paperclip,
  Copy,
  Check,
  Plus,
  Trash2,
  Edit2,
  Search,
  X,
  BookOpen,
  GripVertical,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import api from '../api';
import { StudyResource, ResourceType, StudyBook } from '../types';

interface StudyResourcesViewProps {
  subjectId: string;
  subjectName: string;
  subjectBengaliName: string;
  books: StudyBook[];
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
}

const RESOURCE_TYPE_CONFIG: Record<
  ResourceType,
  { label: string; icon: React.ComponentType<{ className?: string }>; colorClass: string; badgeClass: string }
> = {
  video: {
    label: 'Video Class',
    icon: Video,
    colorClass: 'text-rose-500 bg-rose-50 border-rose-200',
    badgeClass: 'bg-rose-100/80 text-rose-700 border-rose-200'
  },
  pdf: {
    label: 'PDF Document',
    icon: FileText,
    colorClass: 'text-red-500 bg-red-50 border-red-200',
    badgeClass: 'bg-red-100/80 text-red-700 border-red-200'
  },
  drive: {
    label: 'Google Drive',
    icon: Folder,
    colorClass: 'text-amber-500 bg-amber-50 border-amber-200',
    badgeClass: 'bg-amber-100/80 text-amber-800 border-amber-200'
  },
  sheet: {
    label: 'Lecture Sheet',
    icon: FileSpreadsheet,
    colorClass: 'text-emerald-500 bg-emerald-50 border-emerald-200',
    badgeClass: 'bg-emerald-100/80 text-emerald-800 border-emerald-200'
  },
  website: {
    label: 'Website / Link',
    icon: Globe,
    colorClass: 'text-blue-500 bg-blue-50 border-blue-200',
    badgeClass: 'bg-blue-100/80 text-blue-700 border-blue-200'
  },
  other: {
    label: 'Other Resource',
    icon: Paperclip,
    colorClass: 'text-slate-600 bg-slate-100 border-slate-200',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
  }
};

/**
 * Parses markdown-like links e.g. [Anchor Text](https://url)
 * and turns them into clickable safe HTML links where the URL is hidden behind the anchor text.
 */
function renderMaskedLinks(text: string) {
  if (!text) return null;
  const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    const [fullMatch, label, url] = match;
    const matchIndex = match.index;
    if (matchIndex > lastIndex) {
      parts.push(text.substring(lastIndex, matchIndex));
    }
    parts.push(
      <a
        key={`link-${matchIndex}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary hover:underline font-semibold inline-flex items-center gap-0.5 mx-0.5"
        onClick={e => e.stopPropagation()}
        title={url}
      >
        <span>{label}</span>
        <ExternalLink className="w-2.5 h-2.5 inline opacity-70" />
      </a>
    );
    lastIndex = matchIndex + fullMatch.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts;
}

export default function StudyResourcesView({
  subjectId,
  subjectName,
  subjectBengaliName,
  books,
  showToast
}: StudyResourcesViewProps) {
  const [resources, setResources] = useState<StudyResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draggedResId, setDraggedResId] = useState<string | null>(null);
  const [dragOverResId, setDragOverResId] = useState<string | null>(null);

  // Drag and Drop reordering for Resource Cards
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedResId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverResId !== id) {
      setDragOverResId(id);
    }
  };

  const handleDragEnd = () => {
    setDraggedResId(null);
    setDragOverResId(null);
  };

  const handleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedResId || draggedResId === targetId) {
      setDraggedResId(null);
      setDragOverResId(null);
      return;
    }

    const fromIdx = resources.findIndex(r => r.id === draggedResId);
    const toIdx = resources.findIndex(r => r.id === targetId);

    if (fromIdx === -1 || toIdx === -1) {
      setDraggedResId(null);
      setDragOverResId(null);
      return;
    }

    const updated = [...resources];
    const [movedItem] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, movedItem);

    setResources(updated);
    setDraggedResId(null);
    setDragOverResId(null);

    try {
      await api.saveAllStudyResources(updated, subjectId);
      showToast('Resource cards order rearranged and saved!', 'success');
    } catch (err: any) {
      console.error('Failed to save resource order:', err);
      showToast('Failed to save order. Reverting...', 'error');
      loadResources();
    }
  };

  const handleMoveResource = async (id: string, direction: 'up' | 'down') => {
    const idx = resources.findIndex(r => r.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= resources.length) return;

    const updated = [...resources];
    const [item] = updated.splice(idx, 1);
    updated.splice(targetIdx, 0, item);

    setResources(updated);

    try {
      await api.saveAllStudyResources(updated, subjectId);
      showToast(direction === 'up' ? 'Card moved up!' : 'Card moved down!', 'success');
    } catch (err: any) {
      console.error('Failed to move resource:', err);
      showToast('Failed to move resource.', 'error');
      loadResources();
    }
  };

  // Modal State for Add / Edit Resource
  const [modal, setModal] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    resourceId?: string;
    title: string;
    link_url: string;
    display_text: string;
    resource_type: ResourceType;
    notes: string;
    book_reference: string;
  }>({
    isOpen: false,
    mode: 'add',
    title: '',
    link_url: '',
    display_text: '',
    resource_type: 'video',
    notes: '',
    book_reference: ''
  });

  const loadResources = async () => {
    try {
      setLoading(true);
      const res = await api.getStudyResources(subjectId);
      setResources(res.resources || []);
    } catch (e: any) {
      console.error('Failed to load resources:', e);
      showToast('Failed to load resources', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, [subjectId]);

  // Filtered resources
  const filteredResources = useMemo(() => {
    return resources.filter(res => {
      const matchesSubject = res.subject_id === subjectId;
      const matchesType = selectedType === 'all' || res.resource_type === selectedType;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        res.title.toLowerCase().includes(q) ||
        (res.display_text && res.display_text.toLowerCase().includes(q)) ||
        (res.notes && res.notes.toLowerCase().includes(q)) ||
        (res.book_reference && res.book_reference.toLowerCase().includes(q)) ||
        res.link_url.toLowerCase().includes(q);

      return matchesSubject && matchesType && matchesSearch;
    });
  }, [resources, subjectId, selectedType, searchQuery]);

  // Open modal in Add mode
  const handleOpenAdd = () => {
    setModal({
      isOpen: true,
      mode: 'add',
      title: '',
      link_url: '',
      display_text: '',
      resource_type: 'video',
      notes: '',
      book_reference: books.length > 0 ? books[0].title : ''
    });
  };

  // Open modal in Edit mode
  const handleOpenEdit = (res: StudyResource) => {
    setModal({
      isOpen: true,
      mode: 'edit',
      resourceId: res.id,
      title: res.title,
      link_url: res.link_url,
      display_text: res.display_text || '',
      resource_type: res.resource_type,
      notes: res.notes || '',
      book_reference: res.book_reference || ''
    });
  };

  // Save (Create or Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal.title.trim() || !modal.link_url.trim()) {
      showToast('Please enter title and valid URL', 'warning');
      return;
    }

    // Format URL with https if missing
    let url = modal.link_url.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    try {
      if (modal.mode === 'add') {
        const res = await api.addStudyResource({
          subject_id: subjectId,
          title: modal.title.trim(),
          link_url: url,
          display_text: modal.display_text.trim() || modal.title.trim(),
          resource_type: modal.resource_type,
          notes: modal.notes.trim(),
          book_reference: modal.book_reference.trim()
        });
        if (res.success) {
          setResources(prev => [res.resource, ...prev]);
          showToast('Resource added successfully!', 'success');
          setModal(prev => ({ ...prev, isOpen: false }));
        }
      } else if (modal.mode === 'edit' && modal.resourceId) {
        const res = await api.editStudyResource(modal.resourceId, {
          title: modal.title.trim(),
          link_url: url,
          display_text: modal.display_text.trim() || modal.title.trim(),
          resource_type: modal.resource_type,
          notes: modal.notes.trim(),
          book_reference: modal.book_reference.trim()
        });
        if (res.success) {
          setResources(prev => prev.map(r => (r.id === modal.resourceId ? res.resource : r)));
          showToast('Resource updated!', 'success');
          setModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to save resource', 'error');
    }
  };

  // Delete resource
  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    try {
      const res = await api.deleteStudyResource(id);
      if (res.success) {
        setResources(prev => prev.filter(r => r.id !== id));
        showToast('Resource deleted', 'success');
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'Failed to delete resource', 'error');
    }
  };

  // Copy link helper
  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    showToast('Link copied to clipboard!', 'success');
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  return (
    <div className="space-y-2.5 animate-fade-in">
      {/* Compact Top Action Bar & Filter */}
      <div className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 p-2.5 rounded-xl shadow-2xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-text-primary dark:text-white truncate">
              {subjectName} Classes & Resources
            </h3>
            <span className="text-[11px] font-medium text-text-secondary dark:text-slate-400 tabular-nums shrink-0">
              · {filteredResources.length} saved
            </span>
          </div>

          <button
            onClick={handleOpenAdd}
            className="btn-pill bg-primary hover:bg-primary-hover text-white font-bold text-[11px] px-3 py-1 shadow-2xs flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>Add Resource</span>
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col md:flex-row md:items-center gap-2 pt-1.5 border-t border-border/60 dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-text-secondary absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by title, notes, or book..."
              className="w-full bg-slate-50 dark:bg-[#28282c] border border-border dark:border-slate-700 pl-7.5 pr-7 py-1 rounded-lg text-xs text-text-primary dark:text-white focus:outline-none focus:border-primary transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto min-w-0 max-w-full text-[10.5px]">
            <button
              onClick={() => setSelectedType('all')}
              className={`px-2 py-0.5 rounded-md font-semibold transition-all whitespace-nowrap border ${
                selectedType === 'all'
                  ? 'bg-slate-800 text-white border-slate-800 dark:bg-emerald-600 dark:border-emerald-600'
                  : 'bg-slate-50 dark:bg-[#28282c] text-text-secondary border-border dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              All ({resources.length})
            </button>
            {(Object.keys(RESOURCE_TYPE_CONFIG) as ResourceType[]).map(typeKey => {
              const cfg = RESOURCE_TYPE_CONFIG[typeKey];
              const count = resources.filter(r => r.resource_type === typeKey).length;
              if (count === 0 && selectedType !== typeKey) return null;
              const Icon = cfg.icon;

              return (
                <button
                  key={typeKey}
                  onClick={() => setSelectedType(typeKey)}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-all whitespace-nowrap flex items-center gap-1 border ${
                    selectedType === typeKey
                      ? 'bg-slate-800 text-white border-slate-800 dark:bg-emerald-600 dark:border-emerald-600'
                      : 'bg-slate-50 dark:bg-[#28282c] text-text-secondary border-border dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{cfg.label}</span>
                  <span className="opacity-75 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Resources Cards Grid - Extra Compact Tile Layout */}
      {loading ? (
        <div className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-6 text-center space-y-2">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-text-secondary">Loading resources...</p>
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="bg-white dark:bg-[#202022] border border-border dark:border-slate-800 rounded-xl p-6 text-center space-y-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
            <LinkIcon className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-text-primary dark:text-white">
              {searchQuery || selectedType !== 'all'
                ? 'No matching resources found'
                : `No resources added yet for ${subjectName}`}
            </h4>
            <p className="text-[11px] text-text-secondary max-w-md mx-auto mt-0.5">
              Add YouTube lectures, Google Drive PDFs, sheets, or study links.
            </p>
          </div>
          <button
            onClick={handleOpenAdd}
            className="btn-pill bg-primary hover:bg-primary-hover text-white font-bold text-[11px] px-3 py-1 shadow-2xs inline-flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Add Resource</span>
          </button>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 min-w-0">
          <AnimatePresence>
            {filteredResources.map((res, index) => {
              const typeConfig = RESOURCE_TYPE_CONFIG[res.resource_type] || RESOURCE_TYPE_CONFIG.other;
              const Icon = typeConfig.icon;
              const isCopied = copiedId === res.id;
              const isDragging = draggedResId === res.id;
              const isDragOver = dragOverResId === res.id;
              const isFirst = index === 0;
              const isLast = index === filteredResources.length - 1;

              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ layout: { type: 'spring', damping: 28, stiffness: 400 }, duration: 0.16 }}
                  key={res.id}
                  onDragOver={e => handleDragOver(e, res.id)}
                  onDrop={e => handleDrop(e, res.id)}
                  className={`bg-white dark:bg-[#202022] border rounded-xl p-2 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex flex-col justify-between gap-1.5 group relative min-w-0 ${
                    isDragging ? 'opacity-40 border-dashed border-primary ring-2 ring-primary/30' : 'border-border dark:border-slate-800'
                  } ${isDragOver ? 'ring-2 ring-primary border-primary bg-primary/5' : ''}`}
                >
                  {/* Top Bar: Controls + Type + Actions */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-0.5 min-w-0">
                        <div
                          draggable
                          onDragStart={e => handleDragStart(e, res.id)}
                          onDragEnd={handleDragEnd}
                          className="cursor-grab active:cursor-grabbing p-0.5 -ml-0.5 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                          title="Drag to reorder"
                        >
                          <GripVertical className="w-3 h-3" />
                        </div>

                        <div className="flex items-center opacity-60 group-hover:opacity-100 transition-opacity shrink-0">
                          <button
                            disabled={isFirst}
                            onClick={() => handleMoveResource(res.id, 'up')}
                            className={`p-0.5 rounded ${
                              isFirst
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title="Move up"
                          >
                            <ArrowUp className="w-2.5 h-2.5" />
                          </button>
                          <button
                            disabled={isLast}
                            onClick={() => handleMoveResource(res.id, 'down')}
                            className={`p-0.5 rounded ${
                              isLast
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title="Move down"
                          >
                            <ArrowDown className="w-2.5 h-2.5" />
                          </button>
                        </div>

                        <span className={`inline-flex items-center gap-1 ml-0.5 text-[10px] font-semibold truncate text-text-secondary dark:text-slate-300`}>
                          <Icon className="w-3 h-3 text-primary dark:text-emerald-400 shrink-0" />
                          <span className="truncate">{typeConfig.label}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          onClick={() => handleCopyLink(res.link_url, res.id)}
                          className={`p-0.5 rounded transition-colors ${
                            isCopied
                              ? 'text-emerald-600 bg-emerald-50'
                              : 'text-slate-400 hover:text-text-primary hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                          title="Copy Link"
                        >
                          {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>

                        <button
                          onClick={() => handleOpenEdit(res)}
                          className="p-0.5 rounded text-slate-400 hover:text-text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Edit Resource"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>

                        <button
                          onClick={() => handleDelete(res.id, res.title)}
                          className="p-0.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          title="Delete Resource"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Title & Optional Book Ref */}
                    <div>
                      <h4 className="text-[11.5px] font-bold text-text-primary dark:text-white leading-tight line-clamp-1" title={res.title}>
                        {res.title}
                      </h4>
                      {res.book_reference && (
                        <p className="text-[9.5px] text-text-secondary dark:text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                          <BookOpen className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          <span className="truncate">{res.book_reference}</span>
                        </p>
                      )}
                    </div>

                    {/* Slim Hyperlink Row */}
                    <div className="bg-slate-50 dark:bg-[#192721] border border-border/70 dark:border-slate-800 rounded-md px-1.5 py-1 flex items-center justify-between gap-1.5">
                      <a
                        href={res.link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10.5px] font-semibold text-primary dark:text-emerald-400 hover:underline truncate flex items-center gap-1 min-w-0 flex-1"
                        title={res.link_url}
                      >
                        <LinkIcon className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{res.display_text || res.title}</span>
                      </a>
                      <a
                        href={res.link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[9.5px] font-bold px-1.5 py-0.5 bg-white dark:bg-[#202022] border border-border dark:border-slate-700 rounded text-text-primary dark:text-white hover:bg-slate-100 flex items-center gap-0.5 shrink-0"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-2 h-2" />
                      </a>
                    </div>

                    {/* Compact Notes (inline, no extra box) */}
                    {res.notes && (
                      <div className="text-[10px] text-text-secondary dark:text-slate-400 leading-snug line-clamp-2 px-0.5">
                        {renderMaskedLinks(res.notes)}
                      </div>
                    )}
                  </div>

                  {/* Minimal Footer */}
                  <div className="pt-1 border-t border-border/50 dark:border-slate-800 flex items-center justify-between gap-1.5 text-[9px] text-text-secondary dark:text-slate-500">
                    <span className="truncate font-mono min-w-0 flex-1" title={res.link_url}>
                      {res.link_url.replace(/^https?:\/\/(www\.)?/, '')}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {new Date(res.created_at || Date.now()).toLocaleDateString('en-US', {
                        day: 'numeric',
                        month: 'short'
                      })}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* ==================== ADD / EDIT RESOURCE MODAL ==================== */}
      {modal.isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-start justify-center p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-border space-y-4 animate-scale-up max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-slate-100 text-slate-700">
                  <LinkIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-text-primary">
                    {modal.mode === 'add' ? 'Add Class or Study Resource' : 'Edit Resource'}
                  </h3>
                  <p className="text-[11px] text-text-secondary">
                    {subjectName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModal(prev => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-text-secondary hover:text-text-primary rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              {/* Category / Type Selector */}
              <div>
                <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1.5">
                  Resource Type *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {(Object.keys(RESOURCE_TYPE_CONFIG) as ResourceType[]).map(typeKey => {
                    const cfg = RESOURCE_TYPE_CONFIG[typeKey];
                    const isSelected = modal.resource_type === typeKey;
                    const Icon = cfg.icon;

                    return (
                      <button
                        type="button"
                        key={typeKey}
                        onClick={() => setModal(prev => ({ ...prev, resource_type: typeKey }))}
                        className={`p-2 rounded-xl text-left border transition-all flex items-center gap-2 ${
                          isSelected
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-slate-50 text-text-secondary border-border hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-[11px] font-bold truncate">
                          {cfg.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1">
                  Title / Description *
                </label>
                <input
                  type="text"
                  required
                  value={modal.title}
                  onChange={e => setModal(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Complete Percentage Class / Special Grammar Notes"
                  className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl text-xs text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              {/* Link URL */}
              <div>
                <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1">
                  URL / Web Address *
                </label>
                <input
                  type="text"
                  required
                  value={modal.link_url}
                  onChange={e => setModal(prev => ({ ...prev, link_url: e.target.value }))}
                  placeholder="e.g. https://youtube.com/watch?v=... or https://drive.google.com/..."
                  className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl text-xs text-text-primary focus:outline-none focus:border-primary font-mono"
                />
              </div>

              {/* Masked Display Text (Clickable text hiding the URL) */}
              <div>
                <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1">
                  Display Text for Hyperlink (Optional)
                </label>
                <input
                  type="text"
                  value={modal.display_text}
                  onChange={e => setModal(prev => ({ ...prev, display_text: e.target.value }))}
                  placeholder="e.g. Open YouTube Lecture (defaults to title if empty)"
                  className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl text-xs text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              {/* Book Reference (Optional) */}
              <div>
                <label className="block text-[11px] font-bold text-text-secondary uppercase mb-1">
                  Related Book (Optional)
                </label>
                <select
                  value={modal.book_reference}
                  onChange={e => setModal(prev => ({ ...prev, book_reference: e.target.value }))}
                  className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl text-xs text-text-primary focus:outline-none focus:border-primary"
                >
                  <option value="">-- General / Any Book --</option>
                  {books.map(b => (
                    <option key={b.id} value={b.title}>
                      {b.title} {b.author ? `(${b.author})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notes / Markdown Link explanation */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-text-secondary uppercase">
                    Notes & Additional Links
                  </label>
                  <span className="text-[10px] text-text-secondary">
                    Markdown: <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700 font-mono">[Title](URL)</code>
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={modal.notes}
                  onChange={e => setModal(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Chapter 5 notes and [Previous Year Solution](https://drive.google.com)"
                  className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl text-xs text-text-primary focus:outline-none focus:border-primary resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModal(prev => ({ ...prev, isOpen: false }))}
                  className="btn-pill bg-slate-100 hover:bg-slate-200 text-text-secondary text-xs font-semibold px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-pill bg-primary hover:bg-primary-hover text-white text-xs font-bold px-5 py-2 shadow-xs"
                >
                  Save Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
