/* =========================================================
   VN ENGINE — engine.js
   Membaca data/chapterX/epsdY.json dan memutarnya.
   Fitur: typewriter + klik-selesaikan, auto-play, skip (hanya teks
   yang sudah dibaca), backlog, autosave + slot manual, BGM/SFX per
   dialog, ganti background di tengah episode, percabangan scene/flag.
   Format JSON: lihat docs/STORY_FORMAT.md
   ========================================================= */
const VN = (() => {
    const { h, icon } = VNUI;
    const SAFE_ID = /^[A-Za-z0-9_-]+$/;
    const CARD_MS = 4200;

    const el = {};
    let chapter = '1', episode = '1', episodeKey = 'epsd_1';
    let data = null, sceneKey = null, index = 0;
    let typing = false, typingTimer = null, started = false, waitingChoice = false, paused = false, leaving = false;
    let cardPending = false, cardTimer = null, choiceTimer = null, autoTimer = null, skipTimer = null;
    let autoOn = false, skipOn = false, ctrlHeld = false;
    let backlog = [], lastLoggedKey = null, currentStep = null, currentBg = null, currentBgm = null;
    let bgFlip = false, hud = {};
    const preloaded = new Set();

    /* ───────── util ───────── */
    function cacheEls() {
        ['vnBgA', 'vnBgB', 'vnFade', 'vnChapterCard', 'vnChapterTitle', 'vnChapterSubtitle', 'vnDialogGroup', 'vnPortrait',
            'vnPortraitImg', 'vnBubble', 'vnBubbleName', 'vnBubbleText', 'vnTypingText', 'vnCursor', 'vnChoices', 'vnNext',
            'vnLoading', 'vnStart', 'vnStartTitle', 'vnError', 'vnErrorMsg'].forEach(id => { el[id] = document.getElementById(id); });
    }
    const dialogs = () => data.dialogs ? data.dialogs : (data.scenes ? (data.scenes[sceneKey] || []) : []);
    const skipActive = () => skipOn || ctrlHeld;
    const canSkipHere = () => VNSettings.get('skipUnread') || VNSave.isRead(episodeKey, sceneKey, index);
    const epLabel = (id) => 'Episode ' + String(id).toUpperCase();
    const epId = (key) => String(key).replace('epsd_', '');

    function fail(msg) {
        el.vnLoading.style.display = 'none';
        el.vnErrorMsg.textContent = msg;
        el.vnError.classList.add('show');
    }

    function preload(src) {
        if (!src || preloaded.has(src)) return;
        preloaded.add(src);
        const img = new Image(); img.src = src;
    }
    function preloadAhead() {
        const list = dialogs();
        for (let i = index; i < Math.min(list.length, index + 3); i++) {
            if (list[i].character) preload(list[i].character.src);
            if (list[i].background) preload(list[i].background);
        }
    }

    /* ───────── background (crossfade 2 layer) ───────── */
    function setBackground(url, instant) {
        if (!url || url === currentBg) return;
        currentBg = url;
        const next = bgFlip ? el.vnBgA : el.vnBgB, prev = bgFlip ? el.vnBgB : el.vnBgA;
        bgFlip = !bgFlip;
        next.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
        if (instant) { next.style.transition = 'none'; next.classList.add('on'); void next.offsetWidth; next.style.transition = ''; prev.style.transition = 'none'; prev.classList.remove('on'); void prev.offsetWidth; prev.style.transition = ''; }
        else { next.classList.add('on'); prev.classList.remove('on'); }
    }

    /* ───────── memuat episode ───────── */
    async function loadEpisode(snapshot) {
        const url = `data/chapter${chapter}/epsd${episode}.json`;
        let res;
        try { res = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' }); }
        catch (e) { return fail('Tidak bisa memuat episode. Periksa koneksi internetmu.'); }
        if (!res.ok) return fail('Episode tidak ditemukan (' + url + ').');
        try { data = await res.json(); }
        catch (e) { return fail('File episode rusak atau kosong (' + url + ').'); }
        if (!data.dialogs && !data.scenes) return fail('Episode ini belum punya dialog.');

        sceneKey = data.start || null;
        index = 0;
        if (snapshot) applySnapshot(snapshot);
        if (!dialogs().length) return fail('Scene "' + sceneKey + '" kosong.');

        preload(currentBg || data.background);
        preloadAhead();
        el.vnLoading.style.display = 'none';

        let needGate = false;
        try { needGate = !(await VNAudio.canAutoplay()); } catch (e) { needGate = true; }
        if (needGate) {
            el.vnStartTitle.textContent = data.subtitle ? `${data.title || ''} · ${data.subtitle}` : epLabel(episode);
            el.vnStart.hidden = false;
            await new Promise(resolve => {
                const go = () => { el.vnStart.hidden = true; VNAudio.unlock(); resolve(); };
                el.vnStart.addEventListener('click', go, { once: true });
                el.vnStart.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }, { once: true });
                el.vnStart.focus();
            });
        }
        begin(!!snapshot);
    }

    function applySnapshot(s) {
        const list = data.scenes ? data.scenes[s.scene] : data.dialogs;
        if (!list || !list.length) return;
        sceneKey = data.scenes ? s.scene : null;
        index = Math.max(0, Math.min(Number(s.index) || 0, list.length - 1));
        backlog = Array.isArray(s.backlog) ? s.backlog.slice() : [];
        if (s.flags) VNSave.replaceFlags(s.flags);
        VNSave.replaceStory(s.story || {});
        if (s.bg) { currentBg = null; setBackground(s.bg, true); }
        if (s.bgm !== undefined && s.bgm !== null) currentBgm = s.bgm;
    }

    function begin(resumed) {
        if (!currentBg) setBackground(data.background);
        const bgm = currentBgm || data.bgm;
        if (bgm) { currentBgm = bgm; VNAudio.playBgm(bgm); }
        VNAudio.preload();
        VNSave.setLastEpisode(episodeKey);

        if (!resumed && (data.title || data.subtitle)) {
            if (data.title) el.vnChapterTitle.textContent = data.title;
            if (data.subtitle) el.vnChapterSubtitle.textContent = data.subtitle;
            el.vnChapterCard.classList.add('play');
            cardPending = true;
            cardTimer = setTimeout(startDialog, CARD_MS);
        } else {
            setTimeout(startDialog, resumed ? 150 : 400);
        }
    }

    function startDialog() {
        if (started) return;
        cardPending = false; clearTimeout(cardTimer);
        el.vnChapterCard.style.display = 'none';
        started = true;
        hud.root.classList.add('show');
        el.vnDialogGroup.classList.add('show');
        skipTimer = setInterval(skipTick, 70);
        showStep(dialogs()[index]);
    }

    /* ───────── menampilkan satu baris ───────── */
    function clearCharClasses() {
        Array.from(el.vnDialogGroup.classList).filter(c => c.startsWith('vn-char-') || c === 'reverse')
            .forEach(c => el.vnDialogGroup.classList.remove(c));
        el.vnDialogGroup.style.removeProperty('--c');
    }

    function fallbackSrcs(src) {
        const m = src.match(/^(.*\/[^/]+?)-\(([^-)]+)-([^)]+)\)(\.\w+)$/);
        if (!m) return [];
        return ['Senyum', 'Muka Datar', 'Bertanya'].map(e => `${m[1]}-(${e}-${m[3]})${m[4]}`).filter(s => s !== src);
    }

    function setPortrait(src) {
        const cands = [src, ...fallbackSrcs(src)];
        let i = 0;
        el.vnPortraitImg.onerror = () => {
            i++;
            if (i < cands.length) el.vnPortraitImg.src = cands[i];
            else { el.vnPortraitImg.onerror = null; el.vnPortrait.style.display = 'none'; }
        };
        el.vnPortraitImg.src = cands[0];
    }

    function applyCharacter(character) {
        clearCharClasses();
        if (!character) {
            el.vnPortrait.style.display = 'none';
            el.vnBubble.classList.add('vn-narration-box');
            return;
        }
        el.vnBubble.classList.remove('vn-narration-box');
        el.vnPortrait.style.display = 'flex';
        // Warna karakter dibaca dari token --char-<key> di theme.css (karakter baru: cukup tambah token itu)
        if (character.key && /^[a-z0-9-]+$/.test(character.key)) {
            el.vnDialogGroup.classList.add('vn-char-' + character.key);
            el.vnDialogGroup.style.setProperty('--c', `var(--char-${character.key}, var(--bubble-border))`);
        }
        if (character.position === 'right') el.vnDialogGroup.classList.add('reverse');
        setPortrait(character.src);
    }

    function showStep(step) {
        if (!step) return finishEpisode(data.next || null);
        if (!VNStory.matches(step.condition, VNSave.getStory(), VNSave.getFlags())) return advance();
        clearTimeout(autoTimer); clearTimeout(choiceTimer);
        currentStep = step;
        const fast = skipActive() && canSkipHere();

        if (step.background) setBackground(step.background, fast);
        if (Object.prototype.hasOwnProperty.call(step, 'bgm')) { currentBgm = step.bgm || null; VNAudio.playBgm(step.bgm); }
        if (step.sfx && !fast) VNAudio.playSfx(step.sfx);
        preloadAhead();

        el.vnNext.classList.remove('show');
        el.vnChoices.style.display = 'none';
        el.vnChoices.classList.remove('show');
        if (step.speaker) { el.vnBubbleName.textContent = step.speaker; el.vnBubbleName.style.display = 'inline-block'; }
        else el.vnBubbleName.style.display = 'none';
        applyCharacter(step.character);
        el.vnBubbleText.classList.toggle('vn-action', !!step.action);

        const text = step.text || '';
        clearInterval(typingTimer);
        const ms = VNSettings.msPerChar();
        if (ms === 0 || fast || !text) {
            el.vnTypingText.textContent = text;
            el.vnCursor.style.display = 'none';
            typing = false;
            finishLine(step);
            return;
        }
        typing = true;
        el.vnTypingText.textContent = '';
        el.vnCursor.style.display = 'inline-block';
        const blip = VNSettings.get('typeBlip');
        let i = 0;
        typingTimer = setInterval(() => {
            i++;
            el.vnTypingText.textContent = text.slice(0, i);
            if (blip && i % 2 === 0 && /\S/.test(text[i - 1])) VNAudio.blip();
            if (i >= text.length) { clearInterval(typingTimer); typing = false; el.vnCursor.style.display = 'none'; finishLine(step); }
        }, ms);
    }

    // klik saat teks sedang diketik -> langsung tampil penuh
    function finishTyping() {
        if (!typing || !currentStep) return;
        clearInterval(typingTimer);
        el.vnTypingText.textContent = currentStep.text || '';
        el.vnCursor.style.display = 'none';
        typing = false;
        finishLine(currentStep);
    }

    function logKey() { return (sceneKey || '-') + ':' + index; }

    function finishLine(step) {
        VNSave.markRead(episodeKey, sceneKey, index);
        if (lastLoggedKey !== logKey()) {
            backlog.push({ speaker: step.speaker || '', text: step.text || '', action: !!step.action, key: (step.character && step.character.key) || '' });
            if (backlog.length > 200) backlog.shift();
            lastLoggedKey = logKey();
        }
        VNSave.autosave(makeSnapshot());

        if (step.choices && step.choices.length) {
            waitingChoice = true;
            if (skipOn) setSkip(false);
            choiceTimer = setTimeout(() => renderChoices(step.choices), skipActive() ? 250 : 900);
        } else {
            el.vnNext.classList.add('show');
            scheduleAuto(step);
        }
    }

    function scheduleAuto(step) {
        clearTimeout(autoTimer);
        if (!autoOn || paused || waitingChoice || typing) return;
        autoTimer = setTimeout(() => { if (autoOn && !paused && !waitingChoice && !typing && started) advance(); }, VNSettings.autoWait((step.text || '').length));
    }

    /* ───────── pilihan ───────── */
    function renderChoices(choices) {
        el.vnChoices.replaceChildren(...choices.map((c, i) => h('button', {
            class: 'vn-choice-btn', 'data-idx': i,
            onclick: (e) => { e.stopPropagation(); goToChoice(c); }
        }, c.label)));
        el.vnChoices.style.display = 'flex';
        void el.vnChoices.offsetWidth;
        el.vnChoices.classList.add('show');
        VNAudio.playSfx('ding');
    }

    function goToChoice(choice) {
        if (!waitingChoice || leaving) return;
        waitingChoice = false;
        VNAudio.playSfx('choice');
        el.vnChoices.classList.remove('show'); el.vnChoices.style.display = 'none';
        backlog.push({ choice: true, text: choice.label });

        VNSave.applyChoice(choice);
        let dest = choice.next;
        if (choice.condNext && choice.condNext.length) {
            const flags = VNSave.getFlags();
            const hit = choice.condNext.find(c => VNStory.matches(c, VNSave.getStory(), flags));
            if (hit) dest = hit.next;
        }
        if (dest && dest.startsWith('__scene:')) enterScene(dest.slice(8));
        else if (dest) finishEpisode(dest);
        else finishEpisode(data.next || null);
    }

    function enterScene(key) {
        if (!data.scenes || !data.scenes[key] || !data.scenes[key].length) {
            VNUI.toast('Scene "' + key + '" belum ada / kosong.');
            return finishEpisode(data.next || null);
        }
        sceneKey = key; index = 0;
        showStep(data.scenes[key][0]);
    }

    /* ───────── maju ───────── */
    function next() {
        if (!started) { if (cardPending) startDialog(); return; }
        if (paused || leaving || waitingChoice) return;
        if (typing) { finishTyping(); return; }
        advance();
    }

    function advance() {
        if (leaving) return;
        index++;
        const list = dialogs();
        if (index < list.length) return showStep(list[index]);

        const override = data.sceneNext && sceneKey ? data.sceneNext[sceneKey] : null;
        if (override === '__end') return finishEpisode(null);
        if (override && override.startsWith('__scene:')) return enterScene(override.slice(8));
        finishEpisode(override || data.next || null);
    }

    async function finishEpisode(nextKey) {
        if (leaving) return;
        leaving = true;
        clearInterval(typingTimer); clearTimeout(autoTimer); clearTimeout(choiceTimer); clearInterval(skipTimer);
        VNSave.markComplete(episodeKey);
        let destination = VNStory.target(chapter, nextKey);
        if (destination && !VNDev.isSession) {
            try {
                if (!(await VNDev.published(destination.chapter, destination.episode))) destination = null;
            } catch { destination = null; }
        }
        if (destination) { VNSave.setLastEpisode(destination.key); VNSave.clearAutosave(); }
        else { VNSave.setLastEpisode(null); VNSave.clearAutosave(); }
        VNSave.flush();
        VNAudio.remember();
        el.vnFade.classList.add('active');
        setTimeout(() => {
            const params = destination && new URLSearchParams({ chapter: destination.chapter, episode: destination.episode });
            if (params && VNDev.isSession) params.set('dev', '1');
            window.location.href = destination ? 'play.html?' + params : VNDev.isSession ? 'dev.html' : 'index.html';
        }, 700);
    }

    /* ───────── snapshot / simpan ───────── */
    function makeSnapshot() {
        if (!data || !currentStep) return null;
        const bl = lastLoggedKey === logKey() ? backlog.slice(0, -1) : backlog.slice();
        return {
            chapter, episode, episodeTitle: epLabel(episode), scene: sceneKey, index,
            flags: VNSave.getFlags(), story: VNSave.getStory(), backlog: bl, bg: currentBg, bgm: currentBgm,
            preview: currentStep.text || '', speaker: currentStep.speaker || ''
        };
    }

    /* ───────── auto / skip ───────── */
    function setAuto(on, silent) {
        autoOn = on;
        hud.auto.classList.toggle('on', on);
        hud.auto.setAttribute('aria-pressed', on);
        if (on) { setSkip(false, true); if (started && !typing && !waitingChoice && currentStep && !(currentStep.choices && currentStep.choices.length)) scheduleAuto(currentStep); }
        else clearTimeout(autoTimer);
        if (!silent) VNUI.toast(on ? 'Auto-play aktif' : 'Auto-play mati', 1200);
    }

    function setSkip(on, silent) {
        skipOn = on;
        hud.skip.classList.toggle('on', on);
        hud.skip.setAttribute('aria-pressed', on);
        document.body.classList.toggle('vn-skipping', on);
        if (on) setAuto(false, true);
        if (!silent) VNUI.toast(on ? 'Skip aktif (berhenti di teks yang belum dibaca)' : 'Skip mati', 1400);
    }

    function skipTick() {
        if (!started || paused || leaving || waitingChoice || !skipActive()) return;
        if (!canSkipHere()) {
            if (skipOn) { setSkip(false, true); VNUI.toast('Skip berhenti: teks ini belum pernah dibaca', 1800); }
            return;
        }
        if (typing) finishTyping(); else advance();
    }

    /* ───────── jeda (modal terbuka) ───────── */
    function setPaused(p) {
        paused = p;
        if (!p && started && !typing && !waitingChoice && currentStep) scheduleAuto(currentStep);
        if (p) clearTimeout(autoTimer);
    }

    /* ───────── menu jeda & HUD ───────── */
    function goMenu() {
        if (leaving) return;
        leaving = true; clearInterval(skipTimer);
        VNSave.flush(); VNAudio.remember();
        el.vnFade.classList.add('active');
        setTimeout(() => { window.location.href = VNDev.isSession ? 'dev.html' : 'index.html'; }, 600);
    }

    function openPause() {
        if (!started || leaving || VNUI.isModalOpen()) return;
        const act = (fn) => () => { m.close(); setTimeout(fn, 0); };
        const item = (ic, label, fn) => h('button', { class: 'btn', onclick: act(fn) }, h('span', { html: icon(ic) }), label);
        const m = VNUI.openModal({
            title: 'Jeda',
            body: h('div', { class: 'pause-list' },
                item('play', 'Lanjutkan', () => {}),
                item('save', 'Simpan Game', openSave),
                item('folder', 'Muat Game', openLoad),
                item('log', 'Riwayat Dialog', openLog),
                item('sliders', 'Pengaturan', () => VNUI.openSettings({ shared: true })),
                item('home', VNDev.isSession ? 'Kembali ke Alat Pengembangan' : 'Kembali ke Menu Utama', goMenu))
        });
    }
    const openSave = () => VNUI.openSlots({ mode: 'save', getSnapshot: makeSnapshot });
    const openLoad = () => VNUI.openSlots({ mode: 'load', onLoad: (slot) => {
        leaving = true; VNSave.flush(); VNAudio.remember();
        el.vnFade.classList.add('active');
        const snap = VNSave.getSlot(slot);
        setTimeout(() => {
            const params = new URLSearchParams({ chapter: snap.chapter, episode: snap.episode, load: slot });
            if (VNDev.isSession) params.set('dev', '1');
            window.location.href = 'play.html?' + params;
        }, 600);
    } });
    const openLog = () => VNUI.openBacklog(backlog);

    function buildHud() {
        const btn = (ic, label, title, fn, extra) => {
            const b = h('button', { class: 'hud-btn', title, 'aria-label': title, onclick: (e) => { e.stopPropagation(); fn(); }, ...(extra || {}) },
                h('span', { html: icon(ic) }), h('span', { class: 'lbl' }, label));
            return b;
        };
        hud.auto = btn('play', 'Auto', 'Auto-play (A)', () => setAuto(!autoOn), { 'aria-pressed': 'false' });
        hud.skip = btn('ff', 'Skip', 'Skip teks yang sudah dibaca (S / tahan Ctrl)', () => setSkip(!skipOn), { 'aria-pressed': 'false' });
        hud.log = btn('log', 'Log', 'Riwayat dialog (L)', openLog);
        hud.save = btn('save', 'Simpan', 'Simpan game', openSave);
        hud.menu = btn('menu', 'Menu', 'Menu jeda (Esc)', openPause);
        const phone = h('button', { class: 'phone-trigger', title: 'Buka ponsel', 'aria-label': 'Buka ponsel', onclick: openPhone, html: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 5h4M11 19h2"/></svg>' });
        hud.root = h('div', { class: 'vn-hud', role: 'toolbar', 'aria-label': 'Kontrol permainan' }, phone);
        document.body.append(hud.root);
    }

    function openPhone() {
        if (!started || leaving || VNUI.isModalOpen()) return;
        const characters = [
            { id: 'yoga', name: 'Yoga', image: 'src/images/characters/Yoga/Yoga-(Senyum-SeragamSekolah).png' },
            { id: 'zafira', name: 'Zafira', image: 'src/images/characters/Zafira/Zafira-(Senyum-SeragamSekolah).png' },
            { id: 'keysha', name: 'Keysha', image: 'src/images/characters/Keysha/Keysha-(Senyum-SeragamSekolah).png' },
            { id: 'siska', name: 'Siska', image: 'src/images/characters/Siska(Guru-TU)/Siska-(Senyum-SeragamGuru).png' },
            { id: 'rizki', name: 'Rizki', image: 'src/images/characters/Rizki(Guru-BI)/Rizki-(Senyum-SeragamGuru).png' }
        ];
        const body = h('div');
        const modal = VNUI.openModal({ title: 'Ponsel Sandhi', body });
        modal.root.classList.add('phone-modal');
        modal.root.querySelector('.modal').prepend(h('div', { class: 'phone-status', 'aria-hidden': 'true' }, h('span', null, '● ● ●'), h('span', null, '▰')));
        modal.root.querySelector('.modal').append(h('div', { class: 'phone-home-indicator', 'aria-hidden': 'true' }));
        const action = fn => () => { modal.close(); setTimeout(fn, 0); };
        function app(symbol, label, fn) {
            const icons = {
                Kontak: '<circle cx="9" cy="8" r="3"/><path d="M3 19c0-4 2-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6m2 3c2 1 3 3 3 5"/>',
                Hubungan: '<path d="M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.4a5.5 5.5 0 0 0 0-7.8z"/>',
                Simpan: '<path d="M4 3h13l3 3v15H4zM7 3v6h9V3M7 21v-8h10v8"/>',
                Muat: '<path d="M3 6h7l2 2h9v11H3z"/>',
                Riwayat: '<path d="M4 6h2m3 0h11M4 12h2m3 0h11M4 18h2m3 0h11"/>',
                Pengaturan: '<circle cx="12" cy="12" r="3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/><circle cx="12" cy="12" r="8"/>',
                Auto: '<path d="m8 4 12 8-12 8z"/>',
                Skip: '<path d="m4 5 9 7-9 7zm9 0 8 7-8 7z"/>',
                Sembunyikan: '<path d="M3 3l18 18M10 10a3 3 0 0 0 4 4M5 6C3 8 2 10 2 12c2 4 6 6 10 6 2 0 4-.5 5-1m2-2c1-1 2-2 3-3-2-4-6-6-10-6-1 0-2 0-3 .3"/>',
                'Menu utama': '<path d="m3 11 9-8 9 8v9h-6v-6H9v6H3z"/>'
            };
            const baseLabel = label.startsWith('Auto') ? 'Auto' : label.startsWith('Skip') ? 'Skip' : label;
            const graphic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[baseLabel] + '</svg>';
            return h('button', { class: 'phone-app', onclick: fn }, h('span', { class: 'phone-app-icon', html: graphic }), h('span', null, label));
        }
        function showCharacters(relationships) {
            body.replaceChildren();
            body.append(h('button', { class: 'btn btn-sm', onclick: home }, '← Kembali'));
            body.append(h('h3', null, relationships ? 'Hubungan' : 'Kontak'));
            const known = characters.filter(c => VNSave.getFlag('met_' + c.id));
            if (!known.length) body.append(h('p', { class: 'phone-copy' }, 'Belum ada karakter yang dikenal dalam perjalanan ini.'));
            known.forEach(c => {
                const points = VNStory.score(VNSave.getStory(), c.id);
                const status = points < -10 ? 'Renggang' : points < 10 ? 'Kenalan' : points < 25 ? 'Mulai akrab' : points < 50 ? 'Teman' : 'Dekat';
                const img = h('img', { src: c.image, alt: '' });
                img.onerror = () => { img.style.display = 'none'; };
                body.append(h('div', { class: 'phone-character' }, img,
                    h('div', null, h('strong', null, c.name), h('small', null, relationships ? status : 'Sudah dikenal'))));
            });
        }
        function hideUi() {
            document.body.classList.add('vn-ui-hidden');
            const restore = h('button', { class: 'vn-restore', onclick: () => {
                document.body.classList.remove('vn-ui-hidden'); restore.remove(); setPaused(false);
            } }, 'Tampilkan dialog');
            document.body.append(restore);
            setPaused(true);
        }
        function home() {
            const help = h('details', { class: 'phone-help' },
                h('summary', null, 'Petunjuk aplikasi'),
                h('p', null, 'Kontak dan Hubungan menampilkan karakter yang dikenal serta kedekatanmu. Simpan dan Muat mengatur progres, Riwayat membaca ulang dialog, dan Pengaturan mengatur suara serta teks.'),
                h('p', null, 'Auto melanjutkan dialog secara otomatis. Skip melewati teks yang sudah dibaca. Sembunyikan menutup tampilan dialog sementara. Menu utama kembali ke lobby.'));
            body.replaceChildren(
                h('p', { class: 'phone-copy' }, 'Pilih aplikasi untuk melanjutkan atau buka petunjuk di bawah.'),
                help,
                h('div', { class: 'phone-grid' },
                    app('👥', 'Kontak', () => showCharacters(false)),
                    app('♡', 'Hubungan', () => showCharacters(true)),
                    app('💾', 'Simpan', action(openSave)),
                    app('📂', 'Muat', action(openLoad)),
                    app('☰', 'Riwayat', action(openLog)),
                    app('⚙', 'Pengaturan', action(() => VNUI.openSettings({ shared: true }))),
                    app('▶', autoOn ? 'Auto aktif' : 'Auto', action(() => setAuto(!autoOn))),
                    app('⏩', skipOn ? 'Skip aktif' : 'Skip', action(() => setSkip(!skipOn))),
                    app('◉', 'Sembunyikan', action(hideUi)),
                    app('⌂', 'Menu utama', action(goMenu))
                ));
        }
        home();
    }

    /* ───────── input ───────── */
    function bindInput() {
        document.body.addEventListener('click', (e) => {
            if (e.target.closest('.vn-hud, .modal-backdrop, .vn-choice-btn, .vn-start, .vn-error, .toast')) return;
            next();
        });
        document.addEventListener('pointerdown', () => VNAudio.unlock(), { once: true });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Control') ctrlHeld = true;
            if (VNUI.isModalOpen() || e.repeat) return;       // Esc saat modal ditangani ui.js
            const inControl = e.target.closest && e.target.closest('button, input, a, select');
            if ((e.code === 'Space' || e.key === 'Enter') && !inControl) { e.preventDefault(); next(); return; }
            if (e.key === 'Escape') { openPause(); return; }
            if (!started) return;
            const k = e.key.toLowerCase();
            if (k === 'a') setAuto(!autoOn);
            else if (k === 's') setSkip(!skipOn);
            else if (k === 'l') openLog();
            else if (/^[1-9]$/.test(k) && waitingChoice) {
                const b = el.vnChoices.querySelectorAll('.vn-choice-btn')[Number(k) - 1];
                if (b) b.click();
            }
        });
        document.addEventListener('keyup', (e) => { if (e.key === 'Control') ctrlHeld = false; });
        window.addEventListener('blur', () => { ctrlHeld = false; });
        VNUI.onModalChange(setPaused);
    }

    /* ───────── init ───────── */
    async function init(ch, ep, opts = {}) {
        cacheEls();
        if (!SAFE_ID.test(ch) || !SAFE_ID.test(ep)) return fail('Alamat episode tidak valid.');
        chapter = ch; episode = ep; episodeKey = VNStory.episodeKey(ch, ep);
        if (VNDev.isSession && !(await VNDev.enabled())) return fail('Mode pengembangan tidak aktif.');
        let snapshot = null;
        if (opts.load) {
            const s = VNSave.getSlot(opts.load);
            if (s && String(s.episode) === String(ep) && String(s.chapter) === String(ch)) snapshot = s;
        }
        if (!VNDev.isSession) {
            try {
                const chapters = await VNDev.manifest();
                if (!VNDev.canEnter(chapters, ch, ep, VNSave.getLastEpisode(), snapshot, key => VNSave.isComplete(key)))
                    return fail('Episode ini belum terbuka. Lanjutkan cerita dari menu utama.');
            } catch { return fail('Daftar cerita gagal dimuat. Coba lagi.'); }
        }
        buildHud(); bindInput();
        if (!VNDev.isSession) VNAuth.ready();
        await loadEpisode(snapshot);
    }

    return { init };
})();
