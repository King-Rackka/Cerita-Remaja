(() => {
    const $ = id => document.getElementById(id);
    const art = 'src/images/menu/login-brand.webp';
    const icons = {
        play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 13 8-13 8z" fill="currentColor" stroke="none"/></svg>',
        lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>'
    };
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
            $('previewArt').style.backgroundImage = 'url(' + JSON.stringify(ch.image || art) + ')';
            $('previewStatus').textContent = 'Chapter terpilih';
            $('previewTitle').textContent = [ch.title, ch.subtitle].filter(Boolean).join(' · ');
            $('previewDescription').textContent = ch.description || 'Jelajahi cerita di SMK Harapan Bangsa.';
            const first = ch.episodes.find(VNDev.available);
            $('previewAction').textContent = '▶  Mulai Chapter';
            $('previewAction').href = 'play.html?' + new URLSearchParams({ chapter: ch.id, episode: first.id });
            $('previewAction').hidden = false;
        }
        chapters.forEach((ch, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'chapter-item';
            button.disabled = !VNDev.available(ch);
            const thumb = document.createElement('span');
            thumb.className = 'chapter-thumb';
            thumb.style.backgroundImage = 'url(' + JSON.stringify(ch.image || art) + ')';
            thumb.setAttribute('aria-hidden', 'true');
            const label = document.createElement('span');
            label.className = 'chapter-item-text';
            const title = document.createElement('strong'), subtitle = document.createElement('small');
            title.textContent = ch.title;
            subtitle.textContent = button.disabled ? '??? · Belum tersedia' : ch.subtitle || 'Pilih chapter';
            label.append(title, subtitle);
            button.append(thumb, label);
            button.insertAdjacentHTML('beforeend', button.disabled ? icons.lock : icons.play);
            button.addEventListener('click', () => {
                select(index);
                if (matchMedia('(max-width: 740px)').matches)
                    $('chapterPreview').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
            });
            buttons.push(button);
            $('catalogList').append(button);
        });
        const initial = chapters.findIndex(VNDev.available);
        if (initial >= 0) select(initial);
        else {
            $('previewStatus').textContent = 'Belum tersedia';
            $('previewTitle').textContent = 'Cerita akan datang';
            $('previewDescription').textContent = 'Chapter sedang dipersiapkan.';
            $('previewAction').hidden = true;
        }
    }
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
