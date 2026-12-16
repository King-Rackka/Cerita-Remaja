const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '../src/js', name), 'utf8');
const context = vm.createContext({
    location: { pathname: '/play.html', search: '?dev=1' },
    URLSearchParams,
    fetch: async () => ({ ok: true, json: async () => ({ development: false }) })
});
vm.runInContext(read('story.js') + '\n' + read('dev-mode.js') + '\nthis.tools = VNDev;', context);
const dev = context.tools;
const chapters = [
    { id: '1', episodes: [{ id: '1' }, { id: '2' }, { id: '3', status: 'draft' }] },
    { id: '2', episodes: [{ id: '1' }] }
];
test('production config disables development tools', async () => {
    assert.equal(await dev.enabled(), false);
    assert.equal(dev.isSession, true);
});
test('normal entry allows continuation and unlocked chapter starts', () => {
    const none = () => false;
    assert.equal(dev.canEnter(chapters, '1', '1', null, null, none), true);
    assert.equal(dev.canEnter(chapters, '1', '2', null, null, none), false);
    assert.equal(dev.canEnter(chapters, '1', '2', 'epsd_2', null, none), true);
    assert.equal(dev.canEnter(chapters, '1', '3', 'epsd_3', null, none), false);
    assert.equal(dev.canEnter(chapters, '2', '1', null, null, none), false);
    assert.equal(dev.canEnter(chapters, '2', '1', null, null, key => ['epsd_1', 'epsd_2'].includes(key)), true);
});

test('development saves stay in the tab and never sync to an account', async () => {
    const storage = initial => {
        const values = new Map(Object.entries(initial));
        return {
            getItem: key => values.get(key) ?? null,
            setItem: (key, value) => values.set(key, value),
            removeItem: key => values.delete(key)
        };
    };
    const local = storage({ vn_data_v2: 'player-data' }), session = storage({});
    const sandbox = vm.createContext({
        location: { pathname: '/play.html', search: '?dev=1' }, URLSearchParams,
        localStorage: local, sessionStorage: session,
        window: { addEventListener() {} }, document: { addEventListener() {} },
        VNAuth: { isLoggedIn: () => true },
        setTimeout: () => 1, clearTimeout() {},
        fetch: () => { throw new Error('Unexpected network sync'); }
    });
    vm.runInContext(read('story.js') + '\n' + read('dev-mode.js') + '\n' + read('save.js') + '\nthis.save = VNSave;', sandbox);
    sandbox.save.applyChoice({ decisionId: 'seat', optionId: 'yoga', relationships: { yoga: 10 } });
    sandbox.save.flush();
    await sandbox.save.push();
    assert.equal(local.getItem('vn_data_v2'), 'player-data');
    assert.equal(JSON.parse(session.getItem('vn_dev_data_v1')).story.decisions[0].option, 'yoga');
});
