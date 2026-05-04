import { Utils } from '../utils.js';

export const CommandPalette = {
    commands: [
        { name: '搜索公司', action: () => { document.querySelector('[data-tab=companies]').click(); document.getElementById('searchInput').focus(); }, shortcut: 'Ctrl+K' },
        { name: '添加公司', action: () => { document.querySelector('[data-tab=add]').click(); document.getElementById('companyName').focus(); } },
        { name: '查看今日待办', action: () => { document.querySelector('[data-tab=reminders]').click(); } },
        { name: '查看话术库', action: () => { document.querySelector('[data-tab=templates]').click(); } },
        { name: '查看数据分析', action: () => { document.querySelector('[data-tab=analytics]').click(); } },
        { name: '导出数据', action: () => { window.AppActions.exportAllData(); } },
        { name: '撤销操作', action: () => { window.AppActions.undoLastAction(); }, shortcut: 'Ctrl+Z' },
        { name: '重置数据', action: () => { window.AppActions.resetAllData(); } },
    ],
    filtered: [], selectedIndex: 0,
    open() {
        this.filtered=[...this.commands]; this.selectedIndex=0;
        document.getElementById('commandOverlay').style.display='flex';
        document.getElementById('commandInput').value=''; document.getElementById('commandInput').focus();
        this.render();
    },
    close() { document.getElementById('commandOverlay').style.display='none'; },
    render() {
        document.getElementById('commandList').innerHTML = this.filtered.map((cmd,i)=>`<div class="command-item ${i===this.selectedIndex?'selected':''}" onclick="window.CommandPalette.execute(${i})"><span>${Utils.escapeHtml(cmd.name)}</span>${cmd.shortcut?`<span class="command-shortcut">${cmd.shortcut}</span>`:''}</div>`).join('');
    },
    execute(index) { if (this.filtered[index]) { this.close(); this.filtered[index].action(); } },
    filter(term) { const t = term.toLowerCase().trim(); this.filtered = t ? this.commands.filter(c=>c.name.toLowerCase().includes(t)) : [...this.commands]; this.selectedIndex=0; this.render(); },
};
