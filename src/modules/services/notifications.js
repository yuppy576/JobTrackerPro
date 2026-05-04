import { State } from '../state.js';
import { Toast } from '../ui/toast.js';

const isNative = typeof Capacitor !== 'undefined' && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications;

export const NotificationService = {
    _scheduled: new Set(),

    async requestPermission() {
        if (!isNative) return false;
        try {
            const result = await Capacitor.Plugins.LocalNotifications.requestPermissions();
            return result.display === 'granted';
        } catch (e) {
            console.warn('[Notif] Permission request failed:', e);
            return false;
        }
    },

    async scheduleInterviewReminder(company) {
        if (!isNative || !company.interviewDate) return;
        const idBase = `iv_${company.id}`.replace(/[^a-zA-Z0-9_]/g, '_');
        const notifications = [];
        const interviewDateTime = new Date(company.interviewDate + 'T' + (company.interviewTime || '09:00') + ':00');

        // 1 day before at 9am
        const dayBefore = new Date(interviewDateTime);
        dayBefore.setDate(dayBefore.getDate() - 1);
        dayBefore.setHours(9, 0, 0, 0);
        if (dayBefore > new Date()) {
            notifications.push({
                id: strHash(idBase + '_d1'),
                title: '面试提醒',
                body: `明天 ${company.interviewTime || ''} 有 ${company.companyName} 的面试 — ${company.jobTitle}`,
                schedule: { at: dayBefore, repeats: false },
                extra: { companyId: company.id, type: 'interview_1d' }
            });
        }

        // 1 hour before
        const hourBefore = new Date(interviewDateTime);
        hourBefore.setHours(hourBefore.getHours() - 1);
        if (hourBefore > new Date()) {
            notifications.push({
                id: strHash(idBase + '_h1'),
                title: '面试即将开始',
                body: `1 小时后：${company.companyName} 面试 — ${company.jobTitle}`,
                schedule: { at: hourBefore, repeats: false },
                extra: { companyId: company.id, type: 'interview_1h' }
            });
        }

        // Remove old notifications for this company, then schedule new ones
        await this._cancelForCompany(company.id);
        if (notifications.length > 0) {
            try {
                await Capacitor.Plugins.LocalNotifications.schedule({ notifications });
                notifications.forEach(n => this._scheduled.add(n.id));
            } catch (e) {
                console.warn('[Notif] Schedule interview failed:', e);
            }
        }
    },

    async scheduleFollowUp(company) {
        if (!isNative || !company.nextActionDate) return;
        const idBase = `fu_${company.id}`.replace(/[^a-zA-Z0-9_]/g, '_');
        const followUpDate = new Date(company.nextActionDate + 'T09:00:00');
        const now = new Date();
        // Only schedule if at least 30 minutes in the future
        if (followUpDate.getTime() - now.getTime() < 30 * 60 * 1000) return;

        // Cancel old follow-up notifications for this company
        await this._cancelForType(company.id, 'followup');

        const nid = strHash(idBase + '_fu');
        try {
            await Capacitor.Plugins.LocalNotifications.schedule({
                notifications: [{
                    id: nid,
                    title: '跟进提醒',
                    body: `需要跟进：${company.companyName} — ${company.jobTitle} (${company.status})`,
                    schedule: { at: followUpDate, repeats: false },
                    extra: { companyId: company.id, type: 'followup' }
                }]
            });
            this._scheduled.add(nid);
        } catch (e) {
            console.warn('[Notif] Schedule follow-up failed:', e);
        }
    },

    async scheduleDailyDigest() {
        if (!isNative) return;
        const nid = strHash('daily_digest_9am');
        // Cancel existing daily digest
        try { await Capacitor.Plugins.LocalNotifications.cancel({ notifications: [{ id: nid }] }); } catch (e) {}
        this._scheduled.delete(nid);

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(9, 0, 0, 0);

        const today = new Date().toISOString().split('T')[0];
        const dueCount = State.companies.filter(c => c.nextActionDate && c.nextActionDate <= today && !['拿offer','已拒绝','已放弃'].includes(c.status)).length;
        const interviewCount = State.companies.filter(c => c.status === '待面试').length;
        const todayInterviews = State.companies.filter(c => c.interviewDate === today).length;

        let body = `今日待办：`;
        const parts = [];
        if (todayInterviews > 0) parts.push(`🎤 ${todayInterviews} 场面试`);
        if (dueCount > 0) parts.push(`⏰ ${dueCount} 家公司需跟进`);
        if (interviewCount > 0 && todayInterviews === 0) parts.push(`📅 ${interviewCount} 场面试待安排`);
        if (parts.length === 0) parts.push('暂无待办，继续加油投递！');
        body += parts.join('，');

        try {
            await Capacitor.Plugins.LocalNotifications.schedule({
                notifications: [{
                    id: nid,
                    title: '📋 求职日报',
                    body,
                    schedule: { at: tomorrow, repeats: false },
                    extra: { type: 'daily_digest' }
                }]
            });
            this._scheduled.add(nid);
        } catch (e) {
            console.warn('[Notif] Schedule daily digest failed:', e);
        }
    },

    async refreshAll() {
        if (!isNative) return;
        const granted = await this.requestPermission();
        if (!granted) return;

        // Cancel all
        await this.cancelAll();

        // Re-schedule for all companies
        for (const c of State.companies) {
            if (c.interviewDate) await this.scheduleInterviewReminder(c);
            if (c.nextActionDate) await this.scheduleFollowUp(c);
        }
        await this.scheduleDailyDigest();
    },

    async cancelAll() {
        if (!isNative) return;
        const ids = Array.from(this._scheduled);
        if (ids.length === 0) return;
        try {
            await Capacitor.Plugins.LocalNotifications.cancel({ notifications: ids.map(id => ({ id })) });
        } catch (e) {
            console.warn('[Notif] Cancel all failed:', e);
        }
        this._scheduled.clear();
    },

    async _cancelForCompany(companyId) {
        if (!isNative) return;
        const base = companyId.replace(/[^a-zA-Z0-9_]/g, '_');
        // Cancel by known patterns
        const patterns = ['iv_' + base + '_d1', 'iv_' + base + '_h1', 'fu_' + base + '_fu'];
        const ids = patterns.map(p => strHash(p));
        for (const id of ids) {
            try {
                await Capacitor.Plugins.LocalNotifications.cancel({ notifications: [{ id }] });
            } catch (e) { /* ignore */ }
            this._scheduled.delete(id);
        }
    },

    async _cancelForType(companyId, type) {
        if (!isNative) return;
        const base = companyId.replace(/[^a-zA-Z0-9_]/g, '_');
        const pattern = type === 'followup' ? 'fu_' + base + '_fu' : 'iv_' + base;
        const id = strHash(pattern);
        try {
            await Capacitor.Plugins.LocalNotifications.cancel({ notifications: [{ id }] });
        } catch (e) { /* ignore */ }
        this._scheduled.delete(id);
    },

    initTapHandler() {
        if (!isNative) return;
        Capacitor.Plugins.LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
            const data = action.notification?.extra;
            if (data?.companyId) {
                // Navigate to company detail or reminders tab
                const companyTab = document.querySelector('[data-tab="companies"]');
                if (companyTab) companyTab.click();
            } else if (data?.type === 'daily_digest') {
                const remindersTab = document.querySelector('[data-tab="reminders"]');
                if (remindersTab) remindersTab.click();
            }
        });
    }
};

function strHash(s) {
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
        hash = ((hash << 5) - hash) + s.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash);
}
