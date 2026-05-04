import { State } from '../state.js';
import { RevenueCatService } from '../services/revenuecat.js';
import { AdService } from '../services/ads.js';

export const PaywallUI = {
    show() {
        if (State.isPremium) return;
        const existing = document.getElementById('paywallOverlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'paywallOverlay';
        overlay.className = 'paywall-overlay';
        overlay.innerHTML = `
            <div class="paywall-card">
                <h2>🚀 解锁专业版</h2>
                <p style="color:var(--muted); font-size:0.85rem; margin-bottom:16px;">畅享全部功能，两种方案可选</p>
                <div style="display:flex;gap:10px;margin-bottom:16px;">
                    <div class="paywall-plan" id="planMonthly" style="flex:1;background:var(--bg);border:2px solid var(--border);border-radius:12px;padding:14px;text-align:center;cursor:pointer;">
                        <div style="font-size:0.8rem;color:var(--muted);">按月订阅</div>
                        <div style="font-size:1.6rem;font-weight:bold;color:var(--accent);">¥6<span style="font-size:0.7rem;">/月</span></div>
                        <div style="font-size:0.7rem;color:var(--muted);">随时可取消</div>
                    </div>
                    <div class="paywall-plan active" id="planLifetime" style="flex:1;background:var(--bg);border:2px solid var(--accent);border-radius:12px;padding:14px;text-align:center;cursor:pointer;position:relative;">
                        <div style="position:absolute;top:-8px;right:8px;background:var(--accent);color:#fff;font-size:0.6rem;padding:2px 6px;border-radius:10px;">推荐</div>
                        <div style="font-size:0.8rem;color:var(--muted);">永久买断</div>
                        <div style="font-size:1.6rem;font-weight:bold;color:var(--accent);">¥68</div>
                        <div style="font-size:0.7rem;color:var(--muted);">≈ 1年订阅价</div>
                    </div>
                </div>
                <ul class="paywall-features" style="font-size:0.85rem;">
                    <li>🏢 无限追踪公司（免费版限 20 家）</li>
                    <li>☁️ 云端同步 & 多设备</li>
                    <li>📎 简历管理 & 附件上传</li>
                    <li>📊 高级数据分析</li>
                    <li>🤖 AI 智能助手</li>
                    <li>🚫 移除所有广告</li>
                    <li>📅 面试日历 & 推送提醒</li>
                </ul>
                <div class="paywall-actions">
                    <button class="btn" id="paywallBuyBtn" style="width:100%; padding:12px;">💰 立即购买（永久 ¥68）</button>
                    <button class="btn btn-outline" id="paywallRestoreBtn" style="width:100%;">🔄 恢复购买</button>
                    <button class="btn btn-outline" id="paywallCloseBtn" style="width:100%; color:var(--muted);">✕ 稍后再说</button>
                </div>
                <div class="paywall-restore" style="margin-top:12px; font-size:0.75rem;">
                    <a href="https://yuppy576.github.io/jobtracker-legal/privacy_policy.html" target="_blank">隐私政策</a> ·
                    <a href="https://yuppy576.github.io/jobtracker-legal/user_agreement.html" target="_blank">用户协议</a>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        let selectedPlan = 'lifetime'; // 'lifetime' | 'monthly'

        // Plan switching
        const planMonthly = overlay.querySelector('#planMonthly');
        const planLifetime = overlay.querySelector('#planLifetime');
        const buyBtn = overlay.querySelector('#paywallBuyBtn');
        planMonthly.addEventListener('click', () => {
            selectedPlan = 'monthly';
            planMonthly.style.borderColor = 'var(--accent)';
            planLifetime.style.borderColor = 'var(--border)';
            buyBtn.textContent = '💰 立即订阅（每月 ¥6）';
        });
        planLifetime.addEventListener('click', () => {
            selectedPlan = 'lifetime';
            planLifetime.style.borderColor = 'var(--accent)';
            planMonthly.style.borderColor = 'var(--border)';
            buyBtn.textContent = '💰 立即购买（永久 ¥68）';
        });

        // Purchase
        overlay.querySelector('#paywallBuyBtn').addEventListener('click', async () => {
            overlay.querySelector('#paywallBuyBtn').textContent = '处理中...';
            overlay.querySelector('#paywallBuyBtn').disabled = true;
            const result = await RevenueCatService.purchase(selectedPlan);
            if (result.success) {
                AdService.hideAds();
                overlay.remove();
            } else if (!result.cancelled) {
                overlay.querySelector('#paywallBuyBtn').textContent = selectedPlan === 'lifetime' ? '💰 立即购买（永久 ¥68）' : '💰 立即订阅（每月 ¥6）';
                overlay.querySelector('#paywallBuyBtn').disabled = false;
            } else {
                overlay.querySelector('#paywallBuyBtn').textContent = selectedPlan === 'lifetime' ? '💰 立即购买（永久 ¥68）' : '💰 立即订阅（每月 ¥6）';
                overlay.querySelector('#paywallBuyBtn').disabled = false;
            }
        });

        overlay.querySelector('#paywallRestoreBtn').addEventListener('click', async () => {
            const btn = overlay.querySelector('#paywallRestoreBtn');
            btn.textContent = '检查中...';
            btn.disabled = true;
            await RevenueCatService.restore();
            if (State.isPremium) {
                AdService.hideAds();
                overlay.remove();
            } else {
                btn.textContent = '🔄 恢复购买';
                btn.disabled = false;
            }
        });

        overlay.querySelector('#paywallCloseBtn').addEventListener('click', () => overlay.remove());
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    },

    /** Check free tier limits and show paywall if exceeded */
    checkFreeLimits() {
        if (State.isPremium) return true;
        const limit = 20;
        if (State.companies.length >= limit) {
            if (!document.getElementById('paywallOverlay')) this.show();
            return false;
        }
        return true;
    },

    /** Check premium access for a feature, show paywall if not */
    checkPremium(featureName) {
        if (State.isPremium) return true;
        if (!document.getElementById('paywallOverlay')) this.show();
        import('../ui/toast.js').then(m => m.Toast.info(`「${featureName}」需要专业版`));
        return false;
    },
};
