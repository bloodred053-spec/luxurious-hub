import samples from './samples.js';
import '../public/categories-tree.js';
const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {status, headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
const bad = (message, status=400) => json({error:message}, status);
const text = (value) => value == null ? '' : String(value);
const now = () => new Date().toISOString();
const slugify = (s) => text(s).toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') || ('product-'+Date.now());
const enc = new TextEncoder();
async function sha256(value){const b=await crypto.subtle.digest('SHA-256',enc.encode(value));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function hmac(secret, value){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=await crypto.subtle.sign('HMAC',key,enc.encode(value));return [...new Uint8Array(sig)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function timingSafe(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0;}
function cookieOpts(url, maxAge=2592000){return `Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${url.protocol==='https:'?'; Secure':''}`;}
function cookie(name,value,opts=''){return `${name}=${encodeURIComponent(value)}; ${opts}`;}
function readCookie(request,name){const c=request.headers.get('Cookie')||'';for(const part of c.split(';')){const [k,...v]=part.trim().split('=');if(k===name)return decodeURIComponent(v.join('='));}return null;}
async function adminSession(request,env){const token=readCookie(request,'lh_session');if(!token)return null;const hash=await sha256(token);const row=await env.DB.prepare('SELECT * FROM sessions WHERE token_hash=? AND expires_at>?').bind(hash,now()).first();return row||null;}
async function requireAdmin(request,env){const session=await adminSession(request,env);if(!session)return {response:bad('Unauthorized',401)};const csrf=request.headers.get('X-CSRF-Token');if(['POST','PUT','PATCH','DELETE'].includes(request.method)&&csrf!==session.csrf_token)return {response:bad('Invalid CSRF token',403)};return {session};}
function hexFromBytes(bytes){return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function bytesFromHex(hex){const out=new Uint8Array(hex.length/2);for(let i=0;i<out.length;i++)out[i]=parseInt(hex.slice(i*2,i*2+2),16);return out;}
async function sellerPasswordHash(password,saltHex){const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytesFromHex(saltHex),iterations:100000,hash:'SHA-256'},key,256);return hexFromBytes(bits);}
async function customerSession(request,env){const token=readCookie(request,'lh_customer_session');if(!token)return null;return await env.DB.prepare('SELECT c.id,c.name,c.email,c.phone,cs.token_hash AS session_token_hash,cs.csrf_token,cs.expires_at AS session_expires_at FROM customer_sessions cs JOIN customers c ON c.id=cs.customer_id WHERE cs.token_hash=? AND cs.expires_at>?').bind(await sha256(token),now()).first();}
async function requireCustomer(request,env){const session=await customerSession(request,env);if(!session)return {response:bad('Customer login required.',401)};const csrf=request.headers.get('X-CSRF-Token');if(['POST','PUT','PATCH','DELETE'].includes(request.method)&&csrf!==session.csrf_token)return {response:bad('Invalid CSRF token',403)};return {session};}
async function sellerSession(request,env){const token=readCookie(request,'lh_seller_session');if(!token)return null;const tokenHash=await sha256(token);return await env.DB.prepare(`SELECT s.id,s.business_name,s.contact_name,s.email,s.phone,s.gstin,s.address,s.status,s.status_note,s.created_at,ss.token_hash AS session_token_hash,ss.csrf_token,ss.expires_at AS session_expires_at FROM seller_sessions ss JOIN sellers s ON s.id=ss.seller_id WHERE ss.token_hash=? AND ss.expires_at>? AND s.status='approved'`).bind(tokenHash,now()).first();}
async function requireSeller(request,env){const session=await sellerSession(request,env);if(!session)return {response:bad('Seller login required. Your application must be approved before using the dashboard.',401)};const csrf=request.headers.get('X-CSRF-Token');if(['POST','PUT','PATCH','DELETE'].includes(request.method)&&csrf!==session.csrf_token)return {response:bad('Invalid CSRF token',403)};return {session};}
const SELLER_CATEGORIES=globalThis.buyCategories;
function sellerProductFields(d){const name=text(d?.name).trim().slice(0,160);const category=text(d?.category).trim();const price=Number(d?.price);const mrp=Number(d?.mrp);const stock=Number(d?.stock);const description=text(d?.description).trim().slice(0,5000);let specifications={};try{const input=d?.specifications;if(typeof input==='string'&&input.trim())specifications=JSON.parse(input);else if(input&&typeof input==='object'&&!Array.isArray(input))specifications=input;}catch{return {error:'Specifications must be valid JSON.'};}if(!specifications||typeof specifications!=='object'||Array.isArray(specifications))return {error:'Specifications must be a JSON object.'};if(Array.isArray(specifications.assigned_categories)){
  specifications.assigned_categories=[...new Set(specifications.assigned_categories.filter(x=>SELLER_CATEGORIES.includes(x)||globalThis.lhFlattenCategories().some(entry=>entry.path===x)))].slice(0,120);
}
if(!name)return {error:'Product name is required.'};if(!SELLER_CATEGORIES.includes(category))return {error:'Choose a supported product category.'};if(!Number.isFinite(price)||price<1||!Number.isFinite(mrp)||mrp<price)return {error:'Enter a valid price and MRP (MRP must be at least the selling price).'};if(!Number.isInteger(stock)||stock<0||stock>1000000)return {error:'Stock must be a whole number from 0 to 1,000,000.'};if(JSON.stringify(specifications).length>10000)return {error:'Specifications are too long.'};return {name,category,price:Math.round(price),mrp:Math.round(mrp),stock,description,specifications};}
async function bodyJSON(request){try{return await request.json()}catch{return null}}
async function rateLimited(request,env,scope,limit=8,windowSeconds=900){
  const ip=request.headers.get('CF-Connecting-IP')||'unknown';
  const key=await sha256(`${scope}:${ip}`);
  const cutoff=new Date(Date.now()-windowSeconds*1000).toISOString();
  await env.DB.prepare('DELETE FROM auth_rate_limits WHERE window_started<?').bind(cutoff).run();
  const row=await env.DB.prepare('SELECT attempts,window_started FROM auth_rate_limits WHERE bucket_key=?').bind(key).first();
  if(row&&row.window_started>cutoff&&Number(row.attempts)>=limit)return true;
  if(row&&row.window_started>cutoff)await env.DB.prepare('UPDATE auth_rate_limits SET attempts=attempts+1 WHERE bucket_key=?').bind(key).run();
  else await env.DB.prepare('INSERT INTO auth_rate_limits(bucket_key,attempts,window_started) VALUES(?,1,?) ON CONFLICT(bucket_key) DO UPDATE SET attempts=1,window_started=excluded.window_started').bind(key,now()).run();
  return false;
}
async function validImageFile(file,allowed,maxBytes){
  if(!(file instanceof File)||!file.size||file.size>maxBytes||!allowed.has(file.type))return false;
  const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
  if(file.type==='image/jpeg')return bytes.length>=3&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
  if(file.type==='image/png')return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
  if(file.type==='image/gif')return bytes.length>=6&&String.fromCharCode(...bytes.slice(0,6)).startsWith('GIF8');
  if(file.type==='image/webp')return bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  return false;
}
async function getSettings(env){const rows=await env.DB.prepare('SELECT key,value FROM settings').all();return Object.fromEntries((rows.results||[]).map(r=>[r.key,r.value]));}
async function shipmentForOrder(env,orderId){const shipment=await env.DB.prepare('SELECT carrier,tracking_number,tracking_url,estimated_delivery,shipment_status,updated_at FROM shipments WHERE order_id=?').bind(orderId).first();if(!shipment)return {shipment:null,events:[]};const {results:events=[]}=await env.DB.prepare('SELECT status,description,location,created_at FROM shipment_events WHERE order_id=? ORDER BY id DESC LIMIT 30').bind(orderId).all();return {shipment,events};}
function imageUrl(key){return key ? `/media/${encodeURIComponent(key).replace(/%2F/g,'/')}` : ''}
const IMAGE_SIZE_TYPES = new Set(['large','medium','listing','small']);
const IMAGE_CATEGORY_TYPES = new Set(['product','tech','gallery','lifestyle']);
const IMAGE_STYLE_TYPES = new Set(['none','studio','lifestyle']);
function productOut(r){let specs={};try{specs=JSON.parse(r.specifications||'{}')}catch{};return {...r,id:Number(r.id),price:Number(r.price),mrp:Number(r.mrp),stock:Number(r.stock),rating:Number(r.rating||0),active:Boolean(r.active),specifications:specs,image_url:imageUrl(r.image_key)};}
async function attachImageVariants(env, rows){
  if(!rows.length)return [];
  const ids=[...new Set(rows.map(r=>Number(r.id)))];
  const placeholders=ids.map(()=>'?').join(',');
  let results=[];
  try{({results=[]}=await env.DB.prepare(`SELECT * FROM product_image_variants WHERE product_id IN (${placeholders}) ORDER BY sort_order,id`).bind(...ids).all());}
  catch(e){if(/no such table: product_image_variants/i.test(e?.message||''))return rows.map(row=>{const p=productOut(row);p.image_variants={};p.images={large:p.image_url||'',medium:p.image_url||'',listing:p.image_url||'',small:p.image_url||''};return p;});throw e;}
  const grouped=new Map();
  for(const row of results){
    const pid=Number(row.product_id);if(!grouped.has(pid))grouped.set(pid,{});
    grouped.get(pid)[row.size_type]={url:row.external_url||imageUrl(row.object_key),object_key:row.object_key||null,title:row.title||'',image_type:row.image_type||'product',option_code:row.option_code||'0',sort_order:Number(row.sort_order||0),show_in_slider:Boolean(row.show_in_slider),image_style:row.image_style||'none'};
  }
  return rows.map(row=>{
    const p=productOut(row);const variants=grouped.get(Number(row.id))||{};
    const large=variants.large?.url||p.image_url||'';
    const medium=variants.medium?.url||large;
    const listing=variants.listing?.url||medium||large;
    const small=variants.small?.url||listing||medium||large;
    p.image_variants=variants;p.images={large,medium,listing,small};p.image_url=large;
    return p;
  });
}
async function listProducts(env,url,includeInactive=false){let q="SELECT p.*,s.business_name AS seller_business_name,s.id AS public_seller_id FROM products p LEFT JOIN sellers s ON s.id=p.seller_id";const where=[];const binds=[];const search=(url.searchParams.get('q')||'').trim();const category=(url.searchParams.get('category')||'').trim();if(!includeInactive){where.push('p.active=1');where.push("(p.seller_id IS NULL OR (p.approval_status='approved' AND s.status='approved'))");}for(const word of search.split(/\s+/).filter(Boolean).slice(0,6)){where.push('(p.name LIKE ? OR p.slug LIKE ? OR p.category LIKE ? OR p.description LIKE ? OR p.specifications LIKE ?)');const v=`%${word}%`;binds.push(v,v,v,v,v);}if(where.length)q+=' WHERE '+where.join(' AND ');q+=' ORDER BY p.created_at DESC';let {results=[]}=await env.DB.prepare(q).bind(...binds).all();if(category)results=results.filter(p=>globalThis.lhProductMatchesCategory(p,category));return attachImageVariants(env,results)}
async function createOrder(env,data,paymentMethod,customerId=null){if(!data||!Array.isArray(data.items)||!data.items.length)return bad('Cart is empty');const customer=data.customer||{};for(const k of ['name','phone','address','city','state','pincode'])if(!text(customer[k]).trim())return bad(`Missing ${k}`);if(!/^\d{10}$/.test(text(customer.phone).replace(/\D/g,'')))return bad('Invalid mobile number');if(!/^\d{6}$/.test(text(customer.pincode)))return bad('Invalid pincode');
  if(data.items.length>50)return bad('Too many items in one order.');
  const quantities=new Map();for(const x of data.items){const id=Number(x?.productId),qty=Number(x?.qty);if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(qty)||qty<1||qty>100)return bad('Invalid cart item');quantities.set(id,(quantities.get(id)||0)+qty);}
  const idem=text(data.idempotencyKey).trim().slice(0,128)||crypto.randomUUID();
  const hash=await sha256(JSON.stringify([paymentMethod,customerId,customer,[...quantities],data.couponCode||'']));
  const previous=await env.DB.prepare('SELECT id,status,payment_method,payment_status,razorpay_order_id,total,inventory_released,checkout_hash FROM orders WHERE idempotency_key=?').bind(idem).first();
  if(previous)return previous.checkout_hash===hash?{order:previous}:bad('Checkout key mismatch',409);
  if(customer.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email))return bad('Invalid email');
  const coverage=await service(text(customer.pincode),env,paymentMethod==='cod');
  if(!coverage.available)return bad(coverage.message);
  const ids=[...quantities.keys()];
  const placeholders=ids.map(()=>'?').join(',');const {results:products=[]}=await env.DB.prepare(`SELECT * FROM products WHERE id IN (${placeholders}) AND active=1 AND (seller_id IS NULL OR approval_status='approved')`).bind(...ids).all();const map=new Map(products.map(p=>[Number(p.id),p]));
  let subtotal=0;const items=[];for(const [id,qty] of quantities){const p=map.get(id);if(!p)return bad('One or more products are unavailable.');if(Number(p.stock)<qty)return bad(`Insufficient stock for ${p.name}`);subtotal+=Number(p.price)*qty;items.push({p,qty});}
  let discount=0;let coupon=null;const code=text(data.couponCode).trim().toUpperCase();if(code){coupon=await env.DB.prepare('SELECT * FROM coupons WHERE code=? AND enabled=1').bind(code).first();if(!coupon)return bad('Coupon not found');if(coupon.expires_at&&new Date(coupon.expires_at)<=new Date())return bad('Coupon expired');if(subtotal<Number(coupon.min_cart))return bad(`Minimum cart value is ₹${coupon.min_cart}`);if(coupon.usage_limit!=null&&Number(coupon.used_count)>=Number(coupon.usage_limit))return bad('Coupon usage limit reached');discount=coupon.type==='percent'?Math.min(subtotal*Number(coupon.value)/100,Number(coupon.max_discount||0)||Number.MAX_SAFE_INTEGER):Math.min(Number(coupon.value),Number(coupon.max_discount||0)||Number(coupon.value));}
  const settings=await getSettings(env);const shipping=subtotal>=Number(settings.free_shipping||499)?0:Number(settings.shipping_fee||49);const total=Math.max(0,Math.round(subtotal-discount+shipping));if(!Number.isSafeInteger(total)||total>100000000)return bad('Order total is outside the supported range.');
  if(data.expectedTotal!=null&&Number(data.expectedTotal)!==total)return bad('Price changed. Refresh your cart.',409);
  if(total<1)return bad('Order amount must be positive.');
  const orderId='BT-'+crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();
  try{
    const jobs=[env.DB.prepare(`INSERT INTO orders(checkout_hash,id,idempotency_key,customer_name,phone,email,address,area,landmark,city,state,pincode,subtotal,discount,shipping,total,coupon_code,payment_method,payment_status,status,customer_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(hash,orderId,idem,text(customer.name),text(customer.phone),text(customer.email),text(customer.address),text(customer.area),text(customer.landmark),text(customer.city),text(customer.state),text(customer.pincode),subtotal,Math.round(discount),shipping,total,coupon?.code||null,paymentMethod,'pending',paymentMethod==='cod'?'Confirmed':'Pending',customerId,now(),now())];
    for(const {p,qty} of items)jobs.push(env.DB.prepare('INSERT INTO order_items(order_id,product_id,name_snapshot,price_snapshot,qty,image_key,seller_id) VALUES(?,?,?,?,?,?,?)').bind(orderId,p.id,p.name,p.price,qty,p.image_key||null,p.seller_id||null));
    await env.DB.batch(jobs);
    return {order:{id:orderId,status:paymentMethod==='cod'?'Confirmed':'Pending',payment_method:paymentMethod,total,subtotal,discount,shipping},created:true};
  }catch(e){return bad('Stock, coupon or checkout changed. Refresh before trying again.',409)}
}
async function restoreInventory(env,id){
 await env.DB.prepare("UPDATE orders SET inventory_released=1,release_marker=1,updated_at=? WHERE id=? AND inventory_released=0 AND payment_status<>'captured'").bind(now(),id).run();
}
async function maintenance(env){
 const cutoff=new Date(Date.now()-3600000).toISOString();
 await env.DB.prepare("UPDATE orders SET status='Cancelled',inventory_released=1,release_marker=1,updated_at=? WHERE checkout_hash IS NOT NULL AND payment_method='razorpay' AND payment_status IN ('pending','failed') AND status='Pending' AND created_at<?").bind(now(),cutoff).run();
 if(!env.RESEND_API_KEY||!env.MAIL_FROM)return;
 const {results}=await env.DB.prepare("SELECT q.id,o.id ref,o.email,o.total FROM mail_queue q JOIN orders o ON o.id=q.order_id WHERE q.sent_at IS NULL AND q.attempts<5 AND o.status NOT IN ('Cancelled','Returned') LIMIT 10").all();
 for(const row of results){
   await env.DB.prepare('UPDATE mail_queue SET attempts=attempts+1 WHERE id=?').bind(row.id).run();
   const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'order-'+row.ref},body:JSON.stringify({from:env.MAIL_FROM,to:[row.email],subject:'BuyThing order '+row.ref,text:'Your order '+row.ref+' is confirmed. Total ₹'+row.total+'. Track at https://www.buythingindia.com/?access=track using your order ID and mobile number.'})});
   if(response.ok)await env.DB.prepare('UPDATE mail_queue SET sent_at=? WHERE id=?').bind(now(),row.id).run();
 }
}
async function service(pin,env,cod=false){
 if(!/^[1-9]\d{5}$/.test(pin))return {available:false,message:'Enter a valid six-digit PIN.'};
 const allowed=(await getSettings(env)).delivery_pins?.split(/[\s,]+/).filter(Boolean)||[];
 if(allowed.length&&!allowed.includes(pin))return {available:false,message:'Delivery is currently unavailable at this PIN.'};
 if(!env.SHIPROCKET_TOKEN||!env.PICKUP_PIN)return {available:true,message:allowed.length?'PIN included in delivery area.':'PIN format valid. Delivery subject to courier confirmation.'};
 const url=new URL('https://apiv2.shiprocket.in/v1/external/courier/serviceability/');
 url.search=new URLSearchParams({pickup_postcode:env.PICKUP_PIN,delivery_postcode:pin,weight:'0.5',cod:cod?'1':'0'});
 const r=await fetch(url,{headers:{Authorization:'Bearer '+env.SHIPROCKET_TOKEN}});
 if(!r.ok)return {available:false,message:'Courier check unavailable. Please contact support.'};
 const ok=Boolean((await r.json()).data?.available_courier_companies?.length);
 return {available:ok,message:ok?'Courier coverage found. Final availability depends on parcel and payment method.':'No courier coverage found.'};
}
function razorpayAuth(env){return `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`;}
async function razorpayOrder(env,orderId,amount){if(!env.RAZORPAY_KEY_ID||!env.RAZORPAY_KEY_SECRET)return null;const res=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{Authorization:razorpayAuth(env),'content-type':'application/json'},body:JSON.stringify({amount:Math.round(amount*100),currency:'INR',receipt:orderId,notes:{internal_order_id:orderId}})});if(!res.ok)throw new Error('Razorpay order creation failed');return res.json();}
async function razorpayPayment(env,paymentId){const res=await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,{headers:{Authorization:razorpayAuth(env)}});if(!res.ok)throw new Error('Unable to confirm payment with Razorpay');return res.json();}
async function withHeaders(response){const h=new Headers(response.headers);h.set('x-content-type-options','nosniff');h.set('referrer-policy','strict-origin-when-cross-origin');h.set('x-frame-options','SAMEORIGIN');h.set('permissions-policy','camera=(),microphone=(),geolocation=()');h.set('content-security-policy',"default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self' https://checkout.razorpay.com; connect-src 'self' https://api.razorpay.com; frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com; object-src 'none'; base-uri 'self'; form-action 'self';");return new Response(response.body,{status:response.status,headers:h});}
export default {async scheduled(event,env){await maintenance(env)},async fetch(request,env){const url=new URL(request.url);try{
  if(url.pathname==='/api/delivery')return json(await service(url.searchParams.get('pin')||'',env));
  if(url.pathname==='/sitemap.xml'){
    const {results}=await env.DB.prepare("SELECT id FROM products WHERE active=1 AND (seller_id IS NULL OR (approval_status='approved' AND seller_id IN (SELECT id FROM sellers WHERE status='approved')))").all();
    const paths=['/',...results.map(p=>'/product?id='+p.id),...SELLER_CATEGORIES.map(c=>'/?category='+encodeURIComponent(c))];
    return new Response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>https://www.buythingindia.com'+path+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml'}});
  }
  if(url.pathname.startsWith('/api/')){
    if(request.method==='GET'&&url.pathname==='/api/config'){const s=await getSettings(env);return json({storeName:'BuyThing',email:s.email,phone:s.phone,address:s.address,shipping:s.shipping_policy,returns:s.returns_policy,about:s.about_text,privacy:s.privacy_policy,terms:s.terms_policy,grievance:s.grievance_policy,tagline:s.tagline||'THE EVERYDAY EDIT',whatsapp:s.whatsapp||'',freeShipping:Number(s.free_shipping||499),shippingFee:Number(s.shipping_fee||49),codEnabled:s.cod_enabled!=='0',onlinePaymentEnabled:Boolean(env.RAZORPAY_KEY_ID&&env.RAZORPAY_KEY_SECRET&&env.RAZORPAY_WEBHOOK_SECRET)})}
    if(request.method==='GET'&&url.pathname==='/api/category-fields'){
      const {results}=await env.DB.prepare('SELECT category,fields,choices FROM category_fields').all();
      return json({choices:Object.fromEntries(results.map(r=>[r.category,JSON.parse(r.choices)])),definitions:Object.fromEntries(results.map(r=>[r.category,JSON.parse(r.fields)]))});
    }
    if(request.method==='GET'&&url.pathname==='/api/categories')return json({categories:SELLER_CATEGORIES,tree:globalThis.LH_CATEGORY_TREE,sections:globalThis.buySections});
    if(request.method==='GET'&&url.pathname==='/api/banners'){
      const s=await getSettings(env);let banners=[];
      try{if(s.homepage_banners_json)banners=JSON.parse(s.homepage_banners_json);}catch{banners=[];}
      const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
      const slides=Array.isArray(banners)?banners:[];
      const featured=slides.filter(b=>b.start&&b.start<=today&&today<=b.end);
      return json({banners:featured.length?featured:slides.filter(b=>!b.start)});
    }
    if(request.method==='GET'&&url.pathname==='/api/products')return json({products:await listProducts(env,url,false)});
    if(request.method==='GET'&&/^\/api\/stores\/\d+$/.test(url.pathname)){const sellerId=Number(url.pathname.split('/').pop());const seller=await env.DB.prepare("SELECT id,business_name,contact_name,address,created_at FROM sellers WHERE id=? AND status='approved'").bind(sellerId).first();if(!seller)return bad('Store not found',404);const {results=[]}=await env.DB.prepare("SELECT * FROM products WHERE seller_id=? AND active=1 AND approval_status='approved' ORDER BY created_at DESC").bind(sellerId).all();return json({store:{id:Number(seller.id),business_name:seller.business_name,address:seller.address,created_at:seller.created_at},products:await attachImageVariants(env,results)}); }
    if(request.method==='GET'&&/^\/api\/products\/[^/]+\/reviews$/.test(url.pathname)){
      const pid=Number(url.pathname.split('/')[3]);
      if(!Number.isSafeInteger(pid)||pid<1)return bad('Invalid product ID',400);
      try{
        const {results=[]}=await env.DB.prepare('SELECT id,customer_name,rating,title,comment,verified_purchase,created_at FROM product_reviews WHERE product_id=? ORDER BY created_at DESC LIMIT 100').bind(pid).all();
        const counts={1:0,2:0,3:0,4:0,5:0};
        let sum=0;for(const r of results){const rt=Math.min(5,Math.max(1,Number(r.rating)||0));counts[rt]++;sum+=rt;}
        const avg=results.length?Math.round((sum/results.length)*10)/10:0;
        return json({reviews:results.map(r=>({...r,rating:Number(r.rating),verified_purchase:Boolean(r.verified_purchase)})),summary:{average:avg,count:results.length,breakdown:counts}});
      }catch(e){
        if(/no such table: product_reviews/i.test(e?.message||''))return json({reviews:[],summary:{average:0,count:0,breakdown:{1:0,2:0,3:0,4:0,5:0}}});
        throw e;
      }
    }
    if(request.method==='POST'&&/^\/api\/products\/[^/]+\/reviews$/.test(url.pathname)){
      const a=await requireCustomer(request,env);if(a.response)return a.response;
      const pid=Number(url.pathname.split('/')[3]);
      if(!Number.isSafeInteger(pid)||pid<1)return bad('Invalid product ID',400);
      const product=await env.DB.prepare('SELECT id FROM products WHERE id=? AND active=1').bind(pid).first();
      if(!product)return bad('Product not found',404);
      const d=await bodyJSON(request)||{};
      const rating=Math.round(Number(d.rating));
      const title=text(d.title).trim().slice(0,120);
      const comment=text(d.comment).trim().slice(0,1500);
      if(!Number.isInteger(rating)||rating<1||rating>5)return bad('Please choose a rating between 1 and 5 stars.');
      if(!comment)return bad('Please write a short review comment.');
      const bought=await env.DB.prepare('SELECT oi.id FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.customer_id=? AND oi.product_id=? LIMIT 1').bind(a.session.id,pid).first();
      const verified=bought?1:0;
      await env.DB.prepare('INSERT INTO product_reviews(product_id,customer_id,customer_name,rating,title,comment,verified_purchase,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(product_id,customer_id) DO UPDATE SET customer_name=excluded.customer_name,rating=excluded.rating,title=excluded.title,comment=excluded.comment,verified_purchase=excluded.verified_purchase,updated_at=excluded.updated_at').bind(pid,a.session.id,a.session.name,rating,title,comment,verified,now(),now()).run();
      const stats=await env.DB.prepare('SELECT AVG(rating) AS avg_rating FROM product_reviews WHERE product_id=?').bind(pid).first();
      await env.DB.prepare('UPDATE products SET rating=?,updated_at=? WHERE id=?').bind(Math.round(Number(stats?.avg_rating||0)*10)/10,now(),pid).run();
      return json({ok:true,verifiedPurchase:Boolean(verified),averageRating:Math.round(Number(stats?.avg_rating||0)*10)/10},201);
    }
    if(request.method==='GET'&&url.pathname.startsWith('/api/products/')){const identifier=decodeURIComponent(url.pathname.split('/').pop());const p=/^\d+$/.test(identifier)?await env.DB.prepare("SELECT p.*,s.business_name AS seller_business_name,s.id AS public_seller_id FROM products p LEFT JOIN sellers s ON s.id=p.seller_id WHERE p.id=? AND p.active=1 AND (p.seller_id IS NULL OR (p.approval_status='approved' AND s.status='approved'))").bind(Number(identifier)).first():await env.DB.prepare("SELECT p.*,s.business_name AS seller_business_name,s.id AS public_seller_id FROM products p LEFT JOIN sellers s ON s.id=p.seller_id WHERE p.slug=? AND p.active=1 AND (p.seller_id IS NULL OR (p.approval_status='approved' AND s.status='approved'))").bind(identifier).first();if(!p)return bad('Product not found',404);return json({product:(await attachImageVariants(env,[p]))[0]});}
    if(request.method==='POST'&&url.pathname==='/api/coupons/validate'){const d=await bodyJSON(request);const c=await env.DB.prepare('SELECT * FROM coupons WHERE code=? AND enabled=1').bind(text(d?.code).trim().toUpperCase()).first();if(!c)return bad('Coupon not found',404);const subtotal=Number(d?.subtotal||0);if(c.expires_at&&new Date(c.expires_at)<=new Date())return bad('Coupon expired');if(subtotal<Number(c.min_cart))return bad(`Minimum cart value is ₹${c.min_cart}`);if(c.usage_limit!=null&&Number(c.used_count)>=Number(c.usage_limit))return bad('Coupon usage limit reached');const discount=c.type==='percent'?Math.min(subtotal*Number(c.value)/100,Number(c.max_discount||0)||Number.MAX_SAFE_INTEGER):Math.min(Number(c.value),Number(c.max_discount||0)||Number(c.value));return json({code:c.code,type:c.type,value:Number(c.value),discount:Math.round(discount)});}
    if(request.method==='POST'&&url.pathname==='/api/customer/register'){if(await rateLimited(request,env,'customer-register',5,3600))return bad('Too many registration attempts. Please try again later.',429);const d=await bodyJSON(request)||{};const name=text(d.name).trim().slice(0,120),email=text(d.email).trim().toLowerCase(),phone=text(d.phone).replace(/\D/g,'').slice(-10),password=text(d.password);if(!name)return bad('Enter your name.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return bad('Enter a valid email address.');if(!/^\d{10}$/.test(phone))return bad('Enter a valid 10-digit mobile number.');if(password.length<10)return bad('Password must be at least 10 characters long.');const saltHex=hexFromBytes(crypto.getRandomValues(new Uint8Array(16)));const passwordHash=await sellerPasswordHash(password,saltHex);try{const r=await env.DB.prepare('INSERT INTO customers(name,email,phone,password_hash,password_salt,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').bind(name,email,phone,passwordHash,saltHex,now(),now()).run();const token=crypto.randomUUID()+crypto.randomUUID(),csrf=crypto.randomUUID();await env.DB.prepare('INSERT INTO customer_sessions(token_hash,csrf_token,customer_id,expires_at) VALUES(?,?,?,?)').bind(await sha256(token),csrf,r.meta.last_row_id,new Date(Date.now()+30*864e5).toISOString()).run();return json({ok:true,csrf,customer:{id:r.meta.last_row_id,name,email,phone}},201,{'Set-Cookie':cookie('lh_customer_session',token,cookieOpts(url))});}catch(e){if(/unique|constraint/i.test(e?.message||''))return bad('An account with this email already exists. Please sign in.',409);throw e;}}
    if(request.method==='POST'&&url.pathname==='/api/customer/login'){if(await rateLimited(request,env,'customer-login',8,900))return bad('Too many login attempts. Please try again in 15 minutes.',429);const d=await bodyJSON(request)||{};const email=text(d.email).trim().toLowerCase(),password=text(d.password);if(!email||!password)return bad('Enter your email and password.');const c=await env.DB.prepare('SELECT id,name,email,phone,password_hash,password_salt FROM customers WHERE email=?').bind(email).first();if(!c||!timingSafe(await sellerPasswordHash(password,c.password_salt),c.password_hash))return bad('Invalid email or password.',401);const token=crypto.randomUUID()+crypto.randomUUID(),csrf=crypto.randomUUID();await env.DB.prepare('INSERT INTO customer_sessions(token_hash,csrf_token,customer_id,expires_at) VALUES(?,?,?,?)').bind(await sha256(token),csrf,c.id,new Date(Date.now()+30*864e5).toISOString()).run();return json({ok:true,csrf,customer:{id:c.id,name:c.name,email:c.email,phone:c.phone}},200,{'Set-Cookie':cookie('lh_customer_session',token,cookieOpts(url))});}
    if(request.method==='GET'&&url.pathname==='/api/customer/session'){const c=await customerSession(request,env);return json({authenticated:Boolean(c),csrf:c?.csrf_token||null,customer:c?{id:c.id,name:c.name,email:c.email,phone:c.phone}:null});}
    if(request.method==='POST'&&url.pathname==='/api/customer/logout'){const token=readCookie(request,'lh_customer_session');if(token)await env.DB.prepare('DELETE FROM customer_sessions WHERE token_hash=?').bind(await sha256(token)).run();return json({ok:true},200,{'Set-Cookie':cookie('lh_customer_session','',cookieOpts(url,0))});}
    if(request.method==='GET'&&url.pathname==='/api/customer/addresses'){
      const a=await requireCustomer(request,env);if(a.response)return a.response;
      try{
        const {results=[]}=await env.DB.prepare('SELECT * FROM customer_addresses WHERE customer_id=? ORDER BY is_default DESC,id DESC LIMIT 20').bind(a.session.id).all();
        return json({addresses:results.map(x=>({...x,is_default:Boolean(x.is_default)})),csrf:a.session.csrf_token});
      }catch(e){
        if(/no such table: customer_addresses/i.test(e?.message||''))return json({addresses:[],csrf:a.session.csrf_token});
        throw e;
      }
    }
    if(request.method==='POST'&&url.pathname==='/api/customer/addresses'){
      const a=await requireCustomer(request,env);if(a.response)return a.response;
      const d=await bodyJSON(request)||{};
      const label=text(d.label||'Home').trim().slice(0,40)||'Home';
      const fullName=text(d.full_name||d.name).trim().slice(0,120);
      const phone=text(d.phone).replace(/\D/g,'').slice(-10);
      const address=text(d.address).trim().slice(0,300);
      const area=text(d.area).trim().slice(0,150);
      const landmark=text(d.landmark).trim().slice(0,150);
      const city=text(d.city).trim().slice(0,100);
      const state=text(d.state).trim().slice(0,100);
      const pincode=text(d.pincode).replace(/\D/g,'').slice(0,6);
      const isDefault=d.is_default?1:0;
      if(!fullName||!address||!city||!state)return bad('Fill in name, address, city and state.');
      if(!/^\d{10}$/.test(phone))return bad('Enter a valid 10-digit mobile number.');
      if(!/^\d{6}$/.test(pincode))return bad('Enter a valid 6-digit pincode.');
      if(isDefault)await env.DB.prepare('UPDATE customer_addresses SET is_default=0 WHERE customer_id=?').bind(a.session.id).run();
      const r=await env.DB.prepare('INSERT INTO customer_addresses(customer_id,label,full_name,phone,address,area,landmark,city,state,pincode,is_default,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(a.session.id,label,fullName,phone,address,area,landmark,city,state,pincode,isDefault,now(),now()).run();
      return json({ok:true,id:r.meta?.last_row_id},201);
    }
    if(request.method==='PATCH'&&/^\/api\/customer\/addresses\/\d+\/default$/.test(url.pathname)){
      const a=await requireCustomer(request,env);if(a.response)return a.response;
      const id=Number(url.pathname.split('/')[4]);
      const exists=await env.DB.prepare('SELECT id FROM customer_addresses WHERE id=? AND customer_id=?').bind(id,a.session.id).first();
      if(!exists)return bad('Address not found.',404);
      await env.DB.prepare('UPDATE customer_addresses SET is_default=0 WHERE customer_id=?').bind(a.session.id).run();
      await env.DB.prepare('UPDATE customer_addresses SET is_default=1,updated_at=? WHERE id=? AND customer_id=?').bind(now(),id,a.session.id).run();
      return json({ok:true});
    }
    if(request.method==='DELETE'&&/^\/api\/customer\/addresses\/\d+$/.test(url.pathname)){
      const a=await requireCustomer(request,env);if(a.response)return a.response;
      const id=Number(url.pathname.split('/').pop());
      await env.DB.prepare('DELETE FROM customer_addresses WHERE id=? AND customer_id=?').bind(id,a.session.id).run();
      return json({ok:true});
    }
    if(request.method==='GET'&&url.pathname==='/api/customer/orders'){const a=await requireCustomer(request,env);if(a.response)return a.response;const {results=[]}=await env.DB.prepare('SELECT id,status,payment_method,payment_status,total,created_at,updated_at,delivered_at,tracking_number FROM orders WHERE customer_id=? ORDER BY created_at DESC LIMIT 100').bind(a.session.id).all();const orders=[];for(const o of results){const {results:items=[]}=await env.DB.prepare('SELECT product_id,name_snapshot,qty,price_snapshot FROM order_items WHERE order_id=?').bind(o.id).all();const ret=await env.DB.prepare('SELECT id,status,reason,details,admin_note,created_at FROM return_requests WHERE order_id=?').bind(o.id).first();const tracking=await shipmentForOrder(env,o.id);orders.push({...o,total:Number(o.total),items,returnRequest:ret||null,...tracking});}return json({orders,csrf:a.session.csrf_token});}
    if(request.method==='GET'&&/^\/api\/customer\/orders\/[^/]+\/invoice$/.test(url.pathname)){
      const a=await requireCustomer(request,env);if(a.response)return a.response;
      const orderId=decodeURIComponent(url.pathname.split('/')[4]);
      const o=await env.DB.prepare('SELECT * FROM orders WHERE id=? AND customer_id=?').bind(orderId,a.session.id).first();
      if(!o)return bad('Order not found.',404);
      const {results:items=[]}=await env.DB.prepare('SELECT product_id,name_snapshot,qty,price_snapshot FROM order_items WHERE order_id=?').bind(orderId).all();
      const s=await getSettings(env);
      return json({invoice:{orderId:o.id,createdAt:o.created_at,status:o.status,paymentMethod:o.payment_method,paymentStatus:o.payment_status,subtotal:Number(o.subtotal),discount:Number(o.discount),shipping:Number(o.shipping),total:Number(o.total),couponCode:o.coupon_code||null,customer:{name:o.customer_name,phone:o.phone,email:o.email,address:o.address,area:o.area,landmark:o.landmark,city:o.city,state:o.state,pincode:o.pincode},items:items.map(i=>({name:i.name_snapshot,qty:Number(i.qty),price:Number(i.price_snapshot),total:Number(i.qty)*Number(i.price_snapshot)})),store:{name:s.store_name||'BuyThing',address:s.address||'',phone:s.phone||'',email:s.email||'',whatsapp:s.whatsapp||''}}});
    }
    if(request.method==='POST'&&url.pathname==='/api/customer/returns'){const a=await requireCustomer(request,env);if(a.response)return a.response;const d=await bodyJSON(request)||{};const orderId=text(d.orderId).trim(),reason=text(d.reason).trim().slice(0,80),details=text(d.details).trim().slice(0,1000);if(!orderId||!['Damaged item','Wrong item','Missing item','Not as described','Other'].includes(reason))return bad('Choose a valid return reason.');const order=await env.DB.prepare('SELECT id,status,delivered_at,updated_at,payment_status FROM orders WHERE id=? AND customer_id=?').bind(orderId,a.session.id).first();if(!order)return bad('Order not found in your account.',404);if(order.status!=='Delivered')return bad('A return can only be requested after delivery.');const deliveredAt=order.delivered_at||order.updated_at;const configuredDays=Number((await getSettings(env)).returns_window_days||7);const days=Number.isFinite(configuredDays)?Math.trunc(Math.min(30,Math.max(1,configuredDays))):7;if(Date.now()-new Date(deliveredAt).getTime()>days*864e5)return bad(`The ${days}-day return request window has passed. Contact store support if you need help.`,409);try{await env.DB.prepare('INSERT INTO return_requests(order_id,customer_id,reason,details,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(orderId,a.session.id,reason,details,now(),now()).run();return json({ok:true,message:'Return request submitted. The store team will review it.'},201);}catch(e){if(/unique|constraint/i.test(e?.message||''))return bad('A return request already exists for this order.',409);throw e;}}
    if(request.method==='POST'&&url.pathname==='/api/orders'){if((await getSettings(env)).cod_enabled==='0')return bad('COD unavailable',409);const c=await customerSession(request,env);const result=await createOrder(env,await bodyJSON(request),'cod',c?.id||null);if(result instanceof Response)return result;if(result.response)return result.response;return json(result);}
    if(request.method==='GET'&&/^\/api\/orders\/[^/]+\/invoice$/.test(url.pathname)){
      const orderId=decodeURIComponent(url.pathname.split('/')[3]);
      const phone=url.searchParams.get('phone')||'';
      if(!phone)return bad('Mobile number required',401);
      const o=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(orderId).first();
      if(!o||o.phone!==phone)return bad('Order not found',404);
      const {results:items=[]}=await env.DB.prepare('SELECT product_id,name_snapshot,qty,price_snapshot FROM order_items WHERE order_id=?').bind(orderId).all();
      const s=await getSettings(env);
      return json({invoice:{orderId:o.id,createdAt:o.created_at,status:o.status,paymentMethod:o.payment_method,paymentStatus:o.payment_status,subtotal:Number(o.subtotal),discount:Number(o.discount),shipping:Number(o.shipping),total:Number(o.total),couponCode:o.coupon_code||null,customer:{name:o.customer_name,phone:o.phone,email:o.email,address:o.address,area:o.area,landmark:o.landmark,city:o.city,state:o.state,pincode:o.pincode},items:items.map(i=>({name:i.name_snapshot,qty:Number(i.qty),price:Number(i.price_snapshot),total:Number(i.qty)*Number(i.price_snapshot)})),store:{name:s.store_name||'BuyThing',address:s.address||'',phone:s.phone||'',email:s.email||'',whatsapp:s.whatsapp||''}}});
    }
    if(request.method==='GET'&&url.pathname.startsWith('/api/orders/')){const id=decodeURIComponent(url.pathname.split('/').pop());const phone=url.searchParams.get('phone')||'';const o=await env.DB.prepare('SELECT id,status,payment_method,payment_status,total,created_at,tracking_number,customer_name,phone FROM orders WHERE id=?').bind(id).first();if(!o)return bad('Order not found',404);if(phone&&o.phone!==phone)return bad('Order not found',404);if(!phone)return bad('Mobile number required',401);const {results:items=[]}=await env.DB.prepare('SELECT product_id,name_snapshot,qty,price_snapshot FROM order_items WHERE order_id=?').bind(id).all();const tracking=await shipmentForOrder(env,id);return json({order:{...o,total:Number(o.total),items,...tracking}});}
    if(request.method==='POST'&&url.pathname==='/api/payment/create'){
      if(!env.RAZORPAY_KEY_ID||!env.RAZORPAY_KEY_SECRET||!env.RAZORPAY_WEBHOOK_SECRET)return bad('Online payment is not configured',503);
      const c=await customerSession(request,env);const result=await createOrder(env,await bodyJSON(request),'razorpay',c?.id||null);if(result instanceof Response)return result;if(result.response)return result.response;
      let order=result.order;
      if(order.payment_status==='captured')return bad('This order has already been paid.',409);
      if(order.status==='Cancelled'||Number(order.inventory_released))return bad('This order is no longer payable. Please start a new checkout.',409);
      if(order.razorpay_order_id)return json({keyId:env.RAZORPAY_KEY_ID,orderId:order.id,razorpayOrderId:order.razorpay_order_id,amount:Number(order.total),currency:'INR'});
      let rzp;try{rzp=await razorpayOrder(env,order.id,Number(order.total));}catch(e){await env.DB.prepare("UPDATE orders SET status='Cancelled',payment_status='failed',updated_at=? WHERE id=? AND payment_status<>'captured'").bind(now(),order.id).run();await restoreInventory(env,order.id);return bad(e.message||'Payment order creation failed',502);}
      await env.DB.prepare('UPDATE orders SET razorpay_order_id=?,updated_at=? WHERE id=? AND payment_status<>?').bind(rzp.id,now(),order.id,'captured').run();
      return json({keyId:env.RAZORPAY_KEY_ID,orderId:order.id,razorpayOrderId:rzp.id,amount:Number(order.total),currency:'INR'});
    }
    if(request.method==='POST'&&url.pathname==='/api/payment/verify'){
      if(!env.RAZORPAY_KEY_SECRET||!env.RAZORPAY_KEY_ID)return bad('Payment verification unavailable',503);
      const d=await bodyJSON(request);if(!d?.orderId||!d?.razorpay_order_id||!d?.razorpay_payment_id||!d?.razorpay_signature)return bad('Payment details are incomplete.');
      const o=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(text(d.orderId)).first();if(!o||o.razorpay_order_id!==text(d.razorpay_order_id))return bad('Invalid payment order',400);
      const expected=await hmac(env.RAZORPAY_KEY_SECRET,`${d.razorpay_order_id}|${d.razorpay_payment_id}`);if(!timingSafe(expected,text(d.razorpay_signature)))return bad('Invalid payment signature',400);
      if(o.payment_status==='captured'&&o.razorpay_payment_id===text(d.razorpay_payment_id))return json({ok:true,orderId:o.id,paymentStatus:'captured'});
      if(o.status==='Cancelled'||Number(o.inventory_released))return bad('This order is no longer payable. Please contact store support.',409);
      let payment;try{payment=await razorpayPayment(env,text(d.razorpay_payment_id));}catch{return bad('Payment could not be confirmed with the payment provider. Please contact support before retrying.',502);}
      if(payment.order_id!==o.razorpay_order_id||Number(payment.amount)!==Math.round(Number(o.total)*100)||payment.currency!=='INR'||payment.status!=='captured')return bad('Payment details do not match this order or payment is not captured.',409);
      await env.DB.prepare("UPDATE orders SET razorpay_payment_id=?,payment_status='captured',status=CASE WHEN status='Pending' THEN 'Confirmed' ELSE status END,updated_at=? WHERE id=? AND payment_status<>'captured'").bind(text(d.razorpay_payment_id),now(),o.id).run();
      return json({ok:true,orderId:o.id,paymentStatus:'captured'});
    }
    if(request.method==='POST'&&url.pathname==='/api/webhooks/razorpay'){
      const raw=await request.text();if(raw.length>1024*1024)return bad('Webhook payload is too large.',413);
      if(!env.RAZORPAY_WEBHOOK_SECRET)return bad('Webhook secret not configured',503);
      const sig=request.headers.get('x-razorpay-signature')||'';const expected=await hmac(env.RAZORPAY_WEBHOOK_SECRET,raw);if(!timingSafe(expected,sig))return bad('Invalid webhook signature',400);
      let data;try{data=JSON.parse(raw);}catch{return bad('Invalid webhook payload.');}
      const eventId=request.headers.get('x-razorpay-event-id')||await sha256(raw+sig);
      const payment=data?.payload?.payment?.entity;const rzpOrder=payment?.order_id;
      if(payment&&rzpOrder){
        const order=await env.DB.prepare('SELECT * FROM orders WHERE razorpay_order_id=?').bind(rzpOrder).first();
        if(order){
          const validAmount=Number(payment.amount)===Math.round(Number(order.total)*100)&&payment.currency==='INR';
          if((data.event==='payment.captured'||data.event==='order.paid')&&validAmount&&payment.status==='captured'){
            await env.DB.prepare("UPDATE orders SET payment_status='captured',status=CASE WHEN status='Pending' THEN 'Confirmed' ELSE status END,razorpay_payment_id=COALESCE(?,razorpay_payment_id),updated_at=? WHERE id=? AND payment_status<>'captured'").bind(payment.id||null,now(),order.id).run();
          }else if(data.event==='payment.failed'&&validAmount&&order.payment_status!=='captured'){
            await env.DB.prepare("UPDATE orders SET payment_status='failed',updated_at=? WHERE id=? AND payment_status<>'captured'").bind(now(),order.id).run();
          }
        }
      }
      try{await env.DB.prepare('INSERT INTO webhook_events(event_id,event_type) VALUES(?,?)').bind(eventId,text(data.event||'unknown').slice(0,100)).run();}catch(e){if(!/unique|constraint/i.test(e?.message||''))throw e;}
      return json({ok:true});
    }
    if(url.pathname.startsWith('/api/seller/')){
      if(request.method==='POST'&&url.pathname==='/api/seller/register'){
        if(await rateLimited(request,env,'seller-register',5,3600))return bad('Too many registration attempts. Please try again later.',429);
        const d=await bodyJSON(request)||{};
        const businessName=text(d.businessName).trim().slice(0,160);
        const contactName=text(d.contactName).trim().slice(0,120);
        const email=text(d.email).trim().toLowerCase();
        const phone=text(d.phone).replace(/\D/g,'').slice(-10);
        const gstin=text(d.gstin).trim().toUpperCase();
        const address=text(d.address).trim().slice(0,600);
        const password=text(d.password);
        if(!businessName||!contactName)return bad('Business name and contact name are required.');
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return bad('Enter a valid email address.');
        if(!/^\d{10}$/.test(phone))return bad('Enter a valid 10-digit Indian mobile number.');
        if(gstin&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]{3}$/.test(gstin))return bad('Check your GSTIN or leave it blank.');
        if(password.length<10)return bad('Password must be at least 10 characters long.');
        const existing=await env.DB.prepare('SELECT id FROM sellers WHERE email=?').bind(email).first();
        if(existing)return bad('An account with this email already exists. Use Seller Login or contact the store admin.',409);
        const salt=crypto.getRandomValues(new Uint8Array(16));const saltHex=hexFromBytes(salt);const passwordHash=await sellerPasswordHash(password,saltHex);
        try{
          const result=await env.DB.prepare('INSERT INTO sellers(business_name,contact_name,email,phone,gstin,address,password_hash,password_salt,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(businessName,contactName,email,phone,gstin,address,passwordHash,saltHex,'pending',now(),now()).run();
          return json({ok:true,id:result.meta?.last_row_id||null,status:'pending',message:'Application submitted. The store admin must approve your seller account before you can sign in.'},201);
        }catch(e){
          // Guard against two submissions racing for the same unique email.
          if(/unique|constraint/i.test(e?.message||''))return bad('An account with this email already exists.',409);
          throw e;
        }
      }
      if(request.method==='POST'&&url.pathname==='/api/seller/login'){
        if(await rateLimited(request,env,'seller-login',8,900))return bad('Too many login attempts. Please try again in 15 minutes.',429);
        const d=await bodyJSON(request)||{};const email=text(d.email).trim().toLowerCase();const password=text(d.password);
        if(!email||!password)return bad('Enter your email and password.');
        const seller=await env.DB.prepare('SELECT id,business_name,contact_name,email,phone,gstin,address,password_hash,password_salt,status,status_note FROM sellers WHERE email=?').bind(email).first();
        if(!seller)return bad('Invalid email or password.',401);
        const candidate=await sellerPasswordHash(password,seller.password_salt);
        if(!timingSafe(candidate,seller.password_hash))return bad('Invalid email or password.',401);
        if(seller.status==='pending')return bad('Your seller application is waiting for admin approval.',403);
        if(seller.status==='rejected')return bad(seller.status_note||'Your seller application was not approved. Contact the store admin for details.',403);
        if(seller.status!=='approved')return bad('Your seller account is currently suspended. Contact the store admin.',403);
        const token=crypto.randomUUID()+crypto.randomUUID();const csrf=crypto.randomUUID();
        await env.DB.prepare('INSERT INTO seller_sessions(token_hash,csrf_token,seller_id,expires_at) VALUES(?,?,?,?)').bind(await sha256(token),csrf,seller.id,new Date(Date.now()+30*864e5).toISOString()).run();
        return json({ok:true,csrf,seller:{id:seller.id,business_name:seller.business_name,contact_name:seller.contact_name,email:seller.email,status:seller.status}},200,{'Set-Cookie':cookie('lh_seller_session',token,cookieOpts(url))});
      }
      if(request.method==='GET'&&url.pathname==='/api/seller/session'){
        const s=await sellerSession(request,env);
        return json({authenticated:Boolean(s),csrf:s?.csrf_token||null,seller:s?{id:s.id,business_name:s.business_name,contact_name:s.contact_name,email:s.email,phone:s.phone,gstin:s.gstin,address:s.address,status:s.status,created_at:s.created_at}:null});
      }
      if(request.method==='POST'&&url.pathname==='/api/seller/logout'){
        const token=readCookie(request,'lh_seller_session');if(token)await env.DB.prepare('DELETE FROM seller_sessions WHERE token_hash=?').bind(await sha256(token)).run();
        return json({ok:true},200,{'Set-Cookie':cookie('lh_seller_session','',cookieOpts(url,0))});
      }
      const sellerAuth=await requireSeller(request,env);if(sellerAuth.response)return sellerAuth.response;const seller=sellerAuth.session;
      if(request.method==='GET'&&url.pathname==='/api/seller/products'){
        const {results=[]}=await env.DB.prepare('SELECT * FROM products WHERE seller_id=? ORDER BY updated_at DESC, id DESC').bind(seller.id).all();
        return json({products:await attachImageVariants(env,results),csrf:seller.csrf_token});
      }
      if(request.method==='POST'&&url.pathname==='/api/seller/products'){
        const d=await bodyJSON(request)||{};const f=sellerProductFields(d);if(f.error)return bad(f.error);
        const slug=`${slugify(f.name)}-s${seller.id}-${crypto.randomUUID().split('-')[0]}`;
        const result=await env.DB.prepare("INSERT INTO products(slug,name,category,price,mrp,stock,tag,rating,description,specifications,active,seller_id,approval_status,approval_note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,0,?,?,0,?,'pending','',?,?)").bind(slug,f.name,f.category,f.price,f.mrp,f.stock,'Seller',f.description,JSON.stringify(f.specifications),seller.id,now(),now()).run();
        return json({ok:true,id:result.meta?.last_row_id,approval_status:'pending',message:'Product submitted for admin review.'},201);
      }
      if(request.method==='PUT'&&/^\/api\/seller\/products\/\d+$/.test(url.pathname)){
        const id=Number(url.pathname.split('/').pop());const existing=await env.DB.prepare('SELECT * FROM products WHERE id=? AND seller_id=?').bind(id,seller.id).first();if(!existing)return bad('Product not found.',404);
        const d=await bodyJSON(request)||{};const f=sellerProductFields(d);if(f.error)return bad(f.error);
        const slug=`${slugify(f.name)}-s${seller.id}-${crypto.randomUUID().split('-')[0]}`;
        await env.DB.prepare("UPDATE products SET slug=?,name=?,category=?,price=?,mrp=?,stock=?,tag='Seller',description=?,specifications=?,active=0,approval_status='pending',approval_note='',updated_at=? WHERE id=? AND seller_id=?").bind(slug,f.name,f.category,f.price,f.mrp,f.stock,f.description,JSON.stringify(f.specifications),now(),id,seller.id).run();
        return json({ok:true,id,approval_status:'pending',message:'Your changes were saved and sent for admin review. The listing will be hidden until approval.'});
      }
      if(request.method==='POST'&&/^\/api\/seller\/products\/\d+\/image$/.test(url.pathname)){
        const id=Number(url.pathname.split('/')[4]);const product=await env.DB.prepare('SELECT id FROM products WHERE id=? AND seller_id=?').bind(id,seller.id).first();if(!product)return bad('Product not found.',404);
        const form=await request.formData();const file=form.get('file');if(!(file instanceof File)||!file.size)return bad('Choose a product image.');
        const allowed=new Set(['image/jpeg','image/png','image/webp','image/gif']);if(!await validImageFile(file,allowed,5*1024*1024))return bad('Use a valid JPG, PNG, WebP or GIF image up to 5 MB.');
        const ext=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[file.type];const key=`seller-products/${seller.id}/${id}/${crypto.randomUUID()}.${ext}`;
        await env.IMAGES.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type,cacheControl:'public, max-age=31536000, immutable'}});
        await env.DB.prepare('UPDATE products SET image_key=?,updated_at=? WHERE id=? AND seller_id=?').bind(key,now(),id,seller.id).run();
        await env.DB.prepare('INSERT INTO product_images(product_id,object_key,alt_text,sort_order) VALUES(?,?,?,0)').bind(id,key,text(form.get('alt')||'Product image').slice(0,200)).run();
        return json({ok:true,image_url:imageUrl(key),message:'Image uploaded.'},201);
      }
      if(request.method==='GET'&&url.pathname==='/api/seller/orders'){
        const {results=[]}=await env.DB.prepare(`SELECT oi.id AS item_id,oi.order_id,oi.name_snapshot,oi.price_snapshot,oi.qty,oi.seller_status,oi.seller_tracking_number,o.customer_name,o.phone,o.email,o.address,o.area,o.landmark,o.city,o.state,o.pincode,o.payment_method,o.payment_status,o.status AS order_status,o.created_at,sh.carrier AS shipment_carrier,sh.tracking_url AS shipment_tracking_url,sh.shipment_status FROM order_items oi JOIN orders o ON o.id=oi.order_id LEFT JOIN shipments sh ON sh.order_id=oi.order_id WHERE oi.seller_id=? ORDER BY o.created_at DESC,oi.id DESC LIMIT 500`).bind(seller.id).all();
        return json({orders:results.map(x=>({...x,price_snapshot:Number(x.price_snapshot),qty:Number(x.qty)})),csrf:seller.csrf_token});
      }
      if(request.method==='PATCH'&&/^\/api\/seller\/orders\/\d+$/.test(url.pathname)){
        const id=Number(url.pathname.split('/').pop());const d=await bodyJSON(request)||{};const status=text(d.status);
        if(!['Accepted','Packed','Shipped','In Transit','Out for Delivery','Delivered'].includes(status))return bad('Invalid fulfilment status.');
        const row=await env.DB.prepare('SELECT oi.id,oi.order_id,o.status AS order_status,o.payment_method,o.payment_status FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.id=? AND oi.seller_id=?').bind(id,seller.id).first();
        if(!row)return bad('Order item not found.',404);if(row.payment_method==='razorpay'&&row.payment_status!=='captured')return bad('Payment not captured',409);
        if(['Cancelled','Returned'].includes(row.order_status))return bad('This order has been cancelled or returned.');
        const carrier=text(d.carrier).trim().slice(0,60)||'Shiprocket';
        const tracking=text(d.trackingNumber).trim().slice(0,120);
        const trackingUrl=tracking?(carrier.toLowerCase().includes('delhivery')?`https://www.delhivery.com/track/package/${encodeURIComponent(tracking)}`:`https://shiprocket.co/tracking/${encodeURIComponent(tracking)}`):'';
        await env.DB.prepare("UPDATE order_items SET seller_status=?,seller_tracking_number=CASE WHEN ?<>'' THEN ? ELSE seller_tracking_number END WHERE id=? AND seller_id=?").bind(status,tracking,tracking,id,seller.id).run();
        const shipStatusMap={Accepted:'Label Created',Packed:'Label Created',Shipped:'Picked Up','In Transit':'In Transit','Out for Delivery':'Out for Delivery',Delivered:'Delivered'};
        const shipStatus=shipStatusMap[status]||'Label Created';
        try{
          const parts=await env.DB.prepare('SELECT COUNT(DISTINCT COALESCE(seller_id,0)) AS n FROM order_items WHERE order_id=?').bind(row.order_id).first();
          if(Number(parts?.n)>1)await env.DB.prepare("INSERT OR IGNORE INTO shipments(order_id,carrier,tracking_number,tracking_url,estimated_delivery,shipment_status,updated_at) VALUES(?,'Multiple sellers','','','','Label Created',?)").bind(row.order_id,now()).run();
          else await env.DB.prepare('INSERT INTO shipments(order_id,carrier,tracking_number,tracking_url,estimated_delivery,shipment_status,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(order_id) DO UPDATE SET carrier=excluded.carrier,tracking_number=CASE WHEN excluded.tracking_number<>\'\' THEN excluded.tracking_number ELSE shipments.tracking_number END,tracking_url=CASE WHEN excluded.tracking_url<>\'\' THEN excluded.tracking_url ELSE shipments.tracking_url END,shipment_status=excluded.shipment_status,updated_at=excluded.updated_at').bind(row.order_id,carrier,tracking,trackingUrl,text(d.estimatedDelivery).trim().slice(0,60),shipStatus,now()).run();
          await env.DB.prepare('INSERT INTO shipment_events(order_id,status,description,location,created_at) VALUES(?,?,?,?,?)').bind(row.order_id,shipStatus,`${carrier}: Status updated to ${status}${tracking?` (AWB: ${tracking})`:''}.`,seller.business_name||'',now()).run();
        }catch(e){if(!/no such table: shipments/i.test(e?.message||''))console.error(e);}
        return json({ok:true,status,carrier,trackingNumber:tracking,trackingUrl});
      }
      if(url.pathname==='/api/seller/details'){
        if(request.method==='GET'){const details=await env.DB.prepare('SELECT account_name,account_number,ifsc,upi FROM seller_details WHERE seller_id=?').bind(seller.id).first();return json({details:details||{},csrf:seller.csrf_token});}
        if(request.method==='PUT'){
          const d=await bodyJSON(request)||{};const name=text(d.account_name).trim().slice(0,120),acc=text(d.account_number).replace(/\s/g,''),ifsc=text(d.ifsc).trim().toUpperCase(),upi=text(d.upi).trim().slice(0,100);
          if((name||acc||ifsc)&&!(name&&/^\d{9,18}$/.test(acc)&&/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)))return bad('Enter account holder name, 9 to 18 digit account number and a valid IFSC.');
          if(upi&&!/^[\w.-]+@[\w.-]+$/.test(upi))return bad('Enter a valid UPI ID.');
          if(!acc&&!upi)return bad('Add a bank account or a UPI ID.');
          await env.DB.prepare('INSERT INTO seller_details(seller_id,account_name,account_number,ifsc,upi,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(seller_id) DO UPDATE SET account_name=excluded.account_name,account_number=excluded.account_number,ifsc=excluded.ifsc,upi=excluded.upi,updated_at=excluded.updated_at').bind(seller.id,name,acc,ifsc,upi,now()).run();
          return json({ok:true});
        }
      }
      if(request.method==='PATCH'&&url.pathname==='/api/seller/profile'){
        const d=await bodyJSON(request)||{};
        const businessName=text(d.business_name||seller.business_name).trim().slice(0,140);
        const contactName=text(d.contact_name||seller.contact_name).trim().slice(0,120);
        const phone=text(d.phone||seller.phone).replace(/\D/g,'').slice(-10);
        const gstin=text(d.gstin??seller.gstin).trim().toUpperCase().slice(0,20);
        const address=text(d.address??seller.address).trim().slice(0,400);
        if(gstin&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]{3}$/.test(gstin))return bad('Check your GSTIN or leave it blank.');
        if(!businessName||!contactName)return bad('Business name and contact person are required.');
        if(!/^\d{10}$/.test(phone))return bad('Enter a valid 10-digit mobile number.');
        if(gstin&&!/^[0-9A-Z]{15}$/.test(gstin))return bad('Enter a 15-character GSTIN or leave it blank.');
        await env.DB.prepare('UPDATE sellers SET business_name=?,contact_name=?,phone=?,gstin=?,address=?,updated_at=? WHERE id=?').bind(businessName,contactName,phone,gstin,address,now(),seller.id).run();
        return json({ok:true,seller:{...seller,business_name:businessName,contact_name:contactName,phone,gstin,address}});
      }
      if(request.method==='PATCH'&&/^\/api\/seller\/stock\/\d+$/.test(url.pathname)){
        const {stock,previous}=await bodyJSON(request)||{};
        if(!Number.isSafeInteger(stock)||stock<0||stock>999999||!Number.isSafeInteger(previous))return bad('Invalid quantity');
        const r=await env.DB.prepare('UPDATE products SET stock=?,updated_at=? WHERE id=? AND seller_id=? AND stock=?').bind(stock,now(),Number(url.pathname.split('/').pop()),seller.id,previous).run();
        return r.meta.changes?json({ok:true}):bad('Stock changed. Reload your inventory.',409);
      }
      if(request.method==='GET'&&url.pathname==='/api/seller/payouts'){
        const settings=await getSettings(env);
        const rate=Math.min(50,Math.max(0,Number(settings.seller_commission_percent??10)));
        const sales=await env.DB.prepare("SELECT COALESCE(SUM(oi.price_snapshot*oi.qty),0) AS gross FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE oi.seller_id=? AND o.status='Delivered' AND (o.payment_method='cod' OR o.payment_status='captured')").bind(seller.id).first();
        const gross=Number(sales?.gross||0);
        const commission=Math.round(gross*rate)/100;
        const netTotal=Math.max(0,Math.round((gross-commission)*100)/100);
        let payouts=[];let paidTotal=0;let pendingTotal=0;
        try{
          const r=await env.DB.prepare('SELECT * FROM seller_payouts WHERE seller_id=? AND deleted_at IS NULL ORDER BY created_at DESC').bind(seller.id).all();
          payouts=r.results||[];
          for(const p of payouts){if(p.status==='paid')paidTotal+=Number(p.net_amount||0);if(p.status==='pending')pendingTotal+=Number(p.net_amount||0);}
        }catch(e){if(!/no such table: seller_payouts/i.test(e?.message||''))throw e;}
        return json({summary:{grossSales:gross,commissionRate:rate,commissionAmount:commission,netPayable:netTotal,paidTotal:Math.round(paidTotal*100)/100,pendingPayouts:Math.round(pendingTotal*100)/100,availableBalance:Math.max(0,Math.round((netTotal-paidTotal-pendingTotal)*100)/100)},payouts,csrf:seller.csrf_token});
      }
      return bad('Not found',404);
    }
    if(request.method==='POST'&&url.pathname==='/api/admin/login'){if(await rateLimited(request,env,'admin-login',6,900))return bad('Too many login attempts. Please try again in 15 minutes.',429);const d=await bodyJSON(request);if(!env.ADMIN_USERNAME||!env.ADMIN_PASSWORD)return bad('Admin credentials are not configured',503);const u=text(d?.username),p=text(d?.password);if(!timingSafe(await sha256(u),await sha256(env.ADMIN_USERNAME))||!timingSafe(await sha256(p),await sha256(env.ADMIN_PASSWORD)))return bad('Invalid credentials',401);const token=crypto.randomUUID()+crypto.randomUUID();const csrf=crypto.randomUUID();await env.DB.prepare('INSERT INTO sessions(token_hash,csrf_token,username,expires_at) VALUES(?,?,?,?)').bind(await sha256(token),csrf,u,new Date(Date.now()+30*864e5).toISOString()).run();return json({ok:true,csrf},200,{'Set-Cookie':cookie('lh_session',token,cookieOpts(url))});}
    if(request.method==='GET'&&url.pathname==='/api/admin/session'){const s=await adminSession(request,env);return json({authenticated:Boolean(s),csrf:s?.csrf_token||null,username:s?.username||null});}
    if(request.method==='POST'&&url.pathname==='/api/admin/logout'){const token=readCookie(request,'lh_session');if(token)await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(token)).run();return json({ok:true},200,{'Set-Cookie':cookie('lh_session','',cookieOpts(url,0))});}
    const auth=await requireAdmin(request,env);if(auth.response)return auth.response;
    if(url.pathname==='/api/admin/samples'){
      const base=`seller_id IS NULL AND active=1 AND image_key IS NULL AND updated_at=created_at
       AND NOT EXISTS (SELECT 1 FROM product_image_variants WHERE product_id=products.id)
       AND NOT EXISTS (SELECT 1 FROM order_items WHERE product_id=products.id)`;
      const keys=['slug','name','category','price','mrp','stock','description','specifications'];
      const {results}=await env.DB.prepare('SELECT id,'+keys.join(',')+' FROM products WHERE '+base).all();
      const demos=results.filter(p=>samples.some(row=>keys.every((k,i)=>p[k]===row[i])));
      if(request.method==='GET')return json({items:demos.map(({id,name})=>({id,name}))});
      if(request.method==='POST'){
        const {ids}=await bodyJSON(request);
        if(!Array.isArray(ids))return bad('Choose sample products');
        const jobs=demos.filter(p=>ids.includes(p.id)).map(p=>env.DB.prepare('UPDATE products SET active=0 WHERE id=? AND '+base+' AND '+keys.map(k=>k+'=?').join(' AND ')).bind(p.id,...keys.map(k=>p[k])));
        const changes=jobs.length?await env.DB.batch(jobs):[];
        return json({hidden:changes.reduce((n,x)=>n+x.meta.changes,0)});
      }
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/readiness'){
      const queue=await env.DB.prepare('SELECT count(*) n FROM mail_queue WHERE sent_at IS NULL').first();
      const issues=await env.DB.prepare("SELECT id FROM orders WHERE inventory_released=1 AND payment_status='captured' LIMIT 50").all();
      const settings=await getSettings(env);
      return json({checks:{
        'Razorpay':env.RAZORPAY_KEY_SECRET&&env.RAZORPAY_KEY_ID?(env.RAZORPAY_KEY_ID.startsWith('rzp_live_')?'Live keys present':'Test keys present'):'Missing keys',
        'Payment webhook':env.RAZORPAY_WEBHOOK_SECRET?'Secret present':'Missing secret',
        'Cash on delivery':settings.cod_enabled==='0'?'Off':'On',
        'Shiprocket coverage':env.SHIPROCKET_TOKEN&&env.PICKUP_PIN?'Configured':'Manual dispatch',
        'Order email':env.RESEND_API_KEY&&env.MAIL_FROM?'Configured':'Missing sender or key',
        'Unsent emails':queue.n,'Support email':settings.email||'Missing',
        'Captured after release · review refunds':issues.results.map(x=>x.id).join(', ')||'None'
      }});
    }
    if(request.method==='PUT'&&url.pathname==='/api/admin/category-fields'){
      const {category,fields,choices={}}=await bodyJSON(request)||{};
      if(!SELLER_CATEGORIES.includes(category)||!Array.isArray(fields)||fields.length>60)return bad('Select a category and up to 60 fields.');
      const names=fields.map(k=>text(k).trim());
      if(names.some(k=>!k||k.length>60||['__proto__','constructor','prototype','brand'].includes(k.toLowerCase()))||new Set(names.map(k=>k.toLowerCase())).size!==names.length)return bad('Use distinct field names. Brand is already provided.');
      const options=Object.fromEntries(names.map(k=>[k,text(choices?.[k]).trim().slice(0,800)]));
      await env.DB.prepare('INSERT INTO category_fields(category,fields,choices) VALUES(?,?,?) ON CONFLICT(category) DO UPDATE SET fields=excluded.fields,choices=excluded.choices').bind(category,JSON.stringify(names),JSON.stringify(options)).run();
      return json({ok:true});
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/payouts'){
      const settings=await getSettings(env);
      const rate=Math.min(50,Math.max(0,Number(settings.seller_commission_percent??10)));
      const {results:sellers=[]}=await env.DB.prepare("SELECT s.id,s.business_name,s.email,s.status,COALESCE(SUM(CASE WHEN o.status='Delivered' AND (o.payment_method='cod' OR o.payment_status='captured') THEN oi.price_snapshot*oi.qty ELSE 0 END),0) AS gross_sales FROM sellers s LEFT JOIN order_items oi ON oi.seller_id=s.id LEFT JOIN orders o ON o.id=oi.order_id GROUP BY s.id ORDER BY gross_sales DESC,s.id DESC").all();
      let payouts=[];
      try{({results:payouts=[]}=await env.DB.prepare('SELECT sp.*,s.business_name FROM seller_payouts sp JOIN sellers s ON s.id=sp.seller_id WHERE sp.deleted_at IS NULL ORDER BY sp.created_at DESC').all());}
      catch(e){if(!/no such table: seller_payouts/i.test(e?.message||''))throw e;}
      const paidBySeller=new Map();const pendingBySeller=new Map();
      for(const p of payouts){const sid=Number(p.seller_id);if(p.status==='paid')paidBySeller.set(sid,(paidBySeller.get(sid)||0)+Number(p.net_amount||0));if(p.status==='pending')pendingBySeller.set(sid,(pendingBySeller.get(sid)||0)+Number(p.net_amount||0));}
      const balances=sellers.map(s=>{const gross=Number(s.gross_sales||0);const comm=Math.round(gross*rate)/100;const net=Math.max(0,Math.round((gross-comm)*100)/100);const paid=Math.round((paidBySeller.get(Number(s.id))||0)*100)/100;const pending=Math.round((pendingBySeller.get(Number(s.id))||0)*100)/100;return {id:Number(s.id),business_name:s.business_name,email:s.email,status:s.status,gross_sales:gross,commission_amount:comm,net_payable:net,paid_total:paid,pending_total:pending,available_balance:Math.max(0,Math.round((net-paid-pending)*100)/100)};});
      return json({commissionRate:rate,balances,payouts,csrf:auth.session.csrf_token});
    }
    if(request.method==='PUT'&&/^\/api\/admin\/sellers\/\d+$/.test(url.pathname)){
      const id=Number(url.pathname.split('/').pop()),d=await bodyJSON(request);
      const [business,contact,email,phone,gst,address,note]=['business_name','contact_name','email','phone','gstin','address','status_note'].map(k=>text(d[k]).trim());
      if(!business||!contact||!/^\S+@\S+\.\S+$/.test(email)||!/^\d{10,15}$/.test(phone.replace(/[ +()-]/g,''))||(gst&&!/^[0-9A-Z]{15}$/i.test(gst)))return bad('Check business, contact, email, phone and optional GSTIN.');
      if(await env.DB.prepare('SELECT id FROM sellers WHERE email=? AND id<>?').bind(email.toLowerCase(),id).first())return bad('Email already in use.');
      const result=await env.DB.prepare('UPDATE sellers SET business_name=?,contact_name=?,email=?,phone=?,gstin=?,address=?,status_note=?,updated_at=? WHERE id=?').bind(business,contact,email.toLowerCase(),phone,gst.toUpperCase(),address,note,now(),id).run();
      return result.meta.changes?json({ok:true}):bad('Seller not found',404);
    }
    const payoutId=/^\/api\/admin\/payouts\/(\d+)$/.exec(url.pathname)?.[1];
    if(payoutId&&request.method==='DELETE'){
      const r=await env.DB.prepare('UPDATE seller_payouts SET deleted_at=? WHERE id=? AND deleted_at IS NULL').bind(now(),payoutId).run();
      return r.meta.changes?json({ok:true}):bad('Record not found',404);
    }
    if((request.method==='POST'&&url.pathname==='/api/admin/payouts')||(request.method==='PUT'&&payoutId)){
      const d=await bodyJSON(request)||{};
      const sellerId=Number(d.sellerId);
      const gross=Number(d.grossAmount);
      const settings=await getSettings(env);
      const rate=d.commissionRate!=null?Math.min(50,Math.max(0,Number(d.commissionRate)||0)):Math.min(50,Math.max(0,Number(settings.seller_commission_percent??10)));
      if(!Number.isSafeInteger(sellerId)||sellerId<1)return bad('Choose a valid seller.');
      if(!Number.isFinite(gross)||gross<=0)return bad('Enter a valid payout gross amount.');
      const comm=Math.round(gross*rate)/100;
      const net=Math.max(0,Math.round((gross-comm)*100)/100);
      const status=d.status==='paid'?'paid':'pending';
      const ref=text(d.referenceId).trim().slice(0,120);
      const note=text(d.note).trim().slice(0,500);
      if(payoutId){
        const r=await env.DB.prepare("UPDATE seller_payouts SET gross_amount=?,commission_rate=?,commission_amount=?,net_amount=?,status=?,reference_id=?,note=?,paid_at=CASE WHEN ?='paid' THEN COALESCE(paid_at,?) ELSE NULL END WHERE id=? AND seller_id=? AND deleted_at IS NULL").bind(gross,rate,comm,net,status,ref,note,status,now(),payoutId,sellerId).run();
        return r.meta.changes?json({ok:true}):bad('Record not found',404);
      }
      const r=await env.DB.prepare('INSERT INTO seller_payouts(seller_id,gross_amount,commission_rate,commission_amount,net_amount,status,reference_id,note,created_at,paid_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(sellerId,gross,rate,comm,net,status,ref,note,now(),status==='paid'?now():null).run();
      return json({ok:true,id:r.meta?.last_row_id,netAmount:net},201);
    }
    if(request.method==='PATCH'&&/^\/api\/admin\/payouts\/\d+$/.test(url.pathname)){
      const id=Number(url.pathname.split('/').pop());
      const d=await bodyJSON(request)||{};
      const status=text(d.status);
      if(!['pending','paid','cancelled'].includes(status))return bad('Invalid payout status.');
      const ref=text(d.referenceId).trim().slice(0,120);
      await env.DB.prepare("UPDATE seller_payouts SET status=?,reference_id=CASE WHEN ?<>'' THEN ? ELSE reference_id END,paid_at=CASE WHEN ?='paid' THEN COALESCE(paid_at,?) ELSE paid_at END WHERE id=?").bind(status,ref,ref,status,now(),id).run();
      return json({ok:true});
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/seller-details'){const {results=[]}=await env.DB.prepare('SELECT s.id,s.business_name,s.gstin,d.account_name,d.account_number,d.ifsc,d.upi FROM sellers s LEFT JOIN seller_details d ON d.seller_id=s.id ORDER BY s.business_name').all();return json({sellers:results,csrf:auth.session.csrf_token});}
    if(request.method==='PUT'&&/^\/api\/admin\/sellers\/\d+\/password$/.test(url.pathname)){
      const id=Number(url.pathname.split('/')[4]),password=text((await bodyJSON(request))?.password);
      if(password.length<10)return bad('Password must be at least 10 characters long.');
      const salt=hexFromBytes(crypto.getRandomValues(new Uint8Array(16)));
      const r=await env.DB.prepare('UPDATE sellers SET password_hash=?,password_salt=?,updated_at=? WHERE id=?').bind(await sellerPasswordHash(password,salt),salt,now(),id).run();
      if(!r.meta?.changes)return bad('Seller not found',404);
      await env.DB.prepare('DELETE FROM seller_sessions WHERE seller_id=?').bind(id).run();
      return json({ok:true});
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/sellers'){
      const {results=[]}=await env.DB.prepare("SELECT id,business_name,contact_name,email,phone,gstin,address,status,status_note,created_at,updated_at FROM sellers ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 WHEN 'rejected' THEN 2 ELSE 3 END,created_at DESC").all();
      return json({sellers:results,csrf:auth.session.csrf_token});
    }
    if(request.method==='PATCH'&&/^\/api\/admin\/sellers\/\d+$/.test(url.pathname)){
      const id=Number(url.pathname.split('/').pop());const d=await bodyJSON(request)||{};const status=text(d.status);const note=text(d.note).trim().slice(0,500);
      if(status==='approved'){const x=await env.DB.prepare('SELECT gstin FROM sellers WHERE id=?').bind(id).first();if(x?.gstin&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]{3}$/.test(x?.gstin||''))return bad('Add a valid GSTIN before approving this seller.');}
      if(!['approved','rejected','suspended'].includes(status))return bad('Invalid seller status.');
      const existing=await env.DB.prepare('SELECT id FROM sellers WHERE id=?').bind(id).first();if(!existing)return bad('Seller not found.',404);
      await env.DB.prepare('UPDATE sellers SET status=?,status_note=?,updated_at=? WHERE id=?').bind(status,note,now(),id).run();
      if(status!=='approved')await env.DB.prepare('DELETE FROM seller_sessions WHERE seller_id=?').bind(id).run();
      return json({ok:true,id,status,csrf:auth.session.csrf_token});
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/seller-products'){
      const status=text(url.searchParams.get('status')||'pending');const valid=['pending','approved','rejected','all'];if(!valid.includes(status))return bad('Invalid approval filter.');
      let q=`SELECT p.*,s.business_name AS seller_business_name,s.contact_name AS seller_contact_name,s.email AS seller_email,s.phone AS seller_phone FROM products p LEFT JOIN sellers s ON s.id=p.seller_id WHERE p.seller_id IS NOT NULL`;
      if(status!=='all')q+=' AND p.approval_status=?';q+=' ORDER BY CASE p.approval_status WHEN \'pending\' THEN 0 WHEN \'rejected\' THEN 1 ELSE 2 END,p.updated_at DESC LIMIT 500';
      const result=status==='all'?await env.DB.prepare(q).all():await env.DB.prepare(q).bind(status).all();
      return json({products:await attachImageVariants(env,result.results||[]),csrf:auth.session.csrf_token});
    }
    if(request.method==='PATCH'&&/^\/api\/admin\/seller-products\/\d+\/approval$/.test(url.pathname)){
      const id=Number(url.pathname.split('/')[4]);const d=await bodyJSON(request)||{};const status=text(d.status);const note=text(d.note).trim().slice(0,500);
      if(!['approved','rejected','pending'].includes(status))return bad('Invalid product approval status.');
      const existing=await env.DB.prepare('SELECT id,seller_id FROM products WHERE id=? AND seller_id IS NOT NULL').bind(id).first();if(!existing)return bad('Seller product not found.',404);
      await env.DB.prepare('UPDATE products SET approval_status=?,approval_note=?,active=?,updated_at=? WHERE id=? AND seller_id IS NOT NULL').bind(status,note,status==='approved'?1:0,now(),id).run();
      return json({ok:true,id,status,csrf:auth.session.csrf_token});
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/stock-count'){
      return json(await env.DB.prepare('SELECT COUNT(CASE WHEN stock<=0 THEN 1 END) AS "out",COUNT(CASE WHEN stock BETWEEN 1 AND 3 THEN 1 END) AS low FROM products WHERE active=1').first());
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/dashboard'){
      const [products,daily,recent,alerts]=await env.DB.batch([
        env.DB.prepare('SELECT COUNT(*) n FROM products WHERE active=1'),
        env.DB.prepare(`SELECT date(created_at,'+330 minutes') day,COUNT(*) n,SUM(total) total FROM orders
          WHERE (payment_status='captured' OR payment_method='cod') AND status NOT IN ('Cancelled','Returned')
          GROUP BY 1 HAVING day IS NOT NULL ORDER BY 1`),
        env.DB.prepare("SELECT id,customer_name,total,status,date(created_at,'+330 minutes') day FROM orders ORDER BY created_at DESC LIMIT 6"),
        env.DB.prepare('SELECT id,name,category,stock FROM products WHERE active=1 AND stock<=3 ORDER BY stock,name')
      ]);
      return json({products:products.results[0].n,daily:daily.results,recent:recent.results,alerts:alerts.results,csrf:auth.session.csrf_token});
    }
    if(request.method==='GET'&&url.pathname==='/api/admin/orders'){const {results=[]}=await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 500').all();const orders=[];for(const o of results){const tracking=await shipmentForOrder(env,o.id);orders.push({...o,total:Number(o.total),subtotal:Number(o.subtotal),discount:Number(o.discount),shipping:Number(o.shipping),...tracking});}return json({orders,csrf:auth.session.csrf_token});}
    if(request.method==='GET'&&url.pathname==='/api/admin/returns'){const {results=[]}=await env.DB.prepare('SELECT rr.*,o.customer_name,o.phone,o.email,o.total,o.payment_method,o.payment_status FROM return_requests rr JOIN orders o ON o.id=rr.order_id ORDER BY rr.created_at DESC LIMIT 500').all();return json({returns:results,csrf:auth.session.csrf_token});}
    if(request.method==='PATCH'&&/^\/api\/admin\/returns\/\d+$/.test(url.pathname)){const id=Number(url.pathname.split('/').pop()),d=await bodyJSON(request)||{},status=text(d.status);if(!['approved','rejected','received','refunded'].includes(status))return bad('Invalid return status.');const old=await env.DB.prepare('SELECT * FROM return_requests WHERE id=?').bind(id).first();if(!old)return bad('Return request not found.',404);if(old.status==='rejected'||old.status==='refunded')return bad('This return request is already closed.',409);const allowedNext={requested:['approved','rejected'],approved:['received','rejected'],received:['refunded']};if(!(allowedNext[old.status]||[]).includes(status))return bad(`Cannot change a ${old.status} request to ${status}.`,409);const note=text(d.adminNote).trim().slice(0,1000);if(status==='refunded'){if(d.refundConfirmed!==true)return bad('Confirm that the refund has actually been completed before closing this request.',409);await env.DB.prepare("UPDATE orders SET payment_status='refunded',updated_at=? WHERE id=?").bind(now(),old.order_id).run();}await env.DB.prepare('UPDATE return_requests SET status=?,admin_note=?,updated_at=? WHERE id=?').bind(status,note,now(),id).run();return json({ok:true});}
    if(request.method==='POST'&&/^\/api\/admin\/orders\/[^/]+\/shipment$/.test(url.pathname)){
      const id=decodeURIComponent(url.pathname.split('/')[4]);const d=await bodyJSON(request)||{};const order=await env.DB.prepare('SELECT id,status FROM orders WHERE id=?').bind(id).first();if(!order)return bad('Order not found.',404);if(['Cancelled','Returned'].includes(order.status))return bad('Shipment updates are not allowed for cancelled or returned orders.',409);
      const carrier=text(d.carrier).trim().slice(0,100),trackingNumber=text(d.trackingNumber).trim().slice(0,120),trackingUrl=text(d.trackingUrl).trim().slice(0,500),estimatedDelivery=text(d.estimatedDelivery).trim().slice(0,40),status=text(d.status||'Label Created').trim();
      const allowed=['Label Created','Picked Up','In Transit','Out for Delivery','Delivered','Delivery Exception','RTO'];if(!allowed.includes(status))return bad('Choose a valid shipment status.');
      if(trackingUrl){try{const u=new URL(trackingUrl);if(!['https:','http:'].includes(u.protocol))throw new Error();}catch{return bad('Enter a valid HTTP or HTTPS tracking URL.');}}
      if(estimatedDelivery&&!/^\d{4}-\d{2}-\d{2}$/.test(estimatedDelivery))return bad('Estimated delivery must use YYYY-MM-DD.');
      const previous=await env.DB.prepare('SELECT shipment_status,tracking_number FROM shipments WHERE order_id=?').bind(id).first();
      await env.DB.prepare(`INSERT INTO shipments(order_id,carrier,tracking_number,tracking_url,estimated_delivery,shipment_status,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(order_id) DO UPDATE SET carrier=excluded.carrier,tracking_number=excluded.tracking_number,tracking_url=excluded.tracking_url,estimated_delivery=excluded.estimated_delivery,shipment_status=excluded.shipment_status,updated_at=excluded.updated_at`).bind(id,carrier,trackingNumber,trackingUrl,estimatedDelivery,status,now()).run();
      if(!previous||previous.shipment_status!==status||previous.tracking_number!==trackingNumber){const desc=text(d.description).trim().slice(0,300)||`Shipment status updated to ${status}.`;const location=text(d.location).trim().slice(0,120);await env.DB.prepare('INSERT INTO shipment_events(order_id,status,description,location,created_at) VALUES(?,?,?,?,?)').bind(id,status,desc,location,now()).run();}
      if(status==='Delivered'){await env.DB.prepare(`UPDATE orders SET status='Delivered',delivered_at=COALESCE(delivered_at,?),tracking_number=CASE WHEN ?<>'' THEN ? ELSE tracking_number END,updated_at=? WHERE id=?`).bind(now(),trackingNumber,trackingNumber,now(),id).run();}
      else if(['Picked Up','In Transit','Out for Delivery'].includes(status)&&!['Delivered','Cancelled','Returned'].includes(order.status)){const mapped=status==='Out for Delivery'?'Out for Delivery':'Shipped';await env.DB.prepare(`UPDATE orders SET status=?,tracking_number=CASE WHEN ?<>'' THEN ? ELSE tracking_number END,updated_at=? WHERE id=?`).bind(mapped,trackingNumber,trackingNumber,now(),id).run();}
      return json({ok:true,shipment:{carrier,trackingNumber,trackingUrl,estimatedDelivery,status}});
    }
    if(request.method==='PATCH'&&url.pathname.startsWith('/api/admin/orders/')){const id=decodeURIComponent(url.pathname.split('/').pop());const d=await bodyJSON(request);const status=text(d?.status);if(!['Pending','Confirmed','Processing','Packed','Shipped','Out for Delivery','Delivered','Cancelled','Returned'].includes(status))return bad('Invalid status');const old=await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();if(!old)return bad('Order not found',404);
    if(old.inventory_released&&old.status!==status)return bad('Released orders cannot be reopened.',409);
    if(old.payment_method==='razorpay'&&old.payment_status!=='captured'&&!['Pending','Cancelled'].includes(status))return bad('Payment not captured',409);
    if(['Cancelled','Returned'].includes(status)&&old.payment_method==='razorpay'&&old.payment_status==='captured')return bad('This online payment is already captured. Complete the refund through your payment provider before marking this order cancelled or returned.',409);await env.DB.prepare("UPDATE orders SET status=?,tracking_number=COALESCE(?,tracking_number),delivered_at=CASE WHEN ?='Delivered' THEN COALESCE(delivered_at,?) ELSE delivered_at END,updated_at=? WHERE id=?").bind(status,text(d?.trackingNumber)||null,status,now(),now(),id).run();if((status==='Cancelled'||status==='Returned')&&old.inventory_released===0)await restoreInventory(env,id);return json({ok:true});}
    if(request.method==='GET'&&/^\/api\/admin\/products\/\d+$/.test(url.pathname)){const id=Number(url.pathname.split('/').pop());const p=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(id).first();if(!p)return bad('Product not found',404);return json({product:(await attachImageVariants(env,[p]))[0],csrf:auth.session.csrf_token});}
    if(request.method==='GET'&&url.pathname==='/api/admin/products')return json({products:await listProducts(env,url,true),csrf:auth.session.csrf_token});
    if(request.method==='POST'&&url.pathname==='/api/admin/products'){const d=await bodyJSON(request);const slug=slugify(d?.slug||d?.name);const r=await env.DB.prepare('INSERT INTO products(slug,name,category,price,mrp,stock,tag,rating,description,specifications,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(slug,text(d?.name),text(d?.category),Number(d?.price||0),Number(d?.mrp||0),Number(d?.stock||0),text(d?.tag||'New'),0,text(d?.description||''),JSON.stringify(d?.specifications||{}),d?.active===false?0:1,now(),now()).run();return json({id:r.meta?.last_row_id,slug});}
    if(request.method==='PATCH'&&/^\/api\/admin\/products\/\d+\/quick$/.test(url.pathname)){
      const id=Number(url.pathname.split('/')[4]);const d=await bodyJSON(request)||{};
      const p=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(id).first();
      if(!p)return bad('Product not found',404);
      let specs={};try{specs=typeof p.specifications==='string'?JSON.parse(p.specifications||'{}'):(p.specifications||{});}catch{}
      if(d.sku!==undefined)specs.sku=text(d.sku).trim().slice(0,80);
      if(d.shippingCost!==undefined)specs.shipping_cost=String(d.shippingCost??'').trim().slice(0,40);
      if(d.parcelSize!==undefined)specs.parcel_size=text(d.parcelSize).trim().slice(0,80);
      if(Array.isArray(d.mfcCodes))specs.mfc_codes=d.mfcCodes.map(x=>text(x).trim().slice(0,60));
      if(Array.isArray(d.opCodes))specs.op_codes=d.opCodes.map(x=>text(x).trim().slice(0,60));
      const nextName=d.name!==undefined?text(d.name).trim():p.name;
      const nextActive=d.active!==undefined?(d.active?1:0):Number(p.active);
      await env.DB.prepare('UPDATE products SET name=?,active=?,specifications=?,updated_at=? WHERE id=?').bind(nextName||p.name,nextActive,JSON.stringify(specs),now(),id).run();
      return json({ok:true,id,name:nextName||p.name,active:Boolean(nextActive),specifications:specs});
    }
    if(request.method==='PUT'&&/^\/api\/admin\/products\/\d+\/categories$/.test(url.pathname)){
      const id=Number(url.pathname.split('/')[4]);const d=await bodyJSON(request)||{};
      const p=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(id).first();
      if(!p)return bad('Product not found',404);
      let specs={};try{specs=typeof p.specifications==='string'?JSON.parse(p.specifications||'{}'):(p.specifications||{});}catch{}
      const assigned=Array.isArray(d.assigned_categories)?[...new Set(d.assigned_categories.map(x=>text(x).trim()).filter(Boolean))].slice(0,120):(Array.isArray(specs.assigned_categories)?specs.assigned_categories:[]);
      specs.assigned_categories=assigned;
      if(d.parameters&&typeof d.parameters==='object'&&!Array.isArray(d.parameters)){
        const cleanParams={};
        for(const [k,v] of Object.entries(d.parameters)){
          const key=text(k).trim().slice(0,80),val=text(v).trim().slice(0,300);
          if(key&&val)cleanParams[key]=val;
        }
        specs.parameters=cleanParams;
        if(cleanParams.Brand)specs.Brand=cleanParams.Brand;
      }
      if(d.brand!==undefined)specs.Brand=text(d.brand).trim().slice(0,100);
      const nextPrimary=d.primary_category?text(d.primary_category).trim():p.category;
      await env.DB.prepare('UPDATE products SET category=?,specifications=?,updated_at=? WHERE id=?').bind(nextPrimary||p.category,JSON.stringify(specs),now(),id).run();
      return json({ok:true,id,category:nextPrimary||p.category,assigned_categories:assigned,parameters:specs.parameters||{}});
    }
    if(request.method==='PUT'&&url.pathname.startsWith('/api/admin/products/')){const id=Number(url.pathname.split('/').pop());const d=await bodyJSON(request);const p=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(id).first();if(!p)return bad('Product not found',404);const slug=slugify(d?.slug||d?.name||p.name);await env.DB.prepare('UPDATE products SET slug=?,name=?,category=?,price=?,mrp=?,stock=?,tag=?,description=?,specifications=?,active=?,updated_at=? WHERE id=?').bind(slug,text(d?.name??p.name),text(d?.category??p.category),Number(d?.price??p.price),Number(d?.mrp??p.mrp),Number(d?.stock??p.stock),text(d?.tag??p.tag),text(d?.description??p.description),JSON.stringify(d?.specifications??JSON.parse(p.specifications||'{}')),d?.active===false?0:1,now(),id).run();return json({ok:true});}
    if(request.method==='DELETE'&&/^\/api\/admin\/products\/\d+\/image-variant\/(large|medium|listing|small)$/.test(url.pathname)){
      const parts=url.pathname.split('/');const id=Number(parts[4]);const sizeType=parts[6];
      const product=await env.DB.prepare('SELECT image_key FROM products WHERE id=?').bind(id).first();
      if(!product)return bad('Product not found',404);
      const variant=await env.DB.prepare('SELECT object_key FROM product_image_variants WHERE product_id=? AND size_type=?').bind(id,sizeType).first();
      const keys=new Set();if(variant?.object_key)keys.add(variant.object_key);
      if(sizeType==='large'&&product.image_key)keys.add(product.image_key);
      await env.DB.prepare('DELETE FROM product_image_variants WHERE product_id=? AND size_type=?').bind(id,sizeType).run();
      for(const key of keys)await env.DB.prepare('DELETE FROM product_images WHERE product_id=? AND object_key=?').bind(id,key).run();
      if(sizeType==='large'){
        const next=await env.DB.prepare('SELECT object_key FROM product_images WHERE product_id=? ORDER BY sort_order,id LIMIT 1').bind(id).first();
        await env.DB.prepare('UPDATE products SET image_key=?,updated_at=? WHERE id=?').bind(next?.object_key||null,now(),id).run();
      }
      for(const key of keys){
        const variantRefs=await env.DB.prepare('SELECT COUNT(*) AS c FROM product_image_variants WHERE object_key=?').bind(key).first();
        const productRefs=await env.DB.prepare('SELECT COUNT(*) AS c FROM product_images WHERE object_key=?').bind(key).first();
        const orderRefs=await env.DB.prepare('SELECT COUNT(*) AS c FROM order_items WHERE image_key=?').bind(key).first();
        if(!Number(variantRefs?.c||0)&&!Number(productRefs?.c||0)&&!Number(orderRefs?.c||0))await env.IMAGES.delete(key);
      }
      return json({ok:true,productId:id,sizeType});
    }
    if(request.method==='POST'&&/^\/api\/admin\/products\/\d+\/image$/.test(url.pathname)){
      const id=Number(url.pathname.split('/')[4]);const product=await env.DB.prepare('SELECT * FROM products WHERE id=?').bind(id).first();if(!product)return bad('Product not found',404);
      const form=await request.formData();const file=form.get('file');const hasFile=file instanceof File&&file.size>0;
      const sizeType=text(form.get('sizeType')||'large').trim().toLowerCase();
      const imageType=text(form.get('imageType')||'product').trim().toLowerCase();
      const title=text(form.get('title')||product.name).trim().slice(0,200);
      const optionCode=text(form.get('optionCode')||'0').trim().slice(0,80);
      const sortValue=Number.parseInt(text(form.get('sortOrder')||'0'),10);const sortOrder=Number.isFinite(sortValue)?sortValue:0;
      const showInSlider=['1','true','yes','on'].includes(text(form.get('showInSlider')).toLowerCase());
      const imageStyle=text(form.get('imageStyle')||'none').trim().toLowerCase();
      const externalText=hasFile?'':text(form.get('externalUrl')||'').trim();
      if(!IMAGE_SIZE_TYPES.has(sizeType))return bad('Invalid image size type');
      if(!IMAGE_CATEGORY_TYPES.has(imageType))return bad('Invalid image type');
      if(!IMAGE_STYLE_TYPES.has(imageStyle))return bad('Invalid image style');
      let externalUrl='';if(externalText){try{const u=new URL(externalText);if(u.protocol!=='https:')return bad('Image URL must start with https://');externalUrl=u.href;}catch{return bad('Please enter a valid HTTPS image URL');}}
      if(!hasFile&&!externalUrl)return bad('Choose an image file or enter an HTTPS URL');
      if(hasFile&&!await validImageFile(file,new Set(['image/jpeg','image/png','image/webp','image/gif']),6*1024*1024))return bad('Use a valid JPG, PNG, WebP or GIF image up to 6 MB');
      let key=null;if(hasFile){const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'})[file.type];key=`products/${id}/${sizeType}/${crypto.randomUUID()}.${ext}`;await env.IMAGES.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type||'image/jpeg',cacheControl:'public, max-age=31536000, immutable'}});}
      const existing=await env.DB.prepare('SELECT object_key FROM product_image_variants WHERE product_id=? AND size_type=?').bind(id,sizeType).first();
      await env.DB.prepare('INSERT INTO product_image_variants(product_id,size_type,image_type,object_key,external_url,title,option_code,sort_order,show_in_slider,image_style,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(product_id,size_type) DO UPDATE SET image_type=excluded.image_type,object_key=excluded.object_key,external_url=excluded.external_url,title=excluded.title,option_code=excluded.option_code,sort_order=excluded.sort_order,show_in_slider=excluded.show_in_slider,image_style=excluded.image_style,updated_at=excluded.updated_at').bind(id,sizeType,imageType,key,externalUrl||null,title,optionCode,sortOrder,showInSlider?1:0,imageStyle,now(),now()).run();
      if(sizeType==='large'){
        if(key){await env.DB.prepare('INSERT INTO product_images(product_id,object_key,alt_text,sort_order) VALUES(?,?,?,?)').bind(id,key,title,0).run();await env.DB.prepare('UPDATE products SET image_key=?,updated_at=? WHERE id=?').bind(key,now(),id).run();}
        // For an HTTPS Large URL, keep any legacy R2 image key as a fallback.
      }
      if(existing?.object_key&&existing.object_key!==key){const referenced=await env.DB.prepare('SELECT COUNT(*) AS c FROM product_images WHERE object_key=?').bind(existing.object_key).first();if(!Number(referenced?.c||0))await env.IMAGES.delete(existing.object_key);}
      return json({ok:true,sizeType,image_url:externalUrl||imageUrl(key),key,csrf:auth.session.csrf_token});
    }
    if(request.method==='DELETE'&&/^\/api\/admin\/products\/\d+\/image$/.test(url.pathname)){const id=Number(url.pathname.split('/')[4]);const d=await bodyJSON(request);const key=text(d?.key);if(key){await env.IMAGES.delete(key);await env.DB.prepare('DELETE FROM product_images WHERE product_id=? AND object_key=?').bind(id,key).run();}const next=await env.DB.prepare('SELECT object_key FROM product_images WHERE product_id=? ORDER BY sort_order,id LIMIT 1').bind(id).first();await env.DB.prepare('UPDATE products SET image_key=?,updated_at=? WHERE id=?').bind(next?.object_key||null,now(),id).run();return json({ok:true});}
    if(request.method==='GET'&&url.pathname==='/api/admin/coupons'){const {results=[]}=await env.DB.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all();return json({coupons:results,csrf:auth.session.csrf_token});}
    if(request.method==='POST'&&url.pathname==='/api/admin/coupons'){const d=await bodyJSON(request);const code=text(d?.code).trim().toUpperCase();if(!code)return bad('Code required');await env.DB.prepare('INSERT INTO coupons(code,type,value,min_cart,max_discount,enabled,expires_at,usage_limit,used_count,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,0,?,?)').bind(code,d?.type==='fixed'?'fixed':'percent',Number(d?.value||0),Number(d?.minCart||0),Number(d?.maxDiscount||0),d?.enabled===false?0:1,text(d?.expiresAt)||null,d?.usageLimit==null?null:Number(d.usageLimit),now(),now()).run();return json({ok:true});}
    if(request.method==='PATCH'&&url.pathname.startsWith('/api/admin/coupons/')){const code=decodeURIComponent(url.pathname.split('/').pop()).toUpperCase();const d=await bodyJSON(request);await env.DB.prepare('UPDATE coupons SET enabled=?,value=?,min_cart=?,max_discount=?,expires_at=?,usage_limit=?,updated_at=? WHERE code=?').bind(d?.enabled===false?0:1,Number(d?.value||0),Number(d?.minCart||0),Number(d?.maxDiscount||0),text(d?.expiresAt)||null,d?.usageLimit==null?null:Number(d.usageLimit),now(),code).run();return json({ok:true});}
    if(request.method==='GET'&&url.pathname==='/api/admin/settings'){return json({settings:await getSettings(env),csrf:auth.session.csrf_token});}
    if(request.method==='PUT'&&url.pathname==='/api/admin/settings'){const d=await bodyJSON(request);for(const [key,value] of Object.entries(d||{}))await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(key,text(value)).run();return json({ok:true});}
    if(request.method==='GET'&&url.pathname==='/api/admin/banners'){const s=await getSettings(env);let banners=[];try{if(s.homepage_banners_json)banners=JSON.parse(s.homepage_banners_json);}catch{banners=[];}return json({banners:Array.isArray(banners)?banners:[],csrf:auth.session.csrf_token});}
    if(request.method==='PUT'&&url.pathname==='/api/admin/banners'){const d=await bodyJSON(request)||{};const banners=Array.isArray(d.banners)?d.banners.slice(0,12).map(b=>({start:text(b.start),end:text(b.end),eyebrow:text(b.eyebrow).slice(0,60),title:text(b?.title).trim().slice(0,120),subtitle:text(b?.subtitle).trim().slice(0,220),image:text(b?.image).trim().slice(0,400),link:text(b?.link).trim().slice(0,200),cta:text(b?.cta||'Explore').trim().slice(0,40)})):[];if(banners.some(b=>!b.title||!b.image||((b.start||b.end)&&(!b.start||!b.end||b.start>b.end))))return bad('Check banner title, image and date range.');await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('homepage_banners_json',JSON.stringify(banners)).run();return json({ok:true,banners});}
    if(request.method==='GET'&&url.pathname==='/api/admin/customers'){const {results=[]}=await env.DB.prepare('SELECT customer_name,phone,email,COUNT(*) orders,COALESCE(SUM(total),0) spent,MAX(created_at) last_order FROM orders GROUP BY phone,email,customer_name ORDER BY last_order DESC LIMIT 500').all();return json({customers:results.map(x=>({...x,orders:Number(x.orders),spent:Number(x.spent)})),csrf:auth.session.csrf_token});}
    return bad('Not found',404);
  }
  if(url.pathname==='/media/'||url.pathname.startsWith('/media/')){const key=decodeURIComponent(url.pathname.slice('/media/'.length));if(!key)return bad('Not found',404);const obj=await env.IMAGES.get(key);if(!obj)return bad('Image not found',404);const headers=new Headers();obj.writeHttpMetadata(headers);headers.set('cache-control','public, max-age=31536000, immutable');headers.set('etag',obj.httpEtag);headers.set('x-content-type-options','nosniff');return new Response(obj.body,{headers});}
  const cleanRoutes={'/admin':'/admin.html','/admin/':'/admin.html','/seller':'/seller.html','/seller/':'/seller.html','/product':'/product.html','/product/':'/product.html','/store':'/seller-store.html','/store/':'/seller-store.html'};
  if(cleanRoutes[url.pathname]){
    const targetUrl=new URL(url.toString());targetUrl.pathname=cleanRoutes[url.pathname];
    return withHeaders(await env.ASSETS.fetch(new Request(targetUrl.toString(),request)));
  }
  if(url.pathname==='/'||url.pathname.startsWith('/index.html')||url.pathname.startsWith('/admin.html')||url.pathname.startsWith('/seller.html')||url.pathname.startsWith('/product.html')||url.pathname.startsWith('/seller-store.html'))return withHeaders(await env.ASSETS.fetch(request));
  return withHeaders(await env.ASSETS.fetch(request));
 }catch(e){console.error(e);return bad('Request failed. Please contact support.',500)}}};
