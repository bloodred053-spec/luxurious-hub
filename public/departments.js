function departmentMenu(cat,products){
 const tree=LH_CATEGORY_TREE, find=name=>tree.find(d=>d.name===name);
 const electronics=find('Electronics'),g=electronics.groups;
 const block=(name,items,scope)=>({name,items,scope});
 const tabs=[
 ['Mobiles & Accessories',[block(g[1].name,g[1].items.slice(0,15)),{name:'More mobile essentials',items:g[1].items.slice(15),target:g[1].name},block('Mobile brands',g[2].items,'Mobiles'),block('Accessories brands',g[3].items,'Mobile Accessories')],['Mobiles','Mobile Accessories']],
 ['Laptops & Accessories',[g[4],block('Laptop brands',g[5].items,g[4].name),block('Tablets',g[6].items,'Tablets'),g[7],g[8],block('Storage brands',g[9].items,g[8].name)],['Laptops','Data storage']],
 ['TV & Home Entertainment',[...find('TVs & Home Entertainment').groups,block('TV brands',['Samsung','Sony','LG','TCL','Panasonic','OnePlus','Mi'],'TVs & Home Entertainment')],['Smart TVs','Home Theatre']],
 ['Audio',[block('Home Audio',['Headphone','TWS Earbuds','Wireless Speakers','Wireless Neckband','Wired Earphones','Soundbars','Microphones'])],['Headphone','Wireless Speakers']],
 ['Cameras',find('Cameras & Photography').groups,['DSLR Cameras','Camera Lenses']],
 ['Computer Peripherals',[g[7],g[8]],['Keyboards','Mice']],
 ['Smart Technology',[block('Smartwatches',['Smartwatches & Wearables','Smart TVs','Streaming Devices'])],['Smartwatches & Wearables','Smart TVs']],
 ['Musical Instruments',find('Musical Instruments').groups,['Guitars','Studio Equipment']],
 ['More electronics',[g[0]],[]]
 ];
 const query=new URLSearchParams(location.search);
 const matches=(group)=>group.name===cat||group.items.includes(cat);
 const electronic=cat==='Mobiles & Computers'||tabs.some(([,groups,tiles])=>tiles.includes(cat)||groups.some(matches));
 let dept=find(query.get('dept'))||(cat==='Fashion'?find('Fashion & Apparel'):null)||(electronic?electronics:find(cat)||tree.find(d=>d.groups.some(matches)));
 const nav=document.createElement('nav');nav.className='department-nav';nav.setAttribute('aria-label','Shop departments');
 const row=document.createElement('div'),panel=document.createElement('div');
 row.className='department-row';panel.className='department-panel';panel.hidden=true;
 nav.append(row,panel);document.querySelector('.site-header').after(nav);
 const url=(name,brand='',owner=dept?.name)=>'/?'+new URLSearchParams({category:name,...(owner?{dept:owner}:{}),...(brand?{brand}:{})});
 const anchor=(name,href)=>{const a=document.createElement('a');a.href=href;a.textContent=name;return a};
 row.append(anchor(dept?.name||'All departments',url(dept?.name||'ALL')));
 let timer,current;
 function close(){
   clearTimeout(timer);
   current?.setAttribute('aria-expanded','false');current=null;panel.hidden=true;
 }
 function show(btn,groups,tiles,owner){
   clearTimeout(timer);if(current===btn)return;
   close();current=btn;btn.setAttribute('aria-expanded','true');
   const columns=document.createElement('div');columns.className='department-links';
   const promos=document.createElement('div');promos.className='department-promos';
   const entries=groups.slice();
   const options=groups.flatMap(x=>[x.name,...x.items]);
   const inventory=products.filter(p=>options.includes(p.category));
   const brands=[...new Set(inventory.map(brandOf).filter(Boolean))];
   if(brands.length&&!groups.some(x=>x.scope))entries.push(block('Shop by brand',brands,groups[0].name));
   for(const group of entries){
     const part=document.createElement('section');
     part.append(anchor(group.name,url(group.target||group.scope||group.name,'',owner)));
     for(const item of group.items)part.append(anchor(item,url(group.scope||item,group.scope?item:'',owner)));
     columns.append(part);
   }
   const images={'Mobiles':'/banners/mobiles-tech.jpg','Laptops':'/banners/laptops-office.jpg','Mobile Accessories':'/assets/categories/mobile-accessories.webp'};
   for(const name of tiles){
     const product=products.find(p=>p.category===name&&p.image_url);
     const src=product?productPrimaryImg(product):images[name]||findCategoryImage({category:name,name});
     if(!src||src.includes('no-image'))continue;
     const a=anchor(name,url(name,'',owner)),img=new Image(),more=document.createElement('small');
     img.src=src;img.alt='';more.textContent='See more →';a.prepend(img);a.append(more);promos.append(a);
   }
   panel.replaceChildren(columns,promos);panel.hidden=false;panel.scrollTop=0;
 }
 let menu;
 if(!dept)menu=tree.map(d=>[d.name,d.groups,[],d.name]);
 else if(dept===electronics)menu=tabs;
 else if(dept.groups.length>1)menu=dept.groups.map(x=>[x.name,[x],x.items.slice(0,2)]);
 else menu=dept.groups.flatMap(x=>[ [x.name,[x],x.items.slice(0,2)],...x.items.map(name=>[name,find(name)?.groups||[block(name,buyChildren(name)),x],[name],find(name)?.name||dept.name]) ]);
 for(const [title,groups,tiles,owner=dept?.name] of menu){
   const b=document.createElement('button');b.type='button';b.textContent=title;b.setAttribute('aria-expanded','false');
   const open=()=>show(b,groups,tiles,owner);
   b.onpointerenter=e=>{if(e.pointerType==='mouse'){clearTimeout(timer);timer=setTimeout(open,100)}};
   b.onclick=e=>current===b&&e.pointerType!=='mouse'?close():open();
   b.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();open();panel.querySelector('a')?.focus()}};
   row.append(b);
 }
 panel.onpointerenter=()=>clearTimeout(timer);
 nav.onpointerleave=e=>{if(e.pointerType==='mouse'){clearTimeout(timer);timer=setTimeout(close,160)}};
 nav.onfocusout=e=>{if(e.relatedTarget&&!nav.contains(e.relatedTarget))close()};
 document.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&current){current.focus();close()}});
}
