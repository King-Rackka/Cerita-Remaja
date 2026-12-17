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
    function openSettings({ shared = false } = {}) {
        const S = VNSettings;
        const s = () => S.get();
        const pct = v => Math.round(v * 100) + '%';

        const range = (label, key, min, max, step, fmt) => {
            const val = h('span', { class: 'val' }, fmt(s()[key]));
            const input = h('input', {
                type: 'range', min, max, step, value: s()[key], 'aria-label': label,
                oninput: (e) => {
                    const v = Number(e.target.value);
                    S.set(key, v);
                    val.textContent = fmt(v);
                },
                onchange: () => { if (typeof VNAudio !== 'undefined') VNAudio.playSfx('click'); }
            });
            const row = h('div', { class: 'set-row' }, h('label', null, label), val, input);
            row._syncMute = (muted) => {
                row.classList.toggle('is-disabled', muted);
                input.disabled = muted;
                input.value = muted ? 0 : s()[key];
                val.textContent = muted ? '0%' : fmt(s()[key]);
            };
            return row;
        };

        const toggle = (label, key, onToggle) => {
            const input = h('input', {
                type: 'checkbox', 'aria-label': label,
                onchange: (e) => {
                    S.set(key, e.target.checked);
                    if (onToggle) onToggle(e.target.checked);
                }
            });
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
                const b = h('button', {
                    type: 'button', class: s()[key] === value ? 'on' : '',
                    onclick: () => {
                        S.set(key, value);
                        wrap.querySelectorAll('button').forEach(x => x.classList.remove('on'));
                        b.classList.add('on');
                    }
                }, text);
                wrap.append(b);
            });
            return h('div', { class: 'set-row' }, h('label', null, label), wrap);
        };

        // Baris pengaturan suara game
        const masterRow = range('Volume Utama', 'volMaster', 0, 1, 0.05, pct);
        const bgmRow = range('Musik Latar', 'volBgm', 0, 1, 0.05, pct);
        const sfxRow = range('Efek Suara', 'volSfx', 0, 1, 0.05, pct);
        const syncGameAudioRows = (isMuted) => {
            masterRow._syncMute(isMuted);
            bgmRow._syncMute(isMuted);
            sfxRow._syncMute(isMuted);
        };
        syncGameAudioRows(!!s().muted);

        // Baris pengaturan suara lobby
        const lobbyAudioGroup = window.VNLobbyAudio ? (() => {
            const lobbyVolInput = h('input', {
                type: 'range', min: '0', max: '100',
                value: String(Math.round(VNLobbyAudio.getVolume() * 100)),
                'aria-label': 'Volume musik lobby',
                oninput: e => {
                    const v = Number(e.target.value);
                    VNLobbyAudio.setVolume(v / 100);
                    lobbyVolVal.textContent = v + '%';
                }
            });
            const lobbyVolVal = h('span', { class: 'val' }, Math.round(VNLobbyAudio.getVolume() * 100) + '%');
            const lobbyVolRow = h('div', { class: 'set-row lobby-volume-row' },
                h('label', null, 'Volume Musik Lobby'), lobbyVolVal, lobbyVolInput
            );

            const syncLobbyVolRow = (enabled) => {
                lobbyVolRow.classList.toggle('is-disabled', !enabled);
                lobbyVolInput.disabled = !enabled;
                const currentPct = Math.round(VNLobbyAudio.getVolume() * 100);
                lobbyVolInput.value = enabled ? String(currentPct) : '0';
                lobbyVolVal.textContent = enabled ? currentPct + '%' : '0%';
            };
            syncLobbyVolRow(VNLobbyAudio.isEnabled());

            const bgmLobbyInput = h('input', {
                type: 'checkbox', 'aria-label': 'Musik lobby',
                onchange: e => {
                    VNLobbyAudio.setEnabled(e.target.checked);
                    syncLobbyVolRow(e.target.checked);
                }
            });
            bgmLobbyInput.checked = VNLobbyAudio.isEnabled();

            const sfxLobbyInput = h('input', {
                type: 'checkbox', 'aria-label': 'Efek Suara Tombol',
                onchange: e => VNLobbyAudio.setEffectsEnabled(e.target.checked)
            });
            sfxLobbyInput.checked = VNLobbyAudio.areEffectsEnabled();

            return h('div', { class: 'set-group lobby-audio-settings' },
                h('h3', null, 'Suara Lobby'),
                h('div', { class: 'set-row' }, h('label', null, 'Musik Latar Lobby'), h('span', { class: 'switch' }, bgmLobbyInput, h('span'))),
                lobbyVolRow,
                h('div', { class: 'set-row' }, h('label', null, 'Efek Suara Tombol'), h('span', { class: 'switch' }, sfxLobbyInput, h('span')))
            );
        })() : null;

        const body = h('div', null,
            h('div', { class: 'set-group' }, h('h3', null, 'Teks'),
                dropdown('Kecepatan Teks', 'textSpeed', S.SPEED_LABELS.map((label, i) => [label, i])),
                dropdown('Kecepatan Putar Otomatis', 'autoSpeed', ['Sangat Lambat', 'Lambat', 'Normal', 'Cepat', 'Sangat Cepat'].map((label, i) => [label, i])),
                segment('Ukuran Teks', 'textSize', [['Kecil', 0.9], ['Normal', 1], ['Besar', 1.15]]),
                toggle('Lewati Teks yang Belum Dibaca', 'skipUnread'),
                toggle('Bunyikan Efek Ketik saat Teks Muncul', 'typeBlip')),
            h('div', { class: 'set-group' }, h('h3', null, 'Suara'),
                masterRow,
                bgmRow,
                sfxRow,
                toggle('Bisukan Semua Suara', 'muted', syncGameAudioRows)),
            lobbyAudioGroup);

        const reset = h('button', {
            class: 'btn btn-sm',
            onclick: () => {
                S.reset();
                m.close();
                openSettings({ shared });
                toast('Pengaturan kembali ke pengaturan awal.');
            }
        }, 'Kembalikan ke Pengaturan Awal');
        const done = h('button', { class: 'btn btn-primary', onclick: () => m.close() }, 'Selesai');
        const m = openModal({ title: 'Pengaturan', body, footer: [reset, done] });
        if (shared || document.body.classList.contains('lobby')) m.root.classList.add('lobby-settings-backdrop');
        return m;
    }

    function styleSharedPanel(modal, extraClass = '') {
        if (modal?.root) {
            modal.root.classList.add('lobby-styled-modal');
            if (extraClass) modal.root.classList.add(extraClass);
        }
        return modal;
    }

    function openCredits() {
        const pillar = (iconSvg, title, desc) => h('div', { class: 'credits-pillar' },
            h('span', { class: 'credits-pillar-icon', html: iconSvg }),
            h('strong', null, title), h('span', null, desc));
        const body = h('div', { class: 'credits-content' },
            h('section', { class: 'credits-hero' },
                h('h3', { class: 'credits-script-title' }, 'Cerita Remaja'),
                h('p', { class: 'credits-tagline' }, 'Kisah Masa Sekolah, Persahabatan, dan Pilihan Hati')),
            h('section', { class: 'credits-story' },
                h('span', { class: 'credits-kicker' }, 'Sinopsis Dunia Cerita'),
                h('p', { class: 'credits-lead' }, 'Cerita Remaja mengikuti perjalanan Sandhi, seorang murid pindahan di SMK Harapan Bangsa. Di tengah suasana senja sekolah yang hangat, setiap percakapan, pertemuan baru, dan keputusan kecil perlahan merangkai arah persahabatan serta masa depannya.')),
            h('section', { class: 'credits-pillars' },
                pillar('<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>', 'Pilihan Bermakna', 'Setiap respons membentuk kedekatan karakter dan alur cerita yang kamu jalani.'),
                pillar('<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>', 'Dinamika Sekolah', 'Rasakan keseharian kelas, obrolan sepulang sekolah, dan ikatan antar sahabat.'),
                pillar('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>', 'Nuansa Senja', 'Visual hangat dan musik latar lembut menemani tiap momen berkesan.')),
            h('section', { class: 'credits-thanks' },
                h('span', { class: 'credits-kicker' }, 'Untuk Kamu yang Bermain'),
                h('p', { class: 'credits-lead' }, 'Terima kasih telah meluangkan waktu untuk menyelami kisah di SMK Harapan Bangsa. Semoga setiap babak menghadirkan kenangan hangat layaknya masa remaja yang tak terlupakan.')));
        return styleSharedPanel(openModal({ title: 'Kredit', body }), 'lobby-credits-backdrop');
    }

    function openAccount({ onLogin } = {}) {
        const user = typeof VNAuth !== 'undefined' ? VNAuth.getUser() : null;
        if (!user) {
            const modal = openModal({ title: 'Akun', body: h('div', { class: 'account-guest' },
                h('p', null, 'Masuk atau buat akun untuk menyimpan dan menyinkronkan progress ceritamu.'),
                h('button', { class: 'btn btn-primary', type: 'button', onclick: () => {
                    modal.close();
                    if (onLogin) onLogin();
                    else location.href = document.body.classList.contains('chapter-page')
                        ? 'index.html?auth=1&return=chapters.html'
                        : 'index.html?auth=1';
                } }, 'Masuk atau buat akun')) });
            return styleSharedPanel(modal, 'lobby-account-backdrop');
        }

        const displayName = user.name || 'Pemain';
        const avatar = h('div', { class: 'account-avatar' }, user.avatar_url
            ? h('img', { src: user.avatar_url, alt: displayName })
            : displayName.trim().charAt(0).toUpperCase() || 'P');
        const sync = h('button', { class: 'btn btn-primary', type: 'button', onclick: async () => {
            sync.disabled = true;
            try { await VNSave.pull(); toast('Sinkronisasi progress selesai.'); }
            finally { sync.disabled = false; }
        } }, h('span', { html: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M21 21v-5h-5"/></svg>' }), h('span', null, 'Sinkronkan'));
        const logout = h('button', { class: 'btn btn-danger', type: 'button', onclick: async () => {
            if (await confirmDialog({ title: 'Keluar akun?', message: 'Data akun tetap tersimpan dan dapat dimuat kembali saat masuk.', okText: 'Keluar', danger: true })) {
                await VNAuth.logout(); location.reload();
            }
        } }, h('span', { html: '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' }), h('span', null, 'Keluar Akun'));
        const body = h('div', { class: 'account-profile-wrap' },
            h('div', { class: 'account-card' }, avatar,
                h('div', { class: 'account-info' }, h('span', { class: 'account-badge' }, 'Akun Terhubung'),
                    h('h3', { class: 'account-name' }, displayName), h('p', { class: 'account-email' }, user.email || '-'))),
            h('p', { class: 'account-note' }, 'Progress permainan dan slot simpananmu tersinkronisasi otomatis ke akun ini sehingga dapat dilanjutkan kapan saja.'),
            h('div', { class: 'account-actions' }, sync, logout));
        return styleSharedPanel(openModal({ title: 'Profil Akun', body }), 'lobby-account-backdrop');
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

    return { icon, h, toast, openModal, confirmDialog, openSettings, openCredits, openAccount, openSlots, openBacklog, isModalOpen, onModalChange, fmtDate };
})();

