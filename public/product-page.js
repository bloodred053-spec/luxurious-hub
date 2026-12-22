(()=>{'use strict';
const root=document.getElementById('productPageContent');
const id=new URLSearchParams(location.search).get('id');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const image=p=>p?.images?.large||p?.image_url||p?.image_variants?.large?.url||'';
const stars=n=>{const x=Math.min(5,Math.max(0,Math.round(Number(n)||0)));return '★'.repeat(x)+'☆'.repeat(5-x);};

function addCart(p,buy){
  let cart=[];try{cart=JSON.parse(localStorage.getItem('lh_cart')||'[]')}catch{}
  const qty=Math.max(1,Math.min(Number(p.stock)||1,Number(document.getElementById('productQty')?.value)||1));
  if(buy)cart=[];
  const old=cart.find(x=>Number(x.id)===Number(p.id));
  if(old)old.qty=Math.min(Number(p.stock),old.qty+qty);else cart.push({id:Number(p.id),qty});
  localStorage.setItem('lh_cart',JSON.stringify(cart));
  location.href='/?cart=1';
}

async function loadReviews(productId){
  const box=document.getElementById('productReviewsBox');if(!box)return;
  try{
    const [revRes,sessRes]=await Promise.all([
      fetch('/api/products/'+encodeURIComponent(productId)+'/reviews',{credentials:'same-origin'}),
      fetch('/api/customer/session',{credentials:'same-origin'})
    ]);
    const revData=revRes.ok?await revRes.json():{reviews:[],summary:{average:0,count:0,breakdown:{}}};
    const sess=sessRes.ok?await sessRes.json():{authenticated:false};
    const s=revData.summary||{average:0,count:0,breakdown:{}};
    const list=revData.reviews||[];
    box.innerHTML=`
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin-top:12px">
        <div class="panel">
          <div style="font-size:32px;font-weight:700;color:#18392b">${s.count?s.average.toFixed(1):'—'} <span style="font-size:20px;color:#c7aa70">★</span></div>
          <div class="muted">${s.count} customer review${s.count===1?'':'s'}</div>
          <div style="margin-top:12px;display:grid;gap:6px;font-size:12px">
            ${[5,4,3,2,1].map(star=>{const c=Number(s.breakdown?.[star]||0);const pct=s.count?Math.round((c/s.count)*100):0;return `<div style="display:grid;grid-template-columns:46px 1fr 34px;gap:8px;align-items:center"><span>${star} ★</span><div style="height:8px;background:#e6e5de;border-radius:4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:#c7aa70"></div></div><span>${c}</span></div>`;}).join('')}
          </div>
        </div>
        <div class="panel">
          ${sess.authenticated?`
            <h3 style="font-size:16px;margin-bottom:8px">Write a review</h3>
            <form id="reviewForm" style="display:grid;gap:10px">
              <label style="font-size:12px">Rating
                <select name="rating" required style="display:block;width:100%;padding:9px;margin-top:4px;border:1px solid #dedcd2;border-radius:4px">
                  <option value="5">★★★★★ — Excellent</option>
                  <option value="4">★★★★☆ — Good</option>
                  <option value="3">★★★☆☆ — Average</option>
                  <option value="2">★★☆☆☆ — Below Average</option>
                  <option value="1">★☆☆☆☆ — Poor</option>
                </select>
              </label>
              <input name="title" maxlength="120" placeholder="Review title (optional)" style="padding:9px;border:1px solid #dedcd2;border-radius:4px">
              <textarea name="comment" required maxlength="1500" rows="3" placeholder="Share what you liked or disliked about this product" style="padding:9px;border:1px solid #dedcd2;border-radius:4px"></textarea>
              <button class="btn" type="submit">Submit Review</button>
              <div id="reviewMsg" class="muted" style="font-size:12px"></div>
            </form>
          `:`
            <h3 style="font-size:16px;margin-bottom:6px">Share your experience</h3>
            <p class="muted" style="font-size:13px;line-height:1.5">Sign in to your customer account from the home page to leave a rating and review.</p>
            <a class="btn alt" style="display:inline-block;text-decoration:none;margin-top:8px" href="/">Go to Store &amp; Sign in</a>
          `}
        </div>
      </div>
      <div style="margin-top:18px;display:grid;gap:12px">
        ${list.length?list.map(r=>`
          <article class="panel">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <strong>${esc(r.customer_name||'Customer')} ${r.verified_purchase?'<span class="status" style="color:#18392b">✓ Verified Purchase</span>':''}</strong>
              <span style="color:#c7aa70;font-weight:700">${stars(r.rating)}</span>
            </div>
            ${r.title?`<div style="font-weight:600;margin-top:6px">${esc(r.title)}</div>`:''}
            <p style="margin:6px 0 4px;line-height:1.5;font-size:14px">${esc(r.comment)}</p>
            <small class="muted">${esc(new Date(r.created_at).toLocaleDateString('en-IN'))}</small>
          </article>
        `).join(''):'<div class="muted" style="font-size:13px">No reviews yet. Be the first to review this product!</div>'}
      </div>
    `;
    const form=document.getElementById('reviewForm');
    if(form){
      form.onsubmit=async e=>{
        e.preventDefault();
        const msg=document.getElementById('reviewMsg');
        const fd=new FormData(form);
        try{
          const r=await fetch('/api/products/'+encodeURIComponent(productId)+'/reviews',{
            method:'POST',
            credentials:'same-origin',
            headers:{'content-type':'application/json','X-CSRF-Token':sess.csrf||''},
            body:JSON.stringify({rating:Number(fd.get('rating')),title:fd.get('title'),comment:fd.get('comment')})
          });
          const d=await r.json().catch(()=>({}));
          if(!r.ok)throw new Error(d.error||'Could not save review');
          if(msg)msg.textContent='Thank you! Your review has been saved.';
          setTimeout(()=>loadReviews(productId),400);
        }catch(err){if(msg)msg.textContent=err.message;}
      };
    }
  }catch{
    box.innerHTML='<p class="muted">Reviews could not be loaded right now.</p>';
  }
}

function render(p){
  document.title=p.name+' | Luxurious Hub';
  document.getElementById('crumbCategory').textContent=p.category||'Product';
  const pics=[...new Set([image(p),...Object.values(p.image_variants||{}).map(v=>v?.url)].filter(Boolean))];
  const seller=p.seller_business_name?`<a class="seller-link" href="/seller-store.html?id=${Number(p.public_seller_id)}">${esc(p.seller_business_name)} →</a>`:'<strong>Luxurious Hub</strong>';
  let specs=p.specifications||{};if(typeof specs==='string'){try{specs=JSON.parse(specs)}catch{specs={}}}
  const rows=Object.entries(specs).flatMap(([k,v])=>typeof v==='object'&&v!==null?Object.entries(v).map(([a,b])=>[k+' · '+a,String(b)]):[[k,String(v)]]);
  root.innerHTML=`
    <section class="product-page-grid">
      <div class="product-page-gallery">
        <div class="product-page-main-image">${pics[0]?`<img id="mainProductImage" src="${esc(pics[0])}" alt="${esc(p.name)}">`:`<div class="page-placeholder">${esc(p.category)}</div>`}</div>
        ${pics.length>1?`<div class="product-page-thumbs">${pics.map((src,i)=>`<button type="button" data-image="${i}" class="${i===0?'active':''}"><img src="${esc(src)}" alt="Product image ${i+1}"></button>`).join('')}</div>`:''}
      </div>
      <div class="product-page-info">
        <div class="eyebrow">${esc(p.category)}</div>
        <h1>${esc(p.name)}</h1>
        <div class="product-page-rating">${Number(p.rating)>0?Number(p.rating).toFixed(1)+' ★':'New listing'} · ${Number(p.stock)>0?'In stock':'Out of stock'}</div>
        <div class="product-page-price">${money(p.price)} ${Number(p.mrp)>Number(p.price)?`<del>${money(p.mrp)}</del><span>${Math.round((1-p.price/p.mrp)*100)}% off</span>`:''}</div>
        <p class="product-page-description">${esc(p.description||'Product details provided by the seller.')}</p>
        <div class="seller-panel"><span class="muted">Sold by</span><div>${seller}</div><small>Seller account approved by Luxurious Hub</small></div>
        <div class="delivery-panel"><strong>Delivery information</strong><p>Delivery availability and charges are confirmed during checkout for your PIN code.</p><label>Quantity <input id="productQty" type="number" min="1" max="${Math.max(1,Number(p.stock)||1)}" value="1" ${Number(p.stock)<1?'disabled':''}></label></div>
        <div class="product-page-buy"><button class="btn" id="addCart" ${Number(p.stock)<1?'disabled':''}>Add to Cart</button><button class="btn alt" id="buyNow" ${Number(p.stock)<1?'disabled':''}>Buy Now</button></div>
        <div class="trust-notes"><span>✓ Secure checkout</span><span>✓ COD on eligible orders</span><span>✓ Customer support</span></div>
      </div>
    </section>
    <section class="product-information">
      <h2>Product details</h2>
      ${rows.length?`<table>${rows.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`:'<p>Detailed specifications have not been provided for this product yet.</p>'}
      <h2 id="reviews" style="margin-top:28px">Ratings &amp; reviews</h2>
      <div id="productReviewsBox"><p class="muted">Loading reviews…</p></div>
    </section>`;
  root.querySelectorAll('[data-image]').forEach(btn=>btn.addEventListener('click',()=>{
    root.querySelector('#mainProductImage').src=pics[Number(btn.dataset.image)];
    root.querySelectorAll('[data-image]').forEach(b=>b.classList.toggle('active',b===btn));
  }));
  root.querySelector('#addCart')?.addEventListener('click',()=>addCart(p,false));
  root.querySelector('#buyNow')?.addEventListener('click',()=>addCart(p,true));
  loadReviews(p.id);
}

if(!id){
  root.innerHTML='<div class="panel"><h2>Product not found</h2><p class="muted">Please return to the store and choose a product.</p><a class="btn" href="/" style="display:inline-block;text-decoration:none;margin-top:10px">← Back to store</a></div>';
}else{
  fetch('/api/products/'+encodeURIComponent(id))
    .then(r=>{if(!r.ok)throw Error('This product is unavailable or has been removed.');return r.json();})
    .then(d=>{if(!d.product)throw Error('This product is unavailable.');render(d.product);})
    .catch(e=>{
      root.innerHTML=`<div class="panel"><h2>Unable to load product</h2><p class="muted">${esc(e.message||'Please return to the store.')}</p><a class="btn" href="/" style="display:inline-block;text-decoration:none;margin-top:10px">← Back to store</a></div>`;
    });
}
})();
