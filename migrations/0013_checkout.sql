ALTER TABLE orders ADD COLUMN checkout_hash TEXT;
CREATE TRIGGER reserve_sale AFTER INSERT ON order_items
WHEN (SELECT checkout_hash FROM orders WHERE id=NEW.order_id) IS NOT NULL
BEGIN
 UPDATE products SET stock=stock-NEW.qty,updated_at=datetime('now')
 WHERE id=NEW.product_id AND active=1 AND stock>=NEW.qty AND NEW.qty BETWEEN 1 AND 100
 AND price=NEW.price_snapshot AND (seller_id IS NULL OR (approval_status='approved' AND EXISTS(SELECT 1 FROM sellers WHERE id=products.seller_id AND status='approved')));
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Product unavailable') END;
END;
CREATE TRIGGER reserve_coupon AFTER INSERT ON orders WHEN NEW.checkout_hash IS NOT NULL AND NEW.coupon_code IS NOT NULL
BEGIN
 UPDATE coupons SET used_count=used_count+1 WHERE code=NEW.coupon_code AND enabled=1 AND (usage_limit IS NULL OR used_count<usage_limit);
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Coupon unavailable') END;
END;
ALTER TABLE orders ADD COLUMN release_marker INTEGER DEFAULT 0;
CREATE TRIGGER release_sale AFTER UPDATE OF release_marker ON orders WHEN NEW.inventory_released=1 AND OLD.inventory_released=0
BEGIN
 UPDATE products SET stock=stock+(SELECT SUM(qty) FROM order_items WHERE order_id=NEW.id AND product_id=products.id)
 WHERE id IN (SELECT product_id FROM order_items WHERE order_id=NEW.id);
 UPDATE coupons SET used_count=max(0,used_count-1) WHERE code=NEW.coupon_code;
END;
CREATE TABLE mail_queue(id INTEGER PRIMARY KEY, order_id TEXT UNIQUE, sent_at TEXT, attempts INTEGER DEFAULT 0);
CREATE TRIGGER mail_cod AFTER INSERT ON orders WHEN NEW.payment_method='cod' AND NEW.email<>''
BEGIN INSERT OR IGNORE INTO mail_queue(order_id) VALUES(NEW.id); END;
CREATE TRIGGER mail_paid AFTER UPDATE OF payment_status ON orders WHEN NEW.payment_status='captured' AND NEW.email<>'' AND NEW.status='Confirmed'
BEGIN INSERT OR IGNORE INTO mail_queue(order_id) VALUES(NEW.id); END;
