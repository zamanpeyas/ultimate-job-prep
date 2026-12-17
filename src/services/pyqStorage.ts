import localforage from 'localforage';
import {
  PYQSubject,
  PYQTopic,
  PYQModelSet,
  PYQQuestion,
  PYQExamResult,
  PYQBackupPayload,
  PYQMistake,
  PYQBookmark,
  PYQSearchMatch
} from '../types/pyq';
import { backupTracker } from './backupTracker';

// Configure a dedicated localforage instance for PYQ Practice using IndexedDB
const pyqStore = localforage.createInstance({
  name: 'UltimateJobPrep',
  storeName: 'pyq_practice_data',
  description: 'Stores large question sets, options, explanations and exam results in IndexedDB'
});

const SUBJECTS_KEY = 'pyq_subjects_list';
const EXAM_HISTORY_KEY = 'pyq_exam_history_list';
const MISTAKES_KEY = 'pyq_mistakes_bank';
const BOOKMARKS_KEY = 'pyq_bookmarks_list';
const CLEARED_KEY = 'pyq_explicitly_cleared';

// Default initial question sets for immediate practice
const DEFAULT_PYQ_SUBJECTS: PYQSubject[] = [
  {
    id: 'subj-bd-affairs',
    name: 'Bangladesh Affairs',
    bengaliName: 'বাংলাদেশ বিষয়াবলী',
    color: '#059669',
    created_at: new Date().toISOString(),
    topics: [
      {
        id: 'topic-liberation-war',
        name: '1971 Liberation War & Independence',
        description: 'Historic movements, declaration of independence, Mujibnagar government and Bir Sreshtho achievements.',
        created_at: new Date().toISOString(),
        modelSets: [
          {
            id: 'set-45th-bcs-bd',
            title: '45th BCS Preliminary - Liberation War Special',
            description: 'Curated 10 high-frequency questions with comprehensive historical explanations.',
            year: '2023',
            totalQuestions: 10,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            questions: [
              {
                id: 'q-bd-1',
                question: 'মুজিবনগর সরকার কোন তারিখে শপথ গ্রহণ করে?',
                options: ['১০ এপ্রিল ১৯৭১', '১৭ এপ্রিল ১৯৭১', '২৫ মার্চ ১৯৭১', '২৬ মার্চ ১৯৭১'],
                correct_answer: '১৭ এপ্রিল ১৯৭১',
                source: '45th BCS Preliminary (2023)',
                pattern: 'Direct Historical Fact',
                explanation: '১০ এপ্রিল ১৯৭১ সালে গঠিত হয়ে ১৭ এপ্রিল মেহেরপুরের বৈদ্যনাথতলার আম্রকাননে (বর্তমান মুজিবনগর) প্রথম বাংলাদেশ সরকার শপথ গ্রহণ করে।'
              },
              {
                id: 'q-bd-2',
                question: 'মুক্তিযুদ্ধের সময় বাংলাদেশকে কয়টি সেক্টরে বিভক্ত করা হয়েছিল?',
                options: ['৮টি', '৯টি', '১১টি', '৬৪টি'],
                correct_answer: '১১টি',
                source: '40th BCS & Primary Teacher Exam',
                pattern: 'High-Frequency BCS PYQ',
                explanation: 'মুক্তিযুদ্ধের সমরকৌশল ও পরিচালনার সুবিধার জন্য ১৯৭১ সালের জুলাই মাসে সমগ্র বাংলাদেশকে ১১টি সেক্টর এবং ৬৪টি সাব-সেক্টরে বিভক্ত করা হয়।'
              },
              {
                id: 'q-bd-3',
                question: 'কোন বীরশ্রেষ্ঠের মরদেহ পাকিস্তান থেকে এনে মিরপুর শহীদ বুদ্ধিজীবী কবরস্থানে সমাহিত করা হয়?',
                options: ['বীরশ্রেষ্ঠ মতিউর রহমান', 'বীরশ্রেষ্ঠ হামিদুর রহমান', 'বীরশ্রেষ্ঠ মোস্তফা কামাল', 'বীরশ্রেষ্ঠ নূর মোহাম্মদ শেখ'],
                correct_answer: 'বীরশ্রেষ্ঠ মতিউর রহমান',
                source: '43rd BCS Preliminary (2021)',
                pattern: 'BCS Core Pattern',
                explanation: 'ফ্লাইট লেফটেন্যান্ট বীরশ্রেষ্ঠ মতিউর রহমানের মরদেহ ২০০৬ সালের ২৪ জুন করাচি থেকে বাংলাদেশে ফিরিয়ে এনে রাষ্ট্রীয় মর্যাদায় মিরপুর শহীদ বুদ্ধিজীবী কবরস্থানে সমাহিত করা হয়।'
              },
              {
                id: 'q-bd-4',
                question: 'বাংলাদেশের স্বাধীনতার ঐতিহাসিক ঘোষণাপত্র (Proclamation of Independence) সংবিধানের কোন তফসিলে সংযোজিত?',
                options: ['পঞ্চম তফসিল', 'ষষ্ঠ তফসিল', 'সপ্তম তফসিল', 'চতুর্থ তফসিল'],
                correct_answer: 'সপ্তম তফসিল',
                source: '44th BCS Preliminary (2022)',
                pattern: 'Constitutional Fact Pattern',
                explanation: 'সংবিধানের সপ্তম তফসিলে ১৯৭১ সালের ১০ এপ্রিল জারিকৃত ঐতিহাসিক স্বাধীনতার ঘোষণাপত্র সন্নিবেশিত রয়েছে।'
              },
              {
                id: 'q-bd-5',
                question: '১৯৭১ সালে মুক্তিযুদ্ধের সময় নৌবাহিনীর পরিচালিত ঐতিহাসিক কমান্ডো অভিযানের সাংকেতিক নাম কী ছিল?',
                options: ['অপারেশন সার্চলাইট', 'অপারেশন জ্যাকপট', 'অপারেশন ক্লোজ ডোর', 'অপারেশন ওমেগা'],
                correct_answer: 'অপারেশন জ্যাকপট',
                source: '41st BCS & Bank Senior Officer',
                pattern: 'Combined Job PYQ',
                explanation: '১৯৭১ সালের ১৫ আগস্ট মধ্যরাতে চট্টগ্রাম ও মোংলা সমুদ্রবন্দর এবং চাঁদপুর ও নারায়ণগঞ্জ নদীবন্দরে একযোগে নৌ-কমান্ডোরা \'অপারেশন জ্যাকপট\' পরিচালনা করেন।'
              },
              {
                id: 'q-bd-6',
                question: 'বীরশ্রেষ্ঠ হামিদুর রহমানের সমাধি কোন জেলায় অবস্থিত?',
                options: ['ঢাকা', 'সিলেট', 'মৌলভীবাজার', 'ব্রাহ্মণবাড়িয়া'],
                correct_answer: 'ঢাকা',
                source: '38th BCS Preliminary',
                pattern: 'BCS Tricky Fact',
                explanation: 'বীরশ্রেষ্ঠ সিপাহী হামিদুর রহমানের মরদেহ ২০০৭ সালে ভারতের আমবাসা থেকে মিরপুর বুদ্ধিজীবী কবরস্থানে এনে সমাহিত করা হয়।'
              },
              {
                id: 'q-bd-7',
                question: 'মুক্তিযুদ্ধকালীন স্বাধীন বাংলা বেতার কেন্দ্র থেকে প্রচারিত জনপ্রিয় ব্যঙ্গাত্মক অনুষ্ঠান \'চরমপত্র\' কে রচনা ও পাঠ করতেন?',
                options: ['এম আর আখতার মুকুল', 'কামরুল হাসান', 'আলতাফ মাহমুদ', 'শামসুর রাহমান'],
                correct_answer: 'এম আর আখতার মুকুল',
                source: '37th BCS & Auditor Exam',
                pattern: 'PSC Repeated Question',
                explanation: 'চরমপত্র অনুষ্ঠানের মূল লেখক, পরিকল্পক ও পাঠক ছিলেন বীর মুক্তিযোদ্ধা এম আর আখতার মুকুল।'
              },
              {
                id: 'q-bd-8',
                question: '১৯৭১ সালের ৭ই মার্চের ঐতিহাসিক ভাষণে বঙ্গবন্ধু কয়টি শর্ত উপস্থাপন করেছিলেন?',
                options: ['২টি', '৩টি', '৪টি', '৬টি'],
                correct_answer: '৪টি',
                source: '45th BCS Preliminary (2023)',
                pattern: 'Analytical Numerical Fact',
                explanation: 'বঙ্গবন্ধু ৪টি শর্ত উপস্থাপন করেছিলেন: অবিলম্বে সামরিক আইন প্রত্যাহার, সেনাবাহিনীকে ব্যারাকে ফিরিয়ে নেওয়া, গণহত্যার তদন্ত এবং নির্বাচিত প্রতিনিধিদের কাছে ক্ষমতা হস্তান্তর।'
              },
              {
                id: 'q-bd-9',
                question: 'মুক্তিযুদ্ধের সর্বাধিনায়ক (Commander-in-Chief) কে ছিলেন?',
                options: ['জেনারেল এম এ জি ওসমানী', 'বঙ্গবন্ধু শেখ মুজিবুর রহমান', 'তাজউদ্দীন আহমদ', 'মেজর জিয়াউর রহমান'],
                correct_answer: 'বঙ্গবন্ধু শেখ মুজিবুর রহমান',
                source: '42nd BCS (Special) & NSI',
                pattern: 'Conceptual Distinction',
                explanation: 'মুক্তিযুদ্ধের সশস্ত্র বাহিনীর সর্বাধিনায়ক ছিলেন রাষ্ট্রপতি বঙ্গবন্ধু শেখ মুজিবুর রহমান এবং প্রধান সেনাপতি ছিলেন জেনারেল এম এ জি ওসমানী।'
              },
              {
                id: 'q-bd-10',
                question: 'বাংলাদেশের বিজয় দিবসে (১৬ ডিসেম্বর ১৯৭১) পাকিস্তানি বাহিনীর পক্ষে কে আত্মসমর্পণ দলিলে স্বাক্ষর করেন?',
                options: ['লেফটেন্যান্ট জেনারেল এ এ কে নিয়াজী', 'জেনারেল ইয়াহিয়া খান', 'টিক্কা খান', 'রাও ফরমান আলী'],
                correct_answer: 'লেফটেন্যান্ট জেনারেল এ এ কে নিয়াজী',
                source: '35th BCS & Ministry Exam',
                pattern: 'Direct Historical Fact',
                explanation: 'রেসকোর্স ময়দানে পাকিস্তান সেনাবাহিনীর পক্ষে লেফটেন্যান্ট জেনারেল নিয়াজী যৌথ কমান্ডের পক্ষে লেফটেন্যান্ট জেনারেল জগজিৎ সিং অরোরা-এর কাছে আত্মসমর্পণ করেন।'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'subj-english-lang',
    name: 'English Language',
    bengaliName: 'ইংরেজি ভাষা ও সাহিত্য',
    color: '#2563eb',
    created_at: new Date().toISOString(),
    topics: [
      {
        id: 'topic-english-grammar',
        name: 'Grammar Core & Syntax',
        description: 'Parts of speech, subject-verb agreement, idioms, and appropriate prepositions.',
        created_at: new Date().toISOString(),
        modelSets: [
          {
            id: 'set-bank-officer-en',
            title: 'Combined 10 Banks Officer - High Yield Grammar Set',
            description: 'Repeated questions from Bankers Selection Committee exams.',
            year: '2022',
            totalQuestions: 5,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            questions: [
              {
                id: 'q-en-1',
                question: 'Choose the correct sentence regarding Subject-Verb Agreement:',
                options: [
                  'Neither of the two candidates have been selected.',
                  'Neither of the two candidates has been selected.',
                  'Neither of the two candidates were been selected.',
                  'Neither of the two candidates are being selected.'
                ],
                correct_answer: 'Neither of the two candidates has been selected.',
                source: 'Combined 10 Banks Senior Officer (2022)',
                pattern: 'Bank Grammar Correction',
                explanation: '\'Neither of\' takes a singular verb. Therefore, \'has been selected\' is the grammatically correct choice.'
              },
              {
                id: 'q-en-2',
                question: 'What is the synonym of the word \'EPHEMERAL\'?',
                options: ['Eternal', 'Transient', 'Permanent', 'Perpetual'],
                correct_answer: 'Transient',
                source: 'Bangladesh Bank AD (2021)',
                pattern: 'GRE / Bank Vocabulary',
                explanation: '\'Ephemeral\' means lasting for a very short time. \'Transient\' and \'fleeting\' are direct synonyms.'
              },
              {
                id: 'q-en-3',
                question: 'He died ________ cancer.',
                options: ['from', 'of', 'by', 'with'],
                correct_answer: 'of',
                source: '41st BCS & Primary Assistant Teacher',
                pattern: 'Appropriate Preposition',
                explanation: 'When someone dies of an illness or disease (e.g. cancer, cholera, malaria), the preposition \'of\' is used.'
              },
              {
                id: 'q-en-4',
                question: 'What is the meaning of the idiom \'At a stone\'s throw\'?',
                options: ['Very far away', 'At a very short distance', 'Under heavy fire', 'In deep trouble'],
                correct_answer: 'At a very short distance',
                source: 'Sonali Bank Officer (Cash) 2019',
                pattern: 'Idioms & Phrases Pattern',
                explanation: '\'At a stone\'s throw\' is an idiom meaning very close or nearby.'
              },
              {
                id: 'q-en-5',
                question: 'Identify the part of speech of the underlined word: "He walked *around* the lake."',
                options: ['Adverb', 'Preposition', 'Conjunction', 'Adjective'],
                correct_answer: 'Preposition',
                source: '44th BCS Preliminary (2022)',
                pattern: 'BCS Functional Grammar',
                explanation: 'In this sentence, \'around\' shows the relationship between the verb \'walked\' and the object \'the lake\', making it a preposition.'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'subj-ict-science',
    name: 'ICT & Computer Science',
    bengaliName: 'কম্পিউটার ও তথ্যপ্রযুক্তি',
    color: '#0284c7',
    created_at: new Date().toISOString(),
    topics: [
      {
        id: 'topic-computer-architecture',
        name: 'Hardware, Memory & Cybersecurity',
        description: 'CPU registers, RAM/ROM, OSI model, IP addressing, and cryptography.',
        created_at: new Date().toISOString(),
        modelSets: [
          {
            id: 'set-bcs-ict-2023',
            title: 'BCS Preliminary - Computer & ICT Repeated PYQs',
            description: 'Core concepts frequently tested in preliminary examinations.',
            year: '2023',
            totalQuestions: 5,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            questions: [
              {
                id: 'q-ict-1',
                question: 'Which type of memory is the fastest inside a modern computer architecture?',
                options: ['ROM', 'Cache Memory', 'Register', 'Virtual Memory'],
                correct_answer: 'Register',
                source: '45th BCS & BB IT Officer',
                pattern: 'Computer Architecture MCQ',
                explanation: 'CPU Registers are the fastest and smallest memory units located directly inside the microprocessor, followed by L1/L2/L3 Cache and RAM.'
              },
              {
                id: 'q-ict-2',
                question: 'How many layers are there in the OSI (Open Systems Interconnection) reference model?',
                options: ['4', '5', '7', '8'],
                correct_answer: '7',
                source: '43rd BCS Preliminary (2021)',
                pattern: 'Networking Fundamentals',
                explanation: 'The OSI model has 7 layers: Physical, Data Link, Network, Transport, Session, Presentation, and Application.'
              },
              {
                id: 'q-ict-3',
                question: 'What is the decimal equivalent of the binary number (1011)₂?',
                options: ['9', '11', '13', '15'],
                correct_answer: '11',
                source: '40th BCS Preliminary',
                pattern: 'Number System Conversion',
                explanation: '1×2³ + 0×2² + 1×2¹ + 1×2⁰ = 8 + 0 + 2 + 1 = 11.'
              },
              {
                id: 'q-ict-4',
                question: 'Which protocol is primarily used for securely transferring encrypted web pages over the Internet?',
                options: ['HTTP', 'FTP', 'HTTPS', 'SMTP'],
                correct_answer: 'HTTPS',
                source: 'Combined Bank Assistant Programmer',
                pattern: 'Cybersecurity & Protocols',
                explanation: 'HTTPS (Hypertext Transfer Protocol Secure) encrypts communications using TLS/SSL to protect sensitive data.'
              },
              {
                id: 'q-ict-5',
                question: 'What does SSD stand for in modern storage hardware?',
                options: ['Solid State Drive', 'System Storage Device', 'Static Silicon Disk', 'Speed System Driver'],
                correct_answer: 'Solid State Drive',
                source: '44th BCS & NTRCA ICT',
                pattern: 'Hardware Abbreviation',
                explanation: 'SSD stands for Solid State Drive, utilizing flash memory rather than magnetic platters.'
              }
            ]
          }
        ]
      }
    ]
  }
];

export const pyqStorage = {
  /**
   * Load all subjects with nested topics and model sets from IndexedDB
   */
  async getSubjects(): Promise<PYQSubject[]> {
    try {
      const data = await pyqStore.getItem<PYQSubject[]>(SUBJECTS_KEY);
      const wasCleared = await pyqStore.getItem<boolean>(CLEARED_KEY);

      if (wasCleared) {
        return Array.isArray(data) ? data : [];
      }

      if (!data || !Array.isArray(data) || data.length === 0) {
        // Initialize with default high-quality question bank
        await pyqStore.setItem(SUBJECTS_KEY, DEFAULT_PYQ_SUBJECTS);
        return DEFAULT_PYQ_SUBJECTS;
      }

      // Hydrate missing source/pattern fields on default seed questions for existing users
      const seedQuestionLookup = new Map<string, { source?: string; pattern?: string }>();
      DEFAULT_PYQ_SUBJECTS.forEach(s =>
        s.topics.forEach(t =>
          t.modelSets.forEach(m =>
            m.questions.forEach(q => {
              if (q.source || q.pattern) {
                seedQuestionLookup.set(q.id, { source: q.source, pattern: q.pattern });
              }
            })
          )
        )
      );

      let modified = false;
      data.forEach(s =>
        s.topics?.forEach(t =>
          t.modelSets?.forEach(m =>
            m.questions?.forEach(q => {
              const seedMeta = seedQuestionLookup.get(q.id);
              if (seedMeta) {
                if (!q.source && seedMeta.source) {
                  q.source = seedMeta.source;
                  modified = true;
                }
                if (!q.pattern && seedMeta.pattern) {
                  q.pattern = seedMeta.pattern;
                  modified = true;
                }
              }
            })
          )
        )
      );

      if (modified) {
        await pyqStore.setItem(SUBJECTS_KEY, data);
      }

      return data;
    } catch (e) {
      console.error('Error fetching subjects from IndexedDB:', e);
      return DEFAULT_PYQ_SUBJECTS;
    }
  },

  /**
   * Save all subjects to IndexedDB
   */
  async saveSubjects(subjects: PYQSubject[], trackChange = true): Promise<void> {
    if (subjects.length > 0) {
      await pyqStore.removeItem(CLEARED_KEY);
    }
    await pyqStore.setItem(SUBJECTS_KEY, subjects);
    if (trackChange) {
      backupTracker.recordChange(1);
    }
  },

  /**
   * Add a new subject
   */
  async addSubject(name: string, bengaliName?: string, color?: string): Promise<PYQSubject> {
    const subjects = await this.getSubjects();
    const newSubject: PYQSubject = {
      id: `subj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      bengaliName: bengaliName?.trim() || name.trim(),
      color: color || '#2563eb',
      created_at: new Date().toISOString(),
      topics: []
    };
    subjects.push(newSubject);
    await this.saveSubjects(subjects);
    return newSubject;
  },

  /**
   * Edit subject
   */
  async editSubject(subjectId: string, name: string, bengaliName?: string, color?: string): Promise<boolean> {
    const subjects = await this.getSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return false;
    subj.name = name.trim();
    if (bengaliName) subj.bengaliName = bengaliName.trim();
    if (color) subj.color = color;
    await this.saveSubjects(subjects);
    return true;
  },

  /**
   * Delete subject
   */
  async deleteSubject(subjectId: string): Promise<boolean> {
    const subjects = await this.getSubjects();
    const updated = subjects.filter(s => s.id !== subjectId);
    await this.saveSubjects(updated);
    return true;
  },

  /**
   * Add a topic inside a subject
   */
  async addTopic(subjectId: string, name: string, description?: string): Promise<PYQTopic | null> {
    const subjects = await this.getSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return null;

    const newTopic: PYQTopic = {
      id: `topic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      description: description?.trim() || '',
      created_at: new Date().toISOString(),
      modelSets: []
    };
    subj.topics.push(newTopic);
    await this.saveSubjects(subjects);
    return newTopic;
  },

  /**
   * Edit topic
   */
  async editTopic(subjectId: string, topicId: string, name: string, description?: string): Promise<boolean> {
    const subjects = await this.getSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return false;
    const top = subj.topics.find(t => t.id === topicId);
    if (!top) return false;
    top.name = name.trim();
    if (description !== undefined) top.description = description.trim();
    await this.saveSubjects(subjects);
    return true;
  },

  /**
   * Delete topic
   */
  async deleteTopic(subjectId: string, topicId: string): Promise<boolean> {
    const subjects = await this.getSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return false;
    subj.topics = subj.topics.filter(t => t.id !== topicId);
    await this.saveSubjects(subjects);
    return true;
  },

  /**
   * Add a Model Set to a Topic
   */
  async addModelSet(
    subjectId: string,
    topicId: string,
    modelSetData: {
      title: string;
      description?: string;
      year?: string;
      questions: PYQQuestion[];
    }
  ): Promise<PYQModelSet | null> {
    const subjects = await this.getSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return null;
    const top = subj.topics.find(t => t.id === topicId);
    if (!top) return null;

    const newSet: PYQModelSet = {
      id: `set-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: modelSetData.title.trim(),
      description: modelSetData.description?.trim() || '',
      year: modelSetData.year || new Date().getFullYear().toString(),
      totalQuestions: modelSetData.questions.length,
      questions: modelSetData.questions,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    top.modelSets.push(newSet);
    await this.saveSubjects(subjects);
    return newSet;
  },

  /**
   * Delete a Model Set
   */
  async deleteModelSet(subjectId: string, topicId: string, modelSetId: string): Promise<boolean> {
    const subjects = await this.getSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return false;
    const top = subj.topics.find(t => t.id === topicId);
    if (!top) return false;

    top.modelSets = top.modelSets.filter(m => m.id !== modelSetId);
    await this.saveSubjects(subjects);
    return true;
  },

  /**
   * Edit a Model Set (title, description, year)
   */
  async editModelSet(
    subjectId: string,
    topicId: string,
    modelSetId: string,
    data: { title: string; description?: string; year?: string }
  ): Promise<boolean> {
    const subjects = await this.getSubjects();
    const subj = subjects.find(s => s.id === subjectId);
    if (!subj) return false;
    const top = subj.topics.find(t => t.id === topicId);
    if (!top) return false;
    const mSet = top.modelSets.find(m => m.id === modelSetId);
    if (!mSet) return false;

    mSet.title = data.title.trim();
    if (data.description !== undefined) mSet.description = data.description.trim();
    if (data.year !== undefined) mSet.year = data.year.trim();
    mSet.updated_at = new Date().toISOString();

    await this.saveSubjects(subjects);
    return true;
  },

  /**
   * Flexible JSON parser supporting multiple formats for Question Sets
   */
  parseModelSetJSON(jsonText: string): { title: string; description?: string; year?: string; questions: PYQQuestion[] } {
    let raw: any;
    try {
      raw = JSON.parse(jsonText);
    } catch (e: any) {
      throw new Error('Invalid JSON format: ' + e.message);
    }

    let title = 'Imported PYQ Model Set';
    let description = '';
    let year = new Date().getFullYear().toString();
    let rawQuestions: any[] = [];

    if (Array.isArray(raw)) {
      rawQuestions = raw;
    } else if (raw && typeof raw === 'object') {
      if (raw.title && typeof raw.title === 'string') title = raw.title;
      if (raw.description && typeof raw.description === 'string') description = raw.description;
      if (raw.year) year = String(raw.year);

      if (Array.isArray(raw.questions)) {
        rawQuestions = raw.questions;
      } else if (Array.isArray(raw.mcqs)) {
        rawQuestions = raw.mcqs;
      } else if (Array.isArray(raw.items)) {
        rawQuestions = raw.items;
      }
    }

    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      throw new Error('Could not find any questions array in the JSON file. Ensure you provide a "questions" list.');
    }

    const normalizedQuestions: PYQQuestion[] = rawQuestions.map((q: any, idx: number) => {
      const qText = q.question || q.text || q.prompt || q.q || `Question ${idx + 1}`;
      let optionsList: string[] = [];

      // 1. If options is an array
      if (Array.isArray(q.options)) {
        optionsList = q.options.map(o => String(o).trim());
      } else if (q.options && typeof q.options === 'object') {
        // e.g. { "A": "...", "B": "..." }
        optionsList = Object.values(q.options).map(o => String(o).trim());
      } else if (q.optionA || q.a || q.option_a) {
        // e.g. optionA, optionB, etc.
        const optA = q.optionA || q.a || q.option_a;
        const optB = q.optionB || q.b || q.option_b;
        const optC = q.optionC || q.c || q.option_c;
        const optD = q.optionD || q.d || q.option_d;
        [optA, optB, optC, optD].filter(Boolean).forEach(val => optionsList.push(String(val).trim()));
      }

      if (optionsList.length < 2) {
        throw new Error(`Question #${idx + 1} ("${qText.substring(0, 30)}...") does not have at least 2 options.`);
      }

      // Determine correct answer
      let correctAns = q.correct_answer ?? q.answer ?? q.correct ?? q.right_answer ?? '';
      if (typeof correctAns === 'number' && correctAns >= 0 && correctAns < optionsList.length) {
        correctAns = optionsList[correctAns];
      } else {
        correctAns = String(correctAns).trim();
        // Check Bengali single letters (ক, খ, গ, ঘ, ঙ) or English (A, B, C, D, E)
        const cleanLetter = correctAns.replace(/^[\(\[\s]+|[\)\]\.\:\s]+$/g, '');
        const bengaliLetters = ['ক', 'খ', 'গ', 'ঘ', 'ঙ'];
        const bengaliIdx = bengaliLetters.indexOf(cleanLetter);

        if (bengaliIdx >= 0 && bengaliIdx < optionsList.length) {
          correctAns = optionsList[bengaliIdx];
        } else if (/^[a-e]$/i.test(cleanLetter)) {
          const letterIndex = cleanLetter.toUpperCase().charCodeAt(0) - 65;
          if (letterIndex >= 0 && letterIndex < optionsList.length) {
            correctAns = optionsList[letterIndex];
          }
        } else {
          // Match if an option starts with the given letter/marker prefix (e.g. "ঘ." or "ঘ)")
          const prefixMatch = optionsList.find(o => {
            const trimmedOpt = o.trim();
            return (
              trimmedOpt.startsWith(`${cleanLetter}.`) ||
              trimmedOpt.startsWith(`${cleanLetter})`) ||
              trimmedOpt.startsWith(`(${cleanLetter})`)
            );
          });
          if (prefixMatch) {
            correctAns = prefixMatch;
          }
        }
      }

      // Match exact option text OR option text stripped of "ক. " / "A. " / "1. " prefix
      const stripOptionPrefix = (str: string) =>
        str.replace(/^[\(\[]?(?:[কখগঘঙ]|[a-eA-E]|[০-৯]+|\d+)[\)\.\:\-\s]+\s*/, '').trim().toLowerCase();

      const matched =
        optionsList.find(o => o.toLowerCase() === correctAns.toLowerCase()) ||
        optionsList.find(o => stripOptionPrefix(o) === stripOptionPrefix(correctAns));

      if (matched) {
        correctAns = matched;
      } else if (!correctAns) {
        correctAns = optionsList[0]; // fallback
      }

      const explanation = q.explanation || q.details || q.solution || q.note || '';

      // Read singular "tag" field (e.g. "১৪তম শিক্ষক নিবন্ধন") as source
      const tagValue = Array.isArray(q.tag)
        ? q.tag.filter(Boolean).join(', ')
        : typeof q.tag === 'string'
        ? q.tag.trim()
        : '';

      // Extract question source (previous exam name / tag / origin / year)
      let rawSource =
        q.source ||
        tagValue ||
        q.exam_source ||
        q.examSource ||
        q.exam ||
        q.exam_name ||
        q.examName ||
        q.appeared_in ||
        q.appearedIn ||
        q.reference ||
        q.ref ||
        q.origin ||
        q.board ||
        q.from ||
        q.past_exam ||
        q.pastExam ||
        q.source_exam ||
        q.meta?.source ||
        q.metadata?.source ||
        (!Array.isArray(raw) && raw && typeof raw === 'object' ? (raw.source || raw.tag || raw.exam_source || raw.exam) : '') ||
        '';

      let sourceStr = rawSource ? String(rawSource).trim() : '';
      const qYear = q.year || q.exam_year || q.examYear;
      if (qYear) {
        const yearStr = String(qYear).trim();
        if (sourceStr && !sourceStr.includes(yearStr)) {
          sourceStr = `${sourceStr} (${yearStr})`;
        } else if (!sourceStr) {
          sourceStr = yearStr;
        }
      }

      // Extract question pattern (exam style / question pattern / category)
      const rawPattern =
        q.pattern ||
        q.question_pattern ||
        q.questionPattern ||
        q.exam_pattern ||
        q.examPattern ||
        q.style ||
        q.format ||
        q.question_type ||
        q.questionType ||
        q.category ||
        q.level ||
        q.meta?.pattern ||
        q.metadata?.pattern ||
        (!Array.isArray(raw) && raw && typeof raw === 'object' ? (raw.pattern || raw.question_pattern) : '') ||
        (Array.isArray(q.tags) && q.tags.length > 0 ? q.tags.join(' • ') : '') ||
        '';

      const patternStr = rawPattern ? String(rawPattern).trim() : '';

      return {
        id: q.id ? String(q.id) : `q-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
        question: String(qText).trim(),
        options: optionsList,
        correct_answer: correctAns,
        explanation: explanation ? String(explanation).trim() : undefined,
        source: sourceStr || undefined,
        pattern: patternStr || undefined,
        marks: typeof q.marks === 'number' ? q.marks : 1
      };
    });

    return {
      title,
      description,
      year,
      questions: normalizedQuestions
    };
  },

  /**
   * Load past exam results from IndexedDB
   */
  async getExamHistory(): Promise<PYQExamResult[]> {
    try {
      const history = await pyqStore.getItem<PYQExamResult[]>(EXAM_HISTORY_KEY);
      if (!history || !Array.isArray(history)) return [];
      return history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } catch (e) {
      console.error('Error fetching exam history from IndexedDB:', e);
      return [];
    }
  },

  /**
   * Save a completed exam result to IndexedDB
   */
  async saveExamResult(result: PYQExamResult): Promise<void> {
    const history = await this.getExamHistory();
    history.unshift(result);
    // Keep max 200 past results
    const trimmed = history.slice(0, 200);
    await pyqStore.setItem(EXAM_HISTORY_KEY, trimmed);
    backupTracker.recordChange(1);
  },

  /**
   * Delete an exam result
   */
  async deleteExamResult(id: string): Promise<boolean> {
    const history = await this.getExamHistory();
    const updated = history.filter(h => h.id !== id);
    await pyqStore.setItem(EXAM_HISTORY_KEY, updated);
    backupTracker.recordChange(1);
    return true;
  },

  /**
   * Load mistake bank from IndexedDB
   */
  async getMistakes(): Promise<PYQMistake[]> {
    try {
      const mistakes = await pyqStore.getItem<PYQMistake[]>(MISTAKES_KEY);
      if (!mistakes || !Array.isArray(mistakes)) return [];
      return mistakes;
    } catch (e) {
      console.error('Error fetching PYQ mistakes:', e);
      return [];
    }
  },

  /**
   * Save mistakes list to IndexedDB
   */
  async saveMistakes(mistakes: PYQMistake[], trackChange = true): Promise<void> {
    await pyqStore.setItem(MISTAKES_KEY, mistakes);
    if (trackChange) {
      backupTracker.recordChange(1);
    }
  },

  /**
   * Auto record mistakes from a completed exam (supports mixed custom mocks via question-level subjectName)
   */
  async addMistakesFromExam(result: PYQExamResult): Promise<void> {
    try {
      const existingMistakes = await this.getMistakes();
      const newMistakes = [...existingMistakes];

      result.questionsSnapshot.forEach(q => {
        const userAns = result.userAnswers[q.id];
        const actualSubjectName = q.subjectName || result.subjectName;
        const actualTopicName = q.topicName || result.topicName;
        const actualModelSetTitle = q.modelSetTitle || result.modelSetTitle;

        // Only record if answered and wrong
        if (userAns && userAns.trim().toLowerCase() !== q.correct_answer.trim().toLowerCase()) {
          const existingIdx = newMistakes.findIndex(
            m =>
              m.questionId === q.id ||
              (m.question.trim().toLowerCase() === q.question.trim().toLowerCase() &&
                m.subjectName.toLowerCase() === actualSubjectName.toLowerCase())
          );
          if (existingIdx >= 0) {
            newMistakes[existingIdx].timesWrong = (newMistakes[existingIdx].timesWrong || 1) + 1;
            newMistakes[existingIdx].userWrongAnswer = userAns;
            newMistakes[existingIdx].addedAt = new Date().toISOString();
            if (q.source && !newMistakes[existingIdx].source) newMistakes[existingIdx].source = q.source;
            if (q.pattern && !newMistakes[existingIdx].pattern) newMistakes[existingIdx].pattern = q.pattern;
          } else {
            newMistakes.unshift({
              id: `mistake-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              questionId: q.id,
              subjectName: actualSubjectName,
              topicName: actualTopicName,
              modelSetTitle: actualModelSetTitle,
              question: q.question,
              options: q.options,
              correct_answer: q.correct_answer,
              userWrongAnswer: userAns,
              explanation: q.explanation,
              source: q.source,
              pattern: q.pattern,
              marks: q.marks || 1,
              addedAt: new Date().toISOString(),
              timesWrong: 1
            });
          }
        }
      });

      await this.saveMistakes(newMistakes);
    } catch (err) {
      console.error('Error recording PYQ mistakes:', err);
    }
  },

  /**
   * Remove a single mistake by ID
   */
  async deleteMistake(id: string): Promise<boolean> {
    const mistakes = await this.getMistakes();
    const updated = mistakes.filter(m => m.id !== id);
    await this.saveMistakes(updated);
    return true;
  },

  /**
   * Clear all mistakes for a given subject
   */
  async clearSubjectMistakes(subjectName: string): Promise<boolean> {
    const mistakes = await this.getMistakes();
    const updated = mistakes.filter(m => m.subjectName.toLowerCase() !== subjectName.toLowerCase());
    await this.saveMistakes(updated);
    return true;
  },

  // ==================== BOOKMARKS ====================

  async getBookmarks(): Promise<PYQBookmark[]> {
    try {
      const list = await pyqStore.getItem<PYQBookmark[]>(BOOKMARKS_KEY);
      if (!list || !Array.isArray(list)) return [];
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      console.error('Error fetching PYQ bookmarks:', e);
      return [];
    }
  },

  async saveBookmarks(bookmarks: PYQBookmark[], trackChange = true): Promise<void> {
    await pyqStore.setItem(BOOKMARKS_KEY, bookmarks);
    if (trackChange) {
      backupTracker.recordChange(1);
    }
  },

  async toggleBookmark(payload: {
    question: PYQQuestion;
    subjectId?: string;
    subjectName: string;
    topicId?: string;
    topicName: string;
    modelSetId?: string;
    modelSetTitle: string;
  }): Promise<{ bookmarked: boolean; bookmarks: PYQBookmark[] }> {
    const list = await this.getBookmarks();
    const qNorm = payload.question.question.trim().toLowerCase();
    const existingIdx = list.findIndex(
      b => b.questionId === payload.question.id || b.question.trim().toLowerCase() === qNorm
    );

    if (existingIdx >= 0) {
      list.splice(existingIdx, 1);
      await this.saveBookmarks(list);
      return { bookmarked: false, bookmarks: list };
    } else {
      const item: PYQBookmark = {
        id: `bmk-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        questionId: payload.question.id,
        subjectId: payload.subjectId,
        subjectName: payload.question.subjectName || payload.subjectName,
        topicId: payload.topicId,
        topicName: payload.question.topicName || payload.topicName,
        modelSetId: payload.modelSetId,
        modelSetTitle: payload.question.modelSetTitle || payload.modelSetTitle,
        question: payload.question.question,
        options: payload.question.options,
        correct_answer: payload.question.correct_answer,
        explanation: payload.question.explanation,
        source: payload.question.source,
        pattern: payload.question.pattern,
        marks: payload.question.marks || 1,
        personalNote: '',
        createdAt: new Date().toISOString()
      };
      list.unshift(item);
      await this.saveBookmarks(list);
      return { bookmarked: true, bookmarks: list };
    }
  },

  async updateBookmarkNote(id: string, personalNote: string): Promise<PYQBookmark[]> {
    const list = await this.getBookmarks();
    const target = list.find(b => b.id === id);
    if (target) {
      target.personalNote = personalNote.trim();
      await this.saveBookmarks(list);
    }
    return list;
  },

  async deleteBookmark(id: string): Promise<PYQBookmark[]> {
    const list = await this.getBookmarks();
    const updated = list.filter(b => b.id !== id);
    await this.saveBookmarks(updated);
    return updated;
  },

  // ==================== GLOBAL SEARCH ====================

  async searchAllQuestions(
    query: string,
    filters?: { subjectId?: string; onlyBookmarked?: boolean }
  ): Promise<PYQSearchMatch[]> {
    const [subjects, bookmarks] = await Promise.all([
      this.getSubjects(),
      filters?.onlyBookmarked ? this.getBookmarks() : Promise.resolve([])
    ]);

    const q = query.trim().toLowerCase();
    const bookmarkSet = new Set(bookmarks.map(b => b.question.trim().toLowerCase()));
    const bookmarkIdSet = new Set(bookmarks.map(b => b.questionId));
    const matches: PYQSearchMatch[] = [];

    for (const subj of subjects) {
      if (filters?.subjectId && filters.subjectId !== 'all' && subj.id !== filters.subjectId) {
        continue;
      }
      for (const topic of subj.topics || []) {
        for (const mSet of topic.modelSets || []) {
          for (const item of mSet.questions || []) {
            if (filters?.onlyBookmarked) {
              const isBmk = bookmarkIdSet.has(item.id) || bookmarkSet.has(item.question.trim().toLowerCase());
              if (!isBmk) continue;
            }

            if (q) {
              const haystacks = [
                item.question,
                ...(item.options || []),
                item.correct_answer,
                item.explanation || '',
                item.source || '',
                item.pattern || '',
                mSet.title,
                topic.name,
                subj.name,
                subj.bengaliName || ''
              ];
              const hit = haystacks.some(h => String(h).toLowerCase().includes(q));
              if (!hit) continue;
            }

            matches.push({
              question: {
                ...item,
                subjectName: subj.name,
                topicName: topic.name,
                modelSetTitle: mSet.title
              },
              subjectId: subj.id,
              subjectName: subj.name,
              subjectColor: subj.color,
              topicId: topic.id,
              topicName: topic.name,
              modelSetId: mSet.id,
              modelSetTitle: mSet.title,
              modelSetYear: mSet.year
            });
          }
        }
      }
    }

    return matches;
  },

  // ==================== CUSTOM FULL-LENGTH MOCK TEST BUILDER ====================

  async buildCustomMockSet(
    allocations: Array<{ subjectId: string; count: number }>,
    options: { title?: string; shuffle?: boolean; prioritizeMistakes?: boolean } = {}
  ): Promise<PYQModelSet> {
    const [subjects, mistakes] = await Promise.all([
      this.getSubjects(),
      options.prioritizeMistakes ? this.getMistakes() : Promise.resolve([])
    ]);

    const mistakeTextSet = new Set(mistakes.map(m => m.question.trim().toLowerCase()));
    const pickedQuestions: PYQQuestion[] = [];
    const seenQuestions = new Set<string>();

    for (const alloc of allocations) {
      if (alloc.count <= 0) continue;
      const subj = subjects.find(s => s.id === alloc.subjectId);
      if (!subj) continue;

      const pool: PYQQuestion[] = [];
      for (const topic of subj.topics || []) {
        for (const mSet of topic.modelSets || []) {
          for (const q of mSet.questions || []) {
            pool.push({
              ...q,
              // Ensure unique ID even across sets and preserve original subject for Mistake Bank routing
              id: `${subj.id}::${q.id}::${Math.random().toString(36).substring(2, 6)}`,
              subjectName: subj.name,
              topicName: topic.name,
              modelSetTitle: mSet.title,
              source: q.source || (mSet.year ? `${mSet.title} (${mSet.year})` : mSet.title)
            });
          }
        }
      }

      // Shuffle pool first
      const shuffledPool = [...pool].sort(() => Math.random() - 0.5);

      // If prioritizeMistakes, bubble mistake questions to the front
      const orderedPool = options.prioritizeMistakes
        ? [
            ...shuffledPool.filter(q => mistakeTextSet.has(q.question.trim().toLowerCase())),
            ...shuffledPool.filter(q => !mistakeTextSet.has(q.question.trim().toLowerCase()))
          ]
        : shuffledPool;

      let taken = 0;
      for (const q of orderedPool) {
        if (taken >= alloc.count) break;
        const norm = q.question.trim().toLowerCase();
        if (seenQuestions.has(norm)) continue;
        seenQuestions.add(norm);
        pickedQuestions.push(q);
        taken++;
      }
    }

    const finalQuestions = options.shuffle !== false ? pickedQuestions.sort(() => Math.random() - 0.5) : pickedQuestions;
    const title = options.title?.trim() || `Custom Mixed Mock Test (${finalQuestions.length} Qs)`;

    return {
      id: `custom-mock-${Date.now()}`,
      title,
      description: `Custom full-length mock exam drawn from ${allocations.filter(a => a.count > 0).length} subjects.`,
      year: new Date().getFullYear().toString(),
      totalQuestions: finalQuestions.length,
      questions: finalQuestions,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  },

  /**
   * Export all PYQ data for global backup
   */
  async exportAllPYQData(): Promise<PYQBackupPayload> {
    const subjects = await this.getSubjects();
    const examHistory = await this.getExamHistory();
    const mistakes = await this.getMistakes();
    const bookmarks = await this.getBookmarks();
    return {
      subjects,
      examHistory,
      mistakes,
      bookmarks
    };
  },

  /**
   * Import and restore PYQ data from backup file
   */
  async importPYQData(
    data: any,
    mergeOption: 'merge' | 'replace' = 'merge'
  ): Promise<{ subjectsCount: number; setsCount: number; questionsCount: number; mistakesCount: number; bookmarksCount: number }> {
    if (!data) return { subjectsCount: 0, setsCount: 0, questionsCount: 0, mistakesCount: 0, bookmarksCount: 0 };

    const incomingSubjects: PYQSubject[] = Array.isArray(data.subjects)
      ? data.subjects
      : Array.isArray(data.pyq_subjects)
      ? data.pyq_subjects
      : [];

    const incomingHistory: PYQExamResult[] = Array.isArray(data.examHistory)
      ? data.examHistory
      : Array.isArray(data.pyq_exam_history)
      ? data.pyq_exam_history
      : [];

    const incomingMistakes: PYQMistake[] = Array.isArray(data.mistakes)
      ? data.mistakes
      : Array.isArray(data.pyq_mistakes)
      ? data.pyq_mistakes
      : [];

    const incomingBookmarks: PYQBookmark[] = Array.isArray(data.bookmarks)
      ? data.bookmarks
      : Array.isArray(data.pyq_bookmarks)
      ? data.pyq_bookmarks
      : [];

    let finalSubjects: PYQSubject[] = [];
    let finalHistory: PYQExamResult[] = [];
    let finalMistakes: PYQMistake[] = [];
    let finalBookmarks: PYQBookmark[] = [];

    if (mergeOption === 'replace') {
      finalSubjects = incomingSubjects;
      finalHistory = incomingHistory;
      finalMistakes = incomingMistakes;
      finalBookmarks = incomingBookmarks;
    } else {
      // Merge mode
      const existingSubjects = await this.getSubjects();
      finalSubjects = [...existingSubjects];

      for (const incSub of incomingSubjects) {
        const existSub = finalSubjects.find(s => s.id === incSub.id || s.name.toLowerCase() === incSub.name.toLowerCase());
        if (!existSub) {
          finalSubjects.push(incSub);
        } else {
          for (const incTop of incSub.topics || []) {
            const existTop = existSub.topics.find(t => t.id === incTop.id || t.name.toLowerCase() === incTop.name.toLowerCase());
            if (!existTop) {
              existSub.topics.push(incTop);
            } else {
              for (const incSet of incTop.modelSets || []) {
                const existSet = existTop.modelSets.find(m => m.id === incSet.id || m.title.toLowerCase() === incSet.title.toLowerCase());
                if (!existSet) {
                  existTop.modelSets.push(incSet);
                }
              }
            }
          }
        }
      }

      const existingHistory = await this.getExamHistory();
      finalHistory = [...existingHistory];
      for (const incHist of incomingHistory) {
        if (!finalHistory.some(h => h.id === incHist.id)) {
          finalHistory.push(incHist);
        }
      }

      const existingMistakes = await this.getMistakes();
      finalMistakes = [...existingMistakes];
      for (const incM of incomingMistakes) {
        if (!finalMistakes.some(m => m.id === incM.id || m.questionId === incM.questionId)) {
          finalMistakes.push(incM);
        }
      }

      const existingBookmarks = await this.getBookmarks();
      finalBookmarks = [...existingBookmarks];
      for (const incB of incomingBookmarks) {
        if (
          !finalBookmarks.some(
            b => b.id === incB.id || b.question.trim().toLowerCase() === incB.question.trim().toLowerCase()
          )
        ) {
          finalBookmarks.push(incB);
        }
      }
    }

    await this.saveSubjects(finalSubjects, false);
    await pyqStore.setItem(EXAM_HISTORY_KEY, finalHistory);
    await this.saveMistakes(finalMistakes, false);
    await this.saveBookmarks(finalBookmarks, false);

    let setsCount = 0;
    let questionsCount = 0;
    finalSubjects.forEach(s => {
      s.topics?.forEach(t => {
        t.modelSets?.forEach(m => {
          setsCount++;
          questionsCount += m.questions?.length || 0;
        });
      });
    });

    return {
      subjectsCount: finalSubjects.length,
      setsCount,
      questionsCount,
      mistakesCount: finalMistakes.length,
      bookmarksCount: finalBookmarks.length
    };
  },

  /**
   * Clear ALL PYQ Practice data (Subjects, Topics, Model Sets, History, Mistake Bank, Bookmarks)
   */
  async clearAllPYQData(): Promise<void> {
    await pyqStore.setItem(SUBJECTS_KEY, []);
    await pyqStore.setItem(EXAM_HISTORY_KEY, []);
    await pyqStore.setItem(MISTAKES_KEY, []);
    await pyqStore.setItem(BOOKMARKS_KEY, []);
    await pyqStore.setItem(CLEARED_KEY, true);
  },

  /**
   * Reset PYQ to standard defaults
   */
  async resetToDefaults(): Promise<void> {
    await pyqStore.removeItem(CLEARED_KEY);
    await pyqStore.setItem(SUBJECTS_KEY, DEFAULT_PYQ_SUBJECTS);
    await pyqStore.setItem(EXAM_HISTORY_KEY, []);
    await pyqStore.setItem(MISTAKES_KEY, []);
    await pyqStore.setItem(BOOKMARKS_KEY, []);
  }
};
