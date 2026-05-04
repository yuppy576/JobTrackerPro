export const Utils = {
    escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },
    randomId(prefix = '') {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) return prefix + crypto.randomUUID().slice(0, 8);
        return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    },
    formatDate(dateStr) { return dateStr || '-'; },
    debounce(fn, delay = 150) {
        let timer;
        return function(...args) { clearTimeout(timer); timer = setTimeout(() => fn.apply(this, args), delay); };
    },
    getNextActionDate(status, lastActionDate) {
        if (!lastActionDate) return new Date().toISOString().split('T')[0];
        const last = new Date(lastActionDate);
        switch (status) {
            case '已投递-未读': last.setDate(last.getDate() + 3); break;
            case '已读-未回': last.setDate(last.getDate() + 3); break;
            case '沟通中': last.setDate(last.getDate() + 2); break;
            case '已转技术': last.setDate(last.getDate() + 5); break;
            case '待面试': return lastActionDate;
            case '面试完成': last.setDate(last.getDate() + 3); break;
            default: return null;
        }
        return last.toISOString().split('T')[0];
    },
    getReminderAction(status) {
        const m = { '已投递-未读': '发送礼貌追问', '已读-未回': '电话或再次追问', '沟通中': '主动询问进展', '已转技术': '跟进评审进度', '待面试': '准备面试', '面试完成': '发送感谢信' };
        return m[status] || '无';
    },
    isDue(d) { return d && d <= new Date().toISOString().split('T')[0]; },
    isFuture(d) { return d && d > new Date().toISOString().split('T')[0]; },
    deepClone(obj) { return JSON.parse(JSON.stringify(obj)); },
    sanitizeCompany(c) {
        const fields = ['companyName','jobTitle','city','salaryRange','priority','status','tags','lastActionDate','nextActionDate','createdAt','hrName','hrPhone','hrEmail','channel','jobUrl','interviewDate','interviewTime'];
        const clean = {};
        fields.forEach(f => { clean[f] = typeof c[f] === 'string' ? c[f] : (c[f] || ''); });
        clean.id = c.id || Utils.randomId('c');
        clean.linkedTemplateIds = Array.isArray(c.linkedTemplateIds) ? c.linkedTemplateIds : [];
        clean.resumeIds = Array.isArray(c.resumeIds) ? c.resumeIds : [];
        clean.communications = Array.isArray(c.communications) ? c.communications.map(comm => ({ id: comm.id || Utils.randomId('comm'), date: comm.date || '', type: comm.type || '', note: comm.note || '' })) : [];
        clean.updatedAt = c.updatedAt || new Date().toISOString();
        clean.offer = c.offer ? {
            salary: c.offer.salary || '',
            benefits: c.offer.benefits || '',
            location: c.offer.location || '',
            commute: c.offer.commute || '',
            growth: c.offer.growth || '',
            culture: c.offer.culture || '',
            notes: c.offer.notes || '',
            scores: {
                salary: c.offer.scores?.salary ?? 0,
                benefits: c.offer.scores?.benefits ?? 0,
                location: c.offer.scores?.location ?? 0,
                commute: c.offer.scores?.commute ?? 0,
                growth: c.offer.scores?.growth ?? 0,
                culture: c.offer.scores?.culture ?? 0
            },
            totalScore: c.offer.totalScore ?? 0
        } : null;
        clean.debrief = c.debrief ? {
            selfRating: c.debrief.selfRating ?? 0,
            technicalQuestions: c.debrief.technicalQuestions || '',
            behavioralQuestions: c.debrief.behavioralQuestions || '',
            strengths: c.debrief.strengths || '',
            improvements: c.debrief.improvements || '',
            nextSteps: c.debrief.nextSteps || '',
            overallNotes: c.debrief.overallNotes || '',
            createdAt: c.debrief.createdAt || ''
        } : null;
        return clean;
    }
};
