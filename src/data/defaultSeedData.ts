import {
  RootWord,
  GeneralWord,
  OneWordSubstitution,
  PhraseIdiom,
  NumberForm,
  GenderForm,
  BakkoSankochan,
  Bagdhara,
  SamarthaShabd,
  BiporitShabd,
  Poribhasha,
  Shobdartha,
  Shobdjor,
  ProbadProbochon,
  ExamHistory,
  MistakeBankEntry,
  SubjectProgress,
  StudyResource,
  DailyTarget,
  ExamSyllabus,
  VocabTopicMeta
} from '../types';
import { DEFAULT_SYLLABUSES } from './defaultSyllabuses';

export const VOCAB_TOPICS_UPDATED_EVENT = 'vocab-topics-updated';

export interface DatabaseSchema {
  root_words: RootWord[];
  general_words: GeneralWord[];
  word_smart_1: GeneralWord[];
  word_smart_2: GeneralWord[];
  bank_vocab: GeneralWord[];
  news_vocab: GeneralWord[];
  one_word_substitution: OneWordSubstitution[];
  phrases_idioms: PhraseIdiom[];
  numbers: NumberForm[];
  gender: GenderForm[];
  bakko_sankochan: BakkoSankochan[];
  bagdhara: Bagdhara[];
  samartha_shabd: SamarthaShabd[];
  biporit_shabd: BiporitShabd[];
  poribhasha: Poribhasha[];
  shobdartha: Shobdartha[];
  shobdjor: Shobdjor[];
  probad_probochon: ProbadProbochon[];
  custom_vocab_topics: VocabTopicMeta[];
  custom_vocab_entries: Record<string, any[]>;
  hidden_vocab_topics: string[];
  vocab_topic_overrides?: Record<string, string>;
  exam_history: ExamHistory[];
  mistake_bank: MistakeBankEntry[];
  study_progress: SubjectProgress[];
  study_resources: StudyResource[];
  daily_checkins: string[];
  daily_targets: DailyTarget[];
  syllabuses: ExamSyllabus[];
}

export type VocabTableName =
  | 'root_words'
  | 'general_words'
  | 'word_smart_1'
  | 'word_smart_2'
  | 'bank_vocab'
  | 'news_vocab'
  | 'one_word_substitution'
  | 'phrases_idioms'
  | 'numbers'
  | 'gender'
  | 'bakko_sankochan'
  | 'bagdhara'
  | 'samartha_shabd'
  | 'biporit_shabd'
  | 'poribhasha'
  | 'shobdartha'
  | 'shobdjor'
  | 'probad_probochon';

export const ROUTE_TABLE_MAP: Record<string, VocabTableName> = {
  'root-words': 'root_words',
  'general-words': 'general_words',
  'word-smart-1': 'word_smart_1',
  'word-smart-2': 'word_smart_2',
  'bank-vocab': 'bank_vocab',
  'news-vocab': 'news_vocab',
  'one-word-sub': 'one_word_substitution',
  'phrases-idioms': 'phrases_idioms',
  'numbers': 'numbers',
  'gender': 'gender',
  'bakko-sankochan': 'bakko_sankochan',
  'bagdhara': 'bagdhara',
  'samartha-shabd': 'samartha_shabd',
  'biporit-shabd': 'biporit_shabd',
  'poribhasha': 'poribhasha',
  'shobdartha': 'shobdartha',
  'shobdjor': 'shobdjor',
  'probad-probochon': 'probad_probochon'
};

export const ENGLISH_TABLES: VocabTableName[] = [
  'root_words',
  'general_words',
  'word_smart_1',
  'word_smart_2',
  'bank_vocab',
  'news_vocab',
  'one_word_substitution',
  'phrases_idioms',
  'numbers',
  'gender'
];

export const BANGLA_TABLES: VocabTableName[] = [
  'bakko_sankochan',
  'bagdhara',
  'samartha_shabd',
  'biporit_shabd',
  'poribhasha',
  'shobdartha',
  'shobdjor',
  'probad_probochon'
];

export const ALL_VOCAB_TABLES: VocabTableName[] = [...ENGLISH_TABLES, ...BANGLA_TABLES];

