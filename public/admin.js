let csrf='';
async function api(path,opt={}){const r=await fetch(path,{credentials:'same-origin',headers:{'content-type':'application/json',...(opt.headers||{})},...opt});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Request failed');return d}
const rupee=n=>'₹'+(Number.isFinite(Number(n))?Number(n):0).toLocaleString('en-IN');
const escapeHtml=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;');
const safeImageUrl=value=>{const raw=String(value||'').trim();if(!raw)return '';try{const u=new URL(raw,location.origin);return ['https:','http:'].includes(u.protocol)&&(u.origin===location.origin||/^https?:$/.test(u.protocol))?u.href:''}catch{return ''}};
const adminDate=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'—':d.toLocaleString('en-IN')};
const adminPanel=()=>document.getElementById('panel');
const showAdminError=(error)=>{const target=adminPanel();if(target)target.insertAdjacentHTML('afterbegin',`<div class="notice-box" role="alert">${escapeHtml(error?.message||'Something went wrong. Please try again.')}</div>`)};
const ADMIN_STORE_CATEGORIES=buyCategories;
const root=document.getElementById('adminRoot');function login(){root.innerHTML=`<div class="data-card" style="max-width:460px;margin:48px auto"><div class="eyebrow">Restricted Access</div><h1 style="font-size:32px;margin-bottom:6px">BuyThing Backoffice</h1><p class="muted" style="margin:0 0 18px">Sign in to manage products, sellers and orders.</p><form id="login" class="form-grid"><input id="u" class="form-control full" required placeholder="Username"><input id="p" class="form-control full" required type="password" placeholder="Password"><button class="btn full">Sign in</button></form><div id="msg" class="muted" style="margin-top:10px"></div></div>`;document.getElementById('login').onsubmit=async e=>{e.preventDefault();try{const r=await api('/api/admin/login',{method:'POST',body:JSON.stringify({username:document.getElementById('u').value,password:document.getElementById('p').value})});csrf=r.csrf;home()}catch(err){document.getElementById('msg').textContent=err.message}}}async function boot(){try{const s=await api('/api/admin/session');if(!s.authenticated)return login();csrf=s.csrf;home()}catch{login()}}let stockTimer;
async function updateStockNotice(){
 const badge=root.querySelector('#stockNotice');
 if(!badge)return;
 try{
  const {low,out}=await api('/api/admin/stock-count');
  badge.textContent=low||out?out+' out of stock · '+low+' running low':'Stock healthy';
 }catch{badge.textContent='Check stock'}
}
function home(){root.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap"><div><div class="eyebrow">Catalogue & operations</div><h1 style="font-size:34px">BuyThing Backoffice</h1></div><button class="mini" id="stockNotice" aria-live="polite">Check stock</button><button class="btn btn-outline btn-sm" data-admin-logout>Logout</button></div><div class="portal-tabs"><button class="portal-tab" data-admin-view="dashboard">GMV Overview</button><button class="portal-tab" data-admin-view="products">Products</button><button class="portal-tab" data-admin-view="orders">Orders</button><button class="portal-tab" data-admin-view="payments">Payment Logs</button><button class="portal-tab" data-admin-view="returns">Returns</button><button class="portal-tab" data-admin-view="fields">Product Parameters</button><button class="portal-tab" data-admin-view="categories">Master Categories</button><button class="portal-tab" data-admin-view="banners">Banner CMS</button><button class="portal-tab" data-admin-view="coupons">Coupons</button><button class="portal-tab" data-admin-view="customers">Customers</button><button class="portal-tab" data-admin-view="sellers">Seller KYC</button><button class="portal-tab" data-admin-view="seller-products">Seller Products</button><button class="portal-tab" data-admin-view="payouts">Seller Payouts</button><button class="portal-tab" data-admin-view="launch">Launch checks</button><button class="portal-tab" data-admin-view="settings">Settings</button></div><div id="panel"></div>`;root.querySelectorAll("[data-admin-view]").forEach(button=>button.addEventListener("click",()=>{root.querySelectorAll('[data-admin-view]').forEach(b=>b.classList.toggle('active',b===button));const view=button.dataset.adminView;
if(location.hash!=='#'+view)history.pushState(null,'','#'+view);({dashboard,launch,products,orders,payments:paymentsAdmin,returns:returnsAdmin,fields:manageFields,categories:categoriesAdmin,banners:bannersAdmin,coupons,customers,sellers:sellersAdmin,"seller-products":sellerProductsAdmin,payouts:payoutsAdmin,settings}[view]||dashboard)()}));root.querySelector('[data-admin-view="products"]')?.classList.add('active');root.querySelector("[data-admin-logout]").addEventListener("click",logout);
window.onpopstate=()=>{const match=location.hash.match(/^#parameters-(\d+)$/);if(match)return manageProductCategories(+match[1]);const tabs=[...root.querySelectorAll('[data-admin-view]')];(tabs.find(t=>t.dataset.adminView===(location.hash.slice(1)||'products'))||tabs[1])?.click()};
root.querySelector('#stockNotice').onclick=()=>{root.querySelector('[data-admin-view="dashboard"]').click();};
clearInterval(stockTimer);stockTimer=setInterval(updateStockNotice,60000);updateStockNotice();
window.onpopstate()}
async function dashboard(){
 const panel=adminPanel();
 panel.innerHTML='<div id="gmv">Loading sales…</div>';
 const host=panel.firstChild;
 try{
  const data=await api('/api/admin/dashboard');csrf=data.csrf;
  const {daily,recent,alerts}=data;
  const soldOut=alerts.filter(p=>p.stock<=0).length;
  const now=new Date(Date.now()+19800000).toISOString().slice(0,10);
  const years=[...new Set([now.slice(0,4),...daily.map(d=>d.day.slice(0,4))])].sort().reverse();
  const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const e=escapeHtml;
  host.innerHTML=`<header><div><h2>GMV Overview</h2><small>All times in India · Updated ${new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})}</small></div>
  <button class="mini" id="bell">Stock alerts (${alerts.length})</button><button class="mini" id="reload">Refresh</button></header>
  <section class="metrics"><article>Gross merchandise value<b id="total"></b></article><article>Eligible orders<b id="volume"></b></article><article>Average order value<b id="average"></b></article><article>Active products<b>${data.products}</b></article></section>
  <article><header><h3>Sales trend</h3><select aria-label="Period" id="period"><option>Monthly</option><option>Yearly</option></select>
  <select aria-label="Year" id="year">${years.map(y=>`<option>${e(y)}</option>`).join('')}</select><select id="month" aria-label="Month">${months.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('')}</select></header>
  <p id="readout" aria-live="polite"></p><div class="plot"><div class="axis"></div><div class="bars"></div></div>
  <small>Includes COD and captured payments. Cancelled and returned orders are excluded.</small></article>
  <section class="feed"><article><header><h3>Recent orders</h3><button class="mini" id="allOrders">View all</button></header>
  ${recent.map(o=>`<div class="entry"><div>${e(o.customer_name)}<small>${e(o.id)} · ${e(o.day)}</small></div><small>${e(o.status)}</small><strong>${rupee(o.total)}</strong></div>`).join('')||'No orders yet.'}</article>
  <article id="attention" tabindex="-1"><header><h3>Inventory attention</h3><small>${soldOut} out · ${alerts.length-soldOut} low</small></header>
  <div role="status">${alerts.length?'Restock these active products':'All active products have more than 3 units.'}</div>
  ${alerts.map(p=>`<button class="entry" data-restock="${+p.id}"><div>${e(p.name)}<small>${e(p.category)}</small></div><span class="${p.stock?'low':'out'}">${p.stock?p.stock+' left':'Out of stock'}</span></button>`).join('')}</article></section>`;
  const q=s=>host.querySelector(s),period=q('#period'),year=q('#year'),month=q('#month');
  year.value=now.slice(0,4);month.value=Number(now.slice(5,7));
  q('#reload').onclick=dashboard;
  q('#bell').onclick=()=>{q('#attention').focus();q('#attention').scrollIntoView({block:'center'})};
  q('#allOrders').onclick=()=>root.querySelector('[data-admin-view="orders"]').click();
  host.querySelectorAll('[data-restock]').forEach(b=>b.onclick=async()=>{await editProduct(+b.dataset.restock);document.querySelector('#stock')?.focus()});
  function draw(){
    const monthly=period.value==='Monthly',y=Number(year.value),m=Number(month.value);
    month.hidden=!monthly;
    const points=Array.from({length:monthly?new Date(y,m,0).getDate():12},(_,i)=>({label:monthly?i+1:months[i],total:0,count:0}));
    for(const d of daily){
      const [yy,mm,dd]=d.day.split('-').map(Number);
      if(y!==yy||(monthly&&m!==mm))continue;
      const point=points[(monthly?dd:mm)-1];point.total+=d.total;point.count+=d.n;
    }
    const total=points.reduce((n,x)=>n+x.total,0),count=points.reduce((n,x)=>n+x.count,0);
    q('#total').textContent=rupee(total);q('#volume').textContent=count;q('#average').textContent=rupee(count?Math.round(total/count):0);
    const max=Math.max(4,...points.map(p=>p.total)),top=Math.ceil(max/4)*4;
    q('.axis').innerHTML=[4,3,2,1,0].map(n=>'<span>'+rupee(top*n/4)+'</span>').join('');
    const summary=count?(monthly?months[m-1]+' ':'')+y+' · '+rupee(total):'No eligible orders for this period';
    q('#readout').textContent=summary;
    q('.bars').replaceChildren();
    for(const point of points){
      const button=document.createElement('button');
      const label=point.label+' '+(monthly?months[m-1]+' ':'')+y+' · '+rupee(point.total)+' · '+point.count+' orders';
      button.setAttribute('aria-label',label);
      button.innerHTML=`<i style="height:${100*point.total/top}%"></i><span>${point.label}</span>`;
      button.onclick=button.onfocus=button.onmouseenter=()=>q('#readout').textContent=label;
      button.onmouseleave=button.onblur=()=>q('#readout').textContent=summary;
      q('.bars').append(button);
    }
  }
  period.onchange=year.onchange=month.onchange=draw;draw();
 }catch(err){host.textContent=err.message}
}
function parseAdminSpecs(p){
  if(p?.specifications&&typeof p.specifications==='object')return p.specifications;
  try{return JSON.parse(p?.specifications||'{}')||{};}catch{return {};}
}
function adminAssignedCats(p){
  if(typeof lhNormalizeAssignedCategories==='function')return lhNormalizeAssignedCategories(p);
  const s=parseAdminSpecs(p);
  const list=Array.isArray(s.assigned_categories)?s.assigned_categories.slice():[];
  if(p?.category&&!list.includes(p.category))list.unshift(p.category);
  return [...new Set(list)];
}
function adminParamCount(p){
  const s=parseAdminSpecs(p);
  const params=s.parameters&&typeof s.parameters==='object'?Object.keys(s.parameters).length:0;
  const specKeys=Object.keys(s).filter(k=>!['assigned_categories','parameters','mfc_codes','op_codes','shipping_cost','parcel_size'].includes(k)&&String(s[k]??'').trim()!=='').length;
  return params||specKeys;
}
function adminCategoryDropdownOptions(all){
  const treeOpts=typeof lhFlattenCategories==='function'?lhFlattenCategories():[];
  const extra=[...new Set(all.map(p=>p.category).filter(Boolean))].filter(c=>!treeOpts.some(t=>t.label.toLowerCase()===c.toLowerCase()));
  return [
    ...treeOpts.map(t=>`<option value="${escapeHtml(t.label)}">${'— '.repeat(t.depth)}${escapeHtml(t.label)}</option>`),
    ...extra.sort().map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
  ].join('');
}
async function products(){
  if(location.hash.startsWith('#parameters-'))history.replaceState(null,'','#products');
  const target=adminPanel();target.innerHTML='<div class="panel">Loading product maintenance…</div>';
  try{
    const r=await api('/api/admin/products');csrf=r.csrf||csrf;const all=r.products||[];
    target.innerHTML=`
      <div class="admin-section-head">
        <div>
          <div class="eyebrow">Backoffice · Product Maintenance</div>
          <h2 style="font-size:26px;margin:2px 0">Product Maintenance</h2>
          <p class="muted" style="margin:0">Manage SKU codes, titles, pricing, Details (description &amp; specifications), and multi-category / parameter assignments.</p>
        </div>
        <button class="btn" type="button" data-add-product>+ Add New Product</button>
      </div>
      <div class="bo-filter-panel">
        <div class="bo-filter-row">
          <label class="bo-filter-label">Show Products containing the phrase</label>
          <div class="bo-filter-controls">
            <input id="adminProductSearch" type="search" placeholder="Search title, description, brand or category…" aria-label="Search products">
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;white-space:nowrap">Active / Inactive:
              <select id="adminProductActive"><option value="all">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
            </label>
            <button type="button" class="mini" id="adminFindBtn">Find</button>
          </div>
        </div>
        <div class="bo-filter-row is-highlight">
          <label class="bo-filter-label" style="color:#9a5a00">Search By Product Code / SKU</label>
          <div class="bo-filter-controls">
            <input id="adminSkuSearch" type="search" placeholder="Enter SKU or Product ID (e.g. BT-W-01 or 1)" aria-label="Search by SKU">
            <button type="button" class="mini" id="adminSkuFindBtn">Find</button>
            <button type="button" class="btn btn-sm" id="adminSkuEditBtn">Edit Product</button>
          </div>
        </div>
        <div class="bo-filter-row">
          <label class="bo-filter-label">Filter Products by Category / Stock</label>
          <div class="bo-filter-controls">
            <select id="adminProductCategory" aria-label="Filter by category" style="min-width:240px">
              <option value="">All Categories &amp; Sub-Categories</option>
              ${adminCategoryDropdownOptions(all)}
            </select>
            <select id="adminProductStock" aria-label="Filter by stock">
              <option value="all">All Stock Levels</option>
              <option value="available">In Stock (&gt;5)</option>
              <option value="low">Low Stock (1–5)</option>
              <option value="out">Out of Stock</option>
            </select>
            <select id="adminProductDescFilter" aria-label="Filter by description">
              <option value="all">Description: All</option>
              <option value="yes">Has Description</option>
              <option value="no">Missing Description</option>
            </select>
            <span id="adminProductCount" class="muted" style="font-size:12px;margin-left:auto"></span>
          </div>
        </div>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table bo-table">
          <thead>
            <tr>
              <th style="width:46px">Sr.</th>
              <th style="width:120px">Product code / SKU</th>
              <th style="min-width:270px">Title / Codes</th>
              <th style="width:140px">Price (₹)</th>
              <th style="width:82px">AP</th>
              <th style="width:190px">Packaging &amp; Handling</th>
              <th style="width:88px">Image</th>
              <th style="width:210px">Manage</th>
              <th style="width:66px">Edit</th>
            </tr>
          </thead>
          <tbody id="adminProductRows"></tbody>
        </table>
      </div>
      <div id="adminProductEmpty" class="admin-empty" hidden>No products match these filters.</div>`;

    const render=()=>{
      const q=document.getElementById('adminProductSearch').value.trim().toLowerCase();
      const skuQ=document.getElementById('adminSkuSearch').value.trim().toLowerCase();
      const act=document.getElementById('adminProductActive').value;
      const cat=document.getElementById('adminProductCategory').value;
      const stock=document.getElementById('adminProductStock').value;
      const descF=document.getElementById('adminProductDescFilter').value;

      const rows=all.filter(p=>{
        const specs=parseAdminSpecs(p);
        const sku=String(specs.sku||specs.SKU||`BT-${p.id}`).toLowerCase();
        const brand=String(specs.Brand||specs.brand||'').toLowerCase();
        const assigned=adminAssignedCats(p);
        const matchesText=!q||`${p.name} ${p.description||''} ${brand} ${assigned.join(' ')} ${p.slug||''}`.toLowerCase().includes(q);
        const matchesSku=!skuQ||String(p.product_code).toLowerCase().includes(skuQ)||sku.includes(skuQ)||String(p.id)===skuQ;
        const isActive=Number(p.active)!==0;
        const matchesAct=act==='all'||(act==='active'&&isActive)||(act==='inactive'&&!isActive);
        const matchesCat=!cat||(typeof lhProductMatchesCategory==='function'?lhProductMatchesCategory(p,cat):p.category===cat);
        const n=Number(p.stock)||0;
        const matchesStock=stock==='all'||(stock==='available'&&n>5)||(stock==='low'&&n>0&&n<=5)||(stock==='out'&&n<=0);
        const hasDesc=Boolean(String(p.description||'').trim());
        const matchesDesc=descF==='all'||(descF==='yes'&&hasDesc)||(descF==='no'&&!hasDesc);
        return matchesText&&matchesSku&&matchesAct&&matchesCat&&matchesStock&&matchesDesc;
      });

      document.getElementById('adminProductRows').innerHTML=rows.map((p,idx)=>{
        const img=safeImageUrl(p.image_url);
        const specs=parseAdminSpecs(p);
        const sku=String(specs.sku||specs.SKU||`BT-${p.id}`);
        const brand=String(specs.Brand||specs.brand||'').trim();
        const gst=specs.gst_percent??specs.GST??18;
        const mfc1=Array.isArray(specs.mfc_codes)?(specs.mfc_codes[0]||''):'';
        const op1=Array.isArray(specs.op_codes)?(specs.op_codes[0]||''):'';
        const shipCost=specs.shipping_cost??'';
        const parcelSize=specs.parcel_size||'Standard';
        const assigned=adminAssignedCats(p);
        const paramCount=adminParamCount(p);
        const isActive=Number(p.active)!==0;
        return `<tr data-prod-row="${Number(p.id)}">
          <td>${idx+1}</td>
          <td><strong>${escapeHtml(p.product_code)}</strong><input class="bo-mini-input" data-q-sku="${Number(p.id)}" value="${escapeHtml(sku)}" aria-label="SKU for ${escapeHtml(p.name)}"></td>
          <td>
            <div style="font-weight:600;margin-bottom:4px;line-height:1.35">${escapeHtml(p.name)}</div>
            <div class="muted" style="font-size:11px;margin-bottom:6px">${escapeHtml(p.category)} · <span data-title-len="${Number(p.id)}">${String(p.name||'').length}</span> Chars</div>
            <div class="bo-inline-edit">
              <input class="bo-mini-input" data-q-title="${Number(p.id)}" value="${escapeHtml(p.name)}" placeholder="Update title">
              <button type="button" class="mini" data-q-save="${Number(p.id)}">Update</button>
            </div>
            <div class="bo-code-grid">
              <label>Mfc 1: <input class="bo-mini-input" data-q-mfc="${Number(p.id)}" value="${escapeHtml(mfc1)}" placeholder="Code"></label>
              <label>OP 1: <input class="bo-mini-input" data-q-op="${Number(p.id)}" value="${escapeHtml(op1)}" placeholder="Code"></label>
            </div>
          </td>
          <td style="font-size:12px;line-height:1.55">
            <div>Our Price: <strong>${rupee(p.price)}</strong></div>
            <div class="muted">List/MRP: ${rupee(p.mrp)}</div>
            <div class="muted">GST: ${escapeHtml(String(gst).replace(/%/g,''))}% · Stock: <strong class="${Number(p.stock)<=0?'admin-stock-out':Number(p.stock)<=5?'admin-stock-low':''}">${Number(p.stock)||0}</strong></div>
          </td>
          <td>
            <button type="button" class="status-pill ${isActive?'approved':'rejected'}" style="cursor:pointer" data-q-toggle="${Number(p.id)}" title="Click to toggle Active / Inactive">${isActive?'Active':'Hidden'}</button>
          </td>
          <td style="font-size:11.5px;display:grid;gap:6px">
            <label>Shipping ₹ <input class="bo-mini-input" data-q-ship="${Number(p.id)}" value="${escapeHtml(shipCost)}" placeholder="0"></label>
            <label>Parcel Size
              <select class="bo-mini-input" data-q-parcel="${Number(p.id)}">
                ${['Small','Standard','Medium','Large','Heavy'].map(sz=>`<option value="${sz}" ${parcelSize===sz?'selected':''}>${sz}</option>`).join('')}
              </select>
            </label>
            <div>Brand: <strong style="color:${brand?'#166534':'#991b1b'}">${brand?escapeHtml(brand):'No'}</strong></div>
          </td>
          <td>${img?`<img src="${escapeHtml(img)}" alt="" loading="lazy" style="width:62px;height:62px;object-fit:contain;border:1px solid var(--line);border-radius:4px;background:#fff;padding:3px">`:'<span class="muted">No img</span>'}</td>
          <td>
            <div class="bo-action-links">
              <button type="button" class="bo-link-btn" data-manage-cats="${Number(p.id)}">Manage Categories (${assigned.length}) / Parameters (${paramCount})</button>
              <button type="button" class="bo-link-btn" data-edit-product="${Number(p.id)}">Edit Details (Description / Specs)</button>
              <a class="bo-link-btn" href="/product?id=${Number(p.id)}" target="_blank" rel="noopener">Preview on Storefront ↗</a>
            </div>
          </td>
          <td>
            <button class="mini" type="button" data-edit-product="${Number(p.id)}">Edit</button>
          </td>
        </tr>`;
      }).join('');

      document.getElementById('adminProductCount').textContent=`${rows.length} of ${all.length} products`;
      document.getElementById('adminProductEmpty').hidden=rows.length>0;

      target.querySelectorAll('[data-q-title]').forEach(inp=>inp.addEventListener('input',()=>{
        const lenEl=target.querySelector(`[data-title-len="${inp.dataset.qTitle}"]`);
        if(lenEl)lenEl.textContent=inp.value.length;
      }));
      target.querySelectorAll('[data-edit-product]').forEach(b=>b.addEventListener('click',()=>editProduct(Number(b.dataset.editProduct))));
      target.querySelectorAll('[data-manage-cats]').forEach(b=>b.addEventListener('click',()=>manageProductCategories(Number(b.dataset.manageCats))));
      target.querySelectorAll('[data-q-save]').forEach(btn=>btn.addEventListener('click',async()=>{
        const id=Number(btn.dataset.qSave);
        const sku=target.querySelector(`[data-q-sku="${id}"]`)?.value||'';
        const name=target.querySelector(`[data-q-title="${id}"]`)?.value||'';
        const mfc1=target.querySelector(`[data-q-mfc="${id}"]`)?.value||'';
        const op1=target.querySelector(`[data-q-op="${id}"]`)?.value||'';
        const shippingCost=target.querySelector(`[data-q-ship="${id}"]`)?.value||'';
        const parcelSize=target.querySelector(`[data-q-parcel="${id}"]`)?.value||'Standard';
        btn.disabled=true;btn.textContent='Saving…';
        try{
          const res=await api(`/api/admin/products/${id}/quick`,{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({sku,name,mfcCodes:[mfc1],opCodes:[op1],shippingCost,parcelSize})});
          const item=all.find(x=>Number(x.id)===id);
          if(item){item.name=res.name;item.specifications=res.specifications;}
          btn.textContent='Saved';setTimeout(()=>{if(btn.isConnected){btn.textContent='Update';btn.disabled=false;}},900);
        }catch(err){alert(err.message);btn.textContent='Update';btn.disabled=false;}
      }));
      target.querySelectorAll('[data-q-toggle]').forEach(btn=>btn.addEventListener('click',async()=>{
        const id=Number(btn.dataset.qToggle);
        const item=all.find(x=>Number(x.id)===id);if(!item)return;
        const nextActive=Number(item.active)===0;
        try{
          await api(`/api/admin/products/${id}/quick`,{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({active:nextActive})});
          item.active=nextActive?1:0;render();
        }catch(err){alert(err.message);}
      }));
    };

    ['adminProductSearch','adminSkuSearch'].forEach(id=>document.getElementById(id).addEventListener('input',render));
    ['adminProductActive','adminProductCategory','adminProductStock','adminProductDescFilter'].forEach(id=>document.getElementById(id).addEventListener('change',render));
    document.getElementById('adminFindBtn').addEventListener('click',render);
    document.getElementById('adminSkuFindBtn').addEventListener('click',render);
    document.getElementById('adminSkuEditBtn').addEventListener('click',()=>{
      const q=document.getElementById('adminSkuSearch').value.trim().toLowerCase();
      if(!q)return alert('Enter a SKU code or Product ID first.');
      const hit=all.find(p=>{const s=parseAdminSpecs(p);return String(p.product_code).toLowerCase()===q||String(p.id)===q||String(s.sku||s.SKU||`BT-${p.id}`).toLowerCase()===q||String(s.sku||s.SKU||'').toLowerCase().includes(q);});
      if(!hit)return alert('No matching product found for: '+q);
      editProduct(Number(hit.id));
    });
    document.querySelector('[data-add-product]').addEventListener('click',()=>editProduct());
    render();
  }catch(error){target.innerHTML=`<div class="panel" role="alert">${escapeHtml(error.message)} <button class="mini" data-products-retry>Retry</button></div>`;target.querySelector('[data-products-retry]')?.addEventListener('click',products)}
}
function installEditor(panel,primary,area){
  const desc=panel.querySelector('#desc'),tools=document.createElement('div');
  tools.className='copy-tools';
  tools.innerHTML='<strong>• Bullet list</strong><button type="button" class="mini">+ New line</button><button type="button" class="mini">Undo</button><small>One bullet per line</small>';
  desc.before(tools);
  const preview=document.createElement('div');preview.className='copy-preview';
  panel.querySelector('#specRows').after(preview);
  const lines=value=>value.split(/\r?\n/).map(v=>v.replace(/^\s*(?:[•*-]|\d+[.)])\s+/,'').trim()).filter(Boolean);
  function update(){
    const entries=lines(desc.value);
    for(const row of panel.querySelectorAll('.spec-editor-row')){
      const key=row.querySelector('[data-spec-label]').value.trim(),value=row.querySelector('[data-spec-value]').value.trim();
      if(key&&value)entries.push(key+' — '+value);
    }
    preview.innerHTML='<strong>Product preview</strong><ul>'+entries.map(x=>'<li>'+escapeHtml(x)+'</li>').join('')+'</ul>';
  }
  const history=[];
  desc.onbeforeinput=()=>{history.push(desc.value);if(history.length>100)history.shift()};
  tools.children[1].onclick=()=>{history.push(desc.value);desc.value+='\n';desc.focus();desc.setSelectionRange(desc.value.length,desc.value.length);update()};
  tools.children[2].onclick=()=>{if(history.length)desc.value=history.pop();update()};
  panel.querySelector('#pf').addEventListener('input',update);
  new MutationObserver(update).observe(panel.querySelector('#specRows'),{childList:true});update();
  const page=document.createElement('dialog');page.className='parameter-page';
  page.innerHTML='<header><button type="button" class="mini">← Back to product</button><h2>Product parameters</h2><p></p></header><footer><button class="btn">Apply to product</button></footer>';
  page.lastChild.before(area);panel.append(page);
  const open=document.createElement('button');open.className='btn';open.type='button';open.textContent='Open product parameters →';
  desc.closest('label').before(open);
  open.onclick=()=>{
    page.querySelector('p').textContent=primary.value+' · Save the product to publish these changes.';
    page.showModal();
  };
  page.querySelector('header button').onclick=()=>page.close();
  page.querySelector('footer button').onclick=()=>page.close();
  page.onclose=()=>{open.textContent='Product parameters ('+[...area.querySelectorAll('.field-pair')].filter(r=>r.children[1].value.trim()).length+') →'};
}

