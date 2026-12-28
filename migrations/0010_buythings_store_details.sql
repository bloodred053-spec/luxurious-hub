-- Buythings store details, contact numbers, GST and policy text.
-- Edit values in /admin > Store Settings after deploy. Replace the drafts with your final wording.
INSERT INTO settings(key,value) VALUES
 ('store_name','Buythings'),
 ('tagline','Curated everyday essentials'),
 ('phone','+91 83560 65764 / +91 79779 23199 / +91 98198 6994 / +91 97691 44472'),
 ('whatsapp','+91 83560 65764'),
 ('email',''),
 ('address',''),
 ('gstin',''),
 ('free_shipping','499'),
 ('shipping_fee','49'),
 ('returns_window_days','7'),
 ('cod_enabled','1'),
 ('about_text','Buythings is a curated everyday store for watches, perfumes, attars and mobile accessories, selected with care and delivered across India.'),
 ('shipping_policy','We dispatch orders within 1 to 2 business days, Monday to Saturday, excluding public holidays. Delivery across India usually takes 3 to 7 business days depending on your pincode. Shipping is free on orders above ₹499. Orders below ₹499 carry a shipping charge of ₹49, shown at checkout before you pay. You will receive a tracking link by SMS or WhatsApp once your order is dispatched.'),
 ('returns_policy','You can request a return within 7 days of delivery if an item is damaged, defective, wrong or missing. Please record an unboxing video showing the parcel and item before opening it, and share it with us when you raise the request. Returns are accepted for unused items in their original packaging with the invoice. Opened or used perfumes and attars cannot be returned for hygiene reasons, unless they arrived damaged or leaking. Refunds go to your original payment method within 7 working days of us receiving and checking the item. For Cash on Delivery orders, we will ask for your bank details to refund you. Request a return from My Orders or contact support with your order ID.')
ON CONFLICT(key) DO UPDATE SET value=excluded.value;
UPDATE settings SET value='Buythings' WHERE key='store_name';