export const BUILTIN_VOCAB_TOPICS: VocabTopicMeta[] = [
  { id: 'root-words', label: 'Root Words', isBangla: false, layout: 'builtin', isCustom: false, table: 'root_words' },
  { id: 'general-words', label: 'General Words', isBangla: false, layout: 'builtin', isCustom: false, table: 'general_words' },
  { id: 'word-smart-1', label: 'Word Smart 1', isBangla: false, layout: 'builtin', isCustom: false, table: 'word_smart_1' },
  { id: 'word-smart-2', label: 'Word Smart 2', isBangla: false, layout: 'builtin', isCustom: false, table: 'word_smart_2' },
  { id: 'one-word-sub', label: 'One Word Substitution', isBangla: false, layout: 'builtin', isCustom: false, table: 'one_word_substitution' },
  { id: 'phrases-idioms', label: 'Phrases & Idioms', isBangla: false, layout: 'builtin', isCustom: false, table: 'phrases_idioms' },
  { id: 'numbers', label: 'Number', isBangla: false, layout: 'builtin', isCustom: false, table: 'numbers' },
  { id: 'gender', label: 'Gender', isBangla: false, layout: 'builtin', isCustom: false, table: 'gender' },
  { id: 'bank-vocab', label: 'Bank Vocab', isBangla: false, layout: 'builtin', isCustom: false, table: 'bank_vocab' },
  { id: 'news-vocab', label: 'News Vocab', isBangla: false, layout: 'builtin', isCustom: false, table: 'news_vocab' },
  { id: 'bakko-sankochan', label: 'বাক্য সংকোচন', isBangla: true, layout: 'builtin', isCustom: false, table: 'bakko_sankochan' },
  { id: 'bagdhara', label: 'বাগধারা', isBangla: true, layout: 'builtin', isCustom: false, table: 'bagdhara' },
  { id: 'samartha-shabd', label: 'সমার্থক শব্দ', isBangla: true, layout: 'builtin', isCustom: false, table: 'samartha_shabd' },
  { id: 'biporit-shabd', label: 'বিপরীত শব্দ', isBangla: true, layout: 'builtin', isCustom: false, table: 'biporit_shabd' },
  { id: 'poribhasha', label: 'পারিভাষিক শব্দ', isBangla: true, layout: 'builtin', isCustom: false, table: 'poribhasha' },
  { id: 'shobdartha', label: 'শব্দার্থ', isBangla: true, layout: 'builtin', isCustom: false, table: 'shobdartha' },
  { id: 'shobdjor', label: 'শব্দজোড়', isBangla: true, layout: 'builtin', isCustom: false, table: 'shobdjor' },
  { id: 'probad-probochon', label: 'প্রবাদ-প্রবচন', isBangla: true, layout: 'builtin', isCustom: false, table: 'probad_probochon' }
];

