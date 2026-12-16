'use strict';
/*
 * Order service: creation, the status state machine, owner actions, payment hooks.
 *
 * Statuses: pending_approval -> (changes_requested | approved | rejected)
 *           approved -> awaiting_payment (customer opened the payment page) -> paid
 *           paid -> in_production -> ready -> shipped -> delivered
 *
 * "paid" can ONLY be reached through recordVerifiedPayment().
 */
const crypto = require('node:crypto');
const config = require('./config');
const catalog = require('../catalog');
const { db, now, transaction, nextOrderNumber } = require('./db');
const { describeCustomization, productDisplayName, statusLabel } = require('./format');
const notifier = require('./notify');
const payments = require('./payments');

class OrderError extends Error {
    constructor(code, message, status = 400) {
        super(message || code);
        this.code = code;
        this.httpStatus = status;
    }
}

// What the owner may do from each status. 'paid' is deliberately not a target here.
const OWNER_TRANSITIONS = {
    pending_approval:  ['approved', 'changes_requested', 'rejected'],
    changes_requested: ['approved', 'changes_requested', 'rejected', 'pending_approval'],
    approved:          ['approved', 'changes_requested', 'rejected'],
    awaiting_payment:  ['approved', 'changes_requested', 'rejected'],
    paid:              ['in_production'],
    in_production:     ['ready'],
    ready:             ['shipped', 'delivered'],
    shipped:           ['delivered'],
    delivered:         [],
    rejected:          ['pending_approval']
};

const PRODUCTION_STATUSES = ['in_production', 'ready', 'shipped', 'delivered'];
const PAYABLE = ['approved', 'awaiting_payment'];

const imageFor = order => (order.product_id === 'custom' ? null : `/images/${order.product_id}.jpg`);

function getById(id) {
    return db.prepare('SELECT * FROM orders WHERE id = ?').get(id) || null;
}

function getByNumber(number) {
    return db.prepare('SELECT * FROM orders WHERE number = ?').get(String(number)) || null;
}

function getByToken(token) {
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{20,80}$/.test(token)) return null;
    return db.prepare('SELECT * FROM orders WHERE token = ?').get(token) || null;
}

function addEvent(order, type, { from = null, to = null, message = '', visible = 1, actor }) {
    db.prepare(`INSERT INTO order_events (order_id, type, from_status, to_status, message, visible, actor, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(order.id, type, from, to, message, visible, actor, now());
}

// ---- creation ----------------------------------------------------------------
function createOrder(value) {
    const { product, quantity, customization, customer, notes, lang } = value;
    const estimated = Math.round(product.price * 100) * quantity;

    const order = transaction(() => {
        const number = nextOrderNumber();
        const token = crypto.randomBytes(24).toString('base64url');
        const stamp = now();
        const result = db.prepare(`INSERT INTO orders
            (number, token, status, product_id, product_name, product_name_en, product_name_fr, category, quantity, estimated_cents, currency,
             customization, customer_name, phone, email, preferred_contact, customer_notes, lang, created_at, updated_at)
            VALUES (?, ?, 'pending_approval', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
            .run(number, token, product.id, product.name, product.en || '', product.fr || '', product.cat, quantity, estimated, config.CURRENCY,
                JSON.stringify(customization), customer.name, customer.phone, customer.email, customer.preferredContact,
                notes, lang, stamp, stamp);
        const created = getById(Number(result.lastInsertRowid));
        addEvent(created, 'created', { to: 'pending_approval', actor: 'customer' });
        return created;
    });

    // Notifications run in the background; the customer never waits for WhatsApp.
    notifier.notify(order, 'owner', 'owner_new_order').catch(() => {});
    notifier.notify(order, 'customer', 'customer_received').catch(() => {});
    return order;
}

// ---- owner actions -------------------------------------------------------------
function assertTransition(order, to) {
    const allowed = OWNER_TRANSITIONS[order.status] || [];
    if (!allowed.includes(to)) {
        throw new OrderError('invalid_transition', `Cannot change an order from "${order.status}" to "${to}".`, 409);
    }
}

function applyOwnerDecision(order, to, { message, actor, finalCents, eventType }) {
    return transaction(() => {
        const fresh = getById(order.id);
        assertTransition(fresh, to);
        const stamp = now();
        if (to === 'approved') {
            db.prepare(`UPDATE orders SET status = 'approved', final_cents = ?, owner_message = ?, approved_at = COALESCE(approved_at, ?), updated_at = ? WHERE id = ?`)
                .run(finalCents, message, stamp, stamp, fresh.id);
        } else {
            db.prepare('UPDATE orders SET status = ?, owner_message = ?, updated_at = ? WHERE id = ?')
                .run(to, message, stamp, fresh.id);
        }
        addEvent(fresh, eventType || to, { from: fresh.status, to, message, actor });
        return getById(fresh.id);
    });
}

