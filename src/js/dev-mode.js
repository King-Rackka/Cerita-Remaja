/* Development tools are enabled only by the server's VN_MODE setting. */
const VNDev = (() => {
    const isSession = /(?:^|\/)play\.html$/.test(location.pathname)
        && new URLSearchParams(location.search).get('dev') === '1';
    const storageKey = 'vn_dev_data_v1';
    let configPromise;
    let manifestPromise;
    function enabled() {
        if (!configPromise) configPromise = fetch('api/client-config.php', { cache: 'no-store' })
            .then(res => res.ok ? res.json() : null)
            .then(config => config?.development === true)
            .catch(() => false);
        return configPromise;
    }
    const available = item => item && !['draft', 'soon', 'locked'].includes(item.status);
    function manifest() {
        if (!manifestPromise) manifestPromise = fetch('data/chapters.json', { cache: 'no-cache' })
            .then(res => { if (!res.ok) throw new Error('Daftar cerita gagal dimuat.'); return res.json(); })
            .then(data => data.chapters);
        return manifestPromise;
    }
    async function published(chapter, episode) {
        const chapters = await manifest();
        const ch = chapters.find(c => String(c.id) === String(chapter));
        return Boolean(available(ch) && available(ch.episodes.find(e => String(e.id) === String(episode))));
    }
    function chaptersWithAccess(chapters, isComplete) {
        let previousComplete = true;
        return chapters.map(ch => {
            const playable = (ch.episodes || []).filter(available);
            const unlocked = previousComplete && available(ch) && playable.length > 0;
            const groups = new Map();
            playable.forEach(ep => {
                const group = ep.progressGroup || String(ep.id).replace(/^([0-9]+)[a-z]+$/i, '$1_branch');
                groups.set(group, Boolean(groups.get(group) || isComplete(VNStory.episodeKey(ch.id, ep.id))));
            });
            previousComplete = unlocked && groups.size > 0 && [...groups.values()].every(Boolean);
            return { ...ch, status: unlocked ? ch.status : 'locked' };
        });
    }
    function canEnter(chapters, chapter, episode, lastEpisode, slot, isComplete) {
        const entries = chaptersWithAccess(chapters, isComplete);
        const ch = entries.find(c => String(c.id) === String(chapter));
        const ep = ch?.episodes.find(e => String(e.id) === String(episode));
        if (!available(ep)) return false;
        const key = VNStory.episodeKey(chapter, episode);
        if (slot && String(slot.chapter) === String(chapter) && String(slot.episode) === String(episode)) return true;
        if (lastEpisode === key) return true;
        return available(ch) && String(ch.episodes.find(available)?.id) === String(episode);
    }
    return { isSession, storageKey, enabled, manifest, published, available, chaptersWithAccess, canEnter };
})();
