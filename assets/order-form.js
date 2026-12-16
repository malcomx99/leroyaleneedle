/*
 * Storefront order form: customise a product, enter contact details and submit an
 * order REQUEST (no payment). Exposes LR.openOrderForm(productId).
 * Requires catalog.js and assets/i18n.js.
 */
(function () {
    const { t, h, api, money, errorText } = window.LR;
    const CATALOG = window.LR_CATALOG;
    const IG_DM = 'https://ig.me/m/leroyaleneedle';

    const catLabel = id => CATALOG.categoryName(id, window.LR.lang);
    const productLabel = p => CATALOG.productText(p, window.LR.lang).name;

    let dialog = null;

    function openOrderForm(productId) {
        const product = CATALOG.findProduct(productId);
        if (!product) return;
        const state = {
            product,
            values: { quantity: '1', preferredContact: 'whatsapp' },
            custom: {},
            errors: {},
            banner: null,
            submitting: false
        };

        if (dialog) dialog.remove();
        dialog = h('dialog', { class: 'order-dialog', 'aria-labelledby': 'od-title' });
        dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
        dialog.addEventListener('close', () => { dialog.remove(); dialog = null; });
        document.body.append(dialog);

        render(state);
        dialog.showModal();
    }

    function collect(state, form) {
        const data = new FormData(form);
        state.values = {
            quantity: data.get('quantity') || '1',
            name: data.get('name') || '',
            phone: data.get('phone') || '',
            email: data.get('email') || '',
            preferredContact: data.get('preferredContact') || 'whatsapp',
            notes: data.get('notes') || ''
        };
        const specs = CATALOG.FIELDS[state.product.cat] || CATALOG.FIELDS.custom;
        state.custom = {};
        specs.forEach(spec => { state.custom[spec.key] = (data.get(`c_${spec.key}`) || '').toString(); });
    }

    function errorFor(state, key) {
        const code = state.errors[key];
        return code ? h('div', { class: 'lr-error', text: t(`err.${code}`) }) : null;
    }

    function field(state, { key, label, required, control, hint }) {
        return h('div', { class: `lr-field${state.errors[key] ? ' has-error' : ''}` },
            h('label', null, label, required ? h('span', { class: 'req', text: ' *' }) : null),
            control, hint ? h('div', { class: 'lr-hint', text: hint }) : null, errorFor(state, key));
    }

    function customControl(state, spec) {
        const lang = window.LR.lang;
        const value = state.custom[spec.key] || '';
        let control;
        if (spec.type === 'select') {
            control = h('select', { name: `c_${spec.key}` },
                h('option', { value: '', text: t('form.select') }),
                spec.options.map(o => h('option', { value: o.v, text: o[lang], selected: o.v === value })));
        } else if (spec.type === 'textarea') {
            control = h('textarea', { name: `c_${spec.key}`, maxlength: spec.maxLength || 800 });
            control.value = value;
        } else {
            control = h('input', { type: 'text', name: `c_${spec.key}`, maxlength: spec.maxLength || 100, value, autocomplete: 'off' });
        }
        return field(state, { key: `customization.${spec.key}`, label: spec.label[lang], required: spec.required, control });
    }

    function render(state) {
        const { product } = state;
        const lang = window.LR.lang;
        const v = state.values;
        const specs = CATALOG.FIELDS[product.cat] || CATALOG.FIELDS.custom;
        const isCustom = product.id === 'custom';
        const qty = Math.max(1, Math.min(20, Number.parseInt(v.quantity, 10) || 1));

        const form = h('form', { class: 'od-wrap', novalidate: true, onsubmit: (e) => { e.preventDefault(); submit(state, form); } });

        // Changing language keeps what the visitor already typed.
        const langBtn = window.LR.langSwitcher(() => { collect(state, form); render(state); });

        form.append(
            h('div', { class: 'od-head' },
                h('h2', { id: 'od-title', text: isCustom ? t('form.custom_title') : t('form.title') }),
                langBtn,
                h('button', { type: 'button', class: 'od-close', 'aria-label': t('close'), onclick: () => dialog.close(), text: '×' })));

        const body = h('div', { class: 'od-body' });
        if (!isCustom) {
            body.append(h('div', { class: 'od-product' },
                h('img', { src: `images/${product.id}.jpg`, alt: '', onerror: (e) => e.target.remove() }),
                h('div', null, h('strong', { text: productLabel(product) }),
                    h('span', { class: 'lr-muted lr-small', text: `${catLabel(product.cat)} · ${t('currency_from')} ${money(product.price * 100, 'CAD')}` }))));
        }
        body.append(h('div', { class: 'lr-alert info', text: t('form.intro') }));
        if (state.banner) body.append(state.banner);

        body.append(h('div', { class: 'od-section', text: t('form.customize') }));
        specs.forEach(spec => body.append(customControl(state, spec)));
        body.append(field(state, {
            key: 'quantity', label: t('qty'),
            control: h('input', { type: 'number', name: 'quantity', min: '1', max: '20', value: v.quantity || '1' })
        }));

        body.append(h('div', { class: 'od-section', text: t('form.details') }));
        body.append(field(state, { key: 'customer.name', label: t('form.name'), required: true,
            control: h('input', { type: 'text', name: 'name', maxlength: 80, autocomplete: 'name', value: v.name || '' }) }));
        body.append(h('div', { class: 'lr-grid-2' },
            field(state, { key: 'customer.phone', label: t('form.phone'), required: true, hint: t('form.phone_hint'),
                control: h('input', { type: 'tel', name: 'phone', inputmode: 'tel', autocomplete: 'tel', dir: 'ltr', value: v.phone || '' }) }),
            field(state, { key: 'customer.email', label: t('form.email'),
                control: h('input', { type: 'email', name: 'email', autocomplete: 'email', dir: 'ltr', maxlength: 120, value: v.email || '' }) })));
        body.append(field(state, { key: 'customer.preferredContact', label: t('form.contact'),
            control: h('select', { name: 'preferredContact' },
                ['whatsapp', 'phone', 'email'].map(c => h('option', { value: c, text: t(`form.contact.${c}`), selected: c === v.preferredContact })))
        }));
        body.append(field(state, { key: 'notes', label: t('form.notes'),
            control: (() => { const ta = h('textarea', { name: 'notes', maxlength: 1000 }); ta.value = v.notes || ''; return ta; })() }));
        // Honeypot: real visitors never see or fill this.
        body.append(h('div', { class: 'lr-hp', 'aria-hidden': 'true' }, h('label', { text: 'Website' }), h('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off' })));

        if (!isCustom || product.price) {
            body.append(h('div', { class: 'lr-muted lr-small' },
                product.price ? `${t('form.estimate')}: ${t('currency_from')} ${money(product.price * 100 * qty, 'CAD')}. ` : '', t('form.estimate_note')));
        } else {
            body.append(h('div', { class: 'lr-muted lr-small', text: t('form.estimate_note') }));
        }

        const foot = h('div', { class: 'od-foot' });
        if (Object.keys(state.errors).length) foot.append(h('div', { class: 'lr-error', text: t('form.fix') }));
        foot.append(h('button', { type: 'submit', class: 'lr-btn block big', disabled: state.submitting, text: state.submitting ? t('form.submitting') : t('form.submit') }));

        form.append(body, foot);
        dialog.replaceChildren(form);
        dialog.dir = lang === 'ar' ? 'rtl' : 'ltr';
        dialog.lang = lang;
        const firstError = form.querySelector('.has-error input, .has-error select, .has-error textarea');
        if (firstError) firstError.focus();
    }

    function clientValidate(state) {
        const errors = {};
        const specs = CATALOG.FIELDS[state.product.cat] || CATALOG.FIELDS.custom;
        specs.forEach(spec => { if (spec.required && !(state.custom[spec.key] || '').trim()) errors[`customization.${spec.key}`] = 'required'; });
        if (!state.values.name.trim()) errors['customer.name'] = 'required';
        if (!state.values.phone.trim()) errors['customer.phone'] = 'required';
        return errors;
    }

    function buildInstagramMessage(state) {
        const specs = CATALOG.FIELDS[state.product.cat] || CATALOG.FIELDS.custom;
        const lines = specs.map(spec => {
            const raw = state.custom[spec.key];
            if (!raw) return null;
            const opt = spec.type === 'select' ? spec.options.find(o => o.v === raw) : null;
            return `${spec.label.ar}: ${opt ? opt.ar : raw}`;
        }).filter(Boolean);
        return [`السلام عليكم، أرغب بطلب: ${state.product.name}`, ...lines, `الاسم: ${state.values.name}`, `الجوال: ${state.values.phone}`].join('\n');
    }

    async function submit(state, form) {
        collect(state, form);
        state.errors = clientValidate(state);
        state.banner = null;
        if (Object.keys(state.errors).length) { render(state); return; }

        const honeypot = new FormData(form).get('website') || '';
        state.submitting = true;
        render(state);
        try {
            const result = await api('POST', '/api/orders', { body: {
                productId: state.product.id,
                quantity: Number.parseInt(state.values.quantity, 10) || 1,
                customization: state.custom,
                customer: { name: state.values.name, phone: state.values.phone, email: state.values.email, preferredContact: state.values.preferredContact },
                notes: state.values.notes,
                lang: window.LR.lang,
                website: honeypot
            } });
            location.href = result.trackUrl;
        } catch (err) {
            state.submitting = false;
            state.errors = err.fields || {};
            if (err.code === 'network' || err.status === 404 || err.status === 405 || location.protocol === 'file:') {
                const message = buildInstagramMessage(state);
                state.banner = h('div', { class: 'lr-alert warn' },
                    h('p', { text: t('form.offline') }),
                    h('a', { class: 'lr-btn secondary', href: IG_DM, target: '_blank', rel: 'noopener', onclick: () => {
                        try { navigator.clipboard.writeText(message); } catch (e) { /* ignore */ }
                    }, text: t('form.via_instagram') }));
            } else if (!err.fields) {
                state.banner = h('div', { class: 'lr-alert error', text: errorText(err) });
            }
            render(state);
        }
    }

    window.LR.openOrderForm = openOrderForm;
})();
