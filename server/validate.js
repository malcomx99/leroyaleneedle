'use strict';
/*
 * Input validation for customer orders. Errors are returned as machine codes
 * ('required', 'invalid', 'too_long') keyed by field so each UI can translate them.
 */
const catalog = require('../catalog');

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function cleanText(value, maxLength, { multiline = false } = {}) {
    if (typeof value !== 'string') return '';
    let text = value.replace(CONTROL_CHARS, '').replace(/\r\n?/g, '\n');
    if (!multiline) text = text.replace(/\s+/g, ' ');
    text = text.trim();
    return text.length > maxLength ? null : text; // null -> too long
}

/** Returns "+<digits>" or null. Ten-digit numbers are assumed to be Canada/US (+1). */
function normalizePhone(raw) {
    if (typeof raw !== 'string') return null;
    const hasPlus = raw.trim().startsWith('+') || raw.trim().startsWith('00');
    let digits = raw.replace(/\D/g, '');
    if (raw.trim().startsWith('00')) digits = digits.slice(2);
    if (!hasPlus && digits.length === 10) digits = `1${digits}`;
    if (digits.length < 8 || digits.length > 15) return null;
    return `+${digits}`;
}

function isEmail(value) {
    return value.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validateOrder(body) {
    const errors = {};
    const input = body && typeof body === 'object' ? body : {};

    const product = catalog.findProduct(String(input.productId || ''));
    if (!product) errors.productId = 'invalid';

    let quantity = Number.parseInt(input.quantity, 10);
    if (!Number.isFinite(quantity)) quantity = 1;
    if (quantity < 1 || quantity > 20) errors.quantity = 'invalid';

    // Customization, validated against the field spec of the product's category
    const customization = {};
    if (product) {
        const specs = catalog.FIELDS[product.cat] || catalog.FIELDS.custom;
        const raw = input.customization && typeof input.customization === 'object' ? input.customization : {};
        for (const spec of specs) {
            const value = raw[spec.key];
            const key = `customization.${spec.key}`;
            if (spec.type === 'select') {
                const text = typeof value === 'string' ? value : '';
                if (!text) {
                    if (spec.required) errors[key] = 'required';
                } else if (!spec.options.some(o => o.v === text)) {
                    errors[key] = 'invalid';
                } else {
                    customization[spec.key] = text;
                }
            } else {
                const max = spec.maxLength || 100;
                const text = cleanText(typeof value === 'string' ? value : '', max, { multiline: spec.type === 'textarea' });
                if (text === null) errors[key] = 'too_long';
                else if (!text) { if (spec.required) errors[key] = 'required'; }
                else customization[spec.key] = text;
            }
        }
    }

    const customerName = cleanText(input.customer && input.customer.name, 80);
    if (customerName === null) errors['customer.name'] = 'too_long';
    else if (!customerName) errors['customer.name'] = 'required';

    const phone = normalizePhone(input.customer && input.customer.phone);
    if (!phone) errors['customer.phone'] = input.customer && input.customer.phone ? 'invalid' : 'required';

    let email = cleanText(input.customer && input.customer.email, 120);
    if (email === null) errors['customer.email'] = 'too_long';
    else if (email && !isEmail(email)) errors['customer.email'] = 'invalid';
    else email = email || '';

    const contact = ['whatsapp', 'phone', 'email'].includes(input.customer && input.customer.preferredContact)
        ? input.customer.preferredContact : 'whatsapp';
    if (contact === 'email' && !email) errors['customer.email'] = 'required';

    const notes = cleanText(input.notes, 1000, { multiline: true });
    if (notes === null) errors.notes = 'too_long';

    const lang = catalog.normLang(input.lang);

    if (Object.keys(errors).length) return { errors };
    return {
        value: {
            product, quantity, customization, lang,
            customer: { name: customerName, phone, email, preferredContact: contact },
            notes: notes || ''
        }
    };
}

/** Validates a free-text message written by the owner (approve / reject / changes). */
function cleanOwnerMessage(value, { required = false } = {}) {
    const text = cleanText(typeof value === 'string' ? value : '', 1000, { multiline: true });
    if (text === null) return { error: 'too_long' };
    if (required && !text) return { error: 'required' };
    return { value: text || '' };
}

module.exports = { validateOrder, cleanOwnerMessage, normalizePhone, cleanText };
