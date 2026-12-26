import localforage from 'localforage';
import {
  SectionResponse,
  ExamHistory,
  MistakeBankEntry,
  AnalyticsSummary,
  SectionPerformance,
  SectionOverview,
  RecentActivity,
  StudyStats,
  StudyBook,
  StudyTopic,
  StudySubtopic,
  SubjectProgress,
  StudyResource,
  ResourceType,
  DailyTarget,
  DailyTargetsResponse,
  CheckinStatus,
  ExamSyllabus,
  ExamSyllabusPart,
  SyllabusSubject,
  SyllabusTopicItem,
  VocabTopicMeta,
  CustomTopicLayout
} from '../types';
import {
  DatabaseSchema,
  VocabTableName,
  ROUTE_TABLE_MAP,
  ENGLISH_TABLES,
  BANGLA_TABLES,
  ALL_VOCAB_TABLES,
  BUILTIN_VOCAB_TOPICS,
  VOCAB_TOPICS_UPDATED_EVENT,
  DEFAULT_STUDY_PROGRESS,
  DEFAULT_STUDY_RESOURCES,
  createEmptyStudyProgress,
  createSeedDatabase,
  createEmptyDatabase
} from '../data/defaultSeedData';
import { DEFAULT_SYLLABUSES } from '../data/defaultSyllabuses';
import { backupTracker } from './backupTracker';

const appStore = localforage.createInstance({
  name: 'UltimateJobPrep',
  storeName: 'app_main_data',
  description: 'Stores all Ultimate Job Prep sections, vocabulary, exams, study progress, resources, targets & syllabuses in IndexedDB'
});

const APP_DB_KEY = 'app_database_v1';
const APP_CLEARED_KEY = 'app_explicitly_cleared';

const clone = <T>(val: T): T => JSON.parse(JSON.stringify(val));

class LocalDbService {
  private initPromise: Promise<DatabaseSchema> | null = null;
  private writeQueue: Promise<any> = Promise.resolve();

