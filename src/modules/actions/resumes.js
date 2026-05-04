import { State } from '../state.js';
import { Data } from '../data.js';
import { Toast } from '../ui/toast.js';
import { Modal } from '../ui/modal.js';
import { UI } from '../ui/renderer.js';
import { ResumeService } from '../services/resume.js';
import { PaywallUI } from '../ui/paywall.js';

export const ResumeActions = {
    uploadResume(companyId) {
        if (!PaywallUI.checkPremium('简历管理')) return;
        Modal.showInput('📎 上传简历', [
            { id: 'method', label: '方式', type: 'select', value: 'file', options: [
                { label: '📁 选择文件', value: 'file' },
                { label: '📷 拍照', value: 'camera' },
            ] },
        ], async (result) => {
            Modal.closeDetail();
            try {
                const id = result.method === 'camera'
                    ? await ResumeService.takePhoto(companyId)
                    : await ResumeService.pickFile(companyId);
                if (id) {
                    Toast.success('简历已上传');
                    // Re-open detail to show updated resumes
                    setTimeout(() => window.AppActions.openDetail(companyId), 300);
                }
            } catch (e) {
                console.error('[Resume] Upload failed:', e);
                Toast.error('上传失败，请重试');
            }
        });
    },

    /**
     * View a resume file
     */
    async viewResume(id) {
        Toast.info('加载中...');
        const data = await ResumeService.getFileData(id);
        if (!data) {
            Toast.error('无法加载文件');
            return;
        }
        const mimeMap = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
        const mime = mimeMap[data.type] || 'application/octet-stream';
        const blob = new Blob(
            [Uint8Array.from(atob(data.base64), c => c.charCodeAt(0))],
            { type: mime }
        );
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    },

    /**
     * Delete a resume
     */
    deleteResume(id, companyId) {
        const r = State.resumes.find(r => r.id === id);
        Modal.showConfirm(`确定删除简历「${r ? r.fileName : id}」吗？`, async (confirmed) => {
            if (!confirmed) return;
            await ResumeService.deleteResume(id);
            Toast.info('简历已删除');
            // Re-open detail
            Modal.closeDetail();
            setTimeout(() => window.AppActions.openDetail(companyId), 200);
        });
    },

    /**
     * Render resume list HTML for company detail view
     */
    renderResumeList(companyId) {
        const resumes = ResumeService.getResumesForCompany(companyId);
        if (!resumes.length) {
            return `<div style="margin-top:12px;">
                <strong>📎 简历附件</strong>
                <p style="color:var(--muted); font-size:0.85rem; margin:4px 0;">暂无附件</p>
                <button class="btn btn-small btn-outline" onclick="window.AppActions.uploadResume('${companyId}')" style="margin-top:4px;">📤 上传简历</button>
            </div>`;
        }
        const typeIcons = { pdf: '📄', jpg: '🖼️', jpeg: '🖼️', png: '🖼️', doc: '📝', docx: '📝' };
        return `<div style="margin-top:12px;">
            <strong>📎 简历附件 (${resumes.length})</strong>
            <div class="resume-grid">
                ${resumes.map(r => `
                    <div class="resume-card">
                        <span class="resume-icon">${typeIcons[r.fileType] || '📎'}</span>
                        <div class="resume-info">
                            <span class="resume-name">${r.fileName}</span>
                            <span class="resume-meta">${(r.fileSize / 1024).toFixed(1)} KB · ${r.createdAt.split('T')[0]}</span>
                        </div>
                        <div class="resume-actions">
                            <button class="btn btn-small btn-outline" onclick="window.AppActions.viewResume('${r.id}')">👁</button>
                            <button class="btn btn-small btn-danger" onclick="window.AppActions.deleteResume('${r.id}','${companyId}')">🗑</button>
                        </div>
                    </div>
                `).join('')}
            </div>
            <button class="btn btn-small btn-outline" onclick="window.AppActions.uploadResume('${companyId}')" style="margin-top:8px;">📤 上传更多</button>
        </div>`;
    },
};
