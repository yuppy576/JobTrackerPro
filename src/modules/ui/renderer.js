import { State } from '../state.js';
import { Utils } from '../utils.js';

export const UI = {
    _sortField: localStorage.getItem('job_tracker_sort_field') || 'createdAt',
    _sortDir: localStorage.getItem('job_tracker_sort_dir') || 'desc',

    renderAll() {
        this.updateStats();
        this.renderCompaniesTable();
        UI.renderTemplates();
        UI.renderReminders();
        UI.renderKeywords();
        if (document.getElementById('tab-analytics').classList.contains('active')) UI.renderAnalytics();
    },
    updateStats() {
        document.getElementById('totalCompanies').textContent = State.getTotal();
        document.getElementById('activeCount').textContent = State.getActive();
        document.getElementById('interviewCount').textContent = State.getInterviewCount();
        document.getElementById('reminderCount').textContent = State.getReminderCount();
        const today = new Date().toISOString().split('T')[0];
        const todayApplied = State.companies.filter(c => c.createdAt === today).length;
        document.getElementById('dailyGoalValue').textContent = `${todayApplied}/${State.dailyGoal}`;
        const pct = Math.min(100, Math.round((todayApplied / State.dailyGoal) * 100));
        document.getElementById('dailyGoalBar').style.width = `${pct}%`;
        document.getElementById('dailyGoalText').textContent = todayApplied >= State.dailyGoal ? '🎉 今日目标已完成！' : `还差 ${State.dailyGoal - todayApplied} 家`;
    },
    renderKeywords() {
        document.getElementById('keywordP0').textContent = 'P0: ' + Utils.escapeHtml(State.keywords.P0 || '未设置');
        document.getElementById('keywordP1').textContent = 'P1: ' + Utils.escapeHtml(State.keywords.P1 || '未设置');
        document.getElementById('keywordP2').textContent = 'P2: ' + Utils.escapeHtml(State.keywords.P2 || '未设置');
    },
    getFilteredCompanies() {
        const filterStatus = document.getElementById('filterStatus')?.value || 'all';
        const filterPriority = document.getElementById('filterPriority')?.value || 'all';
        const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
        let filtered = [...State.companies];
        if (filterStatus !== 'all') filtered = filtered.filter(c => c.status === filterStatus);
        if (filterPriority !== 'all') filtered = filtered.filter(c => c.priority === filterPriority);
        if (searchTerm) filtered = filtered.filter(c => (c.companyName||'').toLowerCase().includes(searchTerm) || (c.jobTitle||'').toLowerCase().includes(searchTerm) || (c.tags||'').toLowerCase().includes(searchTerm) || (c.city||'').toLowerCase().includes(searchTerm));
        filtered = this._getSorted(this._sortField, this._sortDir, filtered);
        return { filtered, searchTerm };
    },
    highlightText(text, term) {
        if (!term || !text) return Utils.escapeHtml(text);
        const escaped = Utils.escapeHtml(text);
        const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        return escaped.replace(regex, '<span class="highlight">$1</span>');
    },
    renderCompaniesTable() {
        const { filtered, searchTerm } = this.getFilteredCompanies();
        document.getElementById('filteredCount').textContent = filtered.length;
        this._renderSortArrows();
        const tbody = document.querySelector('#companiesTable tbody');
        const cardsContainer = document.getElementById('companyCards');
        const emptyState = document.getElementById('emptyState');
        if (!filtered.length) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:40px;"><p style="font-size:3rem;">📋</p><p style="font-size:1.2rem;margin:10px 0;">开始管理你的求职投递</p><p style="color:var(--muted);margin-bottom:15px;">点击下方按钮添加第一家公司</p><button class="btn" onclick="document.querySelector(\'[data-tab=add]\').click()">➕ 添加第一家公司</button></td></tr>';
            cardsContainer.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }
        emptyState.style.display = 'none';
        tbody.innerHTML = filtered.map(c => {
            const sc = {'待投递':'cool','已投递-未读':'warm','已读-未回':'warm','沟通中':'hot','已转技术':'hot','待面试':'hot','面试完成':'cool','拿offer':'done','已拒绝':'dead','已放弃':'dead'}[c.status] || 'cool';
            const pb = {'第一梯队':'🔥','第二梯队':'🟡','第三梯队':'🟢'}[c.priority] || '';
            const due = (c.nextActionDate && Utils.isDue(c.nextActionDate) && !['拿offer','已拒绝','已放弃'].includes(c.status)) ? '<span class="reminder-dot"></span>' : '';
            return `<tr><td>${this.highlightText(c.companyName, searchTerm)}</td><td>${this.highlightText(c.jobTitle, searchTerm)}</td><td>${this.highlightText(c.city||'-', searchTerm)}</td><td>${Utils.escapeHtml(c.salaryRange||'-')}</td><td>${pb}${Utils.escapeHtml(c.priority)}</td><td><span class="badge ${sc}">${Utils.escapeHtml(c.status)}</span></td><td>${Utils.escapeHtml(c.lastActionDate||'-')}</td><td>${Utils.escapeHtml(c.nextActionDate||'-')}${due}</td><td class="flex-row"><button class="btn btn-small btn-outline" onclick="window.AppActions.openDetail('${c.id}')">详情</button><button class="btn btn-small btn-outline" onclick="window.AppActions.quickCommunicate('${c.id}')">记录</button></td></tr>`;
        }).join('');
        cardsContainer.innerHTML = filtered.map(c => {
            const sc = {'待投递':'cool','已投递-未读':'warm','已读-未回':'warm','沟通中':'hot','已转技术':'hot','待面试':'hot','面试完成':'cool','拿offer':'done','已拒绝':'dead','已放弃':'dead'}[c.status] || 'cool';
            const due = (c.nextActionDate && Utils.isDue(c.nextActionDate) && !['拿offer','已拒绝','已放弃'].includes(c.status)) ? ' ⏰' : '';
            return `<div class="company-card"><div class="card-row"><strong>${this.highlightText(c.companyName, searchTerm)}</strong><span class="badge ${sc}">${Utils.escapeHtml(c.status)}${due}</span></div><div class="card-row"><span>${this.highlightText(c.jobTitle, searchTerm)}</span><span>${Utils.escapeHtml(c.city||'-')} | ${Utils.escapeHtml(c.salaryRange||'-')}</span></div><div class="card-row"><span>${Utils.escapeHtml(c.priority)}</span><span>${Utils.escapeHtml(c.nextActionDate||'-')}</span></div><div class="card-row" style="margin-top:6px;"><button class="btn btn-small btn-outline" onclick="window.AppActions.openDetail('${c.id}')">详情</button><button class="btn btn-small btn-outline" onclick="window.AppActions.quickCommunicate('${c.id}')">记录</button></div></div>`;
        }).join('');
    },
    toggleQuickAdd() {
        const form = document.getElementById('quickAddForm');
        form.style.display = form.style.display === 'none' ? 'block' : 'none';
    },
    clearFilters() {
        document.getElementById('filterStatus').value = 'all';
        document.getElementById('filterPriority').value = 'all';
        document.getElementById('searchInput').value = '';
        this.renderCompaniesTable();
    },
    sortCompanies(field) {
        if (this._sortField === field) {
            this._sortDir = this._sortDir === 'asc' ? 'desc' : 'asc';
        } else {
            this._sortField = field;
            this._sortDir = 'asc';
        }
        localStorage.setItem('job_tracker_sort_field', this._sortField);
        localStorage.setItem('job_tracker_sort_dir', this._sortDir);
        this.renderCompaniesTable();
    },
    _getSorted(field, dir, arr) {
        const statusOrder = ['待投递','已投递-未读','已读-未回','沟通中','已转技术','待面试','面试完成','拿offer','已拒绝','已放弃'];
        const priorityOrder = ['第一梯队','第二梯队','第三梯队'];
        const sorted = [...arr].sort((a, b) => {
            let va = a[field] || '', vb = b[field] || '';
            if (field === 'priority') { va = priorityOrder.indexOf(va); vb = priorityOrder.indexOf(vb); }
            else if (field === 'status') { va = statusOrder.indexOf(va); vb = statusOrder.indexOf(vb); }
            else { va = typeof va === 'string' ? va.toLowerCase() : va; vb = typeof vb === 'string' ? vb.toLowerCase() : vb; }
            if (va < vb) return -1; if (va > vb) return 1; return 0;
        });
        return dir === 'desc' ? sorted.reverse() : sorted;
    },
    _renderSortArrows() {
        document.querySelectorAll('.sort-arrow').forEach(el => el.textContent = '');
        const arrow = document.getElementById(`sortArrow-${this._sortField}`);
        if (arrow) arrow.textContent = this._sortDir === 'asc' ? ' ▲' : ' ▼';
    },
    renderTemplates() {
        document.getElementById('templateList').innerHTML = State.templates.map(t => `<div style="background:var(--bg); padding:12px; border-radius:10px; margin-bottom:8px;"><div class="flex-row" style="justify-content:space-between; margin-bottom:6px;"><strong style="font-size:0.9rem;">${Utils.escapeHtml(t.scene)}</strong><div><button class="btn btn-small btn-outline" onclick="window.AppActions.copyTemplate('${t.id}')">📋</button><button class="btn btn-small btn-outline" onclick="window.AppActions.editTemplate('${t.id}')">✏️</button><button class="btn btn-small btn-outline" onclick="window.AppActions.aiImproveTemplate('${t.id}')" style="color:var(--accent);">✨ AI</button><button class="btn btn-small btn-danger" onclick="window.AppActions.deleteTemplate('${t.id}')">🗑️</button></div></div><p style="color:var(--muted); font-size:0.85rem; white-space:pre-wrap;">${Utils.escapeHtml(t.content)}</p></div>`).join('');
    },
    renderReminders() {
        const today = new Date().toISOString().split('T')[0];
        const dueCo = State.companies.filter(c => c.nextActionDate && Utils.isDue(c.nextActionDate) && !['拿offer','已拒绝','已放弃'].includes(c.status));
        const interviewCo = State.companies.filter(c => c.status === '待面试' && c.interviewDate);
        const todayInterviews = interviewCo.filter(c => c.interviewDate === today);
        const upcomingInterviews = interviewCo.filter(c => c.interviewDate > today).sort((a,b) => a.interviewDate.localeCompare(b.interviewDate));
        let interviewHtml = '';
        if (!todayInterviews.length && !upcomingInterviews.length) interviewHtml = '<p style="color:var(--muted);">暂无面试安排。</p>';
        else {
            todayInterviews.forEach(c => { interviewHtml += `<div class="interview-countdown"><div><strong>🎤 今天！${Utils.escapeHtml(c.companyName)}</strong> - ${Utils.escapeHtml(c.jobTitle)} ${c.interviewTime||''}</div><span class="countdown-badge soon">今天</span></div>`; });
            upcomingInterviews.slice(0,5).forEach(c => { const days = Math.ceil((new Date(c.interviewDate)-new Date(today))/86400000); interviewHtml += `<div class="interview-countdown"><div><strong>📅 ${c.interviewDate}</strong> ${Utils.escapeHtml(c.companyName)} - ${Utils.escapeHtml(c.jobTitle)} ${c.interviewTime||''}</div><span class="countdown-badge${days<=2?' soon':''}">${days}天后</span></div>`; });
        }
        document.getElementById('todayInterviews').innerHTML = interviewHtml;
        let autoHtml = '';
        dueCo.forEach(c => { autoHtml += `<div class="flex-row" style="justify-content:space-between; background:var(--bg); padding:8px; border-radius:8px; margin-bottom:6px;"><div><strong>${Utils.escapeHtml(c.companyName)}</strong> - ${Utils.escapeHtml(c.jobTitle)}<br><small>${Utils.getReminderAction(c.status)}</small></div><button class="btn btn-small btn-warning" onclick="window.AppActions.quickCommunicate('${c.id}')">执行</button></div>`; });
        if (!dueCo.length) autoHtml = '<p style="color:var(--muted);">🎉 暂无需要跟进的投递。</p>';
        document.getElementById('autoReminders').innerHTML = autoHtml;
        const futureCo = State.companies.filter(c => c.nextActionDate && Utils.isFuture(c.nextActionDate) && !['拿offer','已拒绝','已放弃'].includes(c.status));
        const futureByDate = {}; futureCo.forEach(c => { if(!futureByDate[c.nextActionDate]) futureByDate[c.nextActionDate]=[]; futureByDate[c.nextActionDate].push(c); });
        let futureHtml = '';
        const sortedDates = Object.keys(futureByDate).sort();
        if (sortedDates.length===0) futureHtml = '<p style="color:var(--muted);">暂无未来计划。</p>';
        else sortedDates.forEach(date => { futureHtml += `<div class="future-group"><div class="future-date">📆 ${date}</div>`; futureByDate[date].forEach(c => { futureHtml += `<div class="future-item"><strong>${Utils.escapeHtml(c.companyName)}</strong> - ${Utils.escapeHtml(c.jobTitle)} <small>(${Utils.getReminderAction(c.status)})</small></div>`; }); futureHtml += `</div>`; });
        document.getElementById('futureReminders').innerHTML = futureHtml;
        const manualDiv = document.getElementById('manualTasksList');
        if (!State.manualTasks.length) manualDiv.innerHTML = '<p style="color:var(--muted);">暂无自定义任务</p>';
        else manualDiv.innerHTML = State.manualTasks.map(t => `<div class="task-item ${t.completed?'completed':''}"><span class="task-text" onclick="window.AppActions.toggleTask('${t.id}')">${Utils.escapeHtml(t.text)}</span><button class="btn btn-small btn-outline" onclick="window.AppActions.deleteTask('${t.id}')">🗑️</button></div>`).join('');
    },
    renderAnalytics() {
        const total = State.companies.length;
        if (total===0) { document.getElementById('analyticsGrid').innerHTML = '<p style="color:var(--muted);text-align:center;">暂无数据</p>'; document.getElementById('statusChart').innerHTML=''; document.getElementById('pieChart').style.background='conic-gradient(#334155 0deg 360deg)'; return; }
        const applied = State.companies.filter(c=>c.status!=='待投递').length;
        const interviewed = State.companies.filter(c=>['待面试','面试完成','拿offer'].includes(c.status)).length;
        const offerCount = State.companies.filter(c=>c.status==='拿offer').length;
        const conversionRate = applied>0 ? Math.round((interviewed/applied)*100) : 0;
        const today = new Date().toISOString().split('T')[0];
        const weekAgo = new Date(Date.now()-7*86400000).toISOString().split('T')[0];
        const monthAgo = new Date(Date.now()-30*86400000).toISOString().split('T')[0];
        const thisWeek = State.companies.filter(c=>c.createdAt>=weekAgo && c.createdAt<=today).length;
        const thisMonth = State.companies.filter(c=>c.createdAt>=monthAgo && c.createdAt<=today).length;
        document.getElementById('analyticsGrid').innerHTML = `<div class="analytics-card"><div class="big">${total}</div><small>总追踪</small></div><div class="analytics-card"><div class="big">${applied}</div><small>已投递</small></div><div class="analytics-card"><div class="big">${interviewed}</div><small>进入面试</small></div><div class="analytics-card"><div class="big">${conversionRate}%</div><small>投递→面试转化率</small></div><div class="analytics-card"><div class="big">${thisWeek}</div><small>本周投递</small></div><div class="analytics-card"><div class="big">${thisMonth}</div><small>本月投递</small></div><div class="analytics-card"><div class="big">${offerCount}</div><small>Offer数</small></div>`;
        const statuses = ['待投递','已投递-未读','已读-未回','沟通中','已转技术','待面试','面试完成','拿offer','已拒绝','已放弃'];
        const statusCounts = {}; statuses.forEach(s=>{ statusCounts[s]=State.companies.filter(c=>c.status===s).length; });
        const maxCount = Math.max(...Object.values(statusCounts),1);
        document.getElementById('statusChart').innerHTML = statuses.map(s=>{ const h = Math.max((statusCounts[s]/maxCount)*100,2); return `<div class="chart-bar-item"><div class="chart-bar-val">${statusCounts[s]}</div><div class="chart-bar-fill" style="height:${h}px;background:${s==='拿offer'?'var(--success)':s==='已拒绝'||s==='已放弃'?'var(--muted)':'var(--accent)'};"></div><div class="chart-bar-label">${s}</div></div>`; }).join('');
        const t1=State.companies.filter(c=>c.priority==='第一梯队').length, t2=State.companies.filter(c=>c.priority==='第二梯队').length, t3=State.companies.filter(c=>c.priority==='第三梯队').length;
        const pieTotal = t1+t2+t3 || 1;
        const t1Deg = Math.round((t1/pieTotal)*360), t2Deg = Math.round((t2/pieTotal)*360);
        document.getElementById('pieChart').style.background = `conic-gradient(var(--accent) 0deg ${t1Deg}deg, var(--purple) ${t1Deg}deg ${t1Deg+t2Deg}deg, var(--warning) ${t1Deg+t2Deg}deg 360deg)`;
    },

    // Calendar
    _calendarYear: new Date().getFullYear(),
    _calendarMonth: new Date().getMonth(),
    _calendarSelected: null,

    renderCalendar() {
        const year = this._calendarYear, month = this._calendarMonth;
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('calendarMonthTitle').textContent = `${year} 年 ${month + 1} 月`;
        const headerHTML = ['日','一','二','三','四','五','六'].map(d => `<div class="calendar-day-header">${d}</div>`).join('');
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrev = new Date(year, month, 0).getDate();
        let gridHTML = headerHTML;
        // Prev month fill
        for (let i = firstDay - 1; i >= 0; i--) {
            const d = daysInPrev - i;
            const ds = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
            const has = this._hasEventOn(ds);
            const cls = 'calendar-day other-month' + (has ? ' has-event' : '');
            gridHTML += `<div class="${cls}">${d}</div>`;
        }
        // Current month
        for (let d = 1; d <= daysInMonth; d++) {
            const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
            const isToday = ds === today;
            const isSel = ds === this._calendarSelected;
            const has = this._hasEventOn(ds);
            let cls = 'calendar-day';
            if (isToday) cls += ' today';
            if (has) cls += ' has-event';
            if (isSel) cls += ' selected';
            gridHTML += `<div class="${cls}" onclick="window.AppActions.calendarSelect('${ds}')" style="${isSel?'background:var(--accent);color:#fff;':''}">${d}</div>`;
        }
        // Next month fill
        const totalCells = firstDay + daysInMonth;
        const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
        for (let d = 1; d <= remaining; d++) {
            const ds = `${year}-${String(month+2).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
            const has = this._hasEventOn(ds);
            const cls = 'calendar-day other-month' + (has ? ' has-event' : '');
            gridHTML += `<div class="${cls}">${d}</div>`;
        }
        document.getElementById('calendarGrid').innerHTML = gridHTML;
        // Render selected day events
        this._renderCalendarEvents();
    },

    _hasEventOn(dateStr) {
        return State.companies.some(c => c.interviewDate === dateStr || c.nextActionDate === dateStr);
    },

    _renderCalendarEvents() {
        const dateStr = this._calendarSelected;
        const container = document.getElementById('calendarEvents');
        const title = document.getElementById('calendarSelectedDate');
        if (!dateStr) {
            title.textContent = '点击日期查看详情';
            container.innerHTML = '<p style="color:var(--muted);">选择一个日期查看当天的面试和待办</p>';
            return;
        }
        title.textContent = `📆 ${dateStr}`;
        const interviews = State.companies.filter(c => c.interviewDate === dateStr);
        const followups = State.companies.filter(c => c.nextActionDate === dateStr && c.interviewDate !== dateStr);
        if (!interviews.length && !followups.length) {
            container.innerHTML = '<p style="color:var(--muted);">当天无面试或待办</p>';
            return;
        }
        let html = '';
        interviews.forEach(c => {
            html += `<div class="calendar-event-item">
                <div><strong>🎤 面试：${Utils.escapeHtml(c.companyName)}</strong> — ${Utils.escapeHtml(c.jobTitle)}</div>
                <small style="color:var(--muted);">${Utils.escapeHtml(c.interviewTime||'时间待定')} | ${Utils.escapeHtml(c.priority)}</small>
                <button class="btn btn-small btn-outline" onclick="window.AppActions.quickCommunicate('${c.id}')">记录</button>
            </div>`;
        });
        followups.forEach(c => {
            html += `<div class="calendar-event-item">
                <div><strong>⏰ 跟进：${Utils.escapeHtml(c.companyName)}</strong> — ${Utils.escapeHtml(c.jobTitle)}</div>
                <small style="color:var(--muted);">${Utils.escapeHtml(c.status)} | ${Utils.escapeHtml(c.priority)}</small>
                <button class="btn btn-small btn-outline" onclick="window.AppActions.quickCommunicate('${c.id}')">记录</button>
            </div>`;
        });
        container.innerHTML = html;
    },

    calendarPrevMonth() { this._calendarMonth--; if (this._calendarMonth < 0) { this._calendarMonth = 11; this._calendarYear--; } this.renderCalendar(); },
    calendarNextMonth() { this._calendarMonth++; if (this._calendarMonth > 11) { this._calendarMonth = 0; this._calendarYear++; } this.renderCalendar(); },
    calendarToday() {
        const now = new Date();
        this._calendarYear = now.getFullYear();
        this._calendarMonth = now.getMonth();
        this._calendarSelected = now.toISOString().split('T')[0];
        this.renderCalendar();
    },
    calendarSelect(dateStr) {
        this._calendarSelected = dateStr;
        this.renderCalendar();
    },

    // ── Offer comparison ──────────────────────────────
    renderOfferCompare() {
        const offers = State.companies.filter(c => c.status === '拿offer');
        const grid = document.getElementById('offerCompareGrid');
        const summary = document.getElementById('offerScoreSummary');
        if (!offers.length) {
            grid.innerHTML = '<p style="color:var(--muted);text-align:center;padding:20px;">暂无 Offer 可对比。将公司状态更新为「拿offer」后，在此进行对比。</p>';
            summary.style.display = 'none';
            return;
        }
        const criteria = [
            { key: 'salary', label: '💰 薪资', weight: 25 },
            { key: 'benefits', label: '🎁 福利', weight: 15 },
            { key: 'location', label: '📍 地点', weight: 15 },
            { key: 'commute', label: '🚇 通勤', weight: 10 },
            { key: 'growth', label: '📈 发展空间', weight: 20 },
            { key: 'culture', label: '🤝 公司文化', weight: 15 }
        ];
        let html = '<table class="offer-table"><thead><tr><th>维度</th>';
        for (const o of offers) {
            html += `<th>${Utils.escapeHtml(o.companyName)}<br><small>${Utils.escapeHtml(o.jobTitle||'')}</small></th>`;
        }
        html += '</tr></thead><tbody>';
        for (const crit of criteria) {
            html += `<tr><td><strong>${crit.label}</strong><br><small style="color:var(--muted);">权重 ${crit.weight}%</small></td>`;
            for (const o of offers) {
                const val = o.offer?.scores?.[crit.key] || 0;
                const text = o.offer?.[crit.key] || '-';
                const barWidth = Math.round((val / 5) * 100);
                const barColor = val >= 4 ? 'var(--success)' : val >= 3 ? 'var(--accent)' : val >= 2 ? 'var(--warning)' : 'var(--muted)';
                html += `<td style="min-width:120px;">
                    <div style="font-size:0.85rem;">${Utils.escapeHtml(text)}</div>
                    <div class="offer-bar-track"><div class="offer-bar-fill" style="width:${barWidth}%;background:${barColor};"></div></div>
                    <small style="color:var(--muted);">${'⭐'.repeat(val)}${val===0?'—':''}</small>
                </td>`;
            }
            html += '</tr>';
        }
        html += '<tr style="font-weight:bold;border-top:2px solid var(--accent);"><td>综合评分</td>';
        for (const o of offers) {
            const score = o.offer?.totalScore || 0;
            html += `<td><span style="font-size:1.2rem;color:var(--accent);">${score.toFixed(1)}</span> / 5.0</td>`;
        }
        html += '</tr></tbody></table>';
        html += '<div style="margin-top:12px;font-size:0.8rem;color:var(--muted);">点击 Offer 卡片上的 ✏️ 按钮编辑评分细节</div>';
        grid.innerHTML = html;

        // Offer detail cards
        let cardHtml = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-top:16px;">';
        for (const o of offers) {
            const score = o.offer?.totalScore || 0;
            const medal = score >= 4.0 ? '🥇' : score >= 3.5 ? '🥈' : score >= 3.0 ? '🥉' : '';
            cardHtml += `<div class="offer-card">
                <div class="flex-row" style="justify-content:space-between;">
                    <strong>${Utils.escapeHtml(o.companyName)} ${medal}</strong>
                    <span style="font-size:1.1rem;font-weight:bold;color:var(--accent);">${score.toFixed(1)}</span>
                </div>
                <div style="font-size:0.85rem;color:var(--muted);margin-bottom:8px;">${Utils.escapeHtml(o.jobTitle)} | ${Utils.escapeHtml(o.city||'-')}</div>
                <div style="font-size:0.8rem;">💰 ${Utils.escapeHtml(o.salaryRange||'-')}${o.offer?.salary ? ' → ' + Utils.escapeHtml(o.offer.salary) : ''}</div>
                <div style="font-size:0.8rem;">🎁 ${Utils.escapeHtml(o.offer?.benefits||'未填写')}</div>
                <div style="font-size:0.8rem;">📍 ${Utils.escapeHtml(o.offer?.location||o.city||'未填写')}</div>
                <div style="font-size:0.8rem;">📝 ${Utils.escapeHtml((o.offer?.notes||'').slice(0,80))}${(o.offer?.notes||'').length > 80 ? '...' : ''}</div>
                <button class="btn btn-small btn-outline" onclick="window.AppActions.editOffer('${o.id}')" style="margin-top:6px;">✏️ 编辑评分</button>
                ${o.debrief ? `<button class="btn btn-small btn-outline" onclick="window.AppActions.viewDebrief('${o.id}')" style="margin-top:6px;">📝 查看复盘</button>` : ''}
            </div>`;
        }
        cardHtml += '</div>';
        grid.innerHTML += cardHtml;
        summary.style.display = 'block';
        summary.innerHTML = '<p style="color:var(--muted);font-size:0.85rem;">💡 提示：综合评分为各维度加权求和。权重可在编辑 Offer 时自定义。</p>';
    },
};
