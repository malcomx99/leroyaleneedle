'use strict';
/*
 * Payment providers.
 *
 * An order can only become "paid" through orders.recordVerifiedPayment(), and only
 * after a provider has verified the payment. A provider is a plain object:
 *
 *   {
 *     id: 'stripe',
 *     // Called when the customer presses "Pay now" on an APPROVED order.
 *     // Returns { providerRef, display } where display is what the payment page shows:
 *     //   { type: 'redirect', url }                         -> send the customer to a hosted checkout
 *     //   { type: 'instructions', amount, reference, ... }  -> show manual instructions
 *     async createPayment(order, { amountCents, currency, lang }) { ... },
 *
 *     // Optional. Called for POST /api/payments/webhook/<id>. MUST verify the
 *     // gateway's signature and return null when it is invalid; otherwise return
 *     //   { orderNumber, providerRef, status: 'succeeded'|'failed', amountCents, currency }
 *     verifyWebhook(rawBody, headers) { ... },
 *
 *     // Optional. true when the owner can confirm receipt by hand in the dashboard.
 *     manualConfirmation: true
 *   }
 *
 * To add a gateway: create the object above, add it to PROVIDERS and set
 * PAYMENT_PROVIDER=<id> in .env. Nothing else in the app needs to change.
 */
const config = require('./config');
const { money } = require('./format');

const manual = {
    id: 'manual',
    manualConfirmation: true,

    async createPayment(order, { amountCents, currency }) {
        return {
            providerRef: '',
            display: {
                type: 'instructions',
                amount: amountCents,
                currency,
                amountText: money(amountCents, currency),
                reference: order.number,
                etransferEmail: config.PAYMENT_ETRANSFER_EMAIL,
                instructions: {
                    ar: config.PAYMENT_INSTRUCTIONS_AR,
                    en: config.PAYMENT_INSTRUCTIONS_EN
                }
            }
        };
    }
};

const PROVIDERS = { manual };

function activeProvider() {
    const provider = PROVIDERS[config.PAYMENT_PROVIDER];
    if (!provider) throw new Error(`Unknown PAYMENT_PROVIDER "${config.PAYMENT_PROVIDER}"`);
    return provider;
}

const getProvider = id => PROVIDERS[id] || null;

module.exports = { activeProvider, getProvider, PROVIDERS };
