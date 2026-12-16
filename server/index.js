'use strict';
/*
 * LeRoyale Needle – web server (no external dependencies).
 *
 *   node server          start the site, the order API and the admin dashboard
 *   npm run setup        first-time setup (owner password, WhatsApp, URL)
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const config = require('./config');
const auth = require('./auth');
const orders = require('./orders');
const notifier = require('./notify');
const payments = require('./payments');
const { validateOrder, cleanOwnerMessage } = require('./validate');
const catalog = require('../catalog');

// ---- static files (explicit allow-list: the database, .env and server code are never served) ----
const ROOT_FILES = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/catalog.js': 'catalog.js',
    '/order-status.html': 'order-status.html',
    '/pay.html': 'pay.html',
    '/admin': 'admin/index.html',
    '/admin/': 'admin/index.html',
    '/favicon.ico': null
};
const STATIC_DIRS = ['assets', 'images', 'admin'];
const MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon'
};

const CSP_STRICT = "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const CSP_STORE = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

function baseHeaders(extra = {}) {
    return {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cross-Origin-Opener-Policy': 'same-origin',
        ...(config.SECURE_COOKIES ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
        ...extra
    };
}

function serveStatic(req, res, pathname) {
    let relative = null;
    if (Object.prototype.hasOwnProperty.call(ROOT_FILES, pathname)) {
        relative = ROOT_FILES[pathname];
    } else {
        const clean = pathname.replace(/^\/+/, '');
        const [first] = clean.split('/');
        if (STATIC_DIRS.includes(first)) relative = clean;
    }
    if (!relative) return sendText(res, 404, 'Not found');

    const full = path.resolve(config.ROOT, relative);
    const ext = path.extname(full).toLowerCase();
    if (!full.startsWith(config.ROOT + path.sep) || !MIME[ext]) return sendText(res, 404, 'Not found');

    fs.readFile(full, (err, data) => {
        if (err) return sendText(res, 404, 'Not found');
        const isPage = ext === '.html';
        const isAdmin = relative.startsWith('admin/');
        const headers = baseHeaders({
            'Content-Type': MIME[ext],
            // Pages and scripts change often; images may be cached.
            'Cache-Control': ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? 'public, max-age=86400' : 'no-cache'
        });
        if (isPage) headers['Content-Security-Policy'] = relative === 'index.html' ? CSP_STORE : CSP_STRICT;
        if (isAdmin) headers['Cache-Control'] = 'no-store';
        res.writeHead(200, headers);
        res.end(req.method === 'HEAD' ? undefined : data);
    });
}

// ---- helpers ---------------------------------------------------------------------
function sendText(res, status, text) {
    res.writeHead(status, baseHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }));
    res.end(text);
}

function sendJson(res, status, data, extraHeaders = {}) {
    res.writeHead(status, baseHeaders({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...extraHeaders
    }));
    res.end(JSON.stringify(data));
}

class HttpError extends Error {
    constructor(status, code, extra) {
        super(code);
        this.httpStatus = status;
        this.code = code;
        this.extra = extra;
    }
}

function clientIp(req) {
    if (config.TRUST_PROXY) {
        const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
        if (forwarded) return forwarded;
    }
    return req.socket.remoteAddress || 'unknown';
}

function readBody(req, limit = 64 * 1024) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on('data', chunk => {
            size += chunk.length;
            if (size > limit) {
                reject(new HttpError(413, 'payload_too_large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

async function readJson(req) {
    if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
        throw new HttpError(415, 'json_required');
    }
    const raw = await readBody(req);
    if (!raw.length) return {};
    try {
        return JSON.parse(raw.toString('utf8'));
    } catch {
        throw new HttpError(400, 'invalid_json');
    }
}

const buckets = new Map();
function rateLimit(key, max, windowMs) {
    const nowMs = Date.now();
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt < nowMs) {
        buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
        return;
    }
    bucket.count += 1;
    if (bucket.count > max) throw new HttpError(429, 'rate_limited');
}
setInterval(() => {
    const nowMs = Date.now();
    for (const [key, bucket] of buckets) if (bucket.resetAt < nowMs) buckets.delete(key);
    auth.purgeExpiredSessions();
}, 10 * 60 * 1000).unref();

function sameOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true;
    try {
        return new URL(origin).host === req.headers.host;
    } catch {
        return false;
    }
}

function parsePrice(value) {
    if (value === undefined || value === null || value === '') return undefined;
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0 || number > 100000) throw new HttpError(400, 'price_invalid');
    return Math.round(number * 100);
}

function messageFrom(body, required) {
    const result = cleanOwnerMessage(body.message, { required });
    if (result.error) throw new HttpError(400, 'message_' + result.error);
    return result.value;
}

// ---- routes ------------------------------------------------------------------------
const routes = [];
const route = (method, pattern, handler, opts = {}) => routes.push({ method, pattern, handler, ...opts });

// Handlers return plain data (sent as 200 JSON) or reply(...) to set a status / headers.
const REPLY = Symbol('reply');
const reply = (body, { status = 200, headers = {} } = {}) => ({ [REPLY]: true, body, status, headers });

// Public: customers
route('GET', /^\/api\/health$/, async () => ({ ok: true }));

route('POST', /^\/api\/orders$/, async ({ req, res }) => {
    const ip = clientIp(req);
    rateLimit(`order:${ip}`, config.ORDER_RATE_LIMIT, 60 * 60 * 1000);
    const body = await readJson(req);
    if (typeof body.website === 'string' && body.website.trim()) {
        // Honeypot field filled by a bot: pretend success without saving anything.
        return reply({ ok: true, number: 'LR-0000', trackUrl: '/' }, { status: 201 });
    }
    const result = validateOrder(body);
    if (result.errors) throw new HttpError(422, 'validation_failed', { fields: result.errors });
    const order = orders.createOrder(result.value);
    return reply({ ok: true, number: order.number, trackUrl: `/order-status.html?token=${order.token}&new=1` }, { status: 201 });
});

route('GET', /^\/api\/orders\/track\/([^/]+)$/, async ({ req, url, match }) => {
    rateLimit(`track:${clientIp(req)}`, 120, 60 * 1000);
    const order = orders.getByToken(match[1]);
    if (!order) throw new HttpError(404, 'not_found');
    return orders.publicView(order, url.searchParams.get('lang'));
});

route('POST', /^\/api\/orders\/track\/([^/]+)\/pay$/, async ({ req, match }) => {
    rateLimit(`pay:${clientIp(req)}`, 20, 10 * 60 * 1000);
    const body = await readJson(req);
    const display = await orders.beginPayment(match[1], catalog.normLang(body.lang));
    return { display };
});

// Payment gateways call this. Each provider verifies its own signature.
route('POST', /^\/api\/payments\/webhook\/([a-z0-9_-]+)$/, async ({ req, match }) => {
    const provider = payments.getProvider(match[1]);
    if (!provider || typeof provider.verifyWebhook !== 'function') throw new HttpError(404, 'not_found');
    const raw = await readBody(req, 256 * 1024);
    const event = provider.verifyWebhook(raw, req.headers);
    if (!event) throw new HttpError(400, 'invalid_signature');
    if (event.status === 'succeeded') {
        const order = orders.getByNumber(event.orderNumber);
        if (order) {
            await orders.recordVerifiedPayment(order.id, {
                provider: provider.id, providerRef: event.providerRef, amountCents: event.amountCents,
                currency: event.currency, verifiedBy: `gateway:${provider.id}`
            });
        }
    }
    return { received: true };
}, { csrfExempt: true });

// Admin: authentication
route('POST', /^\/api\/admin\/login$/, async ({ req, res }) => {
    if (!sameOrigin(req)) throw new HttpError(403, 'bad_origin');
    const body = await readJson(req);
    const result = auth.login(String(body.username || '').slice(0, 80), String(body.password || '').slice(0, 200), clientIp(req));
    if (result.error === 'locked') throw new HttpError(429, 'too_many_attempts');
    if (result.error) throw new HttpError(401, 'invalid_credentials');
    return reply({ ok: true }, { headers: { 'Set-Cookie': auth.sessionCookie(result.token, result.maxAge) } });
}, { public: true });

route('POST', /^\/api\/admin\/logout$/, async ({ session }) => {
    auth.logout(session);
    return reply({ ok: true }, { headers: { 'Set-Cookie': auth.clearCookie() } });
}, { admin: true });

route('GET', /^\/api\/admin\/me$/, async ({ session }) => ({
    username: session.username,
    csrf: session.csrf,
    whatsappConfigured: notifier.isConfigured(),
    ownerWhatsapp: !!config.OWNER_WHATSAPP,
    paymentProvider: config.PAYMENT_PROVIDER,
    publicUrl: config.PUBLIC_URL
}), { admin: true });

route('POST', /^\/api\/admin\/password$/, async ({ req, session }) => {
    const body = await readJson(req);
    const problem = auth.changePassword(session.adminId, String(body.current || '').slice(0, 200), String(body.next || '').slice(0, 200));
    if (problem) throw new HttpError(problem === 'password_weak' ? 400 : 403, problem);
    // All sessions were revoked, including this one: the dashboard returns to the login screen.
    return reply({ ok: true }, { headers: { 'Set-Cookie': auth.clearCookie() } });
}, { admin: true });

// Admin: orders
route('GET', /^\/api\/admin\/orders$/, async ({ url }) => ({
    ...orders.list({
        status: url.searchParams.get('status') || 'all',
        q: url.searchParams.get('q') || '',
        limit: url.searchParams.get('limit'),
        offset: url.searchParams.get('offset')
    }),
    stats: orders.stats()
}), { admin: true });

const withOrder = handler => async ctx => {
    const order = orders.getById(Number(ctx.match[1]));
    if (!order) throw new HttpError(404, 'not_found');
    return handler(ctx, order);
};

route('GET', /^\/api\/admin\/orders\/(\d+)$/, withOrder(async (ctx, order) => orders.adminView(order)), { admin: true });

route('POST', /^\/api\/admin\/orders\/(\d+)\/approve$/, withOrder(async ({ req, session }, order) => {
    const body = await readJson(req);
    const result = await orders.approve(order.id, {
        message: messageFrom(body, false), finalCents: parsePrice(body.finalPrice), actor: session.username
    });
    return { ok: true, notification: result.notification, order: orders.adminView(result.order) };
}), { admin: true });

route('POST', /^\/api\/admin\/orders\/(\d+)\/request-changes$/, withOrder(async ({ req, session }, order) => {
    const body = await readJson(req);
    const result = await orders.requestChanges(order.id, { message: messageFrom(body, true), actor: session.username });
    return { ok: true, notification: result.notification, order: orders.adminView(result.order) };
}), { admin: true });

route('POST', /^\/api\/admin\/orders\/(\d+)\/reject$/, withOrder(async ({ req, session }, order) => {
    const body = await readJson(req);
    const result = await orders.reject(order.id, { message: messageFrom(body, false), actor: session.username });
    return { ok: true, notification: result.notification, order: orders.adminView(result.order) };
}), { admin: true });

route('POST', /^\/api\/admin\/orders\/(\d+)\/reopen$/, withOrder(async ({ session }, order) => {
    const updated = orders.reopen(order.id, { actor: session.username });
    return { ok: true, order: orders.adminView(updated) };
}), { admin: true });

route('POST', /^\/api\/admin\/orders\/(\d+)\/advance$/, withOrder(async ({ req, session }, order) => {
    const body = await readJson(req);
    const result = await orders.advance(order.id, String(body.status || ''), { message: messageFrom(body, false), actor: session.username });
    return { ok: true, notification: result.notification, order: orders.adminView(result.order) };
}), { admin: true });

route('POST', /^\/api\/admin\/orders\/(\d+)\/notes$/, withOrder(async ({ req, session }, order) => {
    const body = await readJson(req);
    const result = cleanOwnerMessage(body.notes);
    if (result.error) throw new HttpError(400, 'message_' + result.error);
    return { ok: true, order: orders.adminView(orders.setOwnerNotes(order.id, result.value, session.username)) };
}), { admin: true });

route('POST', /^\/api\/admin\/orders\/(\d+)\/confirm-payment$/, withOrder(async ({ req, session }, order) => {
    const body = await readJson(req);
    const reference = String(body.reference || '').replace(/[^\w .#-]/g, '').slice(0, 60);
    const result = await orders.confirmManualPayment(order.id, { reference, actor: session.username });
    return { ok: true, order: orders.adminView(result.order) };
}), { admin: true });

route('POST', /^\/api\/admin\/notifications\/(\d+)\/resend$/, async ({ match }) => {
    const result = await notifier.resend(Number(match[1]));
    if (!result) throw new HttpError(404, 'not_found');
    return { ok: result.status === 'sent', ...result };
}, { admin: true });

// ---- dispatcher ----------------------------------------------------------------------
async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;

    if (!pathname.startsWith('/api/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method not allowed');
        return serveStatic(req, res, decodeURIComponentSafe(pathname));
    }

    try {
        const entry = routes.find(r => r.method === req.method && r.pattern.test(pathname));
        if (!entry) {
            const pathKnown = routes.some(r => r.pattern.test(pathname));
            throw new HttpError(pathKnown ? 405 : 404, pathKnown ? 'method_not_allowed' : 'not_found');
        }
        const match = pathname.match(entry.pattern);
        let session = null;
        if (entry.admin) {
            session = auth.sessionFromRequest(req);
            if (!session) throw new HttpError(401, 'unauthorized');
            if (req.method !== 'GET') {
                if (!sameOrigin(req) || req.headers['x-csrf-token'] !== session.csrf) throw new HttpError(403, 'csrf');
            }
        } else if (req.method === 'POST' && !entry.csrfExempt && !entry.public && !sameOrigin(req)) {
            throw new HttpError(403, 'bad_origin');
        }

        const out = await entry.handler({ req, res, url, match, session });
        if (out && out[REPLY]) sendJson(res, out.status, out.body, out.headers);
        else sendJson(res, 200, out);
    } catch (err) {
        if (err instanceof HttpError) {
            sendJson(res, err.httpStatus, { error: err.code, ...(err.extra || {}) });
        } else if (err instanceof orders.OrderError) {
            sendJson(res, err.httpStatus, { error: err.code, message: err.message });
        } else {
            console.error('[server] Unexpected error:', err);
            sendJson(res, 500, { error: 'server_error' });
        }
    }
}

function decodeURIComponentSafe(value) {
    try {
        const decoded = decodeURIComponent(value);
        return decoded.includes('\0') ? '/__invalid__' : decoded;
    } catch {
        return '/__invalid__';
    }
}

const server = http.createServer((req, res) => {
    handle(req, res).catch(err => {
        console.error('[server] Fatal handler error:', err);
        if (!res.headersSent) sendJson(res, 500, { error: 'server_error' });
    });
});

server.requestTimeout = 30_000;
server.headersTimeout = 15_000;

server.listen(config.PORT, config.HOST, () => {
    console.log(`\nLeRoyale Needle is running on ${config.PUBLIC_URL}`);
    console.log(`  Store:  ${config.PUBLIC_URL}/`);
    console.log(`  Admin:  ${config.PUBLIC_URL}/admin/`);
    if (!auth.adminCount()) console.log('\n  ! No admin account yet. Run:  npm run setup');
    if (!config.OWNER_WHATSAPP) console.log('  ! OWNER_WHATSAPP is not set: owner notifications will not be addressed to anyone.');
    if (!notifier.isConfigured()) console.log('  ! WhatsApp Cloud API is not configured: messages are saved and can be sent manually from the dashboard.');
    console.log(`  Payments: ${config.PAYMENT_PROVIDER}\n`);
});

module.exports = server;
