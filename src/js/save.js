/* =========================================================
   VNSave — progress, flag pilihan, teks yang sudah dibaca,
   autosave + 3 slot simpan manual.
   Disimpan di localStorage; kalau login, disinkronkan ke server
   (api/get-progress.php & api/save-progress.php) dengan aturan merge
   supaya main di beberapa perangkat tidak saling menimpa.
   ========================================================= */
const VNSave = (() => {
    const devSession = typeof VNDev !== 'undefined' && VNDev.isSession;
    const storage = devSession ? sessionStorage : localStorage;
    const KEY = devSession ? VNDev.storageKey : 'vn_data_v2';
    const OLD_KEY = devSession ? 'vn_dev_legacy' : 'vn_progress';
    const MANUAL_SLOTS = ['s1', 's2', 's3'];
    const MAX_BACKLOG_SAVED = 30;
    const MAX_TEXT = 300;

    let state = load();
    let persistTimer = null;
    let syncTimer = null;
    let syncStatus = 'guest';              // guest | idle | syncing | ok | error
    let lastSyncedAt = null;
    const syncListeners = new Set();
    const readSets = new Map();            // epKey -> Set("scene:idx")

    /* ───────── storage ───────── */
    function emptyState() {
        return { v: 2, completed: [], flags: {}, story: { decisions: [] }, read: {}, saves: {}, lastEpisode: null, updatedAt: null, owner: null };
    }

    function load() {
        try {
            const raw = storage.getItem(KEY);
            if (raw) return Object.assign(emptyState(), JSON.parse(raw));
            const old = JSON.parse(storage.getItem(OLD_KEY) || 'null');
            if (old) {
                const s = emptyState();
                s.completed = Array.isArray(old.completed) ? old.completed : [];
                s.flags = old.flags || {};
                s.lastEpisode = old.lastEpisode || null;
                s.updatedAt = old.updatedAt || null;
                return s;
            }
        } catch (e) { /* data rusak -> mulai baru */ }
        return emptyState();
    }

    function persistNow() {
        clearTimeout(persistTimer); persistTimer = null;
        try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Gagal menyimpan lokal:', e); }
    }

    function touch() {
        state.updatedAt = new Date().toISOString();
        if (!persistTimer) persistTimer = setTimeout(persistNow, 400);
        queueSync();
    }

    function flush() { persistNow(); }
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

    /* ───────── progress ───────── */
    function read() { return state; }

    function markComplete(episodeKey) {
        if (episodeKey && !state.completed.includes(episodeKey)) state.completed.push(episodeKey);
        touch();
    }
    function isComplete(episodeKey) { return state.completed.includes(episodeKey); }
    function setLastEpisode(key) { state.lastEpisode = key; touch(); }
    function getLastEpisode() { return state.lastEpisode; }

    /* ───────── flag pilihan ───────── */
    function setFlag(key, value) { state.flags[key] = value; touch(); }
    function getFlag(key) { return state.flags[key]; }
    function getFlags() { return Object.assign({}, state.flags); }
    function replaceFlags(obj) { state.flags = Object.assign({}, obj || {}); touch(); }

    function getStory() { return VNStory.normalize(state.story); }
    function replaceStory(story) { state.story = VNStory.normalize(story); touch(); }
    function applyChoice(choice) {
        state.story = VNStory.choose(state.story, choice);
        if (choice.flag) Object.entries(choice.flag).forEach(([key, value]) => { state.flags[key] = value; });
        touch();
    }

    /* ───────── teks sudah dibaca (untuk skip) ───────── */
    function setFor(epKey) {
        if (!readSets.has(epKey)) readSets.set(epKey, new Set(state.read[epKey] || []));
        return readSets.get(epKey);
    }
    function markRead(epKey, scene, idx) {
        const set = setFor(epKey), k = (scene || '-') + ':' + idx;
        if (set.has(k)) return;
        set.add(k);
        state.read[epKey] = Array.from(set);
        touch();
    }
    function isRead(epKey, scene, idx) { return setFor(epKey).has((scene || '-') + ':' + idx); }

    /* ───────── save slot ───────── */
    function clean(snap) {
        const s = Object.assign({}, snap);
        s.backlog = (s.backlog || []).slice(-MAX_BACKLOG_SAVED).map(b => ({
            speaker: b.speaker || '', text: String(b.text || '').slice(0, MAX_TEXT),
            action: !!b.action, choice: !!b.choice, key: b.key || ''
        }));
        s.preview = String(s.preview || '').slice(0, 140);
        s.savedAt = new Date().toISOString();
        return s;
    }
    function autosave(snap) { state.saves.auto = clean(snap); touch(); }
    function clearAutosave() { delete state.saves.auto; touch(); }
    function saveSlot(slot, snap) {
        if (!MANUAL_SLOTS.includes(slot)) return false;
        state.saves[slot] = clean(snap); touch(); persistNow(); return true;
    }
    function getSlot(slot) { return state.saves[slot] || null; }
    function deleteSlot(slot) { delete state.saves[slot]; touch(); persistNow(); }
    function listSlots() {
        return ['auto', ...MANUAL_SLOTS].map(id => ({ id, label: id === 'auto' ? 'Autosave' : 'Slot ' + id.slice(1), data: state.saves[id] || null }));
    }
    // titik "Lanjutkan": autosave terbaru; kalau tak ada, awal episode terakhir
    function getContinue() {
        if (state.saves.auto) return { type: 'save', slot: 'auto', data: state.saves.auto };
        if (state.lastEpisode) {
            const position = VNStory.parseEpisodeKey(state.lastEpisode);
            if (position) return { type: 'episode', ...position };
        }
        return null;
    }

    /* ───────── sinkronisasi ke server ───────── */
    function setSync(status) {
        syncStatus = status;
        if (status === 'ok') lastSyncedAt = new Date();
        syncListeners.forEach(fn => { try { fn(status, lastSyncedAt); } catch (e) { console.error(e); } });
    }
    function onSync(fn) { syncListeners.add(fn); fn(syncStatus, lastSyncedAt); return () => syncListeners.delete(fn); }
    function getSyncStatus() { return syncStatus; }
    function loggedIn() { return !devSession && (typeof VNAuth !== 'undefined' && VNAuth.isLoggedIn()); }

    function exportData() {
        const { owner, ...rest } = state;      // 'owner' hanya untuk lokal
        return rest;
    }

    function mergeStates(a, b) {            // a = lokal, b = server
        const ta = Date.parse(a.updatedAt || 0) || 0, tb = Date.parse(b.updatedAt || 0) || 0;
        const newer = ta >= tb ? a : b, older = ta >= tb ? b : a;
        const out = emptyState();
        out.completed = Array.from(new Set([...(a.completed || []), ...(b.completed || [])]));
        out.flags = Object.assign({}, older.flags || {}, newer.flags || {});
        out.story = VNStory.normalize(newer.story || older.story);
        const eps = new Set([...Object.keys(a.read || {}), ...Object.keys(b.read || {})]);
        eps.forEach(ep => { out.read[ep] = Array.from(new Set([...(a.read?.[ep] || []), ...(b.read?.[ep] || [])])); });
        ['auto', ...MANUAL_SLOTS].forEach(id => {
            const sa = a.saves?.[id], sb = b.saves?.[id];
            const pick = !sa ? sb : !sb ? sa : (Date.parse(sa.savedAt) >= Date.parse(sb.savedAt) ? sa : sb);
            if (pick) out.saves[id] = pick;
        });
        out.lastEpisode = newer.lastEpisode || older.lastEpisode || null;
        out.updatedAt = ta >= tb ? a.updatedAt : b.updatedAt;
        return out;
    }

    async function api(path, body) {
        const res = await fetch(path, {
            method: body ? 'POST' : 'GET',
            headers: body ? { 'Content-Type': 'application/json' } : undefined,
            credentials: 'same-origin',
            body: body ? JSON.stringify(body) : undefined
        });
        let data = null;
        try { data = await res.json(); } catch (e) { /* bukan JSON */ }
        if (!res.ok || !data || data.ok === false) throw new Error((data && data.error) || 'HTTP ' + res.status);
        return data;
    }

    function queueSync() {
        if (!loggedIn()) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(push, 2500);
    }

    async function push() {
        if (!loggedIn()) return;
        clearTimeout(syncTimer);
        persistNow();
        setSync('syncing');
        try {
            await api('api/save-progress.php', { data: exportData() });
            setSync('ok');
        } catch (e) {
            console.warn('Sinkron gagal:', e);
            setSync('error');
        }
    }

    // Ambil data server, gabung dengan lokal, simpan, lalu kirim balik hasilnya
    async function pull() {
        if (!loggedIn()) { setSync('guest'); return false; }
        const user = VNAuth.getUser();
        setSync('syncing');
        try {
            // data lokal milik akun lain di perangkat ini? jangan digabung.
            if (state.owner && state.owner !== user.id) { state = emptyState(); readSets.clear(); }
            const res = await api('api/get-progress.php');
            const remote = res.data;
            state = remote ? Object.assign(emptyState(), mergeStates(state, remote)) : state;
            state.owner = user.id;
            readSets.clear();
            persistNow();
            await api('api/save-progress.php', { data: exportData() });
            setSync('ok');
            return true;
        } catch (e) {
            console.warn('Gagal tarik data server:', e);
            setSync('error');
            return false;
        }
    }

    window.addEventListener('online', () => { if (loggedIn() && syncStatus === 'error') push(); });

    // Dipanggil saat logout: data lokal dihapus supaya tidak bocor ke akun/orang lain di perangkat ini
    function clearLocal() {
        state = emptyState(); readSets.clear();
        try { storage.removeItem(KEY); storage.removeItem(OLD_KEY); } catch (e) { /* abaikan */ }
        setSync('guest');
    }
    function reset() { clearLocal(); }

    return {
        read, markComplete, isComplete, setLastEpisode, getLastEpisode,
        setFlag, getFlag, getFlags, replaceFlags, getStory, replaceStory, applyChoice,
        markRead, isRead,
        autosave, clearAutosave, saveSlot, getSlot, deleteSlot, listSlots, getContinue,
        pull, push, queueSync, onSync, getSyncStatus, flush, clearLocal, reset,
        MANUAL_SLOTS
    };
})();
