(function () {
    const { t, h, api, money, formatDate } = window.LR;
    const params = new URLSearchParams(location.search);
    const token = params.get('token') || '';
    const justSubmitted = params.get('new') === '1';
    const app = document.getElementById('app');
    const FINAL = ['delivered', 'rejected'];
    let view = null;
    let timer = null;

    function toast(message) {
        const el = document.getElementById('toast');
        el.textContent = message;
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), 2500);
    }

    function render() {
        if (!view) return;
        document.title = `${view.number} · ${t('track.title')}`;
        const nodes = [];

        if (justSubmitted && view.status === 'pending_approval') {
            const link = location.origin + location.pathname + '?token=' + encodeURIComponent(token);
            nodes.push(h('div', { class: 'lr-alert success' },
                h('strong', { text: t('track.received_title') }),
                h('p', { text: t('track.received_body') }),
                h('div', { class: 'lr-small' }, t('track.save_link')),
                h('div', { class: 'adm-link' },
                    h('input', { type: 'text', readonly: true, value: link, 'aria-label': t('track.save_link') }),
                    h('button', { type: 'button', class: 'lr-btn secondary', onclick: async (e) => {
                        try { await navigator.clipboard.writeText(link); e.target.textContent = t('track.copied'); } catch (err) { /* ignore */ }
                    } }, t('track.copy_link')))));
        }

        // Status card
        const head = h('div', { class: 'lr-product-head' },
            view.product.image ? h('img', { src: view.product.image, alt: view.product.name }) : null,
            h('div', null,
                h('h2', { text: view.product.name }),
                h('div', { class: 'lr-muted lr-small' }, `${t('track.order')} `, h('span', { class: 'lr-ltr', text: view.number })),
                h('span', { class: 'lr-badge', dataset: { status: view.status }, text: t(`status.${view.status}`) })));
        const status = h('div', { class: 'lr-card' }, head,
            h('p', { text: t(`track.explain.${view.status}`) }));

        if (view.ownerMessage) {
            status.append(h('div', { class: 'lr-muted lr-small', text: t('track.message_from_store') }),
                h('div', { class: 'lr-message-box', text: view.ownerMessage }));
        }

        const actions = h('div', { class: 'lr-actions' });
        if (view.canPay) {
            actions.append(h('a', { class: 'lr-btn success big', href: view.payUrl }, `💳 ${t('track.pay_now')} · ${money(view.finalCents, view.currency)}`));
        }
        if (view.ownerWhatsapp) {
            const urgent = view.status === 'changes_requested';
            actions.append(h('a', { class: `lr-btn ${urgent ? '' : 'secondary'}`, href: view.ownerWhatsapp, target: '_blank', rel: 'noopener' },
                `💬 ${t('track.contact_whatsapp')}`));
        }
        if (actions.children.length) status.append(actions);
        nodes.push(status);

        // Details
        const rows = [h('dt', { text: t('track.product') }), h('dd', { text: `${view.product.name} × ${view.quantity}` })];
        view.customization.forEach(r => rows.push(h('dt', { text: r.label }), h('dd', { text: r.value })));
        if (view.customerNotes) rows.push(h('dt', { text: t('track.notes') }), h('dd', { text: view.customerNotes }));
        if (view.finalCents != null) rows.push(h('dt', { text: t('track.total') }), h('dd', { text: money(view.finalCents, view.currency) }));
        else if (view.estimatedCents) rows.push(h('dt', { text: t('track.estimate') }), h('dd', { text: `${t('currency_from')} ${money(view.estimatedCents, view.currency)}` }));
        nodes.push(h('div', { class: 'lr-card' }, h('h3', { text: t('track.details') }), h('dl', { class: 'lr-kv' }, rows)));

        // Timeline (newest first)
        const items = view.timeline.slice().reverse().map(ev => h('li', null,
            h('strong', { text: t(`ev.${ev.type}`) !== `ev.${ev.type}` ? t(`ev.${ev.type}`) : t('ev.status') }),
            ev.status ? h('span', { class: 'lr-muted' }, ` · ${t(`status.${ev.status}`)}`) : null,
            h('div', { class: 'when', text: formatDate(ev.at) }),
            ev.message ? h('div', { class: 'msg', text: ev.message }) : null));
        nodes.push(h('div', { class: 'lr-card' }, h('h3', { text: t('track.timeline') }), h('ul', { class: 'lr-timeline' }, items)));

        app.replaceChildren(...nodes);
    }

    function renderError(err) {
        const text = err.status === 404 ? t('track.not_found') : window.LR.errorText(err);
        app.replaceChildren(h('div', { class: 'lr-card lr-center' }, h('p', { text }), h('a', { class: 'lr-btn secondary', href: '/', text: t('back_to_store') })));
    }

    async function load() {
        try {
            view = await api('GET', `/api/orders/track/${encodeURIComponent(token)}?lang=${window.LR.lang}`);
            render();
        } catch (err) {
            if (!view) renderError(err);
        }
    }

    function schedule() {
        clearInterval(timer);
        timer = setInterval(() => {
            if (!document.hidden && view && !FINAL.includes(view.status)) load();
        }, 30000);
    }

    const bar = document.getElementById('topActions');
    bar.append(window.LR.langButton(() => load()));
    window.LR.applyPageLang();
    if (!token) renderError({ status: 404 }); else { load(); schedule(); }
})();
