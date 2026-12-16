/* =========================================================
   VNUI — komponen UI bersama (menu & pemutar):
   toast, modal, konfirmasi, pengaturan, slot simpan/muat, backlog.
   Semua teks disisipkan via textContent (aman dari XSS).
   ========================================================= */
const VNUI = (() => {
    const ICONS = {
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        log: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
        play: '<polygon points="6 4 20 12 6 20 6 4"/>',
        pause: '<path d="M8 5v14M16 5v14"/>',
        ff: '<polygon points="4 5 12 12 4 19 4 5"/><polygon points="13 5 21 12 13 19 13 5"/>',
        save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
        sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
        volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
        mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M22 9l-6 6M16 9l6 6"/>',
        x: '<path d="M18 6L6 18M6 6l12 12"/>',
        home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
        folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        cloud: '<path d="M18 10a6 6 0 0 0-11.7-1.5A4.5 4.5 0 0 0 7 17.5h11a4 4 0 0 0 0-8z"/>',
        trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'
    };
    const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

    /* mini hyperscript: h('div', {class:'x', onclick:fn}, 'teks', child) */
    function h(tag, props, ...kids) {
        const el = document.createElement(tag);
        Object.entries(props || {}).forEach(([k, v]) => {
            if (v == null || v === false) return;
            if (k === 'class') el.className = v;
            else if (k === 'html') el.innerHTML = v;            // hanya untuk ikon internal
            else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
            else el.setAttribute(k, v === true ? '' : v);
        });
        kids.flat().forEach(c => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return el;
    }

    /* ───────── toast ───────── */
    let toastEl = null, toastTimer = null;
    function toast(msg, ms = 2200) {
        if (!toastEl) { toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(toastEl); }
        toastEl.textContent = msg;
        requestAnimationFrame(() => toastEl.classList.add('show'));
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
    }

    /* ───────── modal ───────── */
    const stack = [];
    const modalListeners = new Set();
    const notify = () => modalListeners.forEach(fn => fn(stack.length > 0));
    function onModalChange(fn) { modalListeners.add(fn); }
    function isModalOpen() { return stack.length > 0; }

    function openModal({ title, body, footer, onClose, wide }) {
        const prevFocus = document.activeElement;
        const closeBtn = h('button', { class: 'icon-btn', 'aria-label': 'Tutup', html: icon('x') });
        const bodyEl = h('div', { class: 'modal-body' }, body);
        const modal = h('div', { class: 'modal' + (wide ? ' modal-wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
            h('div', { class: 'modal-head' }, h('h2', null, title), closeBtn),
            bodyEl,
            footer && footer.length ? h('div', { class: 'modal-foot' }, footer) : null);
        const backdrop = h('div', { class: 'modal-backdrop' }, modal);
        const api = { root: backdrop, body: bodyEl, close };

        function close() {
            const i = stack.indexOf(api);
            if (i === -1) return;
            stack.splice(i, 1);
            backdrop.remove();
            if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { /* abaikan */ }
            if (onClose) onClose();
            notify();
        }
        closeBtn.addEventListener('click', close);
        backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
        backdrop.addEventListener('click', (e) => e.stopPropagation());
        stack.push(api);
        document.body.append(backdrop);
        notify();
        const first = modal.querySelector('button.btn, input, button');
        if (first) first.focus();
        return api;
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && stack.length) { e.stopPropagation(); stack[stack.length - 1].close(); }
        // focus trap sederhana
        if (e.key === 'Tab' && stack.length) {
            const root = stack[stack.length - 1].root;
            const f = Array.from(root.querySelectorAll('button, input, [href], select, [tabindex]:not([tabindex="-1"])')).filter(x => !x.disabled && x.offsetParent !== null);
            if (!f.length) return;
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    }, true);

    function confirmDialog({ title = 'Yakin?', message = '', okText = 'Ya', cancelText = 'Batal', danger = false }) {
        return new Promise(resolve => {
            let done = false;
            const finish = (v) => { if (!done) { done = true; resolve(v); } m.close(); };
            const ok = h('button', { class: 'btn ' + (danger ? 'btn-danger' : 'btn-primary'), onclick: () => finish(true) }, okText);
            const cancel = h('button', { class: 'btn', onclick: () => finish(false) }, cancelText);
            const m = openModal({ title, body: h('p', { style: 'margin:0;line-height:1.5' }, message), footer: [cancel, ok], onClose: () => { if (!done) { done = true; resolve(false); } } });
        });
    }

    /* ───────── pengaturan ───────── */
    function openSettings() {
        const S = VNSettings;
        const s = () => S.get();

        const range = (label, key, min, max, step, fmt) => {
            const val = h('span', { class: 'val' }, fmt(s()[key]));
            const input = h('input', { type: 'range', min, max, step, value: s()[key], 'aria-label': label,
                oninput: (e) => { const v = Number(e.target.value); S.set(key, v); val.textContent = fmt(v); },
                onchange: () => { if (typeof VNAudio !== 'undefined') VNAudio.playSfx('click'); } });
            return h('div', { class: 'set-row' }, h('label', null, label), val, input);
        };
        const toggle = (label, key) => {
            const input = h('input', { type: 'checkbox', 'aria-label': label, onchange: (e) => S.set(key, e.target.checked) });
            input.checked = !!s()[key];
            return h('div', { class: 'set-row' }, h('label', null, label), h('span', { class: 'switch' }, input, h('span')));
        };
        const dropdown = (label, key, options) => {
            const select = h('select', { class: 'settings-select', 'aria-label': label });
            options.forEach(([text, value]) => select.append(h('option', { value: String(value) }, text)));
            select.value = String(s()[key]);
            select.addEventListener('change', () => {
                S.set(key, Number(select.value));
                if (typeof VNAudio !== 'undefined') VNAudio.playSfx('click');
            });
            return h('div', { class: 'set-row setting-dropdown' }, h('label', null, label), select);
        };
        const segment = (label, key, options) => {
            const wrap = h('span', { class: 'seg', role: 'group', 'aria-label': label });
            options.forEach(([text, value]) => {
                const b = h('button', { type: 'button', class: s()[key] === value ? 'on' : '', onclick: () => {
                    S.set(key, value); wrap.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on');
                } }, text);
                wrap.append(b);
            });
            return h('div', { class: 'set-row' }, h('label', null, label), wrap);
        };
        const pct = v => Math.round(v * 100) + '%';

        const lobbyAudioGroup = window.VNLobbyAudio ? h('div', { class: 'set-group lobby-audio-settings' },
            h('h3', null, 'Suara lobby'),
            (() => {
                const input = h('input', { type: 'checkbox', 'aria-label': 'Musik lobby', onchange: e => VNLobbyAudio.setEnabled(e.target.checked) });
                input.checked = VNLobbyAudio.isEnabled();
                return h('div', { class: 'set-row' }, h('label', null, 'Musik latar lobby'), h('span', { class: 'switch' }, input, h('span')));
            })(),
            (() => {
                const input = h('input', { type: 'range', min: '0', max: '100', value: String(VNLobbyAudio.getVolume() * 100), 'aria-label': 'Volume musik lobby', oninput: e => VNLobbyAudio.setVolume(Number(e.target.value) / 100) });
                const row = h('div', { class: 'set-row lobby-volume-row' }, h('label', null, 'Volume musik lobby'), h('span', { class: 'val' }, Math.round(VNLobbyAudio.getVolume() * 100) + '%'), input);
                input.addEventListener('input', () => { row.querySelector('.val').textContent = input.value + '%'; });
                return row;
            })(),
            (() => {
                const input = h('input', { type: 'checkbox', 'aria-label': 'Efek suara tombol', onchange: e => VNLobbyAudio.setEffectsEnabled(e.target.checked) });
                input.checked = VNLobbyAudio.areEffectsEnabled();
                return h('div', { class: 'set-row' }, h('label', null, 'Efek suara tombol'), h('span', { class: 'switch' }, input, h('span')));
            })()) : null;

        const body = h('div', null,
            h('div', { class: 'set-group' }, h('h3', null, 'Teks'),
                dropdown('Kecepatan teks', 'textSpeed', S.SPEED_LABELS.map((label, i) => [label, i])),
                dropdown('Kecepatan auto-play', 'autoSpeed', ['Sangat lambat', 'Lambat', 'Normal', 'Cepat', 'Sangat cepat'].map((label, i) => [label, i])),
                segment('Ukuran teks', 'textSize', [['Kecil', 0.9], ['Normal', 1], ['Besar', 1.15]]),
                toggle('Skip juga teks yang belum dibaca', 'skipUnread'),
                toggle('Bunyi "tik" saat teks diketik', 'typeBlip')),
            h('div', { class: 'set-group' }, h('h3', null, 'Suara'),
                range('Volume utama', 'volMaster', 0, 1, 0.05, pct),
                range('Musik latar', 'volBgm', 0, 1, 0.05, pct),
                range('Efek suara', 'volSfx', 0, 1, 0.05, pct),
                toggle('Bisukan semua suara', 'muted')),
            lobbyAudioGroup);
        const reset = h('button', { class: 'btn btn-sm', onclick: () => { S.reset(); m.close(); openSettings(); toast('Pengaturan dikembalikan ke default'); } }, 'Kembalikan default');
        const done = h('button', { class: 'btn btn-primary', onclick: () => m.close() }, 'Selesai');
        const m = openModal({ title: 'Pengaturan', body, footer: [reset, done] });
        if (document.body.classList.contains('lobby')) m.root.classList.add('lobby-settings-backdrop');
        return m;
    }

    /* ───────── slot simpan / muat ───────── */
    function fmtDate(iso) {
        try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso || ''; }
    }

    // mode: 'save' | 'load'. getSnapshot() dipakai mode save. onLoad(slotId, data).
    function openSlots({ mode, getSnapshot, onLoad, onSaved }) {
        const body = h('div');
        const m = openModal({ title: mode === 'save' ? 'Simpan Game' : 'Muat Game', body, wide: true });

        function render() {
            body.replaceChildren();
            const slots = VNSave.listSlots().filter(sl => mode === 'load' || sl.id !== 'auto');
            slots.forEach(sl => {
                const d = sl.data;
                const info = h('div', null,
                    h('div', { class: 'slot-title' }, sl.label + (d ? ' — ' + (d.episodeTitle || 'Episode ' + d.episode) : '')),
                    d ? h('div', { class: 'slot-meta' }, fmtDate(d.savedAt) + (d.speaker ? ' · ' + d.speaker : '')) : h('div', { class: 'slot-meta' }, 'Kosong'),
                    d && d.preview ? h('div', { class: 'slot-preview' }, d.preview) : null);
                const actions = h('div', { class: 'slot-actions' });
                if (mode === 'save') {
                    actions.append(h('button', { class: 'btn btn-sm btn-primary', onclick: async () => {
                        if (d && !(await confirmDialog({ title: 'Timpa slot?', message: sl.label + ' sudah berisi simpanan. Timpa dengan posisi sekarang?', okText: 'Timpa' }))) return;
                        const snap = getSnapshot();
                        if (!snap) { toast('Belum ada yang bisa disimpan.'); return; }
                        VNSave.saveSlot(sl.id, snap);
                        toast('Tersimpan di ' + sl.label);
                        if (onSaved) onSaved(sl.id);
                        render();
                    } }, 'Simpan'));
                } else if (d) {
                    actions.append(h('button', { class: 'btn btn-sm btn-primary', onclick: () => { m.close(); onLoad(sl.id, d); } }, 'Muat'));
                }
                if (d && sl.id !== 'auto') {
                    actions.append(h('button', { class: 'btn btn-sm btn-danger', 'aria-label': 'Hapus ' + sl.label, html: icon('trash'), onclick: async () => {
                        if (await confirmDialog({ title: 'Hapus simpanan?', message: sl.label + ' akan dihapus.', okText: 'Hapus', danger: true })) { VNSave.deleteSlot(sl.id); render(); }
                    } }));
                }
                body.append(h('div', { class: 'slot' + (d ? '' : ' empty') }, info, actions));
            });
            if (mode === 'load' && !slots.some(x => x.data)) body.append(h('p', { class: 'log-empty' }, 'Belum ada simpanan.'));
        }
        render();
        return m;
    }

    /* ───────── backlog ───────── */
    function openBacklog(entries) {
        const body = h('div');
        if (!entries.length) body.append(h('p', { class: 'log-empty' }, 'Belum ada dialog yang tercatat.'));
        entries.forEach(e => {
            if (e.choice) { body.append(h('div', { class: 'log-item' }, h('div', { class: 'log-choice' }, '▶ ' + e.text))); return; }
            body.append(h('div', { class: 'log-item' },
                e.speaker ? h('div', { class: 'log-speaker', style: e.key ? `color:var(--char-${e.key})` : null }, e.speaker) : null,
                h('div', { class: 'log-text' + (e.action ? ' action' : '') }, e.text)));
        });
        const m = openModal({ title: 'Riwayat Dialog', body, wide: true, footer: [h('button', { class: 'btn btn-primary', onclick: () => m.close() }, 'Tutup')] });
        requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
        return m;
    }

    return { icon, h, toast, openModal, confirmDialog, openSettings, openSlots, openBacklog, isModalOpen, onModalChange, fmtDate };
})();

