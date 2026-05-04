import { Utils } from './modules/utils.js';
import { State } from './modules/state.js';
import { Data } from './modules/data.js';
import { Toast } from './modules/ui/toast.js';
import { Modal } from './modules/ui/modal.js';
import { UI } from './modules/ui/renderer.js';
import { CommandPalette } from './modules/ui/commandPalette.js';
import { CompanyActions } from './modules/actions/companies.js';
import { TemplateActions } from './modules/actions/templates.js';
import { TaskActions } from './modules/actions/tasks.js';
import { ExportImportActions } from './modules/actions/exportImport.js';
import { ResumeActions } from './modules/actions/resumes.js';
import { AuthService } from './modules/services/auth.js';
import { initCloudBase, getAuth, isCloudReady } from './modules/services/cloudbase.js';
import { SyncEngine } from './modules/services/sync.js';
import { migrateLocalToCloud } from './modules/services/migration.js';
import { RevenueCatService } from './modules/services/revenuecat.js';
import { AdService } from './modules/services/ads.js';
import { PaywallUI } from './modules/ui/paywall.js';
import { AIService } from './modules/services/deepseek.js';
import { NotificationService } from './modules/services/notifications.js';

// ── Auth UI helpers ──────────────────────────────────────
const AuthUI = {
    showAuth() {
        document.getElementById('authContainer').style.display = 'flex';
        document.getElementById('appContainer').style.display = 'none';
    },
    async showApp() {
        document.getElementById('authContainer').style.display = 'none';
        document.getElementById('appContainer').style.display = 'block';
        const isRealUser = State.currentUser && State.currentUser.type !== 'guest';
        document.getElementById('logoutBtn').style.display = isRealUser ? 'inline-flex' : 'none';
        if (isRealUser && isCloudReady()) {
            SyncEngine._setStatus('syncing');
            const migrated = await migrateLocalToCloud();
            if (!migrated) await SyncEngine.start();
            else await SyncEngine.start();
        } else {
            Data.loadAll();
        }
        document.getElementById('appTitle').textContent = State.appTitle;
        UI.renderAll();

        // Init payment & ads (non-blocking)
        RevenueCatService.init().then(() => {
            if (!State.isPremium) AdService.showBanner();
        });

        // Show paywall trigger button in header
        const upgradeBtn = document.getElementById('upgradeBtn');
        if (State.isPremium) {
            if (upgradeBtn) { upgradeBtn.textContent = '👑 专业版'; upgradeBtn.style.display = 'inline-flex'; upgradeBtn.style.color = '#f59e0b'; upgradeBtn.style.borderColor = '#f59e0b'; upgradeBtn.onclick = null; }
        } else {
            if (upgradeBtn) { upgradeBtn.style.display = 'inline-flex'; upgradeBtn.textContent = '⭐ 升级专业版'; upgradeBtn.style.color = 'var(--accent)'; upgradeBtn.style.borderColor = 'var(--accent)'; upgradeBtn.onclick = function(){window.PaywallUI.show();}; }
        }

        // Init notifications (non-blocking)
        NotificationService.requestPermission().then(granted => {
            if (granted) NotificationService.refreshAll();
        });
    },
    async login() {
        const email = document.getElementById('authEmail').value.trim();
        const password = document.getElementById('authPassword').value;
        if (!email || !password) { Toast.warning('请输入邮箱和密码'); return; }
        // Test account: auto-activate premium
        if (email === 'test@pro.com' && password === 'protest123') {
            State.isPremium = true;
            localStorage.setItem('job_tracker_premium', '1');
            State.currentUser = { id: 'test_user_pro', type: 'email', email: 'test@pro.com' };
            Toast.success('🎉 专业版测试账户，已激活全部功能');
            this.showApp();
            return;
        }
        try {
            await AuthService.loginWithEmail(email, password);
        } catch (e) { return; }
        this.showApp();
    },
    async signUp() {
        const email = document.getElementById('authEmail').value.trim();
        const password = document.getElementById('authPassword').value;
        if (!email || !password) { Toast.warning('请输入邮箱和密码'); return; }
        if (password.length < 6) { Toast.warning('密码至少6位'); return; }
        try {
            await AuthService.signUp(email, password);
        } catch (e) { return; }
        this.showApp();
    },
    async loginAsGuest() {
        await AuthService.loginAsGuest();
        this.showApp();
    },
    async logout() {
        await AuthService.logout();
        this.showAuth();
    },
    forgotPassword() {
        const email = document.getElementById('authEmail').value.trim();
        if (email) AuthService.sendPasswordReset(email);
        else Toast.warning('请先输入邮箱地址');
    },
};
window.AuthUI = AuthUI;
window.PaywallUI = PaywallUI;

