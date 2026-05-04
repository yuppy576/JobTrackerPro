import { State } from '../state.js';
import { Data } from '../data.js';
import { Utils } from '../utils.js';
import { getDB, getAuth, isCloudReady } from './cloudbase.js';
import { Toast } from '../ui/toast.js';
import { UI } from '../ui/renderer.js';

export const SyncEngine = {
    _unsubs: [],
    _status: 'loggedout',

    async start() {
        if (!isCloudReady() || !State.currentUser || State.currentUser.type === 'guest') return;
        const db = getDB();
        if (!db) return;
        this._setStatus('syncing');
        try {
            await this._loadAll(db);
            this._watch(db);
            this._setStatus('online');
            State.syncEnabled = true;
        } catch (e) {
            console.error('[Sync] Start failed:', e);
            this._setStatus('offline');
            // Fallback to localStorage
            Data.loadAll();
            UI.renderAll();
        }
    },

    async _loadAll(db) {
        const _ = db.command;
        // Load companies
        const cRes = await db.collection('companies').limit(500).get();
        if (cRes.data && cRes.data.length > 0) {
            State.companies = cRes.data.map(r => Utils.sanitizeCompany({ ...r, id: r._id, updatedAt: r.updatedAt || r._createTime }));
        } else {
            // No cloud data yet — load from localStorage
            Data.loadAll();
            // Push local data to cloud
            await this._pushAll(db);
        }
        // Load templates
        const tRes = await db.collection('templates').get();
        if (tRes.data && tRes.data.length > 0) {
            State.templates = tRes.data.map(r => ({ id: r._id, scene: r.scene, content: r.content, updatedAt: r.updatedAt || r._createTime }));
        }
        // Load tasks
        const mRes = await db.collection('tasks').get();
        if (mRes.data && mRes.data.length > 0) {
            State.manualTasks = mRes.data.map(r => ({ id: r._id, text: r.text, completed: r.completed, createdAt: r.createdAt || r._createTime, updatedAt: r.updatedAt || r._createTime }));
        }
        // Load resumes
        const rRes = await db.collection('resumes').get();
        if (rRes.data && rRes.data.length > 0) {
            State.resumes = rRes.data.map(r => ({ id: r._id, fileName: r.fileName, fileType: r.fileType, companyId: r.companyId, fileSize: r.fileSize, createdAt: r.createdAt || r._createTime, filesystemUri: r.filesystemUri, inlineData: r.inlineData || null }));
        }
        // Load settings
        const sRes = await db.collection('users').where({ _openid: '{openid}' }).get();
        if (sRes.data && sRes.data.length > 0) {
            const s = sRes.data[0];
            State.keywords = s.keywords || State.keywords;
            State.dailyGoal = s.dailyGoal || State.dailyGoal;
            State.appTitle = s.appTitle || State.appTitle;
            State.theme = s.theme || State.theme;
        }
        Data.saveAll();
        UI.renderAll();
    },

    async _pushAll(db) {
        const batch = [];
        for (const c of State.companies) {
            const { id, ...rest } = c;
            batch.push(db.collection('companies').add({ _id: id, ...rest }));
        }
        for (const t of State.templates) {
            const { id, ...rest } = t;
            batch.push(db.collection('templates').add({ _id: id, ...rest }));
        }
        for (const t of State.manualTasks) {
            const { id, ...rest } = t;
            batch.push(db.collection('tasks').add({ _id: id, ...rest }));
        }
        for (const r of State.resumes) {
            const { id, ...rest } = r;
            batch.push(db.collection('resumes').add({ _id: id, ...rest }));
        }
        batch.push(db.collection('users').add({
            keywords: State.keywords,
            dailyGoal: State.dailyGoal,
            appTitle: State.appTitle,
            theme: State.theme,
        }));
        await Promise.all(batch);
    },

    _watch(db) {
        try {
            // Watch companies
            const cWatcher = db.collection('companies').watch({
                onChange: (snapshot) => {
                    if (snapshot.docChanges) {
                        for (const change of snapshot.docChanges) {
                            const d = change.doc;
                            if (change.queueType === 'init') continue;
                            if (change.dataType === 'add' || change.dataType === 'update') {
                                const idx = State.companies.findIndex(c => c.id === d._id);
                                const obj = Utils.sanitizeCompany({ ...d, id: d._id });
                                if (idx >= 0) State.companies[idx] = obj;
                                else State.companies.push(obj);
                            } else if (change.dataType === 'remove') {
                                State.companies = State.companies.filter(c => c.id !== d._id);
                            }
                        }
                        Data.saveCompanies();
                        UI.renderAll();
                    }
                },
                onError: (err) => { console.error('[Sync] Companies watch error:', err); this._setStatus('offline'); },
            });
            this._unsubs.push(() => cWatcher.close());

            // Watch templates
            const tWatcher = db.collection('templates').watch({
                onChange: (snapshot) => {
                    if (snapshot.docChanges) {
                        for (const change of snapshot.docChanges) {
                            const d = change.doc;
                            if (change.queueType === 'init') continue;
                            if (change.dataType === 'add' || change.dataType === 'update') {
                                const idx = State.templates.findIndex(t => t.id === d._id);
                                const obj = { id: d._id, scene: d.scene, content: d.content, updatedAt: d.updatedAt || d._createTime };
                                if (idx >= 0) State.templates[idx] = obj;
                                else State.templates.push(obj);
                            } else if (change.dataType === 'remove') {
                                State.templates = State.templates.filter(t => t.id !== d._id);
                            }
                        }
                        Data.saveTemplates();
                        UI.renderTemplates();
                    }
                },
                onError: (err) => { console.error('[Sync] Templates watch error:', err); },
            });
            this._unsubs.push(() => tWatcher.close());

            // Watch tasks
            const mWatcher = db.collection('tasks').watch({
                onChange: (snapshot) => {
                    if (snapshot.docChanges) {
                        for (const change of snapshot.docChanges) {
                            const d = change.doc;
                            if (change.queueType === 'init') continue;
                            if (change.dataType === 'add' || change.dataType === 'update') {
                                const idx = State.manualTasks.findIndex(t => t.id === d._id);
                                const obj = { id: d._id, text: d.text, completed: d.completed, createdAt: d.createdAt || d._createTime, updatedAt: d.updatedAt || d._createTime };
                                if (idx >= 0) State.manualTasks[idx] = obj;
                                else State.manualTasks.push(obj);
                            } else if (change.dataType === 'remove') {
                                State.manualTasks = State.manualTasks.filter(t => t.id !== d._id);
                            }
                        }
                        Data.saveManualTasks();
                        UI.renderReminders();
                        UI.updateStats();
                    }
                },
                onError: (err) => { console.error('[Sync] Tasks watch error:', err); },
            });
            this._unsubs.push(() => mWatcher.close());

            // Watch resumes
            const rWatcher = db.collection('resumes').watch({
                onChange: (snapshot) => {
                    if (snapshot.docChanges) {
                        for (const change of snapshot.docChanges) {
                            const d = change.doc;
                            if (change.queueType === 'init') continue;
                            if (change.dataType === 'add' || change.dataType === 'update') {
                                const idx = State.resumes.findIndex(r => r.id === d._id);
                                const obj = { id: d._id, fileName: d.fileName, fileType: d.fileType, companyId: d.companyId, fileSize: d.fileSize, createdAt: d.createdAt || d._createTime, filesystemUri: d.filesystemUri, inlineData: d.inlineData || null };
                                if (idx >= 0) State.resumes[idx] = obj;
                                else State.resumes.push(obj);
                            } else if (change.dataType === 'remove') {
                                State.resumes = State.resumes.filter(r => r.id !== d._id);
                            }
                        }
                        Data.saveResumes();
                    }
                },
                onError: (err) => { console.error('[Sync] Resumes watch error:', err); },
            });
            this._unsubs.push(() => rWatcher.close());
        } catch (e) { console.error('[Sync] Watch setup failed:', e); }
    },

    async saveCompany(company) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try {
            const { id, ...rest } = company;
            const db = getDB();
            const existing = await db.collection('companies').where({ _id: id }).get();
            if (existing.data && existing.data.length > 0) {
                await db.collection('companies').doc(id).update(rest);
            } else {
                await db.collection('companies').add({ _id: id, ...rest });
            }
        } catch (e) { console.error('[Sync] Save company failed:', e); }
    },

    async deleteCompany(id) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try { await getDB().collection('companies').doc(id).remove(); } catch (e) { console.error('[Sync] Delete failed:', e); }
    },

    async saveTemplate(template) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try {
            const { id, ...rest } = template;
            const db = getDB();
            const existing = await db.collection('templates').where({ _id: id }).get();
            if (existing.data && existing.data.length > 0) {
                await db.collection('templates').doc(id).update(rest);
            } else {
                await db.collection('templates').add({ _id: id, ...rest });
            }
        } catch (e) { console.error('[Sync] Save template failed:', e); }
    },

    async deleteTemplate(id) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try { await getDB().collection('templates').doc(id).remove(); } catch (e) { console.error('[Sync] Delete template failed:', e); }
    },

    async saveTask(task) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try {
            const { id, ...rest } = task;
            const db = getDB();
            const existing = await db.collection('tasks').where({ _id: id }).get();
            if (existing.data && existing.data.length > 0) {
                await db.collection('tasks').doc(id).update(rest);
            } else {
                await db.collection('tasks').add({ _id: id, ...rest });
            }
        } catch (e) { console.error('[Sync] Save task failed:', e); }
    },

    async deleteTask(id) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try { await getDB().collection('tasks').doc(id).remove(); } catch (e) { console.error('[Sync] Delete task failed:', e); }
    },

    async saveResume(resume) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try {
            const { id, ...rest } = resume;
            const db = getDB();
            const existing = await db.collection('resumes').where({ _id: id }).get();
            if (existing.data && existing.data.length > 0) {
                await db.collection('resumes').doc(id).update(rest);
            } else {
                await db.collection('resumes').add({ _id: id, ...rest });
            }
        } catch (e) { console.error('[Sync] Save resume failed:', e); }
    },

    async deleteResume(id) {
        if (!isCloudReady() || !State.syncEnabled) return;
        try { await getDB().collection('resumes').doc(id).remove(); } catch (e) { console.error('[Sync] Delete resume failed:', e); }
    },

    _setStatus(s) {
        this._status = s;
        const dot = document.querySelector('.sync-dot');
        const label = document.getElementById('syncLabel');
        if (dot) { dot.className = 'sync-dot ' + s; }
        if (label) {
            label.textContent = { online: '已同步', syncing: '同步中...', offline: '离线', loggedout: '未登录' }[s] || '离线';
        }
        if (s === 'offline') Toast.warning('已离线，数据将保存在本地');
    },

    getStatus() { return this._status; },
};
