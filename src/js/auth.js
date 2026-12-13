/* =========================================================
   VNAuth — login/register (email+password) & Google login
   ========================================================= */

const VNAuth = (() => {
    let currentUser = null;

    async function refreshSession() {
        try {
            const res = await fetch('api/me.php', { credentials: 'include' });
            if (res.ok) {
                const data = await res.json();
                currentUser = data.user || null;
            } else {
                currentUser = null;
            }
        } catch (e) {
            currentUser = null;
        }
        return currentUser;
    }

    function isLoggedIn() {
        return !!currentUser;
    }

    function getUser() {
        return currentUser;
    }

    async function registerWithEmail(email, password, name) {
        try {
            const res = await fetch('api/auth-email.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ action: 'register', email, password, name })
            });
            const data = await res.json();
            if (data.ok) currentUser = data.user;
            return data;
        } catch (e) {
            console.error('Register error:', e);
            return { ok: false, error: 'Tidak bisa menghubungi server. Pastikan PHP jalan (php -S) dan cek console browser (F12) untuk detail error.' };
        }
    }

    async function loginWithEmail(email, password) {
        try {
            const res = await fetch('api/auth-email.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ action: 'login', email, password })
            });
            const data = await res.json();
            if (data.ok) currentUser = data.user;
            return data;
        } catch (e) {
            console.error('Login error:', e);
            return { ok: false, error: 'Tidak bisa menghubungi server. Pastikan PHP jalan (php -S) dan cek console browser (F12) untuk detail error.' };
        }
    }

    async function logout() {
        await fetch('api/logout.php', { method: 'POST', credentials: 'include' });
        currentUser = null;
    }

    // Dipanggil oleh Google Identity Services setelah user pilih akun.
    // Lihat index.html untuk pemasangan tombol "Sign in with Google".
    async function handleGoogleCredential(response) {
        const res = await fetch('api/auth-google.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ credential: response.credential })
        });
        const data = await res.json();
        if (data.ok) {
            currentUser = data.user;
            window.location.reload();
        } else {
            alert('Login Google gagal: ' + (data.error || 'unknown error'));
        }
    }

    window.handleGoogleCredential = handleGoogleCredential;

    return { refreshSession, isLoggedIn, getUser, registerWithEmail, loginWithEmail, logout };
})();
