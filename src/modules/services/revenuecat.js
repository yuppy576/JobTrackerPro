import { State } from '../state.js';
import { Toast } from '../ui/toast.js';

/**
 * RevenueCat Service — in-app purchase management
 *
 * 用户需在 RevenueCat 控制台获取 API Key 并替换下方占位符
 * https://app.revenuecat.com → 新建 App (Google Play) → API Keys → 复制 Public SDK Key
 */
const RC_API_KEY = 'rc_placeholder_google_api_key'; // ← 替换为实际 RevenueCat Public SDK Key
const ENTITLEMENT_ID = 'pro_access';
const PRODUCT_ID_LIFETIME = 'unlock_pro';  // ← Google Play 永久买断商品 ID
const PRODUCT_ID_MONTHLY = 'pro_monthly'; // ← Google Play 月租订阅商品 ID

export const RevenueCatService = {
    _initialized: false,
    _offerings: null,

    async init() {
        if (this._initialized) return;
        // In browser dev mode, skip RevenueCat init
        if (typeof Capacitor === 'undefined' || !Capacitor.Plugins || !Capacitor.Plugins.Purchases) {
            console.log('[RevenueCat] Web mode — skipping native init');
            this._initialized = true;
            return;
        }
        try {
            const { Purchases, LOG_LEVEL } = Capacitor.Plugins;
            await Purchases.configure({
                apiKey: RC_API_KEY,
                appUserID: State.currentUser?.id || null,
                debugLogsEnabled: true,
            });
            // Listen for customer info changes
            Purchases.addCustomerInfoUpdateListener((info) => {
                this._handleCustomerInfo(info);
            });
            // Check current status
            const customerInfo = await Purchases.getCustomerInfo();
            this._handleCustomerInfo(customerInfo);
            // Prefetch offerings
            const offerings = await Purchases.getOfferings();
            this._offerings = offerings;
            this._initialized = true;
            console.log('[RevenueCat] Initialized, premium:', State.isPremium);
        } catch (e) {
            console.warn('[RevenueCat] Init failed (offline?):', e.message);
            this._initialized = true;
        }
    },

    _handleCustomerInfo(info) {
        if (!info) return;
        const entitlement = info.entitlements?.active?.[ENTITLEMENT_ID];
        const isPremium = !!(entitlement && entitlement.isActive);
        if (State.isPremium !== isPremium) {
            State.isPremium = isPremium;
            localStorage.setItem('job_tracker_premium', isPremium ? '1' : '0');
	            localStorage.setItem('job_tracker_premium_ts', Date.now().toString());
            if (isPremium) {
                Toast.success('🎉 专业版已激活！');
                document.querySelectorAll('.ad-container').forEach(el => el.style.display = 'none');
            }
        }
    },

    async getOfferings() {
        if (!this._initialized) await this.init();
        if (!this._offerings && Capacitor.Plugins?.Purchases) {
            try {
                this._offerings = await Capacitor.Plugins.Purchases.getOfferings();
            } catch (e) { /* ignore */ }
        }
        return this._offerings;
    },

    async purchase(plan = 'lifetime') {
        if (!Capacitor.Plugins?.Purchases) {
            // Web dev mode — cannot process real payments
            Toast.info('请在 App 内完成购买。开发环境请使用测试版。');
            return { success: false, webMode: true };
        }
        try {
            const productId = plan === 'monthly' ? PRODUCT_ID_MONTHLY : PRODUCT_ID_LIFETIME;
            const offerings = await this.getOfferings();
            const pkg = offerings?.current?.availablePackages?.find(
                p => p.product?.identifier === productId
            ) || offerings?.current?.availablePackages?.[0];
            if (!pkg) {
                Toast.error('商品信息加载失败，请稍后重试');
                return { success: false };
            }
            const { Purchases } = Capacitor.Plugins;
            const result = await Purchases.purchasePackage({ aPackage: pkg });
            const planLabel = plan === 'monthly' ? '月租 ¥6' : '永久 ¥68';
            Toast.success(`购买成功！(${planLabel})`);
            return { success: true, result };
        } catch (e) {
            if (e.message?.includes('cancelled') || e.message?.includes('cancel')) {
                return { success: false, cancelled: true };
            }
            console.error('[RevenueCat] Purchase failed:', e);
            Toast.error('购买失败：' + (e.message || '未知错误'));
            return { success: false };
        }
    },

    async restore() {
        if (!Capacitor.Plugins?.Purchases) {
            Toast.info('请在 App 内恢复购买');
            return { success: false };
        }
        try {
            const { Purchases } = Capacitor.Plugins;
            const info = await Purchases.restorePurchases();
            this._handleCustomerInfo(info);
            if (State.isPremium) {
                Toast.success('购买已恢复！');
                return { success: true };
            }
            Toast.info('未找到已购买的项目');
            return { success: false };
        } catch (e) {
            console.error('[RevenueCat] Restore failed:', e);
            Toast.error('恢复购买失败');
            return { success: false };
        }
    },

    loadPersisted() {
        // Only used as offline fallback. Real verification via _handleCustomerInfo().
        // Cached value expires after 24h to prevent indefinite bypass.
        const saved = localStorage.getItem('job_tracker_premium');
        const ts = localStorage.getItem('job_tracker_premium_ts');
        if (saved === '1' && ts) {
            const age = Date.now() - parseInt(ts);
            if (age < 86400000) { // 24h cache
                State.isPremium = true;
            } else {
                localStorage.removeItem('job_tracker_premium');
                localStorage.removeItem('job_tracker_premium_ts');
            }
        }
    },
};
