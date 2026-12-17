import { BackupReminderStatus } from '../types';

const BACKUP_META_KEY = 'ujp_backup_meta_v1';
export const BACKUP_META_EVENT = 'ujp-backup-meta-updated';

interface BackupMetaRaw {
  last_backup_at: string | null;
  changes_since_backup: number;
  snoozed_until: string | null;
}

const DEFAULT_META: BackupMetaRaw = {
  last_backup_at: null,
  changes_since_backup: 0,
  snoozed_until: null
};

function readRaw(): BackupMetaRaw {
  if (typeof window === 'undefined') return { ...DEFAULT_META };
  try {
    const raw = localStorage.getItem(BACKUP_META_KEY);
    if (!raw) return { ...DEFAULT_META };
    const parsed = JSON.parse(raw);
    return {
      last_backup_at: typeof parsed.last_backup_at === 'string' ? parsed.last_backup_at : null,
      changes_since_backup: typeof parsed.changes_since_backup === 'number' ? Math.max(0, parsed.changes_since_backup) : 0,
      snoozed_until: typeof parsed.snoozed_until === 'string' ? parsed.snoozed_until : null
    };
  } catch {
    return { ...DEFAULT_META };
  }
}

function writeRaw(meta: BackupMetaRaw) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BACKUP_META_KEY, JSON.stringify(meta));
    window.dispatchEvent(new CustomEvent(BACKUP_META_EVENT));
  } catch (e) {
    console.warn('Could not persist backup meta:', e);
  }
}

export const backupTracker = {
  getStatus(): BackupReminderStatus {
    const meta = readRaw();
    const now = Date.now();

    let daysSince: number | null = null;
    if (meta.last_backup_at) {
      const lastMs = new Date(meta.last_backup_at).getTime();
      if (!isNaN(lastMs)) {
        daysSince = Math.max(0, Math.floor((now - lastMs) / 86400000));
      }
    }

    const isSnoozed = meta.snoozed_until ? new Date(meta.snoozed_until).getTime() > now : false;

    const needsByCount = meta.changes_since_backup >= 15;
    const needsFirstBackup = meta.last_backup_at === null && meta.changes_since_backup >= 3;
    const needsByAge = daysSince !== null && daysSince >= 7 && meta.changes_since_backup >= 1;

    const isOverdue = !isSnoozed && (needsByCount || needsFirstBackup || needsByAge);

    return {
      last_backup_at: meta.last_backup_at,
      changes_since_backup: meta.changes_since_backup,
      snoozed_until: meta.snoozed_until,
      days_since_backup: daysSince,
      is_overdue: isOverdue
    };
  },

  recordChange(delta = 1): void {
    const meta = readRaw();
    meta.changes_since_backup = (meta.changes_since_backup || 0) + Math.max(1, delta);
    writeRaw(meta);
  },

  markBackupCompleted(): void {
    writeRaw({
      last_backup_at: new Date().toISOString(),
      changes_since_backup: 0,
      snoozed_until: null
    });
  },

  markRestored(): void {
    writeRaw({
      last_backup_at: new Date().toISOString(),
      changes_since_backup: 0,
      snoozed_until: null
    });
  },

  snoozeReminder(hours = 24): void {
    const meta = readRaw();
    meta.snoozed_until = new Date(Date.now() + hours * 3600 * 1000).toISOString();
    writeRaw(meta);
  },

  resetAll(): void {
    writeRaw({ ...DEFAULT_META });
  }
};
