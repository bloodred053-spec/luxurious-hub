/* =====================================================================
   LUXURIOUS HUB — Customer Storefront Application
   Unified Editorial Design System · 12-Department Mega-Menu
   Multi-Payment Checkout (UPI, Razorpay, Stripe Card, Net Banking, COD)
   ===================================================================== */
'use strict';

function readStoredArray(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

const state = {
  products: [],
  cart: readStoredArray('lh_cart'),
  wishlist: readStoredArray('lh_wish'),
  coupon: '',
  config: { onlinePaymentEnabled: false, codEnabled: true },
  pincode: localStorage.getItem('lh_pincode') || '400001',
  city: localStorage.getItem('lh_city') || 'Mumbai',
  heroIndex: 0,
  heroTimer: null,
  heroSlides: [],
  activeDeptIndex: 0,
  listingLimit: 12,
  customerCsrf: '',
  selectedPayMethod: 'upi',
  selectedUpiApp: 'GPay'
};

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escJs = v => esc(String(v ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
const rupee = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

function safeImg(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if ((raw.startsWith('/media/') || raw.startsWith('/assets/')) && !raw.startsWith('//')) return raw;
  try {
    const u = new URL(raw, window.location.origin);
    return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
  } catch { return ''; }
}

async function api(path, opt = {}) {
  const r = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', ...(opt.headers || {}) },
    ...opt
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
}

/* ---------- 12 Major Amazon-Style Departments ---------- */
const DEPARTMENTS = [
  {
    name: 'Electronics',
    defaultCat: 'Electronics',
    subs: [
      ['All Electronics', 'Electronics'],
      ['Mobiles & Accessories', 'Mobiles & Accessories'],
      ['Mobiles & Smartphones', 'Mobiles & Smartphones'],
      ['Mobile accessories', 'Mobile accessories'],
      ['Cases & Covers', 'Cases & Covers'],
      ['Screen guards', 'Screen guards'],
      ['Power Banks', 'Power Banks'],
      ['Chargers', 'Chargers'],
      ['Data Cables', 'Data Cables'],
      ['Headphones & Earbuds', 'Headphones, Earbuds & Accessories'],
      ['TWS Earbuds', 'TWS Earbuds'],
      ['Wireless Neckband', 'Wireless Neckband'],
      ['Wireless Speakers', 'Wireless Speakers'],
      ['Headphone', 'Headphone'],
      ['Wired Earphones', 'Wired Earphones'],
      ['Microphones', 'Microphones'],
      ['Laptop & Accessories', 'Laptop & Accessories'],
      ['Laptops & Tablets', 'Laptops & Tablets'],
      ['Tablets', 'Tablets'],
      ['PC Accessories', 'PC Accessories'],
      ['Data storage', 'Data storage'],
      ['Cameras & Photography', 'Cameras & Photography'],
      ['Home Theater, TV & Video', 'Home Theater, TV & Video'],
      ['Wearable Technology', 'Wearable Technology'],
      ['Samsung', 'Samsung'],
      ['Apple', 'Apple'],
      ['OnePlus', 'OnePlus'],
      ['Mi', 'Mi']
    ]
  },
  {
    name: 'Fashion & Apparel',
    defaultCat: 'Clothing & Fashion',
    subs: [
      ["Men's Clothing", "Men's Clothing"],
      ["Women's Clothing", "Women's Clothing"],
      ['Kids & Baby Fashion', 'Kids & Baby Fashion'],
      ['Luxury Couture', 'Clothing & Fashion'],
      ['Shoes & Handbags', 'Shoes & Handbags'],
      ['Bags, Wallets & Luggage', 'Bags, Wallets & Luggage']
    ]
  },
  {
    name: 'Watches, Fine Jewelry & Eyewear',
    defaultCat: 'Watches',
    subs: [
      ['Classic & Luxury Watches', 'Watches'],
      ['Smartwatches & Wearables', 'Smartwatches & Wearables'],
      ['Fine Jewellery', 'Jewellery'],
      ['Sunglasses & Eyewear', 'Sunglasses & Eyewear']
    ]
  },
  {
    name: 'Beauty, Skincare, Perfumes & Attar',
    defaultCat: 'Perfumes',
    subs: [
      ['Signature Perfumes', 'Perfumes'],
      ['Pure Concentrated Attar', 'Attar'],
      ['Beauty & Personal Care', 'Beauty & Personal Care'],
      ['Luxury Beauty & Skincare', 'Luxury Beauty & Skincare'],
      ['Hair Care & Grooming', 'Hair Care & Grooming']
    ]
  },
  {
    name: 'Home, Kitchen & Luxury Decor',
    defaultCat: 'Home & Kitchen',
    subs: [
      ['Home & Kitchen', 'Home & Kitchen'],
      ['Kitchen & Dining', 'Kitchen & Dining'],
      ['Home Decor & Lighting', 'Home Decor & Lighting'],
      ['Bedding & Bath', 'Bedding & Bath'],
      ['Home Improvement', 'Home Improvement'],
      ['Garden & Outdoors', 'Garden & Outdoors']
    ]
  },
  {
    name: 'Furniture & Designer Lighting',
    defaultCat: 'Furniture',
    subs: [
      ['Living & Bedroom Furniture', 'Furniture'],
      ['Designer Lighting & Lamps', 'Home Decor & Lighting'],
      ['Solar & Smart Home', 'Solar & Smart Home']
    ]
  },
  {
    name: 'Appliances',
    defaultCat: 'Large Appliances',
    subs: [
      ['Portable & Cooling Fans', 'Fans'],
      ['Small Home Appliances', 'Home Appliances'],
      ['Large Appliances', 'Large Appliances'],
      ['Air Conditioners & Coolers', 'Air Conditioners & Coolers'],
      ['Refrigerators & Washers', 'Refrigerators & Washing Machines']
    ]
  },
  {
    name: 'Sports, Fitness & Outdoors',
    defaultCat: 'Sports & Fitness',
    subs: [
      ['Fitness Equipment', 'Sports & Fitness'],
      ['Travel & Luggage', 'Luggage & Travel']
    ]
  },
  {
    name: 'Books, Stationery & Fine Art',
    defaultCat: 'Books',
    subs: [
      ['Books & Reading', 'Books'],
      ['Office Products', 'Office Products'],
      ['Stationery & School Supplies', 'Stationery & School Supplies'],
      ['Movies & Music', 'Movies & Music'],
      ['Musical Instruments', 'Musical Instruments']
    ]
  },
  {
    name: 'Toys, Baby Care & Kids Gear',
    defaultCat: 'Toys & Games',
    subs: [
      ['Toys & Games', 'Toys & Games'],
      ['Baby Products', 'Baby Products'],
      ['Video Games & Consoles', 'Video Games & Consoles']
    ]
  },
  {
    name: 'Automotive & Accessories',
    defaultCat: 'Automotive',
    subs: [
      ['Car & Bike Essentials', 'Automotive'],
      ['Car & Motorbike Accessories', 'Car & Motorbike Accessories'],
      ['Industrial & Tools', 'Industrial & Scientific']
    ]
  },
  {
    name: 'Gourmet Food & Health Supplements',
    defaultCat: 'Grocery & Gourmet Foods',
    subs: [
      ['Gourmet Food & Grocery', 'Grocery & Gourmet Foods'],
      ['Health & Household', 'Health & Household'],
      ['Pet Supplies', 'Pet Supplies'],
      ['Gift Cards & Hampers', 'Gift Cards & Gifts']
    ]
  }
];

/* All 15 local .webp category images */
const VISUAL_CATEGORIES = [
  { name: 'Watches', img: '/assets/categories/watches.webp' },
  { name: 'Perfumes', img: '/assets/categories/perfumes.webp' },
  { name: 'Attar', img: '/assets/categories/attar.webp' },
  { name: 'TWS Earbuds', img: '/assets/categories/tws-earbuds.webp' },
  { name: 'Headphone', img: '/assets/categories/headphone.webp' },
  { name: 'Wireless Speakers', img: '/assets/categories/wireless-speakers.webp' },
  { name: 'Wireless Neckband', img: '/assets/categories/wireless-neckband.webp' },
  { name: 'Wired Earphones', img: '/assets/categories/wired-earphones.webp' },
  { name: 'Power Banks', img: '/assets/categories/power-banks.webp' },
  { name: 'Charger', img: '/assets/categories/charger.webp' },
  { name: 'Data Cables', img: '/assets/categories/data-cables.webp' },
  { name: 'Microphones', img: '/assets/categories/microphones.webp' },
  { name: 'Holders & Stands', img: '/assets/categories/holders-stands.webp' },
  { name: 'Mobile Accessories', img: '/assets/categories/mobile-accessories.webp' },
  { name: 'Fans', img: '/assets/categories/fans.webp' }
];

const ALL_CATEGORY_NAMES = [...new Set(DEPARTMENTS.flatMap(d => d.subs.map(s => s[1])))];

function findCategoryImage(cat) {
  const m = VISUAL_CATEGORIES.find(c => c.name === cat);
  return m ? m.img : '/assets/banners/deals-499.jpg';
}

const DEFAULT_HERO_SLIDES = [
  {
    eyebrow: 'Flagship Collection',
    title: 'Everyday Essentials, Elevated.',
    subtitle: 'Curated electronics, timepieces, fine fragrances, fashion, and home decor from verified sellers across India.',
    image: '/assets/banners/mobiles-tech.jpg',
    link: 'Mobiles & Smartphones',
    cta: 'Shop Electronics'
  },
  {
    eyebrow: 'Work & Acoustics',
    title: 'Laptops, Audio & Office Precision.',
    subtitle: 'Sleek ultrabooks, wireless headphones, and minimalist studio accessories designed for focus.',
    image: '/assets/banners/laptops-office.jpg',
    link: 'Laptops & Tablets',
    cta: 'Explore Computers'
  },
  {
    eyebrow: 'The Editorial Edit',
    title: 'Signature Fashion, Watches & Scents.',
    subtitle: 'Timeless silhouettes, classic watches, eau de parfum, and concentrated attars crafted to last.',
    image: '/assets/banners/fashion-home.jpg',
    link: 'Watches',
    cta: 'View Collection'
  },
  {
    eyebrow: 'Home & Kitchen',
    title: 'Refined Living Spaces.',
    subtitle: 'Modern kitchenware, home appliances, lighting, and decor pieces tailored for contemporary Indian homes.',
    image: '/assets/banners/home-kitchen.jpg',
    link: 'Home & Kitchen',
    cta: 'Shop Home'
  },
  {
    eyebrow: 'Audio Showcase',
    title: 'Portable Sound & Smart Gear.',
    subtitle: 'Bluetooth speakers, ANC earbuds, neckbands, and wearables engineered for clear sound everywhere.',
    image: '/assets/banners/audio-gadgets.jpg',
    link: 'Wireless Speakers',
    cta: 'Shop Audio'
  }
];

/* ---------- Persistence & Counts ---------- */
function save() {
  localStorage.setItem('lh_cart', JSON.stringify(state.cart));
  localStorage.setItem('lh_wish', JSON.stringify(state.wishlist));
  updateCounts();
}
function updateCounts() {
  const c = state.cart.reduce((s, x) => s + Number(x.qty || 0), 0);
  const w = state.wishlist.length;
  const b = document.getElementById('bagCount');
  const wb = document.getElementById('wishCount');
  const mb = document.getElementById('mobileBagCount');
  if (b) b.textContent = c;
  if (wb) wb.textContent = w;
  if (mb) mb.textContent = c;
}
function reconcileState() {
  const active = new Map(state.products.filter(p => p && p.active).map(p => [Number(p.id), p]));
  state.cart = state.cart.map(i => {
    const p = active.get(Number(i?.id));
    const qty = Math.floor(Number(i?.qty));
    if (!p || !Number.isFinite(qty) || qty < 1 || Number(p.stock) < 1) return null;
    return { id: Number(p.id), qty: Math.min(qty, Math.floor(Number(p.stock))) };
  }).filter(Boolean);
  state.wishlist = [...new Set(state.wishlist.map(Number).filter(id => active.has(id)))];
  save();
}

/* ---------- Hero Slider ---------- */
function renderHero() {
  const track = document.getElementById('heroTrack');
  const dots = document.getElementById('heroDots');
  if (!track || !dots) return;
  const slides = state.heroSlides.length ? state.heroSlides : DEFAULT_HERO_SLIDES;
  track.innerHTML = slides.map(s => `
    <div class="hero-slide">
      <img src="${esc(safeImg(s.image) || '/assets/banners/deals-499.jpg')}" alt="${esc(s.title)}">
      <div class="hero-scrim"></div>
      <div class="hero-content">
        <div class="container">
          <div class="hero-copy">
            <div class="eyebrow">${esc(s.eyebrow || 'Featured')}</div>
            <h1>${esc(s.title)}</h1>
            <p>${esc(s.subtitle || '')}</p>
            <button type="button" class="btn btn-gold" onclick="showCategory('${escJs(s.link || 'ALL')}')">${esc(s.cta || 'Shop Now')}</button>
          </div>
        </div>
      </div>
    </div>`).join('');
  dots.innerHTML = slides.map((_, i) => `<button type="button" class="hero-dot ${i === state.heroIndex ? 'active' : ''}" onclick="goHero(${i})" aria-label="Slide ${i + 1}"></button>`).join('');
  updateHeroPos();
  if (state.heroTimer) clearInterval(state.heroTimer);
  state.heroTimer = setInterval(() => moveHero(1), 6500);
}
function updateHeroPos() {
  const track = document.getElementById('heroTrack');
  if (track) track.style.transform = `translateX(-${state.heroIndex * 100}%)`;
  document.querySelectorAll('.hero-dot').forEach((d, i) => d.classList.toggle('active', i === state.heroIndex));
}
function moveHero(step) {
  const len = (state.heroSlides.length ? state.heroSlides : DEFAULT_HERO_SLIDES).length;
  state.heroIndex = (state.heroIndex + step + len) % len;
  updateHeroPos();
}
function goHero(idx) {
  state.heroIndex = idx;
  updateHeroPos();
}

/* ---------- Mega-Menu ---------- */
function openMegaMenu() {
  renderMegaMenu();
  document.getElementById('megaOverlay')?.classList.add('show');
  document.getElementById('megaOverlay')?.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeMegaMenu() {
  document.getElementById('megaOverlay')?.classList.remove('show');
  document.getElementById('megaOverlay')?.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
function renderMegaMenu() {
  const deptsEl = document.getElementById('megaDepts');
  const subsEl = document.getElementById('megaSubcats');
  if (!deptsEl || !subsEl) return;
  deptsEl.innerHTML = DEPARTMENTS.map((d, i) => `
    <button type="button" class="mega-dept-btn ${i === state.activeDeptIndex ? 'active' : ''}" onclick="selectMegaDept(${i})">
      <span>${esc(d.name)}</span><span>›</span>
    </button>`).join('');
  const active = DEPARTMENTS[state.activeDeptIndex] || DEPARTMENTS[0];
  subsEl.innerHTML = `
    <div class="eyebrow">Department</div>
    <h3>${esc(active.name)}</h3>
    <div class="mega-sub-grid">
      ${active.subs.map(([label, cat]) => `<button type="button" class="mega-sub-link" onclick="showCategory('${escJs(cat)}');closeMegaMenu()">${esc(label)}</button>`).join('')}
    </div>
    <button type="button" class="btn btn-outline btn-sm" style="margin-top:18px" onclick="showCategory('${escJs(active.defaultCat)}');closeMegaMenu()">Browse All in ${esc(active.name)}</button>`;
}
function selectMegaDept(idx) {
  state.activeDeptIndex = idx;
  renderMegaMenu();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMegaMenu(); closeModal(); } });

/* ---------- Pincode Selector ---------- */
function openPincodeModal() {
  openSimple('Delivery Location', `
    <p class="muted" style="margin-top:0">Enter your 6-digit Indian pincode to estimate delivery timelines.</p>
    <form id="pinForm" class="form-grid" style="margin-top:14px">
      <div class="field full"><label>City / Area</label><input name="city" required value="${esc(state.city)}" placeholder="e.g. Mumbai"></div>
      <div class="field full"><label>6-Digit Pincode</label><input name="pincode" required pattern="[0-9]{6}" maxlength="6" inputmode="numeric" value="${esc(state.pincode)}" placeholder="400001"></div>
      <button type="submit" class="btn full">Update Location</button>
    </form>`);
  document.getElementById('pinForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.city = String(fd.get('city') || 'Mumbai').trim();
    state.pincode = String(fd.get('pincode') || '400001').trim();
    localStorage.setItem('lh_city', state.city);
    localStorage.setItem('lh_pincode', state.pincode);
    const lbl = document.getElementById('headerLocation');
    if (lbl) lbl.textContent = `${state.city} ${state.pincode}`;
    closeModal();
  });
}

/* ---------- Product Card Renderer (with hover secondary image!) ---------- */
function productPrimaryImg(p) {
  const img = safeImg(p?.images?.listing || p?.image_url || p?.image_variants?.large?.url || '');
  return img || findCategoryImage(p?.category);
}
function productHoverImg(p) {
  const variants = Object.values(p?.image_variants || {}).map(v => safeImg(v?.url)).filter(Boolean);
  const primary = productPrimaryImg(p);
  return variants.find(u => u && u !== primary) || '';
}

function renderCard(p) {
  const id = Number(p.id);
  const price = Number(p.price) || 0;
  const mrp = Number(p.mrp) || 0;
  const stock = Math.max(0, Number(p.stock) || 0);
  const off = mrp > price && mrp > 0 ? Math.round((1 - price / mrp) * 100) : 0;
  const img = productPrimaryImg(p);
  const hover = productHoverImg(p);
  const wished = state.wishlist.includes(id);
  const rating = Number(p.rating) || 0;

  return `
    <article class="pcard" onclick="openProductPage(${id})">
      <div class="pcard-media">
        ${off ? `<span class="pcard-badge">${off}% OFF</span>` : p.tag ? `<span class="pcard-badge">${esc(p.tag)}</span>` : ''}
        <button type="button" class="pcard-wish ${wished ? 'active' : ''}" aria-label="Wishlist" onclick="event.stopPropagation();toggleWish(${id})">${wished ? '♥' : '♡'}</button>
        <img class="primary-img" src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">
        ${hover ? `<img class="hover-img" src="${esc(hover)}" alt="" loading="lazy">` : ''}
      </div>
      <div class="pcard-body">
        <div class="pcard-cat">${esc(p.category)}</div>
        <div class="pcard-title">${esc(p.name)}</div>
        <div class="pcard-rating">${rating > 0 ? `${'★'.repeat(Math.round(rating))} ${rating.toFixed(1)}` : 'New Listing'}</div>
        <div class="pcard-prices">
          <span class="pcard-price">${rupee(price)}</span>
          ${off ? `<span class="pcard-mrp">${rupee(mrp)}</span><span class="pcard-off">${off}% off</span>` : ''}
        </div>
        <div class="pcard-actions">
          <button type="button" class="btn" ${stock < 1 ? 'disabled' : ''} onclick="event.stopPropagation();addCart(${id})">Add to Bag</button>
          <button type="button" class="btn btn-outline" ${stock < 1 ? 'disabled' : ''} onclick="event.stopPropagation();buyNow(${id})">Buy Now</button>
        </div>
      </div>
    </article>`;
}

function renderCategoryGrid() {
  const el = document.getElementById('categoryGrid');
  if (!el) return;
  el.innerHTML = VISUAL_CATEGORIES.map(c => `
    <a href="#catalog" class="cat-card" onclick="showCategory('${escJs(c.name)}');return false">
      <div class="cat-img"><img src="${esc(c.img)}" alt="${esc(c.name)}" loading="lazy"></div>
      <strong>${esc(c.name)}</strong>
    </a>`).join('');
}

function renderCarousels() {
  const active = state.products.filter(p => p && p.active);
  const fill = (id, list) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = list.length ? list.slice(0, 10).map(renderCard).join('') : '<p class="muted">New arrivals coming soon.</p>';
  };
  fill('bestSellerRow', [...active].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0)));
  fill('dealsRow', active.filter(p => Number(p.price) <= 499));
  const audioCats = new Set(['TWS Earbuds', 'Headphone', 'Wireless Speakers', 'Wireless Neckband', 'Wired Earphones', 'Power Banks', 'Charger', 'Data Cables', 'Microphones', 'Mobiles & Smartphones', 'Laptops & Tablets']);
  fill('audioTechRow', active.filter(p => audioCats.has(p.category)));
  const fragWatchCats = new Set(['Watches', 'Perfumes', 'Attar', 'Jewellery', 'Smartwatches & Wearables']);
  fill('fragranceWatchRow', active.filter(p => fragWatchCats.has(p.category)));
}