// ── Theme toggle ─────────────────────────────────────────
window.toggleTheme = function() {
    State.theme = State.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', State.theme);
    localStorage.setItem('job_tracker_theme', State.theme);
};

// ── App title: single tap = rename ────────────────────────
(function() {
    const el = document.getElementById('appTitle');
    if (el) el.addEventListener('click', () => Actions.renameApp());
})();

// ── Sync status ──────────────────────────────────────────
window.showSyncStatus = function() {
    const msg = State.syncEnabled ? '云端同步已启用' : '离线模式（数据仅保存在本设备）';
    Toast.info(msg);
};


// ── Combine all action modules into a flat API ───────────
const Actions = {
    ...CompanyActions,
    ...TemplateActions,
    ...TaskActions,
    ...ExportImportActions,
    ...ResumeActions,
    // Calendar (from UI renderer)
    calendarPrevMonth() { UI.calendarPrevMonth(); },
    calendarNextMonth() { UI.calendarNextMonth(); },
    calendarToday() { UI.calendarToday(); },
    calendarSelect(dateStr) { UI.calendarSelect(dateStr); },

    // Offer
    editOffer(id) { CompanyActions.editOffer(id); },
    viewDebrief(id) { CompanyActions.viewDebrief(id); },
    addDebrief(id) { CompanyActions.addDebrief(id); },

    // AI
    async aiGenerateFollowUp() {
        if (!PaywallUI.checkPremium('AI 助手')) return;
        const sel = document.getElementById('aiFollowUpTarget').value;
        if (!sel) { Toast.warning('请先选择公司'); return; }
        const result = await AIService.generateFollowUp(sel);
        if (result) this._showAIResult('aiFollowUpResult', result, true);
    },
    async aiGeneratePrep() {
        if (!PaywallUI.checkPremium('AI 助手')) return;
        const sel = document.getElementById('aiPrepTarget').value;
        if (!sel) { Toast.warning('请先选择公司'); return; }
        const result = await AIService.generateInterviewPrep(sel);
        if (result) this._showAIResult('aiPrepResult', result, false);
    },
    async aiAnalyzeStrategy() {
        if (!PaywallUI.checkPremium('AI 助手')) return;
        const result = await AIService.analyzeStrategy();
        if (result) this._showAIResult('aiStrategyResult', result, false);
    },
    async aiImproveTemplate(id) {
        if (!PaywallUI.checkPremium('AI 优化')) return;
        const result = await AIService.improveTemplate(id);
        if (result) Modal.showInput('AI 优化结果', [
            { id: 'content', label: '优化后话术', type: 'textarea', value: result }
        ], (res) => {
            const t = State.templates.find(t => t.id === id);
            if (t && res.content) { t.content = res.content; t.updatedAt = new Date().toISOString(); Data.saveTemplates(); UI.renderTemplates(); Toast.success('话术已更新'); }
        });
    },
    _showAIResult(containerId, text, isFollowUp) {
        const el = document.getElementById(containerId);
        el.style.display = 'block';
        el.innerHTML = `<div class="ai-result-content">${text.replace(/\n/g, '<br>')}</div>
            ${isFollowUp ? `<button class="btn btn-small" onclick="navigator.clipboard.writeText(\`${text.replace(/`/g,'\\`').replace(/'/g,"\\'")}\`);App.Toast.success('已复制')" style="margin-top:6px;">📋 一键复制</button>` : ''}`;
    },
    // Populate AI selectors
    _populateAISelectors() {
        const opts = State.companies.map(c => `<option value="${c.id}">${c.companyName} - ${c.jobTitle} (${c.status})</option>`).join('');
        ['aiFollowUpTarget', 'aiPrepTarget'].forEach(id => {
            const sel = document.getElementById(id);
            if (sel) sel.innerHTML = '<option value="">选择目标公司...</option>' + opts;
        });
    },
};
window.AppActions = Actions;

