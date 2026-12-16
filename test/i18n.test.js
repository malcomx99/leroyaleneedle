'use strict';
/*
 * Translation completeness: every string must exist in Arabic, English and French,
 * and every key used by the pages must be defined. Run with: npm test
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const catalog = require('../catalog');

// Load the browser scripts into a fake window
global.window = {};
global.document = {};
new Function('window', 'document', read('assets/i18n.js'))(global.window, global.document);
new Function('window', read('assets/site-strings.js'))(global.window);
const STR = global.window.LR.strings;
const LANGS = ['ar', 'en', 'fr'];

test('the shared UI dictionary has the same keys in ar, en and fr', () => {
    // 'ar' also carries a few storefront (js.*) strings that live in site-strings.js
    const base = Object.keys(STR.en).filter(k => !k.startsWith('js.') && !/^(site\.|nav\.|hero\.|shop\.|viewer\.|heritage\.|how\.|about\.|contact\.|custom\.|footer\.)/.test(k));
    for (const lang of LANGS) {
        const missing = base.filter(k => STR[lang][k] === undefined);
        assert.deepEqual(missing, [], `${lang} is missing keys`);
    }
});

test('storefront strings exist in en and fr for every data-i18n key in index.html', () => {
    const html = read('index.html');
    const keys = new Set([...html.matchAll(/data-i18n(?:-placeholder|-aria)?="([^"]+)"/g)].map(m => m[1]));
    assert.ok(keys.size > 50, 'expected many translatable elements');
    for (const key of keys) {
        for (const lang of ['en', 'fr']) assert.notEqual(STR[lang][key], undefined, `${lang}: ${key}`);
    }
    for (const key of Object.keys(STR.en).filter(k => k.startsWith('js.'))) {
        for (const lang of LANGS) assert.notEqual(STR[lang][key], undefined, `${lang}: ${key}`);
    }
    // the same {placeholders} in every language
    for (const key of Object.keys(STR.en)) {
        const placeholders = s => (String(s).match(/\{\w+\}/g) || []).sort().join();
        for (const lang of ['ar', 'fr']) {
            if (STR[lang][key] !== undefined) assert.equal(placeholders(STR[lang][key]), placeholders(STR.en[key]), `${lang}: ${key}`);
        }
    }
});

test('every t("...") key used by the page scripts exists in all three languages', () => {
    const used = new Set();
    for (const file of ['assets/order-status.js', 'assets/pay.js', 'assets/order-form.js', 'admin/admin.js', 'index.html']) {
        // a key ending in "." is a dynamic family such as t('admin.notif.' + status); those are covered below
        for (const m of read(file).matchAll(/\bt\('([a-z][\w.]*)'/g)) if (!m[1].endsWith('.')) used.add(m[1]);
    }
    // dynamic families
    for (const s of catalog.STATUSES) { used.add(`status.${s}`); used.add(`track.explain.${s}`); }
    for (const ev of ['created', 'approved', 'changes_requested', 'rejected', 'reopen', 'payment_started', 'paid', 'status']) used.add(`ev.${ev}`);
    for (const n of ['sent', 'failed', 'not_configured']) used.add(`admin.notif.${n}`);
    for (const c of ['whatsapp', 'phone', 'email']) used.add(`form.contact.${c}`);
    for (const e of ['required', 'invalid', 'too_long']) used.add(`err.${e}`);

    for (const key of used) {
        for (const lang of LANGS) {
            const value = [STR[lang][key], STR.en[key]].find(v => v !== undefined);
            assert.notEqual(value, undefined, `${key} is not defined`);
            if (lang !== 'ar') assert.notEqual(STR[lang][key], undefined, `${lang}: ${key}`);
        }
    }
});

test('the catalog is fully translated (products, categories, fields)', () => {
    for (const product of [...catalog.PRODUCTS, catalog.CUSTOM_PRODUCT]) {
        for (const field of ['name', 'desc', 'en', 'descEn', 'fr', 'descFr']) {
            assert.ok(product[field] && product[field].trim(), `${product.id}.${field}`);
        }
        for (const lang of LANGS) assert.ok(catalog.productText(product, lang).name);
        assert.ok(fs.existsSync(path.join(ROOT, 'images', `${product.id}.jpg`)) || product.id === 'custom', `${product.id} has no photo`);
    }
    for (const c of catalog.CATEGORIES) for (const lang of LANGS) assert.ok(c[lang], `${c.id}.${lang}`);
    for (const [cat, specs] of Object.entries(catalog.FIELDS)) {
        for (const spec of specs) {
            for (const lang of LANGS) {
                assert.ok(spec.label[lang], `${cat}.${spec.key}.label.${lang}`);
                for (const o of spec.options || []) assert.ok(o[lang], `${cat}.${spec.key}.${o.v}.${lang}`);
            }
        }
    }
});
