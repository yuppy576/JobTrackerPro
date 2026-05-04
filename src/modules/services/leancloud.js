// LeanCloud 初始化模块
// 部署前需替换为实际的 App ID 和 App Key

let AV = null;

export async function initLeanCloud() {
    try {
        AV = await import('leancloud-storage');
        const appId = localStorage.getItem('lc_app_id') || 'YOUR_LEANCLOUD_APP_ID';
        const appKey = localStorage.getItem('lc_app_key') || 'YOUR_LEANCLOUD_APP_KEY';
        const serverURL = localStorage.getItem('lc_server_url') || 'https://your-app-id.lc-cn-n1-shared.com';

        AV.init({ appId, appKey, serverURL });
        console.log('[LeanCloud] Initialized');
        return AV;
    } catch (e) {
        console.warn('[LeanCloud] Not available, running in offline mode:', e.message);
        return null;
    }
}

export function getAV() { return AV; }

export function isCloudAvailable() { return AV !== null; }
