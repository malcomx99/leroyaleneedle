(function () {
    const { t, h, api, money } = window.LR;
    const token = new URLSearchParams(location.search).get('token') || '';
    const app = document.getElementById('app');
    let view = null;
    let display = null;

    const backLink = () => h('a', { class: 'lr-btn secondary', href: `/order-status.html?token=${encodeURIComponent(token)}`, text: t('pay.back') });

    function instructionsCard() {
        const text = display.instructions && display.instructions[window.LR.lang];
        return h('div', { class: 'lr-card' },
            h('h3', { text: t('pay.title') }),
            h('dl', { class: 'lr-kv' },
                h('dt', { text: t('pay.amount') }), h('dd', { text: display.amountText }),
                h('dt', { text: t('pay.reference') }), h('dd', null, h('span', { class: 'lr-ltr', text: display.reference }))),
            display.etransferEmail
                ? h('p', null, `${t('pay.etransfer')} `, h('strong', { class: 'lr-ltr', text: display.etransferEmail }))
                : (!text ? h('p', { text: t('pay.no_instructions') }) : null),
            text ? h('div', { class: 'lr-message-box', text }) : null,
            h('div', { class: 'lr-alert info' }, t('pay.manual_note')),
            h('div', { class: 'lr-actions' }, backLink()));
    }

    async function startPayment() {
        try {
            const result = await api('POST', `/api/orders/track/${encodeURIComponent(token)}/pay`, { body: { lang: window.LR.lang } });
            display = result.display;
            if (display.type === 'redirect' && /^https:\/\//.test(display.url)) {
                app.replaceChildren(h('p', { class: 'lr-center', text: t('pay.redirecting') }));
                location.href = display.url;
                return;
            }
            render();
        } catch (err) {
            app.replaceChildren(h('div', { class: 'lr-card lr-center' },
                h('div', { class: 'lr-alert error', text: err.code === 'payment_not_allowed' ? t('pay.not_allowed') : window.LR.errorText(err) }),
                backLink()));
        }
    }

    function render() {
        document.title = t('pay.title');
        if (display) return app.replaceChildren(instructionsCard());
        const card = h('div', { class: 'lr-card lr-center' },
            h('h2', { text: t('pay.title') }),
            h('p', { class: 'lr-muted' }, `${view.number} · ${view.product.name}`),
            h('p', null, h('strong', { class: 'lr-ltr', text: money(view.finalCents, view.currency) })),
            h('div', { class: 'lr-actions' },
                h('button', { type: 'button', class: 'lr-btn success big', onclick: startPayment }, `💳 ${t('track.pay_now')}`)));
        app.replaceChildren(card);
    }

    async function load() {
        try {
            view = await api('GET', `/api/orders/track/${encodeURIComponent(token)}?lang=${window.LR.lang}`);
        } catch (err) {
            app.replaceChildren(h('div', { class: 'lr-card lr-center' }, h('p', { text: t('track.not_found') }), h('a', { class: 'lr-btn secondary', href: '/', text: t('back_to_store') })));
            return;
        }
        if (!view.canPay) {
            app.replaceChildren(h('div', { class: 'lr-card lr-center' },
                h('div', { class: 'lr-alert warn', text: t('pay.not_allowed') }), backLink()));
            return;
        }
        // Already started before: just show the instructions again.
        if (view.status === 'awaiting_payment') await startPayment(); else render();
    }

    document.getElementById('topActions').append(window.LR.langButton(() => { display = null; load(); }));
    window.LR.applyPageLang();
    if (!token) app.replaceChildren(h('div', { class: 'lr-card lr-center', text: t('track.not_found') })); else load();
})();