  private runExclusive<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(fn, fn);
    this.writeQueue = next.catch(() => {});
    return next;
  }

  private async getDb(): Promise<DatabaseSchema> {
    if (!this.initPromise) {
      this.initPromise = this.initializeDb();
    }
    return this.initPromise;
  }

  private async persistDb(data: DatabaseSchema, clearExplicitFlag = false, trackChange = true): Promise<void> {
    if (clearExplicitFlag) {
      await appStore.removeItem(APP_CLEARED_KEY);
    }
    await appStore.setItem(APP_DB_KEY, data);
    if (trackChange) {
      backupTracker.recordChange(1);
    }
  }

  private normalizeSchema(raw: any, wasCleared: boolean): { data: DatabaseSchema; modified: boolean } {
    const seed = createSeedDatabase();
    let modified = false;
    const parsed: any = raw && typeof raw === 'object' ? { ...raw } : {};

    for (const t of ALL_VOCAB_TABLES) {
      if (!Array.isArray(parsed[t])) {
        parsed[t] = wasCleared ? [] : clone(seed[t]);
        modified = true;
      }
    }

    if (!Array.isArray(parsed.custom_vocab_topics)) {
      parsed.custom_vocab_topics = [];
      modified = true;
    }
    if (!parsed.custom_vocab_entries || typeof parsed.custom_vocab_entries !== 'object' || Array.isArray(parsed.custom_vocab_entries)) {
      parsed.custom_vocab_entries = {};
      modified = true;
    }
    if (!Array.isArray(parsed.hidden_vocab_topics)) {
      parsed.hidden_vocab_topics = [];
      modified = true;
    }
    if (!parsed.vocab_topic_overrides || typeof parsed.vocab_topic_overrides !== 'object' || Array.isArray(parsed.vocab_topic_overrides)) {
      parsed.vocab_topic_overrides = {};
      modified = true;
    }

    if (!Array.isArray(parsed.exam_history)) {
      parsed.exam_history = [];
      modified = true;
    }
    if (!Array.isArray(parsed.mistake_bank)) {
      parsed.mistake_bank = [];
      modified = true;
    }
    if (!Array.isArray(parsed.daily_checkins)) {
      parsed.daily_checkins = [];
      modified = true;
    }
    if (!Array.isArray(parsed.daily_targets)) {
      parsed.daily_targets = [];
      modified = true;
    }

    if (!Array.isArray(parsed.study_progress) || parsed.study_progress.length === 0) {
      parsed.study_progress = wasCleared ? createEmptyStudyProgress() : clone(DEFAULT_STUDY_PROGRESS);
      modified = true;
    } else if (parsed.study_progress.some((s: any) => /[\u0980-\u09FF]/.test(s.bengaliName || s.name || ''))) {
      parsed.study_progress = wasCleared ? createEmptyStudyProgress() : clone(DEFAULT_STUDY_PROGRESS);
      modified = true;
    } else {
      // Ensure 'gk' subject exists without overwriting intentionally emptied books
      const hasGk = parsed.study_progress.some((s: any) => s.id === 'gk');
      if (!hasGk) {
        const defaultGk = DEFAULT_STUDY_PROGRESS.find(s => s.id === 'gk');
        if (defaultGk) {
          parsed.study_progress.push(wasCleared ? { ...clone(defaultGk), books: [] } : clone(defaultGk));
          modified = true;
        }
      } else {
        const gkSub = parsed.study_progress.find((s: any) => s.id === 'gk');
        if (gkSub && !Array.isArray(gkSub.books)) {
          gkSub.books = [];
          modified = true;
        }
      }
    }

    if (!Array.isArray(parsed.study_resources)) {
      parsed.study_resources = wasCleared ? [] : clone(DEFAULT_STUDY_RESOURCES);
      modified = true;
    } else if (parsed.study_resources.some((r: any) => /[\u0980-\u09FF]/.test(r.title || ''))) {
      parsed.study_resources = wasCleared ? [] : clone(DEFAULT_STUDY_RESOURCES);
      modified = true;
    }

    if (!Array.isArray(parsed.syllabuses)) {
      parsed.syllabuses = wasCleared ? [] : clone(DEFAULT_SYLLABUSES);
      modified = true;
    } else if (
      !wasCleared &&
      (parsed.syllabuses.length === 0 ||
        parsed.syllabuses.some((s: any) => /[\u0980-\u09FF]/.test(s.title || '')))
    ) {
      parsed.syllabuses = clone(DEFAULT_SYLLABUSES);
      modified = true;
    }

    return { data: parsed as DatabaseSchema, modified };
  }

  private async tryAutoMigrateFromLegacyServer(): Promise<DatabaseSchema | null> {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    try {
      const res = await fetch('/api/backup/export', { signal: controller.signal });
      if (!res.ok) return null;
      const json = await res.json();
      if (json && json.app === 'Ultimate Job Prep' && json.data && typeof json.data === 'object') {
        const { data } = this.normalizeSchema(json.data, false);
        return data;
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private async initializeDb(): Promise<DatabaseSchema> {
    try {
      const wasCleared = Boolean(await appStore.getItem<boolean>(APP_CLEARED_KEY));
      const existing = await appStore.getItem<DatabaseSchema>(APP_DB_KEY);

      if (existing && typeof existing === 'object') {
        const { data, modified } = this.normalizeSchema(existing, wasCleared);
        if (modified) {
          await this.persistDb(data, false, false);
        }
        return data;
      }

      if (wasCleared) {
        const empty = createEmptyDatabase();
        await this.persistDb(empty, false, false);
        return empty;
      }

      // First-time IndexedDB boot: attempt seamless one-time migration from legacy server DB if available
      const migrated = await this.tryAutoMigrateFromLegacyServer();
      if (migrated) {
        await this.persistDb(migrated, false, false);
        return migrated;
      }

      const seed = createSeedDatabase();
      await this.persistDb(seed, false, false);
      return seed;
    } catch (err) {
      console.error('Failed to initialize IndexedDB storage, using seed fallback:', err);
      return createSeedDatabase();
    }
  }

  private emitTopicsUpdated(): void {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(VOCAB_TOPICS_UPDATED_EVENT));
    }
  }

  private getActiveTopics(db: DatabaseSchema): VocabTopicMeta[] {
    const hiddenSet = new Set(db.hidden_vocab_topics || []);
    const overrides = db.vocab_topic_overrides && typeof db.vocab_topic_overrides === 'object'
      ? db.vocab_topic_overrides
      : {};
    const builtIns = BUILTIN_VOCAB_TOPICS
      .filter(t => !hiddenSet.has(t.id))
      .map(t => ({
        ...t,
        label: (overrides[t.id] && String(overrides[t.id]).trim()) ? String(overrides[t.id]).trim() : t.label
      }));
    const customs = (db.custom_vocab_topics || []).map(t => ({
      ...t,
      isCustom: true,
      table: t.table || `custom_${t.id}`
    }));
    const all = [...builtIns, ...customs];
    return [...all.filter(t => !t.isBangla), ...all.filter(t => t.isBangla)];
  }

  private findCustomTopic(db: DatabaseSchema, id: string): VocabTopicMeta | undefined {
    return (db.custom_vocab_topics || []).find(t => t.id === id);
  }

  private resolveTopicTarget(
    db: DatabaseSchema,
    type: string
  ): { isCustom: false; tableName: VocabTableName; meta?: VocabTopicMeta } | { isCustom: true; customId: string; tableKey: string; meta: VocabTopicMeta } {
    const tableName = ROUTE_TABLE_MAP[type];
    if (tableName) {
      return {
        isCustom: false,
        tableName,
        meta: BUILTIN_VOCAB_TOPICS.find(t => t.id === type)
      };
    }
    const customMeta = this.findCustomTopic(db, type);
    if (customMeta) {
      return {
        isCustom: true,
        customId: customMeta.id,
        tableKey: customMeta.table || `custom_${customMeta.id}`,
        meta: customMeta
      };
    }
    throw new Error(`Section type '${type}' not found.`);
  }

  private getTopicEntriesArray(db: DatabaseSchema, type: string): any[] {
    const target = this.resolveTopicTarget(db, type);
    if ('tableName' in target) {
      return (db[target.tableName] as any[]) || [];
    }
    return Array.isArray(db.custom_vocab_entries?.[target.customId])
      ? db.custom_vocab_entries[target.customId]
      : [];
  }

  private setTopicEntriesArray(db: DatabaseSchema, type: string, list: any[]): void {
    const target = this.resolveTopicTarget(db, type);
    if ('tableName' in target) {
      (db[target.tableName] as any) = list;
      return;
    }
    if (!db.custom_vocab_entries || typeof db.custom_vocab_entries !== 'object') {
      db.custom_vocab_entries = {};
    }
    db.custom_vocab_entries[target.customId] = list;
  }

  private slugifyTopicId(label: string): string {
    const asciiSlug = label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    if (asciiSlug.length >= 2) {
      return `custom-${asciiSlug}`;
    }
    return `custom-topic-${Date.now().toString(36)}`;
  }

  // ==================== DYNAMIC VOCAB TOPICS ====================

  async getVocabTopics(): Promise<VocabTopicMeta[]> {
    const db = await this.getDb();
    return clone(this.getActiveTopics(db));
  }

  async addCustomVocabTopic(payload: {
    label: string;
    isBangla: boolean;
    layout?: CustomTopicLayout;
    subtitle?: string;
  }): Promise<VocabTopicMeta> {
    return this.runExclusive(async () => {
      const label = String(payload.label || '').trim();
      if (!label) {
        throw new Error('Topic name is required.');
      }

      const db = await this.getDb();
      if (!Array.isArray(db.custom_vocab_topics)) db.custom_vocab_topics = [];
      if (!db.custom_vocab_entries || typeof db.custom_vocab_entries !== 'object') db.custom_vocab_entries = {};

      const activeTopics = this.getActiveTopics(db);
      const duplicate = activeTopics.find(t => t.label.trim().toLowerCase() === label.toLowerCase() && t.isBangla === payload.isBangla);
      if (duplicate) {
        throw new Error('A topic with this name already exists in this category.');
      }

      const baseId = this.slugifyTopicId(label);
      let id = baseId;
      let suffix = 1;
      const usedIds = new Set([
        ...Object.keys(ROUTE_TABLE_MAP),
        ...(db.custom_vocab_topics || []).map(t => t.id),
        'mistake-bank'
      ]);
      while (usedIds.has(id)) {
        suffix++;
        id = `${baseId}-${suffix}`;
      }

      const layout: CustomTopicLayout = payload.layout === 'word' || payload.layout === 'pair'
        ? payload.layout
        : payload.isBangla
          ? 'pair'
          : 'word';

      const newTopic: VocabTopicMeta = {
        id,
        label,
        isBangla: Boolean(payload.isBangla),
        layout,
        subtitle: String(payload.subtitle || '').trim() || undefined,
        isCustom: true,
        table: `custom_${id}`,
        created_at: new Date().toISOString()
      };

      db.custom_vocab_topics.push(newTopic);
      db.custom_vocab_entries[id] = [];

      // Ensure it is not hidden
      if (Array.isArray(db.hidden_vocab_topics)) {
        db.hidden_vocab_topics = db.hidden_vocab_topics.filter(h => h !== id);
      }

      await this.persistDb(db, true);
      this.emitTopicsUpdated();
      return clone(newTopic);
    });
  }

  async renameVocabTopic(topicId: string, newLabel: string): Promise<VocabTopicMeta> {
    return this.runExclusive(async () => {
      const trimmed = String(newLabel || '').trim();
      if (!trimmed) {
        throw new Error('Topic name is required.');
      }

      const db = await this.getDb();
      const activeTopics = this.getActiveTopics(db);
      const current = activeTopics.find(t => t.id === topicId);
      if (!current) {
        throw new Error('Topic not found.');
      }

      const duplicate = activeTopics.find(
        t => t.id !== topicId && t.isBangla === current.isBangla && t.label.trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        throw new Error('A topic with this name already exists in this category.');
      }

      const builtIn = BUILTIN_VOCAB_TOPICS.find(t => t.id === topicId);
      let updated: VocabTopicMeta;
      if (builtIn) {
        if (!db.vocab_topic_overrides || typeof db.vocab_topic_overrides !== 'object' || Array.isArray(db.vocab_topic_overrides)) {
          db.vocab_topic_overrides = {};
        }
        if (trimmed === builtIn.label) {
          delete db.vocab_topic_overrides[topicId];
        } else {
          db.vocab_topic_overrides[topicId] = trimmed;
        }
        updated = { ...builtIn, label: trimmed };
      } else {
        const customTopic = (db.custom_vocab_topics || []).find(t => t.id === topicId);
        if (!customTopic) {
          throw new Error('Topic not found.');
        }
        customTopic.label = trimmed;
        updated = { ...customTopic, isCustom: true, table: customTopic.table || `custom_${customTopic.id}` };
      }

      await this.persistDb(db, true);
      this.emitTopicsUpdated();
      return clone(updated);
    });
  }

  async deleteVocabTopic(topicId: string): Promise<{ success: boolean; message: string }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const builtInTable = ROUTE_TABLE_MAP[topicId];

      if (builtInTable) {
        if (!Array.isArray(db.hidden_vocab_topics)) db.hidden_vocab_topics = [];
        if (!db.hidden_vocab_topics.includes(topicId)) {
          db.hidden_vocab_topics.push(topicId);
        }
        (db[builtInTable] as any) = [];
        if (Array.isArray(db.mistake_bank)) {
          db.mistake_bank = db.mistake_bank.filter(m => m.section_name !== topicId && m.entry_table !== builtInTable);
        }
        await this.persistDb(db, true);
        this.emitTopicsUpdated();
        return { success: true, message: 'Topic deleted successfully.' };
      }

      const customIdx = (db.custom_vocab_topics || []).findIndex(t => t.id === topicId);
      if (customIdx === -1) {
        throw new Error('Topic not found.');
      }
      const removed = db.custom_vocab_topics[customIdx];
      const tableKey = removed.table || `custom_${topicId}`;
      db.custom_vocab_topics.splice(customIdx, 1);
      if (db.custom_vocab_entries && typeof db.custom_vocab_entries === 'object') {
        delete db.custom_vocab_entries[topicId];
      }
      if (Array.isArray(db.mistake_bank)) {
        db.mistake_bank = db.mistake_bank.filter(m => m.section_name !== topicId && m.entry_table !== tableKey);
      }

      await this.persistDb(db, true);
      this.emitTopicsUpdated();
      return { success: true, message: 'Topic deleted successfully.' };
    });
  }

  // ==================== VOCABULARY CRUD & QUERIES ====================

  async getSectionData<T>(
    type: string,
    params: { search?: string; sort?: string; order?: 'asc' | 'desc'; page?: number; limit?: number } = {}
  ): Promise<SectionResponse<T>> {
    const db = await this.getDb();
    let list = [...this.getTopicEntriesArray(db, type)];

    const { search, sort, order, page = 1, limit = 20 } = params;

    if (search) {
      const query = String(search).toLowerCase();
      list = list.filter(item =>
        Object.entries(item).some(([key, val]) => {
          if (key === 'id' || key === 'created_at' || key === 'updated_at') return false;
          if (Array.isArray(val)) {
            return val.some(v => String(v).toLowerCase().includes(query));
          }
          return String(val ?? '').toLowerCase().includes(query);
        })
      );
    }

    if (sort) {
      const isAsc = String(order).toLowerCase() !== 'desc';
      list.sort((a: any, b: any) => {
        const valA = a[sort];
        const valB = b[sort];
        if (valA === undefined || valB === undefined) return 0;
        if (typeof valA === 'string' && typeof valB === 'string') {
          return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return isAsc ? valA - valB : valB - valA;
      });
    } else {
      list.sort((a, b) => b.id - a.id);
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Number(limit) || 20);
    const totalCount = list.length;
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedList = list.slice(startIndex, startIndex + limitNum);

    return {
      data: clone(paginatedList) as T[],
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(totalCount / limitNum)
      }
    };
  }

  async addEntry<T>(type: string, entry: any): Promise<T> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const list = [...this.getTopicEntriesArray(db, type)];
      const newId = list.length > 0 ? Math.max(...list.map(i => i.id || 0)) + 1 : 1;
      const timestamp = new Date().toISOString();
      const newEntry = {
        id: newId,
        ...entry,
        created_at: timestamp,
        updated_at: timestamp
      };
      list.push(newEntry);
      this.setTopicEntriesArray(db, type, list);
      await this.persistDb(db, true);
      return clone(newEntry) as T;
    });
  }

  async editEntry<T>(type: string, id: number, entry: any): Promise<T> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const list = [...this.getTopicEntriesArray(db, type)];
      const index = list.findIndex(item => item.id === id);
      if (index === -1) {
        throw new Error('Entry not found');
      }
      const updatedEntry = {
        ...list[index],
        ...entry,
        id,
        updated_at: new Date().toISOString()
      };
      list[index] = updatedEntry;
      this.setTopicEntriesArray(db, type, list);
      await this.persistDb(db);
      return clone(updatedEntry) as T;
    });
  }

  async deleteEntry(type: string, id: number): Promise<{ success: boolean; message: string }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const list = [...this.getTopicEntriesArray(db, type)];
      const index = list.findIndex(item => item.id === id);
      if (index === -1) {
        throw new Error('Entry not found');
      }
      list.splice(index, 1);
      this.setTopicEntriesArray(db, type, list);
      await this.persistDb(db);
      return { success: true, message: 'Deleted successfully' };
    });
  }

  async clearTopicData(type: string): Promise<{ success: boolean; message: string }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      this.setTopicEntriesArray(db, type, []);
      await this.persistDb(db);
      return { success: true, message: `All data for ${type} cleared successfully.` };
    });
  }

  async clearAllData(): Promise<{ success: boolean; message: string }> {
    return this.runExclusive(async () => {
      const empty = createEmptyDatabase();
      await appStore.setItem(APP_CLEARED_KEY, true);
      await appStore.setItem(APP_DB_KEY, empty);
      this.initPromise = Promise.resolve(clone(empty));
      backupTracker.resetAll();
      this.emitTopicsUpdated();
      return { success: true, message: 'All database data cleared successfully.' };
    });
  }

  // ==================== OVERVIEW & RECENT ACTIVITY ====================

  async getSectionsOverview(): Promise<SectionOverview[]> {
    const db = await this.getDb();
    const result: SectionOverview[] = [];
    const activeTopics = this.getActiveTopics(db);

    for (const topic of activeTopics) {
      const list = topic.isCustom
        ? (db.custom_vocab_entries?.[topic.id] || [])
        : ((db[topic.table as VocabTableName] as any[]) || []);
      const count = list.length;
      let lastUpdated = 'Never';
      if (count > 0) {
        const dates = list.map(item => new Date(item.updated_at || item.created_at).getTime()).filter(n => !isNaN(n));
        if (dates.length > 0) {
          const maxDate = new Date(Math.max(...dates));
          lastUpdated = maxDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
        }
      }

      result.push({
        section: topic.id,
        displayName: topic.label,
        table: topic.table || `custom_${topic.id}`,
        count,
        lastUpdated,
        isBangla: topic.isBangla,
        subtitle: topic.subtitle,
        isCustom: topic.isCustom,
        layout: topic.layout
      });
    }

    return result;
  }

  async getRecentActivity(): Promise<RecentActivity[]> {
    const db = await this.getDb();
    const allActivities: RecentActivity[] = [];
    const activeTopics = this.getActiveTopics(db);

    for (const topic of activeTopics) {
      const dbTable = topic.table || `custom_${topic.id}`;
      const list = topic.isCustom
        ? (db.custom_vocab_entries?.[topic.id] || [])
        : ((db[dbTable as VocabTableName] as any[]) || []);
      for (const item of list) {
        allActivities.push({
          id: item.id,
          table: dbTable,
          section: topic.id,
          displayName: topic.label,
          label: item.word || item.phrase || item.proverb || item.substitution || item.singular || item.clause || item.term || item.root_word || '',
          meaning:
            item.bangla_meaning ||
            item.meaning ||
            item.plural ||
            item.feminine ||
            item.word ||
            item.antonym ||
            (Array.isArray(item.synonyms) ? item.synonyms.join(', ') : '') ||
            item.paired_word ||
            '',
          updated_at: item.updated_at || item.created_at
        });
      }
    }

    allActivities.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return allActivities.slice(0, 5);
  }

  // ==================== EXAM GENERATOR & HISTORY ====================

  private shuffleArray<T>(items: T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  async generateExam(config: Record<string, number>): Promise<{ questions: any[] }> {
    if (!config || typeof config !== 'object') {
      throw new Error('Missing topic configuration.');
    }

    const db = await this.getDb();
    const questions: any[] = [];
    const seenEntryKeys = new Set<string>();
    const seenQuestionTexts = new Set<string>();

    // Process mistake-bank first so mixed exams do not duplicate those entries
    const entries = Object.entries(config).sort(([a], [b]) => {
      if (a === 'mistake-bank') return -1;
      if (b === 'mistake-bank') return 1;
      return 0;
    });

    for (const [routeType, count] of entries) {
      const qCount = parseInt(String(count), 10) || 0;
      if (qCount <= 0) continue;

      // Support 'mistake-bank' mixed seamlessly with any vocabulary topics
      if (routeType === 'mistake-bank') {
        try {
          const mistakeRes = await this.generateMistakeExam(qCount);
          for (const mq of mistakeRes.questions) {
            const entryKey = `${mq.entry_table}:${mq.entry_id}`;
            const qKey = String(mq.question_text || '').trim().toLowerCase();
            if (!qKey || seenEntryKeys.has(entryKey) || seenQuestionTexts.has(qKey)) continue;
            seenEntryKeys.add(entryKey);
            seenQuestionTexts.add(qKey);
            questions.push(mq);
          }
        } catch {
          // Ignore if mistake bank is empty
        }
        continue;
      }

      const builtInTable = ROUTE_TABLE_MAP[routeType];
      const customMeta = !builtInTable ? this.findCustomTopic(db, routeType) : undefined;
      if (!builtInTable && !customMeta) continue;

      const tableName = builtInTable || (customMeta!.table || `custom_${customMeta!.id}`);
      const allEntries = builtInTable
        ? ((db[builtInTable] as any[]) || [])
        : (db.custom_vocab_entries?.[customMeta!.id] || []);
      if (allEntries.length < 4) continue;

      const shuffled = this.shuffleArray(allEntries);
      let addedForTopic = 0;

      for (const entry of shuffled) {
        if (addedForTopic >= qCount) break;

        const entryKey = `${tableName}:${entry.id}`;
        if (seenEntryKeys.has(entryKey)) continue;

        let questionText = '';
        let correctAnswer = '';
        let wrongAnswers: string[] = [];
        const pool = allEntries.filter(e => e.id !== entry.id);

        const isWordStyle =
          tableName === 'root_words' ||
          tableName === 'general_words' ||
          tableName === 'word_smart_1' ||
          tableName === 'word_smart_2' ||
          tableName === 'bank_vocab' ||
          tableName === 'news_vocab' ||
          Boolean(customMeta && customMeta.layout === 'word');

        if (isWordStyle) {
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
            questionText = customMeta?.isBangla
              ? `'${entry.word}' এর সঠিক অর্থ কোনটি?`
              : `What is the Bengali meaning of '${entry.word}'?`;
            correctAnswer = entry.bangla_meaning || entry.meaning || '';
            wrongAnswers = pool.map(e => e.bangla_meaning || e.meaning).filter(Boolean);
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
        } else if (customMeta && customMeta.layout === 'pair') {
          questionText = customMeta.isBangla
            ? `'${entry.word}' এর সঠিক অর্থ কোনটি?`
            : `What does '${entry.word}' mean?`;
          correctAnswer = entry.meaning || entry.bangla_meaning || '';
          wrongAnswers = pool
            .map(e => e.meaning || e.bangla_meaning || '')
            .filter(val => val && val !== correctAnswer);
        } else {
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
              questionText = `'${entry.word}' এর সঠিক অর্থ কোনটি?`;
              correctAnswer = entry.paired_word;
              break;
            case 'probad_probochon':
              questionText = `'${entry.proverb}' প্রবাদ-প্রবচনটির সঠিক অর্থ কোনটি?`;
              correctAnswer = entry.meaning;
              break;
          }

          if (correctAnswer) {
            if (tableName === 'samartha_shabd') {
              wrongAnswers = pool
                .map(e => (e.synonyms && e.synonyms[0] ? e.synonyms[0] : ''))
                .filter(val => val && val !== correctAnswer);
            } else {
              wrongAnswers = pool
                .map(e => {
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
                  if (tableName === 'probad_probochon') return e.meaning;
                  return '';
                })
                .filter(val => val && val !== correctAnswer);
            }
          }
        }

        const qKey = questionText.trim().toLowerCase();
        if (!questionText.trim() || !correctAnswer || seenQuestionTexts.has(qKey)) {
          continue;
        }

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

        while (uniqueWrongAnswers.length < 3) {
          uniqueWrongAnswers.push(`Option ${uniqueWrongAnswers.length + 1} fallback`);
        }

        const selectedWrongs = this.shuffleArray(uniqueWrongAnswers).slice(0, 3);
        const options = this.shuffleArray([correctAnswer, ...selectedWrongs]);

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

    return { questions: this.shuffleArray(questions) };
  }

  async submitExam(payload: {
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
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const historyList = db.exam_history || [];
      const newExamId = historyList.length > 0 ? Math.max(...historyList.map(h => h.id || 0)) + 1 : 1;

      const negRate = payload.negative_mark_rate !== undefined ? parseFloat(String(payload.negative_mark_rate)) || 0 : 0;
      const correctCount = parseInt(String(payload.correct_count), 10) || 0;
      const wrongCount = parseInt(String(payload.wrong_count), 10) || 0;
      const negDeducted =
        payload.negative_marks_deducted !== undefined
          ? parseFloat(String(payload.negative_marks_deducted)) || 0
          : Math.round(wrongCount * negRate * 100) / 100;
      const marksObtained =
        payload.marks_obtained !== undefined
          ? parseFloat(String(payload.marks_obtained))
          : Math.max(0, Math.round((correctCount - negDeducted) * 100) / 100);

      const savedHistory: ExamHistory = {
        id: newExamId,
        exam_date: new Date().toISOString(),
        sections_used: payload.sections_used || [],
        total_questions: parseInt(String(payload.total_questions), 10) || 0,
        correct_count: correctCount,
        wrong_count: wrongCount,
        skipped_count: parseInt(String(payload.skipped_count), 10) || 0,
        accuracy: parseFloat(String(payload.accuracy)) || 0,
        negative_mark_rate: negRate,
        marks_obtained: marksObtained,
        negative_marks_deducted: negDeducted,
        time_limit_seconds: payload.time_limit_seconds !== undefined ? parseInt(String(payload.time_limit_seconds), 10) : undefined,
        time_taken_seconds: payload.time_taken_seconds !== undefined ? parseInt(String(payload.time_taken_seconds), 10) : undefined,
        questions_data: payload.questions_data || []
      };

      historyList.push(savedHistory);
      db.exam_history = historyList;

      if (Array.isArray(payload.wrong_questions)) {
        const mistakes = db.mistake_bank || [];
        for (const q of payload.wrong_questions) {
          const entryId = parseInt(String(q.entry_id), 10);
          const existing = mistakes.find(m => m.entry_table === q.entry_table && m.entry_id === entryId);
          if (existing) {
            existing.wrong_count = (existing.wrong_count || 1) + 1;
            existing.last_wrong_date = new Date().toISOString();
            existing.is_mastered = 0;
          } else {
            const nextMistakeId = mistakes.length > 0 ? Math.max(...mistakes.map(m => m.id || 0)) + 1 : 1;
            mistakes.push({
              id: nextMistakeId,
              section_name: q.section_name,
              entry_id: entryId,
              entry_table: q.entry_table,
              question_text: q.question_text,
              correct_answer: q.correct_answer,
              wrong_count: 1,
              last_wrong_date: new Date().toISOString(),
              is_mastered: 0
            });
          }
        }
        db.mistake_bank = mistakes;
      }

      await this.persistDb(db);
      return clone(savedHistory);
    });
  }

  async getExamHistory(): Promise<ExamHistory[]> {
    const db = await this.getDb();
    const list = [...(db.exam_history || [])];
    list.sort((a, b) => new Date(b.exam_date).getTime() - new Date(a.exam_date).getTime());
    return clone(list);
  }

  async getExamDetail(id: number): Promise<ExamHistory> {
    const db = await this.getDb();
    const exam = (db.exam_history || []).find(e => e.id === id);
    if (!exam) {
      throw new Error('Exam history not found');
    }
    return clone(exam);
  }

  // ==================== MISTAKE BANK ====================

  async getMistakes(): Promise<MistakeBankEntry[]> {
    const db = await this.getDb();
    const list = (db.mistake_bank || []).filter(m => m.is_mastered !== 1);
    list.sort((a, b) => (b.wrong_count || 1) - (a.wrong_count || 1));
    return clone(list);
  }

  async clearAllMistakes(): Promise<{ success: boolean; message: string }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      db.mistake_bank = [];
      await this.persistDb(db);
      return { success: true, message: 'Mistake bank cleared successfully.' };
    });
  }

  async deleteMistake(id: number): Promise<{ success: boolean }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const list = db.mistake_bank || [];
      const index = list.findIndex(m => m.id === id);
      if (index === -1) {
        throw new Error('Mistake entry not found');
      }
      list.splice(index, 1);
      db.mistake_bank = list;
      await this.persistDb(db);
      return { success: true };
    });
  }

  async markMistakeMastered(id: number, mastered: boolean): Promise<{ success: boolean }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const list = db.mistake_bank || [];
      const item = list.find(m => m.id === id);
      if (!item) {
        throw new Error('Mistake entry not found');
      }
      item.is_mastered = mastered ? 1 : 0;
      await this.persistDb(db);
      return { success: true };
    });
  }

  async generateMistakeExam(limit?: number): Promise<{ questions: any[] }> {
    const db = await this.getDb();
    const mistakesList = (db.mistake_bank || []).filter(m => m.is_mastered !== 1);
    if (mistakesList.length === 0) {
      throw new Error('Mistake bank is empty.');
    }

    const shuffledMistakes = this.shuffleArray(mistakesList);
    const seenMistakeKeys = new Set<string>();
    const seenMistakeQuestions = new Set<string>();
    const uniqueMistakes: MistakeBankEntry[] = [];
    for (const m of shuffledMistakes) {
      const entryKey = `${m.entry_table}:${m.entry_id}`;
      const qKey = String(m.question_text || '').trim().toLowerCase();
      if (!qKey || seenMistakeKeys.has(entryKey) || seenMistakeQuestions.has(qKey)) continue;
      seenMistakeKeys.add(entryKey);
      seenMistakeQuestions.add(qKey);
      uniqueMistakes.push(m);
      if (limit && limit > 0 && uniqueMistakes.length >= limit) break;
    }

    const questions: any[] = [];
    for (const mistake of uniqueMistakes) {
      const customMeta = mistake.entry_table?.startsWith('custom_')
        ? this.findCustomTopic(db, mistake.entry_table.replace(/^custom_/, '')) || this.findCustomTopic(db, mistake.section_name)
        : this.findCustomTopic(db, mistake.section_name);
      const tableCollection = customMeta
        ? (db.custom_vocab_entries?.[customMeta.id] || [])
        : ((db[mistake.entry_table as keyof DatabaseSchema] as any[]) || []);
      const pool = tableCollection.filter(e => e.id !== mistake.entry_id);
      let wrongAnswers: string[] = [];

      if (mistake.entry_table === 'samartha_shabd') {
        wrongAnswers = pool
          .map(e => (e.synonyms && e.synonyms[0] ? e.synonyms[0] : ''))
          .filter(val => val && val !== mistake.correct_answer);
      } else if (customMeta) {
        wrongAnswers = pool
          .map(e => {
            if (customMeta.layout === 'pair') return e.meaning || e.bangla_meaning || '';
            if (mistake.question_text.includes('meaning of') || mistake.question_text.includes('সঠিক অর্থ')) {
              return e.bangla_meaning || e.meaning || '';
            }
            if (mistake.question_text.includes('matches the definition')) return e.word;
            if (mistake.question_text.includes('synonym of')) return e.synonyms && e.synonyms[0] ? e.synonyms[0] : e.word;
            if (mistake.question_text.includes('antonym of')) return e.antonyms && e.antonyms[0] ? e.antonyms[0] : e.word;
            return e.bangla_meaning || e.meaning || e.word || '';
          })
          .filter(val => val && val !== mistake.correct_answer);
      } else {
        wrongAnswers = pool
          .map(e => {
            if (
              mistake.entry_table === 'root_words' ||
              mistake.entry_table === 'general_words' ||
              mistake.entry_table === 'word_smart_1' ||
              mistake.entry_table === 'word_smart_2' ||
              mistake.entry_table === 'bank_vocab' ||
              mistake.entry_table === 'news_vocab'
            ) {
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
            if (mistake.entry_table === 'probad_probochon') return e.meaning;
            return '';
          })
          .filter(val => val && val !== mistake.correct_answer);
      }

      const seenOptKeys = new Set<string>([String(mistake.correct_answer || '').trim().toLowerCase()]);
      const uniqueWrongAnswers: string[] = [];
      for (const w of wrongAnswers) {
        const trimmed = String(w || '').trim();
        const lower = trimmed.toLowerCase();
        if (trimmed && !seenOptKeys.has(lower)) {
          seenOptKeys.add(lower);
          uniqueWrongAnswers.push(trimmed);
        }
      }
      while (uniqueWrongAnswers.length < 3) {
        uniqueWrongAnswers.push(`Option ${uniqueWrongAnswers.length + 1} fallback`);
      }

      const selectedWrongs = this.shuffleArray(uniqueWrongAnswers).slice(0, 3);
      const options = this.shuffleArray([mistake.correct_answer, ...selectedWrongs]);

      questions.push({
        mistake_id: mistake.id,
        entry_id: mistake.entry_id,
        entry_table: mistake.entry_table,
        section_name: mistake.section_name || 'mistake-bank',
        question_text: mistake.question_text,
        options,
        correct_answer: mistake.correct_answer
      });
    }

    return { questions: this.shuffleArray(questions) };
  }

  // ==================== ANALYTICS ====================

  private computeCheckinStreakFromDb(db: DatabaseSchema): CheckinStatus {
    const checkins = Array.isArray(db.daily_checkins) ? db.daily_checkins : [];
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

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const db = await this.getDb();
    const activeTopics = this.getActiveTopics(db);

    let totalEnglish = 0;
    let totalBangla = 0;
    for (const topic of activeTopics) {
      const count = topic.isCustom
        ? (db.custom_vocab_entries?.[topic.id]?.length || 0)
        : ((db[topic.table as VocabTableName] as any[])?.length || 0);
      if (topic.isBangla) totalBangla += count;
      else totalEnglish += count;
    }
    const examHistoryList = db.exam_history || [];
    const mistakeBankList = (db.mistake_bank || []).filter(m => m.is_mastered !== 1);

    let overallAccuracy = 0;
    if (examHistoryList.length > 0) {
      const totalCorrect = examHistoryList.reduce((sum, item) => sum + (item.correct_count || 0), 0);
      const totalQuestions = examHistoryList.reduce((sum, item) => sum + (item.total_questions || 0), 0);
      overallAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    }

    const checkinStatus = this.computeCheckinStreakFromDb(db);
    let streak = checkinStatus.streak;

    if (streak === 0 && checkinStatus.totalCheckins === 0 && examHistoryList.length > 0) {
      const uniqueDates = Array.from(new Set(examHistoryList.map(h => h.exam_date.split('T')[0]))).sort(
        (a, b) => new Date(b).getTime() - new Date(a).getTime()
      );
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

    return {
      total_english: totalEnglish,
      total_bangla: totalBangla,
      overall_accuracy: Math.round(overallAccuracy * 10) / 10,
      study_streak: streak,
      today_checked_in: checkinStatus.todayCheckedIn,
      total_exams: examHistoryList.length,
      mistake_count: mistakeBankList.length
    };
  }

  async getSectionPerformance(): Promise<SectionPerformance[]> {
    const db = await this.getDb();
    const examHistoryList = db.exam_history || [];
    const performance: Record<string, { correct: number; total: number; displayName: string }> = {};

    for (const topic of this.getActiveTopics(db)) {
      performance[topic.id] = {
        correct: 0,
        total: 0,
        displayName: topic.label.toUpperCase()
      };
    }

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

    return Object.entries(performance).map(([section, data]) => ({
      section,
      displayName: data.displayName,
      accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
      total_questions: data.total
    }));
  }

  // ==================== STUDY PROGRESS ====================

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

  private setSubtopicCompletionRecursive(st: StudySubtopic, completed: boolean, timestamp: string | null) {
    st.completed = completed;
    st.completed_at = timestamp;
    if (st.subtopics && st.subtopics.length > 0) {
      for (const child of st.subtopics) {
        this.setSubtopicCompletionRecursive(child, completed, timestamp);
      }
    }
  }

  private syncParentCompletion(st: StudySubtopic) {
    if (st.subtopics && st.subtopics.length > 0) {
      const allDone = st.subtopics.every(c => c.completed);
      st.completed = allDone;
      st.completed_at = allDone ? st.completed_at || new Date().toISOString() : null;
    }
  }

  private computeStudyStats(subjects: SubjectProgress[]): StudyStats {
    let totalSubtopics = 0;
    let completedSubtopics = 0;
    let totalTopics = 0;
    let totalBooks = 0;
    const subjectStats: StudyStats['subjectStats'] = {};

    for (const sub of subjects) {
      let subTotal = 0;
      let subCompleted = 0;
      let tCount = 0;
      const bCount = (sub.books || []).length;

      for (const book of sub.books || []) {
        tCount += (book.topics || []).length;
        for (const topic of book.topics || []) {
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

  async getStudyProgress(): Promise<{ subjects: SubjectProgress[]; stats: StudyStats }> {
    const db = await this.getDb();
    const subjects = db.study_progress || [];
    return {
      subjects: clone(subjects),
      stats: this.computeStudyStats(subjects)
    };
  }

  async getStudyStats(): Promise<StudyStats> {
    const db = await this.getDb();
    return this.computeStudyStats(db.study_progress || []);
  }

  async addStudyBook(subjectId: string, title: string, author?: string): Promise<{ success: boolean; book: StudyBook; stats: StudyStats }> {
    return this.runExclusive(async () => {
      if (!subjectId || !title) {
        throw new Error('Subject ID and Book Title are required.');
      }
      const db = await this.getDb();
      const subject = db.study_progress.find(s => s.id === subjectId);
      if (!subject) {
        throw new Error('Subject not found.');
      }
      const newBook: StudyBook = {
        id: `book-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: title.trim(),
        author: author?.trim() || '',
        topics: []
      };
      subject.books.push(newBook);
      await this.persistDb(db);
      return { success: true, book: clone(newBook), stats: this.computeStudyStats(db.study_progress) };
    });
  }

  async editStudyBook(bookId: string, bookData: { title?: string; author?: string }): Promise<{ success: boolean; book: StudyBook }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      for (const sub of db.study_progress) {
        const book = sub.books.find(b => b.id === bookId);
        if (book) {
          if (bookData.title) book.title = bookData.title.trim();
          if (bookData.author !== undefined) book.author = bookData.author.trim();
          await this.persistDb(db);
          return { success: true, book: clone(book) };
        }
      }
      throw new Error('Book not found.');
    });
  }

  async deleteStudyBook(bookId: string): Promise<{ success: boolean; stats: StudyStats }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      for (const sub of db.study_progress) {
        const idx = sub.books.findIndex(b => b.id === bookId);
        if (idx !== -1) {
          sub.books.splice(idx, 1);
          await this.persistDb(db);
          return { success: true, stats: this.computeStudyStats(db.study_progress) };
        }
      }
      throw new Error('Book not found.');
    });
  }

  async addStudyTopic(bookId: string, title: string): Promise<{ success: boolean; topic: StudyTopic; stats: StudyStats }> {
    return this.runExclusive(async () => {
      if (!bookId || !title) {
        throw new Error('Book ID and Topic Title are required.');
      }
      const db = await this.getDb();
      for (const sub of db.study_progress) {
        const book = sub.books.find(b => b.id === bookId);
        if (book) {
          const newTopic: StudyTopic = {
            id: `topic-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
            title: title.trim(),
            subtopics: []
          };
          book.topics.push(newTopic);
          await this.persistDb(db);
          return { success: true, topic: clone(newTopic), stats: this.computeStudyStats(db.study_progress) };
        }
      }
      throw new Error('Book not found.');
    });
  }

  async editStudyTopic(topicId: string, topicData: { title?: string }): Promise<{ success: boolean; topic: StudyTopic }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      for (const sub of db.study_progress) {
        for (const book of sub.books) {
          const topic = book.topics.find(t => t.id === topicId);
          if (topic) {
            if (topicData.title) topic.title = topicData.title.trim();
            await this.persistDb(db);
            return { success: true, topic: clone(topic) };
          }
        }
      }
      throw new Error('Topic not found.');
    });
  }

  async deleteStudyTopic(topicId: string): Promise<{ success: boolean; stats: StudyStats }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      for (const sub of db.study_progress) {
        for (const book of sub.books) {
          const idx = book.topics.findIndex(t => t.id === topicId);
          if (idx !== -1) {
            book.topics.splice(idx, 1);
            await this.persistDb(db);
            return { success: true, stats: this.computeStudyStats(db.study_progress) };
          }
        }
      }
      throw new Error('Topic not found.');
    });
  }

  async addStudySubtopic(
    parentId: string,
    title: string,
    notes?: string
  ): Promise<{ success: boolean; subtopic: StudySubtopic; stats: StudyStats }> {
    return this.runExclusive(async () => {
      if (!parentId || !title) {
        throw new Error('Parent ID / Topic ID and Subtopic Title are required.');
      }
      const db = await this.getDb();
      const newSubtopic: StudySubtopic = {
        id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: title.trim(),
        completed: false,
        completed_at: null,
        notes: notes?.trim() || '',
        subtopics: []
      };

      for (const sub of db.study_progress) {
        for (const book of sub.books) {
          const topic = book.topics.find(t => t.id === parentId);
          if (topic) {
            if (!topic.subtopics) topic.subtopics = [];
            topic.subtopics.push(newSubtopic);
            await this.persistDb(db);
            return { success: true, subtopic: clone(newSubtopic), stats: this.computeStudyStats(db.study_progress) };
          }
        }
      }

      for (const sub of db.study_progress) {
        for (const book of sub.books) {
          for (const topic of book.topics) {
            const parentNode = this.findSubtopicNode(topic.subtopics || [], parentId);
            if (parentNode) {
              if (!parentNode.subtopic.subtopics) {
                parentNode.subtopic.subtopics = [];
              }
              parentNode.subtopic.subtopics.push(newSubtopic);
              this.syncParentCompletion(parentNode.subtopic);
              await this.persistDb(db);
              return { success: true, subtopic: clone(newSubtopic), stats: this.computeStudyStats(db.study_progress) };
            }
          }
        }
      }

      throw new Error('Parent topic or subtopic not found.');
    });
  }

  async editStudySubtopic(
    subtopicId: string,
    subtopicData: { title?: string; completed?: boolean; notes?: string }
  ): Promise<{ success: boolean; subtopic: StudySubtopic; stats: StudyStats }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      for (const sub of db.study_progress) {
        for (const book of sub.books) {
          for (const topic of book.topics) {
            const node = this.findSubtopicNode(topic.subtopics || [], subtopicId);
            if (node) {
              const { subtopic, parentSubtopic } = node;
              if (subtopicData.title !== undefined) subtopic.title = subtopicData.title.trim();
              if (subtopicData.notes !== undefined) subtopic.notes = subtopicData.notes.trim();
              if (subtopicData.completed !== undefined) {
                const targetDone = Boolean(subtopicData.completed);
                const timestamp = targetDone ? subtopic.completed_at || new Date().toISOString() : null;
                this.setSubtopicCompletionRecursive(subtopic, targetDone, timestamp);
                if (parentSubtopic) {
                  this.syncParentCompletion(parentSubtopic);
                }
              }
              await this.persistDb(db);
              return { success: true, subtopic: clone(subtopic), stats: this.computeStudyStats(db.study_progress) };
            }
          }
        }
      }
      throw new Error('Subtopic not found.');
    });
  }

  async toggleStudySubtopic(
    subtopicId: string
  ): Promise<{ success: boolean; subtopic: StudySubtopic; completed: boolean; stats: StudyStats }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      for (const sub of db.study_progress) {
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
              await this.persistDb(db);
              return {
                success: true,
                subtopic: clone(subtopic),
                completed: subtopic.completed,
                stats: this.computeStudyStats(db.study_progress)
              };
            }
          }
        }
      }
      throw new Error('Subtopic not found.');
    });
  }

  async deleteStudySubtopic(subtopicId: string): Promise<{ success: boolean; stats: StudyStats }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      for (const sub of db.study_progress) {
        for (const book of sub.books) {
          for (const topic of book.topics) {
            const node = this.findSubtopicNode(topic.subtopics || [], subtopicId);
            if (node) {
              const { parentList, index, parentSubtopic } = node;
              parentList.splice(index, 1);
              if (parentSubtopic) {
                this.syncParentCompletion(parentSubtopic);
              }
              await this.persistDb(db);
              return { success: true, stats: this.computeStudyStats(db.study_progress) };
            }
          }
        }
      }
      throw new Error('Subtopic not found.');
    });
  }

  async saveAllStudyProgress(subjects: SubjectProgress[]): Promise<{ success: boolean; stats: StudyStats }> {
    return this.runExclusive(async () => {
      if (!Array.isArray(subjects)) {
        throw new Error('Missing subjects array.');
      }
      const db = await this.getDb();
      db.study_progress = clone(subjects);
      await this.persistDb(db);
      return { success: true, stats: this.computeStudyStats(db.study_progress) };
    });
  }

  // ==================== STUDY RESOURCES ====================

  async getStudyResources(subjectId?: string): Promise<{ resources: StudyResource[] }> {
    const db = await this.getDb();
    const list = db.study_resources || [];
    const filtered = !subjectId || subjectId === 'all' ? list : list.filter(r => r.subject_id === subjectId);
    return { resources: clone(filtered) };
  }

  async addStudyResource(data: {
    subject_id: string;
    title: string;
    link_url: string;
    display_text?: string;
    resource_type?: ResourceType;
    notes?: string;
    book_reference?: string;
  }): Promise<{ success: boolean; resource: StudyResource }> {
    return this.runExclusive(async () => {
      if (!data.subject_id || !data.title || !data.link_url) {
        throw new Error('Subject, Title, and Link URL are required.');
      }
      const db = await this.getDb();
      if (!db.study_resources) db.study_resources = [];
      const timestamp = new Date().toISOString();
      const newResource: StudyResource = {
        id: `res-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        subject_id: data.subject_id,
        title: data.title.trim(),
        link_url: data.link_url.trim(),
        display_text: data.display_text?.trim() || data.title.trim(),
        resource_type: data.resource_type || 'other',
        notes: data.notes?.trim() || '',
        book_reference: data.book_reference?.trim() || '',
        created_at: timestamp,
        updated_at: timestamp
      };
      db.study_resources.push(newResource);
      await this.persistDb(db);
      return { success: true, resource: clone(newResource) };
    });
  }

  async editStudyResource(
    id: string,
    updates: Partial<Omit<StudyResource, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<{ success: boolean; resource: StudyResource }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const item = (db.study_resources || []).find(r => r.id === id);
      if (!item) {
        throw new Error('Resource not found.');
      }
      if (updates.subject_id !== undefined) item.subject_id = updates.subject_id;
      if (updates.title !== undefined) item.title = updates.title.trim();
      if (updates.link_url !== undefined) item.link_url = updates.link_url.trim();
      if (updates.display_text !== undefined) item.display_text = updates.display_text.trim();
      if (updates.resource_type !== undefined) item.resource_type = updates.resource_type;
      if (updates.notes !== undefined) item.notes = updates.notes.trim();
      if (updates.book_reference !== undefined) item.book_reference = updates.book_reference.trim();
      item.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, resource: clone(item) };
    });
  }

  async deleteStudyResource(id: string): Promise<{ success: boolean; message: string }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      if (!db.study_resources) throw new Error('Resource not found.');
      const idx = db.study_resources.findIndex(r => r.id === id);
      if (idx === -1) throw new Error('Resource not found.');
      db.study_resources.splice(idx, 1);
      await this.persistDb(db);
      return { success: true, message: 'Resource deleted successfully.' };
    });
  }

  async saveAllStudyResources(resources: StudyResource[], subjectId?: string): Promise<{ success: boolean }> {
    return this.runExclusive(async () => {
      if (!Array.isArray(resources)) {
        throw new Error('Missing resources array.');
      }
      const db = await this.getDb();
      if (!db.study_resources) db.study_resources = [];
      const targetSubject =
        subjectId ||
        (resources.length > 0 && resources.every(r => r.subject_id === resources[0].subject_id)
          ? resources[0].subject_id
          : undefined);

      if (targetSubject && targetSubject !== 'all') {
        const other = db.study_resources.filter(r => r.subject_id !== targetSubject);
        db.study_resources = [...other, ...clone(resources)];
      } else {
        db.study_resources = clone(resources);
      }
      await this.persistDb(db);
      return { success: true };
    });
  }

  // ==================== DAILY STREAK & CHECKIN ====================

  async getStreakStatus(): Promise<CheckinStatus> {
    const db = await this.getDb();
    return this.computeCheckinStreakFromDb(db);
  }

  async checkinToday(dateStr?: string): Promise<CheckinStatus> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      if (!Array.isArray(db.daily_checkins)) db.daily_checkins = [];

      const today = dateStr || new Date().toISOString().split('T')[0];
      const alreadyCheckedIn = db.daily_checkins.includes(today);

      if (!alreadyCheckedIn) {
        db.daily_checkins.push(today);
        db.daily_checkins = Array.from(new Set(db.daily_checkins)).sort();
        await this.persistDb(db);
      }

      const status = this.computeCheckinStreakFromDb(db);
      return {
        success: true,
        message: alreadyCheckedIn ? 'Already checked in for today!' : 'Check-in recorded! Streak maintained!',
        ...status
      };
    });
  }

  // ==================== DAILY TARGETS ====================

  async getDailyTargets(filterDate?: string): Promise<DailyTargetsResponse> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      if (!Array.isArray(db.daily_targets)) db.daily_targets = [];

      const todayStr = new Date().toISOString().split('T')[0];
      const targetDate = filterDate || todayStr;
      let didChange = false;

      db.daily_targets.forEach(t => {
        if (!t.completed && t.date < todayStr) {
          if (!t.rolled_over_from) {
            t.rolled_over_from = t.date;
          }
          t.date = todayStr;
          didChange = true;
        }
      });

      if (didChange) {
        await this.persistDb(db, false, false);
      }

      const dateTargets = db.daily_targets
        .filter(t => t.date === targetDate)
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

      const total = dateTargets.length;
      const completed = dateTargets.filter(t => t.completed).length;
      const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
      const rolledOverCount = dateTargets.filter(t => !!t.rolled_over_from).length;

      return {
        targets: clone(dateTargets),
        stats: { total, completed, percentage, rolledOverCount },
        date: targetDate
      };
    });
  }

  async addDailyTarget(payload: {
    title: string;
    type?: 'study_progress_topic' | 'custom';
    subject_id?: string;
    subject_name?: string;
    topic_id?: string;
    subtopic_id?: string;
    book_title?: string;
    date?: string;
  }): Promise<{ success: boolean; target: DailyTarget }> {
    return this.runExclusive(async () => {
      if (!payload.title || typeof payload.title !== 'string' || !payload.title.trim()) {
        throw new Error('Title is required');
      }
      const db = await this.getDb();
      if (!Array.isArray(db.daily_targets)) db.daily_targets = [];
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
      db.daily_targets.unshift(newTarget);
      await this.persistDb(db);
      return { success: true, target: clone(newTarget) };
    });
  }

  async toggleDailyTarget(id: string, forceCompleted?: boolean): Promise<{ success: boolean; target?: DailyTarget }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      if (!Array.isArray(db.daily_targets)) db.daily_targets = [];
      const target = db.daily_targets.find(t => t.id === id);
      if (!target) {
        throw new Error('Target not found');
      }

      target.completed = typeof forceCompleted === 'boolean' ? forceCompleted : !target.completed;
      target.completed_at = target.completed ? new Date().toISOString() : null;

      if (target.subtopic_id && target.subject_id && Array.isArray(db.study_progress)) {
        const subject = db.study_progress.find(s => s.id === target.subject_id);
        if (subject && Array.isArray(subject.books)) {
          outer: for (const book of subject.books) {
            for (const topic of book.topics || []) {
              const node = this.findSubtopicNode(topic.subtopics || [], target.subtopic_id);
              if (node) {
                const timestamp = target.completed ? new Date().toISOString() : null;
                this.setSubtopicCompletionRecursive(node.subtopic, target.completed, timestamp);
                if (node.parentSubtopic) {
                  this.syncParentCompletion(node.parentSubtopic);
                }
                break outer;
              }
            }
          }
        }
      }

      await this.persistDb(db);
      return { success: true, target: clone(target) };
    });
  }

  async deleteDailyTarget(id: string): Promise<{ success: boolean }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      if (!Array.isArray(db.daily_targets)) return { success: false };
      const initialLength = db.daily_targets.length;
      db.daily_targets = db.daily_targets.filter(t => t.id !== id);
      if (db.daily_targets.length !== initialLength) {
        await this.persistDb(db);
        return { success: true };
      }
      return { success: false };
    });
  }

  async clearCompletedDailyTargets(date?: string): Promise<{ success: boolean; removedCount: number }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      if (!Array.isArray(db.daily_targets)) return { success: true, removedCount: 0 };
      const targetDate = date || new Date().toISOString().split('T')[0];
      const initialLength = db.daily_targets.length;
      db.daily_targets = db.daily_targets.filter(t => !(t.date === targetDate && t.completed));
      const removedCount = initialLength - db.daily_targets.length;
      if (removedCount > 0) {
        await this.persistDb(db);
      }
      return { success: true, removedCount };
    });
  }

  // ==================== SYLLABUS & MARKS DISTRIBUTION ====================

  async getSyllabuses(): Promise<{ syllabuses: ExamSyllabus[] }> {
    const db = await this.getDb();
    return { syllabuses: clone(db.syllabuses || []) };
  }

  async getSyllabus(id: string): Promise<{ syllabus: ExamSyllabus }> {
    const db = await this.getDb();
    const exam = (db.syllabuses || []).find(s => s.id === id);
    if (!exam) {
      throw new Error('Exam syllabus not found.');
    }
    return { syllabus: clone(exam) };
  }

  async createSyllabus(data: {
    title: string;
    shortCode?: string;
    organization?: string;
    notes?: string;
    preliminary?: Partial<ExamSyllabusPart>;
    written?: Partial<ExamSyllabusPart>;
  }): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      if (!data.title || typeof data.title !== 'string' || !data.title.trim()) {
        throw new Error('Exam title is required.');
      }
      const db = await this.getDb();
      if (!Array.isArray(db.syllabuses)) db.syllabuses = [];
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
      db.syllabuses.push(newSyllabus);
      await this.persistDb(db, true);
      return { success: true, syllabus: clone(newSyllabus) };
    });
  }

  async updateSyllabus(id: string, updates: Partial<ExamSyllabus>): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const item = (db.syllabuses || []).find(s => s.id === id);
      if (!item) {
        throw new Error('Exam syllabus not found.');
      }
      if (updates.title) item.title = updates.title.trim();
      if (updates.shortCode) item.shortCode = updates.shortCode.trim();
      if (updates.organization !== undefined) item.organization = updates.organization.trim();
      if (updates.notes !== undefined) item.notes = updates.notes.trim();
      if (updates.preliminary) item.preliminary = { ...item.preliminary, ...updates.preliminary };
      if (updates.written) item.written = { ...item.written, ...updates.written };
      item.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, syllabus: clone(item) };
    });
  }

  async deleteSyllabus(id: string): Promise<{ success: boolean; message: string }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const list = db.syllabuses || [];
      const initialLen = list.length;
      db.syllabuses = list.filter(s => s.id !== id);
      if (db.syllabuses.length === initialLen) {
        throw new Error('Exam syllabus not found.');
      }
      await this.persistDb(db);
      return { success: true, message: 'Exam syllabus deleted successfully.' };
    });
  }

  async addSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectData: { name: string; totalMarks?: number | string; notes?: string }
  ): Promise<{ success: boolean; subject: SyllabusSubject; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      if (!subjectData.name || !subjectData.name.trim()) {
        throw new Error('Subject name is required.');
      }
      const db = await this.getDb();
      const exam = (db.syllabuses || []).find(s => s.id === syllabusId);
      if (!exam || !exam[part]) {
        throw new Error('Failed to add subject. Syllabus not found.');
      }
      const newSubject: SyllabusSubject = {
        id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: subjectData.name.trim(),
        totalMarks: subjectData.totalMarks || 0,
        notes: subjectData.notes?.trim() || '',
        topics: []
      };
      if (!Array.isArray(exam[part].subjects)) exam[part].subjects = [];
      exam[part].subjects.push(newSubject);
      exam.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, subject: clone(newSubject), syllabus: clone(exam) };
    });
  }

  async editSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    updates: { name?: string; totalMarks?: number | string; notes?: string }
  ): Promise<{ success: boolean; subject: SyllabusSubject; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const exam = (db.syllabuses || []).find(s => s.id === syllabusId);
      const subject = exam?.[part]?.subjects.find(s => s.id === subjectId);
      if (!exam || !subject) {
        throw new Error('Subject not found.');
      }
      if (updates.name) subject.name = updates.name.trim();
      if (updates.totalMarks !== undefined) subject.totalMarks = updates.totalMarks;
      if (updates.notes !== undefined) subject.notes = updates.notes.trim();
      exam.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, subject: clone(subject), syllabus: clone(exam) };
    });
  }

  async deleteSyllabusSubject(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string
  ): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const exam = (db.syllabuses || []).find(s => s.id === syllabusId);
      if (!exam || !exam[part]) {
        throw new Error('Failed to delete subject.');
      }
      const initialLen = exam[part].subjects.length;
      exam[part].subjects = exam[part].subjects.filter(s => s.id !== subjectId);
      if (exam[part].subjects.length === initialLen) {
        throw new Error('Failed to delete subject.');
      }
      exam.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, syllabus: clone(exam) };
    });
  }

  async addSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicData: { title: string; marks: number | string; details?: string }
  ): Promise<{ success: boolean; topic: SyllabusTopicItem; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      if (!subjectId || !topicData.title) {
        throw new Error('Subject ID and Topic Title are required.');
      }
      const db = await this.getDb();
      const exam = (db.syllabuses || []).find(s => s.id === syllabusId);
      const subject = exam?.[part]?.subjects.find(s => s.id === subjectId);
      if (!exam || !subject) {
        throw new Error('Subject or syllabus not found.');
      }
      const newTopic: SyllabusTopicItem = {
        id: `top-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: topicData.title.trim(),
        marks: topicData.marks ?? 0,
        details: topicData.details?.trim() || '',
        completed: false,
        completed_at: null
      };
      if (!Array.isArray(subject.topics)) subject.topics = [];
      subject.topics.push(newTopic);
      exam.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, topic: clone(newTopic), syllabus: clone(exam) };
    });
  }

  async editSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string,
    updates: Partial<SyllabusTopicItem>
  ): Promise<{ success: boolean; topic: SyllabusTopicItem; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const exam = (db.syllabuses || []).find(s => s.id === syllabusId);
      const subject = exam?.[part]?.subjects.find(s => s.id === subjectId);
      const topic = subject?.topics.find(t => t.id === topicId);
      if (!exam || !topic) {
        throw new Error('Topic not found.');
      }
      if (updates.title) topic.title = updates.title.trim();
      if (updates.marks !== undefined) topic.marks = updates.marks;
      if (updates.details !== undefined) topic.details = updates.details.trim();
      if (updates.completed !== undefined) {
        topic.completed = updates.completed;
        topic.completed_at = updates.completed ? topic.completed_at || new Date().toISOString() : null;
      }
      exam.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, topic: clone(topic), syllabus: clone(exam) };
    });
  }

  async deleteSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string
  ): Promise<{ success: boolean; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const exam = (db.syllabuses || []).find(s => s.id === syllabusId);
      const subject = exam?.[part]?.subjects.find(s => s.id === subjectId);
      if (!exam || !subject) {
        throw new Error('Failed to delete topic.');
      }
      const initialLen = subject.topics.length;
      subject.topics = subject.topics.filter(t => t.id !== topicId);
      if (subject.topics.length === initialLen) {
        throw new Error('Failed to delete topic.');
      }
      exam.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, syllabus: clone(exam) };
    });
  }

  async toggleSyllabusTopic(
    syllabusId: string,
    part: 'preliminary' | 'written',
    subjectId: string,
    topicId: string
  ): Promise<{ success: boolean; topic: SyllabusTopicItem; completed: boolean; syllabus: ExamSyllabus }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      const exam = (db.syllabuses || []).find(s => s.id === syllabusId);
      const subject = exam?.[part]?.subjects.find(s => s.id === subjectId);
      const topic = subject?.topics.find(t => t.id === topicId);
      if (!exam || !topic) {
        throw new Error('Topic not found.');
      }
      topic.completed = !topic.completed;
      topic.completed_at = topic.completed ? new Date().toISOString() : null;
      exam.updated_at = new Date().toISOString();
      await this.persistDb(db);
      return { success: true, topic: clone(topic), completed: topic.completed, syllabus: clone(exam) };
    });
  }

  async resetSyllabusesToDefault(): Promise<{ success: boolean; syllabuses: ExamSyllabus[] }> {
    return this.runExclusive(async () => {
      const db = await this.getDb();
      db.syllabuses = clone(DEFAULT_SYLLABUSES);
      await this.persistDb(db, true);
      return { success: true, syllabuses: clone(db.syllabuses) };
    });
  }

  // ==================== STUDY SESSIONS & POMODORO TRACKER ====================

  // ==================== BACKUP EXPORT & IMPORT ====================

  async exportBackupData(): Promise<any> {
    const db = await this.getDb();
    const customTopics = db.custom_vocab_topics || [];
    const customEntries = db.custom_vocab_entries || {};
    const customEnglish = customTopics
      .filter(t => !t.isBangla)
      .reduce((sum, t) => sum + (customEntries[t.id]?.length || 0), 0);
    const customBangla = customTopics
      .filter(t => t.isBangla)
      .reduce((sum, t) => sum + (customEntries[t.id]?.length || 0), 0);
    const totalEnglish = ENGLISH_TABLES.reduce((sum, t) => sum + ((db[t] as any[])?.length || 0), 0) + customEnglish;
    const totalBangla = BANGLA_TABLES.reduce((sum, t) => sum + ((db[t] as any[])?.length || 0), 0) + customBangla;

    return {
      app: 'Ultimate Job Prep',
      version: '2.0',
      description:
        'Complete database backup containing English & Bengali vocabulary, Mistake Bank, Study Progress syllabus & completion, Study Resources, Exam History, Daily Check-ins, Targets, and PYQ Practice.',
      exported_at: new Date().toISOString(),
      summary: {
        total_english_words: totalEnglish,
        total_bangla_words: totalBangla,
        total_custom_topics: customTopics.length,
        total_mistakes: db.mistake_bank?.length || 0,
        total_study_subjects: db.study_progress?.length || 0,
        total_study_resources: db.study_resources?.length || 0,
        total_exam_logs: db.exam_history?.length || 0,
        total_checkin_days: db.daily_checkins?.length || 0,
        total_daily_targets: db.daily_targets?.length || 0,
        total_syllabuses: db.syllabuses?.length || 0
      },
      data: {
        root_words: clone(db.root_words || []),
        general_words: clone(db.general_words || []),
        word_smart_1: clone(db.word_smart_1 || []),
        word_smart_2: clone(db.word_smart_2 || []),
        bank_vocab: clone(db.bank_vocab || []),
        news_vocab: clone(db.news_vocab || []),
        one_word_substitution: clone(db.one_word_substitution || []),
        phrases_idioms: clone(db.phrases_idioms || []),
        numbers: clone(db.numbers || []),
        gender: clone(db.gender || []),
        bakko_sankochan: clone(db.bakko_sankochan || []),
        bagdhara: clone(db.bagdhara || []),
        samartha_shabd: clone(db.samartha_shabd || []),
        biporit_shabd: clone(db.biporit_shabd || []),
        poribhasha: clone(db.poribhasha || []),
        shobdartha: clone(db.shobdartha || []),
        shobdjor: clone(db.shobdjor || []),
        probad_probochon: clone(db.probad_probochon || []),
        custom_vocab_topics: clone(customTopics),
        custom_vocab_entries: clone(customEntries),
        hidden_vocab_topics: clone(db.hidden_vocab_topics || []),
        vocab_topic_overrides: clone(db.vocab_topic_overrides || {}),
        exam_history: clone(db.exam_history || []),
        mistake_bank: clone(db.mistake_bank || []),
        study_progress: clone(db.study_progress || []),
        study_resources: clone(db.study_resources || []),
        daily_checkins: clone(db.daily_checkins || []),
        daily_targets: clone(db.daily_targets || []),
        syllabuses: clone(db.syllabuses || [])
      }
    };
  }

  private mergeSubtopicsRecursive(existingList: StudySubtopic[], incomingList: StudySubtopic[]) {
    if (!Array.isArray(existingList) || !Array.isArray(incomingList)) return;
    for (const inSub of incomingList) {
      const existing = existingList.find(
        s => s.id === inSub.id || (s.title && inSub.title && s.title.trim().toLowerCase() === inSub.title.trim().toLowerCase())
      );
      if (existing) {
        if (inSub.completed && !existing.completed) {
          existing.completed = true;
          existing.completed_at = inSub.completed_at || new Date().toISOString();
        }
        if (inSub.notes && !existing.notes) {
          existing.notes = inSub.notes;
        }
        if (Array.isArray(inSub.subtopics) && inSub.subtopics.length > 0) {
          if (!Array.isArray(existing.subtopics)) existing.subtopics = [];
          this.mergeSubtopicsRecursive(existing.subtopics, inSub.subtopics);
        }
      } else {
        existingList.push(clone(inSub));
      }
    }
  }

  async importBackup(
    backupData: any,
    mergeOption: 'replace' | 'merge'
  ): Promise<{ success: boolean; stats: any; message?: string }> {
    return this.runExclusive(async () => {
      try {
        if (!backupData || backupData.app !== 'Ultimate Job Prep') {
          return { success: false, stats: null, message: 'Invalid backup file: Not a valid Ultimate Job Prep backup.' };
        }
        const incoming = backupData.data;
        if (!incoming) {
          return { success: false, stats: null, message: "Invalid backup file: Missing 'data' object." };
        }

        const db = await this.getDb();
        const stats: any = {};

        if (mergeOption === 'replace') {
          for (const table of ALL_VOCAB_TABLES) {
            if (Array.isArray(incoming[table])) {
              (db[table] as any) = clone(incoming[table]);
              stats[table] = db[table].length;
            } else {
              (db[table] as any) = [];
              stats[table] = 0;
            }
          }

          db.exam_history = Array.isArray(incoming.exam_history) ? clone(incoming.exam_history) : [];
          stats.exam_history = db.exam_history.length;

          db.mistake_bank = Array.isArray(incoming.mistake_bank) ? clone(incoming.mistake_bank) : [];
          stats.mistake_bank = db.mistake_bank.length;

          db.study_progress =
            Array.isArray(incoming.study_progress) && incoming.study_progress.length > 0
              ? clone(incoming.study_progress)
              : clone(DEFAULT_STUDY_PROGRESS);
          stats.study_progress = db.study_progress.length;

          db.study_resources = Array.isArray(incoming.study_resources)
            ? clone(incoming.study_resources)
            : clone(DEFAULT_STUDY_RESOURCES);
          stats.study_resources = db.study_resources.length;

          db.daily_checkins = Array.isArray(incoming.daily_checkins)
            ? Array.from(new Set<string>(incoming.daily_checkins.map((d: any) => String(d)))).sort()
            : [];
          stats.daily_checkins = db.daily_checkins.length;

          db.daily_targets = Array.isArray(incoming.daily_targets) ? clone(incoming.daily_targets) : [];
          stats.daily_targets = db.daily_targets.length;

          db.syllabuses = Array.isArray(incoming.syllabuses)
            ? clone(incoming.syllabuses)
            : clone(DEFAULT_SYLLABUSES);
          stats.syllabuses = db.syllabuses.length;

          db.custom_vocab_topics = Array.isArray(incoming.custom_vocab_topics)
            ? clone(incoming.custom_vocab_topics)
            : [];
          db.custom_vocab_entries =
            incoming.custom_vocab_entries && typeof incoming.custom_vocab_entries === 'object' && !Array.isArray(incoming.custom_vocab_entries)
              ? clone(incoming.custom_vocab_entries)
              : {};
          db.hidden_vocab_topics = Array.isArray(incoming.hidden_vocab_topics)
            ? clone(incoming.hidden_vocab_topics)
            : [];
          db.vocab_topic_overrides =
            incoming.vocab_topic_overrides && typeof incoming.vocab_topic_overrides === 'object' && !Array.isArray(incoming.vocab_topic_overrides)
              ? clone(incoming.vocab_topic_overrides)
              : {};
          stats.custom_vocab_topics = db.custom_vocab_topics.length;
        } else {
          for (const table of ALL_VOCAB_TABLES) {
            stats[table] = 0;
            const currentList = db[table] as any[];
            const incomingList = (incoming[table] || []) as any[];

            for (const item of incomingList) {
              let isDuplicate = false;
              if (table === 'root_words') {
                isDuplicate = currentList.some(
                  c => c.root?.toLowerCase() === item.root?.toLowerCase() && c.word?.toLowerCase() === item.word?.toLowerCase()
                );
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
              } else if (table === 'shobdartha' || table === 'shobdjor') {
                isDuplicate = currentList.some(c => c.word === item.word);
              } else if (table === 'probad_probochon') {
                isDuplicate = currentList.some(c => c.proverb === item.proverb);
              }

              if (!isDuplicate) {
                const nextId = currentList.length > 0 ? Math.max(...currentList.map(i => i.id || 0)) + 1 : 1;
                currentList.push({ ...item, id: nextId });
                stats[table]++;
              }
            }
          }

          stats.exam_history = 0;
          if (!Array.isArray(db.exam_history)) db.exam_history = [];
          for (const item of (incoming.exam_history || []) as ExamHistory[]) {
            const nextId = db.exam_history.length > 0 ? Math.max(...db.exam_history.map(i => i.id || 0)) + 1 : 1;
            db.exam_history.push({ ...item, id: nextId });
            stats.exam_history++;
          }

          stats.mistake_bank = 0;
          if (!Array.isArray(db.mistake_bank)) db.mistake_bank = [];
          for (const item of (incoming.mistake_bank || []) as MistakeBankEntry[]) {
            const existing = db.mistake_bank.find(
              c =>
                (c.entry_table === item.entry_table && c.entry_id === item.entry_id) ||
                (c.question_text && c.question_text === item.question_text)
            );
            if (existing) {
              existing.wrong_count = Math.max(existing.wrong_count || 1, item.wrong_count || 1);
              if (item.last_wrong_date && (!existing.last_wrong_date || item.last_wrong_date > existing.last_wrong_date)) {
                existing.last_wrong_date = item.last_wrong_date;
              }
            } else {
              const nextId = db.mistake_bank.length > 0 ? Math.max(...db.mistake_bank.map(i => i.id || 0)) + 1 : 1;
              db.mistake_bank.push({ ...item, id: nextId });
              stats.mistake_bank++;
            }
          }

          stats.study_progress = 0;
          if (Array.isArray(incoming.study_progress) && incoming.study_progress.length > 0) {
            if (!db.study_progress || db.study_progress.length === 0) {
              db.study_progress = clone(incoming.study_progress);
              stats.study_progress = db.study_progress.length;
            } else {
              for (const inSub of incoming.study_progress) {
                const exSub = db.study_progress.find(s => s.id === inSub.id);
                if (!exSub) {
                  db.study_progress.push(clone(inSub));
                  stats.study_progress++;
                } else {
                  for (const inBook of inSub.books || []) {
                    const exBook = exSub.books?.find(
                      b =>
                        b.id === inBook.id ||
                        (b.title && inBook.title && b.title.trim().toLowerCase() === inBook.title.trim().toLowerCase())
                    );
                    if (!exBook) {
                      if (!exSub.books) exSub.books = [];
                      exSub.books.push(clone(inBook));
                    } else {
                      for (const inTopic of inBook.topics || []) {
                        const exTopic = exBook.topics?.find(
                          t =>
                            t.id === inTopic.id ||
                            (t.title && inTopic.title && t.title.trim().toLowerCase() === inTopic.title.trim().toLowerCase())
                        );
                        if (!exTopic) {
                          if (!exBook.topics) exBook.topics = [];
                          exBook.topics.push(clone(inTopic));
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

          stats.study_resources = 0;
          if (!Array.isArray(db.study_resources)) db.study_resources = [];
          for (const item of (incoming.study_resources || []) as StudyResource[]) {
            const exists = db.study_resources.some(
              r => (r.link_url && r.link_url === item.link_url) || (r.title === item.title && r.subject_id === item.subject_id)
            );
            if (!exists) {
              const nextId = `res-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
              db.study_resources.push({ ...item, id: nextId });
              stats.study_resources++;
            }
          }

          if (Array.isArray(incoming.daily_checkins)) {
            const combined = [...(db.daily_checkins || []), ...incoming.daily_checkins.map((d: any) => String(d))];
            db.daily_checkins = Array.from(new Set<string>(combined)).sort();
            stats.daily_checkins = db.daily_checkins.length;
          }

          stats.daily_targets = 0;
          if (!Array.isArray(db.daily_targets)) db.daily_targets = [];
          for (const item of (incoming.daily_targets || []) as DailyTarget[]) {
            const exists = db.daily_targets.some(t => t.id === item.id || (t.title === item.title && t.date === item.date));
            if (!exists) {
              db.daily_targets.push(clone(item));
              stats.daily_targets++;
            }
          }

          stats.syllabuses = 0;
          if (!Array.isArray(db.syllabuses)) db.syllabuses = [];
          for (const item of (incoming.syllabuses || []) as ExamSyllabus[]) {
            const exists = db.syllabuses.some(s => s.id === item.id || (s.title === item.title && s.shortCode === item.shortCode));
            if (!exists) {
              db.syllabuses.push(clone(item));
              stats.syllabuses++;
            }
          }

          if (!Array.isArray(db.custom_vocab_topics)) db.custom_vocab_topics = [];
          if (!db.custom_vocab_entries || typeof db.custom_vocab_entries !== 'object') db.custom_vocab_entries = {};
          if (!Array.isArray(db.hidden_vocab_topics)) db.hidden_vocab_topics = [];

          for (const inTopic of (incoming.custom_vocab_topics || []) as VocabTopicMeta[]) {
            if (!db.custom_vocab_topics.some(t => t.id === inTopic.id)) {
              db.custom_vocab_topics.push(clone(inTopic));
            }
            const inEntries = Array.isArray(incoming.custom_vocab_entries?.[inTopic.id])
              ? incoming.custom_vocab_entries[inTopic.id]
              : [];
            if (!Array.isArray(db.custom_vocab_entries[inTopic.id])) {
              db.custom_vocab_entries[inTopic.id] = [];
            }
            const currentEntries = db.custom_vocab_entries[inTopic.id];
            for (const item of inEntries) {
              const isDup = currentEntries.some(
                c => String(c.word || '').trim().toLowerCase() === String(item.word || '').trim().toLowerCase()
              );
              if (!isDup) {
                const nextId = currentEntries.length > 0 ? Math.max(...currentEntries.map(i => i.id || 0)) + 1 : 1;
                currentEntries.push({ ...clone(item), id: nextId });
              }
            }
          }
          if (Array.isArray(incoming.hidden_vocab_topics)) {
            db.hidden_vocab_topics = Array.from(new Set([...db.hidden_vocab_topics, ...incoming.hidden_vocab_topics]));
          }
          if (incoming.vocab_topic_overrides && typeof incoming.vocab_topic_overrides === 'object' && !Array.isArray(incoming.vocab_topic_overrides)) {
            if (!db.vocab_topic_overrides || typeof db.vocab_topic_overrides !== 'object' || Array.isArray(db.vocab_topic_overrides)) {
              db.vocab_topic_overrides = {};
            }
            for (const [k, v] of Object.entries(incoming.vocab_topic_overrides)) {
              if (!db.vocab_topic_overrides[k] && typeof v === 'string' && v.trim()) {
                db.vocab_topic_overrides[k] = v.trim();
              }
            }
          }
        }

        await this.persistDb(db, true, false);
        backupTracker.markRestored();
        this.emitTopicsUpdated();
        return { success: true, stats, message: 'Backup imported successfully.' };
      } catch (e: any) {
        return { success: false, stats: null, message: e.message || 'Unknown import error' };
      }
    });
  }
}

export const localDbStorage = new LocalDbService();
