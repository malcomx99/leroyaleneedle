/*
 * Constants and helpers shared by the browser pages and the Node server.
 * (Products, categories and prices live in the database and are edited from /admin.)
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.LR_SHARED = factory();
})(this, function () {
    const LANGS = ['ar', 'en', 'fr'];

    const STATUSES = [
        'pending_approval', 'changes_requested', 'approved', 'awaiting_payment', 'paid',
        'in_production', 'ready', 'shipped', 'delivered', 'rejected'
    ];

    const AVAILABILITY = ['available', 'made_to_order', 'unavailable'];

    const normLang = lang => (LANGS.includes(lang) ? lang : 'ar');

    /**
     * Text from a { ar, en, fr } object in the requested language. When that language was left
     * empty by the owner it falls back to the closest other language, so nothing is ever blank.
     */
    function pick(texts, lang) {
        if (!texts) return '';
        const order = { ar: ['ar', 'en', 'fr'], en: ['en', 'fr', 'ar'], fr: ['fr', 'en', 'ar'] }[normLang(lang)];
        for (const l of order) {
            const value = texts[l];
            if (typeof value === 'string' && value.trim()) return value;
        }
        return '';
    }

    return { LANGS, STATUSES, AVAILABILITY, normLang, pick };
});
