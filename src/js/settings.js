/* =========================================================
   VNSettings — pengaturan pemain (disimpan di localStorage)
   ========================================================= */
const VNSettings = (() => {
    const KEY = 'vn_settings_v1';

    // textSpeed: indeks 0..4 -> ms per karakter
    const SPEEDS = [80, 55, 35, 15, 0];
    const SPEED_LABELS = ['Lambat', 'Agak Lambat', 'Normal', 'Cepat', 'Instan'];

    const DEFAULTS = {
        textSpeed: 2,        // Normal
        autoSpeed: 2,        // 0..4 -> jeda auto-play (makin besar makin cepat)
        skipUnread: false,   // izinkan skip teks yang belum pernah dibaca
        typeBlip: false,     // bunyi "tik" saat teks diketik
        textSize: 1,         // 0.9 / 1 / 1.15
        volMaster: 0.8,
        volBgm: 0.6,
        volSfx: 0.8,
        muted: false
    };

    let data = load();
    const listeners = new Set();

    function load() {
        try {
            const s = JSON.parse(localStorage.getItem(KEY));
            return Object.assign({}, DEFAULTS, s || {});
        } catch (e) { return Object.assign({}, DEFAULTS); }
    }

    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage penuh/diblok */ }
    }

    function get(key) { return key ? data[key] : Object.assign({}, data); }

    function set(key, value) {
        data[key] = value;
        save();
        applyCss();
        listeners.forEach(fn => { try { fn(key, value, data); } catch (e) { console.error(e); } });
    }

    function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

    function msPerChar() { return SPEEDS[data.textSpeed] ?? 35; }

    // jeda dasar auto-play (ms) + tambahan per karakter
    function autoWait(textLength) {
        const base = [3000, 2200, 1600, 1100, 700][data.autoSpeed] ?? 1600;
        return base + Math.min(textLength, 200) * 22;
    }

    function applyCss() {
        document.documentElement.style.setProperty('--text-scale', String(data.textSize));
    }

    function reset() { data = Object.assign({}, DEFAULTS); save(); applyCss(); listeners.forEach(fn => fn('*', null, data)); }

    applyCss();
    return { get, set, onChange, reset, msPerChar, autoWait, SPEED_LABELS, DEFAULTS };
})();
