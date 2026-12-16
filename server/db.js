'use strict';
/*
 * SQLite storage (node:sqlite, no external dependencies).
 * All data is persisted in data/leroyale.db.
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('./config');

fs.mkdirSync(path.dirname(config.DB_FILE), { recursive: true });

const db = new DatabaseSync(config.DB_FILE);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec('PRAGMA busy_timeout = 5000');

db.exec(`
CREATE TABLE IF NOT EXISTS admins (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    admin_id   INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
    csrf       TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    number           TEXT NOT NULL UNIQUE,
    token            TEXT NOT NULL UNIQUE,
    status           TEXT NOT NULL,
    product_id       TEXT NOT NULL,
    product_name     TEXT NOT NULL,
    product_name_en  TEXT NOT NULL DEFAULT '',
    product_name_fr  TEXT NOT NULL DEFAULT '',
    product_image    TEXT NOT NULL DEFAULT '',
    category         TEXT NOT NULL,
    quantity         INTEGER NOT NULL DEFAULT 1,
    estimated_cents  INTEGER NOT NULL DEFAULT 0,
    final_cents      INTEGER,
    currency         TEXT NOT NULL DEFAULT 'CAD',
    customization    TEXT NOT NULL,
    customer_name    TEXT NOT NULL,
    phone            TEXT NOT NULL,
    email            TEXT NOT NULL DEFAULT '',
    preferred_contact TEXT NOT NULL DEFAULT 'whatsapp',
    customer_notes   TEXT NOT NULL DEFAULT '',
    lang             TEXT NOT NULL DEFAULT 'ar',
    owner_message    TEXT NOT NULL DEFAULT '',
    owner_notes      TEXT NOT NULL DEFAULT '',
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL,
    approved_at      TEXT,
    paid_at          TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at);

CREATE TABLE IF NOT EXISTS order_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    type        TEXT NOT NULL,
    from_status TEXT,
    to_status   TEXT,
    message     TEXT NOT NULL DEFAULT '',
    visible     INTEGER NOT NULL DEFAULT 1,
    actor       TEXT NOT NULL,
    created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id, id);

CREATE TABLE IF NOT EXISTS notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    audience   TEXT NOT NULL,           -- 'owner' | 'customer'
    channel    TEXT NOT NULL DEFAULT 'whatsapp',
    recipient  TEXT NOT NULL,
    template   TEXT NOT NULL,
    body       TEXT NOT NULL,
    status     TEXT NOT NULL,           -- 'sent' | 'failed' | 'not_configured'
    error      TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_order ON notifications(order_id, id);

CREATE TABLE IF NOT EXISTS payments (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    provider     TEXT NOT NULL,
    provider_ref TEXT NOT NULL DEFAULT '',
    amount_cents INTEGER NOT NULL,
    currency     TEXT NOT NULL,
    status       TEXT NOT NULL,         -- 'pending' | 'succeeded' | 'failed'
    verified_by  TEXT NOT NULL DEFAULT '',
    created_at   TEXT NOT NULL,
    verified_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_provider_ref
    ON payments(provider, provider_ref) WHERE provider_ref <> '';

-- Store catalog (edited from the admin dashboard) -------------------------------------
CREATE TABLE IF NOT EXISTS categories (
    id         TEXT PRIMARY KEY,
    name_ar    TEXT NOT NULL DEFAULT '',
    name_en    TEXT NOT NULL DEFAULT '',
    name_fr    TEXT NOT NULL DEFAULT '',
    position   INTEGER NOT NULL DEFAULT 0,
    enabled    INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
    id           TEXT PRIMARY KEY,
    category_id  TEXT NOT NULL REFERENCES categories(id),
    name_ar      TEXT NOT NULL DEFAULT '',
    name_en      TEXT NOT NULL DEFAULT '',
    name_fr      TEXT NOT NULL DEFAULT '',
    desc_ar      TEXT NOT NULL DEFAULT '',
    desc_en      TEXT NOT NULL DEFAULT '',
    desc_fr      TEXT NOT NULL DEFAULT '',
    price_cents  INTEGER NOT NULL DEFAULT 0,
    tags         TEXT NOT NULL DEFAULT '',
    enabled      INTEGER NOT NULL DEFAULT 1,       -- shown on the website
    availability TEXT NOT NULL DEFAULT 'available', -- available | made_to_order | unavailable
    position     INTEGER NOT NULL DEFAULT 0,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id, position);

CREATE TABLE IF NOT EXISTS product_images (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    url         TEXT NOT NULL,
    storage_key TEXT NOT NULL DEFAULT '',          -- empty for images shipped in /images
    position    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_product_images ON product_images(product_id, position);

CREATE TABLE IF NOT EXISTS product_options (        -- available colours and sizes
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL,                       -- 'color' | 'size'
    value_key  TEXT NOT NULL,
    label_ar   TEXT NOT NULL DEFAULT '',
    label_en   TEXT NOT NULL DEFAULT '',
    label_fr   TEXT NOT NULL DEFAULT '',
    hex        TEXT NOT NULL DEFAULT '',
    position   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_product_options ON product_options(product_id, kind, position);

CREATE TABLE IF NOT EXISTS product_fields (         -- customization fields shown to the customer
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    field_key  TEXT NOT NULL,
    type       TEXT NOT NULL,                       -- text | textarea | select
    required   INTEGER NOT NULL DEFAULT 0,
    max_length INTEGER NOT NULL DEFAULT 0,
    label_ar   TEXT NOT NULL DEFAULT '',
    label_en   TEXT NOT NULL DEFAULT '',
    label_fr   TEXT NOT NULL DEFAULT '',
    options    TEXT NOT NULL DEFAULT '[]',          -- JSON: [{ v, ar, en, fr }]
    position   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_product_fields ON product_fields(product_id, position);

CREATE TABLE IF NOT EXISTS uploads (                -- uploaded photos not yet attached to a product
    storage_key TEXT PRIMARY KEY,
    url         TEXT NOT NULL,
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS counters (
    name  TEXT PRIMARY KEY,
    value INTEGER NOT NULL
);
`);

// Databases created before French support lack this column.
const orderColumns = db.prepare('PRAGMA table_info(orders)').all().map(c => c.name);
if (!orderColumns.includes('product_name_fr')) db.exec("ALTER TABLE orders ADD COLUMN product_name_fr TEXT NOT NULL DEFAULT ''");
if (!orderColumns.includes('product_image')) db.exec("ALTER TABLE orders ADD COLUMN product_image TEXT NOT NULL DEFAULT ''");

const now = () => new Date().toISOString();

/** Run fn inside a transaction; roll back on error. */
function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
        const result = fn();
        db.exec('COMMIT');
        return result;
    } catch (err) {
        db.exec('ROLLBACK');
        throw err;
    }
}

/** Next human-friendly order number, e.g. LR-1001. */
function nextOrderNumber() {
    const row = db.prepare("SELECT value FROM counters WHERE name = 'order'").get();
    const next = (row ? row.value : 1000) + 1;
    db.prepare("INSERT INTO counters (name, value) VALUES ('order', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value").run(next);
    return `LR-${next}`;
}

module.exports = { db, now, transaction, nextOrderNumber };
