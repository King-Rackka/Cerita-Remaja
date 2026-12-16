const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/js/story.js'), 'utf8');
const story = vm.runInNewContext(source + '\nVNStory');
const plain = value => JSON.parse(JSON.stringify(value));

test('choice effects persist once and conditions use recorded decisions', () => {
    const choice = { decisionId: 'ch1_duduk', optionId: 'yoga', relationships: { yoga: 10 } };
    const first = story.choose({}, choice);
    const repeated = story.choose(first, choice);
    assert.equal(story.score(repeated, 'yoga'), 10);
    assert.equal(story.matches({ whenDecision: { ch1_duduk: 'yoga' }, whenRelationship: { yoga: { gte: 10 } } }, repeated), true);
    assert.equal(story.matches({ whenRelationship: { yoga: { gte: 11 } } }, repeated), false);
});

test('changing a decision removes later relationship effects', () => {
    let state = story.choose({}, { decisionId: 'seat', optionId: 'yoga', relationships: { yoga: 10 } });
    state = story.choose(state, { decisionId: 'talk', optionId: 'yes', relationships: { yoga: 5 } });
    state = story.choose(state, { decisionId: 'seat', optionId: 'zafira', relationships: { zafira: 10 } });
    assert.equal(story.score(state, 'yoga'), 0);
    assert.equal(story.score(state, 'zafira'), 10);
    assert.equal(state.decisions.length, 1);
    assert.deepEqual(plain(story.normalize(JSON.parse(JSON.stringify(state)))), plain(state));
});

test('episode destinations preserve chapter identity', () => {
    assert.deepEqual(plain(story.target('1', 'epsd_3a')), { chapter: '1', episode: '3a', key: 'epsd_3a' });
    assert.deepEqual(plain(story.target('1', 'ch2:epsd_1')), { chapter: '2', episode: '1', key: 'ch2_epsd_1' });
    assert.deepEqual(plain(story.parseEpisodeKey('ch2_epsd_1')), { chapter: '2', episode: '1' });
    assert.equal(story.target('1', '__end'), null);
});
