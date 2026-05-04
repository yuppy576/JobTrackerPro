import { State } from '../state.js';
import { Data } from '../data.js';
import { UI } from '../ui/renderer.js';
import { Toast } from '../ui/toast.js';
import { initCloudBase, getAuth, isCloudReady } from './cloudbase.js';
import { migrateLocalToCloud } from './migration.js';
import { SyncEngine } from './sync.js';

export const AuthService = {
    async _ensureCloud() {
        if (!isCloudReady()) {
            const app = await initCloudBase();
            if (!app) throw new Error('cloud_unavailable');
        }
        return getAuth();
    },

    async loginAsGuest() {
        State.currentUser = { id: 'local_' + Date.now(), type: 'guest', trialEnd: null };
        State.isPremium = false;
        State.syncEnabled = false;
        Data.loadAll();
        UI.renderAll();
        Toast.info('离线体验模式（数据仅保存在本设备）');
    },

    async loginWithEmail(email, password) {
        try {
            const auth = await this._ensureCloud();
            await auth.signInWithEmailAndPassword(email, password);
        } catch (e) {
            if (e.message === 'cloud_unavailable') { await this.loginAsGuest(); return; }
            console.error('Login failed:', e);
            Toast.error('登录失败：' + (e.message || '未知错误'));
            throw e;
        }
    },

    async signUp(email, password) {
        try {
            const auth = await this._ensureCloud();
            await auth.signUpWithEmailAndPassword(email, password);
            Toast.success('注册成功！');
        } catch (e) {
            if (e.message === 'cloud_unavailable') { await this.loginAsGuest(); return; }
            Toast.error('注册失败：' + (e.message || '未知错误'));
            throw e;
        }
    },

    async logout() {
        try {
            if (isCloudReady()) await getAuth().signOut();
        } catch (e) { /* ignore */ }
        State.currentUser = null;
        State.isPremium = false;
        State.syncEnabled = false;
        if (SyncEngine._unsubs.length > 0) { SyncEngine._unsubs.forEach(fn => fn()); SyncEngine._unsubs = []; }
        State.companies = [];
        State.templates = [];
        State.manualTasks = [];
        Toast.info('已退出登录');
    },

    async sendPasswordReset(email) {
        try {
            const auth = await this._ensureCloud();
            await auth.sendPasswordResetEmail(email);
            Toast.success('密码重置邮件已发送');
        } catch (e) {
            if (e.message === 'cloud_unavailable') { Toast.info('云端不可用'); return; }
            Toast.error('发送失败：' + (e.message || ''));
        }
    },
};
