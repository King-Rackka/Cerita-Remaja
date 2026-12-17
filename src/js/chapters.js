(() => {
  const $ = id => document.getElementById(id);
  const fallbackArt = 'src/images/menu/bg-chapter/chapter-01.webp';

  const icons = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 13 8-13 8z" fill="currentColor" stroke="none"/></svg>',
    restart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>'
  };

  function getChapterCover(ch) {
    if (ch?.image) return ch.image;
    const num = String(ch?.id || '1').padStart(2, '0');
    return `src/images/menu/bg-chapter/chapter-${num}.webp`;
  }

  function resolveChapterPlayState(ch) {
    const availEpisodes = (ch.episodes || []).filter(VNDev.available);
    const first = availEpisodes[0];
    if (!first) return null;

    const freshHref = 'play.html?' + new URLSearchParams({
      chapter: ch.id,
      episode: first.id
    });

    const cont = typeof VNSave?.getContinue === 'function' ? VNSave.getContinue() : null;
    if (cont?.type === 'save' && cont.data && String(cont.data.chapter) === String(ch.id)) {
      const targetEp = availEpisodes.find(ep => String(ep.id) === String(cont.data.episode)) || first;
      return {
        hasProgress: true,
        primaryLabel: 'Lanjutkan Cerita',
        primaryHref: 'play.html?' + new URLSearchParams({
          chapter: ch.id,
          episode: targetEp.id,
          load: 'auto'
        }),
        restartHref: freshHref,
        badge: `Terakhir: ${targetEp.title || 'Episode ' + targetEp.id}`
      };
    }

    const completedList = availEpisodes.filter(ep =>
      VNSave.isComplete(VNStory.episodeKey(ch.id, ep.id))
    );
    const nextUnfinished = availEpisodes.find(ep =>
      !VNSave.isComplete(VNStory.episodeKey(ch.id, ep.id))
    );

    if (completedList.length > 0) {
      if (nextUnfinished) {
        return {
          hasProgress: true,
          primaryLabel: 'Lanjutkan Cerita',
          primaryHref: 'play.html?' + new URLSearchParams({
            chapter: ch.id,
            episode: nextUnfinished.id
          }),
          restartHref: freshHref,
          badge: `Berikutnya: ${nextUnfinished.title || 'Episode ' + nextUnfinished.id}`
        };
      }
      return {
        hasProgress: true,
        primaryLabel: 'Lanjutkan Cerita',
        primaryHref: freshHref,
        restartHref: freshHref,
        badge: 'Chapter Selesai'
      };
    }

    return {
      hasProgress: false,
      primaryLabel: 'Mulai Chapter',
      primaryHref: freshHref,
      restartHref: freshHref,
      badge: `${availEpisodes.length} Episode Tersedia`
    };
  }

  function updateProgress(chapters) {
    let total = 0, done = 0;
    chapters.filter(VNDev.available).forEach(ch => {
      const groups = new Map();
      ch.episodes.filter(VNDev.available).forEach(ep => {
        const group = ep.progressGroup || String(ep.id).replace(/^([0-9]+)[a-z]+$/i, '$1_branch');
        groups.set(group, Boolean(groups.get(group) || VNSave.isComplete(VNStory.episodeKey(ch.id, ep.id))));
      });
      total += groups.size;
      done += [...groups.values()].filter(Boolean).length;
    });
    const percent = total ? Math.round(done / total * 100) : 0;
    $('progressValue').textContent = percent + '%';
    $('storyProgress').value = percent;
    $('storyProgress').textContent = percent + '%';
  }

  function render(chapters) {
    const buttons = [];

    function select(index) {
      const ch = chapters[index];
      if (!VNDev.available(ch)) return;

      buttons.forEach((button, i) => {
        button.classList.toggle('is-selected', i === index);
        if (!button.disabled) button.setAttribute('aria-pressed', String(i === index));
      });

      const coverUrl = getChapterCover(ch);
      $('previewArt').style.backgroundImage = `url(${JSON.stringify(coverUrl)}), url(${JSON.stringify(fallbackArt)})`;
      $('previewStatus').textContent = 'Chapter terpilih';
      $('previewTitle').textContent = [ch.title, ch.subtitle].filter(Boolean).join(' · ');
      $('previewDescription').textContent = ch.description || 'Jelajahi cerita di SMK Harapan Bangsa.';

      const playState = resolveChapterPlayState(ch);
      const badgeEl = $('previewEpisodeBadge');
      const actionEl = $('previewAction');
      const restartEl = $('previewRestart');

      if (playState) {
        if (badgeEl) {
          badgeEl.textContent = playState.badge;
          badgeEl.hidden = false;
        }
        actionEl.innerHTML = `${icons.play}<span>${playState.primaryLabel}</span>`;
        actionEl.href = playState.primaryHref;
        actionEl.hidden = false;

        if (restartEl) {
          restartEl.innerHTML = `${icons.restart}<span>Mulai Baru</span>`;
          restartEl.href = playState.restartHref;
          restartEl.hidden = !playState.hasProgress;
        }
      } else {
        if (badgeEl) badgeEl.hidden = true;
        if (restartEl) restartEl.hidden = true;
        actionEl.hidden = true;
      }
    }

    chapters.forEach((ch, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chapter-item';
      button.disabled = !VNDev.available(ch);

      const coverUrl = getChapterCover(ch);
      const thumb = document.createElement('span');
      thumb.className = 'chapter-thumb';
      thumb.style.backgroundImage = `url(${JSON.stringify(coverUrl)}), url(${JSON.stringify(fallbackArt)})`;
      thumb.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');
      label.className = 'chapter-item-text';
      const title = document.createElement('strong');
      const subtitle = document.createElement('small');
      title.textContent = ch.title;
      subtitle.textContent = button.disabled ? 'Segera hadir' : (ch.subtitle || 'Pilih chapter');
      label.append(title, subtitle);

      button.append(thumb, label);
      button.insertAdjacentHTML('beforeend', button.disabled ? icons.lock : icons.play);
      button.addEventListener('click', () => select(index));

      buttons.push(button);
      $('catalogList').append(button);
    });

    const initial = chapters.findIndex(VNDev.available);
    if (initial >= 0) {
      select(initial);
    } else {
      $('previewStatus').textContent = 'Belum tersedia';
      $('previewTitle').textContent = 'Cerita akan datang';
      $('previewDescription').textContent = 'Chapter sedang dipersiapkan.';
      if ($('previewEpisodeBadge')) $('previewEpisodeBadge').hidden = true;
      if ($('previewRestart')) $('previewRestart').hidden = true;
      $('previewAction').hidden = true;
    }
  }

  /* ==================== PANGGIL LANGSUNG MODAL BAWAAN LOBBY (VNUI & VNAuth) ==================== */
  function styleLobbyModal(modal) {
    if (modal?.root) modal.root.classList.add('lobby-styled-modal');
    const openBackdrop = document.querySelector('.modal-backdrop:last-of-type, .overlay:last-of-type');
    if (openBackdrop) openBackdrop.classList.add('lobby-styled-modal');
  }

  function bindTopbarActions() {
    const loadBtn = document.querySelector('[data-panel="loads"]');
    const settingsBtn = document.querySelector('[data-panel="settings"]');
    const creditsBtn = document.querySelector('[data-panel="credits"]');
    const accountBtn = $('accountButton');

    if (loadBtn) {
      loadBtn.addEventListener('click', () => {
        if (typeof VNUI?.openSlots === 'function') {
          const modal = VNUI.openSlots({
            mode: 'load',
            onLoad: (slot, d) => {
              location.href = 'play.html?' + new URLSearchParams({
                chapter: d.chapter,
                episode: d.episode,
                load: slot
              });
            }
          });
          styleLobbyModal(modal);
        }
      });
    }

    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => VNUI.openSettings({ shared: true }));
    }

    if (creditsBtn) creditsBtn.addEventListener('click', () => VNUI.openCredits());

    if (typeof VNAuth?.ready === 'function') {
      VNAuth.ready().then(() => {
        const user = VNAuth.getUser?.();
        if (user?.name && accountBtn) accountBtn.querySelector('span').textContent = user.name;
      }).catch(() => {});
    }
    if (accountBtn) accountBtn.addEventListener('click', () => VNUI.openAccount());
  }

  bindTopbarActions();
  VNDev.enabled().then(enabled => { $('devLink').hidden = !enabled; });
  VNDev.manifest().then(chapters => {
    updateProgress(chapters);
    render(VNDev.chaptersWithAccess(chapters, key => VNSave.isComplete(key)));
    $('catalogMessage').textContent = '';
  }).catch(() => {
    $('catalogMessage').textContent = 'Daftar cerita gagal dimuat. Coba muat ulang halaman.';
    $('chapterPreview').hidden = true;
  });
})();
