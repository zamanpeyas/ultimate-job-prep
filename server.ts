import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, DatabaseSchema } from './server/dbService.js';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Helper to map route section names to database table names
const ROUTE_TABLE_MAP: Record<string, keyof DatabaseSchema> = {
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
  'shobdjor': 'shobdjor'
};

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// GENERIC API ROUTER FOR ALL 13 SECTIONS
app.get('/api/:section(english|bangla)/:type', (req, res) => {
  const { type } = req.params;
  const tableName = ROUTE_TABLE_MAP[type];

  if (!tableName) {
    return res.status(404).json({ error: `Section type '${type}' not found.` });
  }

  let list = [...db.getCollection(tableName)];
  const { search, sort, order, page = '1', limit = '20' } = req.query;

  // 1. Search filter
  if (search) {
    const query = String(search).toLowerCase();
    list = list.filter(item => {
      return Object.entries(item).some(([key, val]) => {
        if (key === 'id' || key === 'created_at' || key === 'updated_at') return false;
        if (Array.isArray(val)) {
          return val.some(v => String(v).toLowerCase().includes(query));
        }
        return String(val).toLowerCase().includes(query);
      });
    });
  }

  // 2. Sort filter
  if (sort) {
    const sortField = String(sort);
    const isAsc = String(order).toLowerCase() !== 'desc';
    list.sort((a: any, b: any) => {
      const valA = a[sortField];
      const valB = b[sortField];

      if (valA === undefined || valB === undefined) return 0;

      if (typeof valA === 'string' && typeof valB === 'string') {
        return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return isAsc ? (valA - valB) : (valB - valA);
    });
  } else {
    // Default sort by id descending
    list.sort((a, b) => b.id - a.id);
  }

  // 3. Pagination
  const pageNum = parseInt(String(page)) || 1;
  const limitNum = parseInt(String(limit)) || 20;
  const totalCount = list.length;
  const startIndex = (pageNum - 1) * limitNum;
  const paginatedList = list.slice(startIndex, startIndex + limitNum);

  res.json({
    data: paginatedList,
    pagination: {
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(totalCount / limitNum)
    }
  });
});

// POST - Add Entry
app.post('/api/:section(english|bangla)/:type', (req, res) => {
  const { type } = req.params;
  const tableName = ROUTE_TABLE_MAP[type];

  if (!tableName) {
    return res.status(404).json({ error: `Section type '${type}' not found.` });
  }

  const newEntry = db.addEntry(tableName, req.body);
  res.status(201).json(newEntry);
});

// PUT - Edit Entry
app.put('/api/:section(english|bangla)/:type/:id', (req, res) => {
  const { type, id } = req.params;
  const tableName = ROUTE_TABLE_MAP[type];

  if (!tableName) {
    return res.status(404).json({ error: `Section type '${type}' not found.` });
  }

  const updated = db.editEntry(tableName, parseInt(id), req.body);
  if (!updated) {
    return res.status(404).json({ error: 'Entry not found' });
  }

  res.json(updated);
});

// DELETE - Clear All Database Data
app.delete('/api/database/clear-all', (req, res) => {
  db.clearAllData();
  res.json({ success: true, message: 'All database data cleared successfully.' });
});

// DELETE - Clear Topic Data
app.delete('/api/:section(english|bangla)/:type/clear', (req, res) => {
  const { type } = req.params;
  const tableName = ROUTE_TABLE_MAP[type];

  if (!tableName) {
    return res.status(404).json({ error: `Section type '${type}' not found.` });
  }

  db.clearTable(tableName);
  res.json({ success: true, message: `All data for ${type} cleared successfully.` });
});

// DELETE - Delete Entry
app.delete('/api/:section(english|bangla)/:type/:id', (req, res) => {
  const { type, id } = req.params;
  const tableName = ROUTE_TABLE_MAP[type];

  if (!tableName) {
    return res.status(404).json({ error: `Section type '${type}' not found.` });
  }

  const success = db.deleteEntry(tableName, parseInt(id));
  if (!success) {
    return res.status(404).json({ error: 'Entry not found' });
  }

  res.json({ success: true, message: 'Deleted successfully' });
});

// EXAM QUESTION GENERATOR
app.post('/api/exam/generate', (req, res) => {
  const { config } = req.body; // config: { [routeType]: questionCount }
  if (!config || typeof config !== 'object') {
    return res.status(400).json({ error: 'Missing topic configuration.' });
  }

  const shuffleArray = <T,>(items: T[]): T[] => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const questions: any[] = [];
  const seenEntryKeys = new Set<string>();
  const seenQuestionTexts = new Set<string>();

  for (const [routeType, count] of Object.entries(config)) {
    const tableName = ROUTE_TABLE_MAP[routeType];
    const qCount = parseInt(String(count)) || 0;
    if (!tableName || qCount <= 0) continue;

    const allEntries = db.getCollection(tableName);
    if (allEntries.length < 4) {
      // In theory should be disabled in UI, double check
      continue;
    }

    // Shuffle entries with unbiased Fisher-Yates and pick unique questions
    const shuffled = shuffleArray(allEntries);
    let addedForTopic = 0;

    for (const entry of shuffled) {
      if (addedForTopic >= qCount) break;
      const entryKey = `${tableName}:${entry.id}`;
      if (seenEntryKeys.has(entryKey)) continue;

      let questionText = '';
      let correctAnswer = '';
      let wrongAnswers: string[] = [];
      const pool = allEntries.filter(e => e.id !== entry.id);

      if (tableName === 'root_words' || tableName === 'general_words' || tableName === 'word_smart_1' || tableName === 'word_smart_2' || tableName === 'bank_vocab' || tableName === 'news_vocab') {
        const availableTypes: string[] = ['bangla_meaning'];
        if (entry.english_definition && entry.english_definition.trim()) {
          availableTypes.push('english_definition');
        }
        if (entry.synonyms && entry.synonyms.length > 0) {
          availableTypes.push('synonym');
        }
        if (entry.antonyms && entry.antonyms.length > 0) {
          availableTypes.push('antonym');
        }

        const chosenType = availableTypes[Math.floor(Math.random() * availableTypes.length)];

        if (chosenType === 'bangla_meaning') {
          questionText = `What is the Bengali meaning of '${entry.word}'?`;
          correctAnswer = entry.bangla_meaning;
          wrongAnswers = pool.map(e => e.bangla_meaning).filter(Boolean);
        } else if (chosenType === 'english_definition') {
          questionText = `Which word matches the definition: "${entry.english_definition}"?`;
          correctAnswer = entry.word;
          wrongAnswers = pool.map(e => e.word).filter(Boolean);
        } else if (chosenType === 'synonym') {
          const syns = entry.synonyms || [];
          correctAnswer = syns[Math.floor(Math.random() * syns.length)];
          questionText = `Which of the following is a synonym of '${entry.word}'?`;
          wrongAnswers = pool.flatMap(e => e.synonyms || []).filter(val => val && !syns.includes(val) && val !== entry.word);
          if (wrongAnswers.length < 3) {
            wrongAnswers = [...wrongAnswers, ...pool.map(e => e.word).filter(w => w !== entry.word)];
          }
        } else if (chosenType === 'antonym') {
          const ants = entry.antonyms || [];
          correctAnswer = ants[Math.floor(Math.random() * ants.length)];
          questionText = `Which of the following is an antonym of '${entry.word}'?`;
          wrongAnswers = pool.flatMap(e => e.antonyms || []).filter(val => val && !ants.includes(val) && val !== entry.word);
          if (wrongAnswers.length < 3) {
            wrongAnswers = [...wrongAnswers, ...pool.map(e => e.word).filter(w => w !== entry.word)];
          }
        }
      } else {
        // Extract specific templates & correct answers
        switch (tableName) {
          case 'one_word_substitution':
            questionText = `What is the one-word substitution for: '${entry.english_definition}'?`;
            correctAnswer = entry.substitution;
            break;
          case 'phrases_idioms':
            questionText = `What does the phrase '${entry.phrase}' mean?`;
            correctAnswer = entry.bangla_meaning;
            break;
          case 'numbers':
            questionText = `What is the plural form of '${entry.singular}'?`;
            correctAnswer = entry.plural;
            break;
          case 'gender':
            questionText = `What is the feminine form of '${entry.masculine}'?`;
            correctAnswer = entry.feminine;
            break;
          case 'bakko_sankochan':
            questionText = `নিচের কোন শব্দটি '${entry.clause}' এর বাক্য সংকোচন?`;
            correctAnswer = entry.word;
            break;
          case 'bagdhara':
            questionText = `'${entry.phrase}' বাগধারাটির সঠিক অর্থ কোনটি?`;
            correctAnswer = entry.meaning;
            break;
          case 'samartha_shabd':
            questionText = `নিচের কোনটি '${entry.root_word}' এর সমার্থক শব্দ?`;
            correctAnswer = entry.synonyms && entry.synonyms[0] ? entry.synonyms[0] : '';
            break;
          case 'biporit_shabd':
            questionText = `নিচের কোনটি '${entry.root_word}' এর বিপরীত শব্দ?`;
            correctAnswer = entry.antonym;
            break;
          case 'poribhasha':
            questionText = `'${entry.term}' এর সঠিক পরিভাষা কোনটি?`;
            correctAnswer = entry.meaning;
            break;
          case 'shobdartha':
            questionText = `'${entry.word}' এর সঠিক অর্থ কোনটি?`;
            correctAnswer = entry.meaning;
            break;
          case 'shobdjor':
            questionText = `'${entry.word}' এর সঠিক প্রতিশব্দ কোনটি?`;
            correctAnswer = entry.paired_word;
            break;
        }

        if (correctAnswer) {
          if (tableName === 'samartha_shabd') {
            wrongAnswers = pool
              .map(e => e.synonyms && e.synonyms[0] ? e.synonyms[0] : '')
              .filter(val => val && val !== correctAnswer);
          } else {
            wrongAnswers = pool.map(e => {
              if (tableName === 'one_word_substitution') return e.substitution;
              if (tableName === 'phrases_idioms') return e.bangla_meaning;
              if (tableName === 'numbers') return e.plural;
              if (tableName === 'gender') return e.feminine;
              if (tableName === 'bakko_sankochan') return e.word;
              if (tableName === 'bagdhara') return e.meaning;
              if (tableName === 'biporit_shabd') return e.antonym;
              if (tableName === 'poribhasha') return e.meaning;
              if (tableName === 'shobdartha') return e.meaning;
              if (tableName === 'shobdjor') return e.paired_word;
              return '';
            }).filter(val => val && val !== correctAnswer);
          }
        }
      }

      const qKey = questionText.trim().toLowerCase();
      if (!questionText.trim() || !correctAnswer || seenQuestionTexts.has(qKey)) {
        continue;
      }

      // Deduplicate wrong options case-insensitively
      const seenOptKeys = new Set<string>([String(correctAnswer).trim().toLowerCase()]);
      const uniqueWrongAnswers: string[] = [];
      for (const w of wrongAnswers) {
        const trimmed = String(w || '').trim();
        const lower = trimmed.toLowerCase();
        if (trimmed && !seenOptKeys.has(lower)) {
          seenOptKeys.add(lower);
          uniqueWrongAnswers.push(trimmed);
        }
      }

      // Fallbacks if not enough wrong answers
      while (uniqueWrongAnswers.length < 3) {
        uniqueWrongAnswers.push(`Option ${uniqueWrongAnswers.length + 1} fallback`);
      }

      // Select exactly 3 wrong options randomly and shuffle options (A, B, C, D)
      const selectedWrongs = shuffleArray(uniqueWrongAnswers).slice(0, 3);
      const options = shuffleArray([correctAnswer, ...selectedWrongs]);

      seenEntryKeys.add(entryKey);
      seenQuestionTexts.add(qKey);
      questions.push({
        entry_id: entry.id,
        entry_table: tableName,
        section_name: routeType,
        question_text: questionText,
        options,
        correct_answer: correctAnswer
      });
      addedForTopic++;
    }
  }

  // Shuffle final questions list so topics are mixed
  res.json({ questions: shuffleArray(questions) });
});

// EXAM SUBMIT
app.post('/api/exam/submit', (req, res) => {
  const {
    sections_used,
    total_questions,
    correct_count,
    wrong_count,
    skipped_count,
    accuracy,
    time_limit_seconds,
    time_taken_seconds,
    questions_data, // Array of { entry_id, entry_table, section_name, question_text, correct_answer, selected_answer }
    wrong_questions // Array of wrong questions to save to mistake bank
  } = req.body;

  // Save to history
  const savedHistory = db.saveExam({
    exam_date: new Date().toISOString(),
    sections_used: sections_used || [],
    total_questions: parseInt(total_questions) || 0,
    correct_count: parseInt(correct_count) || 0,
    wrong_count: parseInt(wrong_count) || 0,
    skipped_count: parseInt(skipped_count) || 0,
    accuracy: parseFloat(accuracy) || 0,
    time_limit_seconds: parseInt(time_limit_seconds),
    time_taken_seconds: parseInt(time_taken_seconds),
    questions_data: questions_data || []
  });

  // Save wrong answers to mistake bank
  if (Array.isArray(wrong_questions)) {
    for (const q of wrong_questions) {
      db.addMistake({
        section_name: q.section_name,
        entry_id: parseInt(q.entry_id),
        entry_table: q.entry_table,
        question_text: q.question_text,
        correct_answer: q.correct_answer
      });
    }
  }

  res.status(201).json(savedHistory);
});

// GET PAST EXAMS
app.get('/api/exam/history', (req, res) => {
  const list = [...db.getCollection('exam_history')];
  list.sort((a, b) => new Date(b.exam_date).getTime() - new Date(a.exam_date).getTime());
  res.json(list);
});

// GET SINGLE EXAM DETAIL
app.get('/api/exam/history/:id', (req, res) => {
  const list = db.getCollection('exam_history');
  const exam = list.find(e => e.id === parseInt(req.params.id));
  if (!exam) return res.status(404).json({ error: 'Exam history not found' });
  res.json(exam);
});

// GET MISTAKES
app.get('/api/mistakes', (req, res) => {
  const list = db.getCollection('mistake_bank').filter(m => m.is_mastered !== 1);
  // Sort by wrong_count desc
  list.sort((a, b) => (b.wrong_count || 1) - (a.wrong_count || 1));
  res.json(list);
});

// CLEAR ALL MISTAKES
app.delete('/api/mistakes/clear', (req, res) => {
  db.clearAllMistakes();
  res.json({ success: true, message: 'Mistake bank cleared successfully.' });
});

// REMOVE/DELETE SINGLE MISTAKE
app.delete('/api/mistakes/:id', (req, res) => {
  const success = db.deleteEntry('mistake_bank', parseInt(req.params.id));
  if (!success) return res.status(404).json({ error: 'Mistake entry not found' });
  res.json({ success: true });
});

// MARK MISTAKE AS MASTERED
app.put('/api/mistakes/:id/mastered', (req, res) => {
  const { mastered } = req.body;
  const success = db.markMistakeMastered(parseInt(req.params.id), mastered);
  if (!success) return res.status(404).json({ error: 'Mistake entry not found' });
  res.json({ success: true });
});

// GENERATE EXAM FROM MISTAKES
app.post('/api/mistakes/exam', (req, res) => {
  const mistakesList = db.getCollection('mistake_bank').filter(m => m.is_mastered !== 1);
  if (mistakesList.length === 0) {
    return res.status(400).json({ error: 'Mistake bank is empty.' });
  }

  const questions: any[] = [];

  for (const mistake of mistakesList) {
    const tableCollection = db.getCollection(mistake.entry_table as keyof DatabaseSchema);
    // Find options
    const entry = tableCollection.find(e => e.id === mistake.entry_id);
    if (!entry) continue;

    // Build the options pool
    const pool = tableCollection.filter(e => e.id !== entry.id);
    let wrongAnswers: string[] = [];

    if (mistake.entry_table === 'samartha_shabd') {
      wrongAnswers = pool
        .map(e => e.synonyms && e.synonyms[0] ? e.synonyms[0] : '')
        .filter(val => val && val !== mistake.correct_answer);
    } else {
      wrongAnswers = pool.map(e => {
        if (mistake.entry_table === 'root_words' || mistake.entry_table === 'general_words' || mistake.entry_table === 'word_smart_1' || mistake.entry_table === 'word_smart_2' || mistake.entry_table === 'bank_vocab' || mistake.entry_table === 'news_vocab') {
          if (mistake.question_text.includes('meaning of')) return e.bangla_meaning;
          if (mistake.question_text.includes('matches the definition')) return e.word;
          if (mistake.question_text.includes('synonym of')) return e.synonyms && e.synonyms[0] ? e.synonyms[0] : e.word;
          if (mistake.question_text.includes('antonym of')) return e.antonyms && e.antonyms[0] ? e.antonyms[0] : e.word;
          return e.word;
        }
        if (mistake.entry_table === 'one_word_substitution') return e.substitution;
        if (mistake.entry_table === 'phrases_idioms') return e.bangla_meaning;
        if (mistake.entry_table === 'numbers') return e.plural;
        if (mistake.entry_table === 'gender') return e.feminine;
        if (mistake.entry_table === 'bakko_sankochan') return e.word;
        if (mistake.entry_table === 'bagdhara') return e.meaning;
        if (mistake.entry_table === 'biporit_shabd') return e.antonym;
        if (mistake.entry_table === 'poribhasha') return e.meaning;
        if (mistake.entry_table === 'shobdartha') return e.meaning;
        if (mistake.entry_table === 'shobdjor') return e.paired_word;
        return '';
      }).filter(val => val && val !== mistake.correct_answer);
    }

    wrongAnswers = Array.from(new Set(wrongAnswers));
    while (wrongAnswers.length < 3) {
      wrongAnswers.push(`Option ${wrongAnswers.length + 1} fallback`);
    }

    const selectedWrongs = wrongAnswers.sort(() => 0.5 - Math.random()).slice(0, 3);
    const options = [mistake.correct_answer, ...selectedWrongs].sort(() => 0.5 - Math.random());

    questions.push({
      mistake_id: mistake.id, // Keep mistake ID for mastering later
      entry_id: mistake.entry_id,
      entry_table: mistake.entry_table,
      section_name: mistake.section_name,
      question_text: mistake.question_text,
      options,
      correct_answer: mistake.correct_answer
    });
  }

  res.json({ questions: questions.sort(() => 0.5 - Math.random()) });
});

// ANALYTICS SUMMARY
app.get('/api/analytics/summary', (req, res) => {
  const englishTables: (keyof DatabaseSchema)[] = ['root_words', 'general_words', 'word_smart_1', 'word_smart_2', 'bank_vocab', 'news_vocab', 'one_word_substitution', 'phrases_idioms', 'numbers', 'gender'];
  const banglaTables: (keyof DatabaseSchema)[] = ['bakko_sankochan', 'bagdhara', 'samartha_shabd', 'biporit_shabd', 'poribhasha', 'shobdartha', 'shobdjor'];

  let totalEnglish = 0;
  for (const table of englishTables) {
    totalEnglish += db.getCollection(table).length;
  }

  let totalBangla = 0;
  for (const table of banglaTables) {
    totalBangla += db.getCollection(table).length;
  }

  const examHistoryList = db.getCollection('exam_history');
  const mistakeBankList = db.getCollection('mistake_bank').filter(m => m.is_mastered !== 1);

  // Calculate study streak and overall accuracy
  let overallAccuracy = 0;
  if (examHistoryList.length > 0) {
    const totalCorrect = examHistoryList.reduce((sum, item) => sum + (item.correct_count || 0), 0);
    const totalQuestions = examHistoryList.reduce((sum, item) => sum + (item.total_questions || 0), 0);
    overallAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
  }

  // Daily Checkin Streak calculation (prioritizing explicit checkins)
  const checkinStatus = db.calculateCheckinStreak();
  let streak = checkinStatus.streak;

  // Fallback: If user hasn't checked in yet, initialize checkin from exam history dates if any
  if (streak === 0 && checkinStatus.totalCheckins === 0 && examHistoryList.length > 0) {
    const uniqueDates = Array.from(new Set(
      examHistoryList.map(h => h.exam_date.split('T')[0])
    )).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (uniqueDates[0] === todayStr || uniqueDates[0] === yesterdayStr) {
      streak = 1;
      let currentIdx = 0;
      while (currentIdx < uniqueDates.length - 1) {
        const d1 = new Date(uniqueDates[currentIdx]);
        const d2 = new Date(uniqueDates[currentIdx + 1]);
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
  }

  res.json({
    total_english: totalEnglish,
    total_bangla: totalBangla,
    overall_accuracy: Math.round(overallAccuracy * 10) / 10,
    study_streak: streak,
    today_checked_in: checkinStatus.todayCheckedIn,
    total_exams: examHistoryList.length,
    mistake_count: mistakeBankList.length
  });
});

// ==================== DAILY STREAK CHECKIN ENDPOINTS ====================
app.get('/api/streak/status', (req, res) => {
  const status = db.calculateCheckinStreak();
  res.json(status);
});

app.post('/api/streak/checkin', (req, res) => {
  const result = db.checkinToday();
  res.json(result);
});

// ==================== DAILY TARGETS & TODO LIST ENDPOINTS ====================
app.get('/api/daily-targets', (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const result = db.getDailyTargets(date);
  res.json(result);
});

app.post('/api/daily-targets', (req, res) => {
  const { title, type, subject_id, subject_name, topic_id, subtopic_id, book_title, date } = req.body;
  if (!title || typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ error: 'Title is required' });
    return;
  }

  const target = db.addDailyTarget({
    title,
    type,
    subject_id,
    subject_name,
    topic_id,
    subtopic_id,
    book_title,
    date
  });
  res.json({ success: true, target });
});

app.patch('/api/daily-targets/:id/toggle', (req, res) => {
  const { id } = req.params;
  const { completed } = req.body;
  const result = db.toggleDailyTarget(id, typeof completed === 'boolean' ? completed : undefined);
  if (!result.success) {
    res.status(404).json({ error: 'Target not found' });
    return;
  }
  res.json(result);
});

app.delete('/api/daily-targets/completed', (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const result = db.clearCompletedDailyTargets(date);
  res.json(result);
});

app.delete('/api/daily-targets/:id', (req, res) => {
  const { id } = req.params;
  const deleted = db.deleteDailyTarget(id);
  res.json({ success: deleted });
});

// PERFORMANCE BY SECTION
app.get('/api/analytics/section-performance', (req, res) => {
  const examHistoryList = db.getCollection('exam_history');
  const performance: Record<string, { correct: number; total: number }> = {};

  // Default sections
  const sections = Object.keys(ROUTE_TABLE_MAP);
  for (const sec of sections) {
    performance[sec] = { correct: 0, total: 0 };
  }

  // Aggregate questions data from exams
  for (const exam of examHistoryList) {
    if (Array.isArray(exam.questions_data)) {
      for (const q of exam.questions_data) {
        const secName = q.section_name;
        if (secName && performance[secName] !== undefined) {
          performance[secName].total++;
          if (q.selected_answer === q.correct_answer) {
            performance[secName].correct++;
          }
        }
      }
    }
  }

  const result = Object.entries(performance).map(([section, data]) => {
    return {
      section,
      displayName: section.replace(/-/g, ' ').toUpperCase(),
      accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
      total_questions: data.total
    };
  });

  res.json(result);
});

// BACKUP EXPORT - FULL COMPLETE APPLICATION BACKUP
app.get('/api/backup/export', (req, res) => {
  const fullData = db.getData();
  
  const englishTables: (keyof DatabaseSchema)[] = ['root_words', 'general_words', 'word_smart_1', 'word_smart_2', 'bank_vocab', 'news_vocab', 'one_word_substitution', 'phrases_idioms', 'numbers', 'gender'];
  const banglaTables: (keyof DatabaseSchema)[] = ['bakko_sankochan', 'bagdhara', 'samartha_shabd', 'biporit_shabd', 'poribhasha', 'shobdartha', 'shobdjor'];
  
  const totalEnglish = englishTables.reduce((sum, t) => sum + (fullData[t]?.length || 0), 0);
  const totalBangla = banglaTables.reduce((sum, t) => sum + (fullData[t]?.length || 0), 0);
  
  const backup = {
    app: "Ultimate Job Prep",
    version: "2.0",
    description: "Complete database backup containing English & Bengali vocabulary, Mistake Bank, Study Progress syllabus & completion, Study Resources, Exam History, Daily Check-ins, and Targets.",
    exported_at: new Date().toISOString(),
    summary: {
      total_english_words: totalEnglish,
      total_bangla_words: totalBangla,
      total_mistakes: fullData.mistake_bank?.length || 0,
      total_study_subjects: fullData.study_progress?.length || 0,
      total_study_resources: fullData.study_resources?.length || 0,
      total_exam_logs: fullData.exam_history?.length || 0,
      total_checkin_days: fullData.daily_checkins?.length || 0,
      total_daily_targets: fullData.daily_targets?.length || 0,
      total_syllabuses: fullData.syllabuses?.length || 0
    },
    data: {
      root_words: fullData.root_words || [],
      general_words: fullData.general_words || [],
      word_smart_1: fullData.word_smart_1 || [],
      word_smart_2: fullData.word_smart_2 || [],
      bank_vocab: fullData.bank_vocab || [],
      news_vocab: fullData.news_vocab || [],
      one_word_substitution: fullData.one_word_substitution || [],
      phrases_idioms: fullData.phrases_idioms || [],
      numbers: fullData.numbers || [],
      gender: fullData.gender || [],
      bakko_sankochan: fullData.bakko_sankochan || [],
      bagdhara: fullData.bagdhara || [],
      samartha_shabd: fullData.samartha_shabd || [],
      biporit_shabd: fullData.biporit_shabd || [],
      poribhasha: fullData.poribhasha || [],
      shobdartha: fullData.shobdartha || [],
      shobdjor: fullData.shobdjor || [],
      exam_history: fullData.exam_history || [],
      mistake_bank: fullData.mistake_bank || [],
      study_progress: fullData.study_progress || [],
      study_resources: fullData.study_resources || [],
      daily_checkins: fullData.daily_checkins || [],
      daily_targets: fullData.daily_targets || [],
      syllabuses: fullData.syllabuses || []
    }
  };
  res.setHeader('Content-disposition', `attachment; filename=UltimateJobPrep_FullBackup_${new Date().toISOString().split('T')[0]}.json`);
  res.setHeader('Content-type', 'application/json');
  res.write(JSON.stringify(backup, null, 2));
  res.end();
});

// BACKUP IMPORT
app.post('/api/backup/import', (req, res) => {
  const { backupData, mergeOption } = req.body;
  if (!backupData) {
    return res.status(400).json({ error: 'Missing backup data payload.' });
  }

  const result = db.importBackup(backupData, mergeOption || 'merge');
  if (!result.success) {
    return res.status(400).json({ error: result.message });
  }

  res.json({
    success: true,
    stats: result.stats,
    message: 'Backup imported successfully.'
  });
});

// Section details list endpoint for dashboard Overview Grid
app.get('/api/sections/overview', (req, res) => {
  const result: any[] = [];
  for (const [routeType, dbTable] of Object.entries(ROUTE_TABLE_MAP)) {
    const list = db.getCollection(dbTable);
    const count = list.length;
    let lastUpdated = 'Never';
    if (count > 0) {
      const dates = list.map(item => new Date(item.updated_at || item.created_at).getTime());
      const maxDate = new Date(Math.max(...dates));
      lastUpdated = maxDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    result.push({
      section: routeType,
      displayName: routeType.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      table: dbTable,
      count,
      lastUpdated,
      isBangla: ['bakko-sankochan', 'bagdhara', 'samartha-shabd', 'biporit-shabd', 'poribhasha', 'shobdartha', 'shobdjor'].includes(routeType)
    });
  }
  res.json(result);
});

// Recent activity feed endpoint
app.get('/api/sections/recent', (req, res) => {
  const allActivities: any[] = [];
  for (const [routeType, dbTable] of Object.entries(ROUTE_TABLE_MAP)) {
    const list = db.getCollection(dbTable);
    for (const item of list) {
      allActivities.push({
        id: item.id,
        table: dbTable,
        section: routeType,
        displayName: routeType.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        label: item.word || item.phrase || item.substitution || item.singular || item.clause || item.term || item.root_word || '',
        meaning: item.bangla_meaning || item.meaning || item.plural || item.feminine || item.word || item.antonym || (item.synonyms ? item.synonyms.join(', ') : '') || item.paired_word || '',
        updated_at: item.updated_at || item.created_at
      });
    }
  }

  // Sort activities by updated_at descending
  allActivities.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  res.json(allActivities.slice(0, 5));
});

// ==================== STUDY PROGRESS ENDPOINTS ====================

// GET all study progress with stats
app.get('/api/study-progress', (req, res) => {
  const subjects = db.getStudyProgress();
  const stats = db.getStudyStats();
  res.json({ subjects, stats });
});

// GET study progress stats only
app.get('/api/study-progress/stats', (req, res) => {
  const stats = db.getStudyStats();
  res.json(stats);
});

// POST - Add a new book to subject
app.post('/api/study-progress/book', (req, res) => {
  const { subjectId, title, author } = req.body;
  if (!subjectId || !title) {
    return res.status(400).json({ error: 'Subject ID and Book Title are required.' });
  }
  const book = db.addStudyBook(subjectId, { title, author });
  if (!book) {
    return res.status(404).json({ error: 'Subject not found.' });
  }
  res.json({ success: true, book, stats: db.getStudyStats() });
});

// PUT - Edit a book
app.put('/api/study-progress/book/:id', (req, res) => {
  const { id } = req.params;
  const book = db.editStudyBook(id, req.body);
  if (!book) {
    return res.status(404).json({ error: 'Book not found.' });
  }
  res.json({ success: true, book });
});

// DELETE - Delete a book
app.delete('/api/study-progress/book/:id', (req, res) => {
  const { id } = req.params;
  const success = db.deleteStudyBook(id);
  if (!success) {
    return res.status(404).json({ error: 'Book not found.' });
  }
  res.json({ success: true, stats: db.getStudyStats() });
});

// POST - Add a new topic to a book
app.post('/api/study-progress/topic', (req, res) => {
  const { bookId, title } = req.body;
  if (!bookId || !title) {
    return res.status(400).json({ error: 'Book ID and Topic Title are required.' });
  }
  const topic = db.addStudyTopic(bookId, { title });
  if (!topic) {
    return res.status(404).json({ error: 'Book not found.' });
  }
  res.json({ success: true, topic, stats: db.getStudyStats() });
});

// PUT - Edit a topic
app.put('/api/study-progress/topic/:id', (req, res) => {
  const { id } = req.params;
  const topic = db.editStudyTopic(id, req.body);
  if (!topic) {
    return res.status(404).json({ error: 'Topic not found.' });
  }
  res.json({ success: true, topic });
});

// DELETE - Delete a topic
app.delete('/api/study-progress/topic/:id', (req, res) => {
  const { id } = req.params;
  const success = db.deleteStudyTopic(id);
  if (!success) {
    return res.status(404).json({ error: 'Topic not found.' });
  }
  res.json({ success: true, stats: db.getStudyStats() });
});

// POST - Add a new subtopic to a topic or another subtopic
app.post('/api/study-progress/subtopic', (req, res) => {
  const { topicId, parentId, title, notes } = req.body;
  const targetParentId = parentId || topicId;
  if (!targetParentId || !title) {
    return res.status(400).json({ error: 'Parent ID / Topic ID and Subtopic Title are required.' });
  }
  const subtopic = db.addStudySubtopic(targetParentId, { title, notes });
  if (!subtopic) {
    return res.status(404).json({ error: 'Parent topic or subtopic not found.' });
  }
  res.json({ success: true, subtopic, stats: db.getStudyStats() });
});

// PUT - Edit a subtopic
app.put('/api/study-progress/subtopic/:id', (req, res) => {
  const { id } = req.params;
  const subtopic = db.editStudySubtopic(id, req.body);
  if (!subtopic) {
    return res.status(404).json({ error: 'Subtopic not found.' });
  }
  res.json({ success: true, subtopic, stats: db.getStudyStats() });
});

// PUT - Toggle a subtopic completion status
app.put('/api/study-progress/subtopic/:id/toggle', (req, res) => {
  const { id } = req.params;
  const result = db.toggleStudySubtopic(id);
  if (!result) {
    return res.status(404).json({ error: 'Subtopic not found.' });
  }
  res.json({ success: true, ...result, stats: db.getStudyStats() });
});

// DELETE - Delete a subtopic
app.delete('/api/study-progress/subtopic/:id', (req, res) => {
  const { id } = req.params;
  const success = db.deleteStudySubtopic(id);
  if (!success) {
    return res.status(404).json({ error: 'Subtopic not found.' });
  }
  res.json({ success: true, stats: db.getStudyStats() });
});

// PUT - Save all study progress state (bulk sync)
app.put('/api/study-progress/save-all', (req, res) => {
  const { subjects } = req.body;
  if (!subjects || !Array.isArray(subjects)) {
    return res.status(400).json({ error: 'Missing subjects array.' });
  }
  const success = db.updateAllStudyProgress(subjects);
  res.json({ success, stats: db.getStudyStats() });
});

// ==================== STUDY RESOURCES ENDPOINTS ====================

// GET - List study resources (filter by subjectId optionally)
app.get('/api/study-resources', (req, res) => {
  const { subjectId } = req.query;
  const resources = db.getStudyResources(subjectId ? String(subjectId) : undefined);
  res.json({ resources });
});

// POST - Add a new study resource / class link
app.post('/api/study-resources', (req, res) => {
  const { subject_id, title, link_url, display_text, resource_type, notes, book_reference } = req.body;
  if (!subject_id || !title || !link_url) {
    return res.status(400).json({ error: 'Subject, Title, and Link URL are required.' });
  }
  const resource = db.addStudyResource({
    subject_id,
    title,
    link_url,
    display_text: display_text || title,
    resource_type: resource_type || 'other',
    notes,
    book_reference
  });
  res.status(201).json({ success: true, resource });
});

// PUT - Edit a study resource
app.put('/api/study-resources/:id', (req, res) => {
  const { id } = req.params;
  const updated = db.editStudyResource(id, req.body);
  if (!updated) {
    return res.status(404).json({ error: 'Resource not found.' });
  }
  res.json({ success: true, resource: updated });
});

// DELETE - Delete a study resource
app.delete('/api/study-resources/:id', (req, res) => {
  const { id } = req.params;
  const success = db.deleteStudyResource(id);
  if (!success) {
    return res.status(404).json({ error: 'Resource not found.' });
  }
  res.json({ success: true, message: 'Resource deleted successfully.' });
});

// PUT - Save / reorder all study resources
app.put('/api/study-resources/save-all', (req, res) => {
  const { resources, subjectId } = req.body;
  if (!resources || !Array.isArray(resources)) {
    return res.status(400).json({ error: 'Missing resources array.' });
  }
  const success = db.updateAllStudyResources(resources, subjectId);
  res.json({ success });
});

// ==================== SYLLABUS & MARKS DISTRIBUTION API ====================

// GET - List all exam syllabuses
app.get('/api/syllabus', (req, res) => {
  const syllabuses = db.getSyllabuses();
  res.json({ syllabuses });
});

// GET - Get single exam syllabus
app.get('/api/syllabus/:id', (req, res) => {
  const { id } = req.params;
  const exam = db.getSyllabus(id);
  if (!exam) {
    return res.status(404).json({ error: 'Exam syllabus not found.' });
  }
  res.json({ syllabus: exam });
});

// POST - Create a new exam syllabus
app.post('/api/syllabus', (req, res) => {
  const { title, shortCode, organization, notes, preliminary, written } = req.body;
  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Exam title is required.' });
  }
  const created = db.addSyllabus({
    title,
    shortCode,
    organization,
    notes,
    preliminary,
    written
  });
  res.status(201).json({ success: true, syllabus: created });
});

// PUT - Update an exam syllabus
app.put('/api/syllabus/:id', (req, res) => {
  const { id } = req.params;
  const updated = db.updateSyllabus(id, req.body);
  if (!updated) {
    return res.status(404).json({ error: 'Exam syllabus not found.' });
  }
  res.json({ success: true, syllabus: updated });
});

// DELETE - Delete an exam syllabus
app.delete('/api/syllabus/:id', (req, res) => {
  const { id } = req.params;
  const deleted = db.deleteSyllabus(id);
  if (!deleted) {
    return res.status(404).json({ error: 'Exam syllabus not found.' });
  }
  res.json({ success: true, message: 'Exam syllabus deleted successfully.' });
});

// POST - Add subject to preliminary or written part
app.post('/api/syllabus/:id/subject', (req, res) => {
  const { id } = req.params;
  const { part, name, totalMarks, notes } = req.body;
  if (!part || (part !== 'preliminary' && part !== 'written')) {
    return res.status(400).json({ error: 'Invalid or missing part (must be preliminary or written).' });
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Subject name is required.' });
  }
  const subject = db.addSyllabusSubject(id, part, { name, totalMarks, notes });
  if (!subject) {
    return res.status(404).json({ error: 'Failed to add subject. Syllabus not found.' });
  }
  res.status(201).json({ success: true, subject, syllabus: db.getSyllabus(id) });
});

// PUT - Edit subject
app.put('/api/syllabus/:id/subject/:subjectId', (req, res) => {
  const { id, subjectId } = req.params;
  const { part, name, totalMarks, notes } = req.body;
  if (!part || (part !== 'preliminary' && part !== 'written')) {
    return res.status(400).json({ error: 'Invalid or missing part.' });
  }
  const subject = db.editSyllabusSubject(id, part, subjectId, { name, totalMarks, notes });
  if (!subject) {
    return res.status(404).json({ error: 'Subject not found.' });
  }
  res.json({ success: true, subject, syllabus: db.getSyllabus(id) });
});

// DELETE - Delete subject
app.delete('/api/syllabus/:id/subject/:subjectId', (req, res) => {
  const { id, subjectId } = req.params;
  const part = (req.query.part as 'preliminary' | 'written') || (req.body.part as 'preliminary' | 'written');
  if (!part || (part !== 'preliminary' && part !== 'written')) {
    return res.status(400).json({ error: 'Invalid or missing part parameter.' });
  }
  const success = db.deleteSyllabusSubject(id, part, subjectId);
  if (!success) {
    return res.status(404).json({ error: 'Failed to delete subject.' });
  }
  res.json({ success: true, syllabus: db.getSyllabus(id) });
});

// POST - Add topic to subject
app.post('/api/syllabus/:id/topic', (req, res) => {
  const { id } = req.params;
  const { part, subjectId, title, marks, details } = req.body;
  if (!part || (part !== 'preliminary' && part !== 'written')) {
    return res.status(400).json({ error: 'Invalid or missing part parameter.' });
  }
  if (!subjectId || !title) {
    return res.status(400).json({ error: 'Subject ID and Topic Title are required.' });
  }
  const topic = db.addSyllabusTopic(id, part, subjectId, { title, marks: marks ?? 0, details });
  if (!topic) {
    return res.status(404).json({ error: 'Subject or syllabus not found.' });
  }
  res.status(201).json({ success: true, topic, syllabus: db.getSyllabus(id) });
});

// PUT - Edit topic
app.put('/api/syllabus/:id/topic/:topicId', (req, res) => {
  const { id, topicId } = req.params;
  const { part, subjectId, title, marks, details, completed } = req.body;
  if (!part || (part !== 'preliminary' && part !== 'written')) {
    return res.status(400).json({ error: 'Invalid or missing part parameter.' });
  }
  if (!subjectId) {
    return res.status(400).json({ error: 'Subject ID is required.' });
  }
  const updated = db.editSyllabusTopic(id, part, subjectId, topicId, { title, marks, details, completed });
  if (!updated) {
    return res.status(404).json({ error: 'Topic not found.' });
  }
  res.json({ success: true, topic: updated, syllabus: db.getSyllabus(id) });
});

// DELETE - Delete topic
app.delete('/api/syllabus/:id/topic/:topicId', (req, res) => {
  const { id, topicId } = req.params;
  const part = (req.query.part as 'preliminary' | 'written') || (req.body.part as 'preliminary' | 'written');
  const subjectId = (req.query.subjectId as string) || (req.body.subjectId as string);
  if (!part || !subjectId) {
    return res.status(400).json({ error: 'part and subjectId are required.' });
  }
  const success = db.deleteSyllabusTopic(id, part, subjectId, topicId);
  if (!success) {
    return res.status(404).json({ error: 'Failed to delete topic.' });
  }
  res.json({ success: true, syllabus: db.getSyllabus(id) });
});

// PATCH - Toggle topic completion
app.patch('/api/syllabus/:id/toggle-topic', (req, res) => {
  const { id } = req.params;
  const { part, subjectId, topicId } = req.body;
  if (!part || !subjectId || !topicId) {
    return res.status(400).json({ error: 'part, subjectId, and topicId are required.' });
  }
  const result = db.toggleSyllabusTopic(id, part, subjectId, topicId);
  if (!result) {
    return res.status(404).json({ error: 'Topic not found.' });
  }
  res.json({ success: true, ...result, syllabus: db.getSyllabus(id) });
});

// POST - Reset syllabuses to default
app.post('/api/syllabus/reset-defaults', (req, res) => {
  const syllabuses = db.resetSyllabusesToDefault();
  res.json({ success: true, syllabuses });
});

// START EXPRESS + VITE INTEGRATION
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Ultimate Job Prep running at http://localhost:${PORT}`);
  });
}

startServer();
