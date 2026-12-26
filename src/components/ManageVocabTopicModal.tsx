import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, FolderPlus, Edit2, BookOpen, AlignLeft } from 'lucide-react';
import { CustomTopicLayout, VocabTopicMeta } from '../types';
import api from '../api';

interface EditingTopicTarget {
  id: string;
  label: string;
  isBangla: boolean;
}

interface ManageVocabTopicModalProps {
  isOpen: boolean;
  initialIsBangla?: boolean;
  editingTopic?: EditingTopicTarget | null;
  onClose: () => void;
  onCreated?: (topic: VocabTopicMeta) => void;
  onUpdated?: (topic: VocabTopicMeta) => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
}

export default function ManageVocabTopicModal({
  isOpen,
  initialIsBangla = false,
  editingTopic = null,
  onClose,
  onCreated,
  onUpdated,
  showToast
}: ManageVocabTopicModalProps) {
  const isEditing = Boolean(editingTopic);
  const [label, setLabel] = useState('');
  const [isBangla, setIsBangla] = useState(initialIsBangla);
  const [layout, setLayout] = useState<CustomTopicLayout>(initialIsBangla ? 'pair' : 'word');
  const [subtitle, setSubtitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (editingTopic) {
        setLabel(editingTopic.label);
        setIsBangla(editingTopic.isBangla);
        setSubtitle('');
      } else {
        setLabel('');
        setIsBangla(initialIsBangla);
        setLayout(initialIsBangla ? 'pair' : 'word');
        setSubtitle('');
      }
      setError('');
      setSubmitting(false);
    }
  }, [isOpen, initialIsBangla, editingTopic]);

  if (!isOpen) return null;

  const handleLanguageChange = (bangla: boolean) => {
    setIsBangla(bangla);
    setLayout(bangla ? 'pair' : 'word');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError(isBangla ? 'অনুগ্রহ করে টপিকের নাম লিখুন।' : 'Please enter a topic name.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      if (isEditing && editingTopic) {
        const updated = await api.renameVocabTopic(editingTopic.id, trimmed);
        showToast(
          isBangla
            ? `টপিকের নাম পরিবর্তন করে "${updated.label}" করা হয়েছে!`
            : `Topic renamed to "${updated.label}"!`,
          'success'
        );
        onUpdated?.(updated);
        onClose();
      } else {
        const created = await api.addCustomVocabTopic({
          label: trimmed,
          isBangla,
          layout,
          subtitle: subtitle.trim() || undefined
        });
        showToast(
          isBangla ? `নতুন টপিক "${created.label}" যুক্ত হয়েছে!` : `Topic "${created.label}" added!`,
          'success'
        );
        onCreated?.(created);
        onClose();
      }
    } catch (err: any) {
      const msg = err?.message || (isEditing ? 'Failed to rename topic.' : 'Failed to add topic.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-4 pt-12 sm:pt-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#131E19] border border-border rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-secondary/40 dark:bg-[#192721]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              {isEditing ? <Edit2 className="w-4 h-4" /> : <FolderPlus className="w-4 h-4" />}
            </div>
            <div>
              <h3 className={`text-sm font-bold text-text-primary leading-tight ${isEditing && isBangla ? 'bengali-text' : ''}`}>
                {isEditing
                  ? (isBangla ? 'টপিকের নাম পরিবর্তন করুন' : 'Rename Vocabulary Topic')
                  : 'Add Vocabulary Topic'}
              </h3>
              <p className={`text-[11px] text-text-secondary ${isEditing && isBangla ? 'bengali-text' : ''}`}>
                {isEditing
                  ? (isBangla ? 'ভোকাবুলারি ভল্টের এই টপিকের নতুন নাম দিন' : 'Update the display name for this topic')
                  : 'Create a custom English or Bangla section'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-secondary hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-text-primary transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Topic Name */}
          <div>
            <label className={`block text-xs font-semibold text-text-primary mb-1.5 ${isEditing && isBangla ? 'bengali-text' : ''}`}>
              {isEditing && isBangla ? 'টপিকের নাম' : 'Topic Name'} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (error) setError('');
              }}
              placeholder={isBangla ? 'যেমন: সন্ধি, সমাস, বানান শুদ্ধি...' : 'e.g., GRE High Freq, Phrasal Verbs...'}
              className={`w-full px-3.5 py-2.5 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 text-text-primary placeholder:text-text-secondary/60 ${isBangla ? 'bengali-text' : ''}`}
            />
          </div>

          {!isEditing && (
            <>
              {/* Language Selector */}
              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1.5">Category / Language</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange(false)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      !isBangla
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'bg-background border-border text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    English Vocab
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange(true)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer bengali-text ${
                      isBangla
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'bg-background border-border text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    Bangla Vocab (বাংলা)
                  </button>
                </div>
              </div>

              {/* Entry Format Selector */}
              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1.5">Card Format</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLayout('word')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      layout === 'word'
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'bg-background border-border text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Word Card</span>
                    </div>
                    <p className="text-[10px] opacity-80 mt-0.5 leading-snug">
                      Word, meaning, synonyms, antonyms & example
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLayout('pair')}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      layout === 'pair'
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'bg-background border-border text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <AlignLeft className="w-3.5 h-3.5 shrink-0" />
                      <span>Simple Pair</span>
                    </div>
                    <p className="text-[10px] opacity-80 mt-0.5 leading-snug">
                      Term / Word & Meaning (2-field quick list)
                    </p>
                  </button>
                </div>
              </div>

              {/* Optional Subtitle */}
              <div>
                <label className="block text-xs font-semibold text-text-primary mb-1.5">
                  Short Description <span className="text-text-secondary font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder={isBangla ? 'যেমন: গুরুত্বপূর্ণ বাংলা ব্যাকরণ নোট' : 'e.g., Personal notes from newspaper editorials'}
                  className={`w-full px-3.5 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-text-primary placeholder:text-text-secondary/60 ${isBangla ? 'bengali-text' : ''}`}
                />
              </div>
            </>
          )}

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs text-rose-600 dark:text-rose-300 font-medium">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${isEditing && isBangla ? 'bengali-text' : ''}`}
            >
              {isEditing && isBangla ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting || !label.trim()}
              className={`btn-pill bg-primary hover:bg-primary-light text-white px-5 py-2 text-xs font-semibold shadow-sm disabled:opacity-50 cursor-pointer ${isEditing && isBangla ? 'bengali-text' : ''}`}
            >
              {submitting
                ? (isEditing ? (isBangla ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : 'Adding...')
                : (isEditing ? (isBangla ? 'সংরক্ষণ করুন' : 'Save Name') : 'Add Topic')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
