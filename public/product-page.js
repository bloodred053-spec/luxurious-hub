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

function addCart(p, buy, bundle=false) {
  let cart = []; try { cart = JSON.parse(localStorage.getItem('lh_cart') || '[]'); } catch {}
  const qty = bundle?1:Math.max(1, Math.min(Number(p.stock) || 1, Math.floor(Number(document.getElementById('productQty')?.value)) || 1));
  if (buy) cart = [];
  const old = cart.find(x => Number(x.id) === Number(p.id));
  if (old) old.qty = Math.min(Number(p.stock), old.qty + qty); else cart.push({ id: Number(p.id), qty });
  localStorage.setItem('lh_cart', JSON.stringify(cart));
  if(bundle)return;
  location.href = buy?'/?checkout=1':'/?cart=1';
}

function openZoom(src, alt) {
  const ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:2000;background:rgba(18,18,18,0.88);display:grid;place-items:center;padding:20px;cursor:zoom-out';
  ov.innerHTML = `<img src="${esc(src)}" alt="${esc(alt)}" style="max-width:94vw;max-height:90vh;object-fit:contain;background:#fff;border-radius:4px;padding:12px">`;
  const escape=e=>{if(e.key==='Escape')ov.click()};
  document.addEventListener('keydown',escape);
  ov.onclick = () => {document.removeEventListener('keydown',escape);ov.remove()};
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

function details(p,specs,rows,pics){
 const groups=new Map();
 const add=(label,key,value)=>{
   if(!value)return;
   if(!groups.has(label))groups.set(label,[]);
   groups.get(label).push([key,value]);
 };
 add('Product details','Category',p.category);
 add('Product details','Product code',p.product_code||specs.sku);
 for(const [k,v] of rows){
   const label=[[/screen|display|resolution/i,'Display'],[/battery|power|charging/i,'Battery & power'],[/weight|height|size|dimension|width/i,'Measurements'],[/camera|lens/i,'Camera'],[/memory|ram|storage|processor/i,'Performance'],[/connect|bluetooth|network/i,'Connectivity'],[/material|colour|finish|style|movement/i,'Design']].find(([re])=>re.test(k))?.[1]||'Additional details';
   add(label,k,v);
 }
 add('In the box','Contents',[specs.whats_in_box].flat().filter(Boolean).join(', '));
 const table=items=>`<table class="pdp-specs">${items.map(([k,v])=>`<tr><th>${esc(k.replaceAll('_',' '))}</th><td>${esc(v)}</td></tr>`).join('')}</table>`;
 const grid=root.querySelector('.pdp-grid'),info=grid.querySelector('.pdp-info'),gallery=grid.firstElementChild;
 gallery.className='gallery';
 const side=document.createElement('aside');side.className='buy-panel';
 side.innerHTML=`<strong>${money(p.price)}</strong><p>${p.stock>0?'In stock':'Out of stock'}</p>`;
 side.append(...info.querySelectorAll('.pdp-box,.pdp-buy-row'));
 grid.append(side);
 side.querySelector('#productQty').before('Quantity');
 const wish=document.createElement('button');wish.className='mini';
 const saved=()=>{try{return JSON.parse(localStorage.getItem('lh_wish')||'[]').map(Number)}catch{return []}};
 const draw=()=>wish.textContent=saved().includes(+p.id)?'♥ Saved to wishlist':'♡ Add to wishlist';
 wish.onclick=()=>{const set=new Set(saved());if(!set.delete(+p.id))set.add(+p.id);localStorage.setItem('lh_wish',JSON.stringify([...set]));draw()};
 draw();side.append(wish);
 const desc=info.querySelector('p');
 desc.insertAdjacentHTML('beforebegin',`<div class="pay-links"><button id="emi">EMI options ▾</button><a href="#information">Specifications</a><a href="#reviews">Reviews</a></div>
 ${rows.length?'<ul>'+rows.slice(0,5).map(([k,v])=>'<li><strong>'+esc(k)+'</strong> — '+esc(v)+'</li>').join('')+'</ul>':''}<h3>About this item</h3>`);
 const bullets=String(p.description||'').split(/\r?\n/).map(line=>line.replace(/^\s*(?:[•*-]|\d+[.)])\s+/,'').trim()).filter(Boolean);
 if(bullets.length){desc.hidden=true;desc.insertAdjacentHTML('beforebegin','<ul>'+bullets.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>')}
 if(!p.description)desc.textContent=p.name+' · '+p.category;
 const points=[specs.benefits].flat().filter(Boolean);
 if(points.length)desc.insertAdjacentHTML('afterend','<ul>'+points.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>');
 info.querySelector('#emi').onclick=()=>{
   const box=document.createElement('dialog');box.className='estimate';
   box.innerHTML=`<button class="mini">Close</button><h2>EMI calculator</h2><label>Annual interest (%) <input type="number" value="15" min="0" max="100" step="0.1"></label><div></div><small>Illustrative monthly instalments for one item. Fees and taxes on interest excluded. Your bank determines eligibility, rates and available tenures at checkout.</small>`;
   document.body.append(box);box.onclose=()=>box.remove();box.querySelector('button').onclick=()=>box.close();
   const rate=box.querySelector('input');
   rate.oninput=()=>{
     const r=Number(rate.value)/1200;
     box.querySelector('div').innerHTML=rate.checkValidity()?table([3,6,9,12,18,24].map(n=>{
       const payment=r?p.price*r/(1-(1+r)**-n):p.price/n;
       return [n+' months',money(payment)+'/mo · '+money(payment*n)+' total'];
     })):'Enter a rate between 0 and 100.';
   };rate.oninput();box.showModal();
 };
 const tech=root.querySelector('.data-card');tech.id='information';
 tech.innerHTML=`<h2>Product information</h2><div class="spec-columns">${[...groups].map(([label,items],i)=>`<details ${i?'':'open'}><summary>${label}</summary>${table(items)}</details>`).join('')}</div>`;
 const wrap=gallery.querySelector('#zoomWrap'),photo=gallery.querySelector('img');
 wrap.tabIndex=0;wrap.setAttribute('role','button');wrap.setAttribute('aria-label','Enlarge product photo');
 wrap.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();wrap.click()}};
 const zoom=document.createElement('div');zoom.className='magnifier';zoom.hidden=true;
 const enlarged=new Image();enlarged.alt='';zoom.append(enlarged);grid.append(zoom);
 wrap.onpointermove=e=>{
   if(e.pointerType!=='mouse'||innerWidth<980)return;
   const rect=wrap.getBoundingClientRect();
   const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
   if(enlarged.src!==photo.src)enlarged.src=photo.src;
   zoom.hidden=false;zoom.style.top=gallery.offsetTop+'px';
   enlarged.style.transform='translate('+(-x*60)+'%,'+(-y*60)+'%)';
 };
 wrap.onpointerleave=wrap.onclick=()=>zoom.hidden=true;
 gallery.insertAdjacentHTML('beforeend','<small>Click to enlarge</small>');
 if(pics.length>1){
   const slides=document.createElement('section');slides.className='brand-slides';
   slides.innerHTML='<h2>Product gallery</h2><button aria-label="Previous photo">‹</button><img alt="Product view"><button aria-label="Next photo">›</button>';
   let current=0;
   function move(step){current=(current+step+pics.length)%pics.length;slides.querySelector('img').src=pics[current]}
   slides.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>move(i?1:-1));move(0);tech.before(slides);
 }
 recommendations(p,grid).catch(()=>{});
}
async function recommendations(p,grid){
 const {products}=await (await fetch('/api/products')).json();
 const others=products.filter(x=>x.id!==p.id&&x.active&&x.stock>0);
 const same=others.filter(x=>x.category===p.category);
 const identity=x=>{
   const spec=parseSpecs(x),model=spec.parameters?.Model||spec.Model||spec.model;
   return model&&spec.Brand?JSON.stringify([spec.Brand,model]):null;
 };
 const family=identity(p);
 const siblings=family?same.filter(x=>identity(x)===family):[];
 if(siblings.length){
   const options=[p,...siblings].map(x=>{
     const attrs=parseSpecs(x).parameters||{};
     const label=[attrs.Colour,attrs.Size,attrs.RAM,attrs.Storage].filter(Boolean).join(' · ')||x.name;
     return `<a href="/product?id=${Number(x.id)}" ${x===p?'aria-current="page"':''}>${esc(label)}<br>${money(x.price)}</a>`;
   });
   grid.querySelector('.pay-links').insertAdjacentHTML('afterend','<strong>Available options</strong><div class="variants">'+options.join('')+'</div>');
 }
 const items=(same.length?same:others).slice(0,16);
 if(!items.length)return;
 const section=document.createElement('section');section.className='related';
 const image=x=>esc(x.images?.listing||x.image_url||findCategoryImage(x));
 section.innerHTML=`<h2>${same.length?'More in '+esc(p.category):'Explore other products'}</h2>
 <div class="rail"><button aria-label="Previous products">‹</button><div>${items.map(x=>`<a href="/product?id=${Number(x.id)}"><img loading="lazy" src="${image(x)}" alt="">${esc(x.name)}<strong>${money(x.price)}</strong></a>`).join('')}</div><button aria-label="Next products">›</button></div>`;
 grid.after(section);
 const track=section.querySelector('.rail div');
 section.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>track.scrollBy({left:track.clientWidth*(i?1:-1),behavior:'smooth'}));
 const other=others.find(x=>x.category!==p.category&&x.images?.listing)||others.find(x=>x.category!==p.category)||others[0];
 if(p.stock<1)return;
 const pair=[p,other];
 section.insertAdjacentHTML('beforeend',`<h2>Buy together</h2><div class="pair">${pair.map(x=>`<label><input type="checkbox" checked><img src="${image(x)}" alt="">${esc(x.name)} · ${money(x.price)}</label>`).join('')}<button></button></div>`);
 const box=section.querySelector('.pair'),button=box.querySelector('button');
 const selected=()=>pair.filter((x,i)=>box.querySelectorAll('input')[i].checked);
 box.onchange=()=>{const list=selected();button.disabled=!list.length;button.textContent='Add '+list.length+' to cart · '+money(list.reduce((n,x)=>n+Number(x.price),0))};
 box.onchange();button.onclick=()=>{
   for(const x of selected())addCart(x,false,true);
   location.href='/?cart=1';
 };
}

