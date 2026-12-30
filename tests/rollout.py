import glob
import sqlite3

db = sqlite3.connect(':memory:')
for path in sorted(glob.glob('migrations/*.sql')):
    with open(path) as migration:
        db.executescript(migration.read())

def stock():
    return db.execute('SELECT stock FROM products WHERE id=1').fetchone()[0]

initial = stock()
for legacy in (True, False):
    ref = str(legacy)
    db.execute("""INSERT INTO orders(id,customer_name,phone,address,city,state,pincode,subtotal,total,payment_method,checkout_hash)
                  VALUES(?,'Sample','9000000000','Street','Mumbai','MH','400001',799,799,'cod',?)""", (ref,None if legacy else ref))
    if legacy:
        db.execute('UPDATE products SET stock=stock-1 WHERE id=1')
    db.execute("INSERT INTO order_items(order_id,product_id,name_snapshot,price_snapshot,qty) VALUES(?,1,'Classic Noir',799,1)", (ref,))
    assert stock() == initial-1
    if legacy:
        db.execute('UPDATE products SET stock=stock+1 WHERE id=1')
        db.execute('UPDATE orders SET inventory_released=1 WHERE id=?',(ref,))
    else:
        for retry in range(2):
            db.execute('UPDATE orders SET inventory_released=1,release_marker=1 WHERE id=?',(ref,))
    assert stock() == initial
print('Legacy and current cancellation checks passed')
