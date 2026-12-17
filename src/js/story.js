/* Story decisions are stored as an ordered ledger. Relationship totals are
   derived from it, so replaying the same decision cannot award points twice. */
const VNStory = (() => {
    const ID = /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/;
    const validId = value => typeof value === 'string' && ID.test(value)
        && !['__proto__', 'prototype', 'constructor'].includes(value);

    function effects(value) {
        const result = {};
        if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
        Object.entries(value).slice(0, 32).forEach(([key, delta]) => {
            if (validId(key) && Number.isInteger(delta) && Math.abs(delta) <= 100) result[key] = delta;
        });
        return result;
    }

    function normalize(value) {
        const decisions = [], seen = new Set();
        for (const item of (Array.isArray(value?.decisions) ? value.decisions : []).slice(0, 500)) {
            if (!item || !validId(item.id) || !validId(item.option) || seen.has(item.id)) continue;
            seen.add(item.id);
            decisions.push({ id: item.id, option: item.option, relationships: effects(item.relationships) });
        }
        return { decisions };
    }

    function choose(story, choice) {
        const next = normalize(story);
        if (!validId(choice?.decisionId) || !validId(choice?.optionId)) return next;
        const index = next.decisions.findIndex(d => d.id === choice.decisionId);
        if (index >= 0 && next.decisions[index].option === choice.optionId) return next;
        // Changing an earlier decision invalidates subsequent decisions.
        if (index >= 0) next.decisions.splice(index);
        if (next.decisions.length < 500) {
            next.decisions.push({ id: choice.decisionId, option: choice.optionId, relationships: effects(choice.relationships) });
        }
        return next;
    }

    function score(story, character) {
        if (!validId(character)) return 0;
        return normalize(story).decisions.reduce((sum, decision) =>
            sum + (Object.hasOwn(decision.relationships, character) ? decision.relationships[character] : 0), 0);
    }

    function matches(condition, story, flags = {}) {
        if (!condition) return true;
        if (Object.entries(condition.when || {}).some(([key, value]) => flags[key] !== value)) return false;
        const decisions = normalize(story).decisions;
        if (Object.entries(condition.whenDecision || {}).some(([id, option]) =>
            !decisions.some(d => d.id === id && d.option === option))) return false;
        return Object.entries(condition.whenRelationship || {}).every(([character, range]) => {
            if (!validId(character) || !range || typeof range !== 'object') return false;
            const points = score(story, character);
            return (range.gte === undefined || points >= range.gte)
                && (range.lte === undefined || points <= range.lte);
        });
    }

    function episodeKey(chapter, episode) {
        return String(chapter) === '1' ? 'epsd_' + episode : 'ch' + chapter + '_epsd_' + episode;
    }

    function parseEpisodeKey(key, defaultChapter = '1') {
        const match = /^(?:ch([A-Za-z0-9_-]+)_)?epsd_([A-Za-z0-9_-]+)$/.exec(String(key || ''));
        return match ? { chapter: match[1] || String(defaultChapter), episode: match[2] } : null;
    }

    function target(chapter, value) {
        const cross = /^ch([A-Za-z0-9_-]+):(epsd_[A-Za-z0-9_-]+)$/.exec(String(value || ''));
        const dest = cross ? parseEpisodeKey(cross[2], cross[1]) : parseEpisodeKey(value, chapter);
        if (!dest) return null;
        return { ...dest, key: episodeKey(dest.chapter, dest.episode) };
    }

    return { normalize, choose, score, matches, episodeKey, parseEpisodeKey, target };
})();
