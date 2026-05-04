export const Modal = {
    inputCallback: null,
    confirmCallback: null,
    _detailWasOpen: false,
    _detailId: null,
    _isDetailOpen: false,

    showInput(title, fields, callback) {
        const detailModal = document.getElementById('detailModal');
        this._detailWasOpen = (detailModal.style.display === 'flex');
        if (this._detailWasOpen) { detailModal.style.display = 'none'; }
        document.getElementById('inputModalTitle').textContent = title;
        const container = document.getElementById('inputModalFields');
        container.innerHTML = '';
        fields.forEach(f => {
            const group = document.createElement('div'); group.className = 'form-group';
            if (f.label) { const label = document.createElement('label'); label.textContent = f.label; group.appendChild(label); }
            let input;
            if (f.type === 'textarea') { input = document.createElement('textarea'); input.placeholder = f.placeholder || ''; input.value = f.value || ''; }
            else if (f.type === 'select') {
                input = document.createElement('select');
                (f.options || []).forEach(opt => { const o = document.createElement('option'); o.value = opt.value; o.textContent = opt.label; if (opt.value === f.value) o.selected = true; input.appendChild(o); });
            } else { input = document.createElement('input'); input.type = f.type || 'text'; input.placeholder = f.placeholder || ''; input.value = f.value || ''; }
            input.dataset.fieldId = f.id; group.appendChild(input); container.appendChild(group);
        });
        document.getElementById('inputModal').style.display = 'flex';
        this.inputCallback = callback;
        setTimeout(() => { const first = container.querySelector('input, textarea, select'); if (first) first.focus(); }, 100);
    },

    closeInput(confirm = false) {
        document.getElementById('inputModal').style.display = 'none';
        if (confirm && this.inputCallback) {
            const result = {};
            document.querySelectorAll('#inputModalFields input, #inputModalFields textarea, #inputModalFields select').forEach(input => { result[input.dataset.fieldId] = input.value; });
            this.inputCallback(result);
        }
        if (this._detailWasOpen) { document.getElementById('detailModal').style.display = 'flex'; }
        this.inputCallback = null;
        this._detailWasOpen = false;
    },

    showConfirm(message, callback) {
        const detailModal = document.getElementById('detailModal');
        this._detailWasOpen = (detailModal.style.display === 'flex');
        if (this._detailWasOpen) { detailModal.style.display = 'none'; }
        document.getElementById('confirmMessage').textContent = message;
        document.getElementById('confirmModal').style.display = 'flex';
        this.confirmCallback = callback;
    },

    closeConfirm(confirmed) {
        document.getElementById('confirmModal').style.display = 'none';
        if (this.confirmCallback) this.confirmCallback(confirmed);
        if (this._detailWasOpen) { document.getElementById('detailModal').style.display = 'flex'; }
        this.confirmCallback = null;
        this._detailWasOpen = false;
    },

    showDetail(html) {
        document.getElementById('modalContent').innerHTML = html;
        document.getElementById('detailModal').style.display = 'flex';
        this._isDetailOpen = true;
    },
    closeDetail() {
        document.getElementById('detailModal').style.display = 'none';
        this._isDetailOpen = false;
    },
};
