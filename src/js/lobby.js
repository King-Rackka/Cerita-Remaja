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

  function decorateModal(modal, extraClass) {
    if (!modal?.root) return modal;
    modal.root.classList.add('lobby-styled-modal');
    if (extraClass) modal.root.classList.add(extraClass);
    return modal;
  }

  function showSettings() { VNUI.openSettings(); }

  /* ==================== HELPER BACA DATA SLOT SIMPANAN ==================== */
  function formatSaveDate(raw) {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) + ', ' + d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).replace('.', ':');
  }

  function formatPlaytime(sec) {
    const total = Number(sec);
    if (!Number.isFinite(total) || total <= 0) return '';
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    if (hrs > 0) return `${hrs} jam ${mins} mnt`;
    return `${Math.max(1, mins)} mnt`;
  }

  function readSlotData(slotKey) {
    try {
      if (typeof VNSave?.getSlot === 'function') return VNSave.getSlot(slotKey) || null;
      if (typeof VNSave?.read === 'function') return VNSave.read(slotKey) || null;
      if (typeof VNSave?.list === 'function') {
        const all = VNSave.list();
        if (all && typeof all === 'object') return all[slotKey] || null;
      }
      const candidates = [
        `vn_save_${slotKey}`,
        `cerita_remaja_save_${slotKey}`,
        `save_${slotKey}`
      ];
      for (const k of candidates) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      }
      const bundleRaw = localStorage.getItem('vn_saves') || localStorage.getItem('cerita_remaja_saves');
      if (bundleRaw) {
        const bundle = JSON.parse(bundleRaw);
        if (bundle && typeof bundle === 'object') return bundle[slotKey] || null;
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  const openLoad = () => {
    const defaultThumb = 'src/images/menu/lobby-senja.webp';
    const slotDefs = [
      { key: 'auto', label: 'Autosave', isAuto: true },
      { key: '1', label: 'Slot 1', isAuto: false },
      { key: '2', label: 'Slot 2', isAuto: false },
      { key: '3', label: 'Slot 3', isAuto: false }
    ];

    const slots = slotDefs.map(def => {
      const data = readSlotData(def.key);
      if (!data) {
        return { ...def, empty: true, data: null };
      }
      const chapterNum = data.chapter || '1';
      const chapterLabel = data.chapterTitle || `Chapter ${chapterNum}`;
      const episodeTitle = data.episodeTitle || data.title || (data.episode ? `Episode ${data.episode}` : 'Babak Tersimpan');
      const fullTitle = `${def.label} — ${chapterLabel} • ${episodeTitle}`;
      const previewHeading = `${def.label} — ${episodeTitle}`;
      const dateText = formatSaveDate(data.savedAt || data.updatedAt || data.timestamp || data.date);
      const durationText = data.durationText || formatPlaytime(data.playtime || data.duration);
      const snippet = data.snippet || data.summary || data.location || data.scene || data.line || 'Melanjutkan cerita...';
      const thumb = data.thumbnail || data.thumb || data.bg || defaultThumb;
      return {
        ...def,
        empty: false,
        data,
        chapterLabel,
        fullTitle,
        previewHeading,
        dateText: dateText || 'Tersimpan',
        durationText,
        snippet,
        thumb
      };
    });

    const firstFilledIdx = slots.findIndex(s => !s.empty);
    let selectedIdx = firstFilledIdx >= 0 ? firstFilledIdx : 0;

    const slotsCol = h('div', { class: 'load-slots-col' });
    const previewCol = h('aside', { class: 'load-preview-col' });

    function loadSlotNow(slotItem) {
      if (!slotItem || slotItem.empty || !slotItem.data) return;
      const d = slotItem.data;
      location.href = 'play.html?' + new URLSearchParams({
        chapter: d.chapter || '1',
        episode: d.episode || '1',
        load: slotItem.key
      });
    }

    function renderPreview() {
      const current = slots[selectedIdx];
      previewCol.innerHTML = '';

      const frame = h('div', { class: 'load-preview-frame' + (current.empty ? ' is-empty' : '') },
        h('img', {
          src: current.empty ? defaultThumb : current.thumb,
          alt: current.empty ? current.label : current.fullTitle
        })
      );

      const details = h('ul', { class: 'load-preview-details' });

      if (current.empty) {
        details.append(
          h('li', null,
            h('span', {
              html: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
            }),
            h('span', null, 'Belum ada data tersimpan')
          ),
          h('li', null,
            h('span', {
              html: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
            }),
            h('span', null, 'Mulai cerita dan simpan permainanmu di slot ini.')
          )
        );
      } else {
        details.append(
          h('li', null,
            h('span', {
              html: '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>'
            }),
            h('span', null, current.chapterLabel)
          )
        );
        if (current.dateText) {
          details.append(
            h('li', null,
              h('span', {
                html: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
              }),
              h('span', null, current.dateText)
            )
          );
        }
        if (current.durationText) {
          details.append(
            h('li', null,
              h('span', {
                html: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>'
              }),
              h('span', null, current.durationText)
            )
          );
        }
        details.append(
          h('li', null,
            h('span', {
              html: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
            }),
            h('span', null, current.snippet)
          )
        );
      }

      const bodyWrap = h('div', { class: 'load-preview-body' });
      if (!current.empty) {
        bodyWrap.append(h('span', { class: 'load-preview-chapter' }, current.chapterLabel));
      }
      bodyWrap.append(
        h('h3', { class: 'load-preview-title' }, current.empty ? `${current.label} — Kosong` : current.previewHeading),
        details
      );

      if (!current.empty) {
        const playNowBtn = h('button', {
          class: 'btn btn-primary load-preview-cta',
          type: 'button',
          onclick: () => loadSlotNow(current)
        },
          h('span', { html: '<svg viewBox="0 0 24 24" width="13" height="13"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/></svg>' }),
          h('span', null, 'Muat Simpanan Ini')
        );
        bodyWrap.append(playNowBtn);
      }

      const ornament = h('div', {
        class: 'load-ornament',
        'aria-hidden': 'true',
        html: `<svg viewBox="0 0 130 85" fill="none">
          <path d="M6 76 C 34 78, 56 66, 62 52 C 67 40, 52 36, 48 46 C 44 56, 62 66, 86 48" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
          <path d="M78 24 L118 14 L98 44 L91 32 L78 24 Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M118 14 L91 32 L92 42 L98 36" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M108 66 C113 58, 122 57, 126 62 C121 68, 113 70, 108 66 Z" fill="currentColor" fill-opacity="0.35"/>
          <path d="M95 75 C98 70, 104 69, 107 73 C103 77, 98 78, 95 75 Z" fill="currentColor" fill-opacity="0.28"/>
        </svg>`
      });

      previewCol.append(frame, bodyWrap, ornament);
    }

    function renderSlots() {
      slotsCol.innerHTML = '';
      slots.forEach((slotItem, idx) => {
        const isSelected = idx === selectedIdx;
        const card = h('div', {
          class: 'load-slot-card' + (isSelected ? ' is-selected' : '') + (slotItem.empty ? ' is-empty' : ''),
          role: 'button',
          tabindex: '0',
          'aria-pressed': String(isSelected),
          onclick: () => {
            selectedIdx = idx;
            renderSlots();
            renderPreview();
          },
          onkeydown: e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              selectedIdx = idx;
              renderSlots();
              renderPreview();
            }
          }
        });

        const thumb = h('div', { class: 'load-slot-thumb' },
          h('img', {
            src: slotItem.empty ? defaultThumb : slotItem.thumb,
            alt: slotItem.label
          })
        );

        if (slotItem.isAuto) {
          thumb.append(
            h('span', { class: 'load-slot-pill' },
              h('span', { html: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>' }),
              h('span', null, 'Autosave')
            )
          );
        } else if (slotItem.empty) {
          thumb.append(
            h('span', {
              class: 'load-slot-empty-icon',
              html: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>'
            })
          );
        }

        const info = h('div', { class: 'load-slot-info' });
        if (slotItem.empty) {
          info.append(
            h('h3', { class: 'load-slot-title' }, slotItem.label),
            h('p', { class: 'load-slot-meta' }, 'Kosong')
          );
        } else {
          const metaLine = [slotItem.dateText, slotItem.durationText].filter(Boolean).join(' • ');
          info.append(
            h('h3', { class: 'load-slot-title' }, slotItem.fullTitle),
            h('p', { class: 'load-slot-meta' }, metaLine),
            h('p', { class: 'load-slot-snippet' }, slotItem.snippet)
          );
        }

        card.append(thumb, info);

        if (!slotItem.empty) {
          const loadBtn = h('button', {
            class: 'load-slot-btn',
            type: 'button',
            onclick: e => {
              e.stopPropagation();
              loadSlotNow(slotItem);
            }
          },
            h('span', { html: '<svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>' }),
            h('span', null, 'Muat')
          );
          card.append(loadBtn);
        }

        slotsCol.append(card);
      });
    }

    renderSlots();
    renderPreview();

    const layout = h('div', { class: 'load-layout' }, slotsCol, previewCol);
    const modal = VNUI.openModal({ title: 'Muat Game', body: layout, wide: true });
    decorateModal(modal, 'lobby-load-backdrop');
  };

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
    const pillar = (iconSvg, title, desc) => h('div', { class: 'credits-pillar' },
      h('span', { class: 'credits-pillar-icon', html: iconSvg }),
      h('strong', null, title),
      h('span', null, desc)
    );

    const content = h('div', { class: 'credits-content' },
      h('section', { class: 'credits-hero' },
        h('h3', { class: 'credits-script-title' }, 'Cerita Remaja'),
        h('p', { class: 'credits-tagline' }, 'Kisah Masa Sekolah, Persahabatan, dan Pilihan Hati')
      ),
      h('section', { class: 'credits-story' },
        h('span', { class: 'credits-kicker' }, 'Sinopsis Dunia Cerita'),
        h('p', { class: 'credits-lead' },
          'Cerita Remaja mengikuti perjalanan Sandhi, seorang murid pindahan di SMK Harapan Bangsa. ' +
          'Di tengah suasana senja sekolah yang hangat, setiap percakapan, pertemuan baru, dan keputusan kecil perlahan merangkai arah persahabatan serta masa depannya.'
        )
      ),
      h('section', { class: 'credits-pillars' },
        pillar(
          '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
          'Pilihan Bermakna',
          'Setiap respons membentuk kedekatan karakter dan alur cerita yang kamu jalani.'
        ),
        pillar(
          '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
          'Dinamika Sekolah',
          'Rasakan keseharian kelas, obrolan sepulang sekolah, dan ikatan antar sahabat.'
        ),
        pillar(
          '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
          'Nuansa Senja',
          'Visual hangat dan musik latar lembut menemani tiap momen berkesan.'
        )
      ),
      h('section', { class: 'credits-thanks' },
        h('span', { class: 'credits-kicker' }, 'Untuk Kamu yang Bermain'),
        h('p', { class: 'credits-lead' },
          'Terima kasih telah meluangkan waktu untuk menyelami kisah di SMK Harapan Bangsa. ' +
          'Semoga setiap babak menghadirkan kenangan hangat layaknya masa remaja yang tak terlupakan.'
        )
      )
    );

    const modal = VNUI.openModal({ title: 'Kredit', body: content });
    decorateModal(modal, 'lobby-credits-backdrop');
  };

  let googleClientId = '', googleInitialized = false, pendingGoogleTarget = null;

  function ensureGoogleInit() {
    if (googleInitialized || !googleClientId || !window.google?.accounts?.id) return googleInitialized;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: window.handleGoogleCredential
    });
    googleInitialized = true;
    return true;
  }

  function updateGoogleLabel(target, isRegister) {
    if (!target) return;
    const label = target.querySelector('.google-btn-label');
    if (label) {
      label.textContent = isRegister ? 'Daftar dengan Google' : 'Masuk dengan Google';
    }
  }

  function renderGoogle(target) {
    if (!target) return;
    const iframeSlot = target.querySelector('.google-iframe-overlay');
    if (!iframeSlot) return;

    if (!googleClientId || !window.google?.accounts?.id) {
      pendingGoogleTarget = target;
      return;
    }

    ensureGoogleInit();

    if (iframeSlot.dataset.googleRendered === 'true' && iframeSlot.querySelector('iframe')) {
      pendingGoogleTarget = null;
      return;
    }

    requestAnimationFrame(() => {
      const containerWidth = Math.round(target.getBoundingClientRect().width) || 380;
      const width = Math.min(400, Math.max(240, containerWidth));
      iframeSlot.innerHTML = '';
      window.google.accounts.id.renderButton(iframeSlot, {
        theme: 'outline',
        shape: 'pill',
        size: 'large',
        text: 'continue_with',
        width
      });
      iframeSlot.dataset.googleRendered = 'true';
      pendingGoogleTarget = null;
    });
  }

  function showAccount() {
    const user = VNAuth.getUser();
    if (user) {
      const displayName = user.name || 'Pemain';
      const initial = displayName.trim().charAt(0).toUpperCase() || 'P';
      const avatar = h('div', { class: 'account-avatar' },
        user.avatar_url
          ? h('img', { src: user.avatar_url, alt: displayName })
          : initial
      );

      const syncBtn = h('button', {
        class: 'btn btn-primary',
        type: 'button',
        onclick: async () => {
          syncBtn.disabled = true;
          try {
            await VNSave.pull();
            VNUI.toast('Sinkronisasi progress selesai.');
          } finally {
            syncBtn.disabled = false;
          }
        }
      },
        h('span', {
          html: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M21 21v-5h-5"/></svg>'
        }),
        h('span', null, 'Sinkronkan')
      );

      const logoutBtn = h('button', {
        class: 'btn btn-danger',
        type: 'button',
        onclick: async () => {
          const ok = await VNUI.confirmDialog({
            title: 'Keluar akun?',
            message: 'Data akun tetap tersimpan dan dapat dimuat kembali saat masuk.',
            okText: 'Keluar',
            danger: true
          });
          if (ok) { await VNAuth.logout(); location.reload(); }
        }
      },
        h('span', {
          html: '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
        }),
        h('span', null, 'Keluar Akun')
      );

      const content = h('div', { class: 'account-profile-wrap' },
        h('div', { class: 'account-card' },
          avatar,
          h('div', { class: 'account-info' },
            h('span', { class: 'account-badge' }, 'Akun Terhubung'),
            h('h3', { class: 'account-name' }, displayName),
            h('p', { class: 'account-email' }, user.email || '-')
          )
        ),
        h('p', { class: 'account-note' },
          'Progress permainan dan slot simpananmu tersinkronisasi otomatis ke akun ini sehingga dapat dilanjutkan kapan saja.'
        ),
        h('div', { class: 'account-actions' }, syncBtn, logoutBtn)
      );

      const modal = VNUI.openModal({ title: 'Profil Akun', body: content });
      decorateModal(modal, 'lobby-account-backdrop');
      return;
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
        const toggle = h('button', {
          class: 'password-toggle',
          type: 'button',
          'aria-label': 'Tampilkan kata sandi',
          html: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>'
        });
        toggle.addEventListener('click', () => {
          const show = input.type === 'password';
          input.type = show ? 'text' : 'password';
          toggle.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
          toggle.innerHTML = show
            ? '<svg viewBox="0 0 24 24"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.1 0 2.1-.2 3-.5"/></svg>'
            : '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
        });
        wrapper.append(toggle);
      }
      return wrapper;
    };

    const nameField = field(name, '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-7 8-7s8 2 8 7"/></svg>');
    nameField.hidden = true;
    const emailField = field(email, '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>');
    const passwordField = field(password, '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></svg>', true);
    const confirmField = field(confirm, '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></svg>', true);
    confirmField.hidden = true;

    const agreement = h('label', { class: 'remember-row account-agreement', hidden: true },
      h('input', { type: 'checkbox' }),
      h('span', null, 'Saya setuju membuat akun dan menyimpan progress permainan.')
    );
    const status = h('p', { class: 'auth-status', role: 'status', 'aria-live': 'polite' });
    const submit = h('button', { class: 'auth-submit', type: 'submit' }, 'Masuk');
    const switchMode = h('button', { class: 'auth-switch', type: 'button' }, 'Buat akun baru');

    const googleIconSvg = `
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
        <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
      </svg>
    `;

    const googleTarget = h('div', {
      class: 'google-target',
      role: 'button',
      tabindex: '0',
      'aria-label': 'Masuk dengan Google'
    },
      h('div', { class: 'google-custom-btn', 'aria-hidden': 'true' },
        h('span', { class: 'google-btn-icon', html: googleIconSvg }),
        h('span', { class: 'google-btn-label' }, 'Masuk dengan Google')
      ),
      h('div', { class: 'google-iframe-overlay' })
    );

    const remember = h('label', { class: 'remember-row' },
      h('input', { type: 'checkbox', id: 'rememberAccount' }),
      h('span', null, 'Ingat saya')
    );

    const authOptions = h('div', { class: 'auth-options' },
      remember,
      h('button', {
        class: 'auth-switch forgot-link',
        type: 'button',
        onclick: () => { status.textContent = 'Fitur lupa kata sandi belum tersedia.'; }
      }, 'Lupa kata sandi?')
    );

    const form = h('form', { class: 'auth-form' },
      nameField,
      emailField,
      passwordField,
      confirmField,
      authOptions,
      agreement,
      submit,
      h('div', { class: 'auth-divider' }, h('span', null, 'atau')),
      googleTarget,
      h('p', { class: 'auth-switch-row' }, h('span', null, 'Belum punya akun? '), switchMode),
      status
    );

    const brand = h('div', { class: 'auth-brand' },
      h('img', {
        class: 'auth-brand-art',
        src: 'src/images/menu/login-brand.webp',
        alt: 'Cerita Remaja — Visual Novel, dengan latar SMK Harapan Bangsa saat senja'
      })
    );

    const authHeading = h('h2', null, 'Masuk ke Akun');
    const content = h('div', { class: 'auth-layout' },
      brand,
      h('section', { class: 'auth-panel' },
        h('div', { class: 'auth-heading' }, authHeading, titleLine),
        form
      )
    );

    const modal = VNUI.openModal({ title: '', body: content, wide: true });
    modal.root.classList.add('auth-modal-backdrop');

    const switchView = () => {
      registering = !registering;
      authHeading.textContent = registering ? 'Buat Akun Baru' : 'Masuk ke Akun';
      titleLine.textContent = registering
        ? 'Bergabung dan mulai ceritamu di Cerita Remaja'
        : 'Lanjutkan perjalanan ceritamu';
      nameField.hidden = !registering;
      name.required = registering;
      confirmField.hidden = !registering;
      confirm.required = registering;
      agreement.hidden = !registering;
      agreement.querySelector('input').required = registering;
      authOptions.hidden = registering;
      password.autocomplete = registering ? 'new-password' : 'current-password';
      submit.textContent = registering ? 'Daftar' : 'Masuk';
      form.querySelector('.auth-switch-row span').textContent = registering ? 'Sudah punya akun? ' : 'Belum punya akun? ';
      switchMode.textContent = registering ? 'Masuk' : 'Buat akun baru';
      status.textContent = '';
      updateGoogleLabel(googleTarget, registering);
      renderGoogle(googleTarget);
    };

    switchMode.onclick = switchView;

    const savedEmail = localStorage.getItem('vn_remember_email') || '';
    const validSavedEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(savedEmail);
    email.value = validSavedEmail ? savedEmail : '';
    remember.querySelector('input').checked = validSavedEmail;

    form.addEventListener('submit', async event => {
      event.preventDefault();
      status.textContent = '';
      if (registering && password.value !== confirm.value) {
        status.textContent = 'Konfirmasi kata sandi belum cocok.';
        return;
      }
      if (registering && !agreement.querySelector('input').checked) {
        status.textContent = 'Setujui penyimpanan progress untuk membuat akun.';
        return;
      }
      if (!registering && remember.querySelector('input').checked) {
        localStorage.setItem('vn_remember_email', email.value.trim());
      } else if (!registering) {
        localStorage.removeItem('vn_remember_email');
      }

      submit.disabled = true;
      submit.textContent = registering ? 'Membuat akun…' : 'Memeriksa akun…';
      try {
        const result = registering
          ? await VNAuth.registerWithEmail(email.value.trim(), password.value, name.value.trim())
          : await VNAuth.loginWithEmail(email.value.trim(), password.value);
        if (!result.ok) {
          status.textContent = result.error || 'Tidak dapat masuk. Coba lagi.';
          return;
        }
        await VNSave.pull();
        modal.close();
        updateAccount();
      } catch (error) {
        status.textContent = error.message || 'Tidak dapat menghubungi server.';
      } finally {
        submit.disabled = false;
        submit.textContent = registering ? 'Daftar' : 'Masuk';
      }
    });

    renderGoogle(googleTarget);
  }

  function updateAccount() {
    $('accountButton').querySelector('span').textContent = VNAuth.getUser()?.name || 'Akun';
  }

  $('accountButton').onclick = showAccount;

  window.addEventListener('load', async () => {
    await VNAuth.ready();
    if (VNAuth.isLoggedIn()) {
      await VNSave.pull();
      updateAccount();
    }
    googleClientId = await VNAuth.getGoogleClientId();
    ensureGoogleInit();
    if (pendingGoogleTarget) renderGoogle(pendingGoogleTarget);
    let attempts = 0;
    const wait = window.setInterval(() => {
      attempts++;
      if (pendingGoogleTarget) renderGoogle(pendingGoogleTarget);
      const rendered = pendingGoogleTarget?.querySelector('.google-iframe-overlay')?.dataset.googleRendered;
      if (rendered) window.clearInterval(wait);
      else if (attempts >= 25) {
        if (pendingGoogleTarget) {
          const label = pendingGoogleTarget.querySelector('.google-btn-label');
          if (label) label.textContent = 'Login Google tidak tersedia';
          pendingGoogleTarget.classList.add('google-unavailable');
          pendingGoogleTarget = null;
        }
        window.clearInterval(wait);
      }
    }, 200);
  });
})();
