/* =========================================================
   VNAuth — login/daftar (email+password) & Google, cek sesi
   ========================================================= */
const VNAuth = (() => {
    let currentUser = null;
    let readyPromise = null;

    const NET_ERR = 'Tidak bisa menghubungi server. Pastikan PHP berjalan dan cek Console browser (F12) untuk detail error.';

    async function post(path, body) {
        const res = await fetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(body || {})
        });
        let data = null;
        try { data = await res.json(); } catch (e) { /* bukan JSON */ }
        if (!data) return { ok: false, error: 'Respons server tidak valid (HTTP ' + res.status + '). Cek apakah PHP & pdo_sqlite aktif.' };
        return data;
    }

    async function refreshSession() {
        try {
            const res = await fetch('api/me.php', { credentials: 'same-origin' });
            const data = res.ok ? await res.json() : null;
            currentUser = (data && data.user) || null;
        } catch (e) { currentUser = null; }
        return currentUser;
    }

    // Promise sekali jalan — dipakai play.html & menu supaya tidak cek sesi berulang
    function ready() {
        if (!readyPromise) readyPromise = refreshSession();
        return readyPromise;
    }

    const isLoggedIn = () => !!currentUser;
    const getUser = () => currentUser;

    async function registerWithEmail(email, password, name) {
        try {
            const data = await post('api/auth-email.php', { action: 'register', email, password, name });
            if (data.ok) currentUser = data.user;
            return data;
        } catch (e) { console.error('Register error:', e); return { ok: false, error: NET_ERR }; }
    }

    async function loginWithEmail(email, password) {
        try {
            const data = await post('api/auth-email.php', { action: 'login', email, password });
            if (data.ok) currentUser = data.user;
            return data;
        } catch (e) { console.error('Login error:', e); return { ok: false, error: NET_ERR }; }
    }

    async function logout() {
        try { await VNSave.push(); } catch (e) { /* tetap lanjut logout */ }
        try { await post('api/logout.php'); } catch (e) { /* abaikan */ }
        currentUser = null;
        VNSave.clearLocal();
        try { localStorage.removeItem('vn_guest'); } catch (e) { /* abaikan */ }
    }

    async function getGoogleClientId() {
        try {
            const res = await fetch('api/client-config.php', { credentials: 'same-origin' });
            const data = await res.json();
            return data.googleClientId || null;
        } catch (e) { return null; }
    }

    // Dipanggil Google Identity Services setelah pemain memilih akun
    async function handleGoogleCredential(response) {
        try {
            const data = await post('api/auth-google.php', { credential: response.credential });
            if (data.ok) { currentUser = data.user; window.location.reload(); }
            else if (typeof VNUI !== 'undefined') VNUI.toast('Login Google gagal: ' + (data.error || 'unknown error'));
            else alert('Login Google gagal: ' + (data.error || 'unknown error'));
        } catch (e) {
            if (typeof VNUI !== 'undefined') VNUI.toast(NET_ERR); else alert(NET_ERR);
        }
    }
    window.handleGoogleCredential = handleGoogleCredential;

    return { ready, refreshSession, isLoggedIn, getUser, registerWithEmail, loginWithEmail, logout, getGoogleClientId };
})();