// ── Expose modules globally for inline onclick handlers ──
window.App = { Utils, State, Data, Toast, Modal, UI, CommandPalette };
window.CommandPalette = CommandPalette;

// ── Event bindings ───────────────────────────────────────
function bindEvents() {
    // Modal button confirm
    document.getElementById('inputModalConfirm').addEventListener('click', () => Modal.closeInput(true));
    document.getElementById('confirmOkBtn').addEventListener('click', () => Modal.closeConfirm(true));

    // Modal backdrop click to close
    window.addEventListener('click', e => {
        if (e.target === document.getElementById('inputModal')) Modal.closeInput(false);
        if (e.target === document.getElementById('confirmModal')) Modal.closeConfirm(false);
        if (e.target === document.getElementById('detailModal')) Modal.closeDetail();
    });

    // Add company form
    document.getElementById('addCompanyForm').addEventListener('submit', function(e) {
        e.preventDefault();
        if (!PaywallUI.checkFreeLimits()) return;
        State.pushUndo();
        const status = document.getElementById('initialStatus').value;
        const company = {
            id: Utils.randomId('c'),
            companyName: document.getElementById('companyName').value,
            jobTitle: document.getElementById('jobTitle').value,
            city: document.getElementById('city').value,
            salaryRange: document.getElementById('salaryRange').value,
            priority: document.getElementById('priority').value,
            status: status,
            tags: document.getElementById('tags').value,
            channel: document.getElementById('channel').value,
            jobUrl: document.getElementById('jobUrl').value,
            hrName: document.getElementById('hrName').value,
            hrPhone: document.getElementById('hrPhone').value,
            hrEmail: document.getElementById('hrEmail').value,
            interviewDate: '', interviewTime: '',
            createdAt: new Date().toISOString().split('T')[0],
            lastActionDate: new Date().toISOString().split('T')[0],
            nextActionDate: Utils.getNextActionDate(status),
            communications: [],
            linkedTemplateIds: [],
            resumeIds: [],
            updatedAt: new Date().toISOString(),
        };
        State.companies.push(company); Data.saveCompanies();
        if (State.syncEnabled) SyncEngine.saveCompany(company);
        UI.renderAll();
        if (company.interviewDate) { NotificationService.requestPermission().then(granted => { if (granted) NotificationService.scheduleInterviewReminder(company); }); }
        if (company.nextActionDate) { NotificationService.requestPermission().then(granted => { if (granted) { NotificationService.scheduleFollowUp(company); NotificationService.scheduleDailyDigest(); } }); }
        this.reset(); document.querySelector('[data-tab=companies]').click();
        Toast.success(`已添加：${company.companyName}`);
    });

    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
            this.classList.add('active');
            document.getElementById('tab-'+this.dataset.tab).classList.add('active');
            if(this.dataset.tab==='analytics') UI.renderAnalytics();
            if(this.dataset.tab==='offers') {
                if (!PaywallUI.checkPremium('Offer 对比')) return;
                UI.renderOfferCompare();
            }
            if(this.dataset.tab==='calendar') UI.renderCalendar();
            if(this.dataset.tab==='ai') {
                if (!PaywallUI.checkPremium('AI 助手')) return;
                Actions._populateAISelectors();
            }
            if(this.dataset.tab==='reminders') UI.renderReminders();
        });
    });

    // Filter listeners
    document.getElementById('filterStatus').addEventListener('change', ()=>UI.renderCompaniesTable());
    document.getElementById('filterPriority').addEventListener('change', ()=>UI.renderCompaniesTable());
    document.getElementById('searchInput').addEventListener('input', Utils.debounce(()=>UI.renderCompaniesTable(),150));

    // Command palette
    const cmdInput = document.getElementById('commandInput');
    cmdInput.addEventListener('input', () => CommandPalette.filter(cmdInput.value));
    cmdInput.addEventListener('keydown', e => {
        if (e.key === 'Escape') CommandPalette.close();
        if (e.key === 'ArrowDown') { e.preventDefault(); CommandPalette.selectedIndex = Math.min(CommandPalette.selectedIndex+1, CommandPalette.filtered.length-1); CommandPalette.render(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); CommandPalette.selectedIndex = Math.max(CommandPalette.selectedIndex-1, 0); CommandPalette.render(); }
        if (e.key === 'Enter') { e.preventDefault(); CommandPalette.execute(CommandPalette.selectedIndex); }
    });
    document.getElementById('commandOverlay').addEventListener('click', function(e) { if (e.target === this) CommandPalette.close(); });

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); CommandPalette.open(); }
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); Actions.undoLastAction(); }
    });

    // Capacitor back button
    if (typeof Capacitor !== 'undefined' && Capacitor.Plugins && Capacitor.Plugins.App) {
        Capacitor.Plugins.App.addListener('backButton', ({ canGoBack }) => {
            const commandOverlay = document.getElementById('commandOverlay');
            const inputModal = document.getElementById('inputModal');
            const confirmModal = document.getElementById('confirmModal');
            const detailModal = document.getElementById('detailModal');
            if (commandOverlay.style.display === 'flex') { CommandPalette.close(); }
            else if (inputModal.style.display === 'flex') { Modal.closeInput(false); }
            else if (confirmModal.style.display === 'flex') { Modal.closeConfirm(false); }
            else if (detailModal.style.display === 'flex') { Modal.closeDetail(); }
            else { Capacitor.Plugins.App.exitApp(); }
        });
    }
}