async function approve(id, { message = '', finalCents, actor }) {
    const order = getById(id);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    const cents = finalCents != null ? finalCents : order.final_cents != null ? order.final_cents : order.estimated_cents;
    if (!Number.isInteger(cents) || cents <= 0) {
        throw new OrderError('price_required', 'Set a final price before approving.');
    }
    if (cents > 10_000_000) throw new OrderError('price_invalid', 'Price is too large.');
    const updated = applyOwnerDecision(order, 'approved', { message, actor, finalCents: cents });
    const notification = await notifier.notify(updated, 'customer', 'customer_approved', { message });
    return { order: updated, notification };
}

async function requestChanges(id, { message, actor }) {
    const order = getById(id);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    const updated = applyOwnerDecision(order, 'changes_requested', { message, actor, eventType: 'changes_requested' });
    const notification = await notifier.notify(updated, 'customer', 'customer_changes', { message });
    return { order: updated, notification };
}

async function reject(id, { message = '', actor }) {
    const order = getById(id);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    const updated = applyOwnerDecision(order, 'rejected', { message, actor });
    const notification = await notifier.notify(updated, 'customer', 'customer_rejected', { message });
    return { order: updated, notification };
}

/** Reopen a rejected / changes-requested order for review. No customer notification. */
function reopen(id, { actor }) {
    const order = getById(id);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    return applyOwnerDecision(order, 'pending_approval', { message: '', actor });
}

/** Production / delivery steps after payment: in_production, ready, shipped, delivered. */
async function advance(id, to, { message = '', actor }) {
    if (!PRODUCTION_STATUSES.includes(to)) throw new OrderError('invalid_transition', 'Unsupported status.', 409);
    const order = getById(id);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    const updated = applyOwnerDecision(order, to, { message, actor, eventType: 'status' });
    const notification = await notifier.notify(updated, 'customer', 'customer_progress', { message });
    return { order: updated, notification };
}

function setOwnerNotes(id, text, actor) {
    const order = getById(id);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    db.prepare('UPDATE orders SET owner_notes = ?, updated_at = ? WHERE id = ?').run(text, now(), id);
    addEvent(order, 'note', { message: text, visible: 0, actor });
    return getById(id);
}

// ---- payments ------------------------------------------------------------------
/** Customer pressed "Pay now". Only possible once the owner approved the order. */
async function beginPayment(token, lang) {
    const order = getByToken(token);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    if (!PAYABLE.includes(order.status)) {
        throw new OrderError('payment_not_allowed', 'This order is not approved for payment.', 403);
    }
    const provider = payments.activeProvider();
    const amountCents = order.final_cents;
    const result = await provider.createPayment(order, { amountCents, currency: order.currency, lang });

    transaction(() => {
        const fresh = getById(order.id);
        if (!PAYABLE.includes(fresh.status)) {
            throw new OrderError('payment_not_allowed', 'This order is not approved for payment.', 403);
        }
        const pending = db.prepare(`SELECT id FROM payments WHERE order_id = ? AND provider = ? AND status = 'pending' AND amount_cents = ?`)
            .get(fresh.id, provider.id, amountCents);
        if (!pending) {
            db.prepare(`INSERT INTO payments (order_id, provider, provider_ref, amount_cents, currency, status, created_at)
                        VALUES (?, ?, ?, ?, ?, 'pending', ?)`)
                .run(fresh.id, provider.id, result.providerRef || '', amountCents, fresh.currency, now());
        }
        if (fresh.status === 'approved') {
            db.prepare("UPDATE orders SET status = 'awaiting_payment', updated_at = ? WHERE id = ?").run(now(), fresh.id);
            addEvent(fresh, 'payment_started', { from: 'approved', to: 'awaiting_payment', actor: 'customer' });
        }
    });
    return result.display;
}

/**
 * The ONLY way an order becomes "paid". Call it after a provider verified the payment
 * (webhook signature checked, or the owner confirmed receipt of a manual transfer).
 */
