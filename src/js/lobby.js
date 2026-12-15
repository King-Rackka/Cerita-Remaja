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
  const openLoad = () => VNUI.openSlots({
    mode: 'load',
    onLoad: (slot, d) => {
      location.href = 'play.html?' + new URLSearchParams({ chapter: d.chapter, episode: d.episode, load: slot });
    }
  });
  $('continueButton').onclick = () => {
    const c = VNSave.getContinue();
    if (!c) { location.href = 'chapters.html'; return; }
    const d = c.type === 'save' ? c.data : { chapter: '1', episode: c.episode };
    const params = new URLSearchParams({ chapter: d.chapter, episode: d.episode });
    if (c.type === 'save') params.set('load', 'auto');
    location.href = 'play.html?' + params;
  };
  document.querySelector('[data-panel="loads"]').onclick = openLoad;
  document.querySelector('[data-panel="settings"]').onclick = () => VNUI.openSettings();
  document.querySelector('[data-panel="credits"]').onclick = () => VNUI.openModal({
    title: 'Kredit',
    body: h('div', null, h('p', null, 'Cerita Remaja · Visual Novel'),
      h('p', null, 'Cerita dan karakter dikembangkan untuk proyek Cerita Remaja. Ilustrasi lobby dibuat dengan bantuan AI.'))
  });
  function account() {
    const user = VNAuth.getUser();
    if (user) {
      const content = h('div', null, h('p', null, user.name || 'Pemain'), h('p', null, user.email));
      const modal = VNUI.openModal({ title: 'Akun', body: content });
      content.append(h('button', { class: 'btn', onclick: async () => {
        const ok = await VNUI.confirmDialog({ title: 'Keluar akun?', message: 'Data lokal akun akan dibersihkan setelah keluar.', okText: 'Keluar', danger: true });
        if (ok) { await VNAuth.logout(); location.reload(); }
      } }, 'Keluar akun'));
      return;
    }
    let registering = false;
    const name = h('input', { class: 'menu-input', placeholder: 'Nama', autocomplete: 'name', hidden: true });
    const email = h('input', { class: 'menu-input', type: 'email', placeholder: 'Email', autocomplete: 'email', required: true });
    const password = h('input', { class: 'menu-input', type: 'password', placeholder: 'Password', autocomplete: 'current-password', required: true });
    const status = h('p', { role: 'status' });
    const submit = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Masuk');
    const toggle = h('button', { class: 'btn', type: 'button', onclick: () => {
      registering = !registering; name.hidden = !registering;
      submit.textContent = registering ? 'Daftar' : 'Masuk';
      toggle.textContent = registering ? 'Sudah punya akun? Masuk' : 'Buat akun baru';
      password.autocomplete = registering ? 'new-password' : 'current-password';
      status.textContent = '';
    } }, 'Buat akun baru');
    const form = h('form', null, name, email, password, submit, toggle, status);
    const google = h('div', { id: 'lobbyGoogle' });
    const content = h('div', null, form, google);
    const modal = VNUI.openModal({ title: 'Masuk / Daftar', body: content });
    form.addEventListener('submit', async e => {
      e.preventDefault(); submit.disabled = true;
      try {
        const result = registering ? await VNAuth.registerWithEmail(email.value, password.value, name.value)
          : await VNAuth.loginWithEmail(email.value, password.value);
        if (!result.ok) { status.textContent = result.error || 'Gagal masuk.'; return; }
        await VNSave.pull(); modal.close(); updateAccount();
      } finally { submit.disabled = false; }
    });
    if (window.google?.accounts?.id && googleClientId)
      window.google.accounts.id.renderButton(google, { theme: 'filled_black', shape: 'pill' });
  }
  function updateAccount() {
    $('accountButton').querySelector('span').textContent = VNAuth.getUser()?.name || 'Akun';
  }
  let googleClientId = '';
  $('accountButton').onclick = account;
  window.addEventListener('load', async () => {
    await VNAuth.ready();
    if (VNAuth.isLoggedIn()) { await VNSave.pull(); updateAccount(); }
    googleClientId = await VNAuth.getGoogleClientId();
    if (googleClientId && window.google?.accounts?.id) {
      window.google.accounts.id.initialize({ client_id: googleClientId, callback: window.handleGoogleCredential });
    }
  });
})();
