import { State } from '../state.js';
import { Utils } from '../utils.js';
import { Data } from '../data.js';
import { Toast } from '../ui/toast.js';
import { Modal } from '../ui/modal.js';
import { UI } from '../ui/renderer.js';
import { SyncEngine } from '../services/sync.js';
import { NotificationService } from '../services/notifications.js';
import { PaywallUI } from '../ui/paywall.js';
import { ResumeActions } from './resumes.js';

export const CompanyActions = {
    pushUndo() { State.pushUndo(); },

    openDetail(id) {
        const c = State.companies.find(c => c.id === id); if (!c) return;
        const sc = {'待投递':'cool','已投递-未读':'warm','已读-未回':'warm','沟通中':'hot','已转技术':'hot','待面试':'hot','面试完成':'cool','拿offer':'done','已拒绝':'dead','已放弃':'dead'}[c.status] || 'cool';
        const linkedNames = (c.linkedTemplateIds || []).map(tid => { const t = State.templates.find(x => x.id === tid); return t ? t.scene : tid; }).join(', ') || '无';
        const commsHtml = (c.communications || []).map(m => `<p>${Utils.escapeHtml(m.date)} ${Utils.escapeHtml(m.type)}: ${Utils.escapeHtml(m.note)}</p>`).join('') || '<p style="color:var(--muted);">暂无记录</p>';
        const interviewInfo = c.interviewDate ? `<p><strong>面试时间：</strong>${Utils.escapeHtml(c.interviewDate)} ${Utils.escapeHtml(c.interviewTime||'')}</p>` : '';
        const resumeHtml = ResumeActions.renderResumeList(id);
        const offerBtn = c.status === '拿offer' ? `<button class="btn btn-small btn-outline" onclick="App.Modal.closeDetail();window.AppActions.editOffer('${id}')" style="color:var(--accent);">⚖️ 编辑Offer评分</button>` : '';
        const debriefBtn = ['待面试','面试完成','拿offer'].includes(c.status) ? `<button class="btn btn-small btn-outline" onclick="App.Modal.closeDetail();window.AppActions.${c.debrief?'viewDebrief':'addDebrief'}('${id}')">📝 ${c.debrief?'查看':'添加'}复盘</button>` : '';
        const debriefNote = c.debrief ? `<p style="color:var(--accent);font-size:0.8rem;margin-top:4px;">📝 已有面试复盘 (自评: ${'⭐'.repeat(c.debrief.selfRating)})</p>` : '';
        Modal.showDetail(`<h2>${Utils.escapeHtml(c.companyName)} - ${Utils.escapeHtml(c.jobTitle)}</h2><p>${Utils.escapeHtml(c.city||'-')} | ${Utils.escapeHtml(c.salaryRange||'-')} | ${Utils.escapeHtml(c.priority)} | ${Utils.escapeHtml(c.tags||'')}</p><p>状态：<span class="badge ${sc}">${Utils.escapeHtml(c.status)}</span></p>${interviewInfo}${debriefNote}${resumeHtml}<p><strong>HR：</strong>${Utils.escapeHtml(c.hrName||'-')} | ${Utils.escapeHtml(c.hrPhone||'-')} | ${Utils.escapeHtml(c.hrEmail||'-')}</p><p><strong>渠道：</strong>${Utils.escapeHtml(c.channel||'-')} | <strong>链接：</strong>${c.jobUrl?`<a href="${Utils.escapeHtml(c.jobUrl)}" target="_blank" style="color:var(--accent);">打开</a>`:'-'}</p><div class="status-flow">${['待投递','已投递-未读','已读-未回','沟通中','已转技术','待面试','面试完成','拿offer','已拒绝','已放弃'].map(s=>`<span class="status-step ${s===c.status?'active':''}" onclick="window.AppActions.updateStatus('${id}','${s}')">${s}</span>`).join('')}</div><p><strong>关联话术：</strong>${Utils.escapeHtml(linkedNames)}</p><div class="flex-row" style="gap:6px;flex-wrap:wrap;"><button class="btn btn-small btn-outline" onclick="window.AppActions.manageLinked('${id}')">管理关联</button><button class="btn btn-small btn-outline" onclick="window.AppActions.editCompanyFull('${id}')">编辑全部信息</button><button class="btn btn-small btn-outline" onclick="window.AppActions.copyCompanyInfo('${id}')">📋 一键复制</button>${offerBtn}${debriefBtn}</div><div style="margin-top:12px;"><strong>沟通记录</strong>${commsHtml}</div><div class="flex-row" style="gap:6px;margin-top:12px;"><button class="btn btn-small btn-outline" onclick="window.AppActions.quickCommunicate('${id}')">记录沟通</button><button class="btn btn-small btn-danger" onclick="window.AppActions.deleteCompany('${id}')">删除</button></div><button class="btn btn-outline" onclick="App.Modal.closeDetail()" style="width:100%; margin-top:12px;">关闭</button>`);
    },

    copyCompanyInfo(id) {
        const c = State.companies.find(c=>c.id===id);
        if(c) navigator.clipboard.writeText(`公司：${c.companyName}\n岗位：${c.jobTitle}\n城市：${c.city||'-'}\n薪资：${c.salaryRange||'-'}\n状态：${c.status}\nHR：${c.hrName||'-'}\n电话：${c.hrPhone||'-'}\n邮箱：${c.hrEmail||'-'}\n渠道：${c.channel||'-'}\n链接：${c.jobUrl||'-'}${c.interviewDate?'\n面试：'+c.interviewDate+' '+c.interviewTime:''}`).then(()=>Toast.success('已复制公司信息'));
    },

    editCompanyFull(id) {
        const c = State.companies.find(c=>c.id===id); if(!c) return;
        Modal.showInput('编辑全部信息', [
            { id: 'job', label: '岗位名称', value: c.jobTitle },{ id: 'city', label: '城市', value: c.city },
            { id: 'salary', label: '薪资范围', value: c.salaryRange },{ id: 'tags', label: '标签', value: c.tags },
            { id: 'hrName', label: 'HR姓名', value: c.hrName || '' },{ id: 'hrPhone', label: 'HR电话', value: c.hrPhone || '' },
            { id: 'hrEmail', label: 'HR邮箱', value: c.hrEmail || '' },{ id: 'channel', label: '投递渠道', value: c.channel || '' },
            { id: 'jobUrl', label: '职位链接', value: c.jobUrl || '' },
            { id: 'interviewDate', label: '面试日期', type: 'date', value: c.interviewDate || '' },
            { id: 'interviewTime', label: '面试时间', value: c.interviewTime || '' }
        ], result => {
            CompanyActions.pushUndo();
            c.jobTitle=result.job; c.city=result.city; c.salaryRange=result.salary; c.tags=result.tags;
            c.hrName=result.hrName; c.hrPhone=result.hrPhone; c.hrEmail=result.hrEmail;
            c.channel=result.channel; c.jobUrl=result.jobUrl;
            c.interviewDate=result.interviewDate; c.interviewTime=result.interviewTime;
            c.updatedAt = new Date().toISOString();
            Data.saveCompanies(); if (State.syncEnabled) SyncEngine.saveCompany(c);
            CompanyActions.openDetail(id); UI.renderAll();
            if (c.interviewDate) { NotificationService.requestPermission().then(granted => { if (granted) NotificationService.scheduleInterviewReminder(c); }); }
            Toast.success('信息已更新');
        });
    },

    manageLinked(id) {
        const c = State.companies.find(c=>c.id===id); if(!c) return;
        const ids = State.templates.map(t=>t.id+'('+t.scene+')').join(', ');
        Modal.showInput('管理关联话术 (可用ID: '+ids+')', [
            { id: 'linkIds', label: '话术ID (逗号分隔)', value: (c.linkedTemplateIds||[]).join(',') }
        ], result => {
            const newIds = result.linkIds.split(',').map(s=>s.trim()).filter(s=>State.templates.some(t=>t.id===s));
            c.linkedTemplateIds=newIds; c.updatedAt = new Date().toISOString();
            Data.saveCompanies(); CompanyActions.openDetail(id); Toast.success('关联已更新');
        });
    },

    quickCommunicate(id) {
        const c = State.companies.find(c=>c.id===id); if(!c) return;
        Modal.showInput('记录沟通内容', [
            { id: 'note', label: '沟通内容', type: 'textarea', value: '' }
        ], result => {
            if(!result.note.trim()) return;
            CompanyActions.pushUndo();
            if(!c.communications) c.communications=[];
            c.communications.push({ id: Utils.randomId('comm'), date: new Date().toISOString().split('T')[0], type: '手动', note: result.note });
            c.lastActionDate = new Date().toISOString().split('T')[0];
            if(['已投递-未读','已读-未回'].includes(c.status)) c.status='沟通中';
            else if(c.status==='沟通中' && result.note.includes('转技术')) c.status='已转技术';
            c.nextActionDate = Utils.getNextActionDate(c.status, c.lastActionDate);
            c.updatedAt = new Date().toISOString();
            Data.saveCompanies(); if (State.syncEnabled) SyncEngine.saveCompany(c);
            UI.renderAll();
            if (c.nextActionDate) { NotificationService.requestPermission().then(granted => { if (granted) NotificationService.scheduleFollowUp(c); }); }
            Toast.success('沟通已记录');
        });
    },

    updateStatus(id, newStatus) {
        const c = State.companies.find(c=>c.id===id); if(!c) return;
        CompanyActions.pushUndo();
        c.status=newStatus; c.lastActionDate = new Date().toISOString().split('T')[0];
        c.nextActionDate = Utils.getNextActionDate(newStatus, c.lastActionDate);
        c.updatedAt = new Date().toISOString();
        Data.saveCompanies(); if (State.syncEnabled) SyncEngine.saveCompany(c);
        UI.renderAll(); Modal.closeDetail();
        if (c.nextActionDate) { NotificationService.requestPermission().then(granted => { if (granted) NotificationService.scheduleFollowUp(c); }); }
        if (c.interviewDate) { NotificationService.requestPermission().then(granted => { if (granted) NotificationService.scheduleInterviewReminder(c); }); }
        Toast.info(`状态已更新为：${newStatus}`);
    },

    deleteCompany(id) {
        Modal.showConfirm('确定删除该公司吗？', confirmed => {
            if(confirmed) {
                CompanyActions.pushUndo();
                const name = State.companies.find(c=>c.id===id)?.companyName || '';
                State.companies = State.companies.filter(c=>c.id!==id);
                Data.saveCompanies(); if (State.syncEnabled) SyncEngine.deleteCompany(id);
                UI.renderAll(); Modal.closeDetail();
                Toast.warning(`已删除：${name}`);
            }
        });
    },

    editOffer(id) {
        if (!PaywallUI.checkPremium('Offer 评分')) return;
        const c = State.companies.find(c=>c.id===id); if(!c) return;
        if (!c.offer) c.offer = { salary: c.salaryRange||'', benefits: '', location: c.city||'', commute: '', growth: '', culture: '', notes: '', scores: { salary:0, benefits:0, location:0, commute:0, growth:0, culture:0 }, totalScore: 0 };
        const o = c.offer;
        const calcTotal = (scores) => {
            const w = { salary:25, benefits:15, location:15, commute:10, growth:20, culture:15 };
            let total = 0; for(const k in w) total += (scores[k]||0) * w[k] / 100;
            return Math.round(total * 10) / 10;
        };
        Modal.showInput('✏️ 编辑 Offer 评分 (' + c.companyName + ')', [
            { id: 'salaryTxt', label: '💰 薪资 (文字)', value: o.salary || '' },
            { id: 'salary', label: '💰 薪资评分 (1-5)', value: String(o.scores.salary || 3), type: 'number' },
            { id: 'benefitsTxt', label: '🎁 福利 (文字)', value: o.benefits || '' },
            { id: 'benefits', label: '🎁 福利评分 (1-5)', value: String(o.scores.benefits || 3), type: 'number' },
            { id: 'locationTxt', label: '📍 地点 (文字)', value: o.location || '' },
            { id: 'location', label: '📍 地点评分 (1-5)', value: String(o.scores.location || 3), type: 'number' },
            { id: 'commuteTxt', label: '🚇 通勤 (文字)', value: o.commute || '' },
            { id: 'commute', label: '🚇 通勤评分 (1-5)', value: String(o.scores.commute || 3), type: 'number' },
            { id: 'growthTxt', label: '📈 发展空间 (文字)', value: o.growth || '' },
            { id: 'growth', label: '📈 发展评分 (1-5)', value: String(o.scores.growth || 3), type: 'number' },
            { id: 'cultureTxt', label: '🤝 公司文化 (文字)', value: o.culture || '' },
            { id: 'culture', label: '🤝 文化评分 (1-5)', value: String(o.scores.culture || 3), type: 'number' },
            { id: 'notes', label: '📝 备注', type: 'textarea', value: o.notes || '' }
        ], result => {
            CompanyActions.pushUndo();
            o.salary = result.salaryTxt; o.benefits = result.benefitsTxt;
            o.location = result.locationTxt; o.commute = result.commuteTxt;
            o.growth = result.growthTxt; o.culture = result.cultureTxt;
            o.notes = result.notes;
            ['salary','benefits','location','commute','growth','culture'].forEach(k => {
                const v = parseInt(result[k]) || 3;
                o.scores[k] = Math.max(1, Math.min(5, v));
            });
            o.totalScore = calcTotal(o.scores);
            c.salaryRange = result.salaryTxt || c.salaryRange;
            c.city = result.locationTxt || c.city;
            c.updatedAt = new Date().toISOString();
            Data.saveCompanies(); if (State.syncEnabled) SyncEngine.saveCompany(c);
            UI.renderOfferCompare(); UI.renderAll();
            Toast.success('Offer 评分已保存');
        });
    },

    addDebrief(id) {
        if (!PaywallUI.checkPremium('面试复盘')) return;
        const c = State.companies.find(c=>c.id===id); if(!c) return;
        const d = c.debrief || { selfRating: 3, technicalQuestions: '', behavioralQuestions: '', strengths: '', improvements: '', nextSteps: '', overallNotes: '' };
        Modal.showInput('📝 面试复盘 (' + c.companyName + ')', [
            { id: 'selfRating', label: '⭐ 自我评分 (1-5)', value: String(d.selfRating || 3), type: 'number' },
            { id: 'technicalQuestions', label: '🔧 技术问题记录', type: 'textarea', value: d.technicalQuestions || '' },
            { id: 'behavioralQuestions', label: '💬 行为面试问题', type: 'textarea', value: d.behavioralQuestions || '' },
            { id: 'strengths', label: '✅ 表现好的地方', type: 'textarea', value: d.strengths || '' },
            { id: 'improvements', label: '📈 需要改进', type: 'textarea', value: d.improvements || '' },
            { id: 'nextSteps', label: '🎯 后续步骤', type: 'textarea', value: d.nextSteps || '' },
            { id: 'overallNotes', label: '📝 总体记录', type: 'textarea', value: d.overallNotes || '' }
        ], result => {
            CompanyActions.pushUndo();
            c.debrief = {
                selfRating: Math.max(1, Math.min(5, parseInt(result.selfRating) || 3)),
                technicalQuestions: result.technicalQuestions || '',
                behavioralQuestions: result.behavioralQuestions || '',
                strengths: result.strengths || '',
                improvements: result.improvements || '',
                nextSteps: result.nextSteps || '',
                overallNotes: result.overallNotes || '',
                createdAt: new Date().toISOString()
            };
            c.updatedAt = new Date().toISOString();
            Data.saveCompanies(); if (State.syncEnabled) SyncEngine.saveCompany(c);
            UI.renderAll(); Toast.success('面试复盘已保存');
        });
    },

    viewDebrief(id) {
        if (!PaywallUI.checkPremium('面试复盘')) return;
        const c = State.companies.find(c=>c.id===id); if(!c || !c.debrief) return;
        const d = c.debrief;
        const stars = '⭐'.repeat(d.selfRating);
        const html = `<h3>📝 面试复盘 — ${Utils.escapeHtml(c.companyName)}</h3>
            <p>自评：${stars} (${d.selfRating}/5)</p>
            <p><strong>🔧 技术问题：</strong>${Utils.escapeHtml(d.technicalQuestions||'无')}</p>
            <p><strong>💬 行为面试：</strong>${Utils.escapeHtml(d.behavioralQuestions||'无')}</p>
            <p><strong>✅ 优势：</strong>${Utils.escapeHtml(d.strengths||'无')}</p>
            <p><strong>📈 改进：</strong>${Utils.escapeHtml(d.improvements||'无')}</p>
            <p><strong>🎯 下一步：</strong>${Utils.escapeHtml(d.nextSteps||'无')}</p>
            <p><strong>📝 笔记：</strong>${Utils.escapeHtml(d.overallNotes||'无')}</p>
            <p style="color:var(--muted);font-size:0.75rem;">记录于 ${new Date(d.createdAt).toLocaleString('zh-CN')}</p>
            <div class="flex-row" style="gap:6px;"><button class="btn btn-small btn-outline" onclick="window.AppActions.addDebrief('${id}');App.Modal.closeDetail();">✏️ 编辑复盘</button><button class="btn btn-outline" onclick="App.Modal.closeDetail()" style="width:100%;margin-top:8px;">关闭</button></div>`;
        Modal.showDetail(html);
    },
};