async function recordVerifiedPayment(orderId, { provider, providerRef = '', amountCents, currency, verifiedBy }) {
    const order = getById(orderId);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    if (order.status === 'paid' || PRODUCTION_STATUSES.includes(order.status)) {
        return { order, already: true };
    }
    if (!PAYABLE.includes(order.status)) {
        throw new OrderError('payment_not_allowed', 'This order is not approved for payment.', 409);
    }
    if (currency !== order.currency || !Number.isInteger(amountCents) || amountCents < order.final_cents) {
        throw new OrderError('amount_mismatch', 'The verified amount does not match the order total.', 409);
    }

    const updated = transaction(() => {
        const fresh = getById(orderId);
        const stamp = now();
        const pending = db.prepare(`SELECT id FROM payments WHERE order_id = ? AND provider = ? AND status = 'pending' ORDER BY id DESC LIMIT 1`)
            .get(fresh.id, provider);
        if (pending) {
            db.prepare(`UPDATE payments SET status = 'succeeded', provider_ref = ?, amount_cents = ?, verified_by = ?, verified_at = ? WHERE id = ?`)
                .run(providerRef, amountCents, verifiedBy, stamp, pending.id);
        } else {
            db.prepare(`INSERT INTO payments (order_id, provider, provider_ref, amount_cents, currency, status, verified_by, created_at, verified_at)
                        VALUES (?, ?, ?, ?, ?, 'succeeded', ?, ?, ?)`)
                .run(fresh.id, provider, providerRef, amountCents, currency, verifiedBy, stamp, stamp);
        }
        db.prepare("UPDATE orders SET status = 'paid', paid_at = ?, updated_at = ? WHERE id = ?").run(stamp, stamp, fresh.id);
        addEvent(fresh, 'paid', { from: fresh.status, to: 'paid', actor: verifiedBy });
        return getById(fresh.id);
    });

    const notification = await notifier.notify(updated, 'customer', 'customer_paid');
    if (!String(verifiedBy).startsWith('owner:')) {
        // Paid through a gateway: tell the owner too.
        notifier.notify(updated, 'owner', 'owner_paid').catch(() => {});
    }
    return { order: updated, notification };
}

/** Owner confirms they received a manual payment (e-transfer, cash...). */
async function confirmManualPayment(id, { reference = '', actor }) {
    const provider = payments.activeProvider();
    if (!provider.manualConfirmation) {
        throw new OrderError('not_supported', 'Payments are verified automatically by the payment provider.', 409);
    }
    const order = getById(id);
    if (!order) throw new OrderError('not_found', 'Order not found', 404);
    if (order.status === 'paid' || PRODUCTION_STATUSES.includes(order.status)) {
        return { order, already: true };
    }
    if (!PAYABLE.includes(order.status)) {
        throw new OrderError('payment_not_allowed', 'Only approved orders can be marked as paid.', 409);
    }
    return recordVerifiedPayment(id, {
        provider: provider.id,
        providerRef: reference ? `${provider.id}:${reference}`.slice(0, 120) : '',
        amountCents: order.final_cents,
        currency: order.currency,
        verifiedBy: `owner:${actor}`
    });
}

// ---- views -----------------------------------------------------------------------
function parseCustomization(order) {
    try { return JSON.parse(order.customization); } catch { return {}; }
}

/** What the customer may see on the status page. No internal notes. */
function publicView(order, langParam) {
    const lang = catalog.LANGS.includes(langParam) ? langParam : catalog.normLang(order.lang);
    const events = db.prepare('SELECT type, to_status, message, created_at FROM order_events WHERE order_id = ? AND visible = 1 ORDER BY id')
        .all(order.id);
    const canPay = PAYABLE.includes(order.status);
    return {
        number: order.number,
        status: order.status,
        statusLabel: statusLabel(order.status, lang),
        lang,
        product: { id: order.product_id, name: productDisplayName(order, lang), image: imageFor(order) },
        quantity: order.quantity,
        customization: describeCustomization(order.category, parseCustomization(order), lang),
        customerName: order.customer_name,
        customerNotes: order.customer_notes,
        estimatedCents: order.estimated_cents,
        finalCents: order.final_cents,
        currency: order.currency,
        ownerMessage: order.owner_message,
        canPay,
        payUrl: canPay ? `/pay.html?token=${order.token}` : null,
        ownerWhatsapp: config.OWNER_WHATSAPP ? notifier.waLink(config.OWNER_WHATSAPP, {
            ar: `السلام عليكم، بخصوص طلبي ${order.number}`,
            en: `Hello, regarding my order ${order.number}`,
            fr: `Bonjour, au sujet de ma commande ${order.number}`
        }[lang]) : null,
        createdAt: order.created_at,
        updatedAt: order.updated_at,
        timeline: events.map(e => ({ type: e.type, status: e.to_status, message: e.message, at: e.created_at }))
    };
}

