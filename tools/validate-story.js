#!/usr/bin/env node
/**
 * validate-story.js — memeriksa semua episode sebelum di-commit.
 *   node tools/validate-story.js        (atau: npm run validate)
 *
 * ERROR  (exit code 1): JSON rusak/kosong, background tak ada, tujuan `next` tak ada,
 *                       scene yang dirujuk tak ada, BGM/SFX tak dikenal, struktur pilihan salah.
 * WARN                 : sprite karakter tak ada (engine pakai gambar cadangan), episode yatim,
 *                       pilihan bukan di baris terakhir scene.
 * Tanpa dependensi (hanya Node >= 18).
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const errors = [], warns = [];
const err = (ep, msg) => errors.push(`[${ep}] ${msg}`);
const warn = (ep, msg) => warns.push(`[${ep}] ${msg}`);
const exists = (p) => fs.existsSync(path.join(ROOT, p));

function listNames(dir) {
    try { return fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.mp3')).map(f => f.replace(/\.mp3$/, '')); }
    catch (e) { return []; }
}
const BGM = new Set(listNames('src/audio/bgm'));
const SFX = new Set(listNames('src/audio/sfx'));

let manifest;
try { manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/chapters.json'), 'utf8')); }
catch (e) { console.error('ERROR data/chapters.json tidak bisa dibaca:', e.message); process.exit(1); }

const keys = new Set();
manifest.chapters.forEach(ch => ch.episodes.forEach(ep => keys.add(`${ch.id}:${ep.key}`)));
const referenced = new Set();
const decisionIds = new Set();
const storyId = value => typeof value === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(value)
    && !['constructor', 'prototype'].includes(value);
const usedImages = new Set();
let totalEpisodes = 0, totalLines = 0;

function checkStep(ep, where, step, isLast, scenes, chId) {
    if (typeof step.text !== 'string' || !step.text.trim()) err(ep, `${where}: "text" kosong`);
    totalLines++;
    function checkCondition(condition, location) {
        if (!condition || typeof condition !== 'object' || Array.isArray(condition)) {
            err(ep, `${location}: kondisi harus berupa objek`); return;
        }
        if (condition.when !== undefined && (!condition.when || typeof condition.when !== 'object' || Array.isArray(condition.when)))
            err(ep, `${location}: when harus berupa objek`);
        Object.entries(condition.whenDecision || {}).forEach(([id, option]) => {
            if (!storyId(id) || !storyId(option)) err(ep, `${location}: ID keputusan tidak valid`);
        });
        Object.entries(condition.whenRelationship || {}).forEach(([key, range]) => {
            if (!storyId(key) || !range || typeof range !== 'object' ||
                (range.gte === undefined && range.lte === undefined) ||
                [range.gte, range.lte].some(v => v !== undefined && !Number.isInteger(v)) ||
                (range.gte !== undefined && range.lte !== undefined && range.gte > range.lte))
                err(ep, `${location}: rentang hubungan tidak valid untuk ${key}`);
        });
    }
    if (step.condition !== undefined) checkCondition(step.condition, where);
    if (step.character) {
        if (!step.character.src) err(ep, `${where}: character tanpa "src"`);
        else {
            usedImages.add(step.character.src);
            if (!exists(step.character.src)) warn(ep, `${where}: sprite tidak ada -> ${step.character.src}`);
        }
        if (!step.character.key) warn(ep, `${where}: character tanpa "key" (warna bubble default)`);
    }
    if (step.background) { usedImages.add(step.background); if (!exists(step.background)) err(ep, `${where}: background tidak ada -> ${step.background}`); }
    if (step.bgm && !BGM.has(step.bgm)) err(ep, `${where}: bgm tidak dikenal "${step.bgm}" (ada: ${[...BGM].join(', ')})`);
    if (step.sfx) (Array.isArray(step.sfx) ? step.sfx : [step.sfx]).forEach(s => { if (!SFX.has(s)) err(ep, `${where}: sfx tidak dikenal "${s}" (ada: ${[...SFX].join(', ')})`); });
    if (step.choices) {
        const options = new Set();
        const ids = new Set(step.choices.map(c => c.decisionId).filter(Boolean));
        if (ids.size > 1) err(ep, `${where}: semua opsi harus memakai decisionId yang sama`);
        for (const id of ids) {
            if (decisionIds.has(id)) err(ep, `${where}: decisionId duplikat ${id}`);
            decisionIds.add(id);
        }
        if (!isLast) warn(ep, `${where}: pilihan sebaiknya di baris terakhir scene`);
        if (!Array.isArray(step.choices) || step.choices.length < 2) err(ep, `${where}: "choices" butuh minimal 2 opsi`);
        (step.choices || []).forEach((c, i) => {
            const w = `${where} pilihan #${i + 1}`;
            if (!c.label) err(ep, `${w}: tanpa "label"`);
            if (ids.size || c.optionId || c.relationships) {
                if (!storyId(c.decisionId) || !storyId(c.optionId) || options.has(c.optionId))
                    err(ep, `${w}: decisionId/optionId tidak valid atau optionId duplikat`);
                options.add(c.optionId);
            }
            if (c.relationships !== undefined) {
                if (!c.relationships || typeof c.relationships !== 'object' || Array.isArray(c.relationships) ||
                    Object.keys(c.relationships).length > 32 ||
                    Object.entries(c.relationships).some(([key, n]) => !storyId(key) || !Number.isInteger(n) || Math.abs(n) > 100))
                    err(ep, `${w}: relationships harus berisi ID karakter dan bilangan bulat -100 sampai 100`);
            }
            if (!c.next && !c.condNext) err(ep, `${w}: tanpa "next"`);
            [c.next, ...(c.condNext || []).map(x => x.next)].filter(Boolean).forEach(t => checkTarget(ep, w, t, scenes, chId));
            (c.condNext || []).forEach(x => {
                if (!x.when && !x.whenDecision && !x.whenRelationship) err(ep, `${w}: condNext butuh kondisi`);
                if (!x.next) err(ep, `${w}: condNext butuh next`);
                checkCondition(x, w);
            });
        });
    }
}

function checkTarget(ep, where, target, scenes, chId) {
    if (target.startsWith('__scene:')) {
        const s = target.slice(8);
        if (!scenes || !scenes[s]) err(ep, `${where}: scene "${s}" tidak ada`);
        else if (!scenes[s].length) err(ep, `${where}: scene "${s}" kosong`);
    } else {
        const cross = /^ch([A-Za-z0-9_-]+):(epsd_[A-Za-z0-9_-]+)$/.exec(target);
        const dest = cross ? `${cross[1]}:${cross[2]}` : `${chId}:${target}`;
        referenced.add(dest);
        if (!keys.has(dest)) err(ep, `${where}: episode tujuan "${target}" tidak ada di data/chapters.json`);
    }
}

manifest.chapters.forEach(ch => ch.episodes.forEach(epMeta => {
    const label = `ch${ch.id}/${epMeta.key}`;
    const file = `data/chapter${ch.id}/epsd${epMeta.id}.json`;
    totalEpisodes++;
    if (!exists(file)) return err(label, `file tidak ada: ${file}`);
    const raw = fs.readFileSync(path.join(ROOT, file), 'utf8');
    if (!raw.trim()) return err(label, `file KOSONG: ${file}`);
    let d;
    try { d = JSON.parse(raw); } catch (e) { return err(label, `JSON rusak: ${e.message}`); }

    if (!d.background) err(label, 'tanpa "background"');
    else { usedImages.add(d.background); if (!exists(d.background)) err(label, `background tidak ada -> ${d.background}`); }
    if (d.bgm && !BGM.has(d.bgm)) err(label, `bgm tidak dikenal "${d.bgm}"`);
    if (!d.dialogs && !d.scenes) return err(label, 'butuh "dialogs" atau "scenes"');
    if (d.scenes) {
        if (!d.start) err(label, '"scenes" butuh "start"');
        else if (!d.scenes[d.start]) err(label, `scene start "${d.start}" tidak ada`);
        Object.entries(d.scenes).forEach(([k, list]) => {
            if (!Array.isArray(list) || !list.length) return err(label, `scene "${k}" kosong`);
            list.forEach((s, i) => checkStep(label, `scene ${k}[${i}]`, s, i === list.length - 1, d.scenes, ch.id));
        });
    } else {
        d.dialogs.forEach((s, i) => checkStep(label, `dialog[${i}]`, s, i === d.dialogs.length - 1, null, ch.id));
    }
    if (d.next) checkTarget(label, '"next"', d.next, d.scenes, ch.id);
    Object.entries(d.sceneNext || {}).forEach(([from, to]) => {
        if (!d.scenes || !d.scenes[from]) err(label, `sceneNext: scene asal "${from}" tidak ada`);
        if (to !== '__end') checkTarget(label, `sceneNext[${from}]`, to, d.scenes, ch.id);
    });
}));

// episode yatim: bukan episode pertama dan tidak ada yang menunjuk
const firstKey = manifest.chapters[0].episodes[0].key;
keys.forEach(k => { const [, key] = k.split(':'); if (!referenced.has(k) && key !== firstKey && !/^epsd_\d+$/.test(key)) warn(key, 'tidak dirujuk episode mana pun (hanya bisa dibuka dari menu)'); });

// aset tak terpakai (info)
const info = [];
(function walk(dir) {
    fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).forEach(f => {
        const rel = dir + '/' + f.name;
        if (f.isDirectory()) walk(rel);
        else if (/\.(png|jpe?g|webp)$/i.test(f.name) && !usedImages.has(rel)) info.push(rel);
    });
})('src/images');

console.log(`Diperiksa: ${totalEpisodes} episode, ${totalLines} baris dialog.\n`);
if (errors.length) { console.log('ERROR:'); errors.forEach(e => console.log('  ✗ ' + e)); console.log(''); }
if (warns.length) { console.log('PERINGATAN:'); warns.forEach(w => console.log('  ! ' + w)); console.log(''); }
if (info.length) { console.log(`INFO: ${info.length} gambar belum dipakai di cerita mana pun:`); info.slice(0, 15).forEach(i => console.log('  · ' + i)); if (info.length > 15) console.log(`  · ...dan ${info.length - 15} lagi`); console.log(''); }
console.log(errors.length ? `GAGAL: ${errors.length} error.` : 'OK: tidak ada error.');
process.exit(errors.length ? 1 : 0);
