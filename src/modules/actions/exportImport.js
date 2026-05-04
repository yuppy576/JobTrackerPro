import { State } from '../state.js';
import { Data } from '../data.js';
import { Utils } from '../utils.js';
import { Toast } from '../ui/toast.js';
import { Modal } from '../ui/modal.js';
import { UI } from '../ui/renderer.js';
import { DATA_VERSION } from '../data.js';

export const ExportImportActions = {
    exportAllData() {
        const allData = {
            companies: State.companies,
            templates: State.templates,
            keywords: State.keywords,
            manualTasks: State.manualTasks,
            appTitle: State.appTitle,
            version: DATA_VERSION,
        };
        const jsonStr = JSON.stringify(allData, null, 2);
        const fileName = `求职追踪备份-${new Date().toISOString().split('T')[0]}.json`;

        // Show modal with copy + download options
        const shortPreview = jsonStr.length > 500 ? jsonStr.slice(0, 500) + '\n... (共 ' + jsonStr.length + ' 字符)' : jsonStr;
        Modal.showDetail(`
            <h3>📥 导出数据备份</h3>
            <p style="color:var(--muted); font-size:0.85rem; margin-bottom:8px;">文件名：${Utils.escapeHtml(fileName)} &nbsp;|&nbsp; ${State.companies.length} 家公司，${State.templates.length} 个话术</p>
            <textarea readonly style="width:100%;height:200px;font-family:monospace;font-size:0.75rem;padding:8px;border-radius:8px;background:var(--bg);color:var(--text);border:1px solid var(--border);resize:vertical;">${Utils.escapeHtml(shortPreview)}</textarea>
            <div class="flex-row" style="gap:8px;margin-top:12px;flex-wrap:wrap;">
                <button class="btn" id="exportCopyBtn" style="flex:1;">📋 一键复制全部数据</button>
                <button class="btn btn-outline" id="exportDownloadBtn" style="flex:1;">📥 下载 JSON 文件</button>
            </div>
            <button class="btn btn-outline" onclick="App.Modal.closeDetail()" style="width:100%;margin-top:8px;">关闭</button>
        `);
        // Bind copy button
        setTimeout(() => {
            const copyBtn = document.getElementById('exportCopyBtn');
            const dlBtn = document.getElementById('exportDownloadBtn');
            if (copyBtn) copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(jsonStr).then(() => {
                    Toast.success('✅ 已复制全部备份数据到剪贴板');
                }).catch(() => {
                    // Fallback: select textarea content
                    const ta = document.querySelector('#modalContent textarea');
                    if (ta) { ta.value = jsonStr; ta.select(); document.execCommand('copy'); Toast.success('✅ 已复制（请手动粘贴保存）'); }
                });
            });
            if (dlBtn) dlBtn.addEventListener('click', () => {
                const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(jsonStr);
                const a = document.createElement('a');
                a.href = dataUri; a.download = fileName;
                document.body.appendChild(a); a.click();
                setTimeout(() => document.body.removeChild(a), 1000);
                Toast.success('📥 下载已开始');
            });
        }, 100);
    },

    importAllData(event) {
        const file = event.target.files[0]; if(!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                if(!data.companies || !data.templates) throw new Error('格式错误');
                Modal.showConfirm('导入将覆盖现有全部数据，确定吗？', confirmed => {
                    if(confirmed) {
                        State.pushUndo();
                        State.companies = (data.companies || []).map(c => Utils.sanitizeCompany(c));
                        State.templates = data.templates || [];
                        State.keywords = data.keywords || Data.defaultKeywords;
                        State.manualTasks = data.manualTasks || [];
                        if(data.appTitle) { State.appTitle = data.appTitle; localStorage.setItem(Data.TITLE_KEY, State.appTitle); }
                        Data.saveAll(); UI.renderAll(); Toast.success('数据导入成功');
                    }
                });
            } catch (err) { Toast.error('文件格式无效，导入失败'); }
        };
        reader.readAsText(file); event.target.value = '';
    },

    resetAllData() {
        Modal.showConfirm('⚠️ 确定要重置为示例数据吗？所有个人记录将丢失。', confirmed => {
            if(confirmed) {
                State.pushUndo();
                State.companies = Data.defaultCompanies();
                State.templates = Utils.deepClone(Data.defaultTemplates);
                State.keywords = { ...Data.defaultKeywords };
                State.manualTasks = [];
                State.appTitle = '📋 求职追踪器 Pro';
                localStorage.setItem(Data.TITLE_KEY, State.appTitle);
                Data.saveAll(); UI.renderAll();
                document.getElementById('appTitle').textContent = State.appTitle;
                Toast.warning('已重置为示例数据');
            }
        });
    },

    renameApp() {
        Modal.showInput('修改系统名称', [{ id: 'title', label: '新名称', value: State.appTitle }], result => {
            if(result.title.trim()) {
                State.appTitle = result.title.trim();
                localStorage.setItem(Data.TITLE_KEY, State.appTitle);
                document.getElementById('appTitle').textContent = State.appTitle;
                Toast.success('名称已更新');
            }
        });
    },

    editDailyGoal() {
        Modal.showInput('设置每日投递目标', [
            { id: 'goal', label: '每天计划投递多少家？', value: String(State.dailyGoal), type: 'number' }
        ], result => {
            const goal = parseInt(result.goal);
            if (goal && goal > 0 && goal <= 100) {
                State.dailyGoal = goal;
                localStorage.setItem('job_tracker_daily_goal', String(goal));
                UI.updateStats();
                Toast.success(`每日目标已设为 ${goal} 家`);
            } else { Toast.error('请输入 1~100 之间的数字'); }
        });
    },

    editKeywords() {
        Modal.showInput('编辑搜索关键词', [
            { id: 'p0', label: 'P0 关键词', value: State.keywords.P0 },
            { id: 'p1', label: 'P1 关键词', value: State.keywords.P1 },
            { id: 'p2', label: 'P2 关键词', value: State.keywords.P2 }
        ], result => {
            State.keywords = { P0: result.p0, P1: result.p1, P2: result.p2 };
            Data.saveKeywords(); UI.renderKeywords(); Toast.success('关键词已更新');
        });
    },

    undoLastAction() {
        const prev = State.popUndo();
        if(prev) { Data.saveAll(); UI.renderAll(); Toast.info('已撤销上一步操作 ↩️'); }
        else Toast.show('没有可撤销的操作','info');
    },
};
