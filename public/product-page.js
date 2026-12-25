(() => {
'use strict';
const root = document.getElementById('productPageContent');
const id = new URLSearchParams(location.search).get('id');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const stars = n => { const x = Math.min(5, Math.max(0, Math.round(Number(n) || 0))); return '★'.repeat(x) + '☆'.repeat(5 - x); };

function parseSpecs(p) {
  let specs = p?.specifications || {};
  if (typeof specs === 'string') { try { specs = JSON.parse(specs); } catch { specs = {}; } }
  return (specs && typeof specs === 'object' && !Array.isArray(specs)) ? specs : {};
}

function addCart(p, buy) {
  let cart = []; try { cart = JSON.parse(localStorage.getItem('lh_cart') || '[]'); } catch {}
  const qty = Math.max(1, Math.min(Number(p.stock) || 1, Number(document.getElementById('productQty')?.value) || 1));
  if (buy) cart = [];
  const old = cart.find(x => Number(x.id) === Number(p.id));
  if (old) old.qty = Math.min(Number(p.stock), old.qty + qty); else cart.push({ id: Number(p.id), qty });
  localStorage.setItem('lh_cart', JSON.stringify(cart));
  location.href = buy?'/?checkout=1':'/?cart=1';
}

function openZoom(src, alt) {
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:2000;background:rgba(18,18,18,0.88);display:grid;place-items:center;padding:20px;cursor:zoom-out';
  ov.innerHTML = `<img src="${esc(src)}" alt="${esc(alt)}" style="max-width:94vw;max-height:90vh;object-fit:contain;background:#fff;border-radius:4px;padding:12px">`;
  ov.onclick = () => ov.remove();
  document.body.appendChild(ov);
}

async function loadReviews(productId) {
  const box = document.getElementById('reviewsBox'); if (!box) return;
  try {
    const [revRes, sessRes] = await Promise.all([
      fetch('/api/products/' + encodeURIComponent(productId) + '/reviews', { credentials: 'same-origin' }),
      fetch('/api/customer/session', { credentials: 'same-origin' })
    ]);
    const revData = revRes.ok ? await revRes.json() : { reviews: [], summary: { average: 0, count: 0, breakdown: {} } };
    const sess = sessRes.ok ? await sessRes.json() : { authenticated: false };
    const s = revData.summary || { average: 0, count: 0, breakdown: {} };
    const list = revData.reviews || [];
    box.innerHTML = `
      <div class="form-grid" style="margin-top:12px">
        <div class="panel">
          <div style="font-family:var(--font-serif);font-size:38px;font-weight:700">${s.count ? s.average.toFixed(1) : '—'} <span style="color:var(--gold);font-size:24px">★</span></div>
          <div class="muted">${s.count} verified customer review${s.count === 1 ? '' : 's'}</div>
          <div style="margin-top:14px;display:grid;gap:6px;font-size:12px">
            ${[5, 4, 3, 2, 1].map(st => { const c = Number(s.breakdown?.[st] || 0); const pct = s.count ? Math.round((c / s.count) * 100) : 0; return `<div style="display:grid;grid-template-columns:42px 1fr 28px;gap:8px;align-items:center"><span>${st} ★</span><div style="height:6px;background:var(--line);border-radius:3px;overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--gold)"></div></div><span>${c}</span></div>`; }).join('')}
          </div>
        </div>
        <div class="panel">
          ${sess.authenticated ? `
            <h3 style="font-size:18px;margin-bottom:8px">Write a Review</h3>
            <form id="reviewForm" style="display:grid;gap:10px">
              <select name="rating" class="form-control" required>
                <option value="5">5 Stars — Excellent</option>
                <option value="4">4 Stars — Very Good</option>
                <option value="3">3 Stars — Good</option>
                <option value="2">2 Stars — Fair</option>
                <option value="1">1 Star — Poor</option>
              </select>
              <input name="title" class="form-control" maxlength="120" placeholder="Headline (optional)">
              <textarea name="comment" class="form-control" required rows="3" placeholder="Share your experience with this product"></textarea>
              <button class="btn" type="submit">Submit Review</button>
              <div id="revMsg" class="muted" style="font-size:12px"></div>
            </form>` : `
            <h3 style="font-size:18px;margin-bottom:6px">Share Your Experience</h3>
            <p class="muted" style="font-size:13px">Sign in to your BuyThing account to post a verified rating and review.</p>
            <a class="btn btn-outline btn-sm" href="/">Sign in from Storefront</a>`}
        </div>
      </div>
      <div style="margin-top:16px;display:grid;gap:10px">
        ${list.length ? list.map(r => `
          <article class="panel">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <strong>${esc(r.customer_name)} ${r.verified_purchase ? '<span class="status-pill approved">Verified Purchase</span>' : ''}</strong>
              <span style="color:var(--gold-dark);font-weight:700">${stars(r.rating)}</span>
            </div>
            ${r.title ? `<div style="font-weight:600;margin-top:6px">${esc(r.title)}</div>` : ''}
            <p style="margin:6px 0 4px;font-size:13.5px">${esc(r.comment)}</p>
            <small class="muted">${esc(new Date(r.created_at).toLocaleDateString('en-IN'))}</small>
          </article>`).join('') : '<p class="muted" style="font-size:13px">No reviews yet. Be the first to review this product.</p>'}
      </div>`;
    const form = document.getElementById('reviewForm');
    if (form) form.onsubmit = async e => {
      e.preventDefault();
      const fd = new FormData(form);
      const msg = document.getElementById('revMsg');
      try {
        const r = await fetch('/api/products/' + encodeURIComponent(productId) + '/reviews', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'content-type': 'application/json', 'X-CSRF-Token': sess.csrf || '' },
          body: JSON.stringify({ rating: Number(fd.get('rating')), title: fd.get('title'), comment: fd.get('comment') })
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Could not submit review');
        if (msg) msg.textContent = 'Thank you. Your review has been published.';
        setTimeout(() => loadReviews(productId), 400);
      } catch (err) { if (msg) msg.textContent = err.message; }
    };
  } catch { box.innerHTML = '<p class="muted">Unable to load reviews right now.</p>'; }
}

function render(p) {
  document.title = `${p.name} | BuyThing`;
  document.getElementById('crumbCategory').href='/?category='+encodeURIComponent(p.category);
  document.getElementById('crumbCategory').textContent = p.category || 'Product';
  const mainUrl = p.images?.large || p.image_url || findCategoryImage(p);
  const pics = [...new Set([mainUrl, ...Object.values(p.image_variants || {}).map(v => v?.url)].filter(Boolean))];
  const off = Number(p.mrp) > Number(p.price) ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  const seller = p.seller_business_name
    ? `<a href="/store?id=${Number(p.public_seller_id)}" style="font-weight:600;border-bottom:1px solid var(--gold)">${esc(p.seller_business_name)}</a>`
    : '<strong>BuyThing Direct</strong>';
  const specs = parseSpecs(p);
  const specRows = Object.entries(specs).filter(([k]) => !['benefits', 'whats_in_box', 'gst_percent', 'sku', 'assigned_categories','mfc_codes','op_codes','shipping_cost','parcel_size'].includes(k.toLowerCase()))
    .flatMap(([k, v]) => typeof v === 'object' && v !== null ? Object.entries(v).map(([a, b]) => [k==='parameters'?a:k + ' · ' + a, String(b)]) : [[k, String(v)]]);

  root.className = '';
  root.innerHTML = `
    <section class="pdp-grid">
      <div>
        <div class="pdp-main-img" id="zoomWrap"><img id="mainImg" src="${esc(pics[0])}" alt="${esc(p.name)}"></div>
        ${pics.length > 1 ? `<div class="pdp-thumbs">${pics.map((src, i) => `<button type="button" data-pic="${i}" class="${i === 0 ? 'active' : ''}"><img src="${esc(src)}" alt="View ${i + 1}"></button>`).join('')}</div>` : ''}
      </div>
      <div class="pdp-info">
        <div class="eyebrow">${esc(p.category)}</div>
        <h1>${esc(p.name)}</h1>
        <div style="font-size:13px;color:var(--gold-dark);font-weight:600">${Number(p.rating) > 0 ? `${stars(p.rating)} ${Number(p.rating).toFixed(1)} / 5` : 'New Listing'} · <span style="color:${Number(p.stock) > 0 ? 'var(--success)' : 'var(--danger)'}">${Number(p.stock) > 0 ? `In Stock (${Number(p.stock)} available)` : 'Out of Stock'}</span></div>

        <div class="pdp-price-box">
          <div class="pdp-price-row">
            <span class="pdp-price">${money(p.price)}</span>
            ${off ? `<del class="muted">${money(p.mrp)}</del><span class="pcard-off">${off}% OFF</span>` : ''}
          </div>
          <span class="gst-badge">Inclusive of all taxes (GST ${Number(specs.gst_percent || 18)}%)</span>
        </div>

        <p style="font-size:14px;color:var(--ink-soft);line-height:1.65;margin:0 0 14px">${esc(p.description || 'Curated quality product available exclusively on BuyThing.')}</p>

        <div class="pdp-box">
          <div style="font-size:12px;color:var(--muted)">Sold by</div>
          <div style="margin-top:2px">${seller}</div>
        </div>

        <div class="pdp-box">
          <strong style="font-size:12.5px;display:block;margin-bottom:6px">Check Delivery Estimate (India)</strong>
          <div style="display:flex;gap:8px">
            <input id="pinInput" class="form-control" maxlength="6" inputmode="numeric" value="${esc(localStorage.getItem('lh_pincode') || '400001')}" placeholder="6-digit Pincode">
            <button type="button" class="btn btn-outline btn-sm" id="pinCheckBtn">Check</button>
          </div>
          <div id="pinResult" style="font-size:12px;color:var(--success);margin-top:6px">Estimated dispatch within 24–48 hours via Shiprocket / Delhivery.</div>
        </div>

        <div class="pdp-buy-row">
          <input id="productQty" class="form-control" type="number" min="1" max="${Math.max(1, Number(p.stock) || 1)}" value="1" ${Number(p.stock) < 1 ? 'disabled' : ''}>
          <button type="button" class="btn" id="addCartBtn" ${Number(p.stock) < 1 ? 'disabled' : ''}>Add to Bag</button>
          <button type="button" class="btn btn-gold" id="buyNowBtn" ${Number(p.stock) < 1 ? 'disabled' : ''}>Buy Now</button>
        </div>
      </div>
    </section>

    <section class="data-card" style="margin-top:24px">
      <div class="eyebrow">Technical Details</div>
      <h2 style="font-size:24px">Specifications</h2>
      ${specRows.length ? `<table class="pdp-specs">${specRows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : '<p class="muted" style="margin-top:10px">Standard seller specifications apply to this product.</p>'}
    </section>

    <section class="data-card" id="reviews" style="margin-top:18px">
      <div class="eyebrow">Community Feedback</div>
      <h2 style="font-size:24px">Verified Customer Reviews</h2>
      <div id="reviewsBox" class="muted" style="margin-top:10px">Loading reviews...</div>
    </section>`;

  document.getElementById('zoomWrap')?.addEventListener('click', () => openZoom(document.getElementById('mainImg').src, p.name));
  root.querySelectorAll('[data-pic]').forEach(btn => btn.onclick = () => {
    document.getElementById('mainImg').src = pics[Number(btn.dataset.pic)];
    root.querySelectorAll('[data-pic]').forEach(b => b.classList.toggle('active', b === btn));
  });
  document.getElementById('pinCheckBtn')?.addEventListener('click', () => {
    const val = document.getElementById('pinInput').value.trim();
    const res = document.getElementById('pinResult');
    if (!/^\d{6}$/.test(val)) { res.style.color = 'var(--danger)'; res.textContent = 'Enter a valid 6-digit Indian pincode.'; return; }
    localStorage.setItem('lh_pincode', val);
    res.style.color = 'var(--success)';
    res.textContent = `Delivery available for ${val}. Estimated arrival: 3–5 business days via Shiprocket / Delhivery.`;
  });
  document.getElementById('addCartBtn')?.addEventListener('click', () => addCart(p, false));
  document.getElementById('buyNowBtn')?.addEventListener('click', () => addCart(p, true));
  loadReviews(p.id);
}

if (!id) {
  root.innerHTML = '<h2>Product not found</h2><a class="btn" style="margin-top:12px" href="/">Back to Storefront</a>';
} else {
  fetch('/api/products/' + encodeURIComponent(id))
    .then(r => { if (!r.ok) throw new Error('This product is currently unavailable.'); return r.json(); })
    .then(d => { if (!d.product) throw new Error('Product unavailable.'); render(d.product); })
    .catch(e => { root.innerHTML = `<h2>Unavailable</h2><p class="muted">${esc(e.message)}</p><a class="btn" style="margin-top:12px" href="/">Return to Store</a>`; });
}
})();
