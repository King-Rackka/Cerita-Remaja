/* =========================================================
   Menu utama (index.html): login/daftar/Google, tampilan akun,
   lanjutkan, muat game, pilih episode, sinkronisasi.
   Daftar episode dibaca dari data/chapters.json.
   ========================================================= */
(() => {
    const { h, icon } = VNUI;
    const $ = (id) => document.getElementById(id);
    let registerMode = false;
    let manifest = null;

    /* ───────── tampilan ───────── */
    function show(view) {
        $('authView').classList.toggle('hidden', view !== 'auth');
        $('homeView').classList.toggle('hidden', view !== 'home');
    }

    function showError(msg) { const e = $('authError'); e.textContent = msg; e.style.display = 'block'; }

    /* ───────── auth form ───────── */
    function setMode(register) {
        registerMode = register;
        $('nameInput').classList.toggle('hidden', !register);
        $('submitAuthBtn').textContent = register ? 'Daftar' : 'Masuk';
        $('authSubtitle').textContent = register ? 'Buat akun baru (min. 8 karakter password)' : 'Masuk untuk menyimpan progress ceritamu';
        $('switchText').textContent = register ? 'Sudah punya akun?' : 'Belum punya akun?';
        $('switchLink').textContent = register ? 'Masuk di sini' : 'Daftar di sini';
        $('passwordInput').autocomplete = register ? 'new-password' : 'current-password';
        $('authError').style.display = 'none';
    }

    $('switchLink').addEventListener('click', () => setMode(!registerMode));

    $('authForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        $('authError').style.display = 'none';
        const email = $('emailInput').value.trim(), password = $('passwordInput').value;
        if (!email || !password) return showError('Email dan password wajib diisi.');
        const btn = $('submitAuthBtn');
        btn.disabled = true; const label = btn.textContent; btn.textContent = 'Tunggu sebentar...';
        const result = registerMode
            ? await VNAuth.registerWithEmail(email, password, $('nameInput').value.trim())
            : await VNAuth.loginWithEmail(email, password);
        btn.disabled = false; btn.textContent = label;
        if (!result.ok) return showError(result.error || 'Terjadi kesalahan.');
        try { localStorage.removeItem('vn_guest'); } catch (err) { /* abaikan */ }
        enterHome();
    });

    $('skipLoginLink').addEventListener('click', () => {
        try { localStorage.setItem('vn_guest', '1'); } catch (e) { /* abaikan */ }
        enterHome();
    });

    /* ───────── Google ───────── */
    async function setupGoogle() {
        const clientId = await VNAuth.getGoogleClientId();
        if (!clientId) { $('googleBtnContainer').textContent = ''; return; }
        let tries = 0;
        const timer = setInterval(() => {
            tries++;
            if (window.google && google.accounts && google.accounts.id) {
                clearInterval(timer);
                google.accounts.id.initialize({ client_id: clientId, callback: window.handleGoogleCredential });
                google.accounts.id.renderButton($('googleBtnContainer'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with' });
            } else if (tries > 50) clearInterval(timer);
        }, 200);
    }

    /* ───────── kartu akun (beda untuk tamu vs login) ───────── */
    const SYNC_TEXT = {
        guest: ['Tidak tersinkron', ''], idle: ['Menunggu', ''],
        syncing: ['Menyinkronkan…', 'warn'], ok: ['Tersinkron', 'ok'], error: ['Gagal sinkron', 'err']
    };

    function renderAccount() {
        const slot = $('accountSlot');
        slot.replaceChildren();
        const user = VNAuth.getUser();

        if (!user) {
            slot.append(h('div', { class: 'guest-banner' },
                h('span', null, h('b', null, 'Main sebagai tamu. '), 'Progress hanya tersimpan di perangkat ini. Masuk agar bisa lanjut di perangkat lain.'),
                h('button', { class: 'btn btn-sm btn-primary', onclick: () => { setMode(false); show('auth'); $('authSubtitle').textContent = 'Progress di perangkat ini akan digabung ke akunmu'; } }, 'Masuk / Daftar')));
            return;
        }

        const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();
        const avatar = user.avatar_url
            ? h('img', { class: 'avatar', src: user.avatar_url, alt: '', referrerpolicy: 'no-referrer', onerror: (e) => { e.target.replaceWith(h('div', { class: 'avatar' }, initial)); } })
            : h('div', { class: 'avatar' }, initial);
        const syncChip = h('span', { class: 'chip', id: 'syncChip' });
        const chips = h('div', { class: 'chips' },
            user.has_google ? h('span', { class: 'chip' }, 'Google') : null,
            user.has_password ? h('span', { class: 'chip' }, 'Email') : null,
            syncChip);
        slot.append(h('div', { class: 'account' }, avatar,
            h('div', { class: 'account-info' },
                h('div', { class: 'account-name' }, user.name || 'Pemain'),
                h('div', { class: 'account-sub' }, user.email), chips),
            h('div', { style: 'display:flex;flex-direction:column;gap:0.35rem' },
                h('button', { class: 'btn btn-sm', onclick: () => VNSave.pull().then(renderHomeData), title: 'Sinkronkan sekarang' }, 'Sinkron'),
                h('button', { class: 'btn btn-sm btn-danger', onclick: doLogout }, 'Keluar'))));

        VNSave.onSync((status, at) => {
            const [text, cls] = SYNC_TEXT[status] || SYNC_TEXT.idle;
            syncChip.className = 'chip ' + cls;
            syncChip.textContent = '☁ ' + text + (status === 'ok' && at ? ' · ' + at.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '');
        });
    }

    async function doLogout() {
        const ok = await VNUI.confirmDialog({
            title: 'Keluar dari akun?',
            message: 'Progress tersimpan aman di akunmu dan akan dimuat lagi saat masuk. Data di perangkat ini akan dibersihkan.',
            okText: 'Keluar', danger: true
        });
        if (!ok) return;
        await VNAuth.logout();
        window.location.reload();
    }

    /* ───────── lanjutkan + daftar episode ───────── */
    function ago(iso) {
        const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
        if (s < 60) return 'baru saja';
        if (s < 3600) return Math.floor(s / 60) + ' menit lalu';
        if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
        return Math.floor(s / 86400) + ' hari lalu';
    }

    function renderContinue() {
        const slot = $('continueSlot');
        slot.replaceChildren();
        const c = VNSave.getContinue();
        if (!c) return;
        if (c.type === 'save') {
            const d = c.data;
            slot.append(h('button', { class: 'continue-card', onclick: () => { location.href = `play.html?chapter=${d.chapter}&episode=${d.episode}&load=auto`; } },
                h('span', { class: 't' }, 'Lanjutkan'),
                h('span', { class: 's' }, `${d.episodeTitle || 'Episode ' + d.episode} · ${ago(d.savedAt)}`),
                d.preview ? h('span', { class: 's', style: 'font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, '“' + d.preview + '”') : null));
        } else {
            slot.append(h('button', { class: 'continue-card', onclick: () => { location.href = `play.html?chapter=1&episode=${c.episode}`; } },
                h('span', { class: 't' }, 'Lanjutkan'),
                h('span', { class: 's' }, 'Mulai Episode ' + c.episode.toUpperCase())));
        }
    }

    function renderEpisodes() {
        const box = $('episodeList');
        box.replaceChildren();
        if (!manifest) { box.append(h('p', { class: 'menu-subtitle' }, 'Daftar episode gagal dimuat (data/chapters.json).')); return; }
        const last = VNSave.getLastEpisode();
        manifest.chapters.forEach(ch => {
            box.append(h('h2', { class: 'section-title' }, ch.title));
            const grid = h('div', { class: 'chapter-grid' });
            ch.episodes.forEach(ep => {
                const cls = ['chapter-btn'];
                if (VNSave.isComplete(ep.key)) cls.push('done');
                if (last === ep.key) cls.push('current');
                const note = ep.status === 'draft' ? 'dalam pengerjaan' : (ep.note || '');
                grid.append(h('button', { class: cls.join(' '), disabled: ep.status === 'soon', onclick: () => { location.href = `play.html?chapter=${ch.id}&episode=${ep.id}`; } },
                    ep.title, note ? h('small', null, note) : null));
            });
            box.append(grid);
        });
    }

    function renderHomeData() { renderContinue(); renderEpisodes(); updateLoadBtn(); }

    function updateLoadBtn() {
        const any = VNSave.listSlots().some(s => s.data);
        $('loadBtn').disabled = !any;
    }

    /* ───────── masuk ke menu utama ───────── */
    async function enterHome() {
        show('home');
        renderAccount();
        renderHomeData();
        if (VNAuth.isLoggedIn()) { await VNSave.pull(); renderHomeData(); }
    }

    /* ───────── start ───────── */
    async function start() {
        $('loadBtn').innerHTML = icon('folder') + ' Muat Game';
        $('settingsBtn').innerHTML = icon('sliders') + ' Pengaturan';
        $('loadBtn').addEventListener('click', () => VNUI.openSlots({ mode: 'load', onLoad: (slot, d) => { location.href = `play.html?chapter=${d.chapter}&episode=${d.episode}&load=${slot}`; } }));
        $('settingsBtn').addEventListener('click', () => VNUI.openSettings());

        try {
            const res = await fetch('data/chapters.json?t=' + Date.now(), { cache: 'no-store' });
            manifest = res.ok ? await res.json() : null;
        } catch (e) { manifest = null; }

        await VNAuth.ready();
        setupGoogle();
        let guest = false;
        try { guest = localStorage.getItem('vn_guest') === '1'; } catch (e) { /* abaikan */ }
        if (VNAuth.isLoggedIn() || guest) enterHome();
        else show('auth');
    }

    start().catch((err) => {
        console.error('Menu gagal dimuat:', err);
        $('menuCard').append(h('div', { class: 'menu-error', style: 'display:block' },
            'Menu gagal dimuat (' + (err && err.message ? err.message : err) + '). Tekan Ctrl+Shift+R untuk membersihkan cache, lalu coba lagi.'));
    });
})();
