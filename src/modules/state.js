import { Utils } from './utils.js';

export const State = {
    companies: [],
    templates: [],
    keywords: { P0: '', P1: '', P2: '' },
    manualTasks: [],
    dailyGoal: parseInt(localStorage.getItem('job_tracker_daily_goal') || '5'),
    appTitle: '📋 求职追踪器 Pro',
    theme: localStorage.getItem('job_tracker_theme') || 'dark',
    undoStack: [],
    maxUndo: 20,
    // Auth state
    currentUser: null,
    isPremium: false,
    syncEnabled: false,
    // Resume storage
    resumes: [],

    snapshot() {
        return {
            companies: Utils.deepClone(this.companies),
            templates: Utils.deepClone(this.templates),
            keywords: { ...this.keywords },
            manualTasks: Utils.deepClone(this.manualTasks),
            resumes: Utils.deepClone(this.resumes)
        };
    },
    pushUndo() {
        this.undoStack.push(this.snapshot());
        if (this.undoStack.length > this.maxUndo) this.undoStack.shift();
    },
    popUndo() {
        if (this.undoStack.length === 0) return null;
        const prev = this.undoStack.pop();
        this.companies = prev.companies;
        this.templates = prev.templates;
        this.keywords = prev.keywords;
        this.manualTasks = prev.manualTasks;
        this.resumes = prev.resumes || [];
        return prev;
    },
    getTotal() { return this.companies.length; },
    getActive() { return this.companies.filter(c => ['待投递','已投递-未读','已读-未回','沟通中','已转技术','待面试','面试完成'].includes(c.status)).length; },
    getInterviewCount() { return this.companies.filter(c => c.status === '待面试').length; },
    getReminderCount() {
        const due = this.companies.filter(c => c.nextActionDate && Utils.isDue(c.nextActionDate) && !['拿offer','已拒绝','已放弃'].includes(c.status)).length;
        const tasks = this.manualTasks.filter(t => !t.completed).length;
        return due + tasks;
    }
};