/** Everything the owner needs in the dashboard. */
function adminView(order) {
    const events = db.prepare('SELECT id, type, from_status, to_status, message, visible, actor, created_at FROM order_events WHERE order_id = ? ORDER BY id')
        .all(order.id);
    const notifications = db.prepare('SELECT id, audience, recipient, template, body, status, error, created_at FROM notifications WHERE order_id = ? ORDER BY id DESC')
        .all(order.id)
        .map(n => ({ ...n, waLink: n.recipient ? notifier.waLink(n.recipient, n.body) : null }));
    const paymentRows = db.prepare('SELECT id, provider, provider_ref, amount_cents, currency, status, verified_by, created_at, verified_at FROM payments WHERE order_id = ? ORDER BY id DESC')
        .all(order.id);
    const customization = parseCustomization(order);
    const activeProvider = payments.activeProvider();

    return {
        id: order.id,
        number: order.number,
        status: order.status,
        product: { id: order.product_id, name: order.product_name, nameEn: order.product_name_en, nameFr: order.product_name_fr, category: order.category, image: imageFor(order) },
        quantity: order.quantity,
        customization: Object.fromEntries(catalog.LANGS.map(l => [l, describeCustomization(order.category, customization, l)])),
        customer: {
            name: order.customer_name,
            phone: order.phone,
            email: order.email,
            preferredContact: order.preferred_contact,
            whatsappLink: notifier.waLink(order.phone, {
                ar: `السلام عليكم ${order.customer_name}، بخصوص طلبك ${order.number}`,
                en: `Hello ${order.customer_name}, regarding your order ${order.number}`,
                fr: `Bonjour ${order.customer_name}, au sujet de votre commande ${order.number}`
            }[order.lang] || '')
        },
        customerNotes: order.customer_notes,
        orderLang: order.lang,
        estimatedCents: order.estimated_cents,
        finalCents: order.final_cents,
        currency: order.currency,
        ownerMessage: order.owner_message,
        ownerNotes: order.owner_notes,
        createdAt: order.created_at,
        updatedAt: order.updated_at,
        approvedAt: order.approved_at,
        paidAt: order.paid_at,
        trackUrl: notifier.trackUrl(order),
        payUrl: PAYABLE.includes(order.status) ? notifier.payUrl(order) : null,
        allowedActions: OWNER_TRANSITIONS[order.status] || [],
        canConfirmPayment: PAYABLE.includes(order.status) && !!activeProvider.manualConfirmation,
        paymentProvider: activeProvider.id,
        events, notifications, payments: paymentRows
    };
}

function listSummary(order) {
    return {
        id: order.id,
        number: order.number,
        status: order.status,
        productName: order.product_name,
        productNames: { ar: order.product_name, en: order.product_name_en, fr: order.product_name_fr },
        productImage: imageFor(order),
        quantity: order.quantity,
        customerName: order.customer_name,
        phone: order.phone,
        estimatedCents: order.estimated_cents,
        finalCents: order.final_cents,
        currency: order.currency,
        createdAt: order.created_at,
        updatedAt: order.updated_at
    };
}

function list({ status = 'all', q = '', limit = 50, offset = 0 }) {
    const where = [];
    const params = [];
    if (status === 'open') {
        where.push("status IN ('pending_approval', 'changes_requested', 'approved', 'awaiting_payment')");
    } else if (catalog.STATUSES.includes(status)) {
        where.push('status = ?');
        params.push(status);
    }
    const term = String(q || '').trim().slice(0, 80);
    if (term) {
        const like = `%${term.replace(/[\\%_]/g, m => `\\${m}`)}%`;
        where.push("(number LIKE ? ESCAPE '\\' OR customer_name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR product_name LIKE ? ESCAPE '\\' OR product_name_en LIKE ? ESCAPE '\\')");
        params.push(like, like, like, like, like);
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db.prepare(`SELECT COUNT(*) AS n FROM orders ${clause}`).get(...params).n;
    const rows = db.prepare(`SELECT * FROM orders ${clause} ORDER BY
            CASE status WHEN 'pending_approval' THEN 0 ELSE 1 END, created_at DESC LIMIT ? OFFSET ?`)
        .all(...params, Math.min(Number(limit) || 50, 100), Math.max(Number(offset) || 0, 0));
    return { total, orders: rows.map(listSummary) };
}

function stats() {
    const counts = Object.fromEntries(catalog.STATUSES.map(s => [s, 0]));
    for (const row of db.prepare('SELECT status, COUNT(*) AS n FROM orders GROUP BY status').all()) {
        counts[row.status] = row.n;
    }
    return counts;
}

module.exports = {
    OrderError, OWNER_TRANSITIONS,
    getById, getByNumber, getByToken, createOrder,
    approve, requestChanges, reject, reopen, advance, setOwnerNotes,
    beginPayment, recordVerifiedPayment, confirmManualPayment,
    publicView, adminView, list, stats
};
