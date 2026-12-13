/* =========================================================
   VNSave — urus progress pemain
   Sekarang pakai localStorage. Kalau nanti sistem akun (email
   /Google) jadi dipakai, tinggal isi fungsi syncToServer() di
   bawah supaya progress juga terkirim ke api/save-progress.php
   ========================================================= */

const VNSave = (() => {
    const KEY = 'vn_progress';

    function read() {
        try {
            return JSON.parse(localStorage.getItem(KEY)) || { completed: [], lastEpisode: null, flags: {} };
        } catch (e) {
            return { completed: [], lastEpisode: null, flags: {} };
        }
    }

    function write(data) {
        localStorage.setItem(KEY, JSON.stringify(data));
        syncToServer(data);
    }

    function markComplete(episodeKey) {
        const data = read();
        if (!data.completed.includes(episodeKey)) data.completed.push(episodeKey);
        data.lastEpisode = episodeKey;
        data.updatedAt = new Date().toISOString();
        write(data);
    }

    // Simpan "keputusan" pemain (misal: rute cewek/cowok di episode 3) supaya
    // episode lain nanti bisa baca dan menyesuaikan cerita.
    // Contoh: VNSave.setFlag('route', 'cowok')
    function setFlag(key, value) {
        const data = read();
        data.flags = data.flags || {};
        data.flags[key] = value;
        write(data);
    }

    function getFlag(key) {
        const data = read();
        return (data.flags || {})[key];
    }

    function getFlags() {
        const data = read();
        return data.flags || {};
    }

    function getLastEpisode() {
        return read().lastEpisode;
    }

    function reset() {
        localStorage.removeItem(KEY);
    }

    // Placeholder: kirim progress ke server kalau user sedang login.
    // Diamkan (no-op) kalau belum ada sesi/akun aktif.
    async function syncToServer(data) {
        if (!window.VNAuth || !VNAuth.isLoggedIn()) return;
        try {
            await fetch('api/save-progress.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(data)
            });
        } catch (e) {
            console.warn('Gagal sync progress ke server:', e);
        }
    }

    return { markComplete, getLastEpisode, reset, read, setFlag, getFlag, getFlags };
})();
