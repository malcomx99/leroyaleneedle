'use strict';
/*
 * End-to-end tests: start the real server on a temporary database and drive the
 * whole order workflow over HTTP.   npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PORT = 41000 + Math.floor(Math.random() * 2000);
const BASE = `http://127.0.0.1:${PORT}`;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'lr-test-'));
const ENV = {
    ...process.env,
    PORT: String(PORT), HOST: '127.0.0.1', PUBLIC_URL: BASE,
    DB_FILE: path.join(TMP, 'test.db'),
    OWNER_WHATSAPP: '14165550100',
    WHATSAPP_TOKEN: '', WHATSAPP_PHONE_NUMBER_ID: '', ORDER_RATE_LIMIT: '1000',
    PAYMENT_PROVIDER: 'manual', PAYMENT_ETRANSFER_EMAIL: 'pay@example.com'
};
let server;

before(async () => {
    const made = spawnSync(process.execPath, ['-e', "require('./server/auth').createAdmin('owner', 'correct horse battery')"], { cwd: ROOT, env: ENV });
    assert.equal(made.status, 0, String(made.stderr));
    server = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, env: ENV });
    await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('server did not start')), 10000);
        server.stdout.on('data', chunk => { if (String(chunk).includes('is running')) { clearTimeout(timer); resolve(); } });
        server.on('exit', code => reject(new Error(`server exited early (${code})`)));
    });
});

after(async () => {
    const exited = new Promise(resolve => server.once('exit', resolve));
    server.kill();
    await exited;
    fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

// ---- helpers -------------------------------------------------------------------------
async function api(method, url, { body, cookie, csrf, headers = {} } = {}) {
    const res = await fetch(BASE + url, {
        method,
        headers: {
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            ...(cookie ? { Cookie: cookie } : {}),
            ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
            ...headers
        },
        body: body !== undefined ? JSON.stringify(body) : undefined
    });
    let data = null;
    try { data = await res.json(); } catch { /* not json */ }
    return { status: res.status, data, setCookie: res.headers.get('set-cookie') };
}

async function loginAdmin() {
    const res = await api('POST', '/api/admin/login', { body: { username: 'owner', password: 'correct horse battery' } });
    assert.equal(res.status, 200);
    const cookie = res.setCookie.split(';')[0];
    const me = await api('GET', '/api/admin/me', { cookie });
    return { cookie, csrf: me.data.csrf };
}

const validOrder = (overrides = {}) => ({
    productId: 'grad-1',
    quantity: 1,
    customization: { text: 'Dr. Noor', font: 'both', year: '2026', thread: 'gold', major: 'Medicine' },
    customer: { name: 'Noor Test', phone: '416 555 0199', email: 'noor@example.com', preferredContact: 'whatsapp' },
    notes: 'Please use a gold tassel',
    lang: 'ar',
    ...overrides
});

async function createOrder(overrides) {
    const res = await api('POST', '/api/orders', { body: validOrder(overrides) });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    const token = new URL(res.data.trackUrl, BASE).searchParams.get('token');
    return { number: res.data.number, token };
}

const adminFindId = async (admin, number) => {
    const list = await api('GET', `/api/admin/orders?q=${number}`, { cookie: admin.cookie });
    return list.data.orders.find(o => o.number === number).id;
};

// ---- customer side -------------------------------------------------------------------
test('new orders are saved as Pending Approval and cannot be paid', async () => {
    const { number, token } = await createOrder();
    assert.match(number, /^LR-\d+$/);

    const view = await api('GET', `/api/orders/track/${token}`);
    assert.equal(view.status, 200);
    assert.equal(view.data.status, 'pending_approval');
    assert.equal(view.data.canPay, false);
    assert.equal(view.data.payUrl, null);
    assert.equal(view.data.estimatedCents, 3500);
    assert.ok(view.data.customization.some(r => r.value === 'Dr. Noor'));

    const pay = await api('POST', `/api/orders/track/${token}/pay`, { body: {} });
    assert.equal(pay.status, 403);
    assert.equal(pay.data.error, 'payment_not_allowed');
});

test('the server computes the price; the browser cannot set it', async () => {
    const { token } = await createOrder({ price: 1, estimatedCents: 1, quantity: 2 });
    const view = await api('GET', `/api/orders/track/${token}`);
    assert.equal(view.data.estimatedCents, 7000);
});

