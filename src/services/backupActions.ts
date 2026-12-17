import api from '../api';
import { pyqStorage } from './pyqStorage';
import { backupTracker } from './backupTracker';

export async function downloadFullAppBackup(): Promise<{ filename: string }> {
  const [backupJson, pyqData] = await Promise.all([
    api.exportBackup(),
    pyqStorage.exportAllPYQData()
  ]);

  backupJson.data = {
    ...backupJson.data,
    pyq_practice: pyqData
  };

  const jsonStr = JSON.stringify(backupJson, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `UltimateJobPrep_Backup_${dateStr}.json`;
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  backupTracker.markBackupCompleted();
  return { filename };
}
