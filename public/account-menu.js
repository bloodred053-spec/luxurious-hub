(()=>{
 const trigger=document.querySelector('[aria-label="Account"]');
 const menu=document.createElement('div');
 menu.className='account-menu';menu.hidden=true;
 menu.innerHTML=`<div class="access"><a href="/?access=login">Sign in</a><small>New here? <a href="/?access=register">Create an account</a></small></div>
 <div><strong>Your lists</strong><a href="/?access=wish">Saved wishlist</a><a href="/?cart=1">Shopping cart</a><a href="/#best-sellers">Best sellers</a></div>
 <div><strong>Your account</strong><a href="/?access=login">Profile & orders</a><a href="/?access=track">Track order</a><a href="/?access=help">Customer support</a><a href="/seller">Seller Central</a></div>`;
 trigger.after(menu);
 trigger.setAttribute('aria-expanded','false');
 let timer;
 function show(open){
   clearTimeout(timer);menu.hidden=!open;
   trigger.setAttribute('aria-expanded',String(open));
   document.body.classList.toggle('account-open',open);
 }
 for(const el of [trigger,menu]){
   el.onpointerenter=e=>{if(e.pointerType==='mouse')show(true)};
   el.onpointerleave=()=>timer=setTimeout(()=>show(false),180);
 }
 trigger.onclick=e=>show(e.pointerType==='mouse'||menu.hidden);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){show(false);trigger.focus()}});
 for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
   if(!menu.contains(e.target)&&!trigger.contains(e.target))show(false);
 });
 fetch('/api/customer/session').then(r=>r.json()).then(s=>{
   if(s.authenticated)menu.querySelector('.access').innerHTML='<a href="/?access=login">Manage account</a>';
 }).catch(()=>{});
})();