test('order validation reports field errors', async () => {
    const res = await api('POST', '/api/orders', { body: { productId: 'nope', customer: {}, customization: {} } });
    assert.equal(res.status, 422);
    assert.equal(res.data.fields.productId, 'invalid');
    assert.equal(res.data.fields['customer.name'], 'required');
    assert.equal(res.data.fields['customer.phone'], 'required');

    const bad = await api('POST', '/api/orders', { body: validOrder({ customization: { text: 'x', font: 'klingon', year: '2026', thread: 'gold' } }) });
    assert.equal(bad.status, 422);
    assert.equal(bad.data.fields['customization.font'], 'invalid');

    const phone = await api('POST', '/api/orders', { body: validOrder({ customer: { name: 'A', phone: '12' } }) });
    assert.equal(phone.data.fields['customer.phone'], 'invalid');
});

test('unknown or malformed tracking tokens return 404', async () => {
    assert.equal((await api('GET', '/api/orders/track/not-a-real-token-at-all-123456')).status, 404);
    assert.equal((await api('GET', '/api/orders/track/..%2F..%2Fetc')).status, 404);
});

test('honeypot submissions are not stored', async () => {
    const before = (await api('GET', '/api/health')).status;
    const res = await api('POST', '/api/orders', { body: { ...validOrder(), website: 'http://spam.example' } });
    assert.equal(res.status, 201);
    assert.equal(res.data.number, 'LR-0000');
    assert.equal(before, 200);
});

// ---- admin security --------------------------------------------------------------------
test('admin API requires authentication, a CSRF token and a same-origin request', async () => {
    assert.equal((await api('GET', '/api/admin/orders')).status, 401);
    assert.equal((await api('POST', '/api/admin/orders/1/approve', { body: {} })).status, 401);

    const admin = await loginAdmin();
    const { number } = await createOrder();
    const id = await adminFindId(admin, number);

    const noCsrf = await api('POST', `/api/admin/orders/${id}/reject`, { body: {}, cookie: admin.cookie });
    assert.equal(noCsrf.status, 403);

    const crossSite = await api('POST', `/api/admin/orders/${id}/reject`, {
        body: {}, cookie: admin.cookie, csrf: admin.csrf, headers: { Origin: 'https://evil.example' }
    });
    assert.equal(crossSite.status, 403);
});

test('session cookie is HttpOnly and SameSite=Strict', async () => {
    const res = await api('POST', '/api/admin/login', { body: { username: 'owner', password: 'correct horse battery' } });
    assert.equal(res.status, 200);
    assert.match(res.setCookie, /HttpOnly/);
    assert.match(res.setCookie, /SameSite=Strict/);
    assert.equal((await fetch(`${BASE}/api/admin/me`)).status, 401);
});

// ---- full workflow -----------------------------------------------------------------------
test('approve -> pay now -> owner confirms payment -> production -> delivered', async () => {
    const admin = await loginAdmin();
    const { number, token } = await createOrder();
    const id = await adminFindId(admin, number);
    const post = (action, body = {}) => api('POST', `/api/admin/orders/${id}/${action}`, { body, cookie: admin.cookie, csrf: admin.csrf });

    // The owner sees everything, including the notification that was queued for them
    const detail = await api('GET', `/api/admin/orders/${id}`, { cookie: admin.cookie });
    assert.equal(detail.data.status, 'pending_approval');
    assert.equal(detail.data.customer.phone, '+14165550199');
    assert.ok(detail.data.customization.en.some(r => r.label === 'Graduation year' && r.value === '2026'));
    assert.ok(detail.data.notifications.some(n => n.audience === 'owner' && n.template === 'owner_new_order' && n.body.includes(number)));

    // Approving needs a price (grad-1 has a catalog price, so the default works) and a valid transition
    const approved = await post('approve', { finalPrice: 42.5, message: 'Ready to go!' });
    assert.equal(approved.status, 200, JSON.stringify(approved.data));
    assert.equal(approved.data.order.status, 'approved');
    assert.equal(approved.data.order.finalCents, 4250);
    assert.ok(approved.data.order.notifications.some(n => n.template === 'customer_approved' && n.body.includes('/pay.html?token=')));

    // Customer now sees the Pay Now button
    const view = await api('GET', `/api/orders/track/${token}`);
    assert.equal(view.data.status, 'approved');
    assert.equal(view.data.canPay, true);
    assert.equal(view.data.finalCents, 4250);
    assert.equal(view.data.ownerMessage, 'Ready to go!');

    // Paying starts a payment but does NOT mark the order paid
    const pay = await api('POST', `/api/orders/track/${token}/pay`, { body: { lang: 'en' } });
    assert.equal(pay.status, 200);
    assert.equal(pay.data.display.type, 'instructions');
    assert.equal(pay.data.display.amount, 4250);
    assert.equal(pay.data.display.reference, number);
    assert.equal((await api('GET', `/api/orders/track/${token}`)).data.status, 'awaiting_payment');

    // The owner cannot skip payment verification by setting production statuses
    const early = await post('advance', { status: 'in_production' });
    assert.equal(early.status, 409);
    const fakePaid = await post('advance', { status: 'paid' });
    assert.equal(fakePaid.status, 409);

    // Owner confirms receipt -> Paid
    const paid = await post('confirm-payment', { reference: 'ETR-123' });
    assert.equal(paid.status, 200, JSON.stringify(paid.data));
    assert.equal(paid.data.order.status, 'paid');
    assert.equal(paid.data.order.payments[0].status, 'succeeded');
    assert.equal(paid.data.order.payments[0].amount_cents, 4250);

    // Confirming twice is harmless
    assert.equal((await post('confirm-payment', {})).status, 200);
    assert.equal((await api('GET', `/api/admin/orders/${id}`, { cookie: admin.cookie })).data.payments.length, 1);

    for (const status of ['in_production', 'ready', 'shipped', 'delivered']) {
        const step = await post('advance', { status });
        assert.equal(step.status, 200, `${status}: ${JSON.stringify(step.data)}`);
        assert.equal(step.data.order.status, status);
    }
    const done = await api('GET', `/api/orders/track/${token}`);
    assert.equal(done.data.status, 'delivered');
    assert.equal(done.data.canPay, false);
    assert.ok(done.data.timeline.length >= 6);
    // Private data never reaches the customer
    assert.ok(!JSON.stringify(done.data).includes('owner_notes'));
});

