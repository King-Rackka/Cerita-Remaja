(() => {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const chapterId = params.get('chapter');
  const art = 'src/images/menu/login-brand.webp';
  const icons = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 13 8-13 8z" fill="currentColor" stroke="none"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
  };
  const available = item => !['draft', 'soon', 'locked'].includes(item.status);
  const episodeGroup = ep => String(ep.id).replace(/^([0-9]+)[a-z]+$/i, '$1');
  const complete = ep => typeof VNSave !== 'undefined' && VNSave.isComplete(ep.key);

  function progress(ch) {
    const groups = new Map();
    ch.episodes.filter(available).forEach(ep => {
      const key = episodeGroup(ep);
      groups.set(key, Boolean(groups.get(key) || complete(ep)));
    });
    return { total: groups.size, done: [...groups.values()].filter(Boolean).length };
  }

  function updateProgress(chapters) {
    const totals = chapters.filter(available).map(progress);
    const total = totals.reduce((sum, p) => sum + p.total, 0);
    const done = totals.reduce((sum, p) => sum + p.done, 0);
    const percent = total ? Math.round(done / total * 100) : 0;
    $('progressValue').textContent = percent + '%';
    $('storyProgress').value = percent;
    $('storyProgress').textContent = percent + '%';
  }

  function render(items, episodeMode, chapter) {
    const list = $('catalogList');
    list.replaceChildren();
    const buttons = [];
    const initial = items.findIndex(available);
    let selected = initial;
    const imageFor = item => item.image || chapter?.image || art;
    const titleFor = item => episodeMode ? item.title : [item.title, item.subtitle].filter(Boolean).join(' · ');
    const detailFor = item => episodeMode ? item.note || 'Lanjutkan perjalanan cerita di episode ini.' : item.description || 'Jelajahi cerita di SMK Harapan Bangsa.';
    function select(index) {
      if (!available(items[index])) return;
      selected = index;
      buttons.forEach((button, i) => {
        button.classList.toggle('is-selected', i === selected);
        if (!button.disabled) button.setAttribute('aria-pressed', String(i === selected));
      });
      const item = items[index];
      $('previewArt').style.backgroundImage = 'url(' + JSON.stringify(imageFor(item)) + ')';
      $('previewStatus').textContent = episodeMode ? 'Episode' : 'Chapter terpilih';
      $('previewTitle').textContent = titleFor(item);
      $('previewDescription').textContent = detailFor(item);
      $('previewAction').textContent = episodeMode ? '▶  Mulai Episode' : '▶  Mulai Chapter';
      $('previewAction').href = episodeMode
        ? 'play.html?' + new URLSearchParams({ chapter: chapter.id, episode: item.id })
        : 'chapters.html?' + new URLSearchParams({ chapter: item.id });
      $('previewAction').hidden = false;
    }
    items.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chapter-item';
      button.disabled = !available(item);
      const thumb = document.createElement('span');
      thumb.className = 'chapter-thumb';
      thumb.style.backgroundImage = 'url(' + JSON.stringify(imageFor(item)) + ')';
      thumb.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'chapter-item-text';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const subtitle = document.createElement('small');
      subtitle.textContent = button.disabled ? '??? · Belum tersedia'
        : episodeMode ? item.note || (complete(item) ? 'Selesai' : 'Siap dimainkan')
        : item.subtitle || 'Pilih chapter';
      label.append(title, subtitle);
      button.append(thumb, label);
      button.insertAdjacentHTML('beforeend', button.disabled ? icons.lock : episodeMode && complete(item) ? icons.check : icons.play);
      button.addEventListener('click', () => {
        select(index);
        if (matchMedia('(max-width: 740px)').matches) {
          $('chapterPreview').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        }
      });
      buttons.push(button);
      list.append(button);
    });
    if (initial >= 0) select(initial);
    else {
      $('previewStatus').textContent = 'Belum tersedia';
      $('previewTitle').textContent = 'Cerita akan datang';
      $('previewDescription').textContent = 'Chapter ini sedang dipersiapkan.';
      $('previewArt').style.backgroundImage = 'url(' + JSON.stringify(art) + ')';
      $('previewAction').hidden = true;
    }
  }

  async function init() {
    const response = await fetch('data/chapters.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Daftar cerita gagal dimuat. Coba muat ulang halaman.');
    const manifest = await response.json();
    const chapters = manifest.chapters;
    updateProgress(chapters);
    if (chapterId) {
      const ch = chapters.find(item => String(item.id) === chapterId && available(item));
      if (!ch) {
        location.replace('chapters.html');
        return;
      }
      $('catalogTitle').textContent = ch.title + ' · Pilih Episode';
      document.title = 'Pilih Episode — Cerita Remaja';
      $('chapterBack').href = 'chapters.html';
      $('chapterBack').querySelector('span').textContent = 'Pilih Chapter';
      render(ch.episodes, true, ch);
    } else {
      render(chapters, false, null);
    }
    $('catalogMessage').textContent = '';
  }
  init().catch(error => {
    $('catalogMessage').textContent = error.message || 'Daftar cerita gagal dimuat.';
    $('chapterPreview').hidden = true;
  });
})();
