export interface PYQQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation?: string;
  source?: string;
  pattern?: string;
  marks?: number;
  subjectName?: string;
  topicName?: string;
  modelSetTitle?: string;
}

export interface PYQModelSet {
  id: string;
  title: string;
  description?: string;
  year?: string | number;
  totalQuestions: number;
  questions: PYQQuestion[];
  created_at: string;
  updated_at: string;
}

export interface PYQTopic {
  id: string;
  name: string;
  description?: string;
  modelSets: PYQModelSet[];
  created_at: string;
}

export interface PYQSubject {
  id: string;
  name: string;
  bengaliName?: string;
  color?: string;
  icon?: string;
  topics: PYQTopic[];
  created_at: string;
}

export interface PYQExamConfig {
  timerMinutes: number;
  negativeMarkRate: number; // 0, 0.25, 0.50
}

export interface PYQExamResult {
  id: string;
  modelSetId: string;
  modelSetTitle: string;
  subjectName: string;
  topicName: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  marksObtained: number;
  totalPossibleMarks: number;
  negativeMarkRate: number;
  negativeMarksDeducted: number;
  percentageScore: number;
  accuracy: number;
  timeLimitMinutes: number;
  timeSpentSeconds: number;
  userAnswers: Record<string, string>;
  questionsSnapshot: PYQQuestion[];
  date: string;
}

export interface PYQMistake {
  id: string;
  questionId: string;
  subjectName: string;
  topicName: string;
  modelSetTitle: string;
  question: string;
  options: string[];
  correct_answer: string;
  userWrongAnswer: string;
  explanation?: string;
  source?: string;
  pattern?: string;
  marks?: number;
  addedAt: string;
  timesWrong: number;
}

export interface PYQBookmark {
  id: string;
  questionId: string;
  subjectId?: string;
  subjectName: string;
  topicId?: string;
  topicName: string;
  modelSetId?: string;
  modelSetTitle: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation?: string;
  source?: string;
  pattern?: string;
  marks?: number;
  personalNote?: string;
  createdAt: string;
}

export interface PYQSearchMatch {
  question: PYQQuestion;
  subjectId: string;
  subjectName: string;
  subjectColor?: string;
  topicId: string;
  topicName: string;
  modelSetId: string;
  modelSetTitle: string;
  modelSetYear?: string | number;
}

export interface PYQBackupPayload {
  subjects: PYQSubject[];
  examHistory: PYQExamResult[];
  mistakes?: PYQMistake[];
  bookmarks?: PYQBookmark[];
}

