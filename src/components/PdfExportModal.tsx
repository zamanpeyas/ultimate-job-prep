import React from 'react';
import { FileText, Printer, X } from 'lucide-react';
import peyasPortrait from '../assets/images/peyas_portrait_new_1783015892651.jpg';
import { BUILTIN_VOCAB_TOPICS } from '../data/defaultSeedData';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  exportingData: any;
}

export default function PdfExportModal({ isOpen, onClose, exportingData }: PdfExportModalProps) {
  if (!isOpen || !exportingData) return null;

  const examHistory = exportingData.examHistory || [];
  const sectionPerformance = exportingData.sectionPerformance || [];
  const studyProgressList: any[] = exportingData.studyProgress || [];

  // Helper to count subtopics and completed items recursively
  const countSubtopicsRecursive = (subtopics: any[]): { total: number; completed: number } => {
    let total = 0;
    let completed = 0;
    for (const st of subtopics) {
      if (st.subtopics && st.subtopics.length > 0) {
        const childStats = countSubtopicsRecursive(st.subtopics);
        total += childStats.total;
        completed += childStats.completed;
      } else {
        total += 1;
        if (st.completed) completed += 1;
      }
    }
    return { total, completed };
  };

  // Helper to format subtopics text breakdown recursively
  const formatSubtopicsTree = (subtopics: any[]): string => {
    return subtopics.map((st: any) => {
      const mark = st.completed ? '✓' : '○';
      if (st.subtopics && st.subtopics.length > 0) {
        return `${st.title} [${formatSubtopicsTree(st.subtopics)}]`;
      }
      return `${st.title} ${mark}`;
    }).join(' • ');
  };

  // Calculate study progress stats for each subject
  const subjectProgressStats = studyProgressList.map((subject: any) => {
    let totalTopics = 0;
    let completedTopics = 0;
    const books = subject.books || [];

    books.forEach((book: any) => {
      const topics = book.topics || [];
      topics.forEach((topic: any) => {
        const subtopics = topic.subtopics || [];
        if (subtopics.length > 0) {
          const stats = countSubtopicsRecursive(subtopics);
          totalTopics += stats.total;
          completedTopics += stats.completed;
        } else {
          totalTopics += 1;
          if (topic.completed) completedTopics += 1;
        }
      });
    });

    const percentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    return {
      id: subject.id,
      name: subject.name,
      bengaliName: subject.bengaliName,
      color: subject.color,
      totalBooks: books.length,
      totalTopics,
      completedTopics,
      percentage,
      books
    };
  });

  const totalSyllabusTopics = subjectProgressStats.reduce((sum: number, s: any) => sum + s.totalTopics, 0);
  const totalSyllabusCompleted = subjectProgressStats.reduce((sum: number, s: any) => sum + s.completedTopics, 0);
  const totalSyllabusBooks = subjectProgressStats.reduce((sum: number, s: any) => sum + s.totalBooks, 0);
  const overallSyllabusPercentage = totalSyllabusTopics > 0 
    ? Math.round((totalSyllabusCompleted / totalSyllabusTopics) * 100)
    : 0;

  const totalExams = examHistory.length;
  const accuracies = examHistory.map((h: any) => h.accuracy);
  const bestScore = totalExams > 0 ? Math.max(...accuracies) : 0;
  const lowestScore = totalExams > 0 ? Math.min(...accuracies) : 0;
  const averageAccuracy = totalExams > 0 ? accuracies.reduce((sum: number, val: number) => sum + val, 0) / totalExams : 0;
  const totalAttempted = examHistory.reduce((sum: number, h: any) => sum + h.total_questions, 0);
  const lastExamDate = totalExams > 0 ? new Date(examHistory[0].exam_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never';

  const toBanglaDigits = (value: number | string) =>
    String(value).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

  const hiddenTopics = new Set<string>(exportingData.hidden_vocab_topics || []);
  const topicOverrides: Record<string, string> =
    exportingData.vocab_topic_overrides && typeof exportingData.vocab_topic_overrides === 'object'
      ? exportingData.vocab_topic_overrides
      : {};
  const activeBuiltIns = BUILTIN_VOCAB_TOPICS
    .filter((t) => !hiddenTopics.has(t.id))
    .map((t) => ({
      ...t,
      label: topicOverrides[t.id] && String(topicOverrides[t.id]).trim()
        ? String(topicOverrides[t.id]).trim()
        : t.label
    }));
  const customTopics: any[] = exportingData.custom_vocab_topics || [];

  const englishTopics: any[] = [
    ...activeBuiltIns.filter((t) => !t.isBangla),
    ...customTopics.filter((t) => !t.isBangla).map((t) => ({ ...t, isCustom: true }))
  ];

  const banglaTopics: any[] = [
    ...activeBuiltIns.filter((t) => t.isBangla),
    ...customTopics.filter((t) => t.isBangla).map((t) => ({ ...t, isCustom: true }))
  ];

  const getTopicEntries = (topic: any): any[] => {
    if (topic.isCustom) {
      return exportingData.custom_vocab_entries?.[topic.id] || [];
    }
    return exportingData[topic.table] || [];
  };

  const getEnglishUnit = (topic: any) =>
    topic.isCustom || topic.id === 'numbers' || topic.id === 'gender' ? 'terms' : 'words';

  const renderTopicSection = (topic: any, serialNumber: number) => {
    const entries = getTopicEntries(topic);
    const isBang = Boolean(topic.isBangla);
    const sectionTitle = isBang
      ? `${toBanglaDigits(serialNumber)}. ${topic.label}`
      : `${serialNumber}. ${topic.label}`;

    if (topic.isCustom) {
      const isWord = topic.layout === 'word';
      return (
        <div key={topic.id} className="print-page-break-before p-4 md:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-2">
            <h2 className={`text-xl font-bold text-slate-900 ${isBang ? 'bengali-text' : 'font-serif'}`}>
              {sectionTitle}
            </h2>
            <p className={`text-[11px] text-slate-500 mt-0.5 ${isBang ? 'bengali-text' : 'font-mono'}`}>
              {isBang
                ? `কাস্টম বাংলা টপিক • মোট: ${toBanglaDigits(entries.length)}টি`
                : `Custom English Topic • Total: ${entries.length}`}
            </p>
          </div>
          {entries.length > 0 ? (
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[380px] print:min-w-0 text-left text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border border-slate-200">
                    <th className={`p-2 border border-slate-200 w-12 text-center ${isBang ? 'bengali-text' : ''}`}>{isBang ? 'ক্রম' : '#'}</th>
                    <th className={`p-2 border border-slate-200 ${isBang ? 'bengali-text' : ''}`}>{isBang ? 'শব্দ' : 'Word'}</th>
                    <th className={`p-2 border border-slate-200 ${isBang ? 'bengali-text' : ''}`}>{isBang ? 'অর্থ' : 'Meaning'}</th>
                    {isWord && (
                      <>
                        <th className={`p-2 border border-slate-200 ${isBang ? 'bengali-text' : ''}`}>{isBang ? 'সমার্থক / বিপরীত শব্দ' : 'Synonyms / Antonyms'}</th>
                        <th className={`p-2 border border-slate-200 ${isBang ? 'bengali-text' : ''}`}>{isBang ? 'উদাহরণ' : 'Example'}</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {entries.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2 border border-slate-200 text-center font-mono">{idx + 1}</td>
                      <td className={`p-2 border border-slate-200 font-bold text-slate-950 ${isBang ? 'bengali-text' : ''}`}>
                        {item.word}
                      </td>
                      <td className={`p-2 border border-slate-200 text-slate-800 ${isBang ? 'bengali-text' : ''}`}>
                        {item.bangla_meaning || item.meaning || '—'}
                      </td>
                      {isWord && (
                        <>
                          <td className={`p-2 border border-slate-200 text-slate-700 ${isBang ? 'bengali-text' : ''}`}>
                            {Array.isArray(item.synonyms) && item.synonyms.length > 0 ? `${isBang ? 'সমার্থক' : 'SYN'}: ${item.synonyms.join(', ')}` : ''}
                            {Array.isArray(item.antonyms) && item.antonyms.length > 0 ? ` ${item.synonyms?.length ? '| ' : ''}${isBang ? 'বিপরীত' : 'ANT'}: ${item.antonyms.join(', ')}` : ''}
                            {(!item.synonyms?.length && !item.antonyms?.length) ? '—' : ''}
                          </td>
                          <td className={`p-2 border border-slate-200 text-slate-700 italic ${isBang ? 'bengali-text' : ''}`}>
                            {item.example_sentence || '—'}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className={`text-xs text-slate-400 italic ${isBang ? 'bengali-text' : ''}`}>
              {isBang ? 'এই অংশে এখনো কোনো তথ্য যোগ করা হয়নি।' : 'No entries in this section yet.'}
            </p>
          )}
        </div>
      );
    }

    if (isBang) {
      const banglaMeta: Record<string, { col1: string; col2: string; val1: (i: any) => React.ReactNode; val2: (i: any) => React.ReactNode; plainCol1?: boolean; minWidth?: string }> = {
        'bakko-sankochan': { col1: 'বাক্যাংশ', col2: 'এক কথায় প্রকাশ', val1: (i) => i.clause, val2: (i) => i.word },
        bagdhara: { col1: 'বাগধারা', col2: 'অর্থ', val1: (i) => i.phrase, val2: (i) => i.meaning },
        'samartha-shabd': { col1: 'মূল শব্দ', col2: 'সমার্থক শব্দ', val1: (i) => i.root_word, val2: (i) => (Array.isArray(i.synonyms) ? i.synonyms.join(', ') : i.synonyms), minWidth: 'min-w-[400px]' },
        'biporit-shabd': { col1: 'মূল শব্দ', col2: 'বিপরীত শব্দ', val1: (i) => i.root_word, val2: (i) => i.antonym },
        poribhasha: { col1: 'ইংরেজি শব্দ', col2: 'বাংলা পরিভাষা', val1: (i) => i.term, val2: (i) => i.meaning, plainCol1: true },
        shobdartha: { col1: 'শব্দ', col2: 'অর্থ', val1: (i) => i.word, val2: (i) => i.meaning },
        shobdjor: { col1: 'শব্দ', col2: 'অর্থ', val1: (i) => i.word, val2: (i) => i.paired_word },
        'probad-probochon': { col1: 'প্রবাদ-প্রবচন', col2: 'অর্থ', val1: (i) => i.proverb, val2: (i) => i.meaning }
      };
      const cfg = banglaMeta[topic.id];
      if (!cfg) return null;

      return (
        <div key={topic.id} className="print-page-break-before p-4 md:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-2">
            <h2 className="text-xl font-bold text-slate-900 bengali-text">{sectionTitle}</h2>
            <p className="text-[11px] text-slate-500 mt-0.5 bengali-text">মোট: {toBanglaDigits(entries.length)}টি</p>
          </div>
          {entries.length > 0 ? (
            <div className="overflow-x-auto print:overflow-visible">
              <table className={`w-full ${cfg.minWidth || 'min-w-[380px]'} print:min-w-0 text-left text-[11px] border-collapse`}>
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border border-slate-200">
                    <th className="p-2 border border-slate-200 w-12 text-center bengali-text">ক্রম</th>
                    <th className="p-2 border border-slate-200 bengali-text">{cfg.col1}</th>
                    <th className="p-2 border border-slate-200 bengali-text">{cfg.col2}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {entries.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2 border border-slate-200 text-center font-mono">{idx + 1}</td>
                      <td className={`p-2 border border-slate-200 ${topic.id === 'bakko-sankochan' ? 'text-slate-800' : 'font-bold text-slate-950'} ${cfg.plainCol1 ? '' : 'bengali-text'}`}>
                        {cfg.val1(item)}
                      </td>
                      <td className={`p-2 border border-slate-200 ${topic.id === 'bakko-sankochan' ? 'font-bold text-slate-950' : 'text-slate-800'} bengali-text`}>
                        {cfg.val2(item)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic bengali-text">এই অংশে এখনো কোনো তথ্য যোগ করা হয়নি।</p>
          )}
        </div>
      );
    }

    if (topic.id === 'numbers' || topic.id === 'gender') {
      const isNumbers = topic.id === 'numbers';
      return (
        <div key={topic.id} className="print-page-break-before p-4 md:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-2">
            <h2 className="text-xl font-bold text-slate-900 font-serif">{sectionTitle}</h2>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">Total terms: {entries.length}</p>
          </div>
          {entries.length > 0 ? (
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[360px] print:min-w-0 text-left text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border border-slate-200">
                    <th className="p-2 border border-slate-200 w-12 text-center">#</th>
                    <th className="p-2 border border-slate-200">{isNumbers ? 'Singular' : 'Masculine'}</th>
                    <th className="p-2 border border-slate-200">{isNumbers ? 'Plural' : 'Feminine'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {entries.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2 border border-slate-200 text-center font-mono">{idx + 1}</td>
                      <td className="p-2 border border-slate-200 font-bold text-slate-950">{isNumbers ? item.singular : item.masculine}</td>
                      <td className="p-2 border border-slate-200 text-slate-700">{isNumbers ? item.plural : item.feminine}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No entries in this section yet.</p>
          )}
        </div>
      );
    }

    if (topic.id === 'one-word-sub' || topic.id === 'phrases-idioms') {
      const isOws = topic.id === 'one-word-sub';
      return (
        <div key={topic.id} className="print-page-break-before p-4 md:p-8 space-y-6">
          <div className="border-b border-slate-200 pb-2">
            <h2 className="text-xl font-bold text-slate-900 font-serif">{sectionTitle}</h2>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">Total words: {entries.length}</p>
          </div>
          {entries.length > 0 ? (
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[460px] print:min-w-0 text-left text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border border-slate-200">
                    <th className="p-2 border border-slate-200 w-12 text-center">#</th>
                    <th className="p-2 border border-slate-200">{isOws ? 'Substitution' : 'Phrase / Idiom'}</th>
                    <th className="p-2 border border-slate-200">Bengali Meaning</th>
                    <th className="p-2 border border-slate-200">Definition & Examples</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {entries.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2 border border-slate-200 text-center font-mono">{idx + 1}</td>
                      <td className="p-2 border border-slate-200 font-bold text-slate-950">{isOws ? item.substitution : item.phrase}</td>
                      <td className="p-2 border border-slate-200 bengali-text">{item.bangla_meaning}</td>
                      <td className="p-2 border border-slate-200 text-slate-600">
                        {item.english_definition && <p className="mb-1">{item.english_definition}</p>}
                        {item.example_sentence && <p className="italic text-slate-500">Ex: {item.example_sentence}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No entries in this section yet.</p>
          )}
        </div>
      );
    }

    const isRootWords = topic.id === 'root-words';
    return (
      <div key={topic.id} className="print-page-break-before p-4 md:p-8 space-y-6">
        <div className="border-b border-slate-200 pb-2">
          <h2 className="text-xl font-bold text-slate-900 font-serif">{sectionTitle}</h2>
          <p className="text-[11px] text-slate-500 font-mono mt-0.5">Total words: {entries.length}</p>
        </div>
        {entries.length > 0 ? (
          <div className="overflow-x-auto print:overflow-visible">
            <table className={`w-full ${isRootWords ? 'min-w-[560px]' : 'min-w-[540px]'} print:min-w-0 text-left text-[11px] border-collapse`}>
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold border border-slate-200">
                  <th className="p-2 border border-slate-200 w-12 text-center">#</th>
                  <th className="p-2 border border-slate-200">Word</th>
                  {isRootWords && <th className="p-2 border border-slate-200">Root</th>}
                  <th className="p-2 border border-slate-200">Bengali Meaning</th>
                  <th className="p-2 border border-slate-200">Synonyms / Antonyms</th>
                  <th className="p-2 border border-slate-200">Definition & Examples</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {entries.map((item: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-2 border border-slate-200 text-center font-mono">{idx + 1}</td>
                    <td className="p-2 border border-slate-200 font-bold text-slate-950">{item.word}</td>
                    {isRootWords && (
                      <td className="p-2 border border-slate-200 font-mono text-primary font-bold uppercase">{item.root || '—'}</td>
                    )}
                    <td className="p-2 border border-slate-200 bengali-text">{item.bangla_meaning}</td>
                    <td className="p-2 border border-slate-200 font-medium space-y-1">
                      {item.synonyms && item.synonyms.length > 0 && (
                        <div>
                          <span className="font-bold text-[9px] text-emerald-700 bg-emerald-50 px-1 rounded mr-1">SYN</span>
                          <span>{item.synonyms.join(', ')}</span>
                        </div>
                      )}
                      {item.antonyms && item.antonyms.length > 0 && (
                        <div>
                          <span className="font-bold text-[9px] text-rose-700 bg-rose-50 px-1 rounded mr-1">ANT</span>
                          <span>{item.antonyms.join(', ')}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-2 border border-slate-200 text-slate-600">
                      {item.english_definition && <p className="mb-1">{item.english_definition}</p>}
                      {item.example_sentence && <p className="italic text-slate-500">Ex: {item.example_sentence}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">No entries in this section yet.</p>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex flex-col print:p-0 print:bg-transparent print:backdrop-blur-none print:static print:z-0">
      {/* Non-printable Top Bar */}
      <div className="bg-slate-800 text-white p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-md print:hidden shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-primary-light animate-pulse shrink-0" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold truncate">PDF Study Guide Generator</h3>
            <p className="text-[11px] text-slate-300 font-medium truncate">English & Bengali Vocabulary Study Guide (All Topics Export)</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 self-end sm:self-auto shrink-0">
          <button
            onClick={() => window.print()}
            className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-md shadow-emerald-900/20 hover:scale-105 active:scale-95"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Print / Save as PDF</span>
          </button>
          <button
            onClick={onClose}
            className="p-2 sm:p-2.5 bg-slate-700 hover:bg-slate-600 rounded-full text-slate-300 hover:text-white transition-all cursor-pointer hover:rotate-90 duration-200"
            aria-label="Close"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* Guide notice (Non-printable) */}
      <div className="bg-amber-50 border-b border-amber-200 text-amber-950 px-3 sm:px-6 py-2 text-xs text-center flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 print:hidden font-semibold">
        <span className="bg-amber-200 text-amber-900 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0">Pro Tip</span>
        <span>To download as PDF, click "Print / Save as PDF" and select "Save as PDF" as the destination.</span>
      </div>

      {/* Printable Area & Document Scroll Container */}
      <div className="flex-1 overflow-y-auto bg-slate-100 p-2.5 sm:p-4 md:p-12 print:p-0 print:bg-transparent print:overflow-visible">
        <div 
          id="print-area" 
          className="max-w-4xl mx-auto bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-16 shadow-lg border border-slate-200 print:shadow-none print:border-none print:p-0 print:max-w-none print:bg-white"
        >
          {/* Cover Page */}
          <div className="min-h-[29cm] print:min-h-[26.5cm] flex flex-col justify-between p-2 sm:p-4 md:p-8 text-center print:p-4 print:my-0">
            <div className="my-auto space-y-8 sm:space-y-12">
              <div className="space-y-4">
                <span className="inline-block px-4 py-1 bg-primary/10 text-primary font-extrabold text-xs uppercase tracking-widest rounded-full">
                  Comprehensive Vocabulary Study Guide
                </span>
                <h1 className="text-3xl sm:text-4xl md:text-6xl font-serif font-black tracking-tight text-slate-900 leading-tight">
                  Ultimate Job Prep
                </h1>
                <p className="text-slate-500 text-xs md:text-sm max-w-lg mx-auto leading-relaxed uppercase tracking-widest font-bold">
                  English & Bangla Complete Study Ledger
                </p>
              </div>

              {/* Profile Card */}
              <div className="bg-slate-50 border border-slate-100 rounded-3xl p-5 sm:p-6 md:p-8 max-w-md mx-auto space-y-6 shadow-sm print:bg-slate-50/60 print:border-slate-100/80">
                <div className="flex justify-center">
                  <div className="w-28 h-28 md:w-36 md:h-36 rounded-full overflow-hidden border-4 border-primary/20 shadow-md">
                    <img 
                      src={peyasPortrait} 
                      alt="Kamruzzaman Peyas" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-none">
                    Kamruzzaman Peyas
                  </h2>
                  <p className="text-primary font-bold text-sm md:text-base tracking-wide uppercase">
                    BSc. in Textile Engineering
                  </p>
                </div>
                <div className="border-t border-slate-200/60 pt-4">
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    This study ledger contains all English & Bangla vocabulary, grammar rules, root words, phrases, idioms, synonyms/antonyms, and translation datasets curated and mastered for academic and competitive career exams.
                  </p>
                </div>
              </div>
            </div>

            {/* Document metadata footer */}
            <div className="border-t border-slate-100 pt-6 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
              <span>Date Generated: {new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span>Ultimate Job Prep Platform</span>
            </div>
          </div>

          {/* Table of Contents / Index Summary (Page 2) */}
          <div className="min-h-[29cm] print:min-h-[26.5cm] p-4 md:p-8 space-y-8 print-page-break-before print:p-4 flex flex-col justify-between">
            <div className="space-y-6">
              <h2 className="text-2xl font-serif font-black text-slate-900 border-b border-slate-200 pb-3">
                Table of Contents & Summary
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* English Summary */}
                <div className="space-y-3 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-primary border-b border-primary/10 pb-1.5">
                    English Sections
                  </h3>
                  <div className="space-y-2.5 text-xs text-slate-700 font-medium">
                    {englishTopics.map((topic, idx) => (
                      <div key={topic.id} className="flex justify-between items-center">
                        <span>{idx + 1}. {topic.label}</span>
                        <span className="font-mono text-slate-500">
                          {getTopicEntries(topic).length} {getEnglishUnit(topic)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bangla Summary */}
                <div className="space-y-3 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
                  <h3 className="text-xs font-bold tracking-wider text-teal-700 border-b border-teal-100 pb-1.5 bengali-text">
                    বাংলা অংশ
                  </h3>
                  <div className="space-y-2.5 text-xs text-slate-700 font-medium bengali-text">
                    {banglaTopics.map((topic, idx) => (
                      <div key={topic.id} className="flex justify-between items-center">
                        <span>{toBanglaDigits(idx + 1)}. {topic.label}</span>
                        <span className="text-slate-500">
                          {toBanglaDigits(getTopicEntries(topic).length)}টি
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Study Progress 6 Subjects Summary */}
              {subjectProgressStats.length > 0 && (
                <div className="space-y-3 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-indigo-100 pb-2 gap-1">
                    <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-800 flex items-center gap-2">
                      <span>Study Progress Summary (6 Core Subjects Progress)</span>
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-mono">Total Syllabus Completion:</span>
                      <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-indigo-600 text-white shadow-2xs">
                        {overallSyllabusPercentage}% Done
                      </span>
                    </div>
                  </div>

                  {/* Overall Completion Progress Bar */}
                  <div className="bg-white p-3 rounded-xl border border-indigo-100 shadow-2xs space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800">
                        Total Syllabus Completion Rate
                      </span>
                      <span className="font-mono font-black text-sm text-indigo-700">
                        {overallSyllabusPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200">
                      <div 
                        className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                        style={{ width: `${overallSyllabusPercentage}%` }}
                      ></div>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 text-[10px] text-slate-500 font-mono">
                      <span>Total Completed: <strong className="text-emerald-700">{totalSyllabusCompleted}</strong> / {totalSyllabusTopics} Topics</span>
                      <span>{totalSyllabusBooks} Books across 6 Subjects</span>
                    </div>
                  </div>

                  {/* 6 Subject Mini Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
                    {subjectProgressStats.map((sub: any) => (
                      <div key={sub.id} className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs space-y-1.5">
                        <div className="flex justify-between items-center text-xs gap-2">
                          <span className="font-bold text-slate-800 bengali-text truncate">{sub.bengaliName}</span>
                          <span className="font-mono font-black text-xs text-primary shrink-0">{sub.percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${sub.percentage}%` }}></div>
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                          <span>{sub.completedTopics}/{sub.totalTopics} topics</span>
                          <span>{sub.totalBooks} books</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="border-t border-slate-100 pt-6 text-[11px] text-slate-400 font-mono flex flex-wrap justify-between gap-2">
              <span>Ultimate Job Prep Study Ledger</span>
              <span>Page 2</span>
            </div>
          </div>

          {/* Tables Section by Section (Exact Dashboard Order: All English then All Bangla) */}
          {englishTopics.map((topic, idx) => renderTopicSection(topic, idx + 1))}
          {banglaTopics.map((topic, idx) => renderTopicSection(topic, idx + 1))}

          {/* Progress Analytics section in PDF */}
          <div className="print-page-break-before p-4 md:p-8 space-y-8">
            <div className="border-b border-slate-200 pb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-slate-900 font-serif">Progress Analytics & Study Telemetry</h2>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">Evaluation of learning speed, exam performance, and category proficiency</p>
              </div>
              <span className="font-mono text-[9px] text-emerald-700 font-bold uppercase bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
                Active Streak: {exportingData.streak || 1} Days
              </span>
            </div>

            {/* Progress Analytics Summary block */}
            <div className="bg-emerald-50/40 border border-emerald-100 rounded-2xl p-4 sm:p-5 space-y-3 print:bg-emerald-50/40">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-800 border-b border-emerald-100 pb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span>Progress Analytics Summary</span>
                <span className="font-mono text-[10px] text-emerald-600 font-bold uppercase bg-emerald-100/50 px-1.5 py-0.5 rounded">Active telemetry</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[11px] font-medium text-slate-700">
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 block uppercase tracking-wider">Total MCQ Exams</span>
                  <span className="text-sm font-black text-slate-900 font-mono">{totalExams} Tests</span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 block uppercase tracking-wider">Average Accuracy</span>
                  <span className="text-sm font-black text-emerald-600 font-mono">{Math.round(averageAccuracy)}%</span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 block uppercase tracking-wider">Best Score Achieved</span>
                  <span className="text-sm font-black text-indigo-600 font-mono">{Math.round(bestScore)}%</span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[9px] text-slate-500 block uppercase tracking-wider">Questions Solved</span>
                  <span className="text-sm font-black text-slate-800 font-mono">{totalAttempted} Qs</span>
                </div>
              </div>
            </div>

            {/* Metric boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-2xl shadow-sm text-center">
                <span className="text-[9px] font-bold text-slate-500 uppercase">🏆 Best Score</span>
                <span className="block text-xl font-black text-emerald-600 mt-1 font-mono">{Math.round(bestScore)}%</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-2xl shadow-sm text-center">
                <span className="text-[9px] font-bold text-slate-500 uppercase">📉 Lowest Score</span>
                <span className="block text-xl font-black text-rose-500 mt-1 font-mono">{Math.round(lowestScore)}%</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-2xl shadow-sm text-center">
                <span className="text-[9px] font-bold text-slate-500 uppercase">📊 Avg Accuracy</span>
                <span className="block text-xl font-black text-primary mt-1 font-mono">{Math.round(averageAccuracy)}%</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-2xl shadow-sm text-center">
                <span className="text-[9px] font-bold text-slate-500 uppercase">🔢 Qs Attempted</span>
                <span className="block text-xl font-black text-indigo-700 mt-1 font-mono">{totalAttempted}</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-2xl shadow-sm text-center">
                <span className="text-[9px] font-bold text-slate-500 uppercase">📆 Total Exams</span>
                <span className="block text-xl font-black text-slate-800 mt-1 font-mono">{totalExams}</span>
              </div>
              <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-2xl shadow-sm text-center">
                <span className="text-[9px] font-bold text-slate-500 uppercase">📅 Last Exam</span>
                <span className="block text-[11px] font-bold text-amber-600 mt-2 font-mono truncate">{lastExamDate}</span>
              </div>
            </div>

            {/* Category proficiency */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800 border-l-2 border-primary pl-2">
                Section-wise Proficiency Breakdown
              </h3>
              {sectionPerformance.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sectionPerformance.filter((p: any) => p.total_questions > 0).map((p: any, idx: number) => {
                    const percentage = Math.round(p.accuracy);
                    let barColor = 'bg-rose-500';
                    let textColor = 'text-rose-700';
                    let bgColor = 'bg-rose-50/50';
                    if (percentage >= 80) {
                      barColor = 'bg-emerald-500';
                      textColor = 'text-emerald-700';
                      bgColor = 'bg-emerald-50/50';
                    } else if (percentage >= 50) {
                      barColor = 'bg-amber-500';
                      textColor = 'text-amber-700';
                      bgColor = 'bg-amber-50/50';
                    }
                    return (
                      <div key={idx} className="bg-slate-50/60 border border-slate-200/50 p-3.5 rounded-2xl flex flex-col justify-between space-y-2">
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wide truncate">{p.displayName}</span>
                          <span className={`font-mono font-black text-xs px-2 py-0.5 rounded-md shrink-0 ${textColor} ${bgColor}`}>
                            {percentage}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200/70 h-2 rounded-full overflow-hidden">
                          <div className={`h-full ${barColor} rounded-full`} style={{ width: `${percentage}%` }}></div>
                        </div>
                        <span className="text-[9px] text-slate-500 font-mono">
                          Attempted: {p.total_questions} questions ({p.correct_count} correct, {p.wrong_count} wrong)
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
                  No exam analytics registered. Complete multiple-choice tests to populate section-wise reports here.
                </p>
              )}
            </div>

            {/* Exam history list */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800 border-l-2 border-primary pl-2">
                Exam History Logbook
              </h3>
              {examHistory.length > 0 ? (
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full min-w-[600px] print:min-w-0 text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-bold border border-slate-200">
                        <th className="p-2 border border-slate-200 w-12 text-center">#</th>
                        <th className="p-2 border border-slate-200">Date & Time</th>
                        <th className="p-2 border border-slate-200">Topics Attempted</th>
                        <th className="p-2 border border-slate-200 text-center">Questions</th>
                        <th className="p-2 border border-slate-200 text-center text-emerald-700">Correct</th>
                        <th className="p-2 border border-slate-200 text-center text-rose-700">Wrong</th>
                        <th className="p-2 border border-slate-200 text-center text-slate-500">Skipped</th>
                        <th className="p-2 border border-slate-200 text-right">Accuracy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {examHistory.slice(0, 15).map((exam: any, idx: number) => {
                        const dateStr = new Date(exam.exam_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                        return (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-2 border border-slate-200 text-center font-mono">{idx + 1}</td>
                            <td className="p-2 border border-slate-200 font-mono font-bold text-slate-700 whitespace-nowrap">{dateStr}</td>
                            <td className="p-2 border border-slate-200">
                              <div className="flex flex-wrap gap-1">
                                {exam.sections_used.map((sec: string, i: number) => (
                                  <span key={i} className="inline-block px-1 rounded bg-slate-100 text-[8px] font-bold text-slate-500 uppercase">
                                    {sec.replace(/-/g, ' ')}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="p-2 border border-slate-200 text-center font-mono">{exam.total_questions}</td>
                            <td className="p-2 border border-slate-200 text-center font-mono text-emerald-600 font-bold">{exam.correct_count}</td>
                            <td className="p-2 border border-slate-200 text-center font-mono text-rose-600 font-bold">{exam.wrong_count}</td>
                            <td className="p-2 border border-slate-200 text-center font-mono text-slate-400">{exam.skipped_count}</td>
                            <td className="p-2 border border-slate-200 text-right font-bold text-primary font-mono">{Math.round(exam.accuracy)}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200">
                  No exam logs found in database. Take tests in exam mode to generate history metrics.
                </p>
              )}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* STUDY PROGRESS REPORT: 6 SUBJECTS COMPREHENSIVE SYLLABUS & MASTERY LEDGER */}
          {/* ========================================================================= */}
          {subjectProgressStats.length > 0 && (
            <div className="print-page-break-before p-4 md:p-8 space-y-8">
              <div className="border-b border-slate-200 pb-3 flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-800 text-[10px] font-bold uppercase tracking-wider rounded-full mb-1">
                    Syllabus & Preparation Tracking
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-serif">
                    Study Progress Report (Complete 6 Subjects Preparation Report)
                  </h2>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    Detailed breakdown of books, chapters, and topic completion status across all 6 core subjects.
                  </p>
                </div>
                <div className="bg-indigo-50 border border-indigo-200 px-3 sm:px-4 py-2 rounded-2xl flex items-center justify-between md:justify-start gap-3 shrink-0">
                  <div className="md:text-right">
                    <p className="text-[9px] font-mono text-indigo-700 font-bold uppercase">Total Syllabus Completion</p>
                    <p className="text-xs font-bold text-slate-700">{totalSyllabusCompleted}/{totalSyllabusTopics} Topics Done</p>
                  </div>
                  <div className="text-xl sm:text-2xl font-black font-mono text-indigo-800 bg-white px-3 py-1 rounded-xl shadow-2xs border border-indigo-100">
                    {overallSyllabusPercentage}%
                  </div>
                </div>
              </div>

              {/* Total Syllabus Completion Master Banner */}
              <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-4 sm:p-5 rounded-2xl shadow-sm space-y-3 print:bg-slate-900">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono text-indigo-300 font-bold uppercase tracking-wider block">
                      Overall Preparation Metric
                    </span>
                    <h3 className="text-base font-bold">
                      Total Syllabus Completion Progress
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-indigo-200 font-mono">Mastery:</span>
                    <span className="text-xl font-mono font-black text-amber-300">
                      {overallSyllabusPercentage}%
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden p-0.5 border border-indigo-400/30">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-300"
                    style={{ width: `${overallSyllabusPercentage}%` }}
                  ></div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center font-mono text-[10px]">
                  <div className="bg-white/10 rounded-lg p-1.5 border border-white/10">
                    <span className="text-indigo-200 block text-[9px]">Completed Topics</span>
                    <strong className="text-xs text-emerald-300">{totalSyllabusCompleted}</strong> / {totalSyllabusTopics}
                  </div>
                  <div className="bg-white/10 rounded-lg p-1.5 border border-white/10">
                    <span className="text-indigo-200 block text-[9px]">Remaining Topics</span>
                    <strong className="text-xs text-amber-300">{totalSyllabusTopics - totalSyllabusCompleted}</strong>
                  </div>
                  <div className="bg-white/10 rounded-lg p-1.5 border border-white/10">
                    <span className="text-indigo-200 block text-[9px]">Core Subjects</span>
                    <strong className="text-xs text-white">6 Subjects</strong>
                  </div>
                  <div className="bg-white/10 rounded-lg p-1.5 border border-white/10">
                    <span className="text-indigo-200 block text-[9px]">Reference Books</span>
                    <strong className="text-xs text-white">{totalSyllabusBooks} Books</strong>
                  </div>
                </div>
              </div>

              {/* 6 Subject Progress Scorecards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {subjectProgressStats.map((sub: any) => (
                  <div key={sub.id} className="bg-slate-50/70 border border-slate-200 p-4 rounded-2xl space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono block truncate">
                          {sub.name}
                        </span>
                        <h4 className="text-sm font-black text-slate-800 bengali-text truncate">
                          {sub.bengaliName}
                        </h4>
                      </div>
                      <span className="font-mono font-black text-sm px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 shrink-0">
                        {sub.percentage}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${sub.percentage}%` }}></div>
                    </div>

                    <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-1">
                      <span>Completed: <strong className="text-emerald-700">{sub.completedTopics}</strong> / {sub.totalTopics}</span>
                      <span>{sub.totalBooks} Books</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Subject by Subject Detailed Topic Ledger */}
              <div className="space-y-6">
                {subjectProgressStats.map((sub: any) => (
                  <div key={sub.id} className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                    <div className="bg-slate-100/90 px-4 py-2.5 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0"></span>
                        <h3 className="text-xs font-bold text-slate-900 bengali-text truncate">
                          {sub.bengaliName} ({sub.name})
                        </h3>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-mono shrink-0">
                        <span className="text-slate-600 font-bold">{sub.completedTopics}/{sub.totalTopics} Topics Completed</span>
                        <span className="px-2 py-0.5 bg-white border border-slate-200 rounded-md font-black text-primary">
                          {sub.percentage}% Done
                        </span>
                      </div>
                    </div>

                    <div className="p-3 space-y-4">
                      {sub.books && sub.books.length > 0 ? (
                        sub.books.map((book: any, bIdx: number) => (
                          <div key={bIdx} className="space-y-2">
                            <h4 className="text-[11px] font-bold text-slate-700 font-mono uppercase tracking-wider bg-slate-50 px-2.5 py-1 rounded border border-slate-200/60 break-words">
                              📚 {book.title}
                            </h4>
                            <div className="overflow-x-auto print:overflow-visible">
                              <table className="w-full min-w-[520px] print:min-w-0 text-left text-[10px] border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                                    <th className="p-1.5 w-10 text-center font-mono">#</th>
                                    <th className="p-1.5">Topic / Chapter</th>
                                    <th className="p-1.5">Sub-topics Breakdown</th>
                                    <th className="p-1.5 w-24 text-center">Status</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {book.topics && book.topics.map((topic: any, tIdx: number) => {
                                    const subtopics = topic.subtopics || [];
                                    const { total: tCount, completed: cCount } = countSubtopicsRecursive(subtopics);
                                    const isFullyCompleted = subtopics.length > 0
                                      ? tCount > 0 && cCount === tCount
                                      : topic.completed;

                                    return (
                                      <tr key={tIdx} className="hover:bg-slate-50/50">
                                        <td className="p-1.5 text-center font-mono text-slate-400">{tIdx + 1}</td>
                                        <td className="p-1.5 font-semibold text-slate-800 bengali-text">
                                          {topic.title}
                                        </td>
                                        <td className="p-1.5 text-slate-600">
                                          {subtopics.length > 0 ? (
                                            <div className="space-y-0.5">
                                              <span className="font-mono text-[9px] text-slate-500 font-bold">
                                                ({cCount}/{tCount} done):
                                              </span>{' '}
                                              <span className="text-[9px] bengali-text">
                                                {formatSubtopicsTree(subtopics)}
                                              </span>
                                            </div>
                                          ) : (
                                            <span className="text-slate-400 italic">Direct chapter</span>
                                          )}
                                        </td>
                                        <td className="p-1.5 text-center">
                                          {isFullyCompleted ? (
                                            <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[9px]">
                                              ✓ Completed
                                            </span>
                                          ) : cCount > 0 ? (
                                            <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[9px]">
                                              ⏳ In Progress
                                            </span>
                                          ) : (
                                            <span className="inline-block px-2 py-0.5 rounded bg-slate-50 text-slate-500 border border-slate-200 text-[9px]">
                                              Pending
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400 italic p-2">No books found for this subject.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* End of Guide Message */}
          <div className="print-page-break-before p-16 text-center space-y-4">
            <div className="text-3xl font-black text-primary">End of Vocabulary & Study Progress Guide</div>
            <p className="text-slate-500 text-xs max-w-sm mx-auto leading-relaxed">
              Curated and generated dynamically on the Ultimate Job Prep application platform. All rights reserved.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
