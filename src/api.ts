import {
  SectionResponse,
  ExamHistory,
  MistakeBankEntry,
  AnalyticsSummary,
  SectionPerformance,
  SectionOverview,
  RecentActivity,
  StudyProgressResponse,
  StudyStats,
  StudyBook,
  StudyTopic,
  StudySubtopic,
  SubjectProgress,
  StudyResource,
  ResourceType,
  ExamSyllabus,
  ExamSyllabusPart,
  SyllabusSubject,
  SyllabusTopicItem,
  CheckinStatus,
  DailyTargetsResponse,
  DailyTarget,
  VocabTopicMeta,
  CustomTopicLayout
} from './types';
import { localDbStorage } from './services/localDbStorage';

export const api = {
  // Vocabulary Section Queries (IndexedDB via localDbStorage)
  getSectionData<T>(
    _section: 'english' | 'bangla',
    type: string,
    params: { search?: string; sort?: string; order?: 'asc' | 'desc'; page?: number; limit?: number } = {}
  ): Promise<SectionResponse<T>> {
    return localDbStorage.getSectionData<T>(type, params);
  },

  addEntry<T>(_section: 'english' | 'bangla', type: string, data: any): Promise<T> {
    return localDbStorage.addEntry<T>(type, data);
  },

  editEntry<T>(_section: 'english' | 'bangla', type: string, id: number, data: any): Promise<T> {
    return localDbStorage.editEntry<T>(type, id, data);
  },

  deleteEntry(_section: 'english' | 'bangla', type: string, id: number): Promise<{ success: boolean; message: string }> {
    return localDbStorage.deleteEntry(type, id);
  },

  // Dynamic Vocab Topics
  getVocabTopics(): Promise<VocabTopicMeta[]> {
    return localDbStorage.getVocabTopics();
  },

  addCustomVocabTopic(payload: {
    label: string;
    isBangla: boolean;
    layout?: CustomTopicLayout;
    subtitle?: string;
  }): Promise<VocabTopicMeta> {
    return localDbStorage.addCustomVocabTopic(payload);
  },

  renameVocabTopic(topicId: string, label: string): Promise<VocabTopicMeta> {
    return localDbStorage.renameVocabTopic(topicId, label);
  },

  deleteVocabTopic(topicId: string): Promise<{ success: boolean; message: string }> {
    return localDbStorage.deleteVocabTopic(topicId);
  },

  // Overview and Activities
  getSectionsOverview(): Promise<SectionOverview[]> {
    return localDbStorage.getSectionsOverview();
  },

  getRecentActivity(): Promise<RecentActivity[]> {
    return localDbStorage.getRecentActivity();
  },

  // Exam Endpoints
  generateExam(config: Record<string, number>): Promise<{ questions: any[] }> {
    return localDbStorage.generateExam(config);
  },

  submitExam(data: {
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
    questions_data: any[];
    wrong_questions: any[];
  }): Promise<ExamHistory> {
    return localDbStorage.submitExam(data);
  },

  getExamHistory(): Promise<ExamHistory[]> {
    return localDbStorage.getExamHistory();
  },

  getExamDetail(id: number): Promise<ExamHistory> {
    return localDbStorage.getExamDetail(id);
  },

  // Mistake Bank Endpoints
  getMistakes(): Promise<MistakeBankEntry[]> {
    return localDbStorage.getMistakes();
  },

  clearAllMistakes(): Promise<{ success: boolean; message: string }> {
    return localDbStorage.clearAllMistakes();
  },

  deleteMistake(id: number): Promise<{ success: boolean }> {
    return localDbStorage.deleteMistake(id);
  },

  markMistakeMastered(id: number, mastered: boolean): Promise<{ success: boolean }> {
    return localDbStorage.markMistakeMastered(id, mastered);
  },

  generateMistakeExam(limit?: number): Promise<{ questions: any[] }> {
    return localDbStorage.generateMistakeExam(limit);
  },

  // Analytics Endpoints
  getAnalyticsSummary(): Promise<AnalyticsSummary> {
    return localDbStorage.getAnalyticsSummary();
  },

  getSectionPerformance(): Promise<SectionPerformance[]> {
    return localDbStorage.getSectionPerformance();
  },

  // Backup Endpoints (Full IndexedDB Backup & Restore)
  exportBackup(): Promise<any> {
    return localDbStorage.exportBackupData();
  },

  importBackup(backupData: any, mergeOption: 'replace' | 'merge'): Promise<{ success: boolean; stats: any; message?: string }> {
    return localDbStorage.importBackup(backupData, mergeOption);
  },

  clearAllDatabaseData(): Promise<{ success: boolean; message: string }> {
    return localDbStorage.clearAllData();
  },

  clearTopicData(_section: 'english' | 'bangla', type: string): Promise<{ success: boolean; message: string }> {
    return localDbStorage.clearTopicData(type);
  },

  // Study Progress Endpoints
  getStudyProgress(): Promise<StudyProgressResponse> {
    return localDbStorage.getStudyProgress();
  },

  getStudyStats(): Promise<StudyStats> {
    return localDbStorage.getStudyStats();
  },

  addStudyBook(subjectId: string, title: string, author?: string): Promise<{ success: boolean; book: StudyBook; stats: StudyStats }> {
    return localDbStorage.addStudyBook(subjectId, title, author);
  },

  editStudyBook(id: string, data: { title?: string; author?: string }): Promise<{ success: boolean; book: StudyBook }> {
    return localDbStorage.editStudyBook(id, data);
  },

  deleteStudyBook(id: string): Promise<{ success: boolean; stats: StudyStats }> {
    return localDbStorage.deleteStudyBook(id);
  },

  addStudyTopic(bookId: string, title: string): Promise<{ success: boolean; topic: StudyTopic; stats: StudyStats }> {
    return localDbStorage.addStudyTopic(bookId, title);
  },

  editStudyTopic(id: string, data: { title?: string }): Promise<{ success: boolean; topic: StudyTopic }> {
    return localDbStorage.editStudyTopic(id, data);
  },

  deleteStudyTopic(id: string): Promise<{ success: boolean; stats: StudyStats }> {
    return localDbStorage.deleteStudyTopic(id);
  },

  addStudySubtopic(parentIdOrTopicId: string, title: string, notes?: string): Promise<{ success: boolean; subtopic: StudySubtopic; stats: StudyStats }> {
    return localDbStorage.addStudySubtopic(parentIdOrTopicId, title, notes);
  },

  editStudySubtopic(id: string, data: { title?: string; completed?: boolean; notes?: string }): Promise<{ success: boolean; subtopic: StudySubtopic; stats?: StudyStats }> {
    return localDbStorage.editStudySubtopic(id, data);
  },

  toggleStudySubtopic(id: string): Promise<{ success: boolean; subtopic: StudySubtopic; completed: boolean; stats: StudyStats }> {
    return localDbStorage.toggleStudySubtopic(id);
  },

  deleteStudySubtopic(id: string): Promise<{ success: boolean; stats: StudyStats }> {
    return localDbStorage.deleteStudySubtopic(id);
  },

  saveAllStudyProgress(subjects: SubjectProgress[]): Promise<{ success: boolean; stats: StudyStats }> {
    return localDbStorage.saveAllStudyProgress(subjects);
  },

  // Study Resources & Class Material Endpoints
  getStudyResources(subjectId?: string): Promise<{ resources: StudyResource[] }> {
    return localDbStorage.getStudyResources(subjectId);
  },

  addStudyResource(data: {
    subject_id: string;
    title: string;
    link_url: string;
    display_text?: string;
    resource_type?: ResourceType;
    notes?: string;
    book_reference?: string;
  }): Promise<{ success: boolean; resource: StudyResource }> {
    return localDbStorage.addStudyResource(data);
  },

  editStudyResource(
    id: string,
    data: {
      subject_id?: string;
      title?: string;
      link_url?: string;
      display_text?: string;
      resource_type?: ResourceType;
      notes?: string;
      book_reference?: string;
    }
  ): Promise<{ success: boolean; resource: StudyResource }> {
    return localDbStorage.editStudyResource(id, data);
  },

  deleteStudyResource(id: string): Promise<{ success: boolean; message?: string }> {
    return localDbStorage.deleteStudyResource(id);
  },

  saveAllStudyResources(resources: StudyResource[], subjectId?: string): Promise<{ success: boolean }> {
    return localDbStorage.saveAllStudyResources(resources, subjectId);
  },

  // Daily Streak Check-in Endpoints
  getStreakStatus(): Promise<CheckinStatus> {
    return localDbStorage.getStreakStatus();
  },

  checkinToday(): Promise<CheckinStatus> {
    return localDbStorage.checkinToday();
  },

  // Daily Targets Endpoints
  getDailyTargets(date?: string): Promise<DailyTargetsResponse> {
    return localDbStorage.getDailyTargets(date);
  },

  addDailyTarget(payload: {
    title: string;
    type?: 'study_progress_topic' | 'custom';
    subject_id?: string;
    subject_name?: string;
    topic_id?: string;
    subtopic_id?: string;
    book_title?: string;
    date?: string;
  }): Promise<{ success: boolean; target: DailyTarget }> {
    return localDbStorage.addDailyTarget(payload);
  },

  toggleDailyTarget(id: string, completed?: boolean): Promise<{ success: boolean; target?: DailyTarget }> {
    return localDbStorage.toggleDailyTarget(id, completed);
  },

  deleteDailyTarget(id: string): Promise<{ success: boolean }> {
    return localDbStorage.deleteDailyTarget(id);
  },

  clearCompletedDailyTargets(date?: string): Promise<{ success: boolean; removedCount: number }> {
    return localDbStorage.clearCompletedDailyTargets(date);
  },

  // ==================== SYLLABUS API METHODS ====================
  getSyllabuses(): Promise<{ syllabuses: ExamSyllabus[] }> {
    return localDbStorage.getSyllabuses();
  },

  getSyllabus(id: string): Promise<{ syllabus: ExamSyllabus }> {
    return localDbStorage.getSyllabus(id);
  },

  createSyllabus(data: {
    title: string;
    shortCode?: string;
    organization?: string;
    notes?: string;
    preliminary?: Partial<ExamSyllabusPart>;
    written?: Partial<ExamSyllabusPart>;
  }): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return localDbStorage.createSyllabus(data);
  },

  updateSyllabus(id: string, updates: Partial<ExamSyllabus>): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return localDbStorage.updateSyllabus(id, updates);
  },

  deleteSyllabus(id: string): Promise<{ success: boolean; message: string }> {
    return localDbStorage.deleteSyllabus(id);
  },

  addSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subject: { name: string; totalMarks?: number | string; notes?: string }
  ): Promise<{ success: boolean; subject: SyllabusSubject; syllabus: ExamSyllabus }> {
    return localDbStorage.addSyllabusSubject(syllabusId, part, subject);
  },

  editSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    updates: { name?: string; totalMarks?: number | string; notes?: string }
  ): Promise<{ success: boolean; subject: SyllabusSubject; syllabus: ExamSyllabus }> {
    return localDbStorage.editSyllabusSubject(syllabusId, part, subjectId, updates);
  },

  deleteSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string
  ): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return localDbStorage.deleteSyllabusSubject(syllabusId, part, subjectId);
  },

  addSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topic: { title: string; marks: number | string; details?: string }
  ): Promise<{ success: boolean; topic: SyllabusTopicItem; syllabus: ExamSyllabus }> {
    return localDbStorage.addSyllabusTopic(syllabusId, part, subjectId, topic);
  },

  editSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string,
    updates: Partial<SyllabusTopicItem>
  ): Promise<{ success: boolean; topic: SyllabusTopicItem; syllabus: ExamSyllabus }> {
    return localDbStorage.editSyllabusTopic(syllabusId, part, subjectId, topicId, updates);
  },

  deleteSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string
  ): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return localDbStorage.deleteSyllabusTopic(syllabusId, part, subjectId, topicId);
  },

  toggleSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string
  ): Promise<{ success: boolean; topic: SyllabusTopicItem; completed: boolean; syllabus: ExamSyllabus }> {
    return localDbStorage.toggleSyllabusTopic(syllabusId, part, subjectId, topicId);
  },

  resetSyllabusesToDefault(): Promise<{ success: boolean; syllabuses: ExamSyllabus[] }> {
    return localDbStorage.resetSyllabusesToDefault();
  }
};

export default api;
