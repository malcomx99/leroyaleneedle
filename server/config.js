'use strict';
/*
 * Configuration. Values come from environment variables, which are loaded from
 * the .env file next to package.json (create it with `npm run setup`).
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const ENV_FILE = path.join(ROOT, '.env');

if (fs.existsSync(ENV_FILE)) {
    process.loadEnvFile(ENV_FILE);
}

const env = process.env;
const port = Number(env.PORT) || 3000;
const publicUrl = (env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, '');

module.exports = {
    ROOT,
    ENV_FILE,
    PORT: port,
    HOST: env.HOST || '127.0.0.1',
    PUBLIC_URL: publicUrl,
    SECURE_COOKIES: publicUrl.startsWith('https://'),
    TRUST_PROXY: env.TRUST_PROXY === '1',
    ORDER_RATE_LIMIT: Number(env.ORDER_RATE_LIMIT) || 10, // new orders per hour per visitor IP
    DB_FILE: path.resolve(ROOT, env.DB_FILE || 'data/leroyale.db'),

    // Owner (receives new-order notifications; also used for customer "chat with owner" links)
    OWNER_WHATSAPP: (env.OWNER_WHATSAPP || '').replace(/\D/g, ''),
    OWNER_LANG: ['ar', 'en', 'fr'].includes(env.OWNER_LANG) ? env.OWNER_LANG : 'ar',

    // WhatsApp Business Cloud API (Meta). Leave empty to disable automatic sending.
    WHATSAPP_TOKEN: env.WHATSAPP_TOKEN || '',
    WHATSAPP_PHONE_NUMBER_ID: env.WHATSAPP_PHONE_NUMBER_ID || '',
    WHATSAPP_API_VERSION: env.WHATSAPP_API_VERSION || 'v21.0',

    // Payments
    PAYMENT_PROVIDER: env.PAYMENT_PROVIDER || 'manual',
    PAYMENT_ETRANSFER_EMAIL: env.PAYMENT_ETRANSFER_EMAIL || '',
    PAYMENT_INSTRUCTIONS_AR: env.PAYMENT_INSTRUCTIONS_AR || '',
    PAYMENT_INSTRUCTIONS_EN: env.PAYMENT_INSTRUCTIONS_EN || '',
    CURRENCY: 'CAD',

    // Product photos. Without S3_* settings photos are kept on this server's disk (data/uploads).
    // For cloud storage that survives redeploys, point these at any S3-compatible bucket
    // (AWS S3, Cloudflare R2, Backblaze B2, DigitalOcean Spaces, ...).
    UPLOAD_DIR: path.resolve(ROOT, env.UPLOAD_DIR || 'data/uploads'),
    MAX_UPLOAD_BYTES: (Number(env.MAX_UPLOAD_MB) || 6) * 1024 * 1024,
    S3: {
        endpoint: (env.S3_ENDPOINT || '').replace(/\/+$/, ''),
        region: env.S3_REGION || 'auto',
        bucket: env.S3_BUCKET || '',
        accessKeyId: env.S3_ACCESS_KEY_ID || '',
        secretAccessKey: env.S3_SECRET_ACCESS_KEY || '',
        publicUrl: (env.S3_PUBLIC_URL || '').replace(/\/+$/, ''),
        prefix: (env.S3_PREFIX || 'products/').replace(/^\/+/, '')
    },

    SESSION_DAYS: 7
};
