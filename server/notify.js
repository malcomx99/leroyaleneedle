'use strict';
/*
 * WhatsApp notifications (Arabic / English / French).
 *
 * Automatic sending uses the WhatsApp Business Cloud API (Meta). When it is not
 * configured — or a send fails — the message is still stored in the
 * `notifications` table so the owner can send it manually from the dashboard
 * with a one-click wa.me link. A failed notification never breaks an order.
 *
 * Note (Meta rule): free-text messages can only be delivered to a person who
 * messaged your business number in the last 24 hours. For cold outreach you must
 * use pre-approved message templates; see README.md.
 */
const config = require('./config');
const catalog = require('../catalog');
const { db, now } = require('./db');
const { describeCustomization, money, statusLabel, contactLabel, productDisplayName } = require('./format');

const isConfigured = () => !!(config.WHATSAPP_TOKEN && config.WHATSAPP_PHONE_NUMBER_ID);

const digits = phone => String(phone || '').replace(/\D/g, '');

function waLink(phone, text) {
    return `https://wa.me/${digits(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

const trackUrl = order => `${config.PUBLIC_URL}/order-status.html?token=${order.token}`;
const payUrl = order => `${config.PUBLIC_URL}/pay.html?token=${order.token}`;
const adminUrl = order => `${config.PUBLIC_URL}/admin/#order-${order.id}`;

// ---- message templates ---------------------------------------------------------
function orderSummary(order, lang) {
    return describeCustomization(order.category, JSON.parse(order.customization), lang)
        .map(r => `• ${r.label}: ${r.value}`)
        .join('\n');
}

const lines = (...parts) => parts.filter(part => part !== null && part !== undefined && part !== false).join('\n');

/*
 * One entry per template, one function per language. c = context built in build().
 * Keep the three languages in sync when editing.
 */
const TEMPLATES = {
    owner_new_order: {
        ar: c => lines(
            `🔔 طلب جديد ${c.number}`, '',
            `المنتج: ${c.product} × ${c.qty}`, `السعر التقديري: ${c.price || '—'}`, '',
            'التخصيص:', c.summary,
            c.customerNotes && `\nملاحظات العميل: ${c.customerNotes}`, '',
            `العميل: ${c.customer}`, `الجوال: ${c.phone}`, c.email && `البريد: ${c.email}`, `التواصل المفضل: ${c.contact}`, '',
            'راجع الطلب ووافق عليه أو ارفضه:', c.adminUrl),
        en: c => lines(
            `🔔 New order ${c.number}`, '',
            `Product: ${c.product} × ${c.qty}`, `Estimated price: ${c.price || '—'}`, '',
            'Customization:', c.summary,
            c.customerNotes && `\nCustomer notes: ${c.customerNotes}`, '',
            `Customer: ${c.customer}`, `Phone: ${c.phone}`, c.email && `Email: ${c.email}`, `Preferred contact: ${c.contact}`, '',
            'Review, approve or reject:', c.adminUrl),
        fr: c => lines(
            `🔔 Nouvelle commande ${c.number}`, '',
            `Produit : ${c.product} × ${c.qty}`, `Prix estimé : ${c.price || '—'}`, '',
            'Personnalisation :', c.summary,
            c.customerNotes && `\nNotes du client : ${c.customerNotes}`, '',
            `Client : ${c.customer}`, `Téléphone : ${c.phone}`, c.email && `Courriel : ${c.email}`, `Contact préféré : ${c.contact}`, '',
            'Examiner, approuver ou refuser :', c.adminUrl)
    },
    owner_paid: {
        ar: c => `💰 تم تأكيد دفع الطلب ${c.number} (${c.price}).\n${c.adminUrl}`,
        en: c => `💰 Payment verified for order ${c.number} (${c.price}).\n${c.adminUrl}`,
        fr: c => `💰 Paiement vérifié pour la commande ${c.number} (${c.price}).\n${c.adminUrl}`
    },
    customer_received: {
        ar: c => `مرحباً ${c.customer} 🌹\nوصلنا طلبك ${c.number} (${c.product}) وهو الآن بانتظار مراجعة المتجر. لن يُطلب منك الدفع قبل الموافقة.\nتابع حالة الطلب هنا:\n${c.link}`,
        en: c => `Hello ${c.customer} 🌹\nWe received your order ${c.number} (${c.product}). It is now waiting for the store's review. You will not be asked to pay until it is approved.\nTrack your order here:\n${c.link}`,
        fr: c => `Bonjour ${c.customer} 🌹\nNous avons bien reçu votre commande ${c.number} (${c.product}). Elle est en attente d’examen par la boutique. Aucun paiement ne vous sera demandé avant son approbation.\nSuivez votre commande ici :\n${c.link}`
    },
    customer_approved: {
        ar: c => `تمت الموافقة على طلبك ${c.number} ✅\nالمنتج: ${c.product}\nالسعر النهائي: ${c.price}${c.note}\n\nيمكنك الآن إتمام الدفع من هنا:\n${c.payUrl}\n\nمتابعة الطلب: ${c.link}`,
        en: c => `Your order ${c.number} has been approved ✅\nProduct: ${c.product}\nFinal price: ${c.price}${c.note}\n\nYou can now complete your payment here:\n${c.payUrl}\n\nTrack your order: ${c.link}`,
        fr: c => `Votre commande ${c.number} a été approuvée ✅\nProduit : ${c.product}\nPrix final : ${c.price}${c.note}\n\nVous pouvez maintenant régler votre commande ici :\n${c.payUrl}\n\nSuivi de la commande : ${c.link}`
    },
    customer_changes: {
        ar: c => `طلبك ${c.number} يحتاج بعض التعديلات ✏️${c.note}\n\nيمكنك التواصل معنا عبر واتساب للاتفاق على التفاصيل: ${c.ownerWa}\nمتابعة الطلب: ${c.link}`,
        en: c => `Your order ${c.number} needs a few changes ✏️${c.note}\n\nPlease contact us on WhatsApp to agree on the details: ${c.ownerWa}\nTrack your order: ${c.link}`,
        fr: c => `Votre commande ${c.number} nécessite quelques modifications ✏️${c.note}\n\nContactez-nous sur WhatsApp pour convenir des détails : ${c.ownerWa}\nSuivi de la commande : ${c.link}`
    },
    customer_rejected: {
        ar: c => `نعتذر، لا يمكننا تنفيذ طلبك ${c.number}.${c.note}\n\nيسعدنا مساعدتك بطلب آخر: ${c.ownerWa}`,
        en: c => `Sorry, we are unable to fulfil your order ${c.number}.${c.note}\n\nWe would be happy to help with another order: ${c.ownerWa}`,
        fr: c => `Désolé, nous ne pouvons pas réaliser votre commande ${c.number}.${c.note}\n\nNous serions ravis de vous aider pour une autre commande : ${c.ownerWa}`
    },
    customer_paid: {
        ar: c => `تم استلام دفعتك لطلب ${c.number} ✅ شكراً لك! سنبدأ بتجهيز طلبك.\n${c.link}`,
        en: c => `We received your payment for order ${c.number} ✅ Thank you! We will start working on it.\n${c.link}`,
        fr: c => `Nous avons bien reçu votre paiement pour la commande ${c.number} ✅ Merci ! Nous allons commencer à la préparer.\n${c.link}`
    },
    customer_progress: {
        ar: c => `تحديث على طلبك ${c.number}: ${c.status}${c.note}\n${c.link}`,
        en: c => `Update on your order ${c.number}: ${c.status}${c.note}\n${c.link}`,
        fr: c => `Mise à jour de votre commande ${c.number} : ${c.status}${c.note}\n${c.link}`
    }
};

const NOTE_LABEL = { ar: 'رسالة من المتجر', en: 'Message from the store', fr: 'Message de la boutique' };

function build(template, order, ctx, lang) {
    const l = catalog.normLang(lang);
    const entry = TEMPLATES[template];
    if (!entry) throw new Error(`Unknown notification template: ${template}`);
    const price = order.final_cents != null ? money(order.final_cents, order.currency)
        : order.estimated_cents ? money(order.estimated_cents, order.currency) : '';
    return entry[l]({
        number: order.number,
        product: productDisplayName(order, l),
        qty: order.quantity,
        price,
        summary: orderSummary(order, l),
        customerNotes: order.customer_notes,
        customer: order.customer_name,
        phone: order.phone,
        email: order.email,
        contact: contactLabel(order.preferred_contact, l),
        status: statusLabel(order.status, l),
        note: ctx.message ? `\n\n${NOTE_LABEL[l]}:\n${ctx.message}` : '',
        link: trackUrl(order),
        payUrl: payUrl(order),
        adminUrl: adminUrl(order),
        ownerWa: waLink(config.OWNER_WHATSAPP)
    });
}

// ---- sending -------------------------------------------------------------------
async function sendCloudApi(to, body) {
    const url = `https://graph.facebook.com/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${config.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { preview_url: true, body } }),
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
        let detail = `HTTP ${response.status}`;
        try {
            const data = await response.json();
            if (data && data.error && data.error.message) detail += `: ${data.error.message}`;
        } catch { /* ignore body parse errors */ }
        throw new Error(detail);
    }
}

/**
 * Builds, stores and (when configured) sends one notification. Never throws.
 * audience: 'owner' | 'customer'
 */
async function notify(order, audience, template, ctx = {}) {
    const lang = audience === 'owner' ? config.OWNER_LANG : catalog.normLang(order.lang);
    const recipient = audience === 'owner' ? config.OWNER_WHATSAPP : digits(order.phone);
    let body = '';
    let status = 'not_configured';
    let error = '';

    try {
        body = build(template, order, ctx, lang);
        if (!recipient) {
            error = audience === 'owner' ? 'OWNER_WHATSAPP is not set' : 'No recipient number';
        } else if (isConfigured()) {
            try {
                await sendCloudApi(recipient, body);
                status = 'sent';
            } catch (err) {
                status = 'failed';
                error = String(err.message || err).slice(0, 500);
            }
        } else {
            error = 'WhatsApp Cloud API is not configured';
        }
    } catch (err) {
        status = 'failed';
        error = String(err.message || err).slice(0, 500);
    }

    const result = db.prepare(`INSERT INTO notifications (order_id, audience, channel, recipient, template, body, status, error, created_at)
                               VALUES (?, ?, 'whatsapp', ?, ?, ?, ?, ?, ?)`)
        .run(order.id, audience, recipient || '', template, body, status, error, now());
    if (status === 'failed') console.error(`[notify] ${template} for ${order.number} failed: ${error}`);
    return { id: Number(result.lastInsertRowid), status, error };
}

/** Re-send a stored notification (used by the "Retry" button in the dashboard). */
async function resend(notificationId) {
    const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(notificationId);
    if (!row) return null;
    if (!row.recipient) return { status: 'failed', error: 'No recipient number' };
    if (!isConfigured()) return { status: 'not_configured', error: 'WhatsApp Cloud API is not configured' };
    try {
        await sendCloudApi(row.recipient, row.body);
        db.prepare("UPDATE notifications SET status = 'sent', error = '' WHERE id = ?").run(row.id);
        return { status: 'sent', error: '' };
    } catch (err) {
        const message = String(err.message || err).slice(0, 500);
        db.prepare("UPDATE notifications SET status = 'failed', error = ? WHERE id = ?").run(message, row.id);
        return { status: 'failed', error: message };
    }
}

module.exports = { notify, resend, waLink, isConfigured, trackUrl, payUrl };
