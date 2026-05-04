import { State } from '../state.js';
import { Utils } from '../utils.js';
import { Data } from '../data.js';
import { Toast } from '../ui/toast.js';
import { UI } from '../ui/renderer.js';
import { SyncEngine } from '../services/sync.js';

export const TaskActions = {
    addManualTask() {
        const val = document.getElementById('newTaskInput').value.trim();
        if(!val) return;
        State.pushUndo();
        State.manualTasks.push({ id: Utils.randomId('mt'), text: val, completed: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
        Data.saveManualTasks(); if (State.syncEnabled) SyncEngine.saveTask(State.manualTasks[State.manualTasks.length-1]);
        UI.renderReminders(); UI.updateStats();
        document.getElementById('newTaskInput').value=''; Toast.success('任务已添加');
    },

    toggleTask(id) {
        const t = State.manualTasks.find(t=>t.id===id);
        if(t) { t.completed=!t.completed; t.updatedAt = new Date().toISOString(); Data.saveManualTasks(); if (State.syncEnabled) SyncEngine.saveTask(t); UI.renderReminders(); UI.updateStats(); }
    },

    deleteTask(id) {
        State.manualTasks = State.manualTasks.filter(t=>t.id!==id);
        Data.saveManualTasks(); if (State.syncEnabled) SyncEngine.deleteTask(id);
        UI.renderReminders(); UI.updateStats(); Toast.info('任务已删除');
    },
};
