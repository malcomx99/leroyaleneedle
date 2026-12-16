'use strict';
/*
 * Admin authentication: scrypt password hashes, server-side sessions stored as
 * SHA-256 hashes, login throttling.
 */
const crypto = require('node:crypto');
const config = require('./config');
const { db, now } = require('./db');

const COOKIE = 'lr_admin';

// ---- passwords --------------------------------------------------------------
function hashPassword(password) {
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(password, salt, 64);
    return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
    const [scheme, saltHex, hashHex] = String(stored).split('$');
    if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
    return crypto.timingSafeEqual(actual, expected);
}

// A fixed hash so unknown usernames cost the same time as wrong passwords.
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString('hex'));

function validatePasswordStrength(password) {
    if (typeof password !== 'string' || password.length < 10) {
        return 'Password must be at least 10 characters.';
    }
    return null;
}

function createAdmin(username, password) {
    const problem = validatePasswordStrength(password);
    if (problem) throw new Error(problem);
    db.prepare(`INSERT INTO admins (username, password_hash, created_at) VALUES (?, ?, ?)
                ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash`)
        .run(username, hashPassword(password), now());
    // Changing the password signs every device out.
    db.prepare('DELETE FROM sessions WHERE admin_id = (SELECT id FROM admins WHERE username = ?)').run(username);
}

/** Changes the password after checking the current one; signs out every device. */
function changePassword(adminId, current, next) {
    const admin = db.prepare('SELECT username, password_hash FROM admins WHERE id = ?').get(adminId);
    if (!admin || !verifyPassword(current, admin.password_hash)) return 'invalid_credentials';
    if (validatePasswordStrength(next)) return 'password_weak';
    createAdmin(admin.username, next);
    return null;
}

function adminCount() {
    return db.prepare('SELECT COUNT(*) AS n FROM admins').get().n;
}

// ---- login throttling -------------------------------------------------------
const attempts = new Map(); // key -> { count, resetAt }
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function throttleState(key) {
    const entry = attempts.get(key);
    if (!entry || entry.resetAt < Date.now()) {
        attempts.delete(key);
        return { count: 0, resetAt: Date.now() + WINDOW_MS };
    }
    return entry;
}

function isLockedOut(key) {
    return throttleState(key).count >= MAX_ATTEMPTS;
}

function recordFailure(key) {
    const entry = throttleState(key);
    entry.count += 1;
    attempts.set(key, entry);
}

function clearFailures(key) {
    attempts.delete(key);
}

// ---- sessions ---------------------------------------------------------------
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

function login(username, password, ip) {
    const key = `${ip}|${String(username).toLowerCase()}`;
    if (isLockedOut(key) || isLockedOut(`ip|${ip}`)) return { error: 'locked' };

    const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(String(username));
    const ok = verifyPassword(String(password), admin ? admin.password_hash : DUMMY_HASH) && !!admin;
    if (!ok) {
        recordFailure(key);
        recordFailure(`ip|${ip}`);
        return { error: 'invalid' };
    }
    clearFailures(key);

    const token = crypto.randomBytes(32).toString('base64url');
    const csrf = crypto.randomBytes(24).toString('base64url');
    const expires = new Date(Date.now() + config.SESSION_DAYS * 86400 * 1000).toISOString();
    db.prepare('INSERT INTO sessions (token_hash, admin_id, csrf, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
        .run(sha256(token), admin.id, csrf, now(), expires);
    return { token, maxAge: config.SESSION_DAYS * 86400, admin: { id: admin.id, username: admin.username } };
}

function sessionFromRequest(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[COOKIE];
    if (!token) return null;
    const row = db.prepare(`
        SELECT s.token_hash, s.csrf, s.expires_at, a.id AS admin_id, a.username
        FROM sessions s JOIN admins a ON a.id = s.admin_id
        WHERE s.token_hash = ?`).get(sha256(token));
    if (!row) return null;
    if (row.expires_at < now()) {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(row.token_hash);
        return null;
    }
    return { tokenHash: row.token_hash, csrf: row.csrf, adminId: row.admin_id, username: row.username };
}

function logout(session) {
    if (session) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(session.tokenHash);
}

function purgeExpiredSessions() {
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());
}

function sessionCookie(token, maxAge) {
    const parts = [`${COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAge}`];
    if (config.SECURE_COOKIES) parts.push('Secure');
    return parts.join('; ');
}

function clearCookie() {
    return sessionCookie('', 0);
}

function parseCookies(header) {
    const out = {};
    for (const part of String(header || '').split(';')) {
        const i = part.indexOf('=');
        if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return out;
}

module.exports = {
    createAdmin, changePassword, adminCount, login, logout, sessionFromRequest, purgeExpiredSessions,
    sessionCookie, clearCookie, validatePasswordStrength
};
