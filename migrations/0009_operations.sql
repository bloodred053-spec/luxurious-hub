ALTER TABLE category_fields ADD COLUMN choices TEXT NOT NULL DEFAULT '{}';
ALTER TABLE seller_payouts ADD COLUMN deleted_at TEXT;
