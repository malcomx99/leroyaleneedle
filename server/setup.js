'use strict';
/*
 * First-time setup:  npm run setup
 * Creates/updates the owner account and writes the .env settings file.
 * Non-interactive use: ADMIN_USERNAME=... ADMIN_PASSWORD=... npm run setup
 */
const fs = require('node:fs');
const readline = require('node:readline');
const config = require('./config');
const auth = require('./auth');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (question, fallback = '') => new Promise(resolve => {
    rl.question(fallback ? `${question} [${fallback}]: ` : `${question}: `, answer => resolve(answer.trim() || fallback));
});

function askHidden(question) {
    return new Promise(resolve => {
        if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
            console.log('(Your terminal cannot hide typing; the password will be visible.)');
            return rl.question(question, resolve);
        }
        rl.pause();
        process.stdout.write(question);
        process.stdin.setRawMode(true);
        process.stdin.resume();
        process.stdin.setEncoding('utf8');
        let value = '';
        const onData = chunk => {
            for (const ch of chunk) {
                if (ch === '\r' || ch === '\n') {
                    process.stdin.setRawMode(false);
                    process.stdin.removeListener('data', onData);
                    process.stdout.write('\n');
                    rl.resume();
                    return resolve(value);
                }
                if (ch === '\u0003') process.exit(1);
                if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
                else value += ch;
            }
        };
        process.stdin.on('data', onData);
    });
}

function writeEnv(values) {
    const lines = [
        '# LeRoyale Needle settings (created by npm run setup). Never share this file.',
        ...Object.entries(values).map(([key, value]) => `${key}=${value}`),
        ''
    ];
    fs.writeFileSync(config.ENV_FILE, lines.join('\n'), { mode: 0o600 });
}

async function main() {
    console.log('\n=== LeRoyale Needle – setup ===\n');

    const nonInteractive = !!(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD);

    if (!fs.existsSync(config.ENV_FILE) && !nonInteractive) {
        console.log('Store settings (press Enter to accept the value in brackets).\n');
        const url = await ask('Public website address (use https://... once online)', 'http://localhost:3000');
        const owner = await ask('Owner WhatsApp number with country code, digits only (e.g. 14165551234)');
        const lang = await ask('Language of the owner notifications (ar / en / fr)', 'ar');
        console.log('\nWhatsApp Business Cloud API (optional – leave empty to send messages manually from the dashboard).');
        const token = await ask('WhatsApp access token');
        const phoneId = token ? await ask('WhatsApp phone number ID') : '';
        console.log('\nManual payment (e.g. Interac e-transfer) – shown to customers after you approve an order.');
        const email = await ask('E-transfer email');
        writeEnv({
            PORT: new URL(url).port || '3000',
            PUBLIC_URL: url,
            OWNER_WHATSAPP: owner.replace(/\D/g, ''),
            OWNER_LANG: ['ar', 'en', 'fr'].includes(lang) ? lang : 'ar',
            WHATSAPP_TOKEN: token,
            WHATSAPP_PHONE_NUMBER_ID: phoneId,
            PAYMENT_PROVIDER: 'manual',
            PAYMENT_ETRANSFER_EMAIL: email
        });
        console.log('\nSaved .env');
    } else if (!fs.existsSync(config.ENV_FILE)) {
        writeEnv({ PORT: '3000', PUBLIC_URL: 'http://localhost:3000', PAYMENT_PROVIDER: 'manual' });
    } else {
        console.log('.env already exists – keeping your settings (edit the file to change them).');
    }

    const username = nonInteractive ? process.env.ADMIN_USERNAME : await ask('\nOwner login name', 'owner');
    let password = process.env.ADMIN_PASSWORD;
    if (!password) {
        for (;;) {
            password = await askHidden('Choose a password (at least 10 characters): ');
            const problem = auth.validatePasswordStrength(password);
            if (problem) { console.log(problem); continue; }
            const again = await askHidden('Repeat the password: ');
            if (again !== password) { console.log('The passwords do not match.'); continue; }
            break;
        }
    }
    auth.createAdmin(username, password);
    console.log(`\nOwner account "${username}" is ready. Start the site with:  npm start`);
    console.log(`Then open ${config.PUBLIC_URL}/admin/\n`);
    rl.close();
}

main().catch(err => {
    console.error(err.message || err);
    process.exit(1);
});

