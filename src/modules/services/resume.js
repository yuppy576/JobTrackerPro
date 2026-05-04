import { State } from '../state.js';
import { Data } from '../data.js';
import { Utils } from '../utils.js';
import { Toast } from '../ui/toast.js';
import { SyncEngine } from './sync.js';

export const ResumeService = {
    /**
     * Check if Capacitor Filesystem is available (native) or use web fallback
     */
    _platform: null,

    detectPlatform() {
        if (this._platform) return this._platform;
        if (typeof Capacitor !== 'undefined' && Capacitor.Plugins && Capacitor.Plugins.Filesystem) {
            this._platform = 'native';
        } else {
            this._platform = 'web';
        }
        return this._platform;
    },

    async _writeFile(path, base64Data) {
        const platform = this.detectPlatform();
        if (platform === 'native') {
            const { Filesystem, Directory } = Capacitor.Plugins;
            await Filesystem.writeFile({
                path: path,
                data: base64Data,
                directory: Directory.Data,
            });
        } else {
            // Web fallback: IndexedDB
            return new Promise((resolve, reject) => {
                const req = indexedDB.open('resume_files', 1);
                req.onupgradeneeded = () => req.result.createObjectStore('files');
                req.onsuccess = () => {
                    const tx = req.result.transaction('files', 'readwrite');
                    tx.objectStore('files').put({ id: path, data: base64Data });
                    tx.oncomplete = () => resolve();
                };
                req.onerror = () => reject(req.error);
            });
        }
    },

    async _readFile(path) {
        const platform = this.detectPlatform();
        if (platform === 'native') {
            const { Filesystem, Directory } = Capacitor.Plugins;
            const result = await Filesystem.readFile({
                path: path,
                directory: Directory.Data,
            });
            return result.data;
        } else {
            return new Promise((resolve, reject) => {
                const req = indexedDB.open('resume_files', 1);
                req.onupgradeneeded = () => req.result.createObjectStore('files');
                req.onsuccess = () => {
                    const tx = req.result.transaction('files', 'readonly');
                    const get = tx.objectStore('files').get(path);
                    get.onsuccess = () => resolve(get.result ? get.result.data : null);
                    get.onerror = () => reject(get.error);
                };
                req.onerror = () => reject(req.error);
            });
        }
    },

    async _deleteFile(path) {
        const platform = this.detectPlatform();
        if (platform === 'native') {
            const { Filesystem, Directory } = Capacitor.Plugins;
            await Filesystem.deleteFile({ path: path, directory: Directory.Data });
        } else {
            return new Promise((resolve, reject) => {
                const req = indexedDB.open('resume_files', 1);
                req.onupgradeneeded = () => req.result.createObjectStore('files');
                req.onsuccess = () => {
                    const tx = req.result.transaction('files', 'readwrite');
                    tx.objectStore('files').delete(path);
                    tx.oncomplete = () => resolve();
                };
                req.onerror = () => reject(req.error);
            });
        }
    },

    /**
     * Take a photo using Capacitor Camera and save as resume
     */
    async takePhoto(companyId) {
        try {
            if (typeof Capacitor === 'undefined' || !Capacitor.Plugins || !Capacitor.Plugins.Camera) {
                // Fallback: use file picker in browser
                return this._pickFileWeb(companyId);
            }
            const { Camera } = Capacitor.Plugins;
            const photo = await Camera.getPhoto({
                quality: 85,
                resultType: 'base64',
                width: 2048,
                height: 2048,
                allowEditing: true,
            });
            return this._savePhotoData(companyId, photo.base64String, 'jpg');
        } catch (e) {
            if (e.message && e.message.includes('cancel')) return null;
            throw e;
        }
    },

    /**
     * Pick a file from device / browser
     */
    async pickFile(companyId) {
        if (typeof Capacitor !== 'undefined' && Capacitor.Plugins && Capacitor.Plugins.Filesystem) {
            // On native, use the hidden file input
            return this._pickFileNative(companyId);
        }
        return this._pickFileWeb(companyId);
    },

    /**
     * Native file picker via hidden input + FileReader
     */
    _pickFileNative(companyId) {
        return new Promise((resolve) => {
            const input = document.getElementById('resumeFileInput');
            const handler = async (e) => {
                const file = e.target.files[0];
                if (!file) { resolve(null); return; }
                // 10MB limit
                if (file.size > 10 * 1024 * 1024) {
                    Toast.warning('文件不能超过 10MB');
                    resolve(null);
                    return;
                }
                const ext = file.name.split('.').pop().toLowerCase();
                const base64 = await new Promise(r => {
                    const reader = new FileReader();
                    reader.onload = () => r(reader.result.split(',')[1]);
                    reader.readAsDataURL(file);
                });
                resolve(this._savePhotoData(companyId, base64, ext, file.name));
            };
            input.addEventListener('change', handler, { once: true });
            input.click();
        });
    },

    /**
     * Web fallback: use HTML file input
     */
    _pickFileWeb(companyId) {
        return this._pickFileNative(companyId);
    },

    /**
     * Save base64 data to filesystem and create resume entry
     */
    async _savePhotoData(companyId, base64Data, fileType, originalName) {
        const id = Utils.randomId('r');
        const fileName = originalName || `resume_${Date.now()}.${fileType}`;
        const filePath = `resumes/${id}.${fileType}`;

        try {
            await this._writeFile(filePath, base64Data);
        } catch (e) {
            console.error('[Resume] Write failed:', e);
            // Store inline as fallback for very small files
            if (base64Data.length < 200000) {
                State.resumes.push({
                    id, fileName, fileType, companyId,
                    fileSize: Math.round(base64Data.length * 0.75),
                    createdAt: new Date().toISOString(),
                    filesystemUri: null,
                    inlineData: base64Data,
                });
                if (companyId) {
                    const co = State.companies.find(c => c.id === companyId);
                    if (co) { if (!co.resumeIds) co.resumeIds = []; co.resumeIds.push(id); Data.saveCompanies(); }
                }
                Data.saveResumes();
                if (State.syncEnabled) {
                    const saved = State.resumes.find(r => r.id === id);
                    if (saved) SyncEngine.saveResume(saved);
                }
                return id;
            }
            throw e;
        }

        State.resumes.push({
            id, fileName, fileType, companyId,
            fileSize: Math.round(base64Data.length * 0.75),
            createdAt: new Date().toISOString(),
            filesystemUri: filePath,
            inlineData: null,
        });

        if (companyId) {
            const co = State.companies.find(c => c.id === companyId);
            if (co) { if (!co.resumeIds) co.resumeIds = []; co.resumeIds.push(id); Data.saveCompanies(); }
        }
        Data.saveResumes();
        if (State.syncEnabled) {
            const saved = State.resumes.find(r => r.id === id);
            if (saved) SyncEngine.saveResume(saved);
        }
        return id;
    },

    /**
     * Get file data (base64) for viewing
     */
    async getFileData(id) {
        const r = State.resumes.find(r => r.id === id);
        if (!r) return null;
        // If stored inline (small files / fallback)
        if (r.inlineData) return { base64: r.inlineData, type: r.fileType, name: r.fileName };
        // Read from filesystem
        try {
            const data = await this._readFile(r.filesystemUri);
            return { base64: data, type: r.fileType, name: r.fileName };
        } catch (e) {
            console.error('[Resume] Read failed:', e);
            return null;
        }
    },

    /**
     * Delete a resume and its file
     */
    async deleteResume(id) {
        const r = State.resumes.find(r => r.id === id);
        if (!r) return;
        // Remove file from filesystem
        if (r.filesystemUri) {
            try { await this._deleteFile(r.filesystemUri); } catch (e) { /* ignore */ }
        }
        // Remove from all companies
        State.companies.forEach(c => {
            if (c.resumeIds) c.resumeIds = c.resumeIds.filter(rid => rid !== id);
        });
        // Remove metadata
        State.resumes = State.resumes.filter(r => r.id !== id);
        Data.saveResumes();
        Data.saveCompanies();
        if (State.syncEnabled) SyncEngine.deleteResume(id);
    },

    getResumesForCompany(companyId) {
        return State.resumes.filter(r => r.companyId === companyId);
    },
};
