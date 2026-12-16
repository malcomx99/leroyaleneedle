(function () {
    const { t, h, api, money, formatDate, errorText } = window.LR;
    const STATUSES = window.LR_CATALOG.STATUSES;
    const app = document.getElementById('app');
    const topActions = document.getElementById('topActions');

    const state = { me: null, filter: 'open', q: '', stats: {}, orders: [], total: 0, selectedId: null, detail: null, busy: false };
    let refreshTimer = null;
    let searchTimer = null;

    // ---- helpers ------------------------------------------------------------------
    function toast(message, isError) {
        const el = document.getElementById('toast');
        el.textContent = message;
        el.classList.toggle('error', !!isError);
        el.classList.add('show');
        clearTimeout(toast.timer);
        toast.timer = setTimeout(() => el.classList.remove('show'), isError ? 5000 : 2800);
    }

    const post = (path, body) => api('POST', `/api/admin${path}`, { body: body || {}, csrf: state.me && state.me.csrf });

    function handleError(err) {
        if (err.status === 401) { state.me = null; showLogin(); return; }
        toast(errorText(err), true);
    }

    const productName = d => (window.LR.lang === 'en' ? d.product.nameEn : window.LR.lang === 'fr' ? d.product.nameFr || d.product.nameEn : '') || d.product.name;
    const listProductName = o => (window.LR.lang === 'en' ? o.productNames.en : window.LR.lang === 'fr' ? o.productNames.fr || o.productNames.en : '') || o.productName;
    const price = o => (o.finalCents != null ? money(o.finalCents, o.currency) : (o.estimatedCents ? `${t('currency_from')} ${money(o.estimatedCents, o.currency)}` : '—'));
    const openCount = () => ['pending_approval', 'changes_requested', 'approved', 'awaiting_payment'].reduce((n, s) => n + (state.stats[s] || 0), 0);

    // ---- login ----------------------------------------------------------------------
    function showLogin() {
        document.title = t('admin.title');
        clearInterval(refreshTimer);
        renderTopActions(false);
        const user = h('input', { type: 'text', id: 'u', autocomplete: 'username', required: true, autofocus: true });
        const pass = h('input', { type: 'password', id: 'p', autocomplete: 'current-password', required: true });
        const error = h('div', { class: 'lr-error' });
        const submit = h('button', { type: 'submit', class: 'lr-btn block big', text: t('admin.signin') });
        const form = h('form', { class: 'lr-card adm-login', onsubmit: async (e) => {
            e.preventDefault();
            submit.disabled = true;
            error.textContent = '';
            try {
                await api('POST', '/api/admin/login', { body: { username: user.value.trim(), password: pass.value } });
                await boot();
            } catch (err) {
                error.textContent = errorText(err);
                submit.disabled = false;
            }
        } },
            h('h2', { text: t('admin.login') }),
            h('div', { class: 'lr-field' }, h('label', { for: 'u', text: t('admin.username') }), user),
            h('div', { class: 'lr-field' }, h('label', { for: 'p', text: t('admin.password') }), pass),
            error, submit);
        app.replaceChildren(form);
    }

    function renderTopActions(loggedIn) {
        const items = [window.LR.langButton(() => { renderTopActions(!!state.me); if (state.me) { renderDashboard(); } else showLogin(); })];
        if (loggedIn) {
            items.push(h('button', { type: 'button', class: 'lr-lang-btn', onclick: showPasswordDialog, text: t('admin.password_change') }));
            items.push(h('button', { type: 'button', class: 'lr-lang-btn', onclick: async () => {
                try { await post('/logout'); } catch (e) { /* ignore */ }
                state.me = null;
                showLogin();
            }, text: t('admin.logout') }));
        }
        topActions.replaceChildren(...items);
    }

    function showPasswordDialog() {
        const dialog = h('dialog', { class: 'order-dialog' });
        const current = h('input', { type: 'password', autocomplete: 'current-password', required: true });
        const next = h('input', { type: 'password', autocomplete: 'new-password', required: true, minlength: 10 });
        const error = h('div', { class: 'lr-error' });
        dialog.append(h('form', { class: 'od-body', method: 'dialog', onsubmit: async (e) => {
            e.preventDefault();
            error.textContent = '';
            try {
                await post('/password', { current: current.value, next: next.value });
                dialog.close();
                toast(t('admin.password_changed'));
                state.me = null;
                showLogin();
            } catch (err) { error.textContent = errorText(err); }
        } },
            h('h2', { text: t('admin.password_change') }),
            h('div', { class: 'lr-field' }, h('label', { text: t('admin.current_password') }), current),
            h('div', { class: 'lr-field' }, h('label', { text: t('admin.new_password') }), next),
            error,
            h('div', { class: 'lr-actions' },
                h('button', { type: 'submit', class: 'lr-btn', text: t('admin.password_change') }),
                h('button', { type: 'button', class: 'lr-btn secondary', onclick: () => dialog.close(), text: t('close') }))));
        dialog.addEventListener('close', () => dialog.remove());
        document.body.append(dialog);
        dialog.showModal();
    }

    // ---- data loading ------------------------------------------------------------------
    async function loadList({ keepDetail = true } = {}) {
        try {
            const query = new URLSearchParams({ status: state.filter, q: state.q });
            const data = await api('GET', `/api/admin/orders?${query}`);
            state.orders = data.orders;
            state.total = data.total;
            state.stats = data.stats;
            document.title = `${openCount() ? `(${state.stats.pending_approval || 0}) ` : ''}${t('admin.title')}`;
            if (keepDetail) renderDashboard({ listOnly: true });
        } catch (err) { handleError(err); }
    }

    async function openOrder(id) {
        state.selectedId = id;
        history.replaceState(null, '', `#order-${id}`);
        try {
            state.detail = await api('GET', `/api/admin/orders/${id}`);
            renderDashboard({ detailOnly: true });
            document.querySelector('.adm-detail')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        } catch (err) { handleError(err); }
    }

    async function act(path, body, { confirmText } = {}) {
        if (confirmText && !window.confirm(confirmText)) return;
        if (state.busy) return;
        state.busy = true;
        try {
            const result = await post(`/orders/${state.detail.id}${path}`, body);
            state.detail = result.order;
            const n = result.notification;
            if (n && n.status !== 'sent') toast(`${t('admin.notif.' + n.status)} — ${t('admin.send_manually')} ↓`, true);
            else toast(t('admin.saved'));
            await loadList({ keepDetail: false });
            renderDashboard();
        } catch (err) { handleError(err); } finally { state.busy = false; }
    }

    // ---- views -----------------------------------------------------------------------------
    function tabsView() {
        const tabs = [{ id: 'open', label: t('admin.tab.open'), n: openCount() }, { id: 'all', label: t('admin.tab.all'), n: Object.values(state.stats).reduce((a, b) => a + b, 0) }]
            .concat(STATUSES.map(s => ({ id: s, label: t(`status.${s}`), n: state.stats[s] || 0 })));
        return h('div', { class: 'adm-tabs', role: 'tablist' }, tabs.map(tab => h('button', {
            type: 'button', class: `adm-tab${state.filter === tab.id ? ' active' : ''}`, role: 'tab',
            onclick: () => { state.filter = tab.id; loadList(); }
        }, tab.label, h('span', { class: 'n', text: tab.n }))));
    }

    function listView() {
        if (!state.orders.length) return h('div', { class: 'adm-empty', text: t('admin.no_orders') });
        return h('div', { class: 'adm-list' }, state.orders.map(o => h('button', {
            type: 'button', class: `adm-item${state.selectedId === o.id ? ' active' : ''}`, onclick: () => openOrder(o.id)
        },
            o.productImage ? h('img', { src: o.productImage, alt: '', loading: 'lazy', onerror: (e) => e.target.replaceWith(h('div', { class: 'ph', text: '🧵' })) }) : h('div', { class: 'ph', text: '✨' }),
            h('div', { class: 'info' },
                h('div', null, h('span', { class: 'num lr-ltr', text: o.number }), ' ', h('span', { class: 'lr-badge', dataset: { status: o.status }, text: t(`status.${o.status}`) })),
                h('div', { class: 'name', text: o.customerName }),
                h('div', { class: 'prod', text: `${listProductName(o)} × ${o.quantity}` }),
                h('div', { class: 'when', text: `${formatDate(o.createdAt)} · ${price(o)}` })))));
    }

    function field(labelText, control, hint) {
        return h('div', { class: 'lr-field' }, h('label', { text: labelText }), control, hint ? h('div', { class: 'lr-hint', text: hint }) : null);
    }

    function decisionPanel(d) {
        const allowed = d.allowedActions;
        const panel = h('div', { class: 'lr-card adm-decision' });
        const nodes = [];

        const canApprove = allowed.includes('approved');
        const canChanges = allowed.includes('changes_requested');
        const canReject = allowed.includes('rejected');

        if (canApprove || canChanges || canReject) {
            const initial = d.finalCents != null ? d.finalCents : d.estimatedCents;
            const priceInput = h('input', { type: 'number', min: '1', step: '0.01', inputmode: 'decimal', value: initial ? (initial / 100).toFixed(2) : '' });
            const message = h('textarea', { maxlength: 1000, placeholder: t('admin.message_optional') });
            const approving = d.status === 'approved' || d.status === 'awaiting_payment';
            if (canApprove) nodes.push(field(t('admin.final_price'), priceInput, t('admin.final_price_hint')));
            nodes.push(field(`${t('admin.message')} (${t('admin.message_optional')} / ${t('admin.request_changes')}: ${t('admin.message_required')})`, message));
            const buttons = h('div', { class: 'lr-actions' });
            if (canApprove) buttons.append(h('button', { type: 'button', class: 'lr-btn success big', onclick: () => act('/approve', { finalPrice: priceInput.value, message: message.value }) },
                `✅ ${approving ? t('admin.approve_update') : t('admin.approve')}`));
            if (canChanges) buttons.append(h('button', { type: 'button', class: 'lr-btn warn', onclick: () => {
                if (!message.value.trim()) { toast(t('err.message_required'), true); message.focus(); return; }
                act('/request-changes', { message: message.value });
            } }, `✏️ ${t('admin.request_changes')}`));
            if (canReject) buttons.append(h('button', { type: 'button', class: 'lr-btn danger', onclick: () => act('/reject', { message: message.value }, { confirmText: t('admin.confirm_reject') }) }, `✖ ${t('admin.reject')}`));
            nodes.push(buttons);
        }

        if (allowed.includes('pending_approval')) {
            nodes.push(h('div', { class: 'lr-actions' }, h('button', { type: 'button', class: 'lr-btn secondary', onclick: () => act('/reopen') }, `↩ ${t('admin.reopen')}`)));
        }

        if (d.canConfirmPayment) {
            const ref = h('input', { type: 'text', maxlength: 60 });
            nodes.push(h('hr'), h('h3', { text: `💰 ${t('admin.confirm_payment')}` }),
                h('p', { class: 'lr-muted lr-small', text: t('admin.confirm_payment_hint') }),
                field(t('admin.payment_ref'), ref),
                h('button', { type: 'button', class: 'lr-btn big', onclick: () => act('/confirm-payment', { reference: ref.value }, { confirmText: `${t('admin.confirm_ask')} ${money(d.finalCents, d.currency)}` }) }, `💰 ${t('admin.confirm_payment')}`));
        }

        const steps = allowed.filter(s => ['in_production', 'ready', 'shipped', 'delivered'].includes(s));
        if (steps.length) {
            const message = h('textarea', { maxlength: 1000, placeholder: t('admin.message_optional') });
            nodes.push(h('h3', { text: t('admin.step_label') }), field(t('admin.message'), message),
                h('div', { class: 'lr-actions' }, steps.map(s => h('button', { type: 'button', class: 'lr-btn', onclick: () => act('/advance', { status: s, message: message.value }) }, `${t('admin.advance')}: ${t(`status.${s}`)}`))));
        }

        if (!nodes.length) return null;
        panel.append(...nodes);
        return panel;
    }

    function notificationsView(d) {
        const nodes = [];
        if (!state.me.whatsappConfigured) nodes.push(h('div', { class: 'lr-alert warn', text: t('admin.wa_warning') }));
        if (!state.me.ownerWhatsapp) nodes.push(h('div', { class: 'lr-alert warn', text: t('admin.owner_wa_warning') }));
        d.notifications.forEach(n => nodes.push(h('div', { class: 'adm-notif' },
            h('div', { class: 'row' },
                h('strong', { text: n.audience === 'owner' ? t('admin.notif.owner') : t('admin.notif.customer') }),
                h('span', { class: 'lr-badge', dataset: { status: n.status === 'sent' ? 'approved' : n.status === 'failed' ? 'rejected' : 'pending_approval' }, text: t(`admin.notif.${n.status}`) }),
                h('span', { class: 'lr-muted lr-small', text: formatDate(n.created_at) })),
            n.error && n.status !== 'sent' ? h('div', { class: 'lr-small lr-muted lr-ltr', text: n.error }) : null,
            h('pre', { text: n.body }),
            h('div', { class: 'row' },
                n.waLink ? h('a', { class: 'lr-btn secondary', href: n.waLink, target: '_blank', rel: 'noopener', text: `💬 ${t('admin.send_manually')}` }) : null,
                n.status !== 'sent' && state.me.whatsappConfigured ? h('button', { type: 'button', class: 'lr-btn secondary', onclick: async () => {
                    try { await post(`/notifications/${n.id}/resend`); await openOrder(d.id); } catch (err) { handleError(err); }
                }, text: t('admin.retry') }) : null))));
        return h('div', { class: 'lr-card' }, h('h3', { text: `💬 ${t('admin.notifications')}` }), nodes);
    }

    function detailView(d) {
        const lang = window.LR.lang;
        const wrap = h('div', null);
        wrap.append(h('button', { type: 'button', class: 'lr-btn secondary adm-detail-back', onclick: () => { state.selectedId = null; state.detail = null; history.replaceState(null, '', location.pathname); renderDashboard(); } }, `↩ ${t('admin.tab.all')}`));

        // Header + product photo
        wrap.append(h('div', { class: 'lr-card' },
            h('div', { class: 'adm-head' },
                d.product.image ? h('img', { class: 'adm-photo', src: d.product.image, alt: productName(d), onerror: (e) => e.target.remove() }) : null,
                h('div', { class: 'txt' },
                    h('h2', null, h('span', { class: 'lr-ltr', text: d.number }), ' '),
                    h('span', { class: 'lr-badge', dataset: { status: d.status }, text: t(`status.${d.status}`) }),
                    h('h3', { text: `${productName(d)} × ${d.quantity}` }),
                    h('div', { class: 'lr-muted lr-small', text: `${t('admin.created')}: ${formatDate(d.createdAt)}` }),
                    h('dl', { class: 'lr-kv' },
                        h('dt', { text: t('admin.estimated') }), h('dd', { text: d.estimatedCents ? money(d.estimatedCents, d.currency) : '—' }),
                        d.finalCents != null ? [h('dt', { text: t('admin.final_price') }), h('dd', { text: money(d.finalCents, d.currency) })] : null)))));

        // Customization
        const rows = d.customization[lang].flatMap(r => [h('dt', { text: r.label }), h('dd', { text: r.value })]);
        if (d.customerNotes) rows.push(h('dt', { text: t('admin.customer_notes') }), h('dd', { text: d.customerNotes }));
        wrap.append(h('div', { class: 'lr-card' }, h('h3', { text: `🧵 ${t('admin.customization')}` }), h('dl', { class: 'lr-kv' }, rows)));

        // Customer
        const c = d.customer;
        wrap.append(h('div', { class: 'lr-card' }, h('h3', { text: `👤 ${t('admin.customer')}` }),
            h('dl', { class: 'lr-kv' },
                h('dt', { text: t('admin.customer') }), h('dd', { text: c.name }),
                h('dt', { text: t('admin.phone') }), h('dd', null, h('span', { class: 'lr-ltr', text: c.phone })),
                c.email ? [h('dt', { text: t('admin.email') }), h('dd', null, h('span', { class: 'lr-ltr', text: c.email }))] : null,
                h('dt', { text: t('admin.preferred') }), h('dd', { text: t(`form.contact.${c.preferredContact}`) })),
            h('div', { class: 'adm-contact' },
                h('a', { class: 'lr-btn success', href: c.whatsappLink, target: '_blank', rel: 'noopener', text: `💬 ${t('admin.open_whatsapp')}` }),
                h('a', { class: 'lr-btn secondary', href: `tel:${c.phone}`, text: `📞 ${t('admin.call')}` }),
                c.email ? h('a', { class: 'lr-btn secondary', href: `mailto:${c.email}`, text: `✉ ${t('admin.email')}` }) : null)));

        const decision = decisionPanel(d);
        if (decision) wrap.append(decision);

        // Message already sent to the customer
        if (d.ownerMessage) wrap.append(h('div', { class: 'lr-card' }, h('div', { class: 'lr-muted lr-small', text: t('track.message_from_store') }), h('div', { class: 'lr-message-box', text: d.ownerMessage })));

        // Private notes
        const notes = h('textarea', { maxlength: 1000 });
        notes.value = d.ownerNotes;
        wrap.append(h('div', { class: 'lr-card' }, h('h3', { text: `📝 ${t('admin.private_notes')}` }), notes,
            h('div', { class: 'lr-actions' }, h('button', { type: 'button', class: 'lr-btn secondary', onclick: async () => {
                try { const r = await post(`/orders/${d.id}/notes`, { notes: notes.value }); state.detail = r.order; toast(t('admin.saved')); renderDashboard({ detailOnly: true }); } catch (err) { handleError(err); }
            }, text: t('admin.save_notes') }))));

        // Payments
        if (d.payments.length) {
            wrap.append(h('div', { class: 'lr-card' }, h('h3', { text: `💰 ${t('admin.payments')}` }),
                d.payments.map(p => h('div', { class: 'lr-small' }, `${money(p.amount_cents, p.currency)} · ${p.provider} · ${p.status}${p.verified_by ? ` · ${p.verified_by}` : ''}${p.verified_at ? ` · ${formatDate(p.verified_at)}` : ''}`))));
        }

        wrap.append(notificationsView(d));

        // Customer link
        const linkInput = h('input', { type: 'text', readonly: true, value: d.trackUrl });
        wrap.append(h('div', { class: 'lr-card' }, h('h3', { text: t('admin.customer_link') }),
            h('div', { class: 'adm-link' }, linkInput, h('button', { type: 'button', class: 'lr-btn secondary', onclick: async (e) => {
                try { await navigator.clipboard.writeText(d.trackUrl); e.target.textContent = t('track.copied'); } catch (err) { linkInput.select(); }
            }, text: t('admin.copy') }))));

        // Timeline
        wrap.append(h('div', { class: 'lr-card' }, h('h3', { text: t('admin.timeline') }),
            h('ul', { class: 'lr-timeline' }, d.events.slice().reverse().map(ev => h('li', null,
                h('strong', { text: ev.type === 'note' ? `📝 ${t('admin.private_notes')}` : (t(`ev.${ev.type}`) !== `ev.${ev.type}` ? t(`ev.${ev.type}`) : t('ev.status')) }),
                ev.to_status ? h('span', { class: 'lr-muted', text: ` · ${t(`status.${ev.to_status}`)}` }) : null,
                h('div', { class: 'when', text: `${formatDate(ev.created_at)} · ${ev.actor === 'customer' ? t('admin.actor.customer') : ev.actor}` }),
                ev.message ? h('div', { class: 'msg', text: ev.message }) : null)))));

        return wrap;
    }

    function renderDashboard(opts = {}) {
        renderTopActions(true);
        const pending = state.stats.pending_approval || 0;
        let layout = app.querySelector('.adm-layout');

        if (!layout || (!opts.listOnly && !opts.detailOnly)) {
            const search = h('input', { type: 'search', value: state.q, placeholder: t('admin.search'), 'aria-label': t('admin.search'), oninput: (e) => {
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => { state.q = e.target.value.trim(); loadList(); }, 300);
            } });
            app.replaceChildren(
                pending ? h('div', { class: 'adm-pending', id: 'pendingBanner', text: `🔔 ${pending} ${t('admin.pending_count')}` }) : h('div', { id: 'pendingBanner' }),
                h('div', { class: 'adm-toolbar' }, search, h('button', { type: 'button', class: 'lr-btn secondary', onclick: () => { loadList(); if (state.selectedId) openOrder(state.selectedId); }, text: `⟳ ${t('admin.refresh')}` })),
                h('div', { id: 'tabsHost' }),
                h('div', { class: `adm-layout${state.detail ? ' detail-open' : ''}` },
                    h('div', { class: 'adm-list-col', id: 'listHost' }),
                    h('div', { class: 'adm-detail', id: 'detailHost' })));
            layout = app.querySelector('.adm-layout');
            opts = {};
        }

        const banner = document.getElementById('pendingBanner');
        banner.className = pending ? 'adm-pending' : '';
        banner.textContent = pending ? `🔔 ${pending} ${t('admin.pending_count')}` : '';

        if (!opts.detailOnly) {
            document.getElementById('tabsHost').replaceChildren(tabsView());
            document.getElementById('listHost').replaceChildren(listView());
        }
        if (!opts.listOnly) {
            const host = document.getElementById('detailHost');
            host.replaceChildren(state.detail ? detailView(state.detail) : h('div', { class: 'adm-empty', text: t('admin.no_orders') }));
            layout.classList.toggle('detail-open', !!state.detail);
        }
        if (opts.listOnly) layout.classList.toggle('detail-open', !!state.detail);
        // after an action the list badges (status) must follow the detail view
        if (opts.detailOnly) document.getElementById('listHost').replaceChildren(listView());
    }

    // ---- boot ---------------------------------------------------------------------------------
    async function boot() {
        try {
            state.me = await api('GET', '/api/admin/me');
        } catch (err) {
            if (err.status === 401) return showLogin();
            app.replaceChildren(h('div', { class: 'lr-alert error', text: errorText(err) }));
            return;
        }
        await loadList({ keepDetail: false });
        renderDashboard();
        const hash = location.hash.match(/^#order-(\d+)$/);
        if (hash) await openOrder(Number(hash[1]));
        clearInterval(refreshTimer);
        refreshTimer = setInterval(() => { if (!document.hidden && state.me) loadList(); }, 30000);
    }

    window.LR.applyPageLang();
    window.LR.onLang(() => { /* the language button re-renders the visible view */ });
    boot();
})();
