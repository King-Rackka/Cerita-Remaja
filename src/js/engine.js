/* =========================================================
   VN ENGINE — engine.js
   Baca file data/chapterX/epsdY.json lalu render ke layar.
   Desain: portrait bulat + speech bubble warna per karakter
   (menyamai desain project sebelumnya), sudah responsive.
   ========================================================= */

const VN = (() => {
    let episodeData = null;
    let currentSceneKey = null;
    let currentIndex = 0;
    let typing = false;
    let typingTimer = null;

    const el = {};

    function cacheEls() {
        el.bg = document.getElementById('vnBg');
        el.fade = document.getElementById('vnFade');
        el.chapterCard = document.getElementById('vnChapterCard');
        el.chapterTitle = document.getElementById('vnChapterTitle');
        el.chapterSubtitle = document.getElementById('vnChapterSubtitle');
        el.dialogGroup = document.getElementById('vnDialogGroup');
        el.portrait = document.getElementById('vnPortrait');
        el.portraitImg = document.getElementById('vnPortraitImg');
        el.bubble = document.getElementById('vnBubble');
        el.bubbleName = document.getElementById('vnBubbleName');
        el.bubbleTextP = document.getElementById('vnBubbleText');
        el.typingText = document.getElementById('vnTypingText');
        el.cursor = document.getElementById('vnCursor');
        el.choices = document.getElementById('vnChoices');
        el.next = document.getElementById('vnNext');
        el.loading = document.getElementById('vnLoading');
    }

    function getActiveDialogs() {
        if (episodeData.dialogs) return episodeData.dialogs;
        if (episodeData.scenes) return episodeData.scenes[currentSceneKey] || [];
        return [];
    }

    async function loadEpisode(chapter, episode) {
        const url = `data/chapter${chapter}/epsd${episode}.json`;
        // cache:'no-store' + timestamp -> pastikan file JSON SELALU diambil versi
        // terbaru dari server, gak nyangkut di cache lama browser
        const res = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) {
            el.loading.textContent = 'Episode tidak ditemukan (' + url + ')';
            return;
        }
        episodeData = await res.json();
        currentSceneKey = episodeData.start || null;
        currentIndex = 0;

        el.loading.style.display = 'none';
        el.bg.style.backgroundImage = `url('${episodeData.background}')`;
        el.bg.classList.add('vn-bg');

        if (episodeData.title || episodeData.subtitle) {
            if (episodeData.title) el.chapterTitle.textContent = episodeData.title;
            if (episodeData.subtitle) el.chapterSubtitle.textContent = episodeData.subtitle;
            el.chapterCard.classList.add('play');
            setTimeout(startDialog, 4200);
        } else {
            setTimeout(startDialog, 400);
        }
    }

    function clearCharClasses() {
        // Hapus HANYA class warna karakter, JANGAN sentuh 'show'/'hide'
        // (bug sebelumnya: reset className penuh ikut menghapus status show/hide
        // sehingga seluruh dialog box jadi tak terlihat).
        const toRemove = Array.from(el.dialogGroup.classList).filter(
            cls => cls.startsWith('vn-char-') || cls === 'reverse'
        );
        toRemove.forEach(cls => el.dialogGroup.classList.remove(cls));
    }

    function applyCharacter(character) {
        clearCharClasses();

        if (!character) {
            // Narasi tanpa karakter: bubble jadi kotak polos di tengah, portrait disembunyikan
            el.portrait.style.display = 'none';
            el.bubble.classList.add('vn-narration-box');
            return;
        }

        el.bubble.classList.remove('vn-narration-box');
        el.portrait.style.display = 'flex';

        if (character.key) {
            el.dialogGroup.classList.add('vn-char-' + character.key);
        }
        if (character.position === 'right') {
            el.dialogGroup.classList.add('reverse');
        }

        el.portraitImg.onerror = () => {
            el.portraitImg.onerror = null;
            const fallback = character.src.replace(/Sandhi-\([^)]*\)/, 'Sandhi-(Muka Datar-SeragamSekolah)');
            if (fallback !== character.src) el.portraitImg.src = fallback;
        };
        el.portraitImg.src = character.src;
    }

    function renderChoices(choices) {
        if (!choices || !choices.length) {
            el.choices.style.display = 'none';
            el.choices.classList.remove('show');
            el.choices.innerHTML = '';
            return;
        }
        el.choices.innerHTML = choices.map((c, i) =>
            `<button class="vn-choice-btn" data-idx="${i}">${c.label}</button>`
        ).join('');
        el.choices.style.display = 'flex';
        // reflow supaya animasi 'show' ke-trigger ulang tiap kali muncul
        void el.choices.offsetWidth;
        el.choices.classList.add('show');
        el.choices.querySelectorAll('.vn-choice-btn').forEach((btn, i) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                goToChoice(choices[i]);
            });
        });
    }

    function goToChoice(choice) {
        // Simpan "keputusan" pemain kalau pilihan ini punya flag (misal rute cewek/cowok)
        if (choice.flag) {
            Object.entries(choice.flag).forEach(([key, value]) => VNSave.setFlag(key, value));
        }

        // Tujuan bisa beda tergantung flag yang udah kesimpen sebelumnya
        // (misal: udah pernah pilih rute cowok di episode lain -> tujuan beda)
        let destination = choice.next;
        if (choice.condNext && choice.condNext.length) {
            const flags = VNSave.getFlags();
            const matched = choice.condNext.find(cond =>
                Object.entries(cond.when).every(([k, v]) => flags[k] === v)
            );
            if (matched) destination = matched.next;
        }

        if (destination && destination.startsWith('__scene:')) {
            currentSceneKey = destination.replace('__scene:', '');
            currentIndex = 0;
            transitionAndType();
        } else if (destination) {
            goToEpisode(destination);
        }
    }

    function typeText(step) {
        clearInterval(typingTimer);
        typing = true;
        el.typingText.textContent = '';
        el.cursor.style.display = 'inline-block';
        el.next.classList.remove('show');
        el.choices.style.display = 'none';
        el.choices.classList.remove('show');

        if (step.speaker) {
            el.bubbleName.textContent = step.speaker;
            el.bubbleName.style.display = 'inline-block';
        } else {
            el.bubbleName.style.display = 'none';
        }

        applyCharacter(step.character);

        if (step.action) {
            el.bubbleTextP.classList.add('vn-action');
        } else {
            el.bubbleTextP.classList.remove('vn-action');
        }

        const text = step.text || '';
        let i = 0;
        typingTimer = setInterval(() => {
            if (i < text.length) {
                el.typingText.textContent += text.charAt(i);
                i++;
            } else {
                clearInterval(typingTimer);
                typing = false;
                el.cursor.style.display = 'none';
                if (step.choices && step.choices.length) {
                    // Jeda 1.5 detik sebelum pilihan muncul, biar ga langsung nyeplak.
                    typing = true;
                    setTimeout(() => {
                        typing = false;
                        renderChoices(step.choices);
                    }, 1500);
                } else {
                    el.next.classList.add('show');
                }
            }
        }, 40);
    }

    function startDialog() {
        el.dialogGroup.classList.add('show');
        const dialogs = getActiveDialogs();
        typeText(dialogs[currentIndex]);
    }

    function transitionAndType() {
        const dialogs = getActiveDialogs();
        typeText(dialogs[currentIndex]);
    }

    function next() {
        if (typing) return;
        const dialogs = getActiveDialogs();
        currentIndex++;
        if (currentIndex < dialogs.length) {
            transitionAndType();
            return;
        }

        // Cek apakah scene ini punya rute khusus (misal: pilihan C -> pesan moral -> game over)
        const override = episodeData.sceneNext && currentSceneKey
            ? episodeData.sceneNext[currentSceneKey]
            : null;

        if (override === '__end') {
            window.location.href = 'index.html';
        } else if (override && override.startsWith('__scene:')) {
            currentSceneKey = override.replace('__scene:', '');
            currentIndex = 0;
            transitionAndType();
        } else if (override) {
            goToEpisode(override);
        } else if (episodeData.next) {
            goToEpisode(episodeData.next);
        } else {
            window.location.href = 'index.html';
        }
    }

    function goToEpisode(episodeKey) {
        VNSave.markComplete(episodeKey);
        el.fade.classList.add('active');
        setTimeout(() => {
            const params = new URLSearchParams(window.location.search);
            const chapter = params.get('chapter') || '1';
            window.location.href = `play.html?chapter=${chapter}&episode=${episodeKey.replace('epsd_', '')}`;
        }, 650);
    }

    function bindInput() {
        el.bubble.addEventListener('click', (e) => {
            if (e.target.closest('.vn-choice-btn')) return;
            next();
        });
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.code === 'Enter') next();
        });
    }

    function init(chapter, episode) {
        cacheEls();
        bindInput();
        loadEpisode(chapter, episode);
    }

    return { init };
})();
