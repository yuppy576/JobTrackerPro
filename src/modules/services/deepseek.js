import { State } from '../state.js';
import { Toast } from '../ui/toast.js';

import { DEEPSEEK_API_KEY } from './config.js';
const API_KEY = DEEPSEEK_API_KEY;
const API_URL = 'https://api.deepseek.com/v1/chat/completions';
const MODEL = 'deepseek-chat';

async function callDeepSeek(messages, maxTokens = 1500) {
    const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
        body: JSON.stringify({ model: MODEL, messages, temperature: 0.7, max_tokens: maxTokens }),
    });
    if (!res.ok) {
        const err = await res.text();
        throw new Error(`DeepSeek API ${res.status}: ${err}`);
    }
    const data = await res.json();
    return data.choices[0].message.content;
}

export const AIService = {
    /**
     * Generate a personalized follow-up message for a company
     */
    async generateFollowUp(companyId) {
        const c = State.companies.find(c => c.id === companyId);
        if (!c) { Toast.error('公司不存在'); return null; }
        const comms = (c.communications || []).slice(-3).map(m => `${m.date} ${m.type}: ${m.note}`).join('; ');
        const prompt = `你是一位求职沟通专家。根据以下信息，生成一段礼貌、专业的跟进话术（100-150字）：

- 公司：${c.companyName}
- 岗位：${c.jobTitle}
- 当前状态：${c.status}
- 城市：${c.city || '未知'}
- 投递渠道：${c.channel || '未知'}
- 最近沟通：${comms || '无'}
- HR：${c.hrName || '未知'}

请直接输出话术，不加前缀和解释。语气自然亲切，体现出对岗位的了解和对公司的兴趣。`;
        try {
            Toast.info('AI 正在生成...');
            const result = await callDeepSeek([{ role: 'user', content: prompt }]);
            return result;
        } catch (e) {
            console.error('[AI] Follow-up failed:', e);
            Toast.error('AI 生成失败，请检查网络');
            return null;
        }
    },

    /**
     * Generate interview preparation questions for a company
     */
    async generateInterviewPrep(companyId) {
        const c = State.companies.find(c => c.id === companyId);
        if (!c) { Toast.error('公司不存在'); return null; }
        const prompt = `你是一位资深面试教练。根据以下信息，生成针对性的面试准备建议：

- 公司：${c.companyName}
- 岗位：${c.jobTitle}
- 城市：${c.city || '未知'}
- 薪资：${c.salaryRange || '未知'}
- 标签：${c.tags || '未设置'}

请输出以下内容（用 Markdown 格式）：
1. **可能问到的 3 个技术/专业问题**
2. **2 个反问面试官的好问题**
3. **面试注意事项**（2-3 条）
4. **薪资谈判提示**（1-2 句）

直接输出，不加开场白。`;
        try {
            Toast.info('AI 正在生成面试指导...');
            return await callDeepSeek([{ role: 'user', content: prompt }], 2000);
        } catch (e) {
            console.error('[AI] Interview prep failed:', e);
            Toast.error('AI 生成失败');
            return null;
        }
    },

    /**
     * Analyze overall job search strategy
     */
    async analyzeStrategy() {
        const companies = State.companies;
        const total = companies.length;
        const statuses = {};
        companies.forEach(c => { statuses[c.status] = (statuses[c.status] || 0) + 1; });
        const statusSummary = Object.entries(statuses).map(([k, v]) => `${k}: ${v}家`).join(', ');
        const interviews = companies.filter(c => c.status === '待面试').length;
        const offers = companies.filter(c => c.status === '拿offer').length;
        const rejected = companies.filter(c => c.status === '已拒绝').length;
        const abandoned = companies.filter(c => c.status === '已放弃').length;
        const t1 = companies.filter(c => c.priority === '第一梯队').length;
        const t2 = companies.filter(c => c.priority === '第二梯队').length;
        const channels = {};
        companies.forEach(c => { const ch = c.channel || '未知'; channels[ch] = (channels[ch] || 0) + 1; });
        const channelSummary = Object.entries(channels).map(([k, v]) => `${k}: ${v}`).join(', ');

        const prompt = `你是一位求职策略分析师。根据以下数据，给出简短的求职策略优化建议（200字以内，直接输出，3-4 条要点）：

总追踪：${total} 家 | 状态分布：${statusSummary}
面试中：${interviews} 家 | Offer：${offers} 家 | 被拒：${rejected} | 放弃：${abandoned}
梯队：第一 ${t1} / 第二 ${t2} / 第三 ${total - t1 - t2}
渠道：${channelSummary}

建议要点：`;
        try {
            Toast.info('AI 正在分析...');
            return await callDeepSeek([{ role: 'user', content: prompt }], 800);
        } catch (e) {
            console.error('[AI] Strategy failed:', e);
            Toast.error('AI 分析失败');
            return null;
        }
    },

    /**
     * Improve a template with AI suggestions
     */
    async improveTemplate(templateId) {
        const t = State.templates.find(t => t.id === templateId);
        if (!t) { Toast.error('话术不存在'); return null; }
        const prompt = `你是一位求职文案专家。请优化以下话术模板，使其更专业、更有吸引力。保持原意但改进措辞和语气。直接输出优化后的话术，不加前缀和解释：

场景：${t.scene}
原话术：${t.content}

优化后的话术：`;
        try {
            Toast.info('AI 正在优化...');
            return await callDeepSeek([{ role: 'user', content: prompt }]);
        } catch (e) {
            console.error('[AI] Improve template failed:', e);
            Toast.error('AI 优化失败');
            return null;
        }
    },
};
