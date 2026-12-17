import fs from 'fs';
import path from 'path';
import {
  DEFAULT_SYLLABUSES,
  ExamSyllabus,
  ExamSyllabusPart,
  SyllabusSubject,
  SyllabusTopicItem
} from './defaultSyllabuses.js';

export interface RootWord {
  id: number;
  root: string;
  word: string;
  bangla_meaning: string;
  english_definition?: string;
  example_sentence?: string;
  synonyms?: string[];
  antonyms?: string[];
  created_at: string;
  updated_at: string;
}

export interface GeneralWord {
  id: number;
  word: string;
  bangla_meaning: string;
  english_definition?: string;
  example_sentence?: string;
  synonyms?: string[];
  antonyms?: string[];
  created_at: string;
  updated_at: string;
}

export interface OneWordSubstitution {
  id: number;
  substitution: string;
  bangla_meaning: string;
  english_definition: string;
  example_sentence?: string;
  created_at: string;
  updated_at: string;
}

export interface PhraseIdiom {
  id: number;
  phrase: string;
  bangla_meaning: string;
  english_definition?: string;
  example_sentence?: string;
  created_at: string;
  updated_at: string;
}

export interface NumberForm {
  id: number;
  singular: string;
  plural: string;
  created_at: string;
  updated_at: string;
}

export interface GenderForm {
  id: number;
  masculine: string;
  feminine: string;
  created_at: string;
  updated_at: string;
}

// Bangla tables
export interface BakkoSankochan {
  id: number;
  clause: string;
  word: string;
  created_at: string;
  updated_at: string;
}

export interface Bagdhara {
  id: number;
  phrase: string;
  meaning: string;
  created_at: string;
  updated_at: string;
}

export interface SamarthaShabd {
  id: number;
  root_word: string;
  synonyms: string[]; // parsed from JSON array
  created_at: string;
  updated_at: string;
}

export interface BiporitShabd {
  id: number;
  root_word: string;
  antonym: string;
  created_at: string;
  updated_at: string;
}

export interface Poribhasha {
  id: number;
  term: string;
  meaning: string;
  created_at: string;
  updated_at: string;
}

export interface Shobdartha {
  id: number;
  word: string;
  meaning: string;
  created_at: string;
  updated_at: string;
}

export interface Shobdjor {
  id: number;
  word: string;
  paired_word: string;
  created_at: string;
  updated_at: string;
}

export interface ExamHistory {
  id: number;
  exam_date: string;
  sections_used: string[];
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  accuracy: number;
  time_limit_seconds?: number;
  time_taken_seconds?: number;
  questions_data: any[]; // Full JSON snapshot of Q&As
}

export interface MistakeBank {
  id: number;
  section_name: string;
  entry_id: number;
  entry_table: string;
  question_text: string;
  correct_answer: string;
  wrong_count: number;
  last_wrong_date: string;
  is_mastered: number; // 0 or 1
}

export interface StudySubtopic {
  id: string;
  title: string;
  completed: boolean;
  completed_at?: string | null;
  notes?: string;
  subtopics?: StudySubtopic[];
}

export interface StudyTopic {
  id: string;
  title: string;
  subtopics: StudySubtopic[];
}

export interface StudyBook {
  id: string;
  title: string;
  author?: string;
  topics: StudyTopic[];
}

export interface SubjectProgress {
  id: string; // 'bengali' | 'english' | 'math' | 'reasoning' | 'finance_banking' | 'ict'
  name: string; // 'Bengali' | 'English' | 'Math' | 'Reasoning' | 'Finance & Banking' | 'ICT'
  bengaliName: string;
  color: string;
  books: StudyBook[];
}

export type ResourceType = 'video' | 'pdf' | 'website' | 'drive' | 'sheet' | 'other';

export interface StudyResource {
  id: string;
  subject_id: string; // 'bengali' | 'english' | 'math' | 'reasoning' | 'finance_banking' | 'ict'
  title: string;
  link_url: string;
  display_text?: string;
  resource_type: ResourceType;
  notes?: string;
  book_reference?: string;
  created_at: string;
  updated_at: string;
}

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
  exam_history: ExamHistory[];
  mistake_bank: MistakeBank[];
  study_progress: SubjectProgress[];
  study_resources: StudyResource[];
  daily_checkins?: string[]; // array of YYYY-MM-DD
  daily_targets?: DailyTarget[];
  syllabuses?: ExamSyllabus[];
}

export { DEFAULT_SYLLABUSES };
export type {
  ExamSyllabus,
  ExamSyllabusPart,
  SyllabusSubject,
  SyllabusTopicItem
};

export interface DailyTarget {
  id: string;
  title: string;
  subject_id?: string;
  subject_name?: string;
  topic_id?: string;
  subtopic_id?: string;
  book_title?: string;
  type: 'study_progress_topic' | 'custom';
  completed: boolean;
  date: string; // YYYY-MM-DD
  created_at: string;
  completed_at: string | null;
  rolled_over_from?: string | null;
}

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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

const DB_DIR = path.join(process.cwd(), 'database');
const DB_FILE = path.join(DB_DIR, 'vocabulary.json');