test('request changes needs a message; reject notifies; customer cannot pay either way', async () => {
    const admin = await loginAdmin();
    const a = await createOrder();
    const idA = await adminFindId(admin, a.number);
    const postA = (action, body = {}) => api('POST', `/api/admin/orders/${idA}/${action}`, { body, cookie: admin.cookie, csrf: admin.csrf });

    assert.equal((await postA('request-changes', {})).status, 400);
    const changes = await postA('request-changes', { message: 'Which gold tone do you prefer?' });
    assert.equal(changes.status, 200);
    assert.equal(changes.data.order.status, 'changes_requested');
    const changesView = await api('GET', `/api/orders/track/${a.token}`);
    assert.equal(changesView.data.ownerMessage, 'Which gold tone do you prefer?');
    assert.match(changesView.data.ownerWhatsapp, /^https:\/\/wa\.me\/14165550100/);
    assert.equal((await api('POST', `/api/orders/track/${a.token}/pay`, { body: {} })).status, 403);

    const rejected = await postA('reject', { message: 'Sorry, fully booked.' });
    assert.equal(rejected.data.order.status, 'rejected');
    assert.ok(rejected.data.order.notifications.some(n => n.template === 'customer_rejected'));
    assert.equal((await api('POST', `/api/orders/track/${a.token}/pay`, { body: {} })).status, 403);
    assert.equal((await postA('advance', { status: 'ready' })).status, 409);

    // A custom design has no catalog price: approval requires the owner to set one
    const custom = await createOrder({ productId: 'custom', customization: { description: 'A family tree in tatreez' } });
    const idC = await adminFindId(admin, custom.number);
    const noPrice = await api('POST', `/api/admin/orders/${idC}/approve`, { body: {}, cookie: admin.cookie, csrf: admin.csrf });
    assert.equal(noPrice.status, 400);
    assert.equal(noPrice.data.error, 'price_required');
});

test('admin list supports status filter, search and counts', async () => {
    const admin = await loginAdmin();
    const pending = await api('GET', '/api/admin/orders?status=pending_approval', { cookie: admin.cookie });
    assert.ok(pending.data.total >= 1);
    assert.ok(pending.data.orders.every(o => o.status === 'pending_approval'));
    assert.ok(pending.data.stats.pending_approval >= 1);
    const search = await api('GET', '/api/admin/orders?q=Noor%20Test', { cookie: admin.cookie });
    assert.ok(search.data.total >= 1);
    const sqli = await api('GET', "/api/admin/orders?q=' OR 1=1 --", { cookie: admin.cookie });
    assert.equal(sqli.status, 200);
    assert.equal(sqli.data.total, 0);
});

