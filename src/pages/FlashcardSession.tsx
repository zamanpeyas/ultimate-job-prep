import React, { useEffect, useState } from 'react';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Sparkles,
  Award,
  BookOpen,
  Volume2,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import api from '../api';
import { VOCAB_TOPICS_UPDATED_EVENT } from '../data/defaultSeedData';
import { VocabTopicMeta } from '../types';

interface FlashcardSessionProps {
  onBack: () => void;
  showToast: (message: string, type: 'success' | 'error' | 'warning') => void;
}

interface Flashcard {
  id: number;
  section: string;
  front: string;
  backHtml: React.ReactNode;
  known?: boolean;
}

export default function FlashcardSession({ onBack, showToast }: FlashcardSessionProps) {
  // Session Configuration State
  const [step, setStep] = useState<'setup' | 'session' | 'summary'>('setup');
  const [availableCounts, setAvailableCounts] = useState<Record<string, number>>({});
  const [selectedSections, setSelectedSections] = useState<Record<string, boolean>>({});
  const [cardCount, setCardCount] = useState(30);
  const [order, setOrder] = useState<'sequential' | 'shuffle'>('shuffle');

  // Active Session State
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [unknownCount, setUnknownCount] = useState(0);

  const [topics, setTopics] = useState<VocabTopicMeta[]>([]);

  const sectionsConfig = topics.map(t => ({
    id: t.id,
    label: t.isBangla ? `বাংলা: ${t.label}` : `English: ${t.label}`,
    isBangla: t.isBangla,
    isCustom: t.isCustom,
    layout: t.layout
  }));

  // Fetch topics & counts to display on setup
  const fetchCounts = async () => {
    try {
      const [topicList, overview] = await Promise.all([
        api.getVocabTopics(),
        api.getSectionsOverview()
      ]);
      setTopics(topicList);
      const counts: Record<string, number> = {};
      const defaults: Record<string, boolean> = {};
      for (const item of overview) {
        counts[item.section] = item.count;
        defaults[item.section] = item.count > 0;
      }
      setAvailableCounts(counts);
      setSelectedSections(defaults);
    } catch (e) {
      showToast('Failed to load sections metadata.', 'error');
    }
  };

  useEffect(() => {
    fetchCounts();
    const handler = () => fetchCounts();
    window.addEventListener(VOCAB_TOPICS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(VOCAB_TOPICS_UPDATED_EVENT, handler);
  }, []);

  const totalSelectedEntries = Object.entries(selectedSections)
    .filter(([_, checked]) => checked)
    .reduce((sum, [sec, _]) => sum + (availableCounts[sec] || 0), 0);

  // Set cardCount limits properly
  useEffect(() => {
    if (totalSelectedEntries > 0 && cardCount > totalSelectedEntries) {
      setCardCount(Math.min(totalSelectedEntries, 30));
    }
  }, [selectedSections, availableCounts]);

  // Construct Cards & Launch
  const startSession = async () => {
    const activeSections = Object.entries(selectedSections)
      .filter(([_, checked]) => checked)
      .map(([sec, _]) => sec);

    if (activeSections.length === 0) {
      showToast('Please select at least one section to start.', 'warning');
      return;
    }

    try {
      const generatedCards: Flashcard[] = [];

      // Fetch all entries from the active sections
      for (const section of activeSections) {
        const topicMeta = topics.find(t => t.id === section);
        const isBang = topicMeta ? topicMeta.isBangla : ['bakko-sankochan', 'bagdhara', 'samartha-shabd', 'biporit-shabd', 'poribhasha', 'shobdartha', 'shobdjor', 'probad-probochon'].includes(section);
        const fetchLimit = Math.max(200, availableCounts[section] || 200);
        const res = await api.getSectionData<any>(isBang ? 'bangla' : 'english', section, { limit: fetchLimit });
        
        for (const item of res.data) {
          let front = '';
          let backHtml: React.ReactNode = null;

          if (topicMeta?.isCustom && topicMeta.layout === 'word') {
            front = item.word;
            backHtml = (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Meaning</span>
                  <p className={`text-xl font-bold text-slate-800 ${isBang ? 'bengali-text' : ''}`}>{item.bangla_meaning || item.meaning}</p>
                </div>
                {item.english_definition && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Definition</span>
                    <p className="text-xs text-text-secondary mt-0.5">{item.english_definition}</p>
                  </div>
                )}
                {item.example_sentence && (
                  <div className="p-3 bg-secondary/30 rounded-xl border border-secondary/50">
                    <span className="text-[10px] uppercase font-bold text-primary block mb-0.5">Example</span>
                    <p className="text-xs italic text-text-primary">"{item.example_sentence}"</p>
                  </div>
                )}
              </div>
            );
            generatedCards.push({ id: item.id, section, front, backHtml });
            continue;
          }

          if (topicMeta?.isCustom && topicMeta.layout === 'pair') {
            front = item.word;
            backHtml = (
              <div className="space-y-2 py-4">
                <span className="text-xs text-text-secondary uppercase tracking-wider block mb-1">Meaning</span>
                <p className={`text-lg font-bold text-slate-800 ${isBang ? 'bengali-text' : ''}`}>{item.meaning || item.bangla_meaning}</p>
              </div>
            );
            generatedCards.push({ id: item.id, section, front, backHtml });
            continue;
          }

          switch (section) {
            case 'general-words':
            case 'word-smart-1':
            case 'word-smart-2':
            case 'bank-vocab':
            case 'news-vocab':
              front = item.word;
              backHtml = (
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Bengali Meaning</span>
                    <p className="text-xl font-bold text-slate-800">{item.bangla_meaning}</p>
                  </div>
                  {item.english_definition && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Definition</span>
                      <p className="text-xs text-text-secondary mt-0.5">{item.english_definition}</p>
                    </div>
                  )}
                  {item.example_sentence && (
                    <div className="p-3 bg-secondary/30 rounded-xl border border-secondary/50">
                      <span className="text-[10px] uppercase font-bold text-primary block mb-0.5">Example</span>
                      <p className="text-xs italic text-text-primary">"{item.example_sentence}"</p>
                    </div>
                  )}
                </div>
              );
              break;

            case 'root-words':
              front = item.word;
              backHtml = (
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Root</span>
                      <p className="text-sm font-bold text-primary uppercase">{item.root}</p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Meaning</span>
                      <p className="text-sm font-bold text-slate-800">{item.bangla_meaning}</p>
                    </div>
                  </div>
                  {item.english_definition && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">Definition</span>
                      <p className="text-xs text-text-secondary mt-0.5">{item.english_definition}</p>
                    </div>
                  )}
                  {item.example_sentence && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[10px] uppercase font-bold text-text-secondary block mb-0.5">Example</span>
                      <p className="text-xs italic text-text-primary">"{item.example_sentence}"</p>
                    </div>
                  )}
                </div>
              );
              break;

            case 'one-word-sub':
              front = item.english_definition;
              backHtml = (
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Substitution</span>
                    <p className="text-2xl font-extrabold text-primary">{item.substitution}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Bengali Meaning</span>
                    <p className="text-sm font-bold text-slate-800">{item.bangla_meaning}</p>
                  </div>
                  {item.example_sentence && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-xs italic text-text-secondary">"{item.example_sentence}"</p>
                    </div>
                  )}
                </div>
              );
              break;

            case 'phrases-idioms':
              front = item.phrase;
              backHtml = (
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Bengali Meaning</span>
                    <p className="text-lg font-bold text-slate-800">{item.bangla_meaning}</p>
                  </div>
                  {item.english_definition && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">English Definition</span>
                      <p className="text-xs text-text-secondary">{item.english_definition}</p>
                    </div>
                  )}
                  {item.example_sentence && (
                    <p className="text-xs italic text-text-secondary bg-slate-50 p-2.5 rounded-xl border border-slate-100">"{item.example_sentence}"</p>
                  )}
                </div>
              );
              break;

            case 'numbers':
              front = item.singular;
              backHtml = (
                <div className="space-y-2 text-center py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-widest block mb-2">Plural Form</span>
                  <p className="text-3xl font-black text-primary">{item.plural}</p>
                </div>
              );
              break;

            case 'gender':
              front = item.masculine;
              backHtml = (
                <div className="space-y-2 text-center py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-widest block mb-2">Feminine Form</span>
                  <p className="text-3xl font-black text-primary">{item.feminine}</p>
                </div>
              );
              break;

            // Bangla Accordions
            case 'bakko-sankochan':
              front = item.clause;
              backHtml = (
                <div className="space-y-2 text-center py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block mb-2">Contracted Word (One Word)</span>
                  <p className="text-3xl font-bold text-primary bengali-text">{item.word}</p>
                </div>
              );
              break;

            case 'bagdhara':
              front = item.phrase;
              backHtml = (
                <div className="space-y-2 py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block mb-1">Idiom Meaning</span>
                  <p className="text-xl font-bold text-slate-800 bengali-text">{item.meaning}</p>
                </div>
              );
              break;

            case 'samartha-shabd':
              front = item.root_word;
              backHtml = (
                <div className="space-y-3">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block">Synonyms</span>
                  <div className="flex flex-wrap gap-2 pt-1.5">
                    {item.synonyms && item.synonyms.map((syn: string, i: number) => (
                      <span key={i} className="inline-block px-3 py-1.5 bg-secondary text-primary font-bold text-xs rounded-full bengali-text">
                        {syn}
                      </span>
                    ))}
                  </div>
                </div>
              );
              break;

            case 'biporit-shabd':
              front = item.root_word;
              backHtml = (
                <div className="space-y-2 text-center py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block mb-2">Antonym</span>
                  <p className="text-3xl font-extrabold text-rose-600 bg-rose-50 px-6 py-2 rounded-2xl w-fit mx-auto border border-rose-100 bengali-text">{item.antonym}</p>
                </div>
              );
              break;

            case 'poribhasha':
              front = item.term;
              backHtml = (
                <div className="space-y-2 py-4 text-center">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block mb-2">Bengali Terminology</span>
                  <p className="text-2xl font-bold text-slate-800 bengali-text">{item.meaning}</p>
                </div>
              );
              break;

            case 'shobdartha':
              front = item.word;
              backHtml = (
                <div className="space-y-2 py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block mb-1">Word Meaning</span>
                  <p className="text-lg font-bold text-slate-800 bengali-text">{item.meaning}</p>
                </div>
              );
              break;

            case 'shobdjor':
              front = item.word;
              backHtml = (
                <div className="space-y-2 text-center py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block mb-2 bengali-text">অর্থ (Meaning)</span>
                  <p className="text-2xl font-bold text-primary bengali-text">{item.paired_word}</p>
                </div>
              );
              break;

            case 'probad-probochon':
              front = item.proverb;
              backHtml = (
                <div className="space-y-2 py-4">
                  <span className="text-xs text-text-secondary uppercase tracking-wider block mb-1">Proverb Meaning</span>
                  <p className="text-xl font-bold text-slate-800 bengali-text">{item.meaning}</p>
                </div>
              );
              break;
          }

          generatedCards.push({ id: item.id, section, front, backHtml });
        }
      }

      if (generatedCards.length === 0) {
        showToast('The selected sections do not contain any words.', 'warning');
        return;
      }

      // Handle card order logic (Sequential vs Random Shuffle)
      let finalDeck = [...generatedCards];
      if (order === 'shuffle') {
        finalDeck.sort(() => 0.5 - Math.random());
      } else {
        finalDeck.sort((a, b) => b.id - a.id);
      }

      // Trim deck to requested slider count
      finalDeck = finalDeck.slice(0, cardCount);

      setCards(finalDeck);
      setCurrentIndex(0);
      setIsFlipped(false);
      setKnownCount(0);
      setUnknownCount(0);
      setStep('session');
    } catch (e) {
      showToast('Error assembling flashcards.', 'error');
    }
  };

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(currentIndex + 1);
      }, 150);
    } else {
      setStep('summary');
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsFlipped(false);
      setTimeout(() => {
        setCurrentIndex(currentIndex - 1);
      }, 150);
    }
  };

  const markKnown = () => {
    if (cards[currentIndex].known === undefined) {
      setKnownCount(knownCount + 1);
    } else if (cards[currentIndex].known === false) {
      setKnownCount(knownCount + 1);
      setUnknownCount(unknownCount - 1);
    }
    cards[currentIndex].known = true;
    handleNext();
  };

  const markUnknown = () => {
    if (cards[currentIndex].known === undefined) {
      setUnknownCount(unknownCount + 1);
    } else if (cards[currentIndex].known === true) {
      setUnknownCount(unknownCount + 1);
      setKnownCount(knownCount - 1);
    }
    cards[currentIndex].known = false;
    handleNext();
  };

  const handleToggleSection = (section: string) => {
    setSelectedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleToggleAll = (type: 'all' | 'none') => {
    const updated: Record<string, boolean> = {};
    for (const sec of sectionsConfig) {
      updated[sec.id] = type === 'all' && (availableCounts[sec.id] || 0) > 0;
    }
    setSelectedSections(updated);
  };

  // Launch Retry with only unknown cards (highly robust studying)
  const retryUnknownsOnly = () => {
    const unknowns = cards.filter(c => c.known === false);
    if (unknowns.length === 0) {
      showToast('You answered everything correctly! Resetting full deck instead.', 'success');
      startSession();
      return;
    }

    // Reset status on unknowns
    const resetDeck = unknowns.map(c => ({ ...c, known: undefined }));
    setCards(resetDeck);
    setCurrentIndex(0);
    setIsFlipped(false);
    setKnownCount(0);
    setUnknownCount(0);
    setStep('session');
  };

  return (
    <div className="flex-1 p-3 sm:p-4 max-w-4xl mx-auto w-full min-w-0 flex flex-col justify-center animate-fade-up">
      {/* 1. Setup Configuration Screen */}
      {step === 'setup' && (
        <div className="bg-white border border-border p-3.5 sm:p-4 rounded-xl shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5 border-b border-border pb-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Brain className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-serif font-black tracking-tight">Flashcard Deck Builder</h2>
              <p className="text-[11px] text-text-secondary">Choose your sections and quantity to begin offline session</p>
            </div>
          </div>

          {/* Section Selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary">Step 1 — Select Study Sections</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleAll('all')}
                  className="text-[10px] font-bold text-primary hover:underline"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => handleToggleAll('none')}
                  className="text-[10px] font-bold text-text-secondary hover:underline"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto p-1.5 bg-slate-50 rounded-xl border border-slate-100">
              {sectionsConfig.map((sec) => {
                const count = availableCounts[sec.id] || 0;
                const isSelected = !!selectedSections[sec.id];
                return (
                  <label
                    key={sec.id}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border cursor-pointer select-none transition-all ${
                      isSelected
                        ? 'bg-primary/5 border-primary/25 text-primary font-semibold'
                        : 'bg-white border-slate-200 text-text-secondary hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={count === 0}
                        onChange={() => handleToggleSection(sec.id)}
                        className="rounded border-slate-300 text-primary focus:ring-primary accent-primary"
                      />
                      <span className={`text-[11px] truncate ${sec.isBangla ? 'bengali-text' : ''}`}>{sec.label}</span>
                    </div>
                    <span className="text-[9.5px] font-mono px-1.5 py-0.2 rounded-full bg-slate-100 text-text-secondary font-bold shrink-0">
                      {count}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Quantity Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary">Step 2 — Selected Card Size</label>
              <span className="bg-primary/10 text-primary font-mono font-bold text-[11px] px-2 py-0.5 rounded-full">
                {cardCount} Cards
              </span>
            </div>

            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 flex items-center gap-2.5 sm:gap-3">
              <span className="text-[10px] font-mono font-bold text-text-secondary shrink-0">Min: 5</span>
              <input
                type="range"
                min="5"
                max={Math.max(totalSelectedEntries, 5)}
                step="5"
                disabled={totalSelectedEntries === 0}
                value={cardCount}
                onChange={(e) => setCardCount(parseInt(e.target.value))}
                className="flex-1 min-w-0 accent-primary h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
              <span className="text-[10px] font-mono font-bold text-text-secondary shrink-0">
                Max: {totalSelectedEntries}
              </span>
            </div>
          </div>

          {/* Ordering Mode */}
          <div className="space-y-1.5">
            <h3 className="text-[10.5px] font-bold uppercase tracking-wider text-text-secondary">Step 3 — Card Sequence</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrder('sequential')}
                className={`btn-pill py-2 text-xs font-bold border transition-all ${
                  order === 'sequential'
                    ? 'bg-primary text-white border-primary shadow-sm shadow-primary/15'
                    : 'bg-white text-text-secondary border-slate-200 hover:bg-slate-50'
                }`}
              >
                Sequential (A → Z)
              </button>
              <button
                type="button"
                onClick={() => setOrder('shuffle')}
                className={`btn-pill py-2 text-xs font-bold border transition-all ${
                  order === 'shuffle'
                    ? 'bg-primary text-white border-primary shadow-sm shadow-primary/15'
                    : 'bg-white text-text-secondary border-slate-200 hover:bg-slate-50'
                }`}
              >
                Random/Shuffle Deck
              </button>
            </div>
          </div>

          {/* Footer controls */}
          <div className="pt-2.5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 border-t border-slate-100">
            <button
              onClick={startSession}
              disabled={totalSelectedEntries === 0}
              className="btn-pill bg-primary hover:bg-primary-light text-white font-bold text-xs flex-1 py-2.5 shadow-sm shadow-primary/15 disabled:opacity-50 justify-center"
            >
              Start Flashcard Session ({cardCount} Cards)
            </button>
            <button
              onClick={onBack}
              className="btn-pill border border-slate-200 hover:bg-slate-50 text-slate-500 font-bold text-xs px-5 py-2 sm:py-2.5 justify-center"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {/* 2. Active Card Loop Session */}
      {step === 'session' && cards.length > 0 && (
        <div className="space-y-3 flex flex-col justify-center my-auto min-h-[340px] sm:min-h-[400px]">
          {/* Header Progress panel */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
            <span className="font-semibold">
              Card Progress: <span className="font-bold text-text-primary">{currentIndex + 1}</span> of <span className="font-bold text-text-primary">{cards.length}</span>
            </span>
            <span className="font-mono bg-slate-100 px-2 py-0.5 rounded-full font-bold text-[10px]">
              {cards[currentIndex].section.replace(/-/g, ' ').toUpperCase()}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden shadow-inner">
            <div
              className="bg-primary h-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
            ></div>
          </div>

          {/* Responsive 3D Flip Card Container */}
          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="flashcard-perspective h-60 sm:h-68 w-full cursor-pointer select-none"
          >
            <div className={`flashcard-inner relative w-full h-full rounded-2xl border border-border bg-white shadow-sm transition-transform duration-500 ${isFlipped ? 'flashcard-flipped' : ''}`}>
              
              {/* FRONT CARD */}
              <div className="flashcard-front absolute inset-0 p-3.5 sm:p-5 flex flex-col justify-between rounded-2xl bg-white overflow-y-auto">
                <span className="text-[10px] font-bold text-primary/70 uppercase tracking-widest block">FRONT SIDE</span>
                
                <div className="text-center my-auto px-2 py-1.5">
                  <p className="text-xl sm:text-3xl md:text-4xl font-serif font-black tracking-tight text-text-primary leading-tight break-words">
                    {cards[currentIndex].front}
                  </p>
                </div>

                <div className="text-center">
                  <span className="text-[10px] text-text-secondary/70 font-semibold uppercase">
                    Click to flip 3D card ↕
                  </span>
                </div>
              </div>

              {/* BACK CARD */}
              <div className="flashcard-back absolute inset-0 p-3.5 sm:p-5 flex flex-col justify-between rounded-2xl bg-slate-50 border border-slate-200/50 overflow-y-auto">
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest block">BACK SIDE</span>

                <div className="my-auto px-1 sm:px-2 py-2 break-words">
                  {cards[currentIndex].backHtml}
                </div>

                <div className="text-center border-t border-slate-200/50 pt-2">
                  <span className="text-[10px] text-text-secondary/70 font-semibold uppercase">
                    Click card to view front ↕
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* Known/Unknown micro-marking controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={markUnknown}
              className="btn-pill bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/50 font-bold text-xs py-2.5 justify-center"
            >
              ✗ Unknown (Incorrect)
            </button>
            <button
              onClick={markKnown}
              className="btn-pill bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/50 font-bold text-xs py-2.5 justify-center"
            >
              ✓ Known (Correct)
            </button>
          </div>

          {/* Secondary Controls row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
            <div className="flex gap-2">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="btn-pill bg-white hover:bg-slate-100 border border-border px-3 py-1.5 disabled:opacity-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <button
                onClick={handleNext}
                className="btn-pill bg-white hover:bg-slate-100 border border-border px-3 py-1.5"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => setStep('setup')}
              className="btn-pill bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5"
            >
              ✕ End Session
            </button>
          </div>
        </div>
      )}

      {/* 3. Summary Session End Screen */}
      {step === 'summary' && (
        <div className="bg-white border border-border p-4 sm:p-5 rounded-2xl shadow-sm text-center space-y-3.5">
          <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto">
            <Award className="w-6 h-6" />
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-text-primary tracking-tight">Session Completed! 🎉</h2>
            <p className="text-[11px] text-text-secondary mt-0.5">Excellent study repetition! Here are your performance outcomes:</p>
          </div>

          <div className="grid grid-cols-3 gap-2 max-w-md mx-auto">
            <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
              <span className="block text-xl font-black text-text-primary tabular-nums">{cards.length}</span>
              <span className="text-[9.5px] text-text-secondary/90 font-bold uppercase">Total</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-100/50 p-2.5 rounded-xl">
              <span className="block text-xl font-black text-emerald-600 tabular-nums">{knownCount}</span>
              <span className="text-[9.5px] text-emerald-700/90 font-bold uppercase">Known</span>
            </div>
            <div className="bg-rose-50 border border-rose-100/50 p-2.5 rounded-xl">
              <span className="block text-xl font-black text-rose-600 tabular-nums">{unknownCount}</span>
              <span className="text-[9.5px] text-rose-700/90 font-bold uppercase">Unknown</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 justify-center pt-1.5">
            <button
              onClick={retryUnknownsOnly}
              disabled={unknownCount === 0}
              className="btn-pill bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5 px-4 shadow-sm shadow-rose-600/15 disabled:opacity-50 justify-center"
            >
              <RefreshCw className="w-3.5 h-3.5 inline mr-1" />
              <span>Retry Unknown Only</span>
            </button>

            <button
              onClick={startSession}
              className="btn-pill bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2.5 px-4 justify-center"
            >
              Restart Deck
            </button>

            <button
              onClick={() => setStep('setup')}
              className="btn-pill border border-slate-200 hover:bg-slate-50 text-slate-500 font-semibold text-xs py-2.5 px-4 justify-center"
            >
              Build New Deck
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
