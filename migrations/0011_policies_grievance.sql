-- Buythings: address, grievance officer, and full policy text. Re-run safe.
-- Edit the wording here, or change it in the database, before publishing.
INSERT INTO settings(key,value) VALUES('address','Captain Suresh Samant Marg, Shastri Nagar, Jogeshwari West, Mumbai, Maharashtra 400102') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('phone','+91 83560 65764 / +91 79779 23199 / +91 98198 6994 / +91 97691 44472') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('whatsapp','+91 83560 65764') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('about_text','Buythings is a curated everyday store for watches, perfumes, attars and mobile accessories, selected with care and delivered across India.') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('shipping_policy','Dispatch: Orders are packed and dispatched within 1 to 2 business days, Monday to Saturday, excluding public holidays. All orders are dispatched from Mumbai, Maharashtra.

Delivery time: Delivery usually takes 3 to 7 business days after dispatch, depending on your pincode. Delivery to some remote areas may take longer.

Shipping charges: Shipping is free on orders of ₹499 or more. Orders below ₹499 carry a shipping charge of ₹49. The charge is shown at checkout before you pay.

Tracking: Once your order is dispatched, you will receive a tracking link by SMS or WhatsApp. You can also track your order at any time with your order ID and mobile number.

Failed deliveries: If the courier cannot deliver because no one is available or the address is incomplete, they will try again. Please keep your phone reachable.

Please check your name, address, pincode and mobile number before you place an order. We are not responsible for delays or failed deliveries caused by incorrect details.') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('returns_policy','Return window: You can request a return within 7 days of delivery.

Eligible returns: Items that arrive damaged, defective, wrong or incomplete can be returned. Unused items in their original packaging with the invoice can also be returned.

Not eligible: Opened or used perfumes and attars cannot be returned for hygiene reasons, unless they arrived damaged or leaking. Items with a damaged or tampered package caused after delivery are not eligible.

Unboxing video: Before you open the parcel, record a continuous video showing the sealed package, the shipping label and the item as you unpack it. We need this video to process any damage or wrong-item claim.

How to request a return: Go to My Orders, open the order and choose Request Return. You can also contact support with your order ID within the 7-day window. Our team reviews every request and may ask for photos or the unboxing video.

Replacements: If an item is defective or wrong, we may offer a replacement instead of a refund, subject to stock availability.

Refunds: Once the returned item has been received and checked, we process your refund within 7 working days. Online payments are refunded to the original payment method. For Cash on Delivery orders, we refund by bank transfer. Please share your bank account details when we ask for them. Bank processing times may vary.

Cancellations: You can cancel an order before it is dispatched by contacting support with your order ID. Once an order has been dispatched it cannot be cancelled, but you can request a return after delivery.') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('privacy_policy','Last updated: 28 December 2026

Buythings respects your privacy. This policy explains what information we collect, how we use it and the choices you have.

What we collect: your name, mobile number, email address (if you provide one), delivery addresses, order details and your account login. Passwords are stored only in encrypted (hashed) form. We also collect basic technical information such as browser type and pages visited, so the site works properly.

How we use it: to process, deliver and support your orders; send order updates by SMS or WhatsApp; issue invoices; process returns and refunds; prevent fraud and misuse; and meet our legal and tax obligations.

Payments: Online payments are processed by Razorpay. We do not store your card or bank details. Cash on Delivery orders are paid at the time of delivery.

Sharing: We share information only with courier partners to deliver your order, payment providers to process payments, and government authorities where the law requires it. We do not sell your personal information.

Cookies and storage: We use the browser storage and cookies needed to keep you signed in and to keep your shopping bag and wishlist on your device.

Your choices: You can update your saved addresses from your account. To ask for access to, correction of or deletion of your personal information, contact our Grievance Officer (details below). Some records, such as invoices and tax records, must be kept for as long as the law requires.

Children: Our services are not intended for anyone under 18 years of age.

Changes: We may update this policy from time to time. The date at the top shows when it was last changed.

Grievance Officer: you can find our Grievance Officer details under "Grievance Officer" in the website footer.') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('terms_policy','Last updated: 28 December 2026

By using the Buythings website and placing an order, you agree to these terms. Please read them carefully.

Products and prices: We show product details, prices and images as accurately as we can. Colours may look slightly different on your screen. Prices are shown in Indian Rupees (₹). If a product is listed at an incorrect price, we will contact you before dispatch. If we cannot honour the price, we will cancel the order and refund any amount paid in full.

Orders: Placing an order is an offer to buy. Your order is confirmed when we send you a confirmation by SMS, WhatsApp or on the website. We may decline or cancel an order if the product is out of stock, the details are incorrect or we suspect fraud.

Payments: We accept online payments through Razorpay and Cash on Delivery where it is available for your pincode.

Coupons: Coupons follow the terms shown with them. They cannot be combined unless stated, and we may withdraw them at any time.

Your account: Keep your password confidential. You are responsible for all activity under your account.

Acceptable use: Do not misuse the website, try to disrupt it, submit false information or use it for anything unlawful.

Content: The text, images, logos and design of this website belong to Buythings or its licensors. Do not copy them without written permission.

Liability: To the extent permitted by law, Buythings is not liable for indirect or consequential loss. Nothing in these terms limits your rights under the Consumer Protection Act, 2019, or other applicable law.

Governing law: These terms are governed by the laws of India. Courts at Mumbai, Maharashtra will have jurisdiction, subject to your rights under applicable consumer law.

Changes: We may update these terms. Continued use of the website after a change means you accept the updated terms.') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO settings(key,value) VALUES('grievance_policy','In accordance with the Information Technology Act, 2000 and the Consumer Protection (E-Commerce) Rules, 2020, the details of our Grievance Officer are:

Name: Hammad Marediya
Contact: +91 83560 65764
Address: Captain Suresh Samant Marg, Shastri Nagar, Jogeshwari West, Mumbai, Maharashtra 400102

To raise a complaint, contact the Grievance Officer with your order ID (if you have one), your name, mobile number and a description of the issue. We acknowledge every complaint within 48 hours and aim to resolve it within one month of receiving it.') ON CONFLICT(key) DO UPDATE SET value=excluded.value;
