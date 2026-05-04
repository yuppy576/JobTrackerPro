let tcb = null, app = null;
const ENV_ID = localStorage.getItem('tcb_env_id') || 'myapp-prod-d2grqu48z3539b298';

export async function initCloudBase() {
    if (app) return app;
    try { tcb = await import('@cloudbase/js-sdk'); app = tcb.default.init({ env: ENV_ID }); return app; }
    catch (e) { console.warn('[CloudBase] Offline:', e.message); return null; }
}
export function getApp() { return app; }
export function getAuth() { return app?.auth(); }
export function getDB() { return app?.database(); }
export function isCloudReady() { return app !== null; }
export function setEnvId(id) { localStorage.setItem('tcb_env_id', id); }
