'use strict';
/*
 * AWS Signature Version 4 (header based) – enough to PUT / DELETE objects on any
 * S3-compatible storage (AWS S3, Cloudflare R2, Backblaze B2, DigitalOcean Spaces, MinIO…)
 * without an SDK. Verified against the example in the AWS documentation (see test/storage.test.js).
 */
const crypto = require('node:crypto');

const sha256Hex = data => crypto.createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();

// RFC 3986 encoding, as S3 requires (keeps "/" in paths)
const encode = (value, keepSlash) => encodeURIComponent(value)
    .replace(/[!'()*]/g, ch => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%2F/g, keepSlash ? '/' : '%2F');

function canonicalQuery(searchParams) {
    return [...searchParams.entries()]
        .map(([k, v]) => [encode(k), encode(v)])
        .sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : (a[0] < b[0] ? -1 : 1)))
        .map(([k, v]) => `${k}=${v}`)
        .join('&');
}

/**
 * Returns the headers to send (including Authorization).
 * headers: extra headers to sign, e.g. { 'content-type': 'image/jpeg' }
 */
function signRequest({ method, url, headers = {}, body = '', region, service = 's3', accessKeyId, secretAccessKey, date = new Date() }) {
    const target = url instanceof URL ? url : new URL(url);
    const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const day = amzDate.slice(0, 8);
    const payloadHash = sha256Hex(body);

    const all = { ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim().replace(/\s+/g, ' ')])),
        host: target.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
    const names = Object.keys(all).sort();
    const canonicalHeaders = names.map(n => `${n}:${all[n]}\n`).join('');
    const signedHeaders = names.join(';');

    const canonicalRequest = [
        method.toUpperCase(),
        encode(decodeURIComponent(target.pathname), true) || '/',
        canonicalQuery(target.searchParams),
        canonicalHeaders,
        signedHeaders,
        payloadHash
    ].join('\n');

    const scope = `${day}/${region}/${service}/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
    const kDate = hmac(`AWS4${secretAccessKey}`, day);
    const signingKey = hmac(hmac(hmac(kDate, region), service), 'aws4_request');
    const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

    return {
        ...all,
        authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope},SignedHeaders=${signedHeaders},Signature=${signature}`
    };
}

module.exports = { signRequest, sha256Hex };