test('French, English and Arabic: order pages, labels and WhatsApp messages follow the customer language', async () => {
    const admin = await loginAdmin();

    const fr = await createOrder({ lang: 'fr' });
    const frId = await adminFindId(admin, fr.number);
    const frView = await api('GET', `/api/orders/track/${fr.token}`);
    assert.equal(frView.data.lang, 'fr');
    assert.equal(frView.data.statusLabel, 'En attente d’approbation');
    assert.equal(frView.data.product.name, 'Étole de diplômé noire, broderie dorée');
    assert.ok(frView.data.customization.some(r => r.label === 'Année de remise du diplôme' && r.value === '2026'));
    assert.ok(frView.data.customization.some(r => r.label === 'Écriture' && r.value === 'Arabe et anglais'));

    // the page language can differ from the language chosen when ordering
    const enView = await api('GET', `/api/orders/track/${fr.token}?lang=en`);
    assert.equal(enView.data.statusLabel, 'Pending approval');
    assert.equal(enView.data.product.name, 'Black graduation stole, gold embroidery');
    assert.equal((await api('GET', `/api/orders/track/${fr.token}?lang=de`)).data.lang, 'fr', 'unknown language falls back to the order language');

    const detail = await api('GET', `/api/admin/orders/${frId}`, { cookie: admin.cookie });
    assert.deepEqual(Object.keys(detail.data.customization).sort(), ['ar', 'en', 'fr']);
    assert.equal(detail.data.product.nameFr, 'Étole de diplômé noire, broderie dorée');
    const received = detail.data.notifications.find(n => n.template === 'customer_received');
    assert.match(received.body, /^Bonjour Noor Test/);
    const ownerNew = detail.data.notifications.find(n => n.template === 'owner_new_order');
    assert.match(ownerNew.body, /^🔔 طلب جديد/, 'the owner is notified in OWNER_LANG (Arabic by default)');

    const approved = await api('POST', `/api/admin/orders/${frId}/approve`, { body: { finalPrice: 40, message: 'Avec plaisir !' }, cookie: admin.cookie, csrf: admin.csrf });
    assert.equal(approved.status, 200);
    const approvedMsg = approved.data.order.notifications.find(n => n.template === 'customer_approved');
    assert.match(approvedMsg.body, /approuvée/);
    assert.match(approvedMsg.body, /Prix final : \$40 CAD/);
    assert.match(approvedMsg.body, /Avec plaisir !/);

    const en = await createOrder({ lang: 'en' });
    const enDetail = await api('GET', `/api/admin/orders/${await adminFindId(admin, en.number)}`, { cookie: admin.cookie });
    assert.match(enDetail.data.notifications.find(n => n.template === 'customer_received').body, /^Hello Noor Test/);

    const odd = await createOrder({ lang: 'de' });
    assert.equal((await api('GET', `/api/orders/track/${odd.token}`)).data.lang, 'ar', 'unsupported languages are stored as Arabic');

    // French labels reach the validation too: a French-only option value is rejected, codes are language-neutral
    const bad = await api('POST', '/api/orders', { body: validOrder({ lang: 'fr', customization: { text: 'x', font: 'arabe', year: '2026', thread: 'gold' } }) });
    assert.equal(bad.status, 422);
    assert.equal(bad.data.fields['customization.font'], 'invalid');
});

test('static files outside the allow-list are never served', async () => {
    for (const p of ['/.env', '/data/test.db', '/server/index.js', '/server/config.js', '/package.json', '/../package.json', '/%2e%2e/package.json', '/images/../server/index.js', '/admin/../.env']) {
        const res = await fetch(BASE + p);
        assert.equal(res.status, 404, `${p} should be 404 but was ${res.status}`);
        const text = await res.text();
        assert.ok(!text.includes('createServer') && !text.includes('scrypt'), `${p} leaked source`);
    }
    const ok = await fetch(`${BASE}/catalog.js`);
    assert.equal(ok.status, 200);
    const index = await fetch(`${BASE}/`);
    assert.equal(index.status, 200);
    assert.ok(index.headers.get('content-security-policy'));
});

test('webhook for a provider that has none is 404', async () => {
    assert.equal((await api('POST', '/api/payments/webhook/manual', { body: {} })).status, 404);
    assert.equal((await api('POST', '/api/payments/webhook/stripe', { body: {} })).status, 404);
});

// Keep last: it deliberately trips the login lockout for this machine's IP.
test('login rejects wrong passwords and locks out after repeated failures', async () => {
    const wrong = await api('POST', '/api/admin/login', { body: { username: 'owner', password: 'wrong password!!' } });
    assert.equal(wrong.status, 401);
    let last;
    for (let i = 0; i < 6; i += 1) {
        last = await api('POST', '/api/admin/login', { body: { username: 'owner', password: `guess-${i}-guess` } });
    }
    assert.equal(last.status, 429);
    const right = await api('POST', '/api/admin/login', { body: { username: 'owner', password: 'correct horse battery' } });
    assert.equal(right.status, 429, 'even the right password is refused while locked out');
});

