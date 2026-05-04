import { State } from '../state.js';
import { Data } from '../data.js';
import { Utils } from '../utils.js';
import { isCloudReady, getDB } from './cloudbase.js';
import { Toast } from '../ui/toast.js';

export async function migrateLocalToCloud() {
    if (!isCloudReady()) return false;
    const db = getDB();
    const localCo = JSON.parse(localStorage.getItem(Data.STORAGE_KEY) || 'null');
    const localTp = JSON.parse(localStorage.getItem(Data.TEMPLATE_KEY) || 'null');
    const localKw = JSON.parse(localStorage.getItem(Data.KEYWORD_KEY) || 'null');
    const localMk = JSON.parse(localStorage.getItem(Data.MANUAL_TASK_KEY) || '[]');

    if (!localCo && !localTp) return false;

    try {
        if (localCo) {
            for (const c of localCo) {
                const sanitized = Utils.sanitizeCompany(c);
                const { id, ...rest } = sanitized;
                await db.collection('companies').add({ _id: id, ...rest });
            }
        }
        if (localTp) {
            for (const t of localTp) {
                const { id, ...rest } = t;
                await db.collection('templates').add({ _id: id, ...rest, updatedAt: t.updatedAt || new Date().toISOString() });
            }
        }
        if (localMk && localMk.length > 0) {
            for (const t of localMk) {
                const { id, ...rest } = t;
                await db.collection('tasks').add({ _id: id, ...rest });
            }
        }
        await db.collection('users').add({
            keywords: localKw || Data.defaultKeywords,
            dailyGoal: parseInt(localStorage.getItem('job_tracker_daily_goal') || '5'),
            appTitle: localStorage.getItem(Data.TITLE_KEY) || State.appTitle,
            theme: State.theme,
        });
        localStorage.setItem('migration_backup_' + Date.now(), JSON.stringify({ companies: localCo, templates: localTp, keywords: localKw, tasks: localMk }));
        Toast.success('数据已同步到云端');
        return true;
    } catch (e) {
        console.error('[Migration] Failed:', e);
        Toast.error('数据迁移失败，数据仍在本地保存');
        return false;
    }
}