export const DEFAULT_STUDY_PROGRESS: SubjectProgress[] = [
  {
    id: 'bengali',
    name: 'Bengali',
    bengaliName: 'Bengali',
    color: '#0d9488',
    books: [
      {
        id: 'book-bengali-1',
        title: 'Bengali Literature & Grammar (Dr. Soumitra Sekhar)',
        author: 'Dr. Soumitra Sekhar',
        topics: [
          {
            id: 'topic-bengali-1',
            title: 'Bengali Literature (Ancient & Medieval Periods)',
            subtopics: [
              { id: 'sub-bengali-1-1', title: 'Charyapada (Discovery, Poets & Language)', completed: false, completed_at: null },
              { id: 'sub-bengali-1-2', title: 'Srikrishnakirtana & Chandidas Dispute', completed: false, completed_at: null },
              { id: 'sub-bengali-1-3', title: 'Mangalkavya Tradition (Manasamangal, Chandimangal, Annadamangal)', completed: false, completed_at: null },
              { id: 'sub-bengali-1-4', title: 'Vaishnava Padavali & Arakan Court Literature', completed: false, completed_at: null }
            ]
          },
          {
            id: 'topic-bengali-2',
            title: 'Bengali Grammar & Composition',
            subtopics: [
              { id: 'sub-bengali-2-1', title: 'Phonetics, Letters & Pronunciation Rules', completed: false, completed_at: null },
              { id: 'sub-bengali-2-2', title: 'Sandhi (Vowel & Consonant Sandhi)', completed: false, completed_at: null },
              { id: 'sub-bengali-2-3', title: 'Samas Analysis (6 Primary Forms)', completed: false, completed_at: null },
              { id: 'sub-bengali-2-4', title: 'Case & Inflection (Karak & Bibhakti)', completed: false, completed_at: null },
              { id: 'sub-bengali-2-5', title: 'Prefixes, Suffixes & Roots (Krit & Taddhita)', completed: false, completed_at: null }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'english',
    name: 'English',
    bengaliName: 'English',
    color: '#2563eb',
    books: [
      {
        id: 'book-english-1',
        title: 'Competitive English (Professors)',
        author: 'Professors Publication',
        topics: [
          {
            id: 'topic-english-1',
            title: 'Grammar Core Master',
            subtopics: [
              { id: 'sub-english-1-1', title: 'Parts of Speech Identification', completed: false, completed_at: null },
              { id: 'sub-english-1-2', title: 'Right Form of Verbs & Subject-Verb Agreement', completed: false, completed_at: null },
              { id: 'sub-english-1-3', title: 'Voice Change (Active & Passive)', completed: false, completed_at: null },
              { id: 'sub-english-1-4', title: 'Narration & Direct/Indirect Speech', completed: false, completed_at: null },
              { id: 'sub-english-1-5', title: 'Conditional Sentences & Modifiers', completed: false, completed_at: null }
            ]
          },
          {
            id: 'topic-english-2',
            title: 'Vocabulary & Applied Usage',
            subtopics: [
              { id: 'sub-english-2-1', title: 'Synonyms & Antonyms (High Frequency Words)', completed: false, completed_at: null },
              { id: 'sub-english-2-2', title: 'Idioms & Phrases Mastery', completed: false, completed_at: null },
              { id: 'sub-english-2-3', title: 'One Word Substitutions & Spelling Rules', completed: false, completed_at: null },
              { id: 'sub-english-2-4', title: 'Appropriate Prepositions', completed: false, completed_at: null }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'math',
    name: 'Mathematics',
    bengaliName: 'Mathematics',
    color: '#d97706',
    books: [
      {
        id: 'book-math-1',
        title: "Khairul's Basic Math",
        author: 'Khairul Alam',
        topics: [
          {
            id: 'topic-math-1',
            title: 'Arithmetic',
            subtopics: [
              { id: 'sub-math-1-1', title: 'Percentage & Profit-Loss', completed: false, completed_at: null },
              { id: 'sub-math-1-2', title: 'Ratio, Proportion & Mixture', completed: false, completed_at: null },
              { id: 'sub-math-1-3', title: 'Unitary Method, Time & Work', completed: false, completed_at: null },
              { id: 'sub-math-1-4', title: 'Simple & Compound Interest', completed: false, completed_at: null },
              { id: 'sub-math-1-5', title: 'Boats, Streams & Train Speed', completed: false, completed_at: null }
            ]
          },
          {
            id: 'topic-math-2',
            title: 'Algebra & Geometry',
            subtopics: [
              { id: 'sub-math-2-1', title: 'Indices & Logarithms', completed: false, completed_at: null },
              { id: 'sub-math-2-2', title: 'Algebraic Formulas & Equations', completed: false, completed_at: null },
              { id: 'sub-math-2-3', title: 'Arithmetic & Geometric Progressions', completed: false, completed_at: null },
              { id: 'sub-math-2-4', title: 'Triangles, Quadrilaterals & Pythagorean Theorem', completed: false, completed_at: null },
              { id: 'sub-math-2-5', title: 'Circles & Mensuration Area', completed: false, completed_at: null }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'reasoning',
    name: 'Analytical Ability',
    bengaliName: 'Analytical Ability',
    color: '#7c3aed',
    books: [
      {
        id: 'book-reasoning-1',
        title: 'Mental Ability & Analytical Reasoning',
        author: 'George Series Publication',
        topics: [
          {
            id: 'topic-reasoning-1',
            title: 'Verbal & Logical Reasoning',
            subtopics: [
              { id: 'sub-reasoning-1-1', title: 'Verbal Reasoning & Analogy', completed: false, completed_at: null },
              { id: 'sub-reasoning-1-2', title: 'Blood Relations', completed: false, completed_at: null },
              { id: 'sub-reasoning-1-3', title: 'Direction & Distance Sense', completed: false, completed_at: null },
              { id: 'sub-reasoning-1-4', title: 'Coding & Decoding', completed: false, completed_at: null }
            ]
          },
          {
            id: 'topic-reasoning-2',
            title: 'Non-Verbal & Analytical Problems',
            subtopics: [
              { id: 'sub-reasoning-2-1', title: 'Pattern Completion & Spatial Figures', completed: false, completed_at: null },
              { id: 'sub-reasoning-2-2', title: 'Number & Alphabet Series', completed: false, completed_at: null },
              { id: 'sub-reasoning-2-3', title: 'Clock & Calendar Problem Solving', completed: false, completed_at: null },
              { id: 'sub-reasoning-2-4', title: 'Spatial Relations & Mirror Images', completed: false, completed_at: null }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'finance_banking',
    name: 'Finance & Banking',
    bengaliName: 'Finance & Banking',
    color: '#059669',
    books: [
      {
        id: 'book-fb-1',
        title: 'Banking & Financial System in Bangladesh',
        author: 'Bank Job Preparation Manual',
        topics: [
          {
            id: 'topic-fb-1',
            title: 'Central Banking & Monetary Operations',
            subtopics: [
              { id: 'sub-fb-1-1', title: 'Roles & Functions of Bangladesh Bank', completed: false, completed_at: null },
              { id: 'sub-fb-1-2', title: 'Monetary Policy Tools (Repo, Reverse Repo, CRR, SLR)', completed: false, completed_at: null },
              { id: 'sub-fb-1-3', title: 'Inflation, Exchange Rate & Foreign Reserves Management', completed: false, completed_at: null }
            ]
          },
          {
            id: 'topic-fb-2',
            title: 'Commercial Banking & Financial Markets',
            subtopics: [
              { id: 'sub-fb-2-1', title: 'Credit Creation, NPLs & Basel III Accords', completed: false, completed_at: null },
              { id: 'sub-fb-2-2', title: 'Money Market vs Capital Market Instruments', completed: false, completed_at: null },
              { id: 'sub-fb-2-3', title: 'Financial Statement Analysis & Ratio Calculation', completed: false, completed_at: null },
              { id: 'sub-fb-2-4', title: 'Trade Finance: LC, International Settlement & SWIFT', completed: false, completed_at: null }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'ict',
    name: 'ICT',
    bengaliName: 'Information & Communication Technology',
    color: '#0284c7',
    books: [
      {
        id: 'book-ict-1',
        title: 'Easy Computer & ICT for Competitive Exams',
        author: 'George Series Publication',
        topics: [
          {
            id: 'topic-ict-1',
            title: 'Hardware, Architecture & OS',
            subtopics: [
              { id: 'sub-ict-1-1', title: 'Computer Generations & CPU/Microprocessor Architecture', completed: false, completed_at: null },
              { id: 'sub-ict-1-2', title: 'Memory Hierarchy: Cache, RAM, ROM & Secondary Storage', completed: false, completed_at: null },
              { id: 'sub-ict-1-3', title: 'Number Systems: Binary, Decimal, Hexadecimal Conversions', completed: false, completed_at: null },
              { id: 'sub-ict-1-4', title: 'Operating Systems (Windows, Linux) & Logic Gates', completed: false, completed_at: null }
            ]
          },
          {
            id: 'topic-ict-2',
            title: 'Networking, Internet & Cybersecurity',
            subtopics: [
              { id: 'sub-ict-2-1', title: 'OSI 7-Layer Model & Network Topologies', completed: false, completed_at: null },
              { id: 'sub-ict-2-2', title: 'IP Addressing (IPv4, IPv6), Subnetting & Protocols (HTTP/HTTPS, TCP/UDP)', completed: false, completed_at: null },
              { id: 'sub-ict-2-3', title: 'Cybersecurity, Malware Types, Firewall & Encryption', completed: false, completed_at: null },
              { id: 'sub-ict-2-4', title: 'Database Management Systems (DBMS, SQL Basics) & Cloud Computing', completed: false, completed_at: null }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'gk',
    name: 'General Knowledge',
    bengaliName: 'General Knowledge',
    color: '#e11d48',
    books: [
      {
        id: 'book-gk-1',
        title: 'GK',
        author: 'Bangladesh & International Affairs',
        topics: [
          {
            id: 'topic-gk-1',
            title: 'Bangladesh Affairs',
            subtopics: [
              { id: 'sub-gk-1-1', title: 'Ancient to 1971 Liberation War & Freedom Fighters', completed: false, completed_at: null },
              { id: 'sub-gk-1-2', title: 'Constitution, Fundamental Rights & Three Organs of State', completed: false, completed_at: null },
              { id: 'sub-gk-1-3', title: 'Economy, Natural Resources & National Mega Projects', completed: false, completed_at: null },
              { id: 'sub-gk-1-4', title: 'Geography, Climate, River Systems & Environment', completed: false, completed_at: null }
            ]
          },
          {
            id: 'topic-gk-2',
            title: 'International Affairs',
            subtopics: [
              { id: 'sub-gk-2-1', title: 'Global Geopolitics, Boundaries & Strategic Chokepoints', completed: false, completed_at: null },
              { id: 'sub-gk-2-2', title: 'International Organizations (UN, WB, IMF, BRICS, ASEAN)', completed: false, completed_at: null },
              { id: 'sub-gk-2-3', title: 'Environmental Diplomacy & COP Climate Treaties', completed: false, completed_at: null },
              { id: 'sub-gk-2-4', title: 'Current Global Economy & Contemporary World Events', completed: false, completed_at: null }
            ]
          }
        ]
      }
    ]
  }
];

const nowIso = () => new Date().toISOString();

export const DEFAULT_STUDY_RESOURCES: StudyResource[] = [
  {
    id: 'res-bengali-1',
    subject_id: 'bengali',
    title: 'Bengali Grammar & Literature Masterclass Lectures',
    link_url: 'https://www.youtube.com/results?search_query=bcs+bangla+preparation',
    display_text: 'YouTube Video Class Playlist',
    resource_type: 'video',
    notes: 'Comprehensive lecture series covering ancient and medieval literature, phonetics, and Samas grammar analysis.',
    book_reference: 'Bengali Literature & Grammar (Dr. Soumitra Sekhar)',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-bengali-2',
    subject_id: 'bengali',
    title: 'Charyapada & Medieval Literature Special Handnotes',
    link_url: 'https://drive.google.com/',
    display_text: 'Google Drive PDF Download',
    resource_type: 'drive',
    notes: 'Previous years BCS and Bank question analysis with consolidated revision handnotes.',
    book_reference: 'Bengali Literature & Grammar (Dr. Soumitra Sekhar)',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-english-1',
    subject_id: 'english',
    title: 'Grammar Core Master & Parts of Speech Video Series',
    link_url: 'https://www.youtube.com/results?search_query=english+grammar+bcs+bank+job',
    display_text: 'Video Class Lectures 1-5',
    resource_type: 'video',
    notes: 'Right Form of Verbs, Subject-Verb Agreement and Parts of Speech shortcuts video lessons.',
    book_reference: 'Competitive English (Professors)',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-english-2',
    subject_id: 'english',
    title: 'High-Yield Idioms, Phrases & Substitutions Sheet',
    link_url: 'https://drive.google.com/',
    display_text: 'Open Vocabulary Sheet',
    resource_type: 'pdf',
    notes: 'Important repeated exam vocabulary list and PDF download link with comprehensive meanings.',
    book_reference: 'Competitive English (Professors)',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-math-1',
    subject_id: 'math',
    title: "Khairul's Basic Math Arithmetic Shortcut Techniques",
    link_url: 'https://www.youtube.com/results?search_query=khairul+basic+math+shortcut',
    display_text: 'Percentage & Profit-Loss Video Class',
    resource_type: 'video',
    notes: 'Video masterclass explaining unitary method, time-work, and profit-loss calculation techniques.',
    book_reference: "Khairul's Basic Math",
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-math-2',
    subject_id: 'math',
    title: 'Algebra & Geometry Formulas and Solutions Sheet',
    link_url: 'https://drive.google.com/',
    display_text: 'Math Formula Handbook',
    resource_type: 'drive',
    notes: 'Formula reference handbook covering indices, logarithms, and arithmetic & geometric progressions.',
    book_reference: "Khairul's Basic Math",
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-reasoning-1',
    subject_id: 'reasoning',
    title: 'Mental Ability & Analogy Problem Solving Class',
    link_url: 'https://www.youtube.com/results?search_query=mental+ability+analytical+reasoning',
    display_text: 'Reasoning & Analogy Class Link',
    resource_type: 'video',
    notes: 'Blood relations, direction sense, and analogy shortcut techniques.',
    book_reference: 'Mental Ability & Analytical Reasoning',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-reasoning-2',
    subject_id: 'reasoning',
    title: 'Spatial Figures & Series Shortcuts Note',
    link_url: 'https://drive.google.com/',
    display_text: 'Pattern Solution Sheet',
    resource_type: 'sheet',
    notes: 'Explanatory notes on spatial reasoning, paper folding, and mirror reflection problems.',
    book_reference: 'Mental Ability & Analytical Reasoning',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-fb-1',
    subject_id: 'finance_banking',
    title: 'Bangladesh Bank AD & Bank Officer Lectures',
    link_url: 'https://www.youtube.com/results?search_query=bangladesh+bank+ad+preparation',
    display_text: 'Banking Video Lectures',
    resource_type: 'video',
    notes: 'Central banking, monetary policy tools, and previous years question solutions.',
    book_reference: 'Banking & Financial System in Bangladesh',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-fb-2',
    subject_id: 'finance_banking',
    title: 'Bangladesh Bank Monetary Policy & Financial Glossary',
    link_url: 'https://www.bb.org.bd/',
    display_text: 'Official Policy Portal',
    resource_type: 'website',
    notes: 'Direct official repository for Bangladesh Bank Guidelines & Circulars with monetary ratios.',
    book_reference: 'Banking & Financial System in Bangladesh',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-ict-1',
    subject_id: 'ict',
    title: 'Computer & Information Technology Full Playlist',
    link_url: 'https://www.youtube.com/results?search_query=easy+computer+ict+job+prep',
    display_text: 'ICT Video Course Link',
    resource_type: 'video',
    notes: 'Number system conversions, logic gates, and OSI 7-layer architecture video tutorial.',
    book_reference: 'Easy Computer & ICT for Competitive Exams',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-ict-2',
    subject_id: 'ict',
    title: 'ICT Number Systems & Networking Summary Chart',
    link_url: 'https://drive.google.com/',
    display_text: 'ICT Summary Sheet',
    resource_type: 'pdf',
    notes: 'Summary cheat-sheet for binary, hexadecimal conversions, and network topologies.',
    book_reference: 'Easy Computer & ICT for Competitive Exams',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'res-gk-1',
    subject_id: 'gk',
    title: 'Bangladesh & International Affairs Master Lecture Series',
    link_url: 'https://www.youtube.com/results?search_query=bcs+gk+bangladesh+international+affairs',
    display_text: 'GK Video Lecture Course',
    resource_type: 'video',
    notes: 'Liberation war timeline, constitutional articles, and international geopolitics masterclass.',
    book_reference: 'GK',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z'
  }
];

export function createSeedDatabase(): DatabaseSchema {
  const ts = nowIso();
  return {
    root_words: [
      {
        id: 1,
        root: 'aud',
        word: 'Audible',
        bangla_meaning: 'শ্রবণযোগ্য',
        english_definition: 'Able to be heard.',
        example_sentence: "The speaker's voice was barely audible from the back row.",
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        root: 'aud',
        word: 'Audience',
        bangla_meaning: 'দর্শক / শ্রোতামণ্ডলী',
        english_definition: 'The assembled spectators or listeners at a public event.',
        example_sentence: 'The audience applauded enthusiastically at the end of the play.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        root: 'port',
        word: 'Portable',
        bangla_meaning: 'বহনযোগ্য',
        english_definition: 'Able to be easily carried or moved.',
        example_sentence: 'I bought a portable charger for my phone during travels.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 4,
        root: 'bene',
        word: 'Beneficial',
        bangla_meaning: 'উপকারী / কল্যাণকর',
        english_definition: 'Resulting in good; favorable or advantageous.',
        example_sentence: 'Regular exercise is beneficial for physical and mental health.',
        created_at: ts,
        updated_at: ts
      }
    ],
    general_words: [
      {
        id: 1,
        word: 'Ephemeral',
        bangla_meaning: 'ক্ষণস্থায়ী',
        english_definition: 'Lasting for a very short time.',
        example_sentence: 'The beauty of the cherry blossoms is ephemeral, lasting only a few weeks.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        word: 'Ubiquitous',
        bangla_meaning: 'সর্বব্যাপী / সর্বত্র বিদ্যমান',
        english_definition: 'Present, appearing, or found everywhere.',
        example_sentence: 'Smartphones are ubiquitous in modern society.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        word: 'Benevolent',
        bangla_meaning: 'পরোপকারী / সদয়',
        english_definition: 'Well-meaning and kindly.',
        example_sentence: 'A benevolent donor provided scholarships for the underprivileged students.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 4,
        word: 'Garrulous',
        bangla_meaning: 'বাচাল',
        english_definition: 'Excessively talkative, especially on trivial matters.',
        example_sentence: 'Our garrulous neighbor can talk for hours about his garden.',
        created_at: ts,
        updated_at: ts
      }
    ],
    word_smart_1: [
      {
        id: 1,
        word: 'Aberration',
        bangla_meaning: 'বিচ্যুতি / নীতিভ্রংশ',
        english_definition: 'A departure from what is normal, usual, or expected, typically one that is unwelcome.',
        example_sentence: 'In a moment of aberration, he agreed to their strange demands.',
        synonyms: ['Anomaly', 'Deviation', 'Divergence'],
        antonyms: ['Conformity', 'Normality', 'Regularity'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        word: 'Cacophony',
        bangla_meaning: 'কর্কশ শব্দ / শ্রুতিকটু আওয়াজ',
        english_definition: 'A harsh, discordant mixture of sounds.',
        example_sentence: 'A cacophony of car horns and construction noise filled the street.',
        synonyms: ['Dissonance', 'Clamor', 'Din'],
        antonyms: ['Harmony', 'Euphony', 'Symphony'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        word: 'Enervate',
        bangla_meaning: 'দুর্বল করা / শক্তিহীন করা',
        english_definition: 'Cause someone to feel drained of energy or vitality; weaken.',
        example_sentence: 'The extreme summer heat enervated the travelers on their trek.',
        synonyms: ['Weaken', 'Debilitate', 'Exhaust'],
        antonyms: ['Energize', 'Invigorate', 'Strengthen'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 4,
        word: 'Gregarious',
        bangla_meaning: 'মিশুক / দলপ্রিয়',
        english_definition: 'Fond of company; sociable.',
        example_sentence: 'She is a gregarious person who enjoys meeting new people at gatherings.',
        synonyms: ['Sociable', 'Companionable', 'Outgoing'],
        antonyms: ['Introverted', 'Reclusive', 'Antisocial'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 5,
        word: 'Loquacious',
        bangla_meaning: 'বাচাল / অতিমাত্রায় কথাবলা',
        english_definition: 'Tending to talk a great deal; talkative.',
        example_sentence: 'The loquacious tour guide kept the tourists thoroughly entertained.',
        synonyms: ['Talkative', 'Voluble', 'Chatty'],
        antonyms: ['Taciturn', 'Reticent', 'Quiet'],
        created_at: ts,
        updated_at: ts
      }
    ],
    word_smart_2: [
      {
        id: 1,
        word: 'Acumen',
        bangla_meaning: 'সূক্ষ্ম বিচারশক্তি / তীক্ষ্ণ বুদ্ধি',
        english_definition: 'The ability to make good judgments and quick decisions, typically in a particular domain.',
        example_sentence: 'Her remarkable financial acumen helped save the struggling company.',
        synonyms: ['Astuteness', 'Shrewdness', 'Acuity'],
        antonyms: ['Ignorance', 'Stupidity', 'Ineptitude'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        word: 'Bellicose',
        bangla_meaning: 'যুদ্ধংদেহী / মারমুখী মনোভাবাপন্ন',
        english_definition: 'Demonstrating aggression and willingness to fight.',
        example_sentence: 'His bellicose statements heightened political tensions across the region.',
        synonyms: ['Belligerent', 'Pugnacious', 'Combative'],
        antonyms: ['Peaceful', 'Pacifist', 'Conciliatory'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        word: 'Fastidious',
        bangla_meaning: 'খুঁতখুঁতে / অত্যন্ত সতর্ক',
        english_definition: 'Very attentive to and concerned about accuracy and detail.',
        example_sentence: 'He was fastidious about keeping his study desk clean and orderly.',
        synonyms: ['Meticulous', 'Punctilious', 'Scrupulous'],
        antonyms: ['Careless', 'Sloppy', 'Lax'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 4,
        word: 'Lugubrious',
        bangla_meaning: 'শোকাবহ / বিষাদপূর্ণ',
        english_definition: 'Looking or sounding sad and dismal.',
        example_sentence: 'The singer delivered a slow, lugubrious ballad that moved the audience.',
        synonyms: ['Mournful', 'Gloomy', 'Melancholy'],
        antonyms: ['Cheerful', 'Joyful', 'Upbeat'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 5,
        word: 'Proclivity',
        bangla_meaning: 'স্বাভাবিক প্রবণতা / পক্ষপাত',
        english_definition: 'A tendency to choose or do something regularly; an inclination or predisposition.',
        example_sentence: 'He has a proclivity for hard work and academic excellence.',
        synonyms: ['Propensity', 'Inclination', 'Predisposition'],
        antonyms: ['Aversion', 'Disinclination', 'Antipathy'],
        created_at: ts,
        updated_at: ts
      }
    ],
    bank_vocab: [],
    news_vocab: [],
    one_word_substitution: [
      {
        id: 1,
        substitution: 'Optimist',
        bangla_meaning: 'আশাবাদী',
        english_definition: 'A person who looks on the bright side of things.',
        example_sentence: 'As an optimist, she always believes that things will get better.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        substitution: 'Altruist',
        bangla_meaning: 'পরোপকারী',
        english_definition: 'A person who is unselfishly concerned for the welfare of others.',
        example_sentence: 'The local philanthropist was known as an altruist who funded many hospitals.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        substitution: 'Omniscient',
        bangla_meaning: 'সর্বজ্ঞ',
        english_definition: 'Knowing everything.',
        example_sentence: 'Some novels feature an omniscient narrator who knows all thoughts of the characters.',
        created_at: ts,
        updated_at: ts
      }
    ],
    phrases_idioms: [
      {
        id: 1,
        phrase: 'A bed of roses',
        bangla_meaning: 'ফুলশয্যা / সুখকর অবস্থা',
        english_definition: 'An easy, comfortable, or pleasant situation.',
        example_sentence: 'Life is not a bed of roses; it has its share of struggles.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        phrase: 'At daggers drawn',
        bangla_meaning: 'ঘোর শত্রুতা',
        english_definition: 'On the point of fighting; in open hostility.',
        example_sentence: 'The two rival business owners have been at daggers drawn for years.',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        phrase: 'Burning question',
        bangla_meaning: 'তীব্র আলোচনার বিষয়',
        english_definition: 'An urgent or crucial issue under hot discussion.',
        example_sentence: 'Economic inflation is the burning question of the election campaign.',
        created_at: ts,
        updated_at: ts
      }
    ],
    numbers: [
      {
        id: 1,
        singular: 'Criterion',
        plural: 'Criteria',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        singular: 'Focus',
        plural: 'Foci',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        singular: 'Phenomenon',
        plural: 'Phenomena',
        created_at: ts,
        updated_at: ts
      }
    ],
    gender: [
      {
        id: 1,
        masculine: 'Actor',
        feminine: 'Actress',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        masculine: 'Duke',
        feminine: 'Duchess',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        masculine: 'Hero',
        feminine: 'Heroine',
        created_at: ts,
        updated_at: ts
      }
    ],
    bakko_sankochan: [
      {
        id: 1,
        clause: 'যার কিছু নেই',
        word: 'অকিঞ্চন',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        clause: 'যা দমন করা কষ্টকর',
        word: 'দুর্দমনীয়',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        clause: 'উপকারের অপকার করে যে',
        word: 'কৃতঘ্ন',
        created_at: ts,
        updated_at: ts
      }
    ],
    bagdhara: [
      {
        id: 1,
        phrase: 'অগাধ জলের মাছ',
        meaning: 'খুব চালাক ব্যক্তি',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        phrase: 'আকাশ কুসুম',
        meaning: 'অসম্ভব কল্পনা',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        phrase: 'কৈ মাছের প্রাণ',
        meaning: 'যা সহজে মরে না',
        created_at: ts,
        updated_at: ts
      }
    ],
    samartha_shabd: [
      {
        id: 1,
        root_word: 'জল',
        synonyms: ['পানি', 'বারি', 'নীর', 'সলিল'],
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        root_word: 'আগুন',
        synonyms: ['অনল', 'বহ্নি', 'হুতাশন', 'পাবক'],
        created_at: ts,
        updated_at: ts
      }
    ],
    biporit_shabd: [
      {
        id: 1,
        root_word: 'সৃষ্টি',
        antonym: 'ধ্বংস',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        root_word: 'উৎকর্ষ',
        antonym: 'অপকর্ষ',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        root_word: 'তিমির',
        antonym: 'আলো',
        created_at: ts,
        updated_at: ts
      }
    ],
    poribhasha: [
      {
        id: 1,
        term: 'File',
        meaning: 'নথি',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        term: 'Index',
        meaning: 'সূচক',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        term: 'Abstract',
        meaning: 'সারসংক্ষেপ',
        created_at: ts,
        updated_at: ts
      }
    ],
    shobdartha: [
      {
        id: 1,
        word: 'অনিল',
        meaning: 'বাতাস',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        word: 'অতনু',
        meaning: 'মদন / কামদেব',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        word: 'প্রোষিতভর্তৃকা',
        meaning: 'যে নারীর স্বামী বিদেশে থাকে',
        created_at: ts,
        updated_at: ts
      }
    ],
    shobdjor: [
      {
        id: 1,
        word: 'অংশ (ভাগ)',
        paired_word: 'অংস (কাঁধ)',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        word: 'কূল (নদীর তীর)',
        paired_word: 'কুল (বংশ / ফল বিশেষ)',
        created_at: ts,
        updated_at: ts
      }
    ],
    probad_probochon: [
      {
        id: 1,
        proverb: 'অতি লোভে তাঁতি নষ্ট',
        meaning: 'অতিরিক্ত লোভ করলে মূলধন বা সবকিছু হারাতে হয়',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 2,
        proverb: 'এক হাতে তালি বাজে না',
        meaning: 'কোনো বিরোধ বা কাজ একপক্ষের দ্বারা ঘটে না',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 3,
        proverb: 'চোর পালালে বুদ্ধি বাড়ে',
        meaning: 'ক্ষতি হয়ে যাওয়ার পর করণীয় সম্পর্কে সচেতন হওয়া',
        created_at: ts,
        updated_at: ts
      },
      {
        id: 4,
        proverb: 'নাচতে না জানলে উঠান বাঁকা',
        meaning: 'নিজের অক্ষমতা ঢাকতে অন্যের বা পরিবেশের দোষ ধরা',
        created_at: ts,
        updated_at: ts
      }
    ],
    custom_vocab_topics: [],
    custom_vocab_entries: {},
    hidden_vocab_topics: [],
    vocab_topic_overrides: {},
    exam_history: [],
    mistake_bank: [],
    study_progress: JSON.parse(JSON.stringify(DEFAULT_STUDY_PROGRESS)),
    study_resources: JSON.parse(JSON.stringify(DEFAULT_STUDY_RESOURCES)),
    daily_checkins: [],
    daily_targets: [],
    syllabuses: JSON.parse(JSON.stringify(DEFAULT_SYLLABUSES))
  };
}

export function createEmptyStudyProgress(): SubjectProgress[] {
  return DEFAULT_STUDY_PROGRESS.map((subject) => ({
    id: subject.id,
    name: subject.name,
    bengaliName: subject.bengaliName,
    color: subject.color,
    books: []
  }));
}

export function createEmptyDatabase(): DatabaseSchema {
  return {
    root_words: [],
    general_words: [],
    word_smart_1: [],
    word_smart_2: [],
    bank_vocab: [],
    news_vocab: [],
    one_word_substitution: [],
    phrases_idioms: [],
    numbers: [],
    gender: [],
    bakko_sankochan: [],
    bagdhara: [],
    samartha_shabd: [],
    biporit_shabd: [],
    poribhasha: [],
    shobdartha: [],
    shobdjor: [],
    probad_probochon: [],
    custom_vocab_topics: [],
    custom_vocab_entries: {},
    hidden_vocab_topics: [],
    vocab_topic_overrides: {},
    exam_history: [],
    mistake_bank: [],
    study_progress: createEmptyStudyProgress(),
    study_resources: [],
    daily_checkins: [],
    daily_targets: [],
    syllabuses: []
  };
}
