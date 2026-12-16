(() => {
  const $ = id => document.getElementById(id);
  const { h } = VNUI;
  const icons = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 3l14 9-14 9z"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M3 7h7l2 2h9v11H3z"/></svg>',
    settings: VNUI.icon('sliders'),
    credits: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></svg>',
    account: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-8 16-8 16 0"/></svg>'
  };
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icons[el.dataset.icon] || ''; });
  const btn = (text, callback, className = 'btn') => h('button', { class: className, type: 'button', onclick: callback }, text);

  function showSettings() {
    const musicToggle = btn('', () => { VNLobbyAudio.setEnabled(!VNLobbyAudio.isEnabled()); refresh(); }, 'setting-toggle');
    const effectsToggle = btn('', () => { VNLobbyAudio.setEffectsEnabled(!VNLobbyAudio.areEffectsEnabled()); refresh(); }, 'setting-toggle');
    const volume = h('input', { type: 'range', min: '0', max: '100', value: String(VNLobbyAudio.getVolume() * 100), 'aria-label': 'Volume musik lobby' });
    const volumeRow = h('label', { class: 'setting-row' }, h('span', null, 'Volume musik'), volume);
    const masterVolume = h('input', { type: 'range', min: '0', max: '100', value: String(VNSettings.get('volMaster') * 100), 'aria-label': 'Volume utama' });
    const masterRow = h('label', { class: 'setting-row' }, h('span', null, 'Volume utama cerita'), masterVolume);
    const speed = h('select', { class: 'setting-select', 'aria-label': 'Kecepatan teks' });
    VNSettings.SPEED_LABELS.forEach((label, i) => speed.append(h('option', { value: String(i) }, label)));
    speed.value = String(VNSettings.get('textSpeed'));
    speed.addEventListener('change', () => VNSettings.set('textSpeed', Number(speed.value)));
    function refresh() {
      musicToggle.textContent = 'Musik lobby · ' + (VNLobbyAudio.isEnabled() ? 'Aktif' : 'Nonaktif');
      effectsToggle.textContent = 'Suara tombol · ' + (VNLobbyAudio.areEffectsEnabled() ? 'Aktif' : 'Nonaktif');
      volumeRow.hidden = !VNLobbyAudio.isEnabled();
    }
    volume.addEventListener('input', () => VNLobbyAudio.setVolume(Number(volume.value) / 100));
    masterVolume.addEventListener('input', () => VNSettings.set('volMaster', Number(masterVolume.value) / 100));
    const content = h('div', { class: 'settings-content' }, h('p', { class: 'settings-intro' }, 'Atur suasana bermain sesuai keinginanmu.'), musicToggle, volumeRow, effectsToggle, masterRow,
      h('label', { class: 'setting-row' }, h('span', null, 'Kecepatan teks cerita'), speed));
    refresh(); VNUI.openModal({ title: 'Pengaturan', body: content });
  }

  const openLoad = () => VNUI.openSlots({ mode: 'load', onLoad: (slot, d) => { location.href = 'play.html?' + new URLSearchParams({ chapter: d.chapter, episode: d.episode, load: slot }); } });
  $('continueButton').onclick = () => {
    const c = VNSave.getContinue();
    if (!c) { location.href = 'chapters.html'; return; }
    const d = c.type === 'save' ? c.data : { chapter: '1', episode: c.episode };
    const params = new URLSearchParams({ chapter: d.chapter, episode: d.episode });
    if (c.type === 'save') params.set('load', 'auto');
    location.href = 'play.html?' + params;
  };
  document.querySelector('[data-panel="loads"]').onclick = openLoad;
  document.querySelector('[data-panel="settings"]').onclick = showSettings;
  document.querySelector('[data-panel="credits"]').onclick = () => {
    const content = h('div', { class: 'credits-content' },
      h('p', { class: 'credits-lead' }, 'Cerita tentang pertemanan, masa sekolah, dan pilihan yang membentuk perjalanan Sandhi.'),
      h('div', { class: 'credit-row' }, h('span', null, 'Ide, cerita, dan karakter'), h('strong', null, 'Tim Cerita Remaja')),
      h('div', { class: 'credit-row' }, h('span', null, 'Pengembangan web dan game'), h('strong', null, 'Raditya Meyka Harry Shandiva')),
      h('div', { class: 'credit-row' }, h('span', null, 'Desain antarmuka'), h('strong', null, 'Proyek Cerita Remaja')),
      h('div', { class: 'credit-row' }, h('span', null, 'Teknologi'), h('strong', null, 'HTML · CSS · JavaScript')),
      h('div', { class: 'credit-row' }, h('span', null, 'Ilustrasi lobby'), h('strong', null, 'Dibuat dengan bantuan AI')),
      h('div', { class: 'credit-row' }, h('span', null, 'Musik dan efek tombol'), h('strong', null, 'Sintesis audio dalam game')),
      h('a', { class: 'credits-repo', href: 'https://github.com/King-Rackka/Cerita-Remaja', target: '_blank', rel: 'noopener noreferrer' }, 'Lihat repositori project ↗'),
      h('p', { class: 'credits-foot' }, 'Terima kasih sudah bermain dan mengikuti cerita ini.'));
    VNUI.openModal({ title: 'Kredit', body: content });
  };

  let googleClientId = '', pendingGoogleTarget = null;
  function renderGoogle(target) {
    if (!googleClientId || !window.google?.accounts?.id || !target || target.dataset.googleRendered) { if (target) pendingGoogleTarget = target; return; }
    window.google.accounts.id.renderButton(target, { theme: 'outline', shape: 'pill', size: 'large', text: 'continue_with' });
    target.dataset.googleRendered = 'true'; pendingGoogleTarget = null;
  }

  function showAccount() {
    const user = VNAuth.getUser();
    if (user) {
      const content = h('div', { class: 'account-content' }, h('p', { class: 'credits-lead' }, user.name || 'Pemain'), h('p', { class: 'account-email' }, user.email),
        btn('Sinkronkan progress', async () => { await VNSave.pull(); VNUI.toast('Sinkronisasi selesai.'); }));
      content.append(btn('Keluar akun', async () => {
        const ok = await VNUI.confirmDialog({ title: 'Keluar akun?', message: 'Data akun tetap tersimpan dan dapat dimuat kembali saat masuk.', okText: 'Keluar', danger: true });
        if (ok) { await VNAuth.logout(); location.reload(); }
      }, 'btn btn-danger'));
      VNUI.openModal({ title: 'Akun', body: content }); return;
    }
    let registering = false;
    const titleLine = h('p', { class: 'auth-subtitle' }, 'Lanjutkan perjalanan ceritamu');
    const name = h('input', { class: 'auth-input', type: 'text', placeholder: 'Nama pengguna', autocomplete: 'name', maxlength: '60', 'aria-label': 'Nama pengguna' });
    const email = h('input', { class: 'auth-input', type: 'email', placeholder: 'Email', autocomplete: 'email', required: true, 'aria-label': 'Email' });
    const password = h('input', { class: 'auth-input', type: 'password', placeholder: 'Kata sandi', autocomplete: 'current-password', required: true, minlength: '8', 'aria-label': 'Kata sandi' });
    const confirm = h('input', { class: 'auth-input', type: 'password', placeholder: 'Konfirmasi kata sandi', autocomplete: 'new-password', 'aria-label': 'Konfirmasi kata sandi' });
    const field = (input, icon, secret = false) => {
      const wrapper = h('div', { class: 'auth-field' });
      wrapper.append(h('span', { class: 'auth-field-icon', html: icon }));
      wrapper.append(input);
      if (secret) {
        const toggle = h('button', { class: 'password-toggle', type: 'button', 'aria-label': 'Tampilkan kata sandi', html: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>' });
        toggle.addEventListener('click', () => {
          const show = input.type === 'password'; input.type = show ? 'text' : 'password';
          toggle.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
          toggle.innerHTML = show
            ? '<svg viewBox="0 0 24 24"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.1 0 2.1-.2 3-.5"/></svg>'
            : '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
        });
        wrapper.append(toggle);
      }
      return wrapper;
    };
    const nameField = field(name, '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-7 8-7s8 2 8 7"/></svg>'); nameField.hidden = true;
    const emailField = field(email, '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>');
    const passwordField = field(password, '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></svg>', true);
    const confirmField = field(confirm, '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></svg>', true); confirmField.hidden = true;
    const agreement = h('label', { class: 'remember-row account-agreement', hidden: true }, h('input', { type: 'checkbox' }), h('span', null, 'Saya setuju membuat akun dan menyimpan progress permainan.'));
    const status = h('p', { class: 'auth-status', role: 'status', 'aria-live': 'polite' });
    const submit = h('button', { class: 'auth-submit', type: 'submit' }, 'Masuk');
    const switchMode = h('button', { class: 'auth-switch', type: 'button' }, 'Buat akun baru');
    const googleTarget = h('div', { class: 'google-target' });
    const remember = h('label', { class: 'remember-row' }, h('input', { type: 'checkbox', id: 'rememberAccount' }), h('span', null, 'Ingat saya'));
    const form = h('form', { class: 'auth-form' }, nameField, emailField, passwordField, confirmField,
      h('div', { class: 'auth-options' }, remember, h('button', { class: 'auth-switch forgot-link', type: 'button', onclick: () => { status.textContent = 'Pemulihan kata sandi dapat dilakukan melalui layanan akun.'; } }, 'Lupa kata sandi?')),
      agreement, submit, h('div', { class: 'auth-divider' }, h('span', null, 'atau')), googleTarget,
      h('p', { class: 'auth-switch-row' }, h('span', null, 'Belum punya akun? '), switchMode), status);
    const brand = h('div', { class: 'auth-brand' }, h('div', { class: 'auth-brand-title' }, 'Cerita', h('br'), 'Remaja'), h('span', { class: 'auth-brand-underline' }), h('p', null, 'Visual Novel'));
    const authHeading = h('h2', null, 'Masuk ke Akun');
    const content = h('div', { class: 'auth-layout' }, brand, h('section', { class: 'auth-panel' }, h('div', { class: 'auth-heading' }, authHeading, titleLine), form));
    const modal = VNUI.openModal({ title: '', body: content, wide: true }); modal.root.classList.add('auth-modal-backdrop');
    const switchView = () => {
      registering = !registering; authHeading.textContent = registering ? 'Buat Akun Baru' : 'Masuk ke Akun';
      titleLine.textContent = registering ? 'Bergabung dan mulai ceritamu di Cerita Remaja' : 'Lanjutkan perjalanan ceritamu';
      nameField.hidden = !registering; name.required = registering; confirmField.hidden = !registering; confirm.required = registering;
      agreement.hidden = !registering; agreement.querySelector('input').required = registering;
      password.autocomplete = registering ? 'new-password' : 'current-password'; submit.textContent = registering ? 'Daftar' : 'Masuk';
      remember.parentElement.hidden = registering; form.querySelector('.auth-options').hidden = registering;
      form.querySelector('.auth-switch-row span').textContent = registering ? 'Sudah punya akun? ' : 'Belum punya akun? ';
      switchMode.textContent = registering ? 'Masuk' : 'Buat akun baru'; status.textContent = '';
      googleTarget.hidden = registering; if (!registering) renderGoogle(googleTarget);
      email.placeholder = 'Email'; email.autocomplete = 'email';
    };
    switchMode.onclick = switchView;
    const savedEmail = localStorage.getItem('vn_remember_email') || ''; email.value = savedEmail; remember.querySelector('input').checked = Boolean(savedEmail);
    form.addEventListener('submit', async event => {
      event.preventDefault(); status.textContent = '';
      if (registering && password.value !== confirm.value) { status.textContent = 'Konfirmasi kata sandi belum cocok.'; return; }
      if (registering && !agreement.querySelector('input').checked) { status.textContent = 'Setujui penyimpanan progress untuk membuat akun.'; return; }
      if (!registering && remember.querySelector('input').checked) localStorage.setItem('vn_remember_email', email.value.trim()); else if (!registering) localStorage.removeItem('vn_remember_email');
      submit.disabled = true; submit.textContent = registering ? 'Membuat akun…' : 'Memeriksa akun…';
      try {
        const result = registering ? await VNAuth.registerWithEmail(email.value.trim(), password.value, name.value.trim()) : await VNAuth.loginWithEmail(email.value.trim(), password.value);
        if (!result.ok) { status.textContent = result.error || 'Tidak dapat masuk. Coba lagi.'; return; }
        await VNSave.pull(); modal.close(); updateAccount();
      } catch (error) { status.textContent = error.message || 'Tidak dapat menghubungi server.'; }
      finally { submit.disabled = false; submit.textContent = registering ? 'Daftar' : 'Masuk'; }
    });
    renderGoogle(googleTarget);
  }

  function updateAccount() { $('accountButton').querySelector('span').textContent = VNAuth.getUser()?.name || 'Akun'; }
  $('accountButton').onclick = showAccount;
  window.addEventListener('load', async () => {
    await VNAuth.ready(); if (VNAuth.isLoggedIn()) { await VNSave.pull(); updateAccount(); }
    googleClientId = await VNAuth.getGoogleClientId();
    if (googleClientId && window.google?.accounts?.id) window.google.accounts.id.initialize({ client_id: googleClientId, callback: window.handleGoogleCredential });
    if (pendingGoogleTarget) renderGoogle(pendingGoogleTarget);
    let attempts = 0; const wait = window.setInterval(() => { attempts++; if (pendingGoogleTarget) renderGoogle(pendingGoogleTarget); if (attempts >= 25 || pendingGoogleTarget?.dataset.googleRendered) window.clearInterval(wait); }, 200);
  });
})();
