'use strict';
/*
 * Product photo storage.
 *
 *   local  – files in data/uploads, served from /uploads/<name> (default; survives restarts
 *            as long as the server's disk does)
 *   s3     – any S3-compatible bucket (AWS S3, Cloudflare R2, Backblaze B2, DigitalOcean Spaces…),
 *            selected automatically when the S3_* settings in .env are filled in
 *
 * The file type is detected from the file's own bytes (never from the name or the
 * Content-Type header the browser sent), and every file gets a random name.
 */
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const config = require('./config');
const { signRequest } = require('./sigv4');

const TYPES = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp'
};

/** { ext, mime } for JPEG / PNG / WebP data, otherwise null. */
function detectImage(buffer) {
    if (buffer.length < 12) return null;
    if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) return { ext: 'jpg', mime: TYPES.jpg };
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return { ext: 'png', mime: TYPES.png };
    if (buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') return { ext: 'webp', mime: TYPES.webp };
    return null;
}

const newName = ext => `${crypto.randomBytes(16).toString('hex')}.${ext}`;
const NAME_RE = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

// ---- local disk -------------------------------------------------------------------
const local = {
    id: 'local',
    persistent: false,

    async save(buffer, { ext }) {
        const name = newName(ext);
        await fs.mkdir(config.UPLOAD_DIR, { recursive: true });
        await fs.writeFile(path.join(config.UPLOAD_DIR, name), buffer, { mode: 0o640 });
        return { key: name, url: `/uploads/${name}` };
    },

    async remove(key) {
        if (!NAME_RE.test(key)) return;
        await fs.rm(path.join(config.UPLOAD_DIR, key), { force: true });
    }
};

// ---- S3-compatible -----------------------------------------------------------------
function s3Configured() {
    const s = config.S3;
    return !!(s.endpoint && s.bucket && s.accessKeyId && s.secretAccessKey && s.publicUrl);
}

const s3 = {
    id: 's3',
    persistent: true,

    objectUrl(key) {
        const s = config.S3;
        return new URL(`${s.endpoint}/${encodeURIComponent(s.bucket)}/${key.split('/').map(encodeURIComponent).join('/')}`);
    },

    async request(method, key, body, headers = {}) {
        const s = config.S3;
        const url = this.objectUrl(key);
        const signed = signRequest({
            method, url, headers, body: body || '', region: s.region,
            accessKeyId: s.accessKeyId, secretAccessKey: s.secretAccessKey
        });
        const { host, ...sendHeaders } = signed; // fetch sets Host itself
        const response = await fetch(url, { method, headers: sendHeaders, body: body || undefined, signal: AbortSignal.timeout(30000) });
        if (!response.ok) {
            const detail = (await response.text().catch(() => '')).slice(0, 300);
            throw new Error(`Storage ${method} failed: HTTP ${response.status} ${detail}`);
        }
    },

    async save(buffer, { ext, mime }) {
        const key = `${config.S3.prefix}${newName(ext)}`;
        await this.request('PUT', key, buffer, {
            'content-type': mime,
            'cache-control': 'public, max-age=31536000, immutable'
        });
        return { key, url: `${config.S3.publicUrl}/${key}` };
    },

    async remove(key) {
        if (!key.startsWith(config.S3.prefix)) return;
        await this.request('DELETE', key);
    }
};

const active = () => (s3Configured() ? s3 : local);

/** For the dashboard: where photos are kept and whether that is cloud storage. */
function status() {
    const provider = active();
    return { provider: provider.id, cloud: provider.id === 's3', publicUrl: provider.id === 's3' ? config.S3.publicUrl : '' };
}

/** Origin allowed in the page's Content-Security-Policy for cloud images ('' when local). */
function imageOrigin() {
    if (!s3Configured()) return '';
    try { return new URL(config.S3.publicUrl).origin; } catch { return ''; }
}

async function saveImage(buffer) {
    const type = detectImage(buffer);
    if (!type) return null;
    return active().save(buffer, type);
}

/** Deletes a stored file, whichever provider wrote it. Never throws (a leftover file is harmless). */
async function removeImage(key) {
    if (!key) return;
    try {
        if (NAME_RE.test(key)) await local.remove(key);
        else if (s3Configured()) await s3.remove(key);
    } catch (err) {
        console.error('[storage] could not delete', key, '-', err.message);
    }
}

module.exports = { detectImage, saveImage, removeImage, status, imageOrigin, s3Configured, NAME_RE, TYPES, active };
