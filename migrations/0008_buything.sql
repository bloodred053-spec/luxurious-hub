UPDATE settings SET value='BuyThing' WHERE key='store_name';
UPDATE settings SET value=replace(value,'Buythinks.com','BuyThing') WHERE key='about_text';
CREATE TABLE category_fields(category TEXT PRIMARY KEY, fields TEXT NOT NULL);
ALTER TABLE products ADD COLUMN product_code TEXT;
UPDATE products SET product_code='BT-'||upper(substr(replace(trim(category),' ',''),1,4))||'-'||printf('%06d',id);
CREATE UNIQUE INDEX product_code_unique ON products(product_code);
CREATE TRIGGER generate_product_code AFTER INSERT ON products BEGIN
  UPDATE products SET product_code='BT-'||upper(substr(replace(trim(new.category),' ',''),1,4))||'-'||printf('%06d',new.id) WHERE id=new.id;
END;
