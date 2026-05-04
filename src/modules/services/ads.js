import { State } from '../state.js';

/**
 * AdMob Service — free-tier advertising
 *
 * 用户需在 AdMob 控制台获取 App ID 和 Ad Unit ID 并替换下方占位符
 * https://apps.admob.com → 新建应用 → 广告单元 → 横幅 + 插页
 */
const ADMOB_APP_ID = 'ca-app-pub-3940256099942544~3347511713'; // ← 替换为实际 AdMob App ID（当前为测试 ID）
const BANNER_UNIT_ID = 'ca-app-pub-3940256099942544/6300978111'; // ← 替换为实际 Banner Unit ID（当前为测试 ID）
const INTERSTITIAL_UNIT_ID = 'ca-app-pub-3940256099942544/1033173712'; // ← 替换为实际 Interstitial Unit ID（当前为测试 ID）
const INTERSTITIAL_COOLDOWN = 10; // Show interstitial every N actions

// Tracks action count for interstitial triggers
let _actionCount = 0;

export const AdService = {
    _initialized: false,
    _bannerVisible: false,

    init() {
        if (this._initialized || State.isPremium) return;

        // Check if we're in a real device with AdMob capability
        const isNative = typeof Capacitor !== 'undefined' && Capacitor.Plugins;
        if (!isNative) {
            // Web dev mode — show a placeholder banner
            console.log('[AdMob] Web mode — using placeholder');
            return;
        }

        // In production, AdMob Web SDK would be loaded via <script> tag
        // For Capacitor, we use the standard Web SDK loaded in index.html
        this._initialized = true;
    },

    /** Show bottom banner ad */
    showBanner() {
        if (State.isPremium || this._bannerVisible) return;
        this._bannerVisible = true;

        const container = document.getElementById('adBanner');
        if (!container) return;

        // Only show if AdMob SDK actually loaded (may be blocked in China)
        if (!window._admobLoaded || typeof window.adsbygoogle === 'undefined') {
            console.log('[AdMob] SDK unavailable — hiding banner container');
            return;
        }

        container.style.display = 'flex';
        container.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="' + ADMOB_APP_ID + '" data-ad-slot="' + BANNER_UNIT_ID + '" data-ad-format="auto"></ins>';
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    },

    /** Hide banner (called when user goes premium) */
    hideAds() {
        this._bannerVisible = false;
        const container = document.getElementById('adBanner');
        if (container) container.style.display = 'none';
    },

    /** Show interstitial ad (every N actions) */
    showInterstitial() {
        if (State.isPremium) return;
        _actionCount++;
        if (_actionCount % INTERSTITIAL_COOLDOWN !== 0) return;

        // In dev: skip interstitial
        const isNative = typeof Capacitor !== 'undefined' && Capacitor.Plugins;
        if (!isNative) {
            console.log('[AdMob] Interstitial suppressed (dev mode)');
            return;
        }
        // Production would trigger real interstitial here
    },

    /** Call this whenever user performs a meaningful action */
    trackAction() {
        _actionCount++;
        this.showInterstitial();
    },
};
