'use strict';
let sellerCsrf='';
let currentSeller=null;
let productCache=[];
let orderCache=[];
let currentSellerView='overview';
const sellerApp=document.getElementById('sellerApp');
const SELLER_CATEGORIES=buyCategories;
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
async function sellerApi(path,opt={}){
  const isForm=typeof FormData!=='undefined'&&opt.body instanceof FormData;
  const headers={...(isForm?{}:{'content-type':'application/json'}),...(opt.headers||{})};
  const response=await fetch(path,{credentials:'same-origin',...opt,headers});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Request failed');
  return data;
}
function showNotice(message,type='success'){
  const el=document.getElementById('sellerNotice');if(!el)return;
  el.textContent=message;el.className='seller-notice '+(type==='error'?'is-error':'is-success');el.hidden=false;
}
function showAuth(mode='register',notice=''){
  currentSeller=null;sellerCsrf='';
  sellerApp.innerHTML=`<div class="seller-auth-card seller-auth-card-pro">
    <div class="seller-auth-intro"><div class="eyebrow">SELLER CENTRE · INDIA</div><h2>${mode==='login'?'Welcome back, seller':'Start selling on BuyThing'}</h2><p>${mode==='login'?'Sign in to manage your products and orders.':'Create your seller account in a few simple steps. Your application will be reviewed by our team.'}</p></div>
    <div class="seller-auth-tabs" role="tablist"><button type="button" class="${mode==='register'?'active':''}" data-seller-auth="register">Create account</button><button type="button" class="${mode==='login'?'active':''}" data-seller-auth="login">Seller login</button></div>
    <div class="seller-stepper" id="sellerStepper" ${mode==='register'?'':'hidden'}><div class="seller-step active" data-step-indicator="1"><span>1</span><div><b>Account details</b><small>Email, mobile & password</small></div></div><div class="seller-step" data-step-indicator="2"><span>2</span><div><b>Business details</b><small>Store & business address</small></div></div></div>
    <div id="sellerNotice" class="seller-notice ${notice?'is-success':''}" ${notice?'':'hidden'}>${esc(notice)}</div>
    <form id="sellerRegisterForm" class="seller-form seller-register-wizard" ${mode==='register'?'':'hidden'}>
      <section class="seller-wizard-page" data-wizard-page="1"><div class="seller-section-heading"><span>STEP 1 OF 2</span><h3>Create your login</h3><p>Use an email address and mobile number you can access.</p></div>
        <label>Email address *<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label>
        <label>Mobile number *<input name="phone" type="tel" required inputmode="numeric" pattern="[0-9 +()-]{10,18}" autocomplete="tel" placeholder="10-digit Indian mobile number"></label>
        <div class="seller-form-two"><label>Password *<input name="password" type="password" minlength="10" required autocomplete="new-password" placeholder="At least 10 characters"></label><label>Confirm password *<input name="confirmPassword" type="password" minlength="10" required autocomplete="new-password" placeholder="Re-enter password"></label></div>
        <div class="seller-security-note"><strong>Keep your account safe</strong><span>Use a unique password. Email/mobile OTP verification is not currently enabled on this portal.</span></div>
        <button class="btn seller-submit seller-next" type="button" id="sellerNextStep">Continue to business details →</button>
      </section>
      <section class="seller-wizard-page" data-wizard-page="2" hidden><div class="seller-section-heading"><span>STEP 2 OF 2</span><h3>Tell us about your business</h3><p>These details help our team review your seller application.</p></div>
        <label>Business / store name *<input name="businessName" required maxlength="160" autocomplete="organization" placeholder="e.g. Your Store Name"></label>
        <label>Contact person / owner name *<input name="contactName" required maxlength="120" autocomplete="name" placeholder="Full name"></label>
        <label>GSTIN (optional)<input name="gstin" maxlength="15" autocapitalize="characters" placeholder="15-character GSTIN"></label>
        <label>Business / pickup address <span class="seller-optional">Optional for application</span><textarea name="address" rows="3" maxlength="600" autocomplete="street-address" placeholder="Shop / building, street, area, city, state and PIN code"></textarea></label>
        <div class="seller-review-box"><strong>What happens next?</strong><p>Submit your application. BuyThing admin will review it and approve or decline access. You can sign in after approval. This form does not perform GST, KYC, bank or address verification.</p></div>
        <div class="seller-form-actions"><button type="button" class="mini" id="sellerBackStep">← Back</button><button class="btn seller-submit" type="submit">Submit seller application →</button></div>
      </section>
      <p class="seller-form-note">By applying, you confirm that the details provided are accurate. Never share payment card details or passwords used on other websites.</p>
    </form>
    <form id="sellerLoginForm" class="seller-form" ${mode==='login'?'':'hidden'}><label>Email address *<input name="email" type="email" required autocomplete="email" placeholder="Seller email"></label><label>Password *<input name="password" type="password" required autocomplete="current-password" placeholder="Your password"></label><button type="submit" class="btn seller-submit">Sign in to Seller Centre →</button><p class="seller-form-note">You can sign in after the admin approves your application.</p></form>
  </div>`;
  sellerApp.querySelectorAll('[data-seller-auth]').forEach(button=>button.addEventListener('click',()=>showAuth(button.dataset.sellerAuth)));
  const registerForm=document.getElementById('sellerRegisterForm');
  let wizardStep=1;
  const setWizardStep=step=>{wizardStep=step;registerForm.querySelectorAll('[data-wizard-page]').forEach(page=>page.hidden=Number(page.dataset.wizardPage)!==step);sellerApp.querySelectorAll('[data-step-indicator]').forEach(item=>{const n=Number(item.dataset.stepIndicator);item.classList.toggle('active',n===step);item.classList.toggle('complete',n<step);});const notice=document.getElementById('sellerNotice');if(notice)notice.hidden=true;};
  document.getElementById('sellerNextStep').addEventListener('click',()=>{const page=registerForm.querySelector('[data-wizard-page="1"]');const required=[...page.querySelectorAll('input[required]')];for(const input of required){if(!input.reportValidity())return;}const form=new FormData(registerForm);if(String(form.get('password')||'')!==String(form.get('confirmPassword')||'')){showNotice('Passwords do not match.','error');return;}if(String(form.get('password')||'').length<10){showNotice('Password must be at least 10 characters.','error');return;}setWizardStep(2);});
  document.getElementById('sellerBackStep').addEventListener('click',()=>setWizardStep(1));
  registerForm.addEventListener('submit',async event=>{
    event.preventDefault();if(wizardStep!==2)return;const form=new FormData(registerForm);const password=String(form.get('password')||'');
    if(password!==String(form.get('confirmPassword')||'')){showNotice('Passwords do not match.','error');setWizardStep(1);return;}
    const submit=registerForm.querySelector('button[type="submit"]');submit.disabled=true;submit.textContent='Submitting application…';
    try{
      const result=await sellerApi('/api/seller/register',{method:'POST',body:JSON.stringify({businessName:form.get('businessName'),contactName:form.get('contactName'),email:form.get('email'),phone:form.get('phone'),gstin:form.get('gstin'),address:form.get('address'),password})});
      showAuth('login',result.message||'Application submitted. Please wait for admin approval before signing in.');
    }catch(error){showNotice(error.message,'error');}
    finally{const active=document.getElementById('sellerRegisterForm');const button=active?.querySelector('button[type="submit"]');if(button){button.disabled=false;button.textContent='Submit seller application →';}}
  });
  const loginForm=document.getElementById('sellerLoginForm');
  loginForm.addEventListener('submit',async event=>{
    event.preventDefault();const form=new FormData(loginForm);const submit=loginForm.querySelector('button[type="submit"]');submit.disabled=true;submit.textContent='Signing in…';
    try{const result=await sellerApi('/api/seller/login',{method:'POST',body:JSON.stringify({email:form.get('email'),password:form.get('password')})});sellerCsrf=result.csrf;await loadSellerDashboard();}
    catch(error){showNotice(error.message,'error');}
    finally{const active=document.getElementById('sellerLoginForm');const button=active?.querySelector('button[type="submit"]');if(button){button.disabled=false;button.textContent='Sign in to Seller Centre →';}}
  });
}
function renderDashboardShell(){
  sellerApp.innerHTML=`<div class="seller-dashboard-head"><div><div class="eyebrow">SELLER DASHBOARD</div><h2>${esc(currentSeller?.business_name||'Your store')}</h2><p>Signed in as ${esc(currentSeller?.email||'')}</p></div><button type="button" class="mini" data-seller-action="logout">Logout</button></div><div class="seller-dashboard-tabs"><button type="button" data-seller-tab="overview" class="${currentSellerView==='overview'?'active':''}">Overview</button><button type="button" data-seller-tab="products" class="${currentSellerView==='products'?'active':''}">My products</button><button type="button" data-seller-tab="orders" class="${currentSellerView==='orders'?'active':''}">My orders</button><button type="button" data-seller-tab="payouts" class="${currentSellerView==='payouts'?'active':''}">Payouts</button><button type="button" data-seller-tab="profile" class="${currentSellerView==='profile'?'active':''}">Business profile · ${currentSeller.gstin?'Update GST Number':'Add GST Number'}</button></div><div id="sellerNotice" class="seller-notice" hidden></div><div id="sellerPanel"><div class="panel">Loading…</div></div>`;
  sellerApp.querySelectorAll('[data-seller-tab]').forEach(button=>button.addEventListener('click',()=>{currentSellerView=button.dataset.sellerTab;renderDashboardShell();loadSellerView().catch(showLoadError);}));
  sellerApp.querySelector('[data-seller-action="logout"]').addEventListener('click',logoutSeller);
}
async function loadSellerDashboard(){
  const session=await sellerApi('/api/seller/session');
  if(!session.authenticated){showAuth('register');return;}
  currentSeller=session.seller;sellerCsrf=session.csrf;currentSellerView='overview';renderDashboardShell();await loadSellerView();
}
async function loadSellerView(){if(currentSellerView==='overview')return loadOverview();if(currentSellerView==='products')return loadProducts();if(currentSellerView==='orders')return loadOrders();if(currentSellerView==='payouts')return loadPayouts().then(loadPayoutDetails);if(currentSellerView==='payouts')return loadPayouts();return loadProfile();}
async function loadOverview(){
  const panel=document.getElementById('sellerPanel');if(!panel)return;
  panel.innerHTML='<div class="panel">Loading your seller overview…</div>';
  const [productsResult,ordersResult]=await Promise.all([sellerApi('/api/seller/products'),sellerApi('/api/seller/orders')]);
  productCache=productsResult.products||[];orderCache=ordersResult.orders||[];sellerCsrf=productsResult.csrf||ordersResult.csrf||sellerCsrf;
  const approved=productCache.filter(p=>p.approval_status==='approved'&&p.active).length;
  const pending=productCache.filter(p=>p.approval_status==='pending').length;
  const rejected=productCache.filter(p=>p.approval_status==='rejected').length;
  const units=productCache.reduce((n,p)=>n+Math.max(0,Number(p.stock)||0),0);
  const needsAction=orderCache.filter(o=>['New','Accepted','Packed'].includes(o.seller_status||'New')&&!['Cancelled','Returned'].includes(o.order_status)).length;
  const recent=orderCache.slice(0,5);
  panel.innerHTML=`<div class="seller-stats-grid">
    <article class="seller-stat-card"><span>My products</span><strong>${productCache.length}</strong><small>${approved} approved and live</small></article>
    <article class="seller-stat-card"><span>Awaiting review</span><strong>${pending}</strong><small>${rejected} need changes / rejected</small></article>
    <article class="seller-stat-card"><span>Seller order items</span><strong>${orderCache.length}</strong><small>${needsAction} need fulfilment updates</small></article>
    <article class="seller-stat-card"><span>Available units</span><strong>${units.toLocaleString('en-IN')}</strong><small>Across your product catalogue</small></article>
  </div>
  <div class="seller-overview-grid"><section class="seller-overview-panel"><div class="seller-panel-title"><div><h3>Recent orders</h3><p>Latest order items assigned to your store.</p></div><button type="button" class="mini" data-overview-go="orders">View all</button></div>
  ${recent.length?`<div class="seller-recent-list">${recent.map(o=>`<div class="seller-recent-row"><div><strong>${esc(o.name_snapshot||'Product')}</strong><small>${esc(o.order_id)} · Qty ${Number(o.qty)||0}</small></div><span class="seller-status status-${esc(String(o.seller_status||'New').toLowerCase())}">${esc(o.seller_status||'New')}</span></div>`).join('')}</div>`:'<div class="seller-empty"><h3>No orders yet</h3><p>Orders for your approved products will appear here.</p></div>'}</section>
  <section class="seller-overview-panel"><div class="seller-panel-title"><div><h3>Quick actions</h3><p>Manage your seller catalogue and fulfilment.</p></div></div><div class="seller-quick-actions"><button type="button" class="btn" data-overview-go="products">Manage products</button><button type="button" class="mini" data-overview-go="orders">Update orders</button><button type="button" class="mini" data-overview-go="profile">View account details</button></div><p class="seller-help">Product edits are sent for admin review before the updated listing is published. See Payouts for commission, balances and payment history.</p></section></div>`;
  panel.querySelectorAll('[data-overview-go]').forEach(button=>button.addEventListener('click',()=>{currentSellerView=button.dataset.overviewGo;renderDashboardShell();loadSellerView().catch(showLoadError);}));
}
function showLoadError(error){const panel=document.getElementById('sellerPanel');if(panel)panel.innerHTML=`<div class="seller-notice is-error">${esc(error.message||'Could not load this section.')}</div>`;}
async function loadProducts(){
  const result=await sellerApi('/api/seller/products');sellerCsrf=result.csrf||sellerCsrf;productCache=result.products||[];
  const panel=document.getElementById('sellerPanel');if(!panel)return;
  panel.innerHTML=`<div class="seller-panel-title"><div><h3>My products</h3><p>Add products for admin review. Unapproved products do not appear in the public store.</p></div><button type="button" class="btn" data-seller-action="add-product">+ Add product</button></div>
  <div class="seller-list-filters"><label>Search products<input type="search" id="sellerProductSearch" placeholder="Product name or category"></label><label>Approval status<select id="sellerProductStatus"><option value="all">All statuses</option><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label><label>Stock<select id="sellerProductStock"><option value="all">All stock</option><option value="available">In stock</option><option value="low">Low stock (1–5)</option><option value="out">Out of stock</option></select></label></div>
  <div id="sellerProductResults"></div>`;
  const results=panel.querySelector('#sellerProductResults');
  const draw=()=>{const q=panel.querySelector('#sellerProductSearch').value.trim().toLowerCase();const status=panel.querySelector('#sellerProductStatus').value;const stock=panel.querySelector('#sellerProductStock').value;
    const filtered=productCache.filter(p=>{const hay=`${p.product_code} ${p.name||''} ${p.category||''}`.toLowerCase();const st=p.approval_status||'approved';const qty=Number(p.stock)||0;return (!q||hay.includes(q))&&(status==='all'||st===status)&&(stock==='all'||(stock==='available'&&qty>5)||(stock==='low'&&qty>0&&qty<=5)||(stock==='out'&&qty===0));});
    results.innerHTML=filtered.length?`<div class="seller-products-grid">${filtered.map(product=>{const image=validSellerImage(product.image_url);return `<article class="seller-product-card"><div class="seller-product-image">${image?`<img src="${esc(image)}" alt="${esc(product.name)}" loading="lazy">`:'<span>No image yet</span>'}</div><div class="seller-product-info"><div class="seller-card-top"><span class="seller-status status-${esc(product.approval_status||'approved')}">${esc(product.approval_status||'approved')}</span><span class="muted">Stock: ${Number(product.stock)||0}</span></div><h4>${esc(product.name)}</h4><small>${esc(product.product_code)}</small><div class="muted">${esc(product.category)}</div><div class="prices"><span class="price">${money(product.price)}</span><span class="mrp">${money(product.mrp)}</span></div>${product.approval_note?`<p class="seller-review-note">Admin note: ${esc(product.approval_note)}</p>`:''}<button class="mini" data-count="${Number(product.id)}">Update stock</button> <button class="mini seller-edit-button" data-seller-action="edit-product" data-product-id="${Number(product.id)}">Edit product</button></div></article>`;}).join('')}</div>`:'<div class="seller-empty"><h3>No matching products</h3><p>Try changing your search or filters, or add a new product.</p></div>';
    results.querySelectorAll('[data-count]').forEach(btn=>btn.onclick=async()=>{
      const p=productCache.find(x=>x.id==btn.dataset.count);
      const next=prompt('Available units for '+p.name,p.stock);
      if(next===null||!next.trim())return;
      try{await sellerApi('/api/seller/stock/'+p.id,{method:'PATCH',headers:{'X-CSRF-Token':sellerCsrf},body:JSON.stringify({previous:p.stock,stock:Number(next)})});await loadProducts()}catch(e){alert(e.message)}
    });
    results.querySelectorAll('[data-seller-action="edit-product"]').forEach(button=>button.addEventListener('click',()=>renderProductForm(productCache.find(p=>Number(p.id)===Number(button.dataset.productId)))));
  };
  panel.querySelector('#sellerProductSearch').addEventListener('input',draw);panel.querySelector('#sellerProductStatus').addEventListener('change',draw);panel.querySelector('#sellerProductStock').addEventListener('change',draw);panel.querySelector('[data-seller-action="add-product"]').addEventListener('click',()=>renderProductForm());draw();
}
function validSellerImage(value){try{const url=new URL(String(value||''),location.origin);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch{return '';}}
function renderProductForm(product=null){
  const panel=document.getElementById('sellerPanel');if(!panel)return;
  const specObj=(product?.specifications&&typeof product.specifications==='object'&&!Array.isArray(product.specifications))?product.specifications:{};
  const existingBenefits=Array.isArray(specObj.benefits)?specObj.benefits.join('\n'):String(specObj.benefits||'');
  const existingBox=Array.isArray(specObj.whats_in_box)?specObj.whats_in_box.join('\n'):String(specObj.whats_in_box||'');

  panel.innerHTML=`<div class="seller-panel-title"><div><h3>${product?'Edit product':'Add a product'}</h3><p>${product?'Saving changes sends the listing back to admin review.':'New listings stay hidden from customers until approved.'}</p></div><button type="button" class="mini" id="sellerCancelEdit">← Back to products</button></div><form id="sellerProductForm" class="seller-form seller-product-form">
    <div class="code">Product code <strong id="codePreview"></strong></div><label>Brand<input name="brand" list="brands" value="${esc(specObj.Brand||'')}"></label><label>Product name *<input name="name" required maxlength="160" value="${esc(product?.name||'')}" placeholder="e.g. Classic Gold Watch"></label>
    <div class="seller-form-two"><label>Category *<select name="category" required>${SELLER_CATEGORIES.map(category=>`<option value="${esc(category)}" ${product?.category===category?'selected':''}>${esc(category)}</option>`).join('')}</select></label><label>Available stock *<input name="stock" type="number" min="0" max="1000000" step="1" required value="${Number(product?.stock||0)}"></label></div>
    <div class="seller-form-two"><label>Selling price (₹) *<input name="price" type="number" min="1" step="1" required value="${Number(product?.price||'')}" placeholder="799"></label><label>MRP (₹) *<input name="mrp" type="number" min="1" step="1" required value="${Number(product?.mrp||'')}" placeholder="1199"></label></div>
    <div class="seller-form-two"><label>SKU Code (optional)<input name="sku" maxlength="60" value="${esc(specObj.sku||'')}" placeholder="e.g. BT-WT-001"></label><label>GST %<select name="gst_percent">${[0,5,12,18,28].map(g=>`<option value="${g}" ${Number(specObj.gst_percent??18)===g?'selected':''}>${g}% GST</option>`).join('')}</select></label></div>
    <label>Product description<textarea name="description" rows="4" maxlength="5000" placeholder="Describe the product clearly">${esc(product?.description||'')}</textarea></label>
    <label>Key Benefits / Fayde (one per line, optional)<textarea name="benefits" rows="3" placeholder="Long battery life&#10;1 year warranty&#10;Fast charging supported">${esc(existingBenefits)}</textarea><small class="seller-help">Shown automatically in the Smart Product Guide on the product page.</small></label>
    <label>What's in the Box (one item per line, optional)<textarea name="whats_in_box" rows="2" placeholder="1 × Product&#10;1 × Charging cable&#10;1 × User manual">${esc(existingBox)}</textarea></label>
    <div id="extraCats"><strong>Additional categories</strong><select aria-label="Additional categories"></select><div></div></div>
    <section id="categoryParams"><h3>Product parameters</h3><small>Leave unused fields blank.</small><div class="values"></div><button class="mini add-field" type="button">+ Add parameter</button></section>
    <label>Product image ${product?'(optional when editing)':'*'}<input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" ${product?'':'required'}><small class="seller-help">JPG, PNG, WebP or GIF · Maximum 5 MB.</small></label>
    ${product?.image_url?`<div class="seller-current-image"><span>Current image</span><img src="${esc(product.image_url)}" alt="Current product image"></div>`:''}
    <div class="seller-form-actions"><button type="submit" class="btn">${product?'Save changes for review':'Submit product for review →'}</button><button type="button" class="mini" id="sellerCancelEditBottom">Cancel</button></div><div id="sellerFormError" class="seller-notice" hidden></div>
  </form>`;
  buyPicker(panel.querySelector('[name="category"]'),panel.querySelector('[name="brand"]'));
  const primary=panel.querySelector('[name="category"]');
  if(!product)primary.value='Mobiles';
  primary.dispatchEvent(new Event('change'));
  codePreview(primary,panel.querySelector('#codePreview'),product?.product_code);
  brandPicker(panel.querySelector('[name="brand"]'),productCache,primary);
  const assignments=extraCategories(panel.querySelector('#extraCats'),primary,specObj.assigned_categories||[]);
  const parameters=fieldEditor(panel.querySelector('#categoryParams'),primary,specObj.parameters);
  const goBack=()=>loadProducts().catch(showLoadError);document.getElementById('sellerCancelEdit').addEventListener('click',goBack);document.getElementById('sellerCancelEditBottom').addEventListener('click',goBack);
  document.getElementById('sellerProductForm').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget;const formData=new FormData(form);const specifications={...specObj};
    const benefits=String(formData.get('benefits')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const whatsInBox=String(formData.get('whats_in_box')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    specifications.benefits=benefits;
    specifications.whats_in_box=whatsInBox;
    const sku=String(formData.get('sku')||'').trim();if(sku)specifications.sku=sku;
    specifications.assigned_categories=assignments();
    specifications.parameters=parameters();
    specifications.Brand=String(formData.get('brand')).trim();
    specifications.gst_percent=Number(formData.get('gst_percent')||18);
    const payload={name:formData.get('name'),category:formData.get('category'),stock:Number(formData.get('stock')),price:Number(formData.get('price')),mrp:Number(formData.get('mrp')),description:formData.get('description'),specifications};
    const submit=form.querySelector('button[type="submit"]');submit.disabled=true;submit.textContent='Saving…';
    try{
      let result;if(product)result=await sellerApi('/api/seller/products/'+Number(product.id),{method:'PUT',headers:{'X-CSRF-Token':sellerCsrf},body:JSON.stringify(payload)});else result=await sellerApi('/api/seller/products',{method:'POST',headers:{'X-CSRF-Token':sellerCsrf},body:JSON.stringify(payload)});
      const productId=Number(result.id||product?.id);const file=formData.get('image');
      if(file instanceof File&&file.size){const upload=new FormData();upload.append('file',file);upload.append('alt',payload.name);await sellerApi(`/api/seller/products/${productId}/image`,{method:'POST',headers:{'X-CSRF-Token':sellerCsrf},body:upload});}
      await loadProducts();showNotice(result.message||'Product submitted for admin review.');
    }catch(error){const errorEl=form.querySelector('#sellerFormError');if(errorEl){errorEl.textContent=error.message||'Could not save product.';errorEl.className='seller-notice is-error';errorEl.hidden=false;}}
    finally{const current=form.querySelector('button[type="submit"]');if(current){current.disabled=false;current.textContent=product?'Save changes for review':'Submit product for review →';}}
  });
}
function printShippingLabel(order){
  const carrier=order.shipment_carrier||'Shiprocket';
  const awb=order.seller_tracking_number||'PENDING-AWB';
  const addr=[order.address,order.area,order.landmark,order.city,order.state,order.pincode].filter(Boolean).join(', ');
  const total=Number(order.price_snapshot)*Number(order.qty);
  const win=window.open('','_blank','width=620,height=720');
  if(!win){alert('Please allow popups to print the GST shipping label.');return;}
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Shipping Label ${esc(order.order_id)}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#121212;max-width:460px;margin:auto;border:2px solid #121212}.row{display:flex;justify-content:space-between;border-bottom:1px solid #121212;padding:8px 0}.barcode{font-family:monospace;font-size:20px;font-weight:700;letter-spacing:3px;text-align:center;border:1px dashed #121212;padding:12px;margin:12px 0}.btn{width:100%;padding:10px;background:#121212;color:#fff;border:0;cursor:pointer;margin-top:14px}@media print{.btn{display:none}}</style></head><body><div class="row"><strong>BuyThing</strong><span>${esc(carrier.toUpperCase())}</span></div><div class="barcode">${esc(awb)}</div><div class="row"><span><strong>Order:</strong> ${esc(order.order_id)}</span><span><strong>${esc(String(order.payment_method||'').toUpperCase())}</strong></span></div><div style="padding:10px 0;border-bottom:1px solid #121212"><strong>SHIP TO:</strong><br>${esc(order.customer_name)}<br>${esc(addr)}<br>Ph: ${esc(order.phone)}</div><div style="padding:10px 0;border-bottom:1px solid #121212"><strong>ITEM:</strong> ${esc(order.name_snapshot)} × ${Number(order.qty)}<br><strong>VALUE (incl. GST):</strong> ${money(total)}</div><div style="padding:10px 0;font-size:12px"><strong>SOLD BY:</strong> ${esc(currentSeller?.business_name||'BuyThing Seller')}<br>GSTIN: ${esc(currentSeller?.gstin||'Applied / Unregistered')}<br>${esc(currentSeller?.address||'')}</div><button class="btn" onclick="window.print()">Print Shipping Label</button></body></html>`);
  win.document.close();
}
async function loadOrders(){
  const result=await sellerApi('/api/seller/orders');sellerCsrf=result.csrf||sellerCsrf;orderCache=result.orders||[];
  const panel=document.getElementById('sellerPanel');if(!panel)return;
  panel.innerHTML=`<div class="seller-panel-title"><div><h3>Shiprocket &amp; Delhivery Order Fulfilment</h3><p>Select courier partner, generate AWB tracking number, print GST shipping labels, and update live milestones.</p></div></div><div class="seller-list-filters"><label>Search orders<input type="search" id="sellerOrderSearch" placeholder="Order ID, AWB, product or customer"></label><label>Fulfilment status<select id="sellerOrderStatus"><option value="all">All statuses</option>${['New','Accepted','Packed','Shipped','In Transit','Out for Delivery','Delivered'].map(x=>`<option value="${x}">${x}</option>`).join('')}</select></label></div><div id="sellerOrderResults"></div>`;
  const results=panel.querySelector('#sellerOrderResults');
  const draw=()=>{
    const q=panel.querySelector('#sellerOrderSearch').value.trim().toLowerCase();
    const status=panel.querySelector('#sellerOrderStatus').value;
    const filtered=orderCache.filter(o=>`${o.order_id||''} ${o.seller_tracking_number||''} ${o.name_snapshot||''} ${o.customer_name||''} ${o.phone||''}`.toLowerCase().includes(q)&&(status==='all'||(o.seller_status||'New')===status));
    results.innerHTML=filtered.length?`<div class="seller-order-list">${filtered.map(order=>{
      const disabled=['Cancelled','Returned'].includes(order.order_status)?'disabled':'';
      return `<article class="seller-order-card">
        <div class="seller-card-top"><div><strong>${esc(order.order_id)}</strong> <span class="muted">${order.created_at?new Date(order.created_at).toLocaleString('en-IN'):''}</span></div><span class="seller-status status-${esc(String(order.seller_status||'New').toLowerCase().replace(/\s+/g,'-'))}">${esc(order.seller_status||'New')}</span></div>
        <h4 style="margin:6px 0">${esc(order.name_snapshot)} × ${Number(order.qty)} — ${money(Number(order.price_snapshot)*Number(order.qty))}</h4>
        <div class="muted" style="font-size:12.5px"><strong>${esc(order.customer_name)}</strong> · ${esc(order.phone)}<br>${esc([order.address,order.area,order.city,order.state,order.pincode].filter(Boolean).join(', '))}</div>
        <div class="seller-order-actions">
          <label>Courier Partner<select data-order-carrier="${Number(order.item_id)}" ${disabled}><option value="Shiprocket" ${(order.shipment_carrier||'Shiprocket')==='Shiprocket'?'selected':''}>Shiprocket</option><option value="Delhivery" ${order.shipment_carrier==='Delhivery'?'selected':''}>Delhivery</option></select></label>
          <label>AWB Tracking Number<input data-order-tracking="${Number(order.item_id)}" value="${esc(order.seller_tracking_number||'')}" placeholder="e.g. SR123456789IN" ${disabled}></label>
          <label>Live Status<select data-order-status="${Number(order.item_id)}" ${disabled}>${['Packed','Shipped','In Transit','Out for Delivery','Delivered'].map(st=>`<option value="${st}" ${(order.seller_status||'Packed')===st?'selected':''}>${st}</option>`).join('')}</select></label>
          <button type="button" class="btn btn-outline btn-sm" data-gen-awb="${Number(order.item_id)}" ${disabled}>Generate AWB</button>
          <button type="button" class="btn btn-sm" data-order-save="${Number(order.item_id)}" ${disabled}>Save &amp; Sync</button>
          <button type="button" class="btn btn-ghost btn-sm" data-print-label="${Number(order.item_id)}">Print GST Label</button>
        </div>
        ${order.shipment_tracking_url?`<div style="margin-top:8px;font-size:12px"><a href="${esc(order.shipment_tracking_url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:600">Open Live ${esc(order.shipment_carrier||'Courier')} Tracking</a></div>`:''}
      </article>`;
    }).join('')}</div>`:'<div class="panel muted">No matching orders found.</div>';

    results.querySelectorAll('[data-gen-awb]').forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.genAwb;
      const carrier=results.querySelector(`[data-order-carrier="${id}"]`)?.value||'Shiprocket';
      const prefix=carrier==='Delhivery'?'DLV':'SRK';
      const code=`${prefix}${Date.now().toString().slice(-7)}${Math.floor(10+Math.random()*89)}`;
      const input=results.querySelector(`[data-order-tracking="${id}"]`);
      if(input)input.value=code;
    });
    results.querySelectorAll('[data-print-label]').forEach(btn=>btn.onclick=()=>{
      const order=orderCache.find(o=>Number(o.item_id)===Number(btn.dataset.printLabel));
      if(order)printShippingLabel(order);
    });
    results.querySelectorAll('[data-order-save]').forEach(button=>button.addEventListener('click',async()=>{
      const id=Number(button.dataset.orderSave);
      const status=results.querySelector(`[data-order-status="${id}"]`)?.value||'Packed';
      const carrier=results.querySelector(`[data-order-carrier="${id}"]`)?.value||'Shiprocket';
      const trackingNumber=results.querySelector(`[data-order-tracking="${id}"]`)?.value||'';
      button.disabled=true;
      try{await sellerApi(`/api/seller/orders/${id}`,{method:'PATCH',headers:{'X-CSRF-Token':sellerCsrf},body:JSON.stringify({status,carrier,trackingNumber})});await loadOrders();showNotice(`Updated via ${carrier} (${status}).`);}
      catch(error){showNotice(error.message,'error');button.disabled=false;}
    }));
  };
  panel.querySelector('#sellerOrderSearch').addEventListener('input',draw);
  panel.querySelector('#sellerOrderStatus').addEventListener('change',draw);
  draw();
}
async function loadPayoutDetails(){
  const panel=document.getElementById('sellerPanel');const r=await sellerApi('/api/seller/details');const d=r.details||{};
  const box=document.createElement('form');box.className='panel';box.style.cssText='display:grid;gap:8px;margin-top:16px';
  box.innerHTML='<h3>Where we pay you</h3><p>Add a bank account, a UPI ID, or both.</p>'+[['account_name','Account holder name'],['account_number','Account number'],['ifsc','IFSC'],['upi','UPI ID']].map(([k,l])=>`<label>${l}<input class="form-control" name="${k}" value="${esc(d[k]||'')}"></label>`).join('')+'<button class="btn" type="submit">Save payment details</button><p role="status"></p>';
  box.onsubmit=async e=>{e.preventDefault();const msg=box.querySelector('[role=status]');try{await sellerApi('/api/seller/details',{method:'PUT',headers:{'X-CSRF-Token':r.csrf},body:JSON.stringify(Object.fromEntries(new FormData(box)))});msg.textContent='Payment details saved.';}catch(err){msg.textContent=err.message;}};
  panel.appendChild(box);
}
async function loadPayouts(){
  const panel=document.getElementById('sellerPanel');if(!panel)return;
  panel.innerHTML='<div class="panel">Loading payouts &amp; commission summary…</div>';
  const r=await sellerApi('/api/seller/payouts');const s=r.summary||{};const list=r.payouts||[];
  panel.innerHTML=`
    <div class="seller-panel-title"><div><h3>Commission &amp; Payouts</h3><p>Platform commission rate: <strong>${Number(s.commissionRate||0)}%</strong></p></div></div>
    <div class="seller-stats-grid" style="margin-bottom:16px">
      <article class="seller-stat"><span>Gross Sales</span><strong>${money(s.grossSales||0)}</strong></article>
      <article class="seller-stat"><span>Commission (${Number(s.commissionRate||0)}%)</span><strong>${money(s.commissionAmount||0)}</strong></article>
      <article class="seller-stat"><span>Paid to You</span><strong>${money(s.paidTotal||0)}</strong></article>
      <article class="seller-stat"><span>Available Balance</span><strong>${money(s.availableBalance||0)}</strong></article>
    </div>
    <div class="panel">
      <h4>Payout History</h4>
      ${list.length?`<div class="table-wrap"><table class="admin-table"><thead><tr><th>Date</th><th>Gross</th><th>Commission</th><th>Net Payout</th><th>Status</th><th>Reference</th></tr></thead><tbody>${list.map(p=>`<tr><td>${esc(new Date(p.created_at).toLocaleDateString('en-IN'))}</td><td>${money(p.gross_amount)}</td><td>${money(p.commission_amount)} (${Number(p.commission_rate)}%)</td><td><strong>${money(p.net_amount)}</strong></td><td><span class="seller-status status-${esc(p.status)}">${esc(p.status)}</span></td><td>${esc(p.reference_id||'—')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">No payouts recorded yet.</p>'}
    </div>`;
}
function loadProfile(){
  const panel=document.getElementById('sellerPanel');if(!panel)return;
  panel.innerHTML=`
    <div class="data-card">
      <div class="eyebrow">Merchant Verification</div>
      <h3 style="font-size:24px;margin-bottom:14px">KYC &amp; GSTIN Profile</h3>
      <form id="sellerProfileForm" class="seller-form">
        <div class="seller-form-two">
          <label>Business Name *<input name="business_name" required value="${esc(currentSeller.business_name||'')}"></label>
          <label>Contact Person *<input name="contact_name" required value="${esc(currentSeller.contact_name||'')}"></label>
        </div>
        <div class="seller-form-two">
          <label>Registered Email<input disabled value="${esc(currentSeller.email||'')}"></label>
          <label>10-Digit Mobile *<input name="phone" required pattern="[0-9]{10}" value="${esc(currentSeller.phone||'')}"></label>
        </div>
        <label>${currentSeller.gstin?'Update GST Number':'Add GST Number'} (optional)<input name="gstin" pattern="[a-zA-Z0-9]{15}" maxlength="15"  value="${esc(currentSeller.gstin||'')}" placeholder="e.g. 27AABCU9603R1ZM" style="text-transform:uppercase"></label>
        <label>Registered Warehouse / Business Address<textarea name="address" rows="3">${esc(currentSeller.address||'')}</textarea></label>
        <div><button type="submit" class="btn">Save KYC &amp; GSTIN Details</button></div>
      </form>
    </div>`;
  document.getElementById('sellerProfileForm')?.addEventListener('submit',async e=>{
    e.preventDefault();
    try{
      const r=await sellerApi('/api/seller/profile',{method:'PATCH',headers:{'X-CSRF-Token':sellerCsrf},body:JSON.stringify(Object.fromEntries(new FormData(e.target).entries()))});
      currentSeller=r.seller;renderDashboardShell();loadProfile();showNotice('Seller KYC & GSTIN profile updated successfully.');
    }catch(err){showNotice(err.message,'error');}
  });
}
async function logoutSeller(){try{await sellerApi('/api/seller/logout',{method:'POST'});}finally{showAuth('login','You have been logged out.');}}
(async function initSeller(){try{const session=await sellerApi('/api/seller/session');if(session.authenticated){currentSeller=session.seller;sellerCsrf=session.csrf;currentSellerView='overview';renderDashboardShell();await loadSellerView();}else showAuth('register');}catch(error){sellerApp.innerHTML=`<div class="seller-notice is-error">Seller Centre could not connect to the server: ${esc(error.message)}. Confirm the marketplace database migration is deployed, then refresh.</div>`;}})();
