'use strict';
/*
 * Shared labels and formatting for WhatsApp messages and API output (ar / en / fr).
 */
const catalog = require('../catalog');

const STATUS_LABELS = {
    pending_approval:  { ar: 'بانتظار الموافقة',   en: 'Pending approval',  fr: 'En attente d’approbation' },
    changes_requested: { ar: 'مطلوب تعديلات',      en: 'Changes requested', fr: 'Modifications demandées' },
    approved:          { ar: 'تمت الموافقة',        en: 'Approved',          fr: 'Approuvée' },
    awaiting_payment:  { ar: 'بانتظار الدفع',       en: 'Awaiting payment',  fr: 'En attente de paiement' },
    paid:              { ar: 'تم الدفع',            en: 'Paid',              fr: 'Payée' },
    in_production:     { ar: 'قيد التنفيذ',         en: 'In production',     fr: 'En production' },
    ready:             { ar: 'جاهز',                en: 'Ready',             fr: 'Prête' },
    shipped:           { ar: 'تم الشحن',            en: 'Shipped',           fr: 'Expédiée' },
    delivered:         { ar: 'تم التسليم',          en: 'Delivered',         fr: 'Livrée' },
    rejected:          { ar: 'مرفوض',               en: 'Rejected',          fr: 'Refusée' }
};

const CONTACT_LABELS = {
    whatsapp: { ar: 'واتساب', en: 'WhatsApp', fr: 'WhatsApp' },
    phone:    { ar: 'اتصال هاتفي', en: 'Phone call', fr: 'Appel téléphonique' },
    email:    { ar: 'بريد إلكتروني', en: 'Email', fr: 'Courriel' }
};

const statusLabel = (status, lang) => (STATUS_LABELS[status] || { ar: status, en: status, fr: status })[catalog.normLang(lang)];
const contactLabel = (contact, lang) => (CONTACT_LABELS[contact] || CONTACT_LABELS.whatsapp)[catalog.normLang(lang)];

function money(cents, currency = 'CAD') {
    return `$${(cents / 100).toFixed(2).replace(/\.00$/, '')} ${currency}`;
}

/** [{ key, label, value }] with labels / option names in the requested language. */
function describeCustomization(categoryId, customization, lang) {
    const l = catalog.normLang(lang);
    const specs = catalog.FIELDS[categoryId] || catalog.FIELDS.custom;
    const rows = [];
    for (const spec of specs) {
        const raw = customization[spec.key];
        if (raw === undefined || raw === '') continue;
        let value = raw;
        if (spec.type === 'select') {
            const option = spec.options.find(o => o.v === raw);
            value = option ? option[l] : raw;
        }
        rows.push({ key: spec.key, label: spec.label[l], value });
    }
    return rows;
}

function productDisplayName(order, lang) {
    const l = catalog.normLang(lang);
    if (l === 'en') return order.product_name_en || order.product_name;
    if (l === 'fr') return order.product_name_fr || order.product_name_en || order.product_name;
    return order.product_name;
}

module.exports = { STATUS_LABELS, statusLabel, contactLabel, money, describeCustomization, productDisplayName };
