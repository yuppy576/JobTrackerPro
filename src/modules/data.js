import { Utils } from './utils.js';
import { State } from './state.js';
import { Toast } from './ui/toast.js';

export const DATA_VERSION = '2.0.0';

export const Data = {
    STORAGE_KEY: 'job_tracker_pro_v1',
    TEMPLATE_KEY: 'job_tracker_pro_templates_v1',
    KEYWORD_KEY: 'job_tracker_pro_keywords_v1',
    MANUAL_TASK_KEY: 'job_tracker_pro_tasks_v1',
    TITLE_KEY: 'app_title_pro_v1',
    RESUME_KEY: 'job_tracker_pro_resumes_v1',
    VERSION_KEY: 'job_tracker_pro_version',

    defaultKeywords: { P0: '产品经理 / 数据分析', P1: '前端开发 / 项目管理', P2: 'UI/UX / 运营' },

    defaultTemplates: [
        { id: 't1', scene: '主动投递招呼语（通用版）', content: '您好，我看到贵司的{岗位名称}岗位，我的{核心技能}经验与该岗位匹配。我曾参与过{项目类型}项目，熟悉{相关工具/流程}。希望能有机会进一步沟通。' },
        { id: 't2', scene: '技术方向定制投递', content: '您好，我在{前公司或领域}有{年数}年{方向}经验，熟练掌握{技能列表}。看到贵司在{公司方向}的布局，我的技术背景与岗位需求非常契合，期待您的回复。' },
        { id: 't3', scene: '3天无回复礼貌追问', content: '您好，之前投递的简历不知是否收到？如需补充任何材料或约时间沟通，我这边随时可以配合。' },
        { id: 't4', scene: '电话破冰参考', content: '{对方称呼}您好，我是{日期}投递{岗位}的{你的姓名}。我曾在{相关经历}，想确认一下您那边是否收到简历？' },
        { id: 't5', scene: '薪资谈判参考', content: '我理解岗位的薪资范围。基于我的{核心能力}和{过往成果}，我希望薪资能在{期望薪资}左右。我带来的不仅是执行力，还有可复制的方法论和稳定的交付能力。' },
        { id: 't6', scene: '面试后感谢信', content: '感谢您今天的时间，对项目有了更清晰的了解。期待后续反馈。' },
        { id: 't7', scene: '总机转HR通用话术', content: '您好，我是应聘贵司{岗位}的{你的姓名}，之前投过简历。方便帮我转接HR吗？我想确认一下简历是否收到，谢谢。' },
        { id: 't8', scene: '薪资谈判回复', content: '感谢您的反馈。基于我的{核心能力}和{过往成果}，我相信能为团队带来显著价值。综合考虑市场行情和岗位要求，我的期望薪资是{期望薪资}。当然，我也非常看重发展空间，愿意就整体方案进行沟通。' },
        { id: 't9', scene: '拒绝Offer话术', content: '非常感谢贵司的认可和Offer。经过慎重考虑，我最终选择了另一个更符合我职业规划的机会。再次感谢您的时间和机会，希望未来还有合作的可能。' }
    ],

    defaultCompanies() {
        const today = '2026-05-02';
        const co = (id, name, job, city, salary, priority, status, lastAction, nextAction, tags, linkedIds, comms, extra = {}) => ({
            id, companyName: name, jobTitle: job, city, salaryRange: salary, priority, status,
            lastActionDate: lastAction, nextActionDate: nextAction || null,
            tags, linkedTemplateIds: linkedIds || [], communications: comms || [],
            createdAt: lastAction || today,
            hrName: extra.hrName || '', hrPhone: extra.hrPhone || '', hrEmail: extra.hrEmail || '',
            channel: extra.channel || '', jobUrl: extra.jobUrl || '',
            interviewDate: extra.interviewDate || '', interviewTime: extra.interviewTime || '',
            resumeIds: [],
            updatedAt: new Date().toISOString()
        });
        return [
            co('c1', '星辰科技', '产品经理', '北京', '18-25K', '第一梯队', '已读-未回', '2026-04-28', '2026-05-05', '产品,AI', ['t1','t3'], [{ id: 'comm1', date: '2026-04-25', type: '投递', note: 'Boss投递' }, { id: 'comm2', date: '2026-04-28', type: '邮件', note: '发送作品集' }], { channel: 'Boss直聘', hrName: '张经理' }),
            co('c2', '瀚海数据', '数据分析师', '上海', '15-20K', '第一梯队', '沟通中', '2026-04-30', '2026-05-04', '数据,SQL', ['t1'], [{ id: 'comm3', date: '2026-04-28', type: '投递', note: '官网投递' }, { id: 'comm4', date: '2026-04-30', type: 'HR回复', note: '约电话沟通' }], { channel: '官网', jobUrl: 'https://example.com/job/123' }),
            co('c3', '云帆科技', '前端开发', '杭州', '16-22K', '第一梯队', '待面试', '2026-04-30', '2026-05-06', '前端,React', ['t1'], [{ id: 'comm5', date: '2026-04-29', type: '沟通', note: '已约面试' }], { channel: '内推', interviewDate: '2026-05-06', interviewTime: '10:00' }),
            co('c4', '极光软件', '项目经理', '深圳', '20-30K', '第二梯队', '已投递-未读', '2026-04-29', '2026-05-04', 'PM,敏捷', ['t3'], [{ id: 'comm6', date: '2026-04-29', type: '投递', note: '猎头推荐' }], { channel: '猎头' }),
            co('c5', '智慧城市集团', '解决方案架构师', '广州', '25-35K', '第二梯队', '已读-未回', '2026-04-27', '2026-05-03', '智慧城市,GIS', ['t1'], [{ id: 'comm7', date: '2026-04-25', type: '投递', note: '官网申请' }], { channel: '官网' }),
            co('c6', '天勤教育', '课程运营', '成都', '8-12K', '第三梯队', '已放弃', '2026-04-20', '', '', [], []),
            co('c7', '蓝海贸易', '供应链专员', '武汉', '7-10K', '第三梯队', '已拒绝', '2026-04-22', '', '', [], []),
            co('c8', '金融壹账通', '数据分析师', '上海', '18-25K', '第一梯队', '已投递-未读', '2026-05-01', '2026-05-05', '金融,Python', ['t1'], [{ id: 'comm8', date: '2026-05-01', type: '投递', note: '内推投递' }], { channel: '内推', hrName: '李经理' }),
            co('c9', '字节教育', '课程产品经理', '北京', '25-35K', '第一梯队', '待面试', '2026-04-30', '2026-05-05', '教育,AI', ['t1','t5'], [{ id: 'comm9', date: '2026-04-28', type: '投递', note: '猎头联系' }, { id: 'comm10', date: '2026-04-30', type: '约面', note: '下周三面试' }], { channel: '猎头', interviewDate: '2026-05-05', interviewTime: '14:30', hrName: '赵总' }),
            co('c10', '协和医院信息中心', '医疗信息化工程师', '成都', '12-18K', '第二梯队', '沟通中', '2026-04-29', '2026-05-04', '医疗,IT', ['t1','t3'], [{ id: 'comm11', date: '2026-04-28', type: '投递', note: '官网投递' }, { id: 'comm12', date: '2026-04-29', type: '电话', note: '技术负责人电话沟通' }], { channel: '官网', jobUrl: 'https://example.com/job/456' })
        ];
    },

    loadAll() {
        try {
            State.appTitle = localStorage.getItem(this.TITLE_KEY) || State.appTitle;
            State.companies = JSON.parse(localStorage.getItem(this.STORAGE_KEY)) || null;
            State.templates = JSON.parse(localStorage.getItem(this.TEMPLATE_KEY)) || null;
            State.keywords = JSON.parse(localStorage.getItem(this.KEYWORD_KEY)) || null;
            State.manualTasks = JSON.parse(localStorage.getItem(this.MANUAL_TASK_KEY)) || [];
            State.resumes = JSON.parse(localStorage.getItem(this.RESUME_KEY)) || [];
        } catch(e) { State.companies = null; State.templates = null; State.keywords = null; State.manualTasks = []; State.resumes = []; }
        if (!State.companies || !State.templates || !State.keywords) {
            State.companies = this.defaultCompanies();
            State.templates = Utils.deepClone(this.defaultTemplates);
            State.keywords = { ...this.defaultKeywords };
            State.manualTasks = [];
            State.resumes = [];
            this.saveAll();
        }
        if (!Array.isArray(State.companies)) State.companies = this.defaultCompanies();
        if (!Array.isArray(State.templates)) State.templates = Utils.deepClone(this.defaultTemplates);
        if (!State.keywords || !State.keywords.P0) State.keywords = { ...this.defaultKeywords };
        if (!Array.isArray(State.manualTasks)) State.manualTasks = [];
        if (!Array.isArray(State.resumes)) State.resumes = [];
        State.companies = State.companies.map(c => Utils.sanitizeCompany(c));
        localStorage.setItem(this.VERSION_KEY, DATA_VERSION);
    },
    saveCompanies() { try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(State.companies)); } catch(e) { Toast.show('存储空间不足', 'error'); } },
    saveTemplates() { try { localStorage.setItem(this.TEMPLATE_KEY, JSON.stringify(State.templates)); } catch(e) {} },
    saveKeywords() { try { localStorage.setItem(this.KEYWORD_KEY, JSON.stringify(State.keywords)); } catch(e) {} },
    saveManualTasks() { try { localStorage.setItem(this.MANUAL_TASK_KEY, JSON.stringify(State.manualTasks)); } catch(e) {} },
    saveResumes() { try { localStorage.setItem(this.RESUME_KEY, JSON.stringify(State.resumes)); } catch(e) {} },
    saveAll() { this.saveCompanies(); this.saveTemplates(); this.saveKeywords(); this.saveManualTasks(); this.saveResumes(); },
};