// ── Init ─────────────────────────────────────────────────
async function init() {
    bindEvents();
    document.documentElement.setAttribute('data-theme', State.theme);

    // Load persisted premium state (web / offline)
    RevenueCatService.loadPersisted();

    // Init notification tap handler
    NotificationService.initTapHandler();

    // Auto-refresh nextActionDate for companies with stale dates
    const today = new Date().toISOString().split('T')[0];
    let datesRefreshed = false;
    for (const c of State.companies) {
        if (!c.nextActionDate || c.nextActionDate < c.lastActionDate) {
            const newDate = Utils.getNextActionDate(c.status, c.lastActionDate);
            if (newDate && newDate !== c.nextActionDate) {
                c.nextActionDate = newDate;
                datesRefreshed = true;
            }
        }
    }
    if (datesRefreshed) Data.saveCompanies();

    // Try CloudBase init; if env not configured, auth state listener won't fire, show auth UI
    try {
        const app = await initCloudBase();
        if (app) {
            const auth = app.auth();
            auth.onLoginStateChanged((params) => {
                const { loginState, user } = params || {};
                if (loginState === 1 && user) {
                    State.currentUser = { id: user.uid, type: user.isAnonymous ? 'guest' : 'email', email: user.email || '' };
                    AuthUI.showApp();
                } else if (loginState === 3) {
                    // Logged out
                    AuthUI.showAuth();
                }
            });
            // Check if already logged in
            const loginState = await auth.getLoginState();
            if (loginState && loginState.user) {
                State.currentUser = { id: loginState.user.uid, type: loginState.user.isAnonymous ? 'guest' : 'email', email: loginState.user.email || '' };
                AuthUI.showApp();
                return;
            }
        }
    } catch (e) {
        console.warn('[App] CloudBase not configured, showing auth UI for offline mode');
    }
    // No CloudBase or not logged in — show auth UI
    AuthUI.showAuth();
}

init();