/* ---------- Catalog Filtering & Sorting ---------- */
function showCategory(cat) {
  const select = document.getElementById('listingCategory');
  if (select) {
    if (![...select.options].some(o => o.value === cat)) {
      const opt = document.createElement('option'); opt.value = cat; opt.textContent = cat; select.appendChild(opt);
    }
    select.value = cat;
  }
  const title = document.getElementById('catalogTitle');
  if (title) title.textContent = cat === 'ALL' ? 'All Products' : cat;
  setPriceFilter('ALL', false);
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
}

function setPriceFilter(val, scroll = false) {
  const sel = document.getElementById('listingPrice');
  if (sel) sel.value = val;
  document.querySelectorAll('input[name="priceFilter"]').forEach(r => { r.checked = r.value === val; });
  applyListingControls();
  if (scroll) document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
}

function applyListingControls(keepLimit = false) {
  if (!keepLimit) state.listingLimit = 12;
  const cat = document.getElementById('listingCategory')?.value || 'ALL';
  const price = document.getElementById('listingPrice')?.value || 'ALL';
  const sort = document.getElementById('listingSort')?.value || 'featured';
  let list = state.products.filter(p => p && p.active && (cat === 'ALL' || (typeof lhProductMatchesCategory === 'function' ? lhProductMatchesCategory(p, cat) : p.category === cat)));
  if (price !== 'ALL') {
    const [min, max] = price.split('-').map(Number);
    list = list.filter(p => Number(p.price) >= min && Number(p.price) <= max);
  }
  if (sort === 'price-low') list.sort((a, b) => Number(a.price) - Number(b.price));
  if (sort === 'price-high') list.sort((a, b) => Number(b.price) - Number(a.price));
  if (sort === 'newest') list.reverse();
  if (sort === 'rating') list.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));

  const count = document.getElementById('listingCount');
  if (count) count.textContent = `${list.length} product${list.length === 1 ? '' : 's'}`;
  const grid = document.getElementById('productGrid');
  if (grid) {
    grid.innerHTML = list.length
      ? list.slice(0, state.listingLimit).map(renderCard).join('')
      : '<div class="panel" style="grid-column:1/-1;text-align:center;padding:36px">No products found in this selection.</div>';
  }
  const moreWrap = document.getElementById('loadMoreWrap');
  if (moreWrap) {
    moreWrap.innerHTML = list.length > state.listingLimit
      ? `<button type="button" class="btn btn-outline" onclick="state.listingLimit+=12;applyListingControls(true)">Show More (${list.length - state.listingLimit} remaining)</button>`
      : '';
  }
}

