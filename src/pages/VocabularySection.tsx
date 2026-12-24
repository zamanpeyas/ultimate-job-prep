import React, { useEffect, useState, useRef } from 'react';
import {
  Search,
  ArrowUpDown,
  Plus,
  Edit2,
  Trash2,
  ArrowLeft,
  X,
  PlusCircle,
  MinusCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Inbox
} from 'lucide-react';
import api from '../api';
import { Pagination, VocabTopicMeta } from '../types';
import { VOCAB_TOPICS_UPDATED_EVENT } from '../data/defaultSeedData';

interface VocabularySectionProps {
  sectionId: string; // e.g. root-words, general-words, samartha-shabd, or custom topic id
  onBack: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
}

export default function VocabularySection({ sectionId, onBack, showToast }: VocabularySectionProps) {
  const [topicMeta, setTopicMeta] = useState<VocabTopicMeta | null>(null);

  useEffect(() => {
    let active = true;
    const loadMeta = async () => {
      try {
        const list = await api.getVocabTopics();
        if (active) {
          setTopicMeta(list.find(t => t.id === sectionId) || null);
        }
      } catch {
        // ignore
      }
    };
    loadMeta();
    window.addEventListener(VOCAB_TOPICS_UPDATED_EVENT, loadMeta);
    return () => {
      active = false;
      window.removeEventListener(VOCAB_TOPICS_UPDATED_EVENT, loadMeta);
    };
  }, [sectionId]);

  const builtinBangla = [
    'bakko-sankochan', 'bagdhara', 'samartha-shabd', 'biporit-shabd', 'poribhasha', 'shobdartha', 'shobdjor', 'probad-probochon'
  ].includes(sectionId);
  const isBangla = topicMeta ? topicMeta.isBangla : builtinBangla;
  const isCustomWordLayout = Boolean(topicMeta?.isCustom && topicMeta.layout === 'word');
  const isCustomPairLayout = Boolean(topicMeta?.isCustom && topicMeta.layout === 'pair');
  const isWordStyleSection =
    sectionId === 'general-words' ||
    sectionId === 'word-smart-1' ||
    sectionId === 'word-smart-2' ||
    sectionId === 'bank-vocab' ||
    sectionId === 'news-vocab' ||
    isCustomWordLayout;
  const isPairStyleSection = sectionId === 'shobdartha' || isCustomPairLayout;

  const sectionCategory = isBangla ? 'bangla' : 'english';

  // Section details
  const sectionMeta: Record<string, { title: string; subtitle: string; headers: string[] }> = {
    'root-words': {
      title: 'Root Words',
      subtitle: 'Manage folder collapsible accordion views of roots & derivations',
      headers: ['Derived Word', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'general-words': {
      title: 'General Words',
      subtitle: 'Academic and job exam English vocabulary',
      headers: ['Word', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'word-smart-1': {
      title: 'Word Smart 1',
      subtitle: 'Essential vocabulary and definitions from Word Smart 1',
      headers: ['Word', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'word-smart-2': {
      title: 'Word Smart 2',
      subtitle: 'Advanced vocabulary and definitions from Word Smart 2',
      headers: ['Word', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'bank-vocab': {
      title: 'Bank Vocab',
      subtitle: 'High-frequency English vocabulary for competitive bank exams',
      headers: ['Word', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'news-vocab': {
      title: 'News Vocab',
      subtitle: 'Editorial, newspaper, and current affairs English vocabulary',
      headers: ['Word', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'one-word-sub': {
      title: 'One Word Substitution',
      subtitle: 'Match detailed descriptive clauses with single substitution words',
      headers: ['Substitution', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'phrases-idioms': {
      title: 'Phrases & Idioms',
      subtitle: 'Vital idioms, metaphors, and phrasal verbs for competitive exams',
      headers: ['Phrase / Idiom', 'Bengali Meaning', 'English Definition', 'Example Sentence']
    },
    'numbers': {
      title: 'Number (Singular/Plural)',
      subtitle: 'Grammar conversion lists for English numbers',
      headers: ['Singular', 'Plural']
    },
    'gender': {
      title: 'Gender (Masculine/Feminine)',
      subtitle: 'Grammar conversion lists for English nouns and genders',
      headers: ['Masculine', 'Feminine']
    },
    'bakko-sankochan': {
      title: 'বাক্য সংকোচন',
      subtitle: 'One-word substitution and clause contractions',
      headers: ['Clause', 'Word']
    },
    'bagdhara': {
      title: 'বাগধারা',
      subtitle: 'Bengali idioms, proverbs, and meanings',
      headers: ['Idiom', 'Meaning']
    },
    'samartha-shabd': {
      title: 'সমার্থক শব্দ',
      subtitle: 'Synonyms and equivalent terms',
      headers: ['Root Word', 'Synonyms']
    },
    'biporit-shabd': {
      title: 'বিপরীত শব্দ',
      subtitle: 'Antonyms and opposites',
      headers: ['Root Word', 'Antonym']
    },
    'poribhasha': {
      title: 'পারিভাষিক শব্দ',
      subtitle: 'Terminology and standard expressions',
      headers: ['Term', 'Meaning']
    },
    'shobdartha': {
      title: 'শব্দার্থ',
      subtitle: 'Word definitions and vocabulary',
      headers: ['Word', 'Meaning']
    },
    'shobdjor': {
      title: 'শব্দজোড়',
      subtitle: 'Homophones and word pairs',
      headers: ['Word', 'Paired Word']
    },
    'probad-probochon': {
      title: 'প্রবাদ-প্রবচন',
      subtitle: 'Bengali proverbs, traditional sayings, and meanings',
      headers: ['Proverb', 'Meaning']
    }
  };

  const meta = sectionMeta[sectionId] || (
    topicMeta
      ? {
          title: topicMeta.label,
          subtitle: topicMeta.subtitle || (topicMeta.isBangla ? 'Custom Bangla vocabulary section' : 'Custom English vocabulary section'),
          headers: topicMeta.layout === 'pair'
            ? ['Word', 'Meaning']
            : ['Word', 'Bengali Meaning', 'English Definition', 'Example Sentence']
        }
      : { title: 'Section', subtitle: 'Study Bank', headers: [] }
  );

  // Local State
  const [data, setData] = useState<any[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 20, pages: 1 });
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);

  // Form State
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [synonymInputs, setSynonymInputs] = useState<string[]>(['']);
  const [antonymInputs, setAntonymInputs] = useState<string[]>(['']);

  // Delete Confirm State
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Load section data
  const loadData = async (currentPage = 1) => {
    try {
      setLoading(true);
      const res = await api.getSectionData<any>(sectionCategory, sectionId, {
        search,
        sort: sortField,
        order: sortOrder,
        page: currentPage,
        limit: 20
      });
      setData(res.data);
      setPagination(res.pagination);
    } catch (e: any) {
      showToast(e.message || 'Failed to fetch section logs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Trigger search / sort reload
  useEffect(() => {
    loadData(1);
  }, [search, sortField, sortOrder, sectionId]);

  // Reset form when changing section
  useEffect(() => {
    closeModal();
  }, [sectionId]);

  // Backup draft to localStorage when typing in new entry mode
  const handleFormChange = (field: string, value: any) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);
    if (!editingId) {
      localStorage.setItem(
        `draft_${sectionId}`,
        JSON.stringify({ formData: updated, synonymInputs, antonymInputs })
      );
    }
  };

  const handleSynonymChange = (index: number, value: string) => {
    const updated = [...synonymInputs];
    updated[index] = value;
    setSynonymInputs(updated);
    if (!editingId) {
      localStorage.setItem(
        `draft_${sectionId}`,
        JSON.stringify({ formData, synonymInputs: updated, antonymInputs })
      );
    }
  };

  const addSynonymField = () => {
    setSynonymInputs(prev => [...prev, '']);
  };

  const removeSynonymField = (index: number) => {
    setSynonymInputs(prev => {
      const updated = [...prev];
      updated.splice(index, 1);
      return updated.length > 0 ? updated : [''];
    });
  };

  const handleAntonymChange = (index: number, value: string) => {
    const updated = [...antonymInputs];
    updated[index] = value;
    setAntonymInputs(updated);
    if (!editingId) {
      localStorage.setItem(
        `draft_${sectionId}`,
        JSON.stringify({ formData, synonymInputs, antonymInputs: updated })
      );
    }
  };

  const addAntonymField = () => {
    setAntonymInputs(prev => [...prev, '']);
  };

  const removeAntonymField = (index: number) => {
    setAntonymInputs(prev => {
      const updated = [...prev];
      updated.splice(index, 1);
      return updated.length > 0 ? updated : [''];
    });
  };

  const closeModal = () => {
    setShowFormModal(false);
    setEditingId(null);
    setFormData({});
    setSynonymInputs(['']);
    setAntonymInputs(['']);
  };

  // Keyboard Shortcuts Handler
  useEffect(() => {
    const handleShortcuts = (e: KeyboardEvent) => {
      // Escape -> Close modal if open
      if (e.key === 'Escape' && showFormModal) {
        closeModal();
        return;
      }
      // Ctrl + K -> Focus Search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      // Ctrl + N -> Open Add Form
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openAddForm();
      }
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [sectionId, showFormModal]);

  const openAddForm = () => {
    setEditingId(null);
    const draft = localStorage.getItem(`draft_${sectionId}`);
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setFormData(parsed.formData || {});
        setSynonymInputs(parsed.synonymInputs && parsed.synonymInputs.length > 0 ? parsed.synonymInputs : ['']);
        setAntonymInputs(parsed.antonymInputs && parsed.antonymInputs.length > 0 ? parsed.antonymInputs : ['']);
      } catch (_) {
        setFormData({});
        setSynonymInputs(['']);
        setAntonymInputs(['']);
      }
    } else {
      setFormData({});
      setSynonymInputs(['']);
      setAntonymInputs(['']);
    }
    setShowFormModal(true);
  };

  const openEditForm = (item: any) => {
    setEditingId(item.id);
    const formValues = { ...item };
    setFormData(formValues);
    if (sectionId === 'samartha-shabd') {
      setSynonymInputs(item.synonyms && item.synonyms.length > 0 ? [...item.synonyms] : ['']);
      setAntonymInputs(['']);
    } else if (sectionId === 'root-words' || isWordStyleSection) {
      setSynonymInputs(item.synonyms && item.synonyms.length > 0 ? [...item.synonyms] : ['']);
      setAntonymInputs(item.antonyms && item.antonyms.length > 0 ? [...item.antonyms] : ['']);
    } else {
      setSynonymInputs(['']);
      setAntonymInputs(['']);
    }
    setShowFormModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let payload = { ...formData };
      
      // Validation & custom handling for samartha-shabd
      if (sectionId === 'samartha-shabd') {
        const filteredSynonyms = synonymInputs.map(s => s.trim()).filter(Boolean);
        if (filteredSynonyms.length === 0) {
          showToast('Please add at least one synonym.', 'warning');
          return;
        }
        payload.synonyms = filteredSynonyms;
      } else if (sectionId === 'root-words' || isWordStyleSection) {
        payload.synonyms = synonymInputs.map(s => s.trim()).filter(Boolean);
        payload.antonyms = antonymInputs.map(a => a.trim()).filter(Boolean);
      }

      if (editingId) {
        await api.editEntry(sectionCategory, sectionId, editingId, payload);
        showToast('Entry updated successfully!', 'success');
      } else {
        await api.addEntry(sectionCategory, sectionId, payload);
        showToast('New entry created successfully!', 'success');
        localStorage.removeItem(`draft_${sectionId}`);
      }

      closeModal();
      loadData(pagination.page);
    } catch (err: any) {
      showToast(err.message || 'Failed to save entry.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    try {
      await api.deleteEntry(sectionCategory, sectionId, deleteConfirmId);
      showToast('Entry deleted successfully.', 'success');
      setDeleteConfirmId(null);
      loadData(pagination.page);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete entry.', 'error');
    }
  };

  const handleSortToggle = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Group entries specifically for Root Words folders as requested:
  // "Entries are grouped by Root Word in collapsible folder-style accordion panels"
  const [expandedRoots, setExpandedRoots] = useState<Record<string, boolean>>({});
  
  const toggleRootExpand = (rootName: string) => {
    setExpandedRoots(prev => ({ ...prev, [rootName]: !prev[rootName] }));
  };

  const renderRootWordAccordion = () => {
    // Group all current data by root
    const grouped: Record<string, any[]> = {};
    for (const item of data) {
      const rootKey = item.root ? item.root.toLowerCase().trim() : 'others';
      if (!grouped[rootKey]) grouped[rootKey] = [];
      grouped[rootKey].push(item);
    }

    return (
      <div className="space-y-4">
        {Object.entries(grouped).map(([rootName, items]) => {
          const isExpanded = !!expandedRoots[rootName];
          return (
            <div key={rootName} className="bg-white border border-border rounded-3xl overflow-hidden shadow-sm">
              <div
                onClick={() => toggleRootExpand(rootName)}
                className="flex flex-wrap items-center justify-between gap-2 p-3.5 sm:p-4 bg-slate-50 cursor-pointer select-none hover:bg-slate-100/50 transition-all"
              >
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0"></span>
                  <span className="font-bold text-sm tracking-tight text-text-primary uppercase break-words">Root: {rootName}</span>
                  <span className="bg-primary/10 text-primary font-bold text-[10px] px-2 py-0.5 rounded-full shrink-0">
                    {items.length} {items.length === 1 ? 'word' : 'words'}
                  </span>
                </div>
                <div className="text-xs text-text-secondary font-semibold shrink-0">
                  {isExpanded ? 'Collapse' : 'Expand'} Folders
                </div>
              </div>

              {isExpanded && (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs border-t border-border">
                    <thead className="bg-slate-50/50 text-text-secondary font-bold border-b border-border select-none">
                      <tr>
                        <th className="p-4 w-12 text-center">#</th>
                        <th className="p-4">Derived Word</th>
                        <th className="p-4">Bengali Meaning</th>
                        <th className="p-4">Synonyms / Antonyms</th>
                        <th className="p-4">English Definition</th>
                        <th className="p-4">Example Sentence</th>
                        <th className="p-4 w-28 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((item, index) => (
                        <tr key={item.id} className="hover:bg-slate-50/30 transition-colors">
                          <td className="p-4 text-center font-mono text-text-secondary">{index + 1}</td>
                          <td className="p-4 font-bold text-text-primary">{item.word}</td>
                          <td className="p-4 text-slate-800 font-medium">{item.bangla_meaning}</td>
                          <td className="p-4">
                            <div className="space-y-1">
                              {item.synonyms && item.synonyms.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  <span className="text-[9px] font-mono font-bold bg-teal-50 text-teal-700 px-1 py-0.5 rounded">SYN</span>
                                  {item.synonyms.map((s: string, idx: number) => (
                                    <span key={idx} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">{s}</span>
                                  ))}
                                </div>
                              ) : null}
                              {item.antonyms && item.antonyms.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                  <span className="text-[9px] font-mono font-bold bg-rose-50 text-rose-700 px-1 py-0.5 rounded">ANT</span>
                                  {item.antonyms.map((a: string, idx: number) => (
                                    <span key={idx} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">{a}</span>
                                  ))}
                                </div>
                              ) : null}
                              {(!item.synonyms || item.synonyms.length === 0) && (!item.antonyms || item.antonyms.length === 0) && <span className="text-gray-400">—</span>}
                            </div>
                          </td>
                          <td className="p-4 text-text-secondary max-w-xs truncate" title={item.english_definition}>
                            {item.english_definition || '—'}
                          </td>
                          <td className="p-4 text-text-secondary max-w-sm truncate italic" title={item.example_sentence}>
                            {item.example_sentence || '—'}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => openEditForm(item)}
                                className="p-1.5 hover:bg-primary/10 text-text-secondary hover:text-primary rounded-lg transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(item.id)}
                                className="p-1.5 hover:bg-rose-50 text-text-secondary hover:text-rose-600 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
    <div className="flex-1 p-3 sm:p-4 md:p-5 space-y-4 max-w-6xl mx-auto w-full min-w-0 animate-fade-up">
      {/* Back & Heading Navbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="btn-pill bg-white hover:bg-slate-50 border border-border p-2 flex items-center justify-center text-text-secondary hover:text-text-primary shadow-2xs shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={`text-lg sm:text-xl font-extrabold tracking-tight text-text-primary break-words ${isBangla ? 'bengali-text' : ''}`}>
                {meta.title}
              </h2>
              <span className="bg-primary/10 text-primary font-bold text-[10px] px-2 py-0.5 rounded-full shrink-0">
                {pagination.total} entries
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">{meta.subtitle}</p>
          </div>
        </div>

        {/* Search & Add New Controllers */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 min-w-[160px] sm:w-56">
            <Search className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              ref={searchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search words... (Ctrl+K)"
              className="w-full bg-white border border-border pl-8 pr-3 py-1.5 rounded-full text-xs outline-none focus:border-primary transition-all shadow-2xs"
            />
          </div>

          <button
            onClick={openAddForm}
            className="btn-pill bg-primary hover:bg-primary-light text-white px-3.5 py-1.5 text-xs font-bold shadow-xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      {loading ? (
        <div className="h-48 flex flex-col items-center justify-center space-y-2 bg-white border border-border rounded-2xl shadow-2xs">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-text-secondary">Loading study ledger...</p>
        </div>
      ) : data.length === 0 ? (
        <div className="bg-white border border-border rounded-2xl p-8 text-center shadow-2xs flex flex-col items-center justify-center">
          <div className="w-12 h-12 bg-slate-50 text-slate-400 border border-slate-100 rounded-2xl flex items-center justify-center mb-3">
            <Inbox className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-text-primary">No entries found yet</h3>
          <p className="text-xs text-text-secondary max-w-sm mt-1 mb-4">
            {search ? 'No results matched your search term.' : 'This study list is empty. Add your first entry to populate the database ledger!'}
          </p>
          <button
            onClick={openAddForm}
            className="btn-pill bg-primary text-white hover:bg-primary-light px-4 py-2 text-xs font-bold shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add First Entry</span>
          </button>
        </div>
      ) : sectionId === 'root-words' ? (
        renderRootWordAccordion()
      ) : (
        <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="bg-slate-50 text-text-secondary font-bold border-b border-border select-none">
                <tr>
                  <th className="px-3 py-2.5 w-10 text-center">#</th>

                  {/* Section specific columns */}
                  {isWordStyleSection && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('word')}>
                        Word <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4">Bengali Meaning</th>
                      <th className="p-4">Synonyms / Antonyms</th>
                      <th className="p-4">English Definition</th>
                      <th className="p-4">Example Sentence</th>
                    </>
                  )}

                  {sectionId === 'one-word-sub' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('substitution')}>
                        Substitution <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4">Bengali Meaning</th>
                      <th className="p-4">English Definition</th>
                      <th className="p-4">Example Sentence</th>
                    </>
                  )}

                  {sectionId === 'phrases-idioms' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('phrase')}>
                        Phrase / Idiom <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4">Bengali Meaning</th>
                      <th className="p-4">English Definition</th>
                      <th className="p-4">Example Sentence</th>
                    </>
                  )}

                  {sectionId === 'numbers' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('singular')}>
                        Singular <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('plural')}>
                        Plural <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                    </>
                  )}

                  {sectionId === 'gender' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('masculine')}>
                        Masculine <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('feminine')}>
                        Feminine <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                    </>
                  )}

                  {/* Bangla columns */}
                  {sectionId === 'bakko-sankochan' && (
                    <>
                      <th className="p-4 text-right pr-6 font-bold">Clause</th>
                      <th className="p-4 font-bold">Word</th>
                    </>
                  )}

                  {sectionId === 'bagdhara' && (
                    <>
                      <th className="p-4 font-bold">Idiom</th>
                      <th className="p-4 font-bold">Meaning</th>
                    </>
                  )}

                  {sectionId === 'samartha-shabd' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary font-bold" onClick={() => handleSortToggle('root_word')}>
                        Root Word <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 font-bold">Synonyms</th>
                    </>
                  )}

                  {sectionId === 'biporit-shabd' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary font-bold" onClick={() => handleSortToggle('root_word')}>
                        Root Word <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 font-bold">Antonym</th>
                    </>
                  )}

                  {sectionId === 'poribhasha' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary" onClick={() => handleSortToggle('term')}>
                        Term <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 font-bold">Meaning</th>
                    </>
                  )}

                  {isPairStyleSection && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary font-bold" onClick={() => handleSortToggle('word')}>
                        Word <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 font-bold">Meaning</th>
                    </>
                  )}

                  {sectionId === 'shobdjor' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary font-bold" onClick={() => handleSortToggle('word')}>
                        Word <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 font-bold">Paired Word</th>
                    </>
                  )}

                  {sectionId === 'probad-probochon' && (
                    <>
                      <th className="p-4 cursor-pointer hover:text-text-primary font-bold" onClick={() => handleSortToggle('proverb')}>
                        Proverb <ArrowUpDown className="w-3 h-3 inline ml-1" />
                      </th>
                      <th className="p-4 font-bold">Meaning</th>
                    </>
                  )}

                  <th className="p-4 w-28 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {data.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50/40 transition-colors">
                    <td className="p-4 text-center font-mono text-text-secondary">
                      {index + 1 + (pagination.page - 1) * pagination.limit}
                    </td>

                    {isWordStyleSection && (
                      <>
                        <td className={`p-4 font-bold text-text-primary ${isBangla ? 'bengali-text' : ''}`}>{item.word}</td>
                        <td className="p-4 text-slate-800">{item.bangla_meaning}</td>
                        <td className="p-4">
                          <div className="space-y-1">
                            {item.synonyms && item.synonyms.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                <span className="text-[9px] font-mono font-bold bg-teal-50 text-teal-700 px-1 py-0.5 rounded">SYN</span>
                                {item.synonyms.map((s: string, idx: number) => (
                                  <span key={idx} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">{s}</span>
                                ))}
                              </div>
                            ) : null}
                            {item.antonyms && item.antonyms.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                <span className="text-[9px] font-mono font-bold bg-rose-50 text-rose-700 px-1 py-0.5 rounded">ANT</span>
                                {item.antonyms.map((a: string, idx: number) => (
                                  <span key={idx} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">{a}</span>
                                ))}
                              </div>
                            ) : null}
                            {(!item.synonyms || item.synonyms.length === 0) && (!item.antonyms || item.antonyms.length === 0) && <span className="text-gray-400">—</span>}
                          </div>
                        </td>
                        <td className="p-4 text-text-secondary max-w-xs truncate" title={item.english_definition}>{item.english_definition || '—'}</td>
                        <td className="p-4 text-text-secondary max-w-xs truncate italic" title={item.example_sentence}>{item.example_sentence || '—'}</td>
                      </>
                    )}

                    {sectionId === 'one-word-sub' && (
                      <>
                        <td className="p-4 font-bold text-text-primary">{item.substitution}</td>
                        <td className="p-4 text-slate-800">{item.bangla_meaning}</td>
                        <td className="p-4 text-text-secondary max-w-xs truncate" title={item.english_definition}>{item.english_definition}</td>
                        <td className="p-4 text-text-secondary max-w-xs truncate italic" title={item.example_sentence}>{item.example_sentence || '—'}</td>
                      </>
                    )}

                    {sectionId === 'phrases-idioms' && (
                      <>
                        <td className="p-4 font-bold text-text-primary">{item.phrase}</td>
                        <td className="p-4 text-slate-800">{item.bangla_meaning}</td>
                        <td className="p-4 text-text-secondary max-w-xs truncate" title={item.english_definition}>{item.english_definition || '—'}</td>
                        <td className="p-4 text-text-secondary max-w-xs truncate italic" title={item.example_sentence}>{item.example_sentence || '—'}</td>
                      </>
                    )}

                    {sectionId === 'numbers' && (
                      <>
                        <td className="p-4 font-bold text-text-primary">{item.singular}</td>
                        <td className="p-4 text-slate-800 font-bold">{item.plural}</td>
                      </>
                    )}

                    {sectionId === 'gender' && (
                      <>
                        <td className="p-4 font-bold text-text-primary">{item.masculine}</td>
                        <td className="p-4 text-slate-800 font-bold">{item.feminine}</td>
                      </>
                    )}

                    {sectionId === 'bakko-sankochan' && (
                      <>
                        <td className="p-4 text-right pr-6 text-text-secondary font-semibold bengali-text">{item.clause}</td>
                        <td className="p-4 font-bold text-primary bengali-text">{item.word}</td>
                      </>
                    )}

                    {sectionId === 'bagdhara' && (
                      <>
                        <td className="p-4 font-bold text-primary bengali-text">{item.phrase}</td>
                        <td className="p-4 text-slate-800 font-semibold bengali-text">{item.meaning}</td>
                      </>
                    )}

                    {sectionId === 'samartha-shabd' && (
                      <>
                        <td className="p-4 font-bold text-primary bengali-text">{item.root_word}</td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1.5 items-center">
                            {item.synonyms && item.synonyms.map((syn: string, i: number) => (
                              <span key={i} className="inline-block px-2.5 py-1 bg-secondary text-primary font-bold text-[10px] rounded-full hover:bg-primary/10 transition-colors bengali-text">
                                {syn}
                              </span>
                            ))}
                          </div>
                        </td>
                      </>
                    )}

                    {sectionId === 'biporit-shabd' && (
                      <>
                        <td className="p-4 font-bold text-text-primary bengali-text">{item.root_word}</td>
                        <td className="p-4">
                          <span className="inline-block font-bold text-rose-600 bg-rose-50/30 px-3 py-1 rounded-xl border border-rose-100/50 bengali-text">
                            {item.antonym}
                          </span>
                        </td>
                      </>
                    )}

                    {sectionId === 'poribhasha' && (
                      <>
                        <td className="p-4 font-bold text-text-primary">{item.term}</td>
                        <td className="p-4 text-slate-800 font-semibold bengali-text">{item.meaning}</td>
                      </>
                    )}

                    {isPairStyleSection && (
                      <>
                        <td className={`p-4 font-bold text-text-primary ${isBangla ? 'bengali-text' : ''}`}>{item.word}</td>
                        <td className={`p-4 text-slate-800 font-semibold ${isBangla ? 'bengali-text' : ''}`}>{item.meaning}</td>
                      </>
                    )}

                    {sectionId === 'shobdjor' && (
                      <>
                        <td className="p-4 font-bold text-text-primary bengali-text">{item.word}</td>
                        <td className="p-4">
                          <span className="inline-block font-bold text-primary bg-primary/5 px-3 py-1 rounded-xl border border-primary/10 bengali-text">
                            {item.paired_word}
                          </span>
                        </td>
                      </>
                    )}

                    {sectionId === 'probad-probochon' && (
                      <>
                        <td className="p-4 font-bold text-primary bengali-text">{item.proverb}</td>
                        <td className="p-4 text-slate-800 font-semibold bengali-text">{item.meaning}</td>
                      </>
                    )}

                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openEditForm(item)}
                          className="p-1.5 hover:bg-primary/10 text-text-secondary hover:text-primary rounded-lg transition-colors"
                          title="Edit this word entry"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(item.id)}
                          className="p-1.5 hover:bg-rose-50 text-text-secondary hover:text-rose-600 rounded-lg transition-colors"
                          title="Delete this entry from study bank"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Simple Table Pagination controls */}
          {pagination.pages > 1 && (
            <div className="p-4 border-t border-border bg-slate-50 flex items-center justify-between select-none">
              <span className="text-[11px] font-semibold text-text-secondary">
                Page <span className="font-bold text-text-primary">{pagination.page}</span> of <span className="font-bold text-text-primary">{pagination.pages}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => loadData(pagination.page - 1)}
                  className="btn-pill bg-white hover:bg-slate-50 border border-border p-2 text-xs font-bold disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => loadData(pagination.page + 1)}
                  className="btn-pill bg-white hover:bg-slate-50 border border-border p-2 text-xs font-bold disabled:opacity-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>

      {/* Dynamic Form Editor Modal (Autosaves to local storage) */}
      {showFormModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center z-[60] p-3 sm:p-4 pt-4 sm:pt-10 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-lg p-4 sm:p-6 shadow-2xl border border-slate-100 max-h-[90dvh] overflow-y-auto animate-fade-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-text-primary">
                {editingId ? 'Edit Entry' : 'Add New Entry'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {editingId ? (
                <div className="bg-blue-50 border border-blue-200/60 p-2.5 rounded-xl text-[11px] text-blue-800 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                  <span>
                    Existing entry data is loaded below. Modify any field and click update.
                  </span>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200/50 p-2.5 rounded-xl text-[10px] text-amber-800 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Draft automatically saves. Safely close without losing details.
                  </span>
                </div>
              )}

              {/* Dynamic Field Builder */}
              {sectionId === 'root-words' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Root Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.root || ''}
                      onChange={(e) => handleFormChange('root', e.target.value)}
                      placeholder="e.g. aud, port, bene"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Derived Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.word || ''}
                      onChange={(e) => handleFormChange('word', e.target.value)}
                      placeholder="e.g. audible"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Bengali Meaning*</label>
                    <input
                      type="text"
                      required
                      value={formData.bangla_meaning || ''}
                      onChange={(e) => handleFormChange('bangla_meaning', e.target.value)}
                      placeholder="e.g. Audible / Hearable"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block font-bold text-text-secondary uppercase">Synonyms</label>
                    {synonymInputs.map((syn, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={syn}
                          onChange={(e) => handleSynonymChange(index, e.target.value)}
                          placeholder={`Synonym #${index + 1}`}
                          className="flex-1 bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                        />
                        {synonymInputs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSynonymField(index)}
                            className="text-rose-500 hover:text-rose-700 transition-colors shrink-0"
                            title="Remove synonym field"
                          >
                            <MinusCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addSynonymField}
                      className="text-primary font-bold hover:text-primary-light flex items-center gap-1.5 pt-1 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>[+] Add More Synonyms</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    <label className="block font-bold text-text-secondary uppercase">Antonyms</label>
                    {antonymInputs.map((ant, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={ant}
                          onChange={(e) => handleAntonymChange(index, e.target.value)}
                          placeholder={`Antonym #${index + 1}`}
                          className="flex-1 bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                        />
                        {antonymInputs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAntonymField(index)}
                            className="text-rose-500 hover:text-rose-700 transition-colors shrink-0"
                            title="Remove antonym field"
                          >
                            <MinusCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addAntonymField}
                      className="text-primary font-bold hover:text-primary-light flex items-center gap-1.5 pt-1 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>[+] Add More Antonyms</span>
                    </button>
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">English Definition</label>
                    <textarea
                      value={formData.english_definition || ''}
                      onChange={(e) => handleFormChange('english_definition', e.target.value)}
                      placeholder="Enter dictionary definition..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Example Sentence</label>
                    <textarea
                      value={formData.example_sentence || ''}
                      onChange={(e) => handleFormChange('example_sentence', e.target.value)}
                      placeholder="Insert usage example..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {isWordStyleSection && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.word || ''}
                      onChange={(e) => handleFormChange('word', e.target.value)}
                      placeholder="e.g. Ephemeral"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Bengali Meaning*</label>
                    <input
                      type="text"
                      required
                      value={formData.bangla_meaning || ''}
                      onChange={(e) => handleFormChange('bangla_meaning', e.target.value)}
                      placeholder="e.g. Ephemeral / Transient"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block font-bold text-text-secondary uppercase">Synonyms</label>
                    {synonymInputs.map((syn, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={syn}
                          onChange={(e) => handleSynonymChange(index, e.target.value)}
                          placeholder={`Synonym #${index + 1}`}
                          className="flex-1 bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                        />
                        {synonymInputs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSynonymField(index)}
                            className="text-rose-500 hover:text-rose-700 transition-colors shrink-0"
                            title="Remove synonym field"
                          >
                            <MinusCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addSynonymField}
                      className="text-primary font-bold hover:text-primary-light flex items-center gap-1.5 pt-1 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>[+] Add More Synonyms</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    <label className="block font-bold text-text-secondary uppercase">Antonyms</label>
                    {antonymInputs.map((ant, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={ant}
                          onChange={(e) => handleAntonymChange(index, e.target.value)}
                          placeholder={`Antonym #${index + 1}`}
                          className="flex-1 bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                        />
                        {antonymInputs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAntonymField(index)}
                            className="text-rose-500 hover:text-rose-700 transition-colors shrink-0"
                            title="Remove antonym field"
                          >
                            <MinusCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addAntonymField}
                      className="text-primary font-bold hover:text-primary-light flex items-center gap-1.5 pt-1 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>[+] Add More Antonyms</span>
                    </button>
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">English Definition</label>
                    <textarea
                      value={formData.english_definition || ''}
                      onChange={(e) => handleFormChange('english_definition', e.target.value)}
                      placeholder="Enter dictionary definition..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Example Sentence</label>
                    <textarea
                      value={formData.example_sentence || ''}
                      onChange={(e) => handleFormChange('example_sentence', e.target.value)}
                      placeholder="Insert usage example..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'one-word-sub' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">One Word Substitution*</label>
                    <input
                      type="text"
                      required
                      value={formData.substitution || ''}
                      onChange={(e) => handleFormChange('substitution', e.target.value)}
                      placeholder="e.g. Optimist"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Bengali Meaning*</label>
                    <input
                      type="text"
                      required
                      value={formData.bangla_meaning || ''}
                      onChange={(e) => handleFormChange('bangla_meaning', e.target.value)}
                      placeholder="e.g. Optimistic"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">English Definition*</label>
                    <textarea
                      required
                      value={formData.english_definition || ''}
                      onChange={(e) => handleFormChange('english_definition', e.target.value)}
                      placeholder="Detailed descriptive clause..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Example Sentence</label>
                    <textarea
                      value={formData.example_sentence || ''}
                      onChange={(e) => handleFormChange('example_sentence', e.target.value)}
                      placeholder="Insert usage example..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'phrases-idioms' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Phrase / Idiom*</label>
                    <input
                      type="text"
                      required
                      value={formData.phrase || ''}
                      onChange={(e) => handleFormChange('phrase', e.target.value)}
                      placeholder="e.g. A bed of roses"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Bengali Meaning*</label>
                    <input
                      type="text"
                      required
                      value={formData.bangla_meaning || ''}
                      onChange={(e) => handleFormChange('bangla_meaning', e.target.value)}
                      placeholder="e.g. Pleasant and comfortable condition"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">English Definition</label>
                    <textarea
                      value={formData.english_definition || ''}
                      onChange={(e) => handleFormChange('english_definition', e.target.value)}
                      placeholder="Enter dictionary definition..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Example Sentence</label>
                    <textarea
                      value={formData.example_sentence || ''}
                      onChange={(e) => handleFormChange('example_sentence', e.target.value)}
                      placeholder="Insert usage example..."
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'numbers' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Singular Form*</label>
                    <input
                      type="text"
                      required
                      value={formData.singular || ''}
                      onChange={(e) => handleFormChange('singular', e.target.value)}
                      placeholder="e.g. Criterion"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Plural Form*</label>
                    <input
                      type="text"
                      required
                      value={formData.plural || ''}
                      onChange={(e) => handleFormChange('plural', e.target.value)}
                      placeholder="e.g. Criteria"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'gender' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Masculine Form*</label>
                    <input
                      type="text"
                      required
                      value={formData.masculine || ''}
                      onChange={(e) => handleFormChange('masculine', e.target.value)}
                      placeholder="e.g. Actor"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Feminine Form*</label>
                    <input
                      type="text"
                      required
                      value={formData.feminine || ''}
                      onChange={(e) => handleFormChange('feminine', e.target.value)}
                      placeholder="e.g. Actress"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {/* Bangla fields */}
              {sectionId === 'bakko-sankochan' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Clause*</label>
                    <textarea
                      required
                      value={formData.clause || ''}
                      onChange={(e) => handleFormChange('clause', e.target.value)}
                      placeholder="e.g. One who speaks the truth"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.word || ''}
                      onChange={(e) => handleFormChange('word', e.target.value)}
                      placeholder="e.g. Satyabadi"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'bagdhara' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Idiom*</label>
                    <input
                      type="text"
                      required
                      value={formData.phrase || ''}
                      onChange={(e) => handleFormChange('phrase', e.target.value)}
                      placeholder="e.g. Akash Kusum"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Meaning*</label>
                    <textarea
                      required
                      value={formData.meaning || ''}
                      onChange={(e) => handleFormChange('meaning', e.target.value)}
                      placeholder="e.g. Impossible daydream / fantasy"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'samartha-shabd' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Root Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.root_word || ''}
                      onChange={(e) => handleFormChange('root_word', e.target.value)}
                      placeholder="e.g. Jol (Water)"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block font-bold text-text-secondary mb-1 uppercase">Synonyms*</label>
                    {synonymInputs.map((syn, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          value={syn}
                          onChange={(e) => handleSynonymChange(index, e.target.value)}
                          placeholder={`Synonym #${index + 1}`}
                          className="flex-1 bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                        />
                        {synonymInputs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSynonymField(index)}
                            className="text-rose-500 hover:text-rose-700 transition-colors shrink-0"
                            title="Remove synonym field"
                          >
                            <MinusCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addSynonymField}
                      className="text-primary font-bold hover:text-primary-light flex items-center gap-1.5 pt-1.5 transition-colors"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>[+] Add More Synonyms</span>
                    </button>
                  </div>
                </>
              )}

              {sectionId === 'biporit-shabd' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Root Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.root_word || ''}
                      onChange={(e) => handleFormChange('root_word', e.target.value)}
                      placeholder="e.g. Srishti (Creation)"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Antonym*</label>
                    <input
                      type="text"
                      required
                      value={formData.antonym || ''}
                      onChange={(e) => handleFormChange('antonym', e.target.value)}
                      placeholder="e.g. Dhongsho (Destruction)"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'poribhasha' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">English Term*</label>
                    <input
                      type="text"
                      required
                      value={formData.term || ''}
                      onChange={(e) => handleFormChange('term', e.target.value)}
                      placeholder="e.g. File"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Meaning*</label>
                    <textarea
                      required
                      value={formData.meaning || ''}
                      onChange={(e) => handleFormChange('meaning', e.target.value)}
                      placeholder="e.g. Document / Official File"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {isPairStyleSection && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.word || ''}
                      onChange={(e) => handleFormChange('word', e.target.value)}
                      placeholder="e.g. Onil"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Meaning*</label>
                    <textarea
                      required
                      value={formData.meaning || ''}
                      onChange={(e) => handleFormChange('meaning', e.target.value)}
                      placeholder="e.g. Wind / Air"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'shobdjor' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.word || ''}
                      onChange={(e) => handleFormChange('word', e.target.value)}
                      placeholder="e.g. Ongsho (Share/Part)"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Paired Word*</label>
                    <input
                      type="text"
                      required
                      value={formData.paired_word || ''}
                      onChange={(e) => handleFormChange('paired_word', e.target.value)}
                      placeholder="e.g. Ongsho (Shoulder)"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                </>
              )}

              {sectionId === 'probad-probochon' && (
                <>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Proverb (প্রবাদ-প্রবচন)*</label>
                    <input
                      type="text"
                      required
                      value={formData.proverb || ''}
                      onChange={(e) => handleFormChange('proverb', e.target.value)}
                      placeholder="যেমন: অতি লোভে তাঁতি নষ্ট"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl outline-none focus:border-primary bengali-text"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-text-secondary mb-1.5 uppercase">Meaning (অর্থ)*</label>
                    <textarea
                      required
                      value={formData.meaning || ''}
                      onChange={(e) => handleFormChange('meaning', e.target.value)}
                      placeholder="যেমন: অতিরিক্ত লোভ করলে সবকিছু হারাতে হয়"
                      className="w-full bg-slate-50 border border-border px-3 py-2 rounded-xl h-16 outline-none focus:border-primary bengali-text"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  className="btn-pill bg-primary hover:bg-primary-light text-white flex-1 py-3 font-bold text-xs"
                >
                  {editingId ? 'Update Entry' : 'Save Entry'}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn-pill border border-slate-200 hover:bg-slate-50 text-slate-500 px-6 py-3 font-semibold text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl border border-slate-100 text-center animate-fade-up">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 border border-rose-100/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-text-primary">Confirm Deletion</h3>
            <p className="text-xs text-text-secondary mt-1 mb-5">
              Are you sure you want to delete this vocabulary entry? This action cannot be undone.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={handleDelete}
                className="btn-pill bg-rose-600 hover:bg-rose-700 text-white flex-1 py-2.5 text-xs font-bold"
              >
                Yes, Delete
              </button>
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="btn-pill border border-slate-200 hover:bg-slate-50 text-slate-500 flex-1 py-2.5 font-semibold text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
