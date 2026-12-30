# BuyThing India launch guide

Based on bloodred053-spec/luxurious-hub at b0a52c3. This release needs migration 0013_checkout.sql. Keep the existing DB, bucket and Worker name. Review changes in staging before going live.

## Release order
1. Use Node 24. Run npm install, npm run check and node tests/catalog.cjs. Keep secrets out of Git. Ensure the production Worker has ADMIN_USERNAME and ADMIN_PASSWORD.
2. Check your Cloudflare account with npx wrangler whoami. Back up D1 with npx wrangler d1 export DB --remote --output ../before-release.sql. Protect the export as private customer data. Run npx wrangler d1 migrations list DB --remote. Review any unapplied migrations, especially 0010 and 0011 which write store settings.
3. During a maintenance window apply npx wrangler d1 migrations apply DB --remote before deploying the Worker. A Git push to main may auto-deploy. The new reservation triggers use checkout_hash. Stock restoration uses release_marker so legacy cancellations do not trigger a second stock credit. Review any pending payments before rollback.
4. Deploy once via the existing build or npm run deploy. Verify the cron runs every ten minutes, both custom domains, D1 and R2. Do not publish .dev.vars or .env. Review /admin#launch and /admin#settings. The checks show configuration presence, not provider authentication.
5. Review starter listings before hiding them. Replace sample images, verify actual prices and stock, review sample coupons LIVE15 and WELCOME10, and review policy wording, tax invoices, seller eligibility and grievance contact details. GSTIN is optional in the form. Confirm legal eligibility for each seller.
6. Use a verified Google Search Console domain property and submit https://www.buythingindia.com/sitemap.xml. Choose a canonical hostname and configure a redirect for the other hostname after confirming payment callbacks and cookies.

## Connections
Use Worker secrets through Cloudflare settings. Never paste credentials into chat.
- Razorpay needs RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET. Configure https://www.buythingindia.com/api/webhooks/razorpay for payment.captured, order.paid and payment.failed. Use staging test credentials first. Check successful and failed payments, refunds and payment reconciliation. Pending online orders from this release expire after one hour at the next scheduled check. Review late captures in Launch checks and reconcile manually. Refunds are not automatic.
- Shiprocket coverage is optional. Set SHIPROCKET_TOKEN (renew before expiry) and PICKUP_PIN. This checks an indicative 0.5 kg parcel. Actual booking, weight, rates, labels and tracking updates remain manual. Configure delivery PIN codes in Settings to restrict coverage. Without a provider only format and the configured list are checked.
- Optional order confirmation emails use RESEND_API_KEY and MAIL_FROM with a verified Resend sender. Review the queue before enabling, as earlier unsent confirmations may be delivered. Up to ten messages per run, five attempts. Configure inbound support separately with your mail provider and verify MX, SPF, DKIM and DMARC. Enter a working support email in Settings.
- Review third-party data sharing before enabling providers. No AWS resources required for Cloudflare hosting.

## Local regression
Use an isolated local DB with no real provider keys. Apply local migrations, set local admin credentials in .dev.vars, run npm run dev -- --port 8791. In another terminal install Playwright with npm install --no-save playwright and run node --env-file=.dev.vars tests/orders.cjs. The test creates local records and cancels a COD order. Never run against production.