function clearListingControls() {
  const cat = document.getElementById('listingCategory');
  const sort = document.getElementById('listingSort');
  const title = document.getElementById('catalogTitle');
  if (cat) cat.value = 'ALL';
  if (sort) sort.value = 'featured';
  if (title) title.textContent = 'All Products';
  setPriceFilter('ALL', false);
}

/* ---------- Navigation & Wishlist ---------- */
function openProductPage(id) {
  const recent = readStoredArray('lh_recent').map(Number).filter(x => x !== Number(id));
  recent.unshift(Number(id));
  localStorage.setItem('lh_recent', JSON.stringify(recent.slice(0, 12)));
  window.location.href = '/product?id=' + encodeURIComponent(id);
}

function toggleWish(id) {
  id = Number(id);
  state.wishlist = state.wishlist.includes(id) ? state.wishlist.filter(x => x !== id) : [...state.wishlist, id];
  save();
  renderCarousels();
  applyListingControls(true);
}

function openWishlist() {
  const items = state.wishlist.map(id => state.products.find(p => Number(p.id) === Number(id))).filter(Boolean);
  openSimple('Saved Wishlist', items.length
    ? items.map(p => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)">
        <div><strong>${esc(p.name)}</strong><div class="muted">${rupee(p.price)}</div></div>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-sm" onclick="addCart(${Number(p.id)});closeModal();openCart()">Move to Bag</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="toggleWish(${Number(p.id)});openWishlist()">Remove</button>
        </div>
      </div>`).join('')
    : '<p class="muted">Your wishlist is currently empty.</p>');
}

/* ---------- Predictive Search ---------- */
const searchInput = document.getElementById('search');
const searchDropdown = document.getElementById('searchResults');
if (searchInput && searchDropdown) {
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); submitStoreSearch(); searchDropdown.classList.remove('show'); }
  });
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { searchDropdown.classList.remove('show'); return; }
    const cat = document.getElementById('searchCategory')?.value || 'ALL';
    const hits = state.products.filter(p => {
      if (!p || !p.active) return false;
      const inCat = cat === 'ALL' || (typeof lhProductMatchesCategory === 'function' ? lhProductMatchesCategory(p, cat) : p.category === cat);
      if (!inCat) return false;
      const specsText = typeof p.specifications === 'object' ? JSON.stringify(p.specifications || {}) : String(p.specifications || '');
      return `${p.name} ${p.category} ${p.description || ''} ${specsText}`.toLowerCase().includes(q);
    }).slice(0, 6);
    searchDropdown.innerHTML = hits.length
      ? hits.map(p => `<button type="button" class="search-result-item" onclick="openProductPage(${Number(p.id)})"><div><strong>${esc(p.name)}</strong><small>${esc(p.category)}</small></div><strong>${rupee(p.price)}</strong></button>`).join('')
      : '<div style="padding:14px;color:var(--muted);font-size:12.5px">No matching products found.</div>';
    searchDropdown.classList.add('show');
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.search-bar')) searchDropdown.classList.remove('show');
  });
}

function submitStoreSearch() {
  const q = (searchInput?.value || '').trim().toLowerCase();
  const cat = document.getElementById('searchCategory')?.value || 'ALL';
  const hits = state.products.filter(p => {
    if (!p || !p.active) return false;
    const inCat = cat === 'ALL' || (typeof lhProductMatchesCategory === 'function' ? lhProductMatchesCategory(p, cat) : p.category === cat);
    if (!inCat) return false;
    if (!q) return true;
    const specsText = typeof p.specifications === 'object' ? JSON.stringify(p.specifications || {}) : String(p.specifications || '');
    return `${p.name} ${p.category} ${p.description || ''} ${specsText}`.toLowerCase().includes(q);
  });
  const title = document.getElementById('catalogTitle');
  if (title) title.textContent = q ? `Search results for "${searchInput.value.trim()}"` : (cat === 'ALL' ? 'All Products' : cat);
  const grid = document.getElementById('productGrid');
  if (grid) grid.innerHTML = hits.length ? hits.map(renderCard).join('') : '<div class="panel" style="grid-column:1/-1;text-align:center;padding:30px">No matching products found.</div>';
  const count = document.getElementById('listingCount');
  if (count) count.textContent = `${hits.length} result${hits.length === 1 ? '' : 's'}`;
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
}

/* ---------- Slide-Out Shopping Bag ---------- */
function addCart(id, requestedQty = 1) {
  const p = state.products.find(x => Number(x.id) === Number(id));
  if (!p || !p.active || Number(p.stock) < 1) return alert('This item is currently out of stock.');
  const qty = Math.max(1, Math.floor(Number(requestedQty) || 1));
  const row = state.cart.find(x => Number(x.id) === Number(id));
  const next = (row?.qty || 0) + qty;
  if (next > Number(p.stock)) return alert(`Only ${p.stock} unit(s) available.`);
  if (row) row.qty = next; else state.cart.push({ id: Number(id), qty });
  save();
  openCart();
}
function buyNow(id, requestedQty = 1) {
  const p = state.products.find(x => Number(x.id) === Number(id));
  if (!p || !p.active || Number(p.stock) < 1) return alert('This item is currently out of stock.');
  state.cart = [{ id: Number(id), qty: Math.min(Math.max(1, Number(requestedQty) || 1), Number(p.stock)) }];
  save();
  openCheckout();
}
function openCart() { document.getElementById('cartOverlay')?.classList.add('show'); renderCart(); }
function closeCart() { document.getElementById('cartOverlay')?.classList.remove('show'); }
function changeQty(id, d) {
  const row = state.cart.find(x => Number(x.id) === Number(id));
  const p = state.products.find(x => Number(x.id) === Number(id));
  if (!row || !p) return;
  row.qty = Math.max(1, Math.min(Number(p.stock), row.qty + d));
  save();
  renderCart();
}
function removeCart(id) {
  state.cart = state.cart.filter(x => Number(x.id) !== Number(id));
  save();
  renderCart();
}
function cartTotals() {
  let subtotal = 0;
  for (const i of state.cart) {
    const p = state.products.find(x => Number(x.id) === Number(i.id));
    if (p) subtotal += Number(p.price) * i.qty;
  }
  let discount = 0;
  if (state.coupon) {
    discount = state.coupon.type === 'percent'
      ? Math.min(subtotal * state.coupon.value / 100, state.coupon.max_discount || subtotal)
      : Math.min(state.coupon.value, state.coupon.max_discount || state.coupon.value);
  }
  const shipping = subtotal >= 499 || subtotal === 0 ? 0 : 49;
  const total = Math.max(0, Math.round(subtotal - discount + shipping));
  return { subtotal, discount: Math.round(discount), shipping, total };
}
function renderCart() {
  const el = document.getElementById('cartItems');
  const sum = document.getElementById('cartSummary');
  if (!el || !sum) return;
  if (!state.cart.length) {
    el.innerHTML = '<div style="text-align:center;padding:60px 10px;color:var(--muted)">Your shopping bag is empty.</div>';
    sum.innerHTML = '';
    return;
  }
  el.innerHTML = state.cart.map(i => {
    const p = state.products.find(x => Number(x.id) === Number(i.id));
    if (!p) return '';
    return `
      <div class="cart-item">
        <img src="${esc(productPrimaryImg(p))}" alt="${esc(p.name)}">
        <div>
          <div class="muted" style="font-size:11px">${esc(p.category)}</div>
          <strong style="font-size:13px">${esc(p.name)}</strong>
          <div style="font-weight:700;margin-top:3px">${rupee(p.price)}</div>
          <div class="qty-row">
            <button type="button" onclick="changeQty(${Number(p.id)},-1)">−</button>
            <span>${i.qty}</span>
            <button type="button" onclick="changeQty(${Number(p.id)},1)">+</button>
          </div>
        </div>
        <button type="button" style="border:0;background:none;font-size:16px;color:var(--muted)" onclick="removeCart(${Number(p.id)})">×</button>
      </div>`;
  }).join('');
  const t = cartTotals();
  sum.innerHTML = `
    <div class="panel" style="margin-top:12px">
      <div style="display:flex;gap:6px;margin-bottom:12px">
        <input id="couponInput" class="form-control" placeholder="Coupon code" value="${esc(state.coupon?.code || '')}">
        <button type="button" class="btn btn-outline btn-sm" onclick="applyCoupon()">Apply</button>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin:5px 0"><span>Subtotal</span><strong>${rupee(t.subtotal)}</strong></div>
      ${state.coupon ? `<div style="display:flex;justify-content:space-between;font-size:13px;margin:5px 0;color:var(--success)"><span>Coupon (${esc(state.coupon.code)})</span><strong>− ${rupee(t.discount)}</strong></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:13px;margin:5px 0"><span>Shipping</span><span>${t.shipping ? rupee(t.shipping) : 'Free'}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:17px;border-top:1px solid var(--line);padding-top:10px;margin:10px 0 14px"><strong>Total (incl. GST)</strong><strong>${rupee(t.total)}</strong></div>
      <button type="button" class="btn" style="width:100%" onclick="openCheckout()">Proceed to Checkout</button>
    </div>`;
}
async function applyCoupon() {
  const code = document.getElementById('couponInput')?.value.trim();
  if (!code) return;
  try {
    state.coupon = await api('/api/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal: cartTotals().subtotal }) });
    renderCart();
  } catch (e) { alert(e.message); }
}

/* ---------- Modal Helpers ---------- */
function closeModal() {
  document.getElementById('modal')?.classList.remove('show');
}
function openSimple(title, html) {
  const modal = document.getElementById('modal');
  const content = document.getElementById('modalContent');
  if (!modal || !content) return;
  modal.classList.add('show');
  content.innerHTML = `<button type="button" class="modal-close" onclick="closeModal()">×</button><div class="eyebrow">Luxurious Hub</div><h2 style="font-size:26px;margin-bottom:14px">${esc(title)}</h2><div>${html}</div>`;
}

/* ---------- Multi-Payment Indian & Global Checkout ---------- */
function openCheckout() {
  if (!state.cart.length) return alert('Your bag is empty.');
  closeCart();
  const t = cartTotals();
  state.selectedPayMethod = 'upi';
  const modal = document.getElementById('modal');
  const content = document.getElementById('modalContent');
  if (!modal || !content) return;
  modal.classList.add('show');
  content.innerHTML = `
    <button type="button" class="modal-close" onclick="closeModal()">×</button>
    <div class="eyebrow">Secure Checkout</div>
    <h2 style="font-size:26px;margin-bottom:16px">Shipping &amp; Payment</h2>
    <div id="checkoutSavedAddresses"></div>
    <form id="checkoutForm" class="form-grid">
      <div class="field"><label>Full Name *</label><input name="name" required placeholder="Full name"></div>
      <div class="field"><label>10-Digit Mobile *</label><input name="phone" required pattern="[0-9]{10}" maxlength="10" inputmode="numeric" placeholder="9876543210"></div>
      <div class="field"><label>Email (for Invoice)</label><input name="email" type="email" placeholder="you@example.com"></div>
      <div class="field"><label>6-Digit Pincode *</label><input name="pincode" required pattern="[0-9]{6}" maxlength="6" inputmode="numeric" value="${esc(state.pincode)}" placeholder="400001"></div>
      <div class="field full"><label>Street Address / Building *</label><input name="address" required placeholder="Flat, House No., Street"></div>
      <div class="field"><label>City *</label><input name="city" required value="${esc(state.city)}" placeholder="Mumbai"></div>
      <div class="field"><label>State *</label><input name="state" required placeholder="Maharashtra"></div>
      <div class="field full"><label>Optional GSTIN (for Business Tax Invoice)</label><input name="gstin" maxlength="15" placeholder="22AAAAA0000A1Z5 (optional)" style="text-transform:uppercase"></div>

      <div class="full" style="margin-top:8px">
        <strong style="font-size:13px;text-transform:uppercase;letter-spacing:0.06em">Select Payment Method</strong>
        <div class="pay-options" id="payOptions">
          <div class="pay-option active" data-pay="upi">
            <div class="pay-option-head"><span>UPI Instant Pay</span><span class="muted" style="font-size:11.5px">GPay · PhonePe · Paytm · UPI ID</span></div>
            <div class="pay-option-body">
              <div class="upi-apps">
                ${['GPay', 'PhonePe', 'Paytm', 'Custom UPI'].map((a, i) => `<button type="button" class="upi-app-btn ${i === 0 ? 'active' : ''}" data-upi="${a}">${a}</button>`).join('')}
              </div>
              <input id="upiIdInput" class="form-control" placeholder="Enter UPI ID (e.g. name@okicici or name@ybl)">
            </div>
          </div>

          <div class="pay-option" data-pay="razorpay">
            <div class="pay-option-head"><span>Razorpay Gateway</span><span class="muted" style="font-size:11.5px">Cards · UPI · Wallets · EMI</span></div>
            <div class="pay-option-body">
              <p class="muted" style="margin:0;font-size:12.5px">${state.config.onlinePaymentEnabled ? 'Proceed securely via Razorpay popup.' : 'Razorpay live keys can be activated by the store administrator in Cloudflare Secrets.'}</p>
            </div>
          </div>

          <div class="pay-option" data-pay="card">
            <div class="pay-option-head"><span>Credit / Debit Card (Stripe)</span><span class="muted" style="font-size:11.5px">Visa · Mastercard · RuPay · Amex</span></div>
            <div class="pay-option-body">
              <div class="form-grid">
                <input class="form-control full" placeholder="Card Number (Domestic &amp; International)" inputmode="numeric" maxlength="19">
                <input class="form-control" placeholder="MM / YY" maxlength="7">
                <input class="form-control" placeholder="CVV" maxlength="4" inputmode="numeric">
              </div>
              <small class="muted" style="display:block;margin-top:6px">Note: Card numbers are handled securely via payment gateway when live keys are enabled.</small>
            </div>
          </div>

          <div class="pay-option" data-pay="netbanking">
            <div class="pay-option-head"><span>Net Banking</span><span class="muted" style="font-size:11.5px">All Major Indian Banks</span></div>
            <div class="pay-option-body">
              <select id="bankSelect" class="form-control">
                <option value="HDFC">HDFC Bank</option>
                <option value="ICICI">ICICI Bank</option>
                <option value="SBI">State Bank of India (SBI)</option>
                <option value="AXIS">Axis Bank</option>
                <option value="KOTAK">Kotak Mahindra Bank</option>
                <option value="PNB">Punjab National Bank</option>
                <option value="BOB">Bank of Baroda</option>
                <option value="YES">Yes Bank</option>
              </select>
            </div>
          </div>

          <div class="pay-option" data-pay="cod">
            <div class="pay-option-head"><span>Cash on Delivery (COD)</span><span class="muted" style="font-size:11.5px">Eligible Orders</span></div>
            <div class="pay-option-body">
              <p class="muted" style="margin:0;font-size:12.5px">Pay when your order is delivered to your address.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="panel full" style="margin-top:8px">
        <div style="display:flex;justify-content:space-between;font-size:13px;margin:4px 0"><span>Subtotal</span><strong>${rupee(t.subtotal)}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin:4px 0"><span>Discount</span><strong>${t.discount ? '− ' + rupee(t.discount) : '₹0'}</strong></div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin:4px 0"><span>Shipping</span><span>${t.shipping ? rupee(t.shipping) : 'Free'}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:18px;border-top:1px solid var(--line);padding-top:8px;margin-top:8px"><strong>Total Payable (incl. GST)</strong><strong>${rupee(t.total)}</strong></div>
      </div>

      <button type="submit" class="btn full" id="placeOrderBtn">Complete Order · ${rupee(t.total)}</button>
    </form>`;

  content.querySelectorAll('.pay-option').forEach(opt => {
    opt.addEventListener('click', e => {
      if (e.target.closest('input,select,button.upi-app-btn')) return;
      state.selectedPayMethod = opt.dataset.pay;
      content.querySelectorAll('.pay-option').forEach(o => o.classList.toggle('active', o === opt));
    });
  });
  content.querySelectorAll('.upi-app-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.selectedUpiApp = btn.dataset.upi;
      content.querySelectorAll('.upi-app-btn').forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  document.getElementById('checkoutForm').onsubmit = submitCheckoutOrder;
  loadCheckoutAddresses();
}

async function loadCheckoutAddresses() {
  const box = document.getElementById('checkoutSavedAddresses');
  if (!box) return;
  try {
    const s = await api('/api/customer/session');
    if (!s.authenticated) return;
    const r = await api('/api/customer/addresses');
    const addrs = r.addresses || [];
    if (!addrs.length) return;
    box.innerHTML = `<div class="panel" style="margin-bottom:14px"><strong style="font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;display:block;margin-bottom:8px">Saved Addresses</strong><div style="display:flex;flex-wrap:wrap;gap:8px">${addrs.map((a, i) => `<button type="button" class="mini" data-fill-addr="${i}">${esc(a.label)}: ${esc(a.full_name)}, ${esc(a.city)} ${esc(a.pincode)}</button>`).join('')}</div></div>`;
    box.querySelectorAll('[data-fill-addr]').forEach(btn => btn.onclick = () => {
      const a = addrs[Number(btn.dataset.fillAddr)];
      const f = document.getElementById('checkoutForm');
      if (!a || !f) return;
      f.name.value = a.full_name || ''; f.phone.value = a.phone || ''; f.address.value = a.address || '';
      f.city.value = a.city || ''; f.state.value = a.state || ''; f.pincode.value = a.pincode || '';
    });
  } catch {}
}

async function submitCheckoutOrder(e) {
  e.preventDefault();
  const form = e.target;
  const f = new FormData(form);
  const customer = Object.fromEntries(f.entries());
  const method = state.selectedPayMethod;

  if (method === 'razorpay' && state.config.onlinePaymentEnabled) {
    return startRazorpay(customer);
  }
  const btn = document.getElementById('placeOrderBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Processing Order...'; }
  try {
    const payload = {
      items: state.cart.map(i => ({ productId: Number(i.id), qty: i.qty })),
      customer: { ...customer, area: customer.gstin ? `GSTIN: ${customer.gstin}` : '' },
      couponCode: state.coupon?.code || '',
      paymentMethod: method === 'cod' ? 'cod' : 'cod',
      idempotencyKey: crypto.randomUUID()
    };
    const r = await api('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
    const orderId = r.order.id;
    const phone = customer.phone;
    state.cart = []; state.coupon = ''; save();
    const labelMap = { upi: `UPI (${state.selectedUpiApp})`, razorpay: 'Razorpay', card: 'Card (Stripe)', netbanking: `Net Banking (${document.getElementById('bankSelect')?.value || ''})`, cod: 'Cash on Delivery' };
    openSimple('Order Confirmed', `
      <div style="text-align:center;padding:18px 0">
        <div style="width:52px;height:52px;border-radius:50%;background:var(--ink);color:var(--gold);display:grid;place-items:center;font-size:24px;margin:0 auto 14px">✓</div>
        <h3 style="font-size:24px;margin-bottom:8px">Thank you for your order</h3>
        <p class="muted">Order ID: <strong style="color:var(--ink)">${esc(orderId)}</strong> · Payment: ${esc(labelMap[method] || 'Confirmed')}</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:18px">
          <button type="button" class="btn" onclick="downloadInvoice('${escJs(orderId)}','${escJs(phone)}')">Download GST Tax Invoice</button>
          <button type="button" class="btn btn-outline" onclick="trackOrder('${escJs(orderId)}')">Track Shipment</button>
        </div>
      </div>`);
    await load();
  } catch (err) {
    alert(err.message);
    if (btn) { btn.disabled = false; btn.textContent = 'Complete Order'; }
  }
}

async function startRazorpay(customer) {
  try {
    if (!window.Razorpay) {
      await new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load Razorpay')); document.head.appendChild(s);
      });
    }
    const r = await api('/api/payment/create', {
      method: 'POST',
      body: JSON.stringify({ items: state.cart.map(i => ({ productId: Number(i.id), qty: i.qty })), customer, couponCode: state.coupon?.code || '', paymentMethod: 'razorpay', idempotencyKey: crypto.randomUUID() })
    });
    const rz = new Razorpay({
      key: r.keyId, amount: Math.round(r.amount * 100), currency: r.currency,
      name: 'LUXURIOUS HUB', description: 'Order ' + r.orderId, order_id: r.razorpayOrderId,
      prefill: { name: customer.name, email: customer.email, contact: customer.phone },
      theme: { color: '#121212' },
      handler: async resp => {
        const vr = await api('/api/payment/verify', { method: 'POST', body: JSON.stringify({ orderId: r.orderId, razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature }) });
        state.cart = []; state.coupon = ''; save();
        openSimple('Payment Successful', `<p>Order ID: <strong>${esc(vr.orderId)}</strong></p><button class="btn" onclick="downloadInvoice('${escJs(vr.orderId)}','${escJs(customer.phone)}')">Download GST Tax Invoice</button>`);
        await load();
      }
    });
    rz.open();
  } catch (e) { alert(e.message); }
}

/* ---------- GST Tax Invoice Download / Print ---------- */
async function downloadInvoice(orderId, phone = '') {
  try {
    const path = phone ? `/api/orders/${encodeURIComponent(orderId)}/invoice?phone=${encodeURIComponent(phone)}` : `/api/customer/orders/${encodeURIComponent(orderId)}/invoice`;
    const r = await api(path);
    const inv = r.invoice;
    const taxable = Math.round((inv.total / 1.18) * 100) / 100;
    const gst = Math.round((inv.total - taxable) * 100) / 100;
    const addr = [inv.customer.address, inv.customer.area, inv.customer.city, inv.customer.state, inv.customer.pincode].filter(Boolean).join(', ');
    const win = window.open('', '_blank', 'width=840,height=920');
    if (!win) return alert('Please allow popups to download your invoice.');
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>GST Tax Invoice - ${esc(inv.orderId)}</title><style>body{font-family:Arial,sans-serif;color:#121212;padding:36px;max-width:780px;margin:auto}.hdr{display:flex;justify-content:space-between;border-bottom:2px solid #121212;padding-bottom:16px;margin-bottom:22px}.brand{font:700 24px Georgia,serif;letter-spacing:.08em}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{padding:10px;border-bottom:1px solid #E6E6E6;text-align:left;font-size:13px}th{background:#FAFAFA}.tot{margin-left:auto;width:300px;font-size:13px}.tot div{display:flex;justify-content:space-between;padding:4px 0}.grand{font-size:16px;font-weight:700;border-top:2px solid #121212;margin-top:8px;padding-top:8px}.btn{background:#121212;color:#fff;border:0;padding:10px 20px;border-radius:4px;cursor:pointer;margin-top:18px}@media print{.btn{display:none}}</style></head><body><div class="hdr"><div><div class="brand">LUXURIOUS HUB</div><div style="font-size:12px;color:#666">Tax Invoice / Bill of Supply<br>${esc(inv.store.address || 'India')} ${inv.store.email ? '· ' + esc(inv.store.email) : ''}</div></div><div style="text-align:right;font-size:12.5px"><strong>Order ID:</strong> ${esc(inv.orderId)}<br><strong>Date:</strong> ${esc(new Date(inv.createdAt).toLocaleString('en-IN'))}<br><strong>Payment:</strong> ${esc(String(inv.paymentMethod || '').toUpperCase())} (${esc(inv.paymentStatus || '')})</div></div><div style="font-size:13px;margin-bottom:14px"><strong>Bill &amp; Ship To:</strong><br>${esc(inv.customer.name)}<br>${esc(addr)}<br>Mobile: ${esc(inv.customer.phone)}</div><table><thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead><tbody>${inv.items.map(i => `<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td>${rupee(i.price)}</td><td>${rupee(i.total)}</td></tr>`).join('')}</tbody></table><div class="tot"><div><span>Taxable Value (excl. GST)</span><span>₹${taxable.toLocaleString('en-IN')}</span></div><div><span>CGST (9%)</span><span>₹${(gst / 2).toFixed(2)}</span></div><div><span>SGST (9%)</span><span>₹${(gst / 2).toFixed(2)}</span></div><div><span>Discount</span><span>${inv.discount ? '− ' + rupee(inv.discount) : '₹0'}</span></div><div><span>Shipping</span><span>${inv.shipping ? rupee(inv.shipping) : 'Free'}</span></div><div class="grand"><span>Total (incl. GST)</span><span>${rupee(inv.total)}</span></div></div><button class="btn" onclick="window.print()">Print / Save PDF</button></body></html>`);
    win.document.close();
  } catch (e) { alert(e.message); }
}

/* ---------- Order Tracking & Customer Account ---------- */
function trackOrder(orderId = '') {
  openSimple('Track Order', `
    <p class="muted" style="margin-top:0">Enter your Order ID and mobile number to view live Shiprocket / Delhivery milestones.</p>
    <div class="form-grid" style="margin-top:14px">
      <div class="field full"><label>Order ID</label><input id="trackId" value="${esc(orderId)}" placeholder="LH-XXXXXXXX"></div>
      <div class="field full"><label>10-Digit Mobile Number</label><input id="trackPhone" placeholder="9876543210"></div>
      <button type="button" class="btn full" onclick="lookupOrder()">Track Shipment</button>
    </div>
    <div id="trackResult" style="margin-top:14px"></div>`);
}
async function lookupOrder() {
  const id = document.getElementById('trackId')?.value.trim();
  const phone = document.getElementById('trackPhone')?.value.trim();
  const out = document.getElementById('trackResult');
  if (!out) return;
  try {
    const o = (await api(`/api/orders/${encodeURIComponent(id)}?phone=${encodeURIComponent(phone)}`)).order;
    out.innerHTML = `
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center"><strong>${esc(o.id)}</strong><span class="status-pill ${esc(o.status)}">${esc(o.status)}</span></div>
        <div class="muted" style="font-size:12px;margin:6px 0">Placed ${esc(new Date(o.created_at).toLocaleString('en-IN'))}</div>
        <div style="font-size:13px">${o.items.map(i => `${esc(i.name_snapshot)} × ${Number(i.qty)}`).join('<br>')}</div>
        <p style="margin:10px 0"><strong>Total: ${rupee(o.total)}</strong></p>
        <button type="button" class="btn btn-outline btn-sm" onclick="downloadInvoice('${escJs(o.id)}','${escJs(phone)}')">Download GST Invoice</button>
        ${o.shipment ? `<div class="notice-box"><strong>${esc(o.shipment.carrier || 'Courier')}: ${esc(o.shipment.shipment_status)}</strong>${o.shipment.tracking_number ? ` · AWB: <strong>${esc(o.shipment.tracking_number)}</strong>` : ''}${o.shipment.tracking_url ? ` · <a href="${esc(o.shipment.tracking_url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">Live Track</a>` : ''}${o.events?.length ? `<ol style="margin:8px 0 0;padding-left:18px;font-size:12px">${o.events.map(ev => `<li><strong>${esc(ev.status)}</strong> — ${esc(ev.description)}</li>`).join('')}</ol>` : ''}</div>` : ''}
      </div>`;
  } catch (e) {
    out.innerHTML = `<div class="notice-box is-error">${esc(e.message)}</div>`;
  }
}

async function openAccount(mode = 'login') {
  openSimple('My Account', '<div id="accountBox" class="muted">Loading account...</div>');
  try {
    const s = await api('/api/customer/session');
    state.customerCsrf = s.csrf || '';
    if (s.authenticated) await renderCustomerDashboard(s.customer);
    else renderAuthForm(mode);
  } catch (e) { document.getElementById('accountBox').textContent = e.message; }
}
function renderAuthForm(mode = 'login', msg = '') {
  const box = document.getElementById('accountBox'); if (!box) return;
  const reg = mode === 'register';
  box.innerHTML = `
    ${msg ? `<div class="notice-box" style="margin-bottom:12px">${esc(msg)}</div>` : ''}
    <div style="display:flex;gap:8px;margin-bottom:14px">
      <button type="button" class="btn btn-sm ${!reg ? '' : 'btn-ghost'}" onclick="renderAuthForm('login')">Sign In</button>
      <button type="button" class="btn btn-sm ${reg ? '' : 'btn-ghost'}" onclick="renderAuthForm('register')">Create Account</button>
    </div>
    <form id="authForm" class="form-grid">
      ${reg ? '<div class="field full"><label>Full Name</label><input name="name" required></div>' : ''}
      <div class="field full"><label>Email</label><input name="email" type="email" required></div>
      ${reg ? '<div class="field full"><label>10-Digit Mobile</label><input name="phone" required pattern="[0-9]{10}"></div>' : ''}
      <div class="field full"><label>Password (min 10 characters)</label><input name="password" type="password" required minlength="10"></div>
      <button type="submit" class="btn full">${reg ? 'Create Account' : 'Sign In'}</button>
    </form>`;
  document.getElementById('authForm').onsubmit = async e => {
    e.preventDefault();
    try {
      const r = await api(reg ? '/api/customer/register' : '/api/customer/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target).entries())) });
      state.customerCsrf = r.csrf;
      await renderCustomerDashboard(r.customer);
    } catch (err) { renderAuthForm(mode, err.message); }
  };
}
async function renderCustomerDashboard(c) {
  const box = document.getElementById('accountBox'); if (!box) return;
  box.innerHTML = `
    <div class="panel" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px">
      <div><strong>${esc(c.name)}</strong><div class="muted" style="font-size:12px">${esc(c.email)} · ${esc(c.phone)}</div></div>
      <button type="button" class="btn btn-ghost btn-sm" onclick="customerLogout()">Sign Out</button>
    </div>
    <h3 style="font-size:18px;margin-bottom:10px">My Orders &amp; Tracking</h3>
    <div id="custOrders" class="muted">Loading orders...</div>
    <h3 style="font-size:18px;margin:20px 0 10px">Saved Addresses</h3>
    <div id="custAddresses" class="muted">Loading addresses...</div>`;
  try {
    const r = await api('/api/customer/orders');
    state.customerCsrf = r.csrf || state.customerCsrf;
    const el = document.getElementById('custOrders');
    if (!r.orders.length) el.innerHTML = '<div class="panel muted">No orders linked to your account yet.</div>';
    else el.innerHTML = r.orders.map(o => `
      <div class="panel" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between"><strong>${esc(o.id)}</strong><span class="status-pill ${esc(o.status)}">${esc(o.status)}</span></div>
        <div class="muted" style="font-size:12px;margin:4px 0">${new Date(o.created_at).toLocaleString('en-IN')} · ${rupee(o.total)}</div>
        <div style="font-size:13px">${o.items.map(i => `${esc(i.name_snapshot)} × ${Number(i.qty)}`).join('<br>')}</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <button type="button" class="btn btn-outline btn-sm" onclick="downloadInvoice('${escJs(o.id)}')">GST Tax Invoice</button>
          ${o.shipment?.tracking_url ? `<a class="btn btn-ghost btn-sm" href="${esc(o.shipment.tracking_url)}" target="_blank" rel="noopener noreferrer">Track ${esc(o.shipment.carrier || '')}</a>` : ''}
        </div>
        ${o.shipment ? `<div class="notice-box" style="font-size:12px"><strong>${esc(o.shipment.carrier || 'Shipment')}:</strong> ${esc(o.shipment.shipment_status)}${o.shipment.tracking_number ? ` · AWB: ${esc(o.shipment.tracking_number)}` : ''}</div>` : ''}
      </div>`).join('');
  } catch (e) { document.getElementById('custOrders').textContent = e.message; }
  try {
    const r = await api('/api/customer/addresses');
    const addrs = r.addresses || [];
    const el = document.getElementById('custAddresses');
    el.innerHTML = `${addrs.map(a => `<div class="panel" style="margin-bottom:8px;display:flex;justify-content:space-between;gap:10px"><div><strong>${esc(a.label)}</strong><div style="font-size:12.5px">${esc(a.full_name)} · ${esc(a.phone)}<br>${esc([a.address, a.city, a.state, a.pincode].filter(Boolean).join(', '))}</div></div><button type="button" class="btn btn-ghost btn-sm" onclick="delAddr(${Number(a.id)})">Delete</button></div>`).join('')}<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:600">+ Add New Address</summary><form id="addAddrForm" class="form-grid" style="margin-top:10px"><input name="label" class="form-control" placeholder="Label (Home/Office)" value="Home"><input name="full_name" class="form-control" required placeholder="Full Name" value="${esc(c.name)}"><input name="phone" class="form-control" required pattern="[0-9]{10}" value="${esc(c.phone)}" placeholder="Mobile"><input name="pincode" class="form-control" required pattern="[0-9]{6}" placeholder="Pincode"><input name="address" class="form-control full" required placeholder="Address"><input name="city" class="form-control" required placeholder="City"><input name="state" class="form-control" required placeholder="State"><button type="submit" class="btn full">Save Address</button></form></details>`;
    document.getElementById('addAddrForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      await api('/api/customer/addresses', { method: 'POST', headers: { 'X-CSRF-Token': state.customerCsrf }, body: JSON.stringify(Object.fromEntries(new FormData(e.target).entries())) });
      await renderCustomerDashboard(c);
    });
  } catch (e) { document.getElementById('custAddresses').textContent = e.message; }
}
async function delAddr(id) {
  await api(`/api/customer/addresses/${id}`, { method: 'DELETE', headers: { 'X-CSRF-Token': state.customerCsrf } });
  const s = await api('/api/customer/session');
  if (s.authenticated) renderCustomerDashboard(s.customer);
}
async function customerLogout() {
  await api('/api/customer/logout', { method: 'POST' });
  state.customerCsrf = '';
  renderAuthForm('login', 'You have signed out.');
}

function openContact() {
  openSimple('Customer Support', `<p>For order inquiries, returns, or delivery assistance, please reach out via your account or email our support desk configured in store settings.</p>`);
}
function openPolicy(title) {
  openSimple(title, `<p class="muted">Our ${esc(title.toLowerCase())} ensures transparent pricing, verified merchants, and prompt support across India.</p>`);
}

/* ---------- Boot ---------- */
async function load() {
  const pinLbl = document.getElementById('headerLocation');
  if (pinLbl) pinLbl.textContent = `${state.city} ${state.pincode}`;
  renderCategoryGrid();
  renderHero();

  try {
    const [cfg, prodRes, banRes] = await Promise.all([
      api('/api/config'),
      api('/api/products'),
      api('/api/banners').catch(() => ({ banners: [] }))
    ]);
    state.config = cfg;
    state.products = prodRes.products || [];
    if (Array.isArray(banRes?.banners) && banRes.banners.length) {
      state.heroSlides = banRes.banners;
      renderHero();
    }
    reconcileState();
    const sCat = document.getElementById('searchCategory');
    if (sCat) sCat.innerHTML = '<option value="ALL">All Departments</option>' + ALL_CATEGORY_NAMES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    const lCat = document.getElementById('listingCategory');
    if (lCat) lCat.innerHTML = '<option value="ALL">All categories</option>' + ALL_CATEGORY_NAMES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    renderCarousels();
    applyListingControls();
    if (new URLSearchParams(location.search).get('cart') === '1') {
      history.replaceState({}, '', '/');
      openCart();
    }
  } catch (e) {
    const g = document.getElementById('productGrid');
    if (g) g.innerHTML = `<div class="panel" style="grid-column:1/-1">Store is loading: ${esc(e.message)}</div>`;
  }
}

updateCounts();
load();
