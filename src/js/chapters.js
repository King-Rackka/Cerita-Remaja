(async () => {
  const grid = document.getElementById('catalogGrid');
  const chapter = new URLSearchParams(location.search).get('chapter');
  const title = document.getElementById('catalogTitle');
  function card(href, name, detail, image, disabled) {
    const item = document.createElement(disabled ? 'div' : 'a');
    item.className = 'chapter-card';
    if (!disabled) item.href = href;
    if (image) {
      const img = document.createElement('img');
      img.src = image; img.alt = ''; item.append(img);
    }
    const heading = document.createElement('h2'); heading.textContent = name;
    const description = document.createElement('p'); description.textContent = detail;
    item.append(heading, description); grid.append(item);
  }
  try {
    const response = await fetch('data/chapters.json');
    if (!response.ok) throw new Error('Daftar cerita gagal dimuat.');
    const manifest = await response.json();
    if (!chapter) {
      manifest.chapters.forEach(ch => card('chapters.html?chapter=' + encodeURIComponent(ch.id),
        ch.title, ch.episodes.length + ' episode', 'src/images/background/background-DepanSekolah-Pagi.png'));
    } else {
      const ch = manifest.chapters.find(c => String(c.id) === chapter);
      if (!ch) { title.textContent = 'Chapter tidak ditemukan'; return; }
      title.textContent = ch.title + ' · Pilih Episode';
      const back = document.querySelector('.back-link');
      back.href = 'chapters.html'; back.textContent = '← Pilih Chapter';
      ch.episodes.forEach(ep => card('play.html?' + new URLSearchParams({ chapter: ch.id, episode: ep.id }),
        ep.title, ep.status === 'draft' ? 'Dalam pengerjaan' : ep.note || 'Mulai episode',
        null, ep.status === 'draft' || ep.status === 'soon'));
    }
  } catch (error) { title.textContent = error.message; }
})();
