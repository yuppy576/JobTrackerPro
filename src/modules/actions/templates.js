import { State } from '../state.js';
import { Utils } from '../utils.js';
import { Data } from '../data.js';
import { Toast } from '../ui/toast.js';
import { Modal } from '../ui/modal.js';
import { UI } from '../ui/renderer.js';
import { SyncEngine } from '../services/sync.js';

export const TemplateActions = {
    copyTemplate(id) {
        const t = State.templates.find(t=>t.id===id);
        if(t) navigator.clipboard.writeText(t.content).then(()=>Toast.success('话术已复制'));
    },

    addTemplate() {
        Modal.showInput('新增话术', [
            { id: 'scene', label: '场景名称', value: '' },
            { id: 'content', label: '话术内容', type: 'textarea', value: '' }
        ], result => {
            if(!result.scene.trim() || !result.content.trim()) return;
            State.pushUndo();
            State.templates.push({ id: Utils.randomId('t'), scene: result.scene, content: result.content, updatedAt: new Date().toISOString() });
            Data.saveTemplates(); if (State.syncEnabled) SyncEngine.saveTemplate(State.templates[State.templates.length-1]);
            UI.renderTemplates(); Toast.success('话术已添加');
        });
    },

    editTemplate(id) {
        const t = State.templates.find(t=>t.id===id); if(!t) return;
        Modal.showInput('编辑话术', [
            { id: 'scene', label: '场景名称', value: t.scene },
            { id: 'content', label: '话术内容', type: 'textarea', value: t.content }
        ], result => {
            if(!result.scene.trim() || !result.content.trim()) return;
            State.pushUndo();
            t.scene=result.scene; t.content=result.content; t.updatedAt = new Date().toISOString();
            Data.saveTemplates(); if (State.syncEnabled) SyncEngine.saveTemplate(t);
            UI.renderTemplates(); Toast.success('话术已更新');
        });
    },

    deleteTemplate(id) {
        Modal.showConfirm('确定删除该话术吗？', confirmed => {
            if(confirmed) {
                State.pushUndo();
                State.templates = State.templates.filter(t=>t.id!==id);
                State.companies.forEach(c=>c.linkedTemplateIds=(c.linkedTemplateIds||[]).filter(tid=>tid!==id));
                Data.saveTemplates(); Data.saveCompanies(); if (State.syncEnabled) SyncEngine.deleteTemplate(id);
                UI.renderAll(); Toast.warning('话术已删除');
            }
        });
    },
};
