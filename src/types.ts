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

export type WordSmartWord = GeneralWord;
export type WordSmart1Word = GeneralWord;
export type WordSmart2Word = GeneralWord;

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

// Bangla interfaces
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
  synonyms: string[];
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

export interface ProbadProbochon {
  id: number;
  proverb: string;
  meaning: string;
  created_at: string;
  updated_at: string;
}

export type CustomTopicLayout = 'word' | 'pair';

export interface VocabTopicMeta {
  id: string;
  label: string;
  isBangla: boolean;
  layout: CustomTopicLayout | 'builtin';
  subtitle?: string;
  isCustom: boolean;
  table?: string;
  created_at?: string;
}

// Stats & Metadata
export interface SectionOverview {
  section: string;
  displayName: string;
  table: string;
  count: number;
  lastUpdated: string;
  isBangla: boolean;
  subtitle?: string;
  isCustom?: boolean;
  layout?: CustomTopicLayout | 'builtin';
}

export interface RecentActivity {
  id: number;
  table: string;
  section: string;
  displayName: string;
  label: string;
  meaning: string;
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
  negative_mark_rate?: number;
  marks_obtained?: number;
  negative_marks_deducted?: number;
  time_limit_seconds?: number;
  time_taken_seconds?: number;
  questions_data: Array<{
    entry_id: number;
    entry_table: string;
    section_name: string;
    question_text: string;
    options: string[];
    correct_answer: string;
    selected_answer: string;
  }>;
}

export interface MistakeBankEntry {
  id: number;
  section_name: string;
  entry_id: number;
  entry_table: string;
  question_text: string;
  correct_answer: string;
  wrong_count: number;
  last_wrong_date: string;
  is_mastered: number;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface SectionResponse<T> {
  data: T[];
  pagination: Pagination;
}

export interface AnalyticsSummary {
  total_english: number;
  total_bangla: number;
  overall_accuracy: number;
  study_streak: number;
  today_checked_in?: boolean;
  total_exams: number;
  mistake_count: number;
}

export interface CheckinStatus {
  streak: number;
  todayCheckedIn: boolean;
  totalCheckins: number;
  checkinDates: string[];
  lastCheckinDate: string | null;
  message?: string;
  success?: boolean;
}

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

export interface DailyTargetsResponse {
  targets: DailyTarget[];
  stats: {
    total: number;
    completed: number;
    percentage: number;
    rolledOverCount: number;
  };
  date: string;
}

export interface SectionPerformance {
  section: string;
  displayName: string;
  accuracy: number;
  total_questions: number;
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
  id: string;
  name: string;
  bengaliName: string;
  color: string;
  books: StudyBook[];
}

export interface SubjectStat {
  id: string;
  name: string;
  bengaliName: string;
  color: string;
  totalSubtopics: number;
  completedSubtopics: number;
  percentage: number;
  bookCount: number;
  topicCount: number;
}

export interface StudyStats {
  totalSubtopics: number;
  completedSubtopics: number;
  overallPercentage: number;
  totalBooks: number;
  totalTopics: number;
  subjectStats: Record<string, SubjectStat>;
}

export interface StudyProgressResponse {
  subjects: SubjectProgress[];
  stats: StudyStats;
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

// ==================== SYLLABUS & MARKS DISTRIBUTION ====================
export interface SyllabusTopicItem {
  id: string;
  title: string;
  marks: number | string;
  details?: string;
  completed?: boolean;
  completed_at?: string | null;
}

export interface SyllabusSubject {
  id: string;
  name: string;
  totalMarks?: number | string;
  notes?: string;
  topics: SyllabusTopicItem[];
}

export interface ExamSyllabusPart {
  totalMarks: number | string;
  duration?: string;
  format?: string;
  instructions?: string;
  subjects: SyllabusSubject[];
}

export interface ExamSyllabus {
  id: string;
  title: string;
  shortCode: string;
  organization?: string;
  notes?: string;
  preliminary: ExamSyllabusPart;
  written: ExamSyllabusPart;
  created_at: string;
  updated_at: string;
}

export interface BackupReminderStatus {
  last_backup_at: string | null;
  changes_since_backup: number;
  snoozed_until: string | null;
  days_since_backup: number | null;
  is_overdue: boolean;
}