function render(p) {
  document.title = `${p.name} | BuyThing`;
  document.getElementById('crumbCategory').href='/?category='+encodeURIComponent(p.category);
  document.getElementById('crumbCategory').textContent = p.category || 'Product';
  const mainUrl = p.images?.large || p.image_url || findCategoryImage(p);
  const pics = [...new Set([mainUrl, ...Object.values(p.image_variants || {}).map(v => v?.url)].filter(Boolean))];
  const canonical=document.createElement('link');canonical.rel='canonical';canonical.href='https://www.buythingindia.com/product?id='+Number(p.id);document.head.append(canonical);
  const schema=document.createElement('script');schema.type='application/ld+json';
  schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'Product',name:p.name,description:p.description,sku:p.product_code,image:new URL(mainUrl,location.href).href,offers:{'@type':'Offer',url:canonical.href,price:p.price,priceCurrency:'INR',availability:'https://schema.org/'+(p.stock>0?'InStock':'OutOfStock')}});
  document.head.append(schema);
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
          <div id="pinResult" style="font-size:12px;color:var(--success);margin-top:6px">Enter your delivery PIN to check coverage.</div>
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

  details(p,specs,specRows,pics);
  document.getElementById('zoomWrap')?.addEventListener('click', () => openZoom(document.getElementById('mainImg').src, p.name));
  root.querySelectorAll('[data-pic]').forEach(btn => btn.onclick = () => {
    document.getElementById('mainImg').src = pics[Number(btn.dataset.pic)];
    root.querySelectorAll('[data-pic]').forEach(b => b.classList.toggle('active', b === btn));
  });
  root.querySelectorAll('[data-pic]').forEach(btn=>{btn.onpointerenter=e=>{if(e.pointerType==='mouse')btn.click()};btn.onfocus=()=>btn.click()});
  document.getElementById('pinCheckBtn')?.addEventListener('click', async () => {
    const val = document.getElementById('pinInput').value.trim();
    const res = document.getElementById('pinResult');
    if (!/^\d{6}$/.test(val)) { res.style.color = 'var(--danger)'; res.textContent = 'Enter a valid 6-digit Indian pincode.'; return; }
    localStorage.setItem('lh_pincode', val);
    res.style.color = 'var(--success)';
    res.textContent='Checking…';
    try{
      const coverage=await (await fetch('/api/delivery?pin='+val)).json();
      res.textContent=coverage.message||'Unable to confirm delivery.';
      res.style.color=coverage.available?'var(--success)':'var(--danger)';
    }catch{res.textContent='Please retry the delivery check.'}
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