async function editProduct(id){
  const result=await api('/api/admin/products');
  csrf=result.csrf||csrf;
  const p=id?result.products.find(x=>Number(x.id)===Number(id)):{name:'',slug:'',category:'Watches',price:0,mrp:0,stock:0,tag:'New',rating:0,description:'',specifications:{},image_url:'',image_variants:{}};
  if(id&&!p){alert('Product not found. Refresh the product list and try again.');return}
  const safe=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const labelStyle='display:block;font-size:12px;font-weight:600;color:#333;min-width:0';
  const inputStyle='display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border:1px solid #dddeda;background:#fff';
  const slots=[{key:'large',label:'LARGE',hint:'Original / high resolution'},{key:'medium',label:'MEDIUM',hint:'600 × 600'},{key:'listing',label:'LISTING',hint:'360 × 360'},{key:'small',label:'SMALL',hint:'120 × 120'}];
  const existingSpecs=parseAdminSpecs(p);
  panel.innerHTML=`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
      <button class="mini" type="button" onclick="products()">← Back to Product Maintenance</button>
      ${id?`<button class="btn btn-outline btn-sm" type="button" onclick="manageProductCategories(${Number(id)})">Manage Categories (${adminAssignedCats(p).length}) / Parameters (${adminParamCount(p)}) →</button>`:''}
    </div>
    <h2 style="margin:6px 0 16px">${id?'Edit Product Details':'Add New Product'}</h2>
    <form id="pf" class="formgrid" style="gap:14px">
      <section class="full panel" style="padding:16px;display:grid;gap:14px">
        <div><h3 style="margin:0 0 5px">Product basics</h3><p class="muted" style="margin:0;line-height:1.5">Product name customer ko website par dikhega. URL slug naam se automatically banega.</p></div>
        <div class="code">Product code <strong id="codePreview"></strong></div>
        <label class="full" style="${labelStyle}">Product name
          <input id="n" required style="${inputStyle}" placeholder="e.g. Samsung Galaxy S25 Ultra 5G" value="${safe(p.name)}">
        </label>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px">
          <label style="${labelStyle}">SKU Code
            <input id="pSku" style="${inputStyle}" placeholder="e.g. BT-EL-101" value="${safe(existingSpecs.sku||existingSpecs.SKU||(id?`BT-${id}`:''))}">
          </label>
          <label style="${labelStyle}">Brand
            <input id="pBrand" style="${inputStyle}" placeholder="e.g. Samsung, Apple, OnePlus" value="${safe(existingSpecs.Brand||existingSpecs.brand||'')}">
          </label>
          <label style="${labelStyle}">Primary Category
            <select id="cat" style="${inputStyle}">${ADMIN_STORE_CATEGORIES.map(category=>`<option value="${category}">${category}</option>`).join('')}</select>
          </label>
          <label style="${labelStyle}">Product URL slug
            <div style="display:flex;gap:7px;align-items:center;margin-top:6px"><input id="slug" style="display:block;min-width:0;flex:1;box-sizing:border-box;padding:10px;border:1px solid #dddeda;background:#fff;margin:0" placeholder="samsung-galaxy-s25" value="${safe((!p.slug||String(p.slug)!==String(p.slug).toLowerCase()||/[^a-z0-9-]/.test(String(p.slug)))?String(p.name||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''):p.slug)}"><button id="generateSlug" type="button" class="mini" style="flex:0 0 auto;padding:10px">Generate</button></div>
          </label>
        </div>
      </section>

      <section class="full panel" style="padding:16px;display:grid;gap:14px">
        <div><h3 style="margin:0 0 5px">Price, GST &amp; stock</h3><p class="muted" style="margin:0;line-height:1.5">Set the selling price, MRP / original price, GST %, and available quantity.</p></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px">
          <label style="${labelStyle}">Selling price (₹)
            <input id="price" type="number" min="0" required style="${inputStyle}" value="${Number(p.price||0)}" placeholder="e.g. 24999">
          </label>
          <label style="${labelStyle}">MRP / original price (₹)
            <input id="mrp" type="number" min="0" required style="${inputStyle}" value="${Number(p.mrp||0)}" placeholder="e.g. 32999">
          </label>
          <label style="${labelStyle}">GST (%)
            <select id="pGst" style="${inputStyle}">${[0,5,12,18,28].map(g=>`<option value="${g}" ${Number(existingSpecs.gst_percent??18)===g?'selected':''}>${g}% GST</option>`).join('')}</select>
          </label>
          <label style="${labelStyle}">Available quantity
            <input id="stock" type="number" min="0" required style="${inputStyle}" value="${Number(p.stock||0)}" placeholder="e.g. 5">
          </label>
        </div>
      </section>

      <section class="full panel" style="padding:16px;display:grid;gap:14px">
        <div><h3 style="margin:0 0 5px">Product card display</h3><p class="muted" style="margin:0;line-height:1.5">Choose a short label for the storefront.</p></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px">
          <label style="${labelStyle}">Card badge (optional)
            <input id="tag" style="${inputStyle}" value="${safe(p.tag||'New')}" placeholder="New / Featured / Bestseller">
          </label>
        </div>
      </section>

      <section class="full panel" style="padding:16px;display:grid;gap:16px">
        <div style="border-bottom:1px solid var(--line);padding-bottom:10px">
          <div class="eyebrow">Details</div>
          <h3 style="margin:2px 0 4px">Details — Description &amp; Specifications</h3>
          <p class="muted" style="margin:0;line-height:1.5">Add clear product Description and Specifications below. These appear directly on the customer Product Detail Page.</p>
        </div>
        <label class="full" style="${labelStyle}">Description
          <small style="display:block;font-weight:400;color:#737970;margin-top:4px">Write key highlights, material, usage, and what makes this product worth buying.</small>
          <textarea id="desc" rows="5" style="${inputStyle}" placeholder="Write detailed product description...">${safe(p.description||'')}</textarea>
        </label>
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div><h4 style="margin:0 0 4px">Specifications</h4><p class="muted" style="margin:0;font-size:12px">Fill normal fields—no JSON needed. Blank rows are skipped. You can also add <strong>benefits</strong> or <strong>whats_in_box</strong>.</p></div>
            <button id="addSpecRow" class="mini" type="button" style="flex:0 0 auto">+ Add specification</button>
          </div>
          <div id="specRows" style="display:grid;gap:10px;margin-top:12px"></div>
        </div>
      </section>
      <div class="full panel" style="padding:14px">
        <h3 style="margin-bottom:7px">Product Image Sizes</h3>
        <p class="muted" style="line-height:1.6;margin:0 0 14px">Shortcut: sirf LARGE image upload karo. Admin automatically 600 × 600 MEDIUM, 360 × 360 LISTING aur 120 × 120 SMALL versions banayega aur preview dikhayega. Product poora visible rahega—crop ya stretch nahi hoga. Kisi size ki apni image/HTTPS URL dena ho toh woh auto version ko override karegi. Existing saved images Save dabane tak change nahi hoti.</p>
        <div id="autoSizeStatus" class="notice-box" style="margin:0 0 14px" aria-live="polite">Choose a LARGE image to automatically create the other 3 sizes.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:12px;margin-bottom:14px">
          <label style="${labelStyle}">Image Type<select id="pImageType" style="${inputStyle}"><option value="product">Product Image</option><option value="tech">Tech. Image</option><option value="gallery">Gallery Image</option><option value="lifestyle">Lifestyle Image</option></select></label>
          <label style="${labelStyle}">Title for Image<input id="pImageTitle" style="${inputStyle}" value="${safe(p.name)}" placeholder="Image title"></label>
          <label style="${labelStyle}">Option Code (OP-Code)<input id="pImageOption" style="${inputStyle}" value="0"></label>
          <label style="${labelStyle}">Sort Order<input id="pImageSort" type="number" style="${inputStyle}" value="0"></label>
          <label style="${labelStyle}">Image Style<select id="pImageStyle" style="${inputStyle}"><option value="none">None</option><option value="studio">Studio Image</option><option value="lifestyle">Lifestyle Image</option></select></label>
          <label style="${labelStyle};display:flex;align-items:center;gap:7px"><input id="pImageSlider" type="checkbox" style="width:auto"> Show image in slider</label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">
          ${slots.map(slot=>{const v=p.image_variants?.[slot.key];const current=safeImageUrl(v?.url||(slot.key==='large'?p.image_url:''));return `<div style="border:1px solid #dddeda;border-radius:4px;padding:12px;background:#fff;min-width:0"><div style="background:#f3f3ef;padding:7px;text-align:center;font-weight:700;font-size:12px">${slot.label}</div><p class="muted" style="margin:8px 0">${slot.hint}</p>${current?`<img src="${safe(current)}" alt="${slot.label} current image" style="display:block;width:76px;height:76px;object-fit:contain;margin:0 auto 8px;border:1px solid #eee">${id?`<button type="button" class="mini" style="display:block;width:100%;margin:8px 0;color:#9e3f35" onclick="removeImageVariant(${Number(id)},'${slot.key}')">Remove ${slot.label.toLowerCase()} image</button>`:''}`:'<div style="height:76px;display:grid;place-items:center;color:#8a8f89;font-size:11px">No image saved</div>'}<div id="autoPreview_${slot.key}" style="margin:8px 0;text-align:center"></div><label style="display:block;font-size:12px">Choose image<input id="pi_${slot.key}" type="file" accept="image/png,image/jpeg,image/webp" style="display:block;width:100%;margin-top:7px"></label><label style="display:block;font-size:12px;margin-top:10px">Or enter full HTTPS URL<input id="piUrl_${slot.key}" type="url" placeholder="https://example.com/image.webp" style="${inputStyle}"></label></div>`}).join('')}
        </div>
      </div>
      <button class="btn full" type="submit">Save Product and Images</button>
    </form>`;
  document.getElementById('cat').value=p.category||'Mobiles & Smartphones';
  buyPicker(document.getElementById('cat'),document.getElementById('pBrand'));
  const nameInput=document.getElementById('n');
  const slugInput=document.getElementById('slug');
  const slugifyValue=value=>String(value??'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  let slugEdited=false;
  slugInput.addEventListener('input',()=>{slugEdited=true;});
  nameInput.addEventListener('input',()=>{
    if(!slugEdited)slugInput.value=slugifyValue(nameInput.value);
    const imageTitle=document.getElementById('pImageTitle');
    if(imageTitle&&!imageTitle.dataset.manuallyEdited)imageTitle.value=nameInput.value;
  });
  slugInput.addEventListener('change',()=>{slugInput.value=slugifyValue(slugInput.value);});
  document.getElementById('generateSlug').addEventListener('click',()=>{slugEdited=false;slugInput.value=slugifyValue(nameInput.value);});
  document.getElementById('pImageTitle').addEventListener('input',e=>{e.target.dataset.manuallyEdited='true';});
  function flattenSpecification(obj,prefix=''){
    if(Array.isArray(obj))return [[prefix,obj.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(', ')]];
    if(obj&&typeof obj==='object')return Object.entries(obj).flatMap(([key,value])=>flattenSpecification(value,prefix?prefix+' > '+key:key));
    return prefix?[[prefix,String(obj??'')]]:[];
  }
  const primary=document.getElementById('cat');
  codePreview(primary,document.getElementById('codePreview'),p.product_code);
  const area=document.createElement('section');
  area.innerHTML='<h3>Category parameters</h3><small>Fields follow the selected category.</small><div class="values"></div><button class="mini add-field" type="button">+ Add parameter</button>';
  document.getElementById('specRows').parentNode.before(area);
  const readFields=fieldEditor(area,primary,existingSpecs.parameters);
  brandPicker(document.getElementById('pBrand'),result.products,primary);
  installEditor(panel,primary,area);

  const specRows=document.getElementById('specRows');
  function addSpecificationRow(label='',value=''){
    const row=document.createElement('div');row.className='spec-editor-row';
    row.style.cssText='display:grid;grid-template-columns:1fr 1.25fr auto;gap:10px;align-items:end;padding:10px;border:1px solid #e7e6df;background:#fff';
    row.innerHTML=`<label style="${labelStyle}">Specification name<input data-spec-label style="${inputStyle}" value="${safe(label)}" placeholder="e.g. Brand"></label><label style="${labelStyle}">Value<input data-spec-value style="${inputStyle}" value="${safe(value)}" placeholder="e.g. Casio"></label><button type="button" class="mini" style="flex:0 0 auto;color:#9e3f35" aria-label="Remove specification">Remove</button>`;
    row.querySelector('button').onclick=()=>row.remove();specRows.appendChild(row);
  }
  function renderSpecificationRows(rows){specRows.innerHTML='';rows.forEach(([key,value])=>addSpecificationRow(key,value));}
  const hiddenSpecKeys=new Set(['assigned_categories','parameters','mfc_codes','op_codes','shipping_cost','parcel_size','sku','SKU','gst_percent','Brand','brand']);
  const existingSpecRows=flattenSpecification(p.specifications||{}).filter(([key])=>key&&!hiddenSpecKeys.has(key)&&!key.startsWith('parameters >'));
  renderSpecificationRows(existingSpecRows);
  document.getElementById('addSpecRow').onclick=()=>addSpecificationRow();
  document.getElementById('cat').addEventListener('change',()=>{
    const rows=[...specRows.querySelectorAll('.spec-editor-row')];
    if(!rows.length)renderSpecificationRows([]);
  });
  // Keep generated files and object-URL previews local to this product editor.
  const generatedImageFiles=Object.create(null);
  const generatedImageUrls=Object.create(null);
  let pendingResize=Promise.resolve();
  let resizeError='';
  function showAutoPreview(sizeType,blobOrFile,label){
    const target=document.getElementById('autoPreview_'+sizeType);
    if(!target)return;
    if(generatedImageUrls[sizeType])URL.revokeObjectURL(generatedImageUrls[sizeType]);
    const previewUrl=URL.createObjectURL(blobOrFile);
    generatedImageUrls[sizeType]=previewUrl;
    target.innerHTML=`<img src="${previewUrl}" alt="${label}" style="display:block;width:100%;max-width:150px;height:105px;object-fit:contain;background:#fff;margin:0 auto 5px;border:1px solid #e7e6df"><div class="muted">${label}</div>`;
  }
  async function makeSquareVariant(bitmap,size,baseName){
    const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image canvas is not available in this browser.');
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,size,size);
    const scale=Math.min(size/bitmap.width,size/bitmap.height);
    const width=Math.max(1,Math.round(bitmap.width*scale));
    const height=Math.max(1,Math.round(bitmap.height*scale));
    ctx.drawImage(bitmap,(size-width)/2,(size-height)/2,width,height);
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not make the resized image.')),'image/webp',0.88));
    const mime=blob.type||'image/png';const ext=mime==='image/webp'?'webp':mime==='image/jpeg'?'jpg':'png';
    return new File([blob],`${baseName}-${size}.${ext}`,{type:mime,lastModified:Date.now()});
  }
  async function generateImageSizes(file){
    resizeError='';for(const key of Object.keys(generatedImageFiles))delete generatedImageFiles[key];
    if(!file)return;
    if(!file.type.startsWith('image/'))throw new Error('Please choose a valid image file.');
    if(file.size>6*1024*1024)throw new Error('Large image must be 6 MB or smaller.');
    showAutoPreview('large',file,'Selected original · Large');
    document.getElementById('autoSizeStatus').textContent='Creating MEDIUM, LISTING and SMALL previews…';
    const bitmap=await createImageBitmap(file);
    try{
      const baseName=(file.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]+/g,'-')||'product-image');
      for(const item of [{key:'medium',size:600},{key:'listing',size:360},{key:'small',size:120}]){
        const out=await makeSquareVariant(bitmap,item.size,baseName);
        generatedImageFiles[item.key]=out;
        showAutoPreview(item.key,out,`Auto-created · ${item.size} × ${item.size}`);
      }
      document.getElementById('autoSizeStatus').textContent='Ready! 3 sizes created automatically. Save Product and Images to upload all 4 versions.';
    }finally{bitmap.close?.()}
  }
  document.getElementById('pi_large').addEventListener('change',e=>{
    const file=e.target.files?.[0];if(!file)return;
    const submit=document.querySelector('#pf button[type=submit]');if(submit){submit.disabled=true;submit.textContent='Generating image sizes…'}
    pendingResize=generateImageSizes(file).catch(err=>{resizeError=err.message||'Could not create image sizes.';document.getElementById('autoSizeStatus').textContent=resizeError;alert(resizeError)}).finally(()=>{if(submit){submit.disabled=false;submit.textContent='Save Product and Images'}});
  });
  const large=p.image_variants?.large;
  if(large){
    document.getElementById('pImageType').value=large.image_type||'product';
    document.getElementById('pImageTitle').value=large.title||p.name||'';
    document.getElementById('pImageOption').value=large.option_code||'0';
    document.getElementById('pImageSort').value=String(large.sort_order??0);
    document.getElementById('pImageSlider').checked=Boolean(large.show_in_slider);
    document.getElementById('pImageStyle').value=large.image_style||'none';
  }
  document.getElementById('pf').onsubmit=async e=>{
    e.preventDefault();
    const specs={};
    for(const k of ['assigned_categories','parameters','mfc_codes','op_codes','shipping_cost','parcel_size']){
      if(existingSpecs[k]!==undefined)specs[k]=existingSpecs[k];
    }
    for(const row of specRows.querySelectorAll('.spec-editor-row')){
      const key=row.querySelector('[data-spec-label]').value.trim();
      const value=row.querySelector('[data-spec-value]').value.trim();
      if(!key||!value)continue;
      if(['assigned_categories','parameters','mfc_codes','op_codes'].includes(key))continue;
      const parts=key.split('>').map(part=>part.trim()).filter(Boolean);if(!parts.length)continue;
      let target=specs;
      for(const part of parts.slice(0,-1)){if(!target[part]||typeof target[part]!=='object'||Array.isArray(target[part]))target[part]={};target=target[part];}
      target[parts[parts.length-1]]=value;
    }
    specs.parameters=readFields();
    if(Array.isArray(specs.assigned_categories)){
      specs.assigned_categories=[...new Set([primary.value,...specs.assigned_categories.filter(c=>c!==p.category)])];
    }
    const skuVal=document.getElementById('pSku')?.value.trim();
    const brandVal=document.getElementById('pBrand')?.value.trim();
    const gstVal=Number(document.getElementById('pGst')?.value??18);
    if(skuVal)specs.sku=skuVal;
    delete specs.parameters.Brand;if(brandVal)specs.Brand=brandVal;
    specs.gst_percent=gstVal;
    const payload={slug:document.getElementById('slug').value,name:document.getElementById('n').value,category:document.getElementById('cat').value,price:Number(document.getElementById('price').value),mrp:Number(document.getElementById('mrp').value),stock:Number(document.getElementById('stock').value),tag:document.getElementById('tag').value,description:document.getElementById('desc').value,specifications:specs,active:id?Boolean(p.active):true};
    try{
      await pendingResize;
      if(resizeError)throw new Error(resizeError);
      let productId=id;
      if(id){await api('/api/admin/products/'+id,{method:'PUT',headers:{'X-CSRF-Token':csrf},body:JSON.stringify(payload)})}
      else{const created=await api('/api/admin/products',{method:'POST',headers:{'X-CSRF-Token':csrf},body:JSON.stringify(payload)});productId=created.id}
      let uploaded=0;
      for(const sizeType of ['large','medium','listing','small']){
        const manuallySelectedFile=document.getElementById('pi_'+sizeType).files?.[0]||null;
        const externalUrl=document.getElementById('piUrl_'+sizeType).value.trim();
        // Priority: a manually selected file, then a typed HTTPS URL, then an auto-generated size.
        const file=manuallySelectedFile||(!externalUrl?generatedImageFiles[sizeType]||null:null);
        if(!file&&!externalUrl)continue;
        const fd=new FormData();
        if(file)fd.append('file',file);
        fd.append('sizeType',sizeType);
        fd.append('imageType',document.getElementById('pImageType').value);
        fd.append('title',document.getElementById('pImageTitle').value||document.getElementById('n').value);
        fd.append('optionCode',document.getElementById('pImageOption').value||'0');
        fd.append('sortOrder',document.getElementById('pImageSort').value||'0');
        fd.append('showInSlider',document.getElementById('pImageSlider').checked?'1':'0');
        fd.append('imageStyle',document.getElementById('pImageStyle').value);
        if(externalUrl&&!file)fd.append('externalUrl',externalUrl);
        const response=await fetch('/api/admin/products/'+productId+'/image',{method:'POST',headers:{'X-CSRF-Token':csrf},credentials:'same-origin',body:fd});
        if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.error||('Image upload failed ('+sizeType+')'))}
        uploaded++;
      }
      updateStockNotice();await products();
      alert(uploaded?'Product saved and '+uploaded+' image size(s) uploaded.':'Product details saved. Existing images were kept.');
    }catch(err){alert(err.message||'Could not save product.')}
  };
}
async function removeImageVariant(productId,sizeType){
  if(!confirm('Remove the saved '+sizeType.toUpperCase()+' image for this product?'))return;
  try{
    await api('/api/admin/products/'+encodeURIComponent(productId)+'/image-variant/'+encodeURIComponent(sizeType),{
      method:'DELETE',
      headers:{'X-CSRF-Token':csrf}
    });
    await editProduct(productId);
    alert(sizeType.toUpperCase()+' image removed.');
  }catch(err){alert(err.message||'Could not remove image.');}
}
async function manageProductCategories(id){
  if(location.hash!=='#parameters-'+id)history.pushState(null,'','#parameters-'+id);
  window.scrollTo(0,0);
  const target=adminPanel();target.innerHTML='<div class="panel">Loading Categories &amp; Parameters…</div>';
  try{
    const result=await api('/api/admin/products');
    csrf=result.csrf||csrf;
    const p=(result.products||[]).find(x=>Number(x.id)===Number(id));
    if(!p){target.innerHTML='<div class="panel">Product not found. <button class="mini" onclick="products()">← Back</button></div>';return;}
    const specs=parseAdminSpecs(p);
    const sku=String(specs.sku||specs.SKU||`BT-${p.id}`);
    const tree=typeof LH_CATEGORY_TREE!=='undefined'?LH_CATEGORY_TREE:[];
    const selected=new Set(adminAssignedCats(p).filter(c=>c!==p.category));
    const currentParams={...(specs.parameters&&typeof specs.parameters==='object'?specs.parameters:{})};
    if(specs.Brand)currentParams.Brand=specs.Brand;
    const suggestedParamKeys=['Brand'];

    target.innerHTML=`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="mini" type="button" onclick="products()">← Back to Product Maintenance</button>
          <button class="mini" type="button" onclick="editProduct(${Number(id)})">Edit Details (Description / Specs)</button>
        </div>
        <button class="btn" type="button" id="saveCatsTopBtn">Save Categories &amp; Parameters</button>
      </div>
      <div class="panel" style="margin-bottom:14px">
        <div class="eyebrow">Manage Categories / Parameters</div>
        <h2 style="font-size:24px;margin:2px 0 6px">${escapeHtml(p.name)}</h2>
        <div class="muted" style="font-size:12.5px">SKU: <strong>${escapeHtml(sku)}</strong> · Primary Category: <strong>${escapeHtml(p.category||'—')}</strong> · Price: <strong>${rupee(p.price)}</strong></div>
        <div style="margin-top:12px">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px">Assigned Categories (<span id="assignedCatsCount">${selected.size}</span>) — Product will automatically appear in ALL selected categories &amp; sub-categories on the storefront:</div>
          <div id="assignedCatsChips" class="bo-chips"></div>
        </div>
      </div>
      <div class="panel" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px">
          <div>
            <h3 style="margin:0 0 4px">Select Categories &amp; Sub-Categories</h3>
            <p class="muted" style="margin:0;font-size:12px">Tick every category, sub-category, and brand where this product should open (e.g. Electronics → Mobiles &amp; Accessories → Samsung / Power Banks).</p>
          </div>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;cursor:pointer">
            <input type="checkbox" id="autoSelectParents" checked> Auto-select parent categories
          </label>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <input id="catTreeSearch" type="search" class="form-control" style="max-width:380px" placeholder="Search category, sub-category or brand (e.g. Samsung, Power Banks, Laptops)…">
          <select id="primaryCatSelect" class="form-control" style="max-width:260px" title="Primary Category">
            ${ADMIN_STORE_CATEGORIES.map(c=>`<option value="${escapeHtml(c)}" ${p.category===c?'selected':''}>Primary: ${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div id="catTreeWrap" class="bo-cat-tree"></div>
      </div>
      <div class="panel" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px">
          <div>
            <h3 style="margin:0 0 4px">Product Parameters / Filters</h3>
            <p class="muted" style="margin:0;font-size:12px">Add brand, technical parameters &amp; filter attributes (RAM, Storage, Color, Warranty, etc.).</p>
          </div>
          <button type="button" class="mini" id="addParamBtn">+ Add Parameter</button>
        </div>
        <div id="paramRows" style="display:grid;gap:8px"></div>
      </div>
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <button class="btn" type="button" id="saveCatsBottomBtn">Save Categories &amp; Parameters</button>
        <span id="catSaveStatus" class="muted" aria-live="polite"></span>
      </div>`;

    const renderChips=()=>{
      const wrap=document.getElementById('assignedCatsChips');
      const countEl=document.getElementById('assignedCatsCount');
      const list=[...selected];
      if(countEl)countEl.textContent=list.length;
      wrap.innerHTML=list.length
        ?list.map(c=>`<span class="bo-chip">${escapeHtml(c)} <button type="button" data-unassign-cat="${escapeHtml(c)}" aria-label="Remove">×</button></span>`).join('')
        :'<span class="muted" style="font-size:12px">No categories selected yet.</span>';
      wrap.querySelectorAll('[data-unassign-cat]').forEach(btn=>btn.onclick=()=>{
        selected.delete(btn.dataset.unassignCat);
        renderChips();
        renderTree();
      });
    };

    const renderTree=()=>{
      const q=document.getElementById('catTreeSearch').value.trim().toLowerCase();
      const wrap=document.getElementById('catTreeWrap');
      wrap.innerHTML=tree.map(dept=>{
        const deptMatches=!q||dept.name.toLowerCase().includes(q)||dept.groups.some(g=>g.name.toLowerCase().includes(q)||g.items.some(i=>i.toLowerCase().includes(q)));
        if(!deptMatches)return '';
        const deptChecked=selected.has(dept.name);
        return `<details class="bo-dept-box" ${dept.name==='Electronics'||q?'open':''}>
          <summary>
            <label onclick="event.stopPropagation()" style="display:inline-flex;align-items:center;gap:8px;font-weight:700;cursor:pointer">
              <input type="checkbox" data-cat-path="${escapeHtml(dept.name)}" data-cat-depth="0" ${deptChecked?'checked':''}>
              ${escapeHtml(dept.name)}
            </label>
            <span class="muted" style="font-size:11.5px">${dept.groups.length} group(s)</span>
          </summary>
          <div class="bo-dept-groups">
            ${dept.groups.map(grp=>{
              const gPath=`${dept.name} > ${grp.name}`;
              const filteredItems=q?grp.items.filter(i=>i.toLowerCase().includes(q)||grp.name.toLowerCase().includes(q)||dept.name.toLowerCase().includes(q)):grp.items;
              if(!filteredItems.length&&!grp.name.toLowerCase().includes(q))return '';
              return `<div class="bo-cat-group">
                <label class="bo-cat-group-title">
                  <input type="checkbox" data-cat-path="${escapeHtml(gPath)}" data-cat-parent="${escapeHtml(dept.name)}" ${selected.has(gPath)?'checked':''}>
                  <span>${escapeHtml(grp.name)}</span>
                </label>
                <div class="bo-cat-items">
                  ${filteredItems.map(item=>{
                    const iPath=`${gPath} > ${item}`;
                    const isChecked=selected.has(iPath)||selected.has(item);
                    return `<label class="bo-cat-item">
                      <input type="checkbox" data-cat-path="${escapeHtml(iPath)}" data-cat-parent="${escapeHtml(gPath)}" data-cat-root="${escapeHtml(dept.name)}" ${isChecked?'checked':''}>
                      <span>${escapeHtml(item)}</span>
                    </label>`;
                  }).join('')}
                </div>
              </div>`;
            }).join('')}
          </div>
        </details>`;
      }).join('')||'<div class="muted" style="padding:12px">No categories match your search.</div>';

      wrap.querySelectorAll('input[type="checkbox"][data-cat-path]').forEach(cb=>{
        cb.addEventListener('change',()=>{
          const path=cb.dataset.catPath;
          const autoParent=document.getElementById('autoSelectParents')?.checked;
          if(cb.checked){
            selected.add(path);
            if(autoParent){
              if(cb.dataset.catParent)selected.add(cb.dataset.catParent);
              if(cb.dataset.catRoot)selected.add(cb.dataset.catRoot);
            }
          }else{
            selected.delete(path);
            const leaf=path.split('>').pop().trim();
            selected.delete(leaf);
          }
          renderChips();
          renderTree();
        });
      });
    };

    const paramWrap=document.getElementById('paramRows');
    const addParamRow=(k='',v='')=>{
      const row=document.createElement('div');
      row.className='bo-param-row';
      row.innerHTML=`<input data-param-key class="form-control" value="${escapeHtml(k)}" placeholder="Parameter name (e.g. RAM)"><input data-param-val class="form-control" value="${escapeHtml(v)}" placeholder="Value (e.g. 8 GB)"><button type="button" class="mini" style="color:#9e3f35">Remove</button>`;
      row.querySelector('button').onclick=()=>row.remove();
      paramWrap.appendChild(row);suggestValues(row.children[1],primary.value,k);
    };
    const defs=await fieldDefinitions();
    const primary=document.getElementById('primaryCatSelect');
    function refreshParams(){
      const saved=Object.fromEntries([...paramWrap.children].map(row=>[row.children[0].value,row.querySelector('[data-param-val]').value]).filter(([k,v])=>k&&v));
      paramWrap.replaceChildren();
      for(const key of new Set(['Brand',...(defs[primary.value]??defaultFields(primary.value)),...Object.keys(saved)]))addParamRow(key,saved[key]||'');
      brandPicker(paramWrap.querySelector('[data-param-val]'),result.products,primary);
    }
    primary.addEventListener('change',refreshParams);
    const existingKeys=Object.keys(currentParams);
    const seedRows=existingKeys.length?existingKeys.map(k=>[k,currentParams[k]]):suggestedParamKeys.slice(0,5).map(k=>[k,'']);
    seedRows.forEach(([k,v])=>addParamRow(k,v));
    document.getElementById('addParamBtn').onclick=()=>addParamRow();
    document.getElementById('catTreeSearch').addEventListener('input',renderTree);

    refreshParams();
    const brandField=[...paramWrap.children].find(row=>row.querySelector('[data-param-key]')?.value==='Brand')?.querySelector('[data-param-val]');
    buyPicker(primary);
    const saveAll=async()=>{
      const statusEl=document.getElementById('catSaveStatus');
      const params={};
      paramWrap.querySelectorAll('.bo-param-row').forEach(r=>{
        const k=r.querySelector('[data-param-key]').value.trim();
        const v=r.querySelector('[data-param-val]').value.trim();
        if(k&&v)params[k]=v;
      });
      const primary_category=document.getElementById('primaryCatSelect').value||p.category;
      const assigned=[...selected];
      if(primary_category&&!assigned.includes(primary_category))assigned.unshift(primary_category);
      if(statusEl)statusEl.textContent='Saving…';
      try{
        await api(`/api/admin/products/${id}/categories`,{
          method:'PUT',
          headers:{'X-CSRF-Token':csrf},
          body:JSON.stringify({primary_category,assigned_categories:assigned,parameters:params,brand:params.Brand||''})
        });
        if(statusEl)statusEl.textContent=`Saved! ${assigned.length} categories & ${Object.keys(params).length} parameters updated.`;
        alert('Categories & Parameters saved! This product now appears in all selected sections on the storefront.');
      }catch(err){
        if(statusEl)statusEl.textContent=err.message;
        alert(err.message);
      }
    };
    document.getElementById('saveCatsTopBtn').onclick=saveAll;
    document.getElementById('saveCatsBottomBtn').onclick=saveAll;

    renderChips();
    renderTree();
  }catch(err){target.innerHTML=`<div class="panel">${escapeHtml(err.message)} <button class="mini" onclick="products()">← Back</button></div>`;}
}
async function orders(){
  const target=adminPanel();target.innerHTML='<div class="panel">Loading orders…</div>';
  try{const r=await api('/api/admin/orders');csrf=r.csrf||csrf;const all=r.orders||[];const statuses=['Pending','Confirmed','Processing','Packed','Shipped','Out for Delivery','Delivered','Cancelled','Returned'];
    target.innerHTML=`<div class="admin-section-head"><div><h2>Orders</h2><p class="muted">Review customer orders and update fulfilment status.</p></div><button class="mini" type="button" data-orders-refresh>Refresh</button></div><div class="admin-toolbar"><input id="adminOrderSearch" type="search" placeholder="Search order ID, customer or phone…"><select id="adminOrderStatus"><option value="">All statuses</option>${statuses.map(x=>`<option>${x}</option>`).join('')}</select><span id="adminOrderCount" class="muted"></span></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Total / Payment</th><th>Update status</th><th>Tracking number</th><th>Save</th><th>Carrier / tracking link / ETA</th><th>Shipment update</th></tr></thead><tbody id="adminOrderRows"></tbody></table></div><div id="adminOrderEmpty" class="admin-empty" hidden>No orders match this search.</div>`;
    const render=()=>{const q=document.getElementById('adminOrderSearch').value.trim().toLowerCase(),status=document.getElementById('adminOrderStatus').value;const rows=all.filter(o=>(!status||o.status===status)&&(!q||`${o.id} ${o.customer_name} ${o.phone} ${o.email||''}`.toLowerCase().includes(q)));document.getElementById('adminOrderRows').innerHTML=rows.map(o=>`<tr><td><strong>${escapeHtml(o.id)}</strong><br><span class="muted">${escapeHtml(adminDate(o.created_at))}</span></td><td>${escapeHtml(o.customer_name)}<br><span class="muted">${escapeHtml(o.phone)}${o.email?` · ${escapeHtml(o.email)}`:''}</span><details class="admin-order-details"><summary>Delivery details</summary><span>${escapeHtml(o.address)}, ${escapeHtml(o.area||'')}, ${escapeHtml(o.city)}, ${escapeHtml(o.state)} ${escapeHtml(o.pincode)}</span></details></td><td><strong>${rupee(o.total)}</strong><br><span class="muted">${escapeHtml(String(o.payment_method||'').toUpperCase())} · ${escapeHtml(o.payment_status||'pending')}</span></td><td><select data-order-status="${escapeHtml(o.id)}">${statuses.map(x=>`<option value="${x}" ${o.status===x?'selected':''}>${x}</option>`).join('')}</select></td><td><input data-order-tracking="${escapeHtml(o.id)}" value="${escapeHtml(o.tracking_number||'')}" placeholder="Optional tracking ID" aria-label="Tracking number for ${escapeHtml(o.id)}"></td><td><button class="mini" type="button" data-save-order="${escapeHtml(o.id)}">Save</button></td><td><input data-ship-carrier="${escapeHtml(o.id)}" value="${escapeHtml(o.shipment?.carrier||'')}" placeholder="Carrier"><input data-ship-url="${escapeHtml(o.id)}" value="${escapeHtml(o.shipment?.tracking_url||'')}" placeholder="Tracking URL (https://…)"><input data-ship-eta="${escapeHtml(o.id)}" type="date" value="${escapeHtml(o.shipment?.estimated_delivery||'')}"></td><td><select data-ship-status="${escapeHtml(o.id)}">${['Label Created','Picked Up','In Transit','Out for Delivery','Delivered','Delivery Exception','RTO'].map(x=>`<option value="${x}" ${(o.shipment?.shipment_status||'Label Created')===x?'selected':''}>${x}</option>`).join('')}</select><input data-ship-desc="${escapeHtml(o.id)}" placeholder="Customer update"><input data-ship-location="${escapeHtml(o.id)}" placeholder="Location (optional)"><button class="mini" type="button" data-save-shipment="${escapeHtml(o.id)}">Save shipment</button></td></tr>`).join('');document.getElementById('adminOrderCount').textContent=`${rows.length} of ${all.length} orders`;document.getElementById('adminOrderEmpty').hidden=rows.length>0;target.querySelectorAll('[data-save-order]').forEach(button=>button.addEventListener('click',async()=>{const id=button.dataset.saveOrder,row=button.closest('tr'),status=row?.querySelector('[data-order-status]')?.value,trackingNumber=row?.querySelector('[data-order-tracking]')?.value||'';button.disabled=true;try{await setStatus(id,status,trackingNumber);const savedOrder=all.find(x=>String(x.id)===String(id));if(savedOrder){savedOrder.status=status;if(trackingNumber.trim())savedOrder.tracking_number=trackingNumber;const trackingInput=button.closest('tr')?.querySelector('[data-order-tracking]');if(trackingInput)trackingInput.value=savedOrder.tracking_number||''}button.textContent='Saved';setTimeout(()=>{if(button.isConnected){button.textContent='Save';button.disabled=false}},900)}catch(error){alert(error.message);button.disabled=false}}))};
    target.querySelectorAll('[data-save-shipment]').forEach(button=>button.addEventListener('click',async()=>{const id=button.dataset.saveShipment;const get=key=>target.querySelector(`[data-${key}=\"${CSS.escape(id)}\"]`)?.value||'';button.disabled=true;try{await api('/api/admin/orders/'+encodeURIComponent(id)+'/shipment',{method:'POST',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({carrier:get('ship-carrier'),trackingUrl:get('ship-url'),estimatedDelivery:get('ship-eta'),status:get('ship-status'),description:get('ship-desc'),location:get('ship-location'),trackingNumber:target.querySelector(`[data-order-tracking=\"${CSS.escape(id)}\"]`)?.value||''})});button.textContent='Saved';await orders();}catch(error){alert(error.message);button.disabled=false}}));
    document.getElementById('adminOrderSearch').addEventListener('input',render);document.getElementById('adminOrderStatus').addEventListener('change',render);target.querySelector('[data-orders-refresh]').addEventListener('click',orders);render();
  }catch(error){target.innerHTML=`<div class="panel" role="alert">${escapeHtml(error.message)} <button class="mini" data-orders-retry>Retry</button></div>`;target.querySelector('[data-orders-retry]')?.addEventListener('click',orders)}
}
async function setStatus(id,status,trackingNumber=''){await api('/api/admin/orders/'+encodeURIComponent(id),{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({status,trackingNumber})})}
async function returnsAdmin(){
  const target=adminPanel();target.innerHTML='<div class="panel">Loading return requests…</div>';
  try{const r=await api('/api/admin/returns');csrf=r.csrf||csrf;const all=r.returns||[];
    target.innerHTML=`<div class="admin-section-head"><div><h2>Returns & Refunds</h2><p class="muted">Review return requests. Only mark a refund complete after it has actually been processed.</p></div><button class="mini" data-returns-refresh>Refresh</button></div>${all.length?all.map(x=>`<article class="panel" style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><strong>${escapeHtml(x.order_id)}</strong><span class="admin-status">${escapeHtml(x.status)}</span></div><p>${escapeHtml(x.customer_name)} · ${escapeHtml(x.phone)} · ${rupee(x.total)}</p><p><strong>${escapeHtml(x.reason)}</strong><br>${escapeHtml(x.details||'No extra details')}</p><p class="muted">Payment: ${escapeHtml(x.payment_method)} / ${escapeHtml(x.payment_status)} · Requested ${escapeHtml(adminDate(x.created_at))}</p><p>${escapeHtml(x.admin_note||'')}</p><div class="admin-toolbar"><select data-return-status="${Number(x.id)}"><option value="approved">Approve</option><option value="rejected">Reject</option><option value="received">Item received</option><option value="refunded">Refund completed</option></select><input data-return-note="${Number(x.id)}" placeholder="Optional customer note" value="${escapeHtml(x.admin_note||'')}"><button class="mini" data-return-save="${Number(x.id)}">Save</button></div></article>`).join(''):'<div class="admin-empty">No return requests yet.</div>'}`;
    target.querySelector('[data-returns-refresh]')?.addEventListener('click',returnsAdmin);
    target.querySelectorAll('[data-return-save]').forEach(button=>button.addEventListener('click',async()=>{const id=Number(button.dataset.returnSave),status=target.querySelector(`[data-return-status="${id}"]`).value,adminNote=target.querySelector(`[data-return-note="${id}"]`).value;const refundConfirmed=status==='refunded'?confirm('Confirm the refund has already been completed with the payment provider or manually?'):false;if(status==='refunded'&&!refundConfirmed)return;button.disabled=true;try{await api('/api/admin/returns/'+id,{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({status,adminNote,refundConfirmed})});await returnsAdmin()}catch(error){alert(error.message);button.disabled=false}}));
  }catch(error){target.innerHTML=`<div class="panel" role="alert">${escapeHtml(error.message)} <button class="mini" type="button" data-returns-retry>Retry</button></div>`;target.querySelector('[data-returns-retry]')?.addEventListener('click',returnsAdmin)}
}
async function coupons(){const r=await api('/api/admin/coupons');csrf=r.csrf||csrf;const target=adminPanel();target.innerHTML=`<div class="admin-section-head"><div><h2>Coupons</h2><p class="muted">Manage promotional codes and their availability.</p></div><button class="btn" type="button" data-add-coupon>+ Add Coupon</button></div>${r.coupons.length?r.coupons.map(c=>`<div class="panel admin-coupon-row"><div><strong>${escapeHtml(c.code)}</strong><div class="muted">${c.type==='percent'?`${Number(c.value)}%`:`${rupee(c.value)}`} off · Min ${rupee(c.min_cart)} · Used ${Number(c.used_count)||0}${c.usage_limit==null?'':` / ${Number(c.usage_limit)}`}</div></div><span class="admin-status">${Number(c.enabled)?'Active':'Disabled'}</span><button class="mini" type="button" data-toggle-coupon="${escapeHtml(c.code)}">${Number(c.enabled)?'Disable':'Enable'}</button></div>`).join(''):'<div class="admin-empty">No coupons created yet.</div>'}`;target.querySelector('[data-add-coupon]')?.addEventListener('click',addCoupon);target.querySelectorAll('[data-toggle-coupon]').forEach(b=>b.addEventListener('click',()=>toggleCoupon(b.dataset.toggleCoupon)))}
async function addCoupon(){const code=prompt('Coupon code');if(!code)return;const type=prompt('Type: percent or fixed','percent')==='fixed'?'fixed':'percent';const value=Number(prompt('Discount value','10'));const minCart=Number(prompt('Minimum cart','499'));const maxDiscount=Number(prompt('Maximum discount','500'));if(!Number.isFinite(value)||value<=0||!Number.isFinite(minCart)||minCart<0||!Number.isFinite(maxDiscount)||maxDiscount<0){alert('Enter valid positive discount values.');return}try{await api('/api/admin/coupons',{method:'POST',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({code:code.trim().toUpperCase(),type,value,minCart,maxDiscount,enabled:true})});await coupons()}catch(error){alert(error.message)}}
async function toggleCoupon(code){try{const r=await api('/api/admin/coupons');const c=r.coupons.find(x=>x.code===code);if(!c)return;await api('/api/admin/coupons/'+encodeURIComponent(code),{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({enabled:!c.enabled,value:Number(c.value),minCart:Number(c.min_cart),maxDiscount:Number(c.max_discount),expiresAt:c.expires_at,usageLimit:c.usage_limit})});await coupons()}catch(error){alert(error.message)}}
async function customers(){const r=await api('/api/admin/customers');csrf=r.csrf||csrf;const target=adminPanel(),all=r.customers||[];target.innerHTML=`<div class="admin-section-head"><div><h2>Customers</h2><p class="muted">Customer information from recorded orders.</p></div><span class="muted">${all.length} records</span></div><div class="admin-toolbar"><input id="adminCustomerSearch" type="search" placeholder="Search name, phone or email…"><span id="adminCustomerCount" class="muted"></span></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Contact</th><th>Orders</th><th>Recorded spend</th><th>Last order</th></tr></thead><tbody id="adminCustomerRows"></tbody></table></div><div id="adminCustomerEmpty" class="admin-empty" hidden>No customers match this search.</div>`;const render=()=>{const q=document.getElementById('adminCustomerSearch').value.trim().toLowerCase();const rows=all.filter(c=>`${c.customer_name} ${c.phone} ${c.email||''}`.toLowerCase().includes(q));document.getElementById('adminCustomerRows').innerHTML=rows.map(c=>`<tr><td><strong>${escapeHtml(c.customer_name)}</strong></td><td>${escapeHtml(c.phone)}<br><span class="muted">${escapeHtml(c.email||'')}</span></td><td>${Number(c.orders)||0}</td><td>${rupee(c.spent)}</td><td>${escapeHtml(adminDate(c.last_order))}</td></tr>`).join('');document.getElementById('adminCustomerCount').textContent=`${rows.length} of ${all.length} customers`;document.getElementById('adminCustomerEmpty').hidden=rows.length>0};document.getElementById('adminCustomerSearch').addEventListener('input',render);render()}
async function settings(){const r=await api('/api/admin/settings');csrf=r.csrf||csrf;const s=r.settings||{},target=adminPanel();target.innerHTML=`<div class="admin-section-head"><div><h2>Store Settings</h2><p class="muted">Update store contact details, shipping and customer policies.</p></div></div><form id="sf" class="formgrid"><label>WhatsApp number<input id="wa" value="${escapeHtml(s.whatsapp||'')}" placeholder="WhatsApp number"></label><label>Phone<input id="phone" value="${escapeHtml(s.phone||'')}" placeholder="Phone"></label><label>Email<input id="email" type="email" value="${escapeHtml(s.email||'')}" placeholder="Email"></label><label>Free shipping threshold (₹)<input id="free" type="number" min="0" value="${Number(s.free_shipping??499)}"></label><label>Shipping fee (₹)<input id="ship" type="number" min="0" value="${Number(s.shipping_fee??49)}"></label><label>Return request window (days)<input id="returnDays" type="number" min="1" max="30" value="${Number(s.returns_window_days??7)}"></label><label>Seller commission (%)<input required type="number" min="0" max="50" step="0.01" id="commission" value="${Number(s.seller_commission_percent??10)}"></label><label class="full">Delivery PIN codes (comma separated, blank for all)<textarea id="deliveryPins">${escapeHtml(s.delivery_pins||'')}</textarea></label><label class="full">Business address<textarea id="addr" rows="3">${escapeHtml(s.address||'')}</textarea></label><label class="full">About the store<textarea id="about" rows="4">${escapeHtml(s.about_text||'')}</textarea></label><label class="full">Shipping policy<textarea id="shipping" rows="3">${escapeHtml(s.shipping_policy||'')}</textarea></label><label class="full">Returns policy<textarea id="returns" rows="3">${escapeHtml(s.returns_policy||'')}</textarea></label><label class="full panel"><input id="cod" type="checkbox" ${s.cod_enabled!=='0'?'checked':''}> Enable COD</label><button class="btn full" type="submit">Save Settings</button><p id="settingsMessage" class="muted full" aria-live="polite"></p></form>`;document.getElementById('sf').onsubmit=async e=>{e.preventDefault();const message=document.getElementById('settingsMessage'),button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;message.textContent='Saving…';try{await api('/api/admin/settings',{method:'PUT',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({delivery_pins:document.getElementById('deliveryPins').value,seller_commission_percent:document.getElementById('commission').value,whatsapp:document.getElementById('wa').value,phone:document.getElementById('phone').value,email:document.getElementById('email').value,free_shipping:document.getElementById('free').value,shipping_fee:document.getElementById('ship').value,returns_window_days:document.getElementById('returnDays').value,address:document.getElementById('addr').value,about_text:document.getElementById('about').value,shipping_policy:document.getElementById('shipping').value,returns_policy:document.getElementById('returns').value,cod_enabled:document.getElementById('cod').checked?'1':'0'})});message.textContent='Settings saved successfully.'}catch(error){message.textContent=error.message}finally{button.disabled=false}}}
async function sellersAdmin(){
  const r=await api('/api/admin/sellers');csrf=r.csrf||csrf;const target=document.getElementById('panel');const safe=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  target.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px"><div><h2>Seller Applications</h2><p class="muted">Approve seller accounts before they can sign in and submit products.</p></div><button class="mini" data-seller-admin-refresh>Refresh</button></div>${r.sellers.length?`<div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>Business</th><th>Contact</th><th>Details</th><th>Status</th><th>Actions</th></tr></thead><tbody>${r.sellers.map(s=>`<tr><td><strong>${safe(s.business_name)}</strong><br><span class="muted">Applied ${safe(new Date(s.created_at).toLocaleDateString('en-IN'))}</span></td><td>${safe(s.contact_name)}<br>${safe(s.email)}<br>${safe(s.phone)}</td><td>GSTIN: ${safe(s.gstin||'Not provided')}<br>${safe(s.address||'No address provided')}</td><td><span class="seller-status status-${safe(s.status)}">${safe(s.status)}</span>${s.status_note?`<br><small>${safe(s.status_note)}</small>`:''}</td><td><div class="seller-admin-actions"><button class="mini" data-edit-seller="${s.id}">Edit & contact</button>${s.status!=='approved'?`<button class="mini" data-seller-admin-action="approve" data-seller-id="${Number(s.id)}">Approve</button>`:''}${s.status!=='rejected'?`<button class="mini" data-seller-admin-action="reject" data-seller-id="${Number(s.id)}">Reject</button>`:''}${s.status==='approved'?`<button class="mini" data-seller-admin-action="suspend" data-seller-id="${Number(s.id)}">Suspend</button>`:''}</div></td></tr>`).join('')}</tbody></table></div>`:'<div class="seller-empty"><h3>No seller applications yet</h3><p>Applications submitted from /seller.html will appear here.</p></div>'}`;
  target.querySelectorAll('[data-edit-seller]').forEach(btn=>btn.onclick=()=>{
    const seller=r.sellers.find(s=>s.id==btn.dataset.editSeller);
    const dialog=document.createElement('dialog');
    dialog.className='application';
    dialog.innerHTML=`<form class="formgrid"><h2 class="full">Edit seller application</h2>
      ${Object.entries({business_name:'Business',contact_name:'Contact person',email:'Login email',phone:'Phone',gstin:'GSTIN (optional)',address:'Address',status_note:'Status note'}).map(([key,label])=>`<label>${label}<input name="${key}" value="${safe(seller[key]||'')}" ${['gstin','address','status_note'].includes(key)?'':'required'}></label>`).join('')}
      <label class="full">Request missing details<textarea rows="3">Hi ${safe(seller.contact_name)}, please share your ${seller.address?'updated business details':'business address'} for your BuyThing seller application.</textarea></label>
      <div class="full"><a class="mini" target="_blank" rel="noopener">Draft email</a> <a class="mini" target="_blank" rel="noopener">Open WhatsApp</a></div>
      <button class="btn">Save application</button><button type="button" class="mini">Cancel</button></form>`;
    document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
    const form=dialog.firstChild,[mail,wa]=form.querySelectorAll('a');
    form.oninput=()=>{
      const body=encodeURIComponent(form.querySelector('textarea').value);
      const phone=form.elements.phone.value.replace(/[^0-9]/g,'');
      mail.href='mailto:'+encodeURIComponent(form.elements.email.value)+'?subject=BuyThing%20seller%20application&body='+body;
      wa.href='https://wa.me/'+(phone.length===10?'91':'')+phone+'?text='+body;
    };
    form.oninput();form.lastElementChild.onclick=()=>dialog.close();
    form.onsubmit=async e=>{
      e.preventDefault();
      try{await api('/api/admin/sellers/'+seller.id,{method:'PUT',headers:{'X-CSRF-Token':csrf},body:JSON.stringify(Object.fromEntries(new FormData(form)))});dialog.close();await sellersAdmin()}
      catch(err){alert(err.message)}
    };
  });
  target.querySelector('[data-seller-admin-refresh]')?.addEventListener('click',sellersAdmin);
  const info=await api('/api/admin/seller-details');const box=document.createElement('div');box.className='panel';
  box.innerHTML='<h3>Seller payment details and password reset</h3>'+info.sellers.map(x=>`<p><strong>${safe(x.business_name)}</strong> · GSTIN ${safe(x.gstin||'missing')}<br>Bank: ${safe([x.account_name,x.account_number,x.ifsc].filter(Boolean).join(', ')||'not added')} · UPI: ${safe(x.upi||'not added')} <button type="button" class="btn btn-sm" data-reset="${x.id}">Reset password</button> <span></span></p>`).join('');
  box.querySelectorAll('[data-reset]').forEach(b=>b.onclick=async()=>{const temp='Bt-'+crypto.randomUUID().slice(0,13);try{await api('/api/admin/sellers/'+b.dataset.reset+'/password',{method:'PUT',headers:{'X-CSRF-Token':info.csrf},body:JSON.stringify({password:temp})});b.nextElementSibling.textContent='Temporary password: '+temp;}catch(e){b.nextElementSibling.textContent=e.message;}});
  target.appendChild(box);
  target.querySelectorAll('[data-seller-admin-action]').forEach(button=>button.addEventListener('click',async()=>{const id=Number(button.dataset.sellerId);const action=button.dataset.sellerAdminAction;let status=action==='approve'?'approved':action==='reject'?'rejected':'suspended';let note='';if(status!=='approved')note=prompt('Optional note for this seller:','')||'';if(!confirm(`${status.charAt(0).toUpperCase()+status.slice(1)} this seller account?`))return;button.disabled=true;try{await api('/api/admin/sellers/'+id,{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({status,note})});await sellersAdmin();}catch(error){alert(error.message);button.disabled=false;}}));
}
async function sellerProductsAdmin(status='pending'){
  const r=await api('/api/admin/seller-products?status='+encodeURIComponent(status));csrf=r.csrf||csrf;const target=document.getElementById('panel');const safe=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  target.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px"><div><h2>Seller Products</h2><p class="muted">Approve products before they become visible in the public catalogue.</p></div><label class="seller-filter-label">Review status <select id="sellerProductFilter"><option value="pending" ${status==='pending'?'selected':''}>Pending</option><option value="approved" ${status==='approved'?'selected':''}>Approved</option><option value="rejected" ${status==='rejected'?'selected':''}>Rejected</option><option value="all" ${status==='all'?'selected':''}>All</option></select></label></div>${r.products.length?`<div class="seller-moderation-list">${r.products.map(p=>`<article class="seller-moderation-card"><div class="seller-moderation-image">${p.image_url?`<img src="${safe(p.image_url)}" alt="${safe(p.name)}">`:'<span>No image</span>'}</div><div class="seller-moderation-body"><div class="seller-card-top"><span class="seller-status status-${safe(p.approval_status)}">${safe(p.approval_status)}</span><span class="muted">Stock ${Number(p.stock)}</span></div><h3>${safe(p.name)}</h3><div class="muted">${safe(p.category)} · ${safe(p.slug)}</div><p>${safe(p.description||'No description provided.')}</p><strong>${rupee(p.price)} <span class="mrp">${rupee(p.mrp)}</span></strong><div class="seller-review-seller"><strong>Seller: ${safe(p.seller_business_name||'Unknown seller')}</strong><br>${safe(p.seller_contact_name||'')} · ${safe(p.seller_email||'')} · ${safe(p.seller_phone||'')}</div>${p.approval_note?`<div class="seller-review-note">Current review note: ${safe(p.approval_note)}</div>`:''}<div class="seller-admin-actions">${p.approval_status!=='approved'?`<button type="button" class="btn" data-product-review="approved" data-product-id="${Number(p.id)}">Approve & publish</button>`:''}${p.approval_status!=='rejected'?`<button type="button" class="mini" data-product-review="rejected" data-product-id="${Number(p.id)}">Reject</button>`:''}</div></div></article>`).join('')}</div>`:'<div class="seller-empty"><h3>Nothing to review</h3><p>No seller products match this status.</p></div>'}`;
  document.getElementById('sellerProductFilter').addEventListener('change',event=>sellerProductsAdmin(event.target.value));
  target.querySelectorAll('[data-product-review]').forEach(button=>button.addEventListener('click',async()=>{const id=Number(button.dataset.productId);const nextStatus=button.dataset.productReview;const note=nextStatus==='rejected'?(prompt('Reason or note for the seller (optional):','')||''):'';if(!confirm(nextStatus==='approved'?'Approve and publish this product?':'Reject this product submission?'))return;button.disabled=true;try{await api('/api/admin/seller-products/'+id+'/approval',{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({status:nextStatus,note})});await sellerProductsAdmin(status);}catch(error){alert(error.message);button.disabled=false;}}));
}
async function payoutsAdmin(){
  const target=adminPanel();target.innerHTML='<div class="panel">Loading seller payouts…</div>';
  try{
    const r=await api('/api/admin/payouts');csrf=r.csrf||csrf;
    const balances=r.balances||[];const payouts=r.payouts||[];const rate=Number(r.commissionRate??10);
    target.innerHTML=`
      <div class="admin-section-head"><div><h2>Seller Commission &amp; Payouts</h2><p class="muted">Current platform commission rate: <strong>${rate}%</strong> (change it in Settings).</p></div><button class="mini" id="payoutRefreshBtn">Refresh</button></div>
      <section class="panel" style="margin-bottom:16px">
        <h3 style="margin-bottom:10px">Record a Seller Payout</h3>
        <form id="adminPayoutForm" class="formgrid">
          <select name="sellerId" required>${balances.length?balances.map(s=>`<option value="${Number(s.id)}">${escapeHtml(s.business_name)} (Balance: ${rupee(s.available_balance)})</option>`).join(''):'<option value="">No sellers yet</option>'}</select>
          <input name="grossAmount" type="number" min="1" step="0.01" required placeholder="Gross sales amount (₹)">
          <input name="commissionRate" type="number" min="0" max="50" step="0.01" value="${rate}" placeholder="Commission %">
          <select name="status"><option value="paid">Mark as Paid</option><option value="pending">Pending</option></select>
          <input name="referenceId" placeholder="UPI / Bank UTR Reference (optional)">
          <input name="note" placeholder="Note (optional)">
          <button class="btn full" type="submit" ${balances.length?'':'disabled'}>Save Payout Record</button>
        </form>
      </section>
      <section class="panel" style="margin-bottom:16px">
        <h3 style="margin-bottom:10px">Seller Balances</h3>
        ${balances.length?`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Seller</th><th>Gross Sales</th><th>Commission (${rate}%)</th><th>Net Payable</th><th>Paid</th><th>Pending</th><th>Available Balance</th></tr></thead><tbody>${balances.map(s=>`<tr><td><strong>${escapeHtml(s.business_name)}</strong><br><span class="muted">${escapeHtml(s.email)}</span></td><td>${rupee(s.gross_sales)}</td><td>${rupee(s.commission_amount)}</td><td>${rupee(s.net_payable)}</td><td>${rupee(s.paid_total)}</td><td>${rupee(s.pending_total)}</td><td><strong>${rupee(s.available_balance)}</strong></td></tr>`).join('')}</tbody></table></div>`:'<div class="admin-empty">No seller accounts yet.</div>'}
      </section>
      <section class="panel">
        <h3 style="margin-bottom:10px">Payout Ledger</h3>
        ${payouts.length?`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Date</th><th>Seller</th><th>Gross</th><th>Commission</th><th>Net</th><th>Status</th><th>Reference</th><th>Action</th></tr></thead><tbody>${payouts.map(p=>`<tr><td>${escapeHtml(adminDate(p.created_at))}</td><td>${escapeHtml(p.business_name)}</td><td>${rupee(p.gross_amount)}</td><td>${rupee(p.commission_amount)}</td><td><strong>${rupee(p.net_amount)}</strong></td><td><span class="status">${escapeHtml(p.status)}</span></td><td>${escapeHtml(p.reference_id||'—')}</td><td>${p.status==='pending'?`<button class="mini" data-mark-paid="${Number(p.id)}">Mark Paid</button>`:''}<button class="mini" data-edit-pay="${p.id}">Edit</button> <button class="mini" data-delete-pay="${p.id}">Delete</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="admin-empty">No payout records yet.</div>'}
      </section>`;
    document.getElementById('payoutRefreshBtn')?.addEventListener('click',payoutsAdmin);
    const form=document.getElementById('adminPayoutForm');
    let editing=null;
    [...form.elements].slice(0,6).forEach((el,i)=>{
      const label=document.createElement('label');
      label.textContent=['Seller','Gross sales (₹)','Commission (%)','Status','Bank / UPI reference','Note'][i];
      el.before(label);label.append(el);
    });
    target.querySelectorAll('[data-edit-pay]').forEach(btn=>btn.onclick=()=>{
      editing=payouts.find(p=>p.id==btn.dataset.editPay);
      const {seller_id,gross_amount,commission_rate,status,reference_id,note}=editing;
      Object.entries({sellerId:seller_id,grossAmount:gross_amount,commissionRate:commission_rate,status,referenceId:reference_id,note}).forEach(([key,v])=>form.elements[key].value=v??'');
      form.elements.sellerId.disabled=true;
      form.previousElementSibling.textContent='Edit payout #'+editing.id;
      form.querySelector('button').textContent='Save changes';
      if(!form.querySelector('.mini')){
        const cancel=document.createElement('button');cancel.className='mini';cancel.type='button';cancel.textContent='Cancel edit';cancel.onclick=payoutsAdmin;form.append(cancel)
      }
      form.scrollIntoView({block:'center'});form.elements.grossAmount.focus();
    });
    target.querySelectorAll('[data-delete-pay]').forEach(btn=>btn.onclick=async()=>{
      if(!confirm('Remove payout #'+btn.dataset.deletePay+' from the ledger and recalculate the balance? This does not reverse a bank transfer.'))return;
      try{await api('/api/admin/payouts/'+btn.dataset.deletePay,{method:'DELETE',headers:{'X-CSRF-Token':csrf}});await payoutsAdmin()}catch(e){alert(e.message)}
    });
    if(form)form.onsubmit=async e=>{
      e.preventDefault();const fd=new FormData(form);
      try{await api('/api/admin/payouts'+(editing?'/'+editing.id:''),{method:editing?'PUT':'POST',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({sellerId:editing?.seller_id??Number(fd.get('sellerId')),grossAmount:Number(fd.get('grossAmount')),commissionRate:Number(fd.get('commissionRate')),status:fd.get('status'),referenceId:fd.get('referenceId'),note:fd.get('note')})});await payoutsAdmin();}
      catch(err){alert(err.message);}
    };
    target.querySelectorAll('[data-mark-paid]').forEach(btn=>btn.onclick=async()=>{
      const ref=prompt('Optional bank/UPI reference ID:')||'';
      try{await api('/api/admin/payouts/'+btn.dataset.markPaid,{method:'PATCH',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({status:'paid',referenceId:ref})});await payoutsAdmin();}
      catch(err){alert(err.message);}
    });
  }catch(e){target.innerHTML=`<div class="panel">${escapeHtml(e.message)}</div>`;}
}
async function paymentsAdmin(){
  const target=adminPanel();target.innerHTML='<div class="panel">Loading payment logs...</div>';
  try{
    const r=await api('/api/admin/orders');csrf=r.csrf||csrf;
    const rows=r.orders||[];
    const total=rows.reduce((s,o)=>s+Number(o.total||0),0);
    target.innerHTML=`<div class="data-card"><div class="eyebrow">Treasury</div><h2 style="font-size:24px;margin-bottom:6px">Payment Logs &amp; GMV</h2><p class="muted" style="margin:0 0 14px">Total recorded order value: <strong>${rupee(total)}</strong> across ${rows.length} transactions.</p><div class="table-wrap"><table class="admin-table"><thead><tr><th>Order ID</th><th>Customer</th><th>Method</th><th>Payment Status</th><th>Order Status</th><th>Amount</th><th>Date</th></tr></thead><tbody>${rows.length?rows.map(o=>`<tr><td><strong>${escapeHtml(o.id)}</strong></td><td>${escapeHtml(o.customer_name)}<br><span class="muted">${escapeHtml(o.phone)}</span></td><td>${escapeHtml(String(o.payment_method||'').toUpperCase())}</td><td><span class="status-pill ${escapeHtml(o.payment_status)}">${escapeHtml(o.payment_status)}</span></td><td><span class="status-pill ${escapeHtml(o.status)}">${escapeHtml(o.status)}</span></td><td><strong>${rupee(o.total)}</strong></td><td>${escapeHtml(adminDate(o.created_at))}</td></tr>`).join(''):'<tr><td colspan="7" class="muted">No payment logs yet.</td></tr>'}</tbody></table></div></div>`;
  }catch(e){target.innerHTML=`<div class="panel">${escapeHtml(e.message)}</div>`;}
}
async function manageFields(){
  const host=adminPanel();
  host.innerHTML='<section class="data-card" id="definitions"><h2>Product Parameters</h2><p>Enter a parameter name and comma-separated choices. Sellers can also type a value. Existing product values are preserved.</p><label>Category<select id="fieldCategory" class="form-control"></select></label><div class="values"></div><button class="mini" id="addField">+ Add parameter</button> <button class="btn" id="saveFields">Save parameters</button><p role="status"></p></section>';
  const primary=host.querySelector('#fieldCategory'),list=host.querySelector('.values'),status=host.querySelector('[role=status]');
  primary.append(...buyCategories.map(c=>new Option(c,c)));primary.value='Mobiles';
  buyPicker(primary);
  function add(key){
    const row=document.createElement('div');row.className='field-pair';
    row.innerHTML='<input aria-label="Parameter name" maxlength="60" placeholder="Parameter name"><input aria-label="Choices" placeholder="Values separated by commas" maxlength="800"><button class="mini">Remove</button>';
    row.firstChild.value=key;row.children[1].value=choicesFor(primary.value,key);row.lastChild.onclick=()=>row.remove();list.append(row);
  }
  try{
    const defs=await fieldDefinitions();
    function draw(){
      status.textContent='';list.replaceChildren();
      (defs[primary.value]??defaultFields(primary.value)).forEach(add);
    }
    primary.addEventListener('change',draw);draw();
    host.querySelector('#addField').onclick=()=>{add('');list.lastChild.firstChild.focus()};
    host.querySelector('#saveFields').onclick=async()=>{
      const category=primary.value,choices=Object.fromEntries([...list.children].map(row=>[row.firstChild.value.trim(),row.children[1].value.trim()]));
      const fields=[...list.children].map(row=>row.firstChild.value.trim()).filter(Boolean);
      try{
        await api('/api/admin/category-fields',{method:'PUT',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({category,fields,choices})});
        categoryChoices[category]=choices;defs[category]=fields;status.textContent='Saved '+fields.length+' fields for '+category;
      }catch(e){status.textContent=e.message}
    };
  }catch(e){status.textContent=e.message}
}

async function categoriesAdmin(){
  const target=adminPanel();target.innerHTML='<div class="panel">Loading master categories...</div>';
  try{
    const r=await api('/api/admin/products');csrf=r.csrf||csrf;
    const counts=new Map();for(const p of (r.products||[])){const c=p.category||'Uncategorized';counts.set(c,(counts.get(c)||0)+1);}
    target.innerHTML=`<div class="data-card"><div class="eyebrow">Taxonomy</div><h2 style="font-size:24px;margin-bottom:6px">Master Categories (${ADMIN_STORE_CATEGORIES.length})</h2><p class="muted" style="margin:0 0 14px">All categories are synced identically across Storefront, Mega-Menu, Seller Central, and Worker API.</p><div class="table-wrap"><table class="admin-table"><thead><tr><th>#</th><th>Category Name</th><th>Active Products</th></tr></thead><tbody>${ADMIN_STORE_CATEGORIES.map((c,i)=>`<tr><td>${i+1}</td><td><strong>${escapeHtml(c)}</strong></td><td>${counts.get(c)||0}</td></tr>`).join('')}</tbody></table></div></div>`;
  }catch(e){target.innerHTML=`<div class="panel">${escapeHtml(e.message)}</div>`;}
}
async function bannersAdmin(){
  const target=adminPanel();target.innerHTML='<div class="panel">Loading Banner CMS...</div>';
  try{
    const r=await api('/api/admin/banners');csrf=r.csrf||csrf;
    const defaults=DEFAULT_HERO_SLIDES;
    const banners=(r.banners&&r.banners.length)?r.banners:defaults;
    target.innerHTML=`<h2>Homepage Banner CMS</h2><p>Scheduled campaigns replace everyday slides on their selected dates, inclusive, in Indian Standard Time. Leave both dates blank for an everyday slide.</p>
    <form id="campaigns"><div id="slides"></div><button class="mini" type="button">+ Add festival or slide</button> <button class="btn">Save homepage banners</button> <output></output></form>`;
    const form=target.querySelector('form'),list=form.querySelector('#slides');
    function add(b={}){
      if(list.children.length>=12)return alert('Maximum 12 slides');
      const card=document.createElement('section');card.className='campaign';
      card.innerHTML=`<div><img alt="Banner preview"><h3></h3><button type="button" class="mini">Remove</button></div><div class="formgrid">
      <label>Festival / label<input name="eyebrow" placeholder="Diwali, Eid, Holi…" maxlength="60"></label>
      <label>Headline<input required name="title" maxlength="120"></label>
      <label class="full">Description<input name="subtitle" maxlength="220"></label>
      <label>Starts<input type="date" name="start"></label><label>Ends<input type="date" name="end"></label>
      <label class="full">Image URL or site path<input required name="image" maxlength="400" pattern="https://.+|/[^/].+"></label>
      <label>Destination<select name="link"></select></label><label>Button text<input name="cta" maxlength="40"></label></div>`;
      const destination=card.querySelector('select');
      destination.append(...[...new Set(['ALL',b.link,...buyCategories].filter(Boolean))].map(c=>new Option(c,c)));
      for(const el of card.querySelectorAll('[name]'))el.value=b[el.name]||(el.name==='link'?'ALL':'');
      card.oninput=()=>{
        const {image,title,start,end}=Object.fromEntries([...card.querySelectorAll('[name]')].map(el=>[el.name,el.value]));
        card.querySelector('h3').textContent=title||'New slide';
        if(/^(https:\/\/|\/[^/])/.test(image))card.querySelector('img').src=image;
        card.querySelector('[name=end]').min=start;
        for(const date of card.querySelectorAll('[type=date]'))date.required=Boolean(start||end);
      };
      card.oninput();card.querySelector('button').onclick=()=>card.remove();list.append(card);
    }
    banners.forEach(add);form.querySelector(':scope > .mini').onclick=()=>add();
    form.onsubmit=async e=>{
      e.preventDefault();
      const slides=[...list.children].map(card=>Object.fromEntries([...card.querySelectorAll('[name]')].map(el=>[el.name,el.value])));
      try{
        await api('/api/admin/banners',{method:'PUT',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({banners:slides})});
        form.querySelector('output').textContent='Saved. The schedule applies on storefront reload.';
      }catch(err){form.querySelector('output').textContent=err.message}
    };
  }catch(e){target.innerHTML=`<div class="panel">${escapeHtml(e.message)}</div>`;}
}
async function logout(){clearInterval(stockTimer);await api('/api/admin/logout',{method:'POST'});login()}boot();

async function launch(){
 const host=adminPanel();
 host.innerHTML='<h2>Launch checks</h2><p>Checking configuration…</p>';
 try{
  const {checks}=await api('/api/admin/readiness');
  host.innerHTML=`<h2>Launch checks</h2><p>Configuration only. Test your accounts before accepting live orders.</p>
   <table class="admin-table">${Object.entries(checks).map(([k,v])=>`<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(String(v))}</td></tr>`).join('')}</table>
   <button class="btn" onclick="launch()">Check again</button> <a href="/sitemap.xml" target="_blank">View sitemap</a><div id="demoReview" class="panel"></div>`;
  const review=host.querySelector('#demoReview');
  const {items}=await api('/api/admin/samples');
  review.innerHTML=`<h3>Review sample inventory (${items.length})</h3><p>Only unchanged starter products with no orders or uploaded photos are listed. Hiding keeps the records.</p>
  <details><summary>Choose products</summary><button class="mini" id="selectDemos">Select all samples</button>
  ${items.map(x=>`<label style="display:block;padding:6px"><input type="checkbox" value="${+x.id}"> ${escapeHtml(x.name)}</label>`).join('')}
  <button class="btn" id="hideDemos">Hide selected samples</button></details>`;
  review.querySelector('#selectDemos').onclick=()=>review.querySelectorAll('input').forEach(el=>el.checked=true);
  review.querySelector('#hideDemos').onclick=async()=>{
    const ids=[...review.querySelectorAll('input:checked')].map(el=>Number(el.value));
    if(!ids.length||!confirm('Hide '+ids.length+' products from the storefront?'))return;
    try{
      const r=await api('/api/admin/samples',{method:'POST',headers:{'X-CSRF-Token':csrf},body:JSON.stringify({ids})});
      alert(r.hidden+' products hidden');launch();
    }catch(e){alert(e.message)}
  };
 }catch(e){host.textContent=e.message}
}