// Sample high-quality seed data
const SEED_DATA: DatabaseSchema = {
  root_words: [
    {
      id: 1,
      root: 'aud',
      word: 'Audible',
      bangla_meaning: 'শ্রবণযোগ্য',
      english_definition: 'Able to be heard.',
      example_sentence: 'The speaker\'s voice was barely audible from the back row.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      root: 'aud',
      word: 'Audience',
      bangla_meaning: 'দর্শক / শ্রোতামণ্ডলী',
      english_definition: 'The assembled spectators or listeners at a public event.',
      example_sentence: 'The audience applauded enthusiastically at the end of the play.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      root: 'port',
      word: 'Portable',
      bangla_meaning: 'বহনযোগ্য',
      english_definition: 'Able to be easily carried or moved.',
      example_sentence: 'I bought a portable charger for my phone during travels.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 4,
      root: 'bene',
      word: 'Beneficial',
      bangla_meaning: 'উপকারী / কল্যাণকর',
      english_definition: 'Resulting in good; favorable or advantageous.',
      example_sentence: 'Regular exercise is beneficial for physical and mental health.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  general_words: [
    {
      id: 1,
      word: 'Ephemeral',
      bangla_meaning: 'ক্ষণস্থায়ী',
      english_definition: 'Lasting for a very short time.',
      example_sentence: 'The beauty of the cherry blossoms is ephemeral, lasting only a few weeks.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      word: 'Ubiquitous',
      bangla_meaning: 'সর্বব্যাপী / সর্বত্র বিদ্যমান',
      english_definition: 'Present, appearing, or found everywhere.',
      example_sentence: 'Smartphones are ubiquitous in modern society.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      word: 'Benevolent',
      bangla_meaning: 'পরোপকারী / সদয়',
      english_definition: 'Well-meaning and kindly.',
      example_sentence: 'A benevolent donor provided scholarships for the underprivileged students.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 4,
      word: 'Garrulous',
      bangla_meaning: 'বাচাল',
      english_definition: 'Excessively talkative, especially on trivial matters.',
      example_sentence: 'Our garrulous neighbor can talk for hours about his garden.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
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
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      word: 'Cacophony',
      bangla_meaning: 'কর্কশ শব্দ / শ্রুতিকটু আওয়াজ',
      english_definition: 'A harsh, discordant mixture of sounds.',
      example_sentence: 'A cacophony of car horns and construction noise filled the street.',
      synonyms: ['Dissonance', 'Clamor', 'Din'],
      antonyms: ['Harmony', 'Euphony', 'Symphony'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      word: 'Enervate',
      bangla_meaning: 'দুর্বল করা / শক্তিহীন করা',
      english_definition: 'Cause someone to feel drained of energy or vitality; weaken.',
      example_sentence: 'The extreme summer heat enervated the travelers on their trek.',
      synonyms: ['Weaken', 'Debilitate', 'Exhaust'],
      antonyms: ['Energize', 'Invigorate', 'Strengthen'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 4,
      word: 'Gregarious',
      bangla_meaning: 'মিশুক / দলপ্রিয়',
      english_definition: 'Fond of company; sociable.',
      example_sentence: 'She is a gregarious person who enjoys meeting new people at gatherings.',
      synonyms: ['Sociable', 'Companionable', 'Outgoing'],
      antonyms: ['Introverted', 'Reclusive', 'Antisocial'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 5,
      word: 'Loquacious',
      bangla_meaning: 'বাচাল / অতিমাত্রায় কথাবলা',
      english_definition: 'Tending to talk a great deal; talkative.',
      example_sentence: 'The loquacious tour guide kept the tourists thoroughly entertained.',
      synonyms: ['Talkative', 'Voluble', 'Chatty'],
      antonyms: ['Taciturn', 'Reticent', 'Quiet'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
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
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      word: 'Bellicose',
      bangla_meaning: 'যুদ্ধংদেহী / মারমুখী মনোভাবাপন্ন',
      english_definition: 'Demonstrating aggression and willingness to fight.',
      example_sentence: 'His bellicose statements heightened political tensions across the region.',
      synonyms: ['Belligerent', 'Pugnacious', 'Combative'],
      antonyms: ['Peaceful', 'Pacifist', 'Conciliatory'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      word: 'Fastidious',
      bangla_meaning: 'খুঁতখুঁতে / অত্যন্ত সতর্ক',
      english_definition: 'Very attentive to and concerned about accuracy and detail.',
      example_sentence: 'He was fastidious about keeping his study desk clean and orderly.',
      synonyms: ['Meticulous', 'Punctilious', 'Scrupulous'],
      antonyms: ['Careless', 'Sloppy', 'Lax'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 4,
      word: 'Lugubrious',
      bangla_meaning: 'শোকাবহ / বিষাদপূর্ণ',
      english_definition: 'Looking or sounding sad and dismal.',
      example_sentence: 'The singer delivered a slow, lugubrious ballad that moved the audience.',
      synonyms: ['Mournful', 'Gloomy', 'Melancholy'],
      antonyms: ['Cheerful', 'Joyful', 'Upbeat'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 5,
      word: 'Proclivity',
      bangla_meaning: 'স্বাভাবিক প্রবণতা / পক্ষপাত',
      english_definition: 'A tendency to choose or do something regularly; an inclination or predisposition.',
      example_sentence: 'He has a proclivity for hard work and academic excellence.',
      synonyms: ['Propensity', 'Inclination', 'Predisposition'],
      antonyms: ['Aversion', 'Disinclination', 'Antipathy'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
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
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      substitution: 'Altruist',
      bangla_meaning: 'পরোপকারী',
      english_definition: 'A person who is unselfishly concerned for the welfare of others.',
      example_sentence: 'The local philanthropist was known as an altruist who funded many hospitals.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      substitution: 'Omniscient',
      bangla_meaning: 'সর্বজ্ঞ',
      english_definition: 'Knowing everything.',
      example_sentence: 'Some novels feature an omniscient narrator who knows all thoughts of the characters.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  phrases_idioms: [
    {
      id: 1,
      phrase: 'A bed of roses',
      bangla_meaning: 'ফুলশয্যা / সুখকর অবস্থা',
      english_definition: 'An easy, comfortable, or pleasant situation.',
      example_sentence: 'Life is not a bed of roses; it has its share of struggles.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      phrase: 'At daggers drawn',
      bangla_meaning: 'ঘোর শত্রুতা',
      english_definition: 'On the point of fighting; in open hostility.',
      example_sentence: 'The two rival business owners have been at daggers drawn for years.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      phrase: 'Burning question',
      bangla_meaning: 'তীব্র আলোচনার বিষয়',
      english_definition: 'An urgent or crucial issue under hot discussion.',
      example_sentence: 'Economic inflation is the burning question of the election campaign.',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  numbers: [
    {
      id: 1,
      singular: 'Criterion',
      plural: 'Criteria',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      singular: 'Focus',
      plural: 'Foci',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      singular: 'Phenomenon',
      plural: 'Phenomena',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  gender: [
    {
      id: 1,
      masculine: 'Actor',
      feminine: 'Actress',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      masculine: 'Duke',
      feminine: 'Duchess',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      masculine: 'Hero',
      feminine: 'Heroine',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  bakko_sankochan: [
    {
      id: 1,
      clause: 'যার কিছু নেই',
      word: 'অকিঞ্চন',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      clause: 'যা দমন করা কষ্টকর',
      word: 'দুর্দমনীয়',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      clause: 'উপকারের অপকার করে যে',
      word: 'কৃতঘ্ন',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  bagdhara: [
    {
      id: 1,
      phrase: 'অগাধ জলের মাছ',
      meaning: 'খুব চালাক ব্যক্তি',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      phrase: 'আকাশ কুসুম',
      meaning: 'অসম্ভব কল্পনা',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      phrase: 'কৈ মাছের প্রাণ',
      meaning: 'যা সহজে মরে না',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  samartha_shabd: [
    {
      id: 1,
      root_word: 'জল',
      synonyms: ['পানি', 'বারি', 'নীর', 'সলিল'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      root_word: 'আগুন',
      synonyms: ['অনল', 'বহ্নি', 'হুতাশন', 'পাবক'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  biporit_shabd: [
    {
      id: 1,
      root_word: 'সৃষ্টি',
      antonym: 'ধ্বংস',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      root_word: 'উৎকর্ষ',
      antonym: 'অপকর্ষ',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      root_word: 'তিমির',
      antonym: 'আলো',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  poribhasha: [
    {
      id: 1,
      term: 'File',
      meaning: 'নথি',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      term: 'Index',
      meaning: 'সূচক',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      term: 'Abstract',
      meaning: 'সারসংক্ষেপ',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  shobdartha: [
    {
      id: 1,
      word: 'অনিল',
      meaning: 'বাতাস',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      word: 'অতনু',
      meaning: 'মদন / কামদেব',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      word: 'প্রোষিতভর্তৃকা',
      meaning: 'যে নারীর স্বামী বিদেশে থাকে',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  shobdjor: [
    {
      id: 1,
      word: 'অংশ (ভাগ)',
      paired_word: 'অংস (কাঁধ)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      word: 'কূল (নদীর তীর)',
      paired_word: 'কুল (বংশ / ফল বিশেষ)',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  exam_history: [],
  mistake_bank: [],
  study_progress: DEFAULT_STUDY_PROGRESS,
  study_resources: DEFAULT_STUDY_RESOURCES
};

class DBService {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.initDB();
  }

  private initDB(): DatabaseSchema {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    if (!fs.existsSync(DB_FILE)) {
      this.saveToDisk(SEED_DATA);
      return JSON.parse(JSON.stringify(SEED_DATA));
    }

    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      // Ensure all tables exist including study_progress and study_resources
      let modified = false;
      if (!parsed.study_progress || !Array.isArray(parsed.study_progress) || parsed.study_progress.length === 0) {
        parsed.study_progress = JSON.parse(JSON.stringify(DEFAULT_STUDY_PROGRESS));
        modified = true;
      }
      if (!parsed.study_resources || !Array.isArray(parsed.study_resources) || parsed.study_resources.length === 0) {
        parsed.study_resources = JSON.parse(JSON.stringify(DEFAULT_STUDY_RESOURCES));
        modified = true;
      }
      if (!parsed.word_smart_1 || !Array.isArray(parsed.word_smart_1) || parsed.word_smart_1.length === 0) {
        parsed.word_smart_1 = JSON.parse(JSON.stringify(SEED_DATA.word_smart_1));
        modified = true;
      }
      if (!parsed.word_smart_2 || !Array.isArray(parsed.word_smart_2) || parsed.word_smart_2.length === 0) {
        parsed.word_smart_2 = JSON.parse(JSON.stringify(SEED_DATA.word_smart_2));
        modified = true;
      }
      if (!Array.isArray(parsed.bank_vocab)) {
        parsed.bank_vocab = [];
        modified = true;
      }
      if (!Array.isArray(parsed.news_vocab)) {
        parsed.news_vocab = [];
        modified = true;
      }
      if (!parsed.syllabuses || !Array.isArray(parsed.syllabuses) || parsed.syllabuses.length === 0 || parsed.syllabuses.some((s: any) => /[\u0980-\u09FF]/.test(s.title || ''))) {
        parsed.syllabuses = JSON.parse(JSON.stringify(DEFAULT_SYLLABUSES));
        modified = true;
      }
      if (parsed.study_progress && Array.isArray(parsed.study_progress) && parsed.study_progress.some((s: any) => /[\u0980-\u09FF]/.test(s.bengaliName || s.name || ''))) {
        parsed.study_progress = JSON.parse(JSON.stringify(DEFAULT_STUDY_PROGRESS));
        modified = true;
      }
      if (parsed.study_resources && Array.isArray(parsed.study_resources) && parsed.study_resources.some((r: any) => /[\u0980-\u09FF]/.test(r.title || ''))) {
        parsed.study_resources = JSON.parse(JSON.stringify(DEFAULT_STUDY_RESOURCES));
        modified = true;
      }
      if (modified) {
        this.saveToDisk(parsed);
      }
      return parsed;
    } catch (e) {
      console.error('Failed to read database, falling back to seed data:', e);
      this.saveToDisk(SEED_DATA);
      return JSON.parse(JSON.stringify(SEED_DATA));
    }
  }

  private saveToDisk(data: DatabaseSchema) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write database to disk:', e);
    }
  }

  public getData(): DatabaseSchema {
    return this.data;
  }

  public getCollection(table: keyof DatabaseSchema): any[] {
    return this.data[table] || [];
  }

  public addEntry(table: keyof DatabaseSchema, entry: any): any {
    const list = this.getCollection(table);
    const newId = list.length > 0 ? Math.max(...list.map(item => item.id)) + 1 : 1;
    
    const timestamp = new Date().toISOString();
    const newEntry = {
      id: newId,
      ...entry,
      created_at: timestamp,
      updated_at: timestamp
    };

    list.push(newEntry);
    this.data[table] = list as any;
    this.saveToDisk(this.data);
    return newEntry;
  }

  public editEntry(table: keyof DatabaseSchema, id: number, entry: any): any {
    const list = this.getCollection(table);
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return null;

    const timestamp = new Date().toISOString();
    const updatedEntry = {
      ...list[index],
      ...entry,
      id, // Preserve ID
      updated_at: timestamp
    };

    list[index] = updatedEntry;
    this.data[table] = list as any;
    this.saveToDisk(this.data);
    return updatedEntry;
  }

  public deleteEntry(table: keyof DatabaseSchema, id: number): boolean {
    const list = this.getCollection(table);
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return false;

    list.splice(index, 1);
    this.data[table] = list as any;
    this.saveToDisk(this.data);
    return true;
  }

  // Save full exam results
  public saveExam(exam: Omit<ExamHistory, 'id'>): ExamHistory {
    return this.addEntry('exam_history', exam);
  }

  // Manage mistake bank
  public addMistake(mistake: Omit<MistakeBank, 'id' | 'wrong_count' | 'last_wrong_date' | 'is_mastered'>): MistakeBank {
    const list = this.getCollection('mistake_bank') as MistakeBank[];
    const existing = list.find(m => m.entry_table === mistake.entry_table && m.entry_id === mistake.entry_id);

    if (existing) {
      existing.wrong_count = (existing.wrong_count || 1) + 1;
      existing.last_wrong_date = new Date().toISOString();
      existing.is_mastered = 0; // Set back to 0 if wrong again
      this.saveToDisk(this.data);
      return existing;
    } else {
      const newMistake: Omit<MistakeBank, 'id'> = {
        ...mistake,
        wrong_count: 1,
        last_wrong_date: new Date().toISOString(),
        is_mastered: 0
      };
      return this.addEntry('mistake_bank', newMistake);
    }
  }

  public markMistakeMastered(id: number, mastered: boolean): boolean {
    const list = this.getCollection('mistake_bank') as MistakeBank[];
    const index = list.findIndex(m => m.id === id);
    if (index === -1) return false;

    list[index].is_mastered = mastered ? 1 : 0;
    this.saveToDisk(this.data);
    return true;
  }

  public clearAllMistakes() {
    this.data.mistake_bank = [];
    this.saveToDisk(this.data);
  }

  public clearTable(table: keyof DatabaseSchema) {
    this.data[table] = [];
    this.saveToDisk(this.data);
  }

  public clearAllData() {
    const vocabTables: (keyof DatabaseSchema)[] = [
      'root_words', 'general_words', 'word_smart_1', 'word_smart_2', 'bank_vocab', 'news_vocab', 'one_word_substitution', 'phrases_idioms', 'numbers', 'gender',
      'bakko_sankochan', 'bagdhara', 'samartha_shabd', 'biporit_shabd', 'poribhasha', 'shobdartha', 'shobdjor'
    ];
    for (const t of vocabTables) {
      this.data[t] = [];
    }
    this.data.exam_history = [];
    this.data.mistake_bank = [];
    this.data.daily_targets = [];
    this.data.daily_checkins = [];
    // Reset study progress to clean default state with completed=false
    this.data.study_progress = JSON.parse(JSON.stringify(DEFAULT_STUDY_PROGRESS));
    this.data.study_resources = JSON.parse(JSON.stringify(DEFAULT_STUDY_RESOURCES));
    this.data.syllabuses = JSON.parse(JSON.stringify(DEFAULT_SYLLABUSES));
    this.saveToDisk(this.data);
  }

  private mergeSubtopicsRecursive(existingList: StudySubtopic[], incomingList: StudySubtopic[]) {
    if (!Array.isArray(existingList) || !Array.isArray(incomingList)) return;
    for (const inSub of incomingList) {
      const existing = existingList.find(s => s.id === inSub.id || (s.title && inSub.title && s.title.trim().toLowerCase() === inSub.title.trim().toLowerCase()));
      if (existing) {
        if (inSub.completed && !existing.completed) {
          existing.completed = true;
          existing.completed_at = inSub.completed_at || new Date().toISOString();
        }
        if (inSub.notes && !existing.notes) {
          existing.notes = inSub.notes;
        }
        if (Array.isArray(inSub.subtopics) && inSub.subtopics.length > 0) {
          if (!Array.isArray(existing.subtopics)) {
            existing.subtopics = [];
          }
          this.mergeSubtopicsRecursive(existing.subtopics, inSub.subtopics);
        }
      } else {
        existingList.push(JSON.parse(JSON.stringify(inSub)));
      }
    }
  }

  public importBackup(backupData: any, mergeOption: 'replace' | 'merge'): { success: boolean; stats: any; message?: string } {
    try {
      if (!backupData || backupData.app !== "Ultimate Job Prep") {
        return { success: false, stats: null, message: "Invalid backup file: Not a valid Ultimate Job Prep backup." };
      }

      const incoming = backupData.data;
      if (!incoming) {
        return { success: false, stats: null, message: "Invalid backup file: Missing 'data' object." };
      }

      const vocabTables: (keyof DatabaseSchema)[] = [
        'root_words', 'general_words', 'word_smart_1', 'word_smart_2', 'bank_vocab', 'news_vocab', 'one_word_substitution', 'phrases_idioms', 'numbers', 'gender',
        'bakko_sankochan', 'bagdhara', 'samartha_shabd', 'biporit_shabd', 'poribhasha', 'shobdartha', 'shobdjor'
      ];

      const stats: any = {};
      
      if (mergeOption === 'replace') {
        // Replace all vocabulary tables
        for (const table of vocabTables) {
          if (Array.isArray(incoming[table])) {
            this.data[table] = JSON.parse(JSON.stringify(incoming[table]));
            stats[table] = this.data[table].length;
          } else {
            this.data[table] = [];
            stats[table] = 0;
          }
        }

        // Replace Exam History
        if (Array.isArray(incoming.exam_history)) {
          this.data.exam_history = JSON.parse(JSON.stringify(incoming.exam_history));
          stats['exam_history'] = this.data.exam_history.length;
        } else {
          this.data.exam_history = [];
          stats['exam_history'] = 0;
        }

        // Replace Mistake Bank
        if (Array.isArray(incoming.mistake_bank)) {
          this.data.mistake_bank = JSON.parse(JSON.stringify(incoming.mistake_bank));
          stats['mistake_bank'] = this.data.mistake_bank.length;
        } else {
          this.data.mistake_bank = [];
          stats['mistake_bank'] = 0;
        }

        // Replace Study Progress
        if (Array.isArray(incoming.study_progress) && incoming.study_progress.length > 0) {
          this.data.study_progress = JSON.parse(JSON.stringify(incoming.study_progress));
          stats['study_progress'] = this.data.study_progress.length;
        } else {
          this.data.study_progress = JSON.parse(JSON.stringify(DEFAULT_STUDY_PROGRESS));
          stats['study_progress'] = this.data.study_progress.length;
        }

        // Replace Study Resources
        if (Array.isArray(incoming.study_resources)) {
          this.data.study_resources = JSON.parse(JSON.stringify(incoming.study_resources));
          stats['study_resources'] = this.data.study_resources.length;
        } else {
          this.data.study_resources = JSON.parse(JSON.stringify(DEFAULT_STUDY_RESOURCES));
          stats['study_resources'] = this.data.study_resources.length;
        }

        // Replace Daily Checkins
        if (Array.isArray(incoming.daily_checkins)) {
          this.data.daily_checkins = Array.from(new Set<string>(incoming.daily_checkins.map((d: any) => String(d)))).sort();
          stats['daily_checkins'] = this.data.daily_checkins.length;
        } else {
          this.data.daily_checkins = [];
          stats['daily_checkins'] = 0;
        }

        // Replace Daily Targets
        if (Array.isArray(incoming.daily_targets)) {
          this.data.daily_targets = JSON.parse(JSON.stringify(incoming.daily_targets));
          stats['daily_targets'] = this.data.daily_targets.length;
        } else {
          this.data.daily_targets = [];
          stats['daily_targets'] = 0;
        }

        // Replace Syllabuses
        if (Array.isArray(incoming.syllabuses) && incoming.syllabuses.length > 0) {
          this.data.syllabuses = JSON.parse(JSON.stringify(incoming.syllabuses));
          stats['syllabuses'] = this.data.syllabuses.length;
        } else {
          this.data.syllabuses = JSON.parse(JSON.stringify(DEFAULT_SYLLABUSES));
          stats['syllabuses'] = this.data.syllabuses.length;
        }
      } else {
        // Merge mode - keep existing, append/merge new non-duplicates and progress
        for (const table of vocabTables) {
          stats[table] = 0;
          const currentList = this.data[table] as any[];
          const incomingList = (incoming[table] || []) as any[];

          for (const item of incomingList) {
            let isDuplicate = false;
            if (table === 'root_words') {
              isDuplicate = currentList.some(c => c.root?.toLowerCase() === item.root?.toLowerCase() && c.word?.toLowerCase() === item.word?.toLowerCase());
            } else if (table === 'general_words' || table === 'word_smart_1' || table === 'word_smart_2' || table === 'bank_vocab' || table === 'news_vocab') {
              isDuplicate = currentList.some(c => c.word?.toLowerCase() === item.word?.toLowerCase());
            } else if (table === 'one_word_substitution') {
              isDuplicate = currentList.some(c => c.substitution?.toLowerCase() === item.substitution?.toLowerCase());
            } else if (table === 'phrases_idioms') {
              isDuplicate = currentList.some(c => c.phrase?.toLowerCase() === item.phrase?.toLowerCase());
            } else if (table === 'numbers') {
              isDuplicate = currentList.some(c => c.singular?.toLowerCase() === item.singular?.toLowerCase());
            } else if (table === 'gender') {
              isDuplicate = currentList.some(c => c.masculine?.toLowerCase() === item.masculine?.toLowerCase());
            } else if (table === 'bakko_sankochan') {
              isDuplicate = currentList.some(c => c.clause === item.clause || c.word === item.word);
            } else if (table === 'bagdhara') {
              isDuplicate = currentList.some(c => c.phrase === item.phrase);
            } else if (table === 'samartha_shabd') {
              isDuplicate = currentList.some(c => c.root_word === item.root_word);
            } else if (table === 'biporit_shabd') {
              isDuplicate = currentList.some(c => c.root_word === item.root_word);
            } else if (table === 'poribhasha') {
              isDuplicate = currentList.some(c => c.term?.toLowerCase() === item.term?.toLowerCase());
            } else if (table === 'shobdartha') {
              isDuplicate = currentList.some(c => c.word === item.word);
            } else if (table === 'shobdjor') {
              isDuplicate = currentList.some(c => c.word === item.word);
            }

            if (!isDuplicate) {
              const nextId = currentList.length > 0 ? Math.max(...currentList.map(i => i.id)) + 1 : 1;
              currentList.push({ ...item, id: nextId });
              stats[table]++;
            }
          }
        }

        // Merge Exam History
        stats['exam_history'] = 0;
        if (!Array.isArray(this.data.exam_history)) this.data.exam_history = [];
        const currentExamList = this.data.exam_history;
        const incomingExamList = (incoming.exam_history || []) as ExamHistory[];
        for (const item of incomingExamList) {
          const nextId = currentExamList.length > 0 ? Math.max(...currentExamList.map(i => i.id)) + 1 : 1;
          currentExamList.push({ ...item, id: nextId });
          stats['exam_history']++;
        }

        // Merge Mistake Bank
        stats['mistake_bank'] = 0;
        if (!Array.isArray(this.data.mistake_bank)) this.data.mistake_bank = [];
        const incomingMistakes = (incoming.mistake_bank || []) as MistakeBank[];
        for (const item of incomingMistakes) {
          const existing = this.data.mistake_bank.find(
            c => (c.entry_table === item.entry_table && c.entry_id === item.entry_id) ||
                 (c.question_text && c.question_text === item.question_text)
          );
          if (existing) {
            existing.wrong_count = Math.max(existing.wrong_count || 1, item.wrong_count || 1);
            if (item.last_wrong_date && (!existing.last_wrong_date || item.last_wrong_date > existing.last_wrong_date)) {
              existing.last_wrong_date = item.last_wrong_date;
            }
          } else {
            const nextId = this.data.mistake_bank.length > 0 ? Math.max(...this.data.mistake_bank.map(i => i.id)) + 1 : 1;
            this.data.mistake_bank.push({ ...item, id: nextId });
            stats['mistake_bank']++;
          }
        }

        // Merge Study Progress
        stats['study_progress'] = 0;
        if (Array.isArray(incoming.study_progress) && incoming.study_progress.length > 0) {
          if (!this.data.study_progress || this.data.study_progress.length === 0) {
            this.data.study_progress = JSON.parse(JSON.stringify(incoming.study_progress));
            stats['study_progress'] = this.data.study_progress.length;
          } else {
            for (const inSub of incoming.study_progress) {
              const exSub = this.data.study_progress.find(s => s.id === inSub.id);
              if (!exSub) {
                this.data.study_progress.push(JSON.parse(JSON.stringify(inSub)));
                stats['study_progress']++;
              } else {
                for (const inBook of inSub.books || []) {
                  const exBook = exSub.books?.find(b => b.id === inBook.id || (b.title && inBook.title && b.title.trim().toLowerCase() === inBook.title.trim().toLowerCase()));
                  if (!exBook) {
                    if (!exSub.books) exSub.books = [];
                    exSub.books.push(JSON.parse(JSON.stringify(inBook)));
                  } else {
                    for (const inTopic of inBook.topics || []) {
                      const exTopic = exBook.topics?.find(t => t.id === inTopic.id || (t.title && inTopic.title && t.title.trim().toLowerCase() === inTopic.title.trim().toLowerCase()));
                      if (!exTopic) {
                        if (!exBook.topics) exBook.topics = [];
                        exBook.topics.push(JSON.parse(JSON.stringify(inTopic)));
                      } else {
                        if (!exTopic.subtopics) exTopic.subtopics = [];
                        this.mergeSubtopicsRecursive(exTopic.subtopics, inTopic.subtopics || []);
                      }
                    }
                  }
                }
              }
            }
          }
        }

        // Merge Study Resources
        stats['study_resources'] = 0;
        if (!Array.isArray(this.data.study_resources)) this.data.study_resources = [];
        const incomingResources = (incoming.study_resources || []) as StudyResource[];
        for (const item of incomingResources) {
          const exists = this.data.study_resources.some(
            r => (r.link_url && r.link_url === item.link_url) || (r.title === item.title && r.subject_id === item.subject_id)
          );
          if (!exists) {
            const nextId = `res-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
            this.data.study_resources.push({ ...item, id: nextId });
            stats['study_resources']++;
          }
        }

        // Merge Daily Checkins
        if (Array.isArray(incoming.daily_checkins)) {
          const combined = [...(this.data.daily_checkins || []), ...incoming.daily_checkins.map((d: any) => String(d))];
          this.data.daily_checkins = Array.from(new Set<string>(combined)).sort();
          stats['daily_checkins'] = this.data.daily_checkins.length;
        }

        // Merge Daily Targets
        stats['daily_targets'] = 0;
        if (!Array.isArray(this.data.daily_targets)) this.data.daily_targets = [];
        const incomingTargets = (incoming.daily_targets || []) as DailyTarget[];
        for (const item of incomingTargets) {
          const exists = this.data.daily_targets.some(t => t.id === item.id || (t.title === item.title && t.date === item.date));
          if (!exists) {
            this.data.daily_targets.push(JSON.parse(JSON.stringify(item)));
            stats['daily_targets']++;
          }
        }

        // Merge Syllabuses
        stats['syllabuses'] = 0;
        if (!Array.isArray(this.data.syllabuses)) this.data.syllabuses = [];
        const incomingSyllabuses = (incoming.syllabuses || []) as ExamSyllabus[];
        for (const item of incomingSyllabuses) {
          const exists = this.data.syllabuses.some(s => s.id === item.id || (s.title === item.title && s.shortCode === item.shortCode));
          if (!exists) {
            this.data.syllabuses.push(JSON.parse(JSON.stringify(item)));
            stats['syllabuses']++;
          }
        }
      }

      this.saveToDisk(this.data);
      return { success: true, stats };
    } catch (e: any) {
      return { success: false, stats: null, message: e.message || 'Unknown import error' };
    }
  }

  // ==================== STUDY PROGRESS METHODS ====================

  public getStudyProgress(): SubjectProgress[] {
    if (!this.data.study_progress || !Array.isArray(this.data.study_progress) || this.data.study_progress.length === 0) {
      this.data.study_progress = JSON.parse(JSON.stringify(DEFAULT_STUDY_PROGRESS));
      this.saveToDisk(this.data);
    } else {
      // Ensure the 7th subject 'gk' exists in study_progress
      const hasGk = this.data.study_progress.some(s => s.id === 'gk');
      if (!hasGk) {
        const defaultGk = DEFAULT_STUDY_PROGRESS.find(s => s.id === 'gk');
        if (defaultGk) {
          this.data.study_progress.push(JSON.parse(JSON.stringify(defaultGk)));
          this.saveToDisk(this.data);
        }
      } else {
        // Ensure the book "GK" exists under the GK subject
        const gkSub = this.data.study_progress.find(s => s.id === 'gk');
        if (gkSub && (!gkSub.books || gkSub.books.length === 0)) {
          const defaultGk = DEFAULT_STUDY_PROGRESS.find(s => s.id === 'gk');
          if (defaultGk && defaultGk.books) {
            gkSub.books = JSON.parse(JSON.stringify(defaultGk.books));
            this.saveToDisk(this.data);
          }
        }
      }
    }
    return this.data.study_progress;
  }

  // Helper for recursive subtopic counting
  private countSubtopicsStats(subtopics: StudySubtopic[]): { total: number; completed: number } {
    let total = 0;
    let completed = 0;
    for (const st of subtopics) {
      if (st.subtopics && st.subtopics.length > 0) {
        const childStats = this.countSubtopicsStats(st.subtopics);
        total += childStats.total;
        completed += childStats.completed;
      } else {
        total++;
        if (st.completed) completed++;
      }
    }
    return { total, completed };
  }

  // Recursive search for a subtopic in a list
  private findSubtopicNode(
    list: StudySubtopic[],
    id: string,
    parentSubtopic: StudySubtopic | null = null
  ): { subtopic: StudySubtopic; parentList: StudySubtopic[]; index: number; parentSubtopic: StudySubtopic | null } | null {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        return { subtopic: list[i], parentList: list, index: i, parentSubtopic };
      }
      if (list[i].subtopics && list[i].subtopics!.length > 0) {
        const found = this.findSubtopicNode(list[i].subtopics!, id, list[i]);
        if (found) return found;
      }
    }
    return null;
  }

  // Recursive setter for completion state
  private setSubtopicCompletionRecursive(st: StudySubtopic, completed: boolean, timestamp: string | null) {
    st.completed = completed;
    st.completed_at = timestamp;
    if (st.subtopics && st.subtopics.length > 0) {
      for (const child of st.subtopics) {
        this.setSubtopicCompletionRecursive(child, completed, timestamp);
      }
    }
  }

  // Sync parent completion based on its children
  private syncParentCompletion(st: StudySubtopic) {
    if (st.subtopics && st.subtopics.length > 0) {
      const allDone = st.subtopics.every(c => c.completed);
      st.completed = allDone;
      st.completed_at = allDone ? (st.completed_at || new Date().toISOString()) : null;
    }
  }

  public getStudyStats() {
    const subjects = this.getStudyProgress();
    let totalSubtopics = 0;
    let completedSubtopics = 0;
    let totalTopics = 0;
    let totalBooks = 0;

    const subjectStats: Record<string, {
      id: string;
      name: string;
      bengaliName: string;
      color: string;
      totalSubtopics: number;
      completedSubtopics: number;
      percentage: number;
      bookCount: number;
      topicCount: number;
    }> = {};

    for (const sub of subjects) {
      let subTotal = 0;
      let subCompleted = 0;
      let tCount = 0;
      const bCount = sub.books.length;

      for (const book of sub.books) {
        tCount += book.topics.length;
        for (const topic of book.topics) {
          const stats = this.countSubtopicsStats(topic.subtopics || []);
          subTotal += stats.total;
          subCompleted += stats.completed;
        }
      }

      totalSubtopics += subTotal;
      completedSubtopics += subCompleted;
      totalTopics += tCount;
      totalBooks += bCount;

      const pct = subTotal > 0 ? Math.round((subCompleted / subTotal) * 100) : 0;
      subjectStats[sub.id] = {
        id: sub.id,
        name: sub.name,
        bengaliName: sub.bengaliName,
        color: sub.color,
        totalSubtopics: subTotal,
        completedSubtopics: subCompleted,
        percentage: pct,
        bookCount: bCount,
        topicCount: tCount
      };
    }

    const overallPercentage = totalSubtopics > 0 ? Math.round((completedSubtopics / totalSubtopics) * 100) : 0;

    return {
      totalSubtopics,
      completedSubtopics,
      overallPercentage,
      totalBooks,
      totalTopics,
      subjectStats
    };
  }

  public addStudyBook(subjectId: string, bookData: { title: string; author?: string }): StudyBook | null {
    const subjects = this.getStudyProgress();
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return null;

    const newBook: StudyBook = {
      id: `book-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: bookData.title.trim(),
      author: bookData.author?.trim() || '',
      topics: []
    };

    subject.books.push(newBook);
    this.saveToDisk(this.data);
    return newBook;
  }

  public editStudyBook(bookId: string, bookData: { title: string; author?: string }): StudyBook | null {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      const book = sub.books.find(b => b.id === bookId);
      if (book) {
        if (bookData.title) book.title = bookData.title.trim();
        if (bookData.author !== undefined) book.author = bookData.author.trim();
        this.saveToDisk(this.data);
        return book;
      }
    }
    return null;
  }

  public deleteStudyBook(bookId: string): boolean {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      const idx = sub.books.findIndex(b => b.id === bookId);
      if (idx !== -1) {
        sub.books.splice(idx, 1);
        this.saveToDisk(this.data);
        return true;
      }
    }
    return false;
  }

  public addStudyTopic(bookId: string, topicData: { title: string }): StudyTopic | null {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      const book = sub.books.find(b => b.id === bookId);
      if (book) {
        const newTopic: StudyTopic = {
          id: `topic-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          title: topicData.title.trim(),
          subtopics: []
        };
        book.topics.push(newTopic);
        this.saveToDisk(this.data);
        return newTopic;
      }
    }
    return null;
  }

  public editStudyTopic(topicId: string, topicData: { title: string }): StudyTopic | null {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      for (const book of sub.books) {
        const topic = book.topics.find(t => t.id === topicId);
        if (topic) {
          if (topicData.title) topic.title = topicData.title.trim();
          this.saveToDisk(this.data);
          return topic;
        }
      }
    }
    return null;
  }

  public deleteStudyTopic(topicId: string): boolean {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      for (const book of sub.books) {
        const idx = book.topics.findIndex(t => t.id === topicId);
        if (idx !== -1) {
          book.topics.splice(idx, 1);
          this.saveToDisk(this.data);
          return true;
        }
      }
    }
    return false;
  }

  public addStudySubtopic(parentId: string, subtopicData: { title: string; notes?: string }): StudySubtopic | null {
    const subjects = this.getStudyProgress();
    const newSubtopic: StudySubtopic = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: subtopicData.title.trim(),
      completed: false,
      completed_at: null,
      notes: subtopicData.notes?.trim() || '',
      subtopics: []
    };

    // 1. Check if parentId is a direct topic
    for (const sub of subjects) {
      for (const book of sub.books) {
        const topic = book.topics.find(t => t.id === parentId);
        if (topic) {
          if (!topic.subtopics) topic.subtopics = [];
          topic.subtopics.push(newSubtopic);
          this.saveToDisk(this.data);
          return newSubtopic;
        }
      }
    }

    // 2. Check if parentId is another subtopic (creating a sub-subtopic)
    for (const sub of subjects) {
      for (const book of sub.books) {
        for (const topic of book.topics) {
          const parentNode = this.findSubtopicNode(topic.subtopics || [], parentId);
          if (parentNode) {
            if (!parentNode.subtopic.subtopics) {
              parentNode.subtopic.subtopics = [];
            }
            parentNode.subtopic.subtopics.push(newSubtopic);
            // If parent was marked completed, check if new sub-subtopic makes it pending
            this.syncParentCompletion(parentNode.subtopic);
            this.saveToDisk(this.data);
            return newSubtopic;
          }
        }
      }
    }

    return null;
  }

  public editStudySubtopic(subtopicId: string, subtopicData: { title?: string; completed?: boolean; notes?: string }): StudySubtopic | null {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      for (const book of sub.books) {
        for (const topic of book.topics) {
          const node = this.findSubtopicNode(topic.subtopics || [], subtopicId);
          if (node) {
            const { subtopic, parentSubtopic } = node;
            if (subtopicData.title !== undefined) subtopic.title = subtopicData.title.trim();
            if (subtopicData.notes !== undefined) subtopic.notes = subtopicData.notes.trim();
            if (subtopicData.completed !== undefined) {
              const targetDone = Boolean(subtopicData.completed);
              const timestamp = targetDone ? (subtopic.completed_at || new Date().toISOString()) : null;
              this.setSubtopicCompletionRecursive(subtopic, targetDone, timestamp);
              if (parentSubtopic) {
                this.syncParentCompletion(parentSubtopic);
              }
            }
            this.saveToDisk(this.data);
            return subtopic;
          }
        }
      }
    }
    return null;
  }

  public toggleStudySubtopic(subtopicId: string): { subtopic: StudySubtopic; completed: boolean } | null {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      for (const book of sub.books) {
        for (const topic of book.topics) {
          const node = this.findSubtopicNode(topic.subtopics || [], subtopicId);
          if (node) {
            const { subtopic, parentSubtopic } = node;
            const newCompleted = !subtopic.completed;
            const timestamp = newCompleted ? new Date().toISOString() : null;
            this.setSubtopicCompletionRecursive(subtopic, newCompleted, timestamp);
            if (parentSubtopic) {
              this.syncParentCompletion(parentSubtopic);
            }
            this.saveToDisk(this.data);
            return { subtopic, completed: subtopic.completed };
          }
        }
      }
    }
    return null;
  }

  public deleteStudySubtopic(subtopicId: string): boolean {
    const subjects = this.getStudyProgress();
    for (const sub of subjects) {
      for (const book of sub.books) {
        for (const topic of book.topics) {
          const node = this.findSubtopicNode(topic.subtopics || [], subtopicId);
          if (node) {
            const { parentList, index, parentSubtopic } = node;
            parentList.splice(index, 1);
            if (parentSubtopic) {
              this.syncParentCompletion(parentSubtopic);
            }
            this.saveToDisk(this.data);
            return true;
          }
        }
      }
    }
    return false;
  }

  public updateAllStudyProgress(subjects: SubjectProgress[]): boolean {
    if (!Array.isArray(subjects)) return false;
    this.data.study_progress = subjects;
    this.saveToDisk(this.data);
    return true;
  }

  // ==================== STUDY RESOURCES ====================
  public getStudyResources(subjectId?: string): StudyResource[] {
    const list = this.data.study_resources || [];
    if (!subjectId || subjectId === 'all') return list;
    return list.filter(r => r.subject_id === subjectId);
  }

  public updateAllStudyResources(resources: StudyResource[], subjectId?: string): boolean {
    if (!Array.isArray(resources)) return false;
    if (!this.data.study_resources) this.data.study_resources = [];

    // If subjectId is provided or all incoming items share the same subject_id
    const targetSubject = subjectId || (resources.length > 0 && resources.every(r => r.subject_id === resources[0].subject_id) ? resources[0].subject_id : undefined);

    if (targetSubject && targetSubject !== 'all') {
      const otherSubjectsResources = this.data.study_resources.filter(r => r.subject_id !== targetSubject);
      this.data.study_resources = [...otherSubjectsResources, ...resources];
    } else {
      this.data.study_resources = resources;
    }

    this.saveToDisk(this.data);
    return true;
  }

  public addStudyResource(resource: Omit<StudyResource, 'id' | 'created_at' | 'updated_at'>): StudyResource {
    if (!this.data.study_resources) this.data.study_resources = [];
    const timestamp = new Date().toISOString();
    const newResource: StudyResource = {
      id: `res-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      subject_id: resource.subject_id,
      title: resource.title.trim(),
      link_url: resource.link_url.trim(),
      display_text: resource.display_text?.trim() || resource.title.trim(),
      resource_type: resource.resource_type || 'other',
      notes: resource.notes?.trim() || '',
      book_reference: resource.book_reference?.trim() || '',
      created_at: timestamp,
      updated_at: timestamp
    };

    this.data.study_resources.push(newResource);
    this.saveToDisk(this.data);
    return newResource;
  }

  public editStudyResource(id: string, updates: Partial<Omit<StudyResource, 'id' | 'created_at' | 'updated_at'>>): StudyResource | null {
    if (!this.data.study_resources) return null;
    const item = this.data.study_resources.find(r => r.id === id);
    if (!item) return null;

    if (updates.subject_id !== undefined) item.subject_id = updates.subject_id;
    if (updates.title !== undefined) item.title = updates.title.trim();
    if (updates.link_url !== undefined) item.link_url = updates.link_url.trim();
    if (updates.display_text !== undefined) item.display_text = updates.display_text.trim();
    if (updates.resource_type !== undefined) item.resource_type = updates.resource_type;
    if (updates.notes !== undefined) item.notes = updates.notes.trim();
    if (updates.book_reference !== undefined) item.book_reference = updates.book_reference.trim();
    item.updated_at = new Date().toISOString();

    this.saveToDisk(this.data);
    return item;
  }

  public deleteStudyResource(id: string): boolean {
    if (!this.data.study_resources) return false;
    const idx = this.data.study_resources.findIndex(r => r.id === id);
    if (idx === -1) return false;

    this.data.study_resources.splice(idx, 1);
    this.saveToDisk(this.data);
    return true;
  }

  // ==================== DAILY STUDY CHECKIN & STREAK ====================
  public getDailyCheckins(): string[] {
    if (!Array.isArray(this.data.daily_checkins)) {
      this.data.daily_checkins = [];
    }
    return this.data.daily_checkins;
  }

  public checkinToday(dateStr?: string): {
    success: boolean;
    message: string;
    streak: number;
    todayCheckedIn: boolean;
    checkinDates: string[];
    totalCheckins: number;
  } {
    if (!Array.isArray(this.data.daily_checkins)) {
      this.data.daily_checkins = [];
    }

    const today = dateStr || new Date().toISOString().split('T')[0];
    let alreadyCheckedIn = this.data.daily_checkins.includes(today);

    if (!alreadyCheckedIn) {
      this.data.daily_checkins.push(today);
      // Keep sorted and unique
      this.data.daily_checkins = Array.from(new Set(this.data.daily_checkins)).sort();
      this.saveToDisk(this.data);
    }

    const status = this.calculateCheckinStreak();
    return {
      success: true,
      message: alreadyCheckedIn ? 'Already checked in for today!' : 'Check-in recorded! Streak maintained!',
      ...status
    };
  }

  public calculateCheckinStreak(): {
    streak: number;
    todayCheckedIn: boolean;
    totalCheckins: number;
    checkinDates: string[];
    lastCheckinDate: string | null;
  } {
    const checkins = this.getDailyCheckins();
    if (checkins.length === 0) {
      return {
        streak: 0,
        todayCheckedIn: false,
        totalCheckins: 0,
        checkinDates: [],
        lastCheckinDate: null
      };
    }

    const sortedDates = [...new Set(checkins)].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    const todayCheckedIn = sortedDates.includes(todayStr);
    const lastCheckinDate = sortedDates[0] || null;

    let streak = 0;
    // Check if the most recent checkin is today or yesterday
    if (sortedDates[0] === todayStr || sortedDates[0] === yesterdayStr) {
      streak = 1;
      let currentIdx = 0;
      while (currentIdx < sortedDates.length - 1) {
        const d1 = new Date(sortedDates[currentIdx]);
        const d2 = new Date(sortedDates[currentIdx + 1]);
        const diffDays = Math.round((d1.getTime() - d2.getTime()) / 86400000);
        if (diffDays === 1) {
          streak++;
          currentIdx++;
        } else if (diffDays === 0) {
          currentIdx++;
        } else {
          break;
        }
      }
    }

    return {
      streak,
      todayCheckedIn,
      totalCheckins: sortedDates.length,
      checkinDates: sortedDates,
      lastCheckinDate
    };
  }

  // ==================== DAILY STUDY TARGETS & TODO LIST ====================
  public getDailyTargets(filterDate?: string): {
    targets: DailyTarget[];
    stats: {
      total: number;
      completed: number;
      percentage: number;
      rolledOverCount: number;
    };
    date: string;
  } {
    if (!Array.isArray(this.data.daily_targets)) {
      this.data.daily_targets = [];
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const targetDate = filterDate || todayStr;
    let didChange = false;

    // Automatic rollover: Carry forward any uncompleted targets from past dates to today
    this.data.daily_targets.forEach(t => {
      if (!t.completed && t.date < todayStr) {
        if (!t.rolled_over_from) {
          t.rolled_over_from = t.date;
        }
        t.date = todayStr;
        didChange = true;
      }
    });

    if (didChange) {
      this.saveToDisk(this.data);
    }

    // Filter targets for targetDate
    const dateTargets = this.data.daily_targets
      .filter(t => t.date === targetDate)
      .sort((a, b) => {
        // Uncompleted first, then by created_at
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

    const total = dateTargets.length;
    const completed = dateTargets.filter(t => t.completed).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    const rolledOverCount = dateTargets.filter(t => !!t.rolled_over_from).length;

    return {
      targets: dateTargets,
      stats: {
        total,
        completed,
        percentage,
        rolledOverCount
      },
      date: targetDate
    };
  }

  public addDailyTarget(payload: {
    title: string;
    type?: 'study_progress_topic' | 'custom';
    subject_id?: string;
    subject_name?: string;
    topic_id?: string;
    subtopic_id?: string;
    book_title?: string;
    date?: string;
  }): DailyTarget {
    if (!Array.isArray(this.data.daily_targets)) {
      this.data.daily_targets = [];
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const newTarget: DailyTarget = {
      id: `target_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: payload.title.trim(),
      type: payload.type || 'custom',
      subject_id: payload.subject_id,
      subject_name: payload.subject_name,
      topic_id: payload.topic_id,
      subtopic_id: payload.subtopic_id,
      book_title: payload.book_title,
      completed: false,
      date: payload.date || todayStr,
      created_at: new Date().toISOString(),
      completed_at: null
    };

    this.data.daily_targets.unshift(newTarget);
    this.saveToDisk(this.data);
    return newTarget;
  }

  public toggleDailyTarget(id: string, forceCompleted?: boolean): { success: boolean; target?: DailyTarget } {
    if (!Array.isArray(this.data.daily_targets)) {
      this.data.daily_targets = [];
    }

    const target = this.data.daily_targets.find(t => t.id === id);
    if (!target) {
      return { success: false };
    }

    target.completed = typeof forceCompleted === 'boolean' ? forceCompleted : !target.completed;
    target.completed_at = target.completed ? new Date().toISOString() : null;

    // Optional sync: If linked to a study_progress subtopic, sync subtopic completion
    if (target.subtopic_id && target.subject_id && Array.isArray(this.data.study_progress)) {
      const subject = this.data.study_progress.find(s => s.id === target.subject_id);
      if (subject && Array.isArray(subject.books)) {
        for (const book of subject.books) {
          if (Array.isArray(book.topics)) {
            for (const topic of book.topics) {
              if (Array.isArray(topic.subtopics)) {
                const sub = topic.subtopics.find(st => st.id === target.subtopic_id);
                if (sub) {
                  sub.completed = target.completed;
                  sub.completed_at = target.completed ? new Date().toISOString() : null;
                  break;
                }
              }
            }
          }
        }
      }
    }

    this.saveToDisk(this.data);
    return { success: true, target };
  }

  public deleteDailyTarget(id: string): boolean {
    if (!Array.isArray(this.data.daily_targets)) {
      return false;
    }

    const initialLength = this.data.daily_targets.length;
    this.data.daily_targets = this.data.daily_targets.filter(t => t.id !== id);

    if (this.data.daily_targets.length !== initialLength) {
      this.saveToDisk(this.data);
      return true;
    }
    return false;
  }

  public clearCompletedDailyTargets(date?: string): { success: boolean; removedCount: number } {
    if (!Array.isArray(this.data.daily_targets)) {
      return { success: true, removedCount: 0 };
    }

    const targetDate = date || new Date().toISOString().split('T')[0];
    const initialLength = this.data.daily_targets.length;
    this.data.daily_targets = this.data.daily_targets.filter(
      t => !(t.date === targetDate && t.completed)
    );

    const removedCount = initialLength - this.data.daily_targets.length;
    if (removedCount > 0) {
      this.saveToDisk(this.data);
    }

    return { success: true, removedCount };
  }

  // ==================== SYLLABUS & MARKS DISTRIBUTION ====================
  public getSyllabuses(): ExamSyllabus[] {
    if (!Array.isArray(this.data.syllabuses) || this.data.syllabuses.length === 0) {
      this.data.syllabuses = JSON.parse(JSON.stringify(DEFAULT_SYLLABUSES));
      this.saveToDisk(this.data);
    }
    return this.data.syllabuses;
  }

  public getSyllabus(id: string): ExamSyllabus | null {
    const list = this.getSyllabuses();
    return list.find(s => s.id === id) || null;
  }

  public addSyllabus(data: {
    title: string;
    shortCode?: string;
    organization?: string;
    notes?: string;
    preliminary?: Partial<ExamSyllabusPart>;
    written?: Partial<ExamSyllabusPart>;
  }): ExamSyllabus {
    const list = this.getSyllabuses();
    const timestamp = new Date().toISOString();
    const newSyllabus: ExamSyllabus = {
      id: `exam-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: data.title.trim(),
      shortCode: (data.shortCode || data.title.substring(0, 5)).trim(),
      organization: data.organization?.trim() || '',
      notes: data.notes?.trim() || '',
      preliminary: {
        totalMarks: data.preliminary?.totalMarks || 100,
        duration: data.preliminary?.duration || '1 Hour',
        format: data.preliminary?.format || 'MCQ',
        instructions: data.preliminary?.instructions || '',
        subjects: data.preliminary?.subjects || []
      },
      written: {
        totalMarks: data.written?.totalMarks || 200,
        duration: data.written?.duration || '2 Hours',
        format: data.written?.format || 'Written Exam',
        instructions: data.written?.instructions || '',
        subjects: data.written?.subjects || []
      },
      created_at: timestamp,
      updated_at: timestamp
    };
    list.push(newSyllabus);
    this.saveToDisk(this.data);
    return newSyllabus;
  }

  public updateSyllabus(id: string, updates: Partial<ExamSyllabus>): ExamSyllabus | null {
    const list = this.getSyllabuses();
    const item = list.find(s => s.id === id);
    if (!item) return null;

    if (updates.title) item.title = updates.title.trim();
    if (updates.shortCode) item.shortCode = updates.shortCode.trim();
    if (updates.organization !== undefined) item.organization = updates.organization.trim();
    if (updates.notes !== undefined) item.notes = updates.notes.trim();
    if (updates.preliminary) {
      item.preliminary = { ...item.preliminary, ...updates.preliminary };
    }
    if (updates.written) {
      item.written = { ...item.written, ...updates.written };
    }
    item.updated_at = new Date().toISOString();
    this.saveToDisk(this.data);
    return item;
  }

  public deleteSyllabus(id: string): boolean {
    const list = this.getSyllabuses();
    const initialLen = list.length;
    this.data.syllabuses = list.filter(s => s.id !== id);
    if (this.data.syllabuses.length !== initialLen) {
      this.saveToDisk(this.data);
      return true;
    }
    return false;
  }

  public addSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectData: { name: string; totalMarks?: number | string; notes?: string }
  ): SyllabusSubject | null {
    const exam = this.getSyllabus(syllabusId);
    if (!exam) return null;
    const targetPart = exam[part];
    if (!targetPart) return null;

    const newSubject: SyllabusSubject = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: subjectData.name.trim(),
      totalMarks: subjectData.totalMarks || 0,
      notes: subjectData.notes?.trim() || '',
      topics: []
    };
    if (!Array.isArray(targetPart.subjects)) {
      targetPart.subjects = [];
    }
    targetPart.subjects.push(newSubject);
    exam.updated_at = new Date().toISOString();
    this.saveToDisk(this.data);
    return newSubject;
  }

  public editSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    updates: { name?: string; totalMarks?: number | string; notes?: string }
  ): SyllabusSubject | null {
    const exam = this.getSyllabus(syllabusId);
    if (!exam) return null;
    const subject = exam[part]?.subjects.find(s => s.id === subjectId);
    if (!subject) return null;

    if (updates.name) subject.name = updates.name.trim();
    if (updates.totalMarks !== undefined) subject.totalMarks = updates.totalMarks;
    if (updates.notes !== undefined) subject.notes = updates.notes.trim();
    exam.updated_at = new Date().toISOString();
    this.saveToDisk(this.data);
    return subject;
  }

  public deleteSyllabusSubject(syllabusId: string, part: 'preliminary' | 'written', subjectId: string): boolean {
    const exam = this.getSyllabus(syllabusId);
    if (!exam || !exam[part]) return false;
    const initialLen = exam[part].subjects.length;
    exam[part].subjects = exam[part].subjects.filter(s => s.id !== subjectId);
    if (exam[part].subjects.length !== initialLen) {
      exam.updated_at = new Date().toISOString();
      this.saveToDisk(this.data);
      return true;
    }
    return false;
  }

  public addSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicData: { title: string; marks: number | string; details?: string }
  ): SyllabusTopicItem | null {
    const exam = this.getSyllabus(syllabusId);
    if (!exam) return null;
    const subject = exam[part]?.subjects.find(s => s.id === subjectId);
    if (!subject) return null;

    const newTopic: SyllabusTopicItem = {
      id: `top-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: topicData.title.trim(),
      marks: topicData.marks,
      details: topicData.details?.trim() || '',
      completed: false,
      completed_at: null
    };
    if (!Array.isArray(subject.topics)) {
      subject.topics = [];
    }
    subject.topics.push(newTopic);
    exam.updated_at = new Date().toISOString();
    this.saveToDisk(this.data);
    return newTopic;
  }

  public editSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string,
    updates: Partial<SyllabusTopicItem>
  ): SyllabusTopicItem | null {
    const exam = this.getSyllabus(syllabusId);
    if (!exam) return null;
    const subject = exam[part]?.subjects.find(s => s.id === subjectId);
    if (!subject) return null;
    const topic = subject.topics.find(t => t.id === topicId);
    if (!topic) return null;

    if (updates.title) topic.title = updates.title.trim();
    if (updates.marks !== undefined) topic.marks = updates.marks;
    if (updates.details !== undefined) topic.details = updates.details.trim();
    if (updates.completed !== undefined) {
      topic.completed = updates.completed;
      topic.completed_at = updates.completed ? (topic.completed_at || new Date().toISOString()) : null;
    }
    exam.updated_at = new Date().toISOString();
    this.saveToDisk(this.data);
    return topic;
  }

  public deleteSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string
  ): boolean {
    const exam = this.getSyllabus(syllabusId);
    if (!exam) return false;
    const subject = exam[part]?.subjects.find(s => s.id === subjectId);
    if (!subject) return false;

    const initialLen = subject.topics.length;
    subject.topics = subject.topics.filter(t => t.id !== topicId);
    if (subject.topics.length !== initialLen) {
      exam.updated_at = new Date().toISOString();
      this.saveToDisk(this.data);
      return true;
    }
    return false;
  }

  public toggleSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string
  ): { topic: SyllabusTopicItem; completed: boolean } | null {
    const exam = this.getSyllabus(syllabusId);
    if (!exam) return null;
    const subject = exam[part]?.subjects.find(s => s.id === subjectId);
    if (!subject) return null;
    const topic = subject.topics.find(t => t.id === topicId);
    if (!topic) return null;

    topic.completed = !topic.completed;
    topic.completed_at = topic.completed ? new Date().toISOString() : null;
    exam.updated_at = new Date().toISOString();
    this.saveToDisk(this.data);
    return { topic, completed: topic.completed };
  }

  public resetSyllabusesToDefault(): ExamSyllabus[] {
    this.data.syllabuses = JSON.parse(JSON.stringify(DEFAULT_SYLLABUSES));
    this.saveToDisk(this.data);
    return this.data.syllabuses;
  }
}

export const db = new DBService();
