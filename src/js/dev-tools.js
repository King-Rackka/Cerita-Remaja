(() => {
    const $ = id => document.getElementById(id);
    let chapters = [];
    const empty = () => ({ v: 2, completed: [], flags: {}, story: { decisions: [] }, read: {}, saves: {}, lastEpisode: null, updatedAt: null });
    function read(storage, key) {
        try { return JSON.parse(storage.getItem(key) || 'null') || empty(); }
        catch { return empty(); }
    }
    function base() {
        if ($('devBase').value === 'player') return read(localStorage, 'vn_data_v2');
        if ($('devBase').value === 'test') return read(sessionStorage, VNDev.storageKey);
        return empty();
    }
    function preview() {
        const data = base(), scores = {};
        VNStory.normalize(data.story).decisions.forEach(d => Object.keys(d.relationships).forEach(id => {
            scores[id] = VNStory.score(data.story, id);
        }));
        $('devPreview').textContent = JSON.stringify({ relationships: scores, flags: data.flags || {}, decisions: data.story?.decisions || [] }, null, 2);
    }
    function option(select, value, label) {
        const el = document.createElement('option');
        el.value = value; el.textContent = label; select.append(el);
    }
    function episodes() {
        const select = $('devEpisode');
        select.replaceChildren();
        const ch = chapters.find(c => String(c.id) === $('devChapter').value);
        (ch?.episodes || []).forEach(ep => option(select, ep.id, ep.title + (ep.status ? ' · ' + ep.status : '')));
        $('devForm').querySelector('[type=submit]').disabled = !select.value;
    }
    function objectInput(id) {
        const value = JSON.parse($(id).value || '{}');
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Masukkan objek JSON yang valid.');
        return value;
    }
    async function init() {
        if (!(await VNDev.enabled())) {
            $('devStatus').textContent = 'Mode pengembangan tidak aktif.';
            return;
        }
        chapters = await VNDev.manifest();
        chapters.filter(ch => ch.episodes?.length).forEach(ch => option($('devChapter'), ch.id, ch.title));
        episodes();
        preview();
        $('devStatus').textContent = 'Pilih episode dan kondisi awal untuk pengujian.';
        $('devForm').hidden = false;
        $('devChapter').addEventListener('change', episodes);
        $('devBase').addEventListener('change', preview);
        $('devReset').addEventListener('click', () => {
            sessionStorage.removeItem(VNDev.storageKey);
            $('devError').textContent = 'Progres uji di tab ini sudah dihapus.';
            preview();
        });
        $('devForm').addEventListener('submit', event => {
            event.preventDefault();
            try {
                const relationships = objectInput('devRelationships'), flags = objectInput('devFlags');
                const id = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
                if (Object.entries(relationships).some(([k, v]) => !id.test(k) || !Number.isInteger(v) || Math.abs(v) > 100)
                    || Object.keys(relationships).length > 32) throw new Error('Hubungan harus berupa ID dan bilangan bulat -100 sampai 100.');
                if (Object.entries(flags).some(([k, v]) => !/^[A-Za-z0-9_.-]{1,40}$/.test(k)
                    || !['string', 'number', 'boolean'].includes(typeof v) && v !== null))
                    throw new Error('Flag harus berupa nilai sederhana.');
                const data = { ...empty(), ...base(), owner: null };
                data.story = VNStory.normalize(data.story);
                if (Object.keys(relationships).length) {
                    data.story.decisions = data.story.decisions.filter(d => d.id !== 'dev_seed');
                    data.story = VNStory.choose(data.story, { decisionId: 'dev_seed', optionId: 'manual', relationships });
                }
                data.flags = { ...data.flags, ...flags };
                data.saves = { ...(data.saves || {}) };
                delete data.saves.auto;
                const chapter = $('devChapter').value, episode = $('devEpisode').value;
                if (!chapter || !episode) throw new Error('Pilih chapter dan episode.');
                data.lastEpisode = VNStory.episodeKey(chapter, episode);
                data.updatedAt = new Date().toISOString();
                sessionStorage.setItem(VNDev.storageKey, JSON.stringify(data));
                location.href = 'play.html?' + new URLSearchParams({ chapter, episode, dev: '1' });
            } catch (error) { $('devError').textContent = error.message; }
        });
    }
    init().catch(() => { $('devStatus').textContent = 'Alat pengembangan gagal dimuat.'; });
})();
