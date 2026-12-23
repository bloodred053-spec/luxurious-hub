const BUILD_VERSION='2026-12-21-luxurious-amazon-theme-v6';
function readStoredArray(key){
  try{
    const value=JSON.parse(localStorage.getItem(key)||'[]');
    return Array.isArray(value)?value:[];
  }catch(error){
    console.warn('Could not read saved shopping data:',key,error);
    return [];
  }
}
const state={products:[],cart:readStoredArray('lh_cart'),wishlist:readStoredArray('lh_wish'),coupon:'',config:{onlinePaymentEnabled:false,codEnabled:true}};
function escapeHTML(value){return String(value??'').replace(/[&<>\"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch]));}
function escJsAttr(value){return escapeHTML(String(value??'').replace(/\\/g,'\\\\').replace(/'/g,"\\'"));}
function safeImageUrl(value){
  const raw=String(value??'').trim();
  if(!raw)return '';
  if(raw.startsWith('/media/')&&!raw.startsWith('//'))return raw;
  if(raw.startsWith('/assets/')&&!raw.startsWith('//'))return raw;
  try{const url=new URL(raw,window.location.origin);return ['https:','http:'].includes(url.protocol)?url.href:'';}catch{return '';}
}
function reconcileSavedShoppingState(){
  const active=new Map(state.products.filter(p=>p&&p.active).map(p=>[Number(p.id),p]));
  state.cart=state.cart.map(item=>{
    const product=active.get(Number(item?.id));
    const qty=Math.floor(Number(item?.qty));
    if(!product||!Number.isFinite(qty)||qty<1||Number(product.stock)<1)return null;
    return {id:Number(product.id),qty:Math.min(qty,Math.floor(Number(product.stock)))};
  }).filter(Boolean);
  state.wishlist=[...new Set(state.wishlist.map(Number).filter(id=>active.has(id)))];
  save();
}

const ph={Watches:'ph-watch',Perfumes:'ph-perfume',Attar:'ph-attar','Mobile Accessories':'ph-tech','Wireless Speakers':'ph-tech','Wireless Neckband':'ph-tech','Wired Earphones':'ph-tech','TWS Earbuds':'ph-tech','Power Banks':'ph-tech','Microphones':'ph-tech','Holders & Stands':'ph-tech','Headphone':'ph-tech','Fans':'ph-tech','Data Cables':'ph-tech','Charger':'ph-tech'};

const STORE_CATEGORIES=[
  {name:'Mobiles & Smartphones',icon:'📱',image:'',id:'mobiles-smartphones',kicker:'MOBILES',title:'Find your next phone.'},
  {name:'Laptops & Tablets',icon:'💻',image:'',id:'laptops-tablets',kicker:'LAPTOPS & TABLETS',title:'Power for work and study.'},
  {name:'Computers & Accessories',icon:'🖥️',image:'',id:'computers-accessories',kicker:'COMPUTING',title:'Work, create and play.'},
  {name:'TVs & Home Entertainment',icon:'📺',image:'',id:'tv-home-entertainment',kicker:'ENTERTAINMENT',title:'Bring entertainment home.'},
  {name:'Cameras & Photography',icon:'📷',image:'',id:'cameras-photography',kicker:'CAMERAS',title:'Capture every detail.'},
  {name:'Smartwatches & Wearables',icon:'⌚',image:'',id:'smartwatches-wearables',kicker:'WEARABLES',title:'Track your everyday.'},
  {name:'Large Appliances',icon:'🧊',image:'',id:'large-appliances',kicker:'APPLIANCES',title:'Make home life easier.'},
  {name:'Home Appliances',icon:'🔌',image:'',id:'home-appliances',kicker:'HOME APPLIANCES',title:'Smart helpers for your home.'},
  {name:'Air Conditioners & Coolers',icon:'❄️',image:'',id:'ac-coolers',kicker:'COOLING',title:'Stay cool all season.'},
  {name:'Refrigerators & Washing Machines',icon:'🧺',image:'',id:'fridges-washers',kicker:'LARGE APPLIANCES',title:'Built for daily life.'},
  {name:'Watches',icon:'⌚',image:'/assets/categories/watches.webp',id:'watches',kicker:'THE TIME EDIT',title:'Make every moment count.'},
  {name:'Perfumes',icon:'🌸',image:'/assets/categories/perfumes.webp',id:'perfumes',kicker:'THE FRAGRANCE EDIT',title:'Find your signature scent.'},
  {name:'Attar',icon:'🧴',image:'/assets/categories/attar.webp',id:'attar',kicker:'THE ATTAR EDIT',title:'Quiet, lasting, unforgettable.'},
  {name:'Clothing & Fashion',icon:'👕',image:'',id:'clothing-fashion',kicker:'FASHION',title:'Find your everyday style.'},
  {name:"Men's Clothing",icon:'👔',image:'',id:'mens-clothing',kicker:"MEN'S FASHION",title:'Sharp everyday essentials.'},
  {name:"Women's Clothing",icon:'👗',image:'',id:'womens-clothing',kicker:"WOMEN'S FASHION",title:'Styles for every occasion.'},
  {name:'Kids & Baby Fashion',icon:'🧒',image:'',id:'kids-fashion',kicker:'KIDS FASHION',title:'Comfort for little ones.'},
  {name:'Shoes & Handbags',icon:'👟',image:'',id:'shoes-handbags',kicker:'FOOTWEAR & BAGS',title:'Step out in style.'},
  {name:'Bags, Wallets & Luggage',icon:'👜',image:'',id:'bags-wallets',kicker:'BAGS & WALLETS',title:'Carry your world in style.'},
  {name:'Jewellery',icon:'💍',image:'',id:'jewellery',kicker:'JEWELLERY',title:'Details that make a statement.'},
  {name:'Sunglasses & Eyewear',icon:'🕶️',image:'',id:'sunglasses-eyewear',kicker:'EYEWEAR',title:'Frames that fit your look.'},
  {name:'Beauty & Personal Care',icon:'💄',image:'',id:'beauty-personal-care',kicker:'BEAUTY',title:'Care for your everyday.'},
  {name:'Luxury Beauty & Skincare',icon:'✨',image:'',id:'luxury-beauty',kicker:'LUXURY BEAUTY',title:'Glow with confidence.'},
  {name:'Hair Care & Grooming',icon:'💇',image:'',id:'hair-grooming',kicker:'GROOMING',title:'Look your best daily.'},
  {name:'Health & Household',icon:'🩺',image:'',id:'health-household',kicker:'HEALTH & WELLNESS',title:'Everyday wellness essentials.'},
  {name:'Grocery & Gourmet Foods',icon:'🛒',image:'',id:'grocery-gourmet',kicker:'GROCERY',title:'Stock up on favourites.'},
  {name:'Home & Kitchen',icon:'🏠',image:'',id:'home-kitchen',kicker:'HOME',title:'Make every room yours.'},
  {name:'Kitchen & Dining',icon:'🍽️',image:'',id:'kitchen-dining',kicker:'KITCHEN',title:'Everyday cooking essentials.'},
  {name:'Furniture',icon:'🛋️',image:'',id:'furniture',kicker:'FURNITURE',title:'Comfort for every space.'},
  {name:'Home Decor & Lighting',icon:'💡',image:'',id:'home-decor',kicker:'HOME DECOR',title:'Brighten up your space.'},
  {name:'Bedding & Bath',icon:'🛏️',image:'',id:'bedding-bath',kicker:'BEDDING & BATH',title:'Soft everyday comfort.'},
  {name:'Home Improvement',icon:'🛠️',image:'',id:'home-improvement',kicker:'HOME IMPROVEMENT',title:'Upgrade your space.'},
  {name:'Garden & Outdoors',icon:'🪴',image:'',id:'garden-outdoors',kicker:'OUTDOORS',title:'Bring your spaces to life.'},
  {name:'Solar & Smart Home',icon:'🏡',image:'',id:'smart-home',kicker:'SMART HOME',title:'Smarter, greener living.'},
  {name:'Mobile Accessories',icon:'📱',image:'/assets/categories/mobile-accessories.webp',id:'mobile-accessories',kicker:'MOBILE ESSENTIALS',title:'Useful extras for your devices.'},
  {name:'TWS Earbuds',icon:'🎵',image:'/assets/categories/tws-earbuds.webp',id:'tws-earbuds',kicker:'TRUE WIRELESS',title:'Small size. Big sound.'},
  {name:'Wireless Neckband',icon:'🎧',image:'/assets/categories/wireless-neckband.webp',id:'wireless-neckband',kicker:'WIRELESS AUDIO',title:'Comfort for everyday listening.'},
  {name:'Wireless Speakers',icon:'🔊',image:'/assets/categories/wireless-speakers.webp',id:'wireless-speakers',kicker:'AUDIO',title:'Bring the sound with you.'},
  {name:'Headphone',icon:'🎧',image:'/assets/categories/headphone.webp',id:'headphone',kicker:'PERSONAL AUDIO',title:'Your sound, your space.'},
  {name:'Wired Earphones',icon:'🎧',image:'/assets/categories/wired-earphones.webp',id:'wired-earphones',kicker:'AUDIO ESSENTIALS',title:'Plug in and listen.'},
  {name:'Power Banks',icon:'🔋',image:'/assets/categories/power-banks.webp',id:'power-banks',kicker:'POWER ON THE GO',title:'Power for wherever you go.'},
  {name:'Charger',icon:'⚡',image:'/assets/categories/charger.webp',id:'charger',kicker:'POWER & CHARGING',title:'Power up your everyday.'},
  {name:'Data Cables',icon:'🔌',image:'/assets/categories/data-cables.webp',id:'data-cables',kicker:'CONNECTIVITY',title:'Stay connected.'},
  {name:'Holders & Stands',icon:'📐',image:'/assets/categories/holders-stands.webp',id:'holders-stands',kicker:'USEFUL TECH',title:'Hands-free everyday convenience.'},
  {name:'Microphones',icon:'🎙️',image:'/assets/categories/microphones.webp',id:'microphones',kicker:'CREATOR AUDIO',title:'Make yourself heard.'},
  {name:'Fans',icon:'🌀',image:'/assets/categories/fans.webp',id:'fans',kicker:'EVERYDAY COMFORT',title:'A little comfort on the go.'},
  {name:'Sports & Fitness',icon:'🏋️',image:'',id:'sports-fitness',kicker:'FITNESS',title:'Move, train and perform.'},
  {name:'Toys & Games',icon:'🧸',image:'',id:'toys-games',kicker:'PLAY',title:'Make time for play.'},
  {name:'Baby Products',icon:'🍼',image:'',id:'baby-products',kicker:'BABY',title:'Little things for little ones.'},
  {name:'Books',icon:'📚',image:'',id:'books',kicker:'BOOKS',title:'Stories, learning and ideas.'},
  {name:'Office Products',icon:'🖇️',image:'',id:'office-products',kicker:'OFFICE',title:'Get work done.'},
  {name:'Stationery & School Supplies',icon:'✏️',image:'',id:'stationery-school',kicker:'STATIONERY',title:'Supplies for study & work.'},
  {name:'Software & Digital Tools',icon:'💿',image:'',id:'software-digital',kicker:'SOFTWARE',title:'Digital tools for productivity.'},
  {name:'Automotive',icon:'🚗',image:'',id:'automotive',kicker:'AUTO',title:'Essentials for every journey.'},
  {name:'Car & Motorbike Accessories',icon:'🏍️',image:'',id:'car-bike-acc',kicker:'CAR & BIKE',title:'Upgrade your ride.'},
  {name:'Pet Supplies',icon:'🐾',image:'',id:'pet-supplies',kicker:'PETS',title:'Care for your companions.'},
  {name:'Musical Instruments',icon:'🎸',image:'',id:'musical-instruments',kicker:'MUSIC',title:'Make some music.'},
  {name:'Luggage & Travel',icon:'🧳',image:'',id:'luggage-travel',kicker:'TRAVEL',title:'Ready for the next trip.'},
  {name:'Industrial & Scientific',icon:'⚙️',image:'',id:'industrial-scientific',kicker:'BUSINESS & INDUSTRY',title:'Tools for work and industry.'},
  {name:'Video Games & Consoles',icon:'🎮',image:'',id:'video-games',kicker:'GAMING',title:'Level up your play.'},
  {name:'Movies & Music',icon:'🎬',image:'',id:'movies-music',kicker:'ENTERTAINMENT',title:'Enjoy your favourites.'},
  {name:'Gift Cards & Gifts',icon:'🎁',image:'',id:'gifts',kicker:'GIFTS',title:'Find something worth giving.'}
];

function findCategoryMeta(name){return STORE_CATEGORIES.find(c=>c.name===name)||{name,icon:'🛍️',image:''};}

function guessStoreCategory(name,current='Mobile Accessories'){
  const legacy=['Mobile Accessories','Other Phone Accessories','Wireless Neckbands','Wireless Earbuds','Phone Holders & Stands','Chargers & Cables'];
  const aliases={'Wireless Neckbands':'Wireless Neckband','Wireless Earbuds':'TWS Earbuds','Phone Holders & Stands':'Holders & Stands','Other Phone Accessories':'Mobile Accessories'};
  const currentAlias=aliases[current]||current;
  if(STORE_CATEGORIES.some(c=>c.name===currentAlias)&&!legacy.includes(current))return currentAlias;
  const n=String(name||'').toLowerCase();
  const rules=[
    [/speaker/,'Wireless Speakers'],
    [/wired.{0,12}(earphone|earbud|headphone|headset)|(earphone|earbud|headphone|headset).{0,12}wired/,'Wired Earphones'],
    [/neckband/,'Wireless Neckband'],
    [/\b(tws|earbuds?|airpods?)\b/,'TWS Earbuds'],
    [/power\s*bank|powerbank|slim bank/,'Power Banks'],
    [/microphone|\bmic\b/,'Microphones'],
    [/charger|power adapter/,'Charger'],
    [/\b(cable|cord|lead)\b|charging cable|data cable|lightning cable/,'Data Cables'],
    [/holder|\bstand\b/,'Holders & Stands'],
    [/headphones?|\bheadset\b/,'Headphone'],
    [/\bfan\b/,'Fans']
  ];
  const match=rules.find(([re])=>re.test(n));
  if(match)return match[1];
  return STORE_CATEGORIES.some(c=>c.name===currentAlias)?currentAlias:'Mobile Accessories';
}
function normalizeStoreProducts(list){for(const p of list){p.category=guessStoreCategory(p.name,p.category||'Mobile Accessories')}return list;}

function ensureStoreCategoryStyles(){
  if(document.getElementById('lhStoreCategoryStyles'))return;
  const style=document.createElement('style');
  style.id='lhStoreCategoryStyles';
  style.textContent=`
    .lh-dynamic-category .grid{margin-top:14px}
    .lh-dynamic-category[hidden]{display:none!important}
  `;
  document.head.appendChild(style);
}

function renderStoreNavigation(){const nav=document.querySelector('.navlinks');if(nav)nav.classList.add('lh-category-nav');}

/* ---------- Amazon-style Multi-level "All" Drawer ---------- */
const AMAZON_DEPARTMENT_TREE=[
  {
    id:'mobiles-computers',
    label:'Mobiles, Computers & Laptops',
    icon:'📱',
    sections:[
      {title:'Mobiles & Wearables',items:['Mobiles & Smartphones','Smartwatches & Wearables','Mobile Accessories','Power Banks','Charger','Data Cables','Holders & Stands']},
      {title:'Computers, Laptops & Tablets',items:['Laptops & Tablets','Computers & Accessories','Software & Digital Tools','Microphones','Fans']}
    ]
  },
  {
    id:'tv-electronics',
    label:'TV, Appliances, Electronics',
    icon:'📺',
    sections:[
      {title:'TV, Cameras & Appliances',items:['TVs & Home Entertainment','Cameras & Photography','Large Appliances','Home Appliances','Air Conditioners & Coolers','Refrigerators & Washing Machines']},
      {title:'Audio & Speakers',items:['TWS Earbuds','Wireless Neckband','Wireless Speakers','Headphone','Wired Earphones']}
    ]
  },
  {
    id:'fashion',
    label:"Men's, Women's & Kids Fashion",
    icon:'👕',
    sections:[
      {title:'Clothing & Apparel',items:['Clothing & Fashion',"Men's Clothing","Women's Clothing",'Kids & Baby Fashion']},
      {title:'Watches, Shoes & Accessories',items:['Watches','Shoes & Handbags','Bags, Wallets & Luggage','Jewellery','Sunglasses & Eyewear']}
    ]
  },
  {
    id:'beauty-fragrance',
    label:'Beauty, Fragrances & Grocery',
    icon:'🌸',
    sections:[
      {title:'Fragrances & Beauty',items:['Perfumes','Attar','Beauty & Personal Care','Luxury Beauty & Skincare','Hair Care & Grooming']},
      {title:'Health & Grocery',items:['Health & Household','Grocery & Gourmet Foods']}
    ]
  },
  {
    id:'home-kitchen',
    label:'Home, Kitchen, Furniture & Pets',
    icon:'🏠',
    sections:[
      {title:'Home & Kitchen',items:['Home & Kitchen','Kitchen & Dining','Furniture','Home Decor & Lighting','Bedding & Bath']},
      {title:'Improvement, Outdoors & Pets',items:['Home Improvement','Garden & Outdoors','Solar & Smart Home','Pet Supplies']}
    ]
  },
  {
    id:'sports-travel',
    label:'Sports, Fitness, Bags, Luggage',
    icon:'🏋️',
    sections:[
      {title:'Fitness & Travel',items:['Sports & Fitness','Luggage & Travel']}
    ]
  },
  {
    id:'toys-baby',
    label:'Toys, Baby Products, Kids',
    icon:'🧸',
    sections:[
      {title:'Toys & Baby Care',items:['Toys & Games','Baby Products']}
    ]
  },
  {
    id:'auto-industrial',
    label:'Car, Motorbike, Office & Industrial',
    icon:'🚗',
    sections:[
      {title:'Auto, Office & Business',items:['Automotive','Car & Motorbike Accessories','Office Products','Stationery & School Supplies','Industrial & Scientific']}
    ]
  },
  {
    id:'books-music-games',
    label:'Books, Movies, Music & Games',
    icon:'📚',
    sections:[
      {title:'Entertainment & Learning',items:['Books','Movies & Music','Musical Instruments','Video Games & Consoles']}
    ]
  },
  {
    id:'gifts',
    label:'Gift Cards & Gifts',
    icon:'🎁',
    sections:[
      {title:'Gifting',items:['Gift Cards & Gifts']}
    ]
  }
];

let drawerExpandedAll=false;
let activeDrawerGroupId=null;

function renderDepartmentMenu(){
  const root=document.getElementById('lhDepartmentMenuContent');
  if(!root)return;

  if(activeDrawerGroupId){
    const group=AMAZON_DEPARTMENT_TREE.find(g=>g.id===activeDrawerGroupId);
    if(group){
      root.innerHTML=`
        <button type="button" class="lh-drawer-back" onclick="drawerBackToMain()">← MAIN MENU</button>
        ${group.sections.map(sec=>`
          <section class="lh-drawer-group">
            <h3>${escapeHTML(sec.title)}</h3>
            ${sec.items.map(name=>{
              const meta=findCategoryMeta(name);
              return `<button type="button" class="lh-drawer-item" onclick="showCategory('${escJsAttr(name)}');closeDepartmentMenu()"><span>${meta.icon||'›'}</span><span class="lh-drawer-label">${escapeHTML(name)}</span><b>›</b></button>`;
            }).join('')}
          </section>
        `).join('')}
      `;
      return;
    }
  }

  const visibleGroups=drawerExpandedAll?AMAZON_DEPARTMENT_TREE:AMAZON_DEPARTMENT_TREE.slice(0,4);
  root.innerHTML=`
    <section class="lh-drawer-group">
      <h3>Trending</h3>
      <button type="button" class="lh-drawer-item" onclick="goDrawerSection('best-sellers')"><span>🔥</span><span class="lh-drawer-label">Best Sellers</span></button>
      <button type="button" class="lh-drawer-item" onclick="goDrawerSection('new-arrivals')"><span>✨</span><span class="lh-drawer-label">New Releases</span></button>
      <button type="button" class="lh-drawer-item" onclick="goDrawerSection('deals')"><span>🏷️</span><span class="lh-drawer-label">Today's Deals</span></button>
      <button type="button" class="lh-drawer-item" onclick="showCategory('ALL');closeDepartmentMenu()"><span>🛍️</span><span class="lh-drawer-label">All Products</span></button>
    </section>

    <section class="lh-drawer-group">
      <h3>Shop by Category</h3>
      ${visibleGroups.map(g=>`
        <button type="button" class="lh-drawer-item" onclick="openDepartmentSubmenu('${escJsAttr(g.id)}')">
          <span>${g.icon}</span>
          <span class="lh-drawer-label">${escapeHTML(g.label)}</span>
          <b>›</b>
        </button>
      `).join('')}
      <button type="button" class="lh-drawer-item lh-drawer-see-all" onclick="toggleDrawerAllCategories()">
        <span>${drawerExpandedAll?'▴':'▾'}</span>
        <span class="lh-drawer-label">${drawerExpandedAll?'See less':'See all'}</span>
      </button>
    </section>

    <section class="lh-drawer-group">
      <h3>Programs &amp; Features</h3>
      <a class="lh-drawer-item" href="/seller.html"><span>🏪</span><span class="lh-drawer-label">Sell on Luxurious Hub</span><b>›</b></a>
      <button type="button" class="lh-drawer-item" onclick="goDrawerSection('deals')"><span>💸</span><span class="lh-drawer-label">Deals &amp; Offers</span></button>
      <button type="button" class="lh-drawer-item" onclick="openWishlist();closeDepartmentMenu()"><span>♥</span><span class="lh-drawer-label">Your Wishlist</span></button>
    </section>
  `;
}
function openDepartmentSubmenu(groupId){activeDrawerGroupId=groupId;renderDepartmentMenu();document.querySelector('.lh-department-drawer')?.scrollTo({top:0});}
function drawerBackToMain(){activeDrawerGroupId=null;renderDepartmentMenu();}
function toggleDrawerAllCategories(){drawerExpandedAll=!drawerExpandedAll;renderDepartmentMenu();}
function goDrawerSection(sectionId){closeDepartmentMenu();document.getElementById(sectionId)?.scrollIntoView({behavior:'smooth'});}
function openDepartmentMenu(){
  const el=document.getElementById('lhDepartmentOverlay');if(!el)return;
  activeDrawerGroupId=null;renderDepartmentMenu();
  el.classList.add('show');el.setAttribute('aria-hidden','false');document.body.classList.add('lh-menu-open');
}
function closeDepartmentMenu(){
  const el=document.getElementById('lhDepartmentOverlay');if(!el)return;
  el.classList.remove('show');el.setAttribute('aria-hidden','true');document.body.classList.remove('lh-menu-open');
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDepartmentMenu()});

/* ---------- Price Deal Tiles ---------- */
function renderDealPriceTiles(){
  const root=document.getElementById('lhPriceTiles');if(!root)return;
  const tiles=[
    {badge:'POCKET FRIENDLY',title:'Under ₹199',sub:'Shop budget picks',range:'0-199'},
    {badge:'TOP DEALS',title:'Under ₹499',sub:'Everyday bestsellers',range:'0-499'},
    {badge:'VALUE STORE',title:'₹500 – ₹999',sub:'Explore value finds',range:'500-999'},
    {badge:'FEATURED PICKS',title:'₹1,000 – ₹2,499',sub:'Popular upgrades',range:'1000-2499'},
    {badge:'ALL OFFERS',title:'Over ₹2,500',sub:'Premium collection',range:'2500-999999'}
  ];
  root.innerHTML=tiles.map(t=>`
    <button type="button" class="lh-deal-tile" onclick="setPriceFilter('${t.range}',true)">
      <span class="lh-deal-tile-tag">${t.badge}</span>
      <strong>${t.title}</strong>
      <span>${t.sub} →</span>
    </button>
  `).join('');
}

/* ---------- Amazon-style 2x2 Quad Cards using real assets/products ---------- */
function pickCategoryThumb(catName){
  const live=state.products.find(p=>p.active&&p.category===catName&&productImage(p,'listing'));
  if(live)return {img:safeImageUrl(productImage(live,'listing')),icon:''};
  const meta=findCategoryMeta(catName);
  return {img:safeImageUrl(meta.image||''),icon:meta.icon||'🛍️'};
}
function renderAmazonQuadCards(){
  const root=document.getElementById('lhQuadSection');if(!root)return;
  const cards=[
    {title:'Mobiles, laptops & computers',more:'See all mobiles',go:'Mobiles & Smartphones',items:['Mobiles & Smartphones','Laptops & Tablets','Computers & Accessories','Smartwatches & Wearables']},
    {title:'TVs, audio & appliances',more:'Explore electronics',go:'TVs & Home Entertainment',items:['TVs & Home Entertainment','Large Appliances','TWS Earbuds','Wireless Speakers']},
    {title:'Fashion for men, women & kids',more:'Shop fashion',go:'Clothing & Fashion',items:["Men's Clothing","Women's Clothing",'Shoes & Handbags','Watches']},
    {title:'Home, kitchen & daily needs',more:'Shop home',go:'Home & Kitchen',items:['Home & Kitchen','Kitchen & Dining','Furniture','Grocery & Gourmet Foods']},
    {title:'Fragrances, beauty & grooming',more:'Explore beauty',go:'Beauty & Personal Care',items:['Perfumes','Attar','Luxury Beauty & Skincare','Hair Care & Grooming']},
    {title:'Mobile & charging accessories',more:'Shop accessories',go:'Mobile Accessories',items:['Power Banks','Charger','Data Cables','Holders & Stands']},
    {title:'Cameras, coolers & smart home',more:'Browse appliances',go:'Home Appliances',items:['Cameras & Photography','Air Conditioners & Coolers','Home Decor & Lighting','Solar & Smart Home']},
    {title:'Sports, auto, books & toys',more:'Browse all categories',go:'ALL',items:['Sports & Fitness','Car & Motorbike Accessories','Toys & Games','Books']}
  ];
  root.innerHTML=cards.map(c=>`
    <article class="lh-quad-card">
      <h2>${escapeHTML(c.title)}</h2>
      <div class="lh-quad-items">
        ${c.items.map(name=>{
          const t=pickCategoryThumb(name);
          return `<button type="button" class="lh-quad-item" onclick="showCategory('${escJsAttr(name)}')">
            <div class="lh-quad-thumb">${t.img?`<img src="${escapeHTML(t.img)}" alt="${escapeHTML(name)}" loading="lazy">`:`<span class="lh-quad-emoji">${t.icon}</span>`}</div>
            <span>${escapeHTML(name)}</span>
          </button>`;
        }).join('')}
      </div>
      <button type="button" class="lh-quad-more" onclick="${c.go==='ALL'?'openDepartmentMenu()':`showCategory('${escJsAttr(c.go)}')`}">${escapeHTML(c.more)}</button>
    </article>
  `).join('');
}

function renderQuickCategoryLinks(){
  const root=document.getElementById('lhQuickCategoryLinks');if(!root)return;
  const picks=[
    'Mobiles & Smartphones','Laptops & Tablets','Computers & Accessories','TVs & Home Entertainment',
    'Smartwatches & Wearables','Cameras & Photography','Large Appliances','Home Appliances',
    'Watches','Perfumes','Attar',"Men's Clothing","Women's Clothing",'Shoes & Handbags',
    'Home & Kitchen','Furniture','Beauty & Personal Care','Grocery & Gourmet Foods',
    'Mobile Accessories','TWS Earbuds','Wireless Speakers','Power Banks','Sports & Fitness','Toys & Games'
  ];
  root.innerHTML=picks.map(n=>{
    const x=findCategoryMeta(n);
    const img=safeImageUrl(x.image||'');
    return `<button type="button" class="lh-quick-category" onclick="showCategory('${escJsAttr(x.name)}')">
      <span class="lh-quick-thumb">${img?`<img src="${escapeHTML(img)}" alt="" loading="lazy" width="72" height="72">`:`<span class="lh-quick-emoji">${x.icon||'🛍️'}</span>`}</span>
      <strong>${escapeHTML(x.name)}</strong>
      <b>Shop now</b>
    </button>`;
  }).join('');
}

function renderStoreCategoryTiles(){ensureStoreCategoryStyles();renderQuickCategoryLinks();renderAmazonQuadCards();renderDealPriceTiles();}

function findStoreGrid(targetIds,sectionIds){for(const id of targetIds){if(document.getElementById(id))return document.getElementById(id)}for(const id of sectionIds){const section=document.getElementById(id);const grid=section?.querySelector('.grid,.product-grid');if(grid){if(!grid.id)grid.id='lhGrid-'+id;return grid}}return null}
function renderStoreCategorySections(){
  const fixed=[
    {name:'Watches',targets:['watchGrid','watchesGrid'],sections:['watches']},
    {name:'Perfumes',targets:['perfumeGrid','perfumesGrid'],sections:['perfumes']},
    {name:'Attar',targets:['attarGrid'],sections:['attar']},
    {name:'Mobile Accessories',targets:['accessoryGrid','accessoriesGrid'],sections:['accessories']}
  ];
  const used=new Set();
  for(const item of fixed){
    const grid=findStoreGrid(item.targets,item.sections);
    if(!grid)continue;
    used.add(item.name);
    const section=grid.closest('section');
    const count=state.products.filter(p=>p.category===item.name&&p.active).length;
    if(section)section.hidden=count===0;
    renderCategoryWithMore(item.name,grid.id);
  }
  let wrapper=document.getElementById('lhDynamicCategorySections');
  if(!wrapper){
    wrapper=document.createElement('div');
    wrapper.id='lhDynamicCategorySections';
    const anchor=document.getElementById('accessories')||findStoreGrid(['accessoryGrid','accessoriesGrid'],['accessories'])?.closest('section')||document.getElementById('attar')||document.getElementById('featured');
    if(anchor)anchor.insertAdjacentElement('afterend',wrapper);
    else document.querySelector('main')?.appendChild(wrapper);
  }
  wrapper.innerHTML='';
  const extra=STORE_CATEGORIES.filter(c=>!used.has(c.name)&&state.products.filter(p=>p.category===c.name&&p.active).length>=4);
  for(const c of extra){
    const id='lhGrid-'+c.id;
    const section=document.createElement('section');
    section.className='section lh-card-surface lh-dynamic-category';
    section.id='lhSection-'+c.id;
    section.innerHTML=`<div class="section-head"><div><div class="eyebrow">${escapeHTML(c.kicker)}</div><h2>${escapeHTML(c.title)}</h2></div><button type="button" class="link" onclick="showCategory('${escJsAttr(c.name)}')">View all ${escapeHTML(c.name)} →</button></div><div class="grid" id="${id}"></div>`;
    wrapper.appendChild(section);
    renderCategoryWithMore(c.name,id);
  }
}
function refreshStoreCategoryViews(){renderStoreCategoryTiles();renderStoreCategorySections();}

const rupee=n=>'₹'+Number(n).toLocaleString('en-IN');
function productImage(p,size='large'){return p?.images?.[size]||p?.image_variants?.[size]?.url||p?.image_url||'';}
async function api(path,opt={}){const r=await fetch(path,{headers:{'content-type':'application/json',...(opt.headers||{})},credentials:'same-origin',...opt});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Request failed');return d}
function save(){localStorage.setItem('lh_cart',JSON.stringify(state.cart));localStorage.setItem('lh_wish',JSON.stringify(state.wishlist));updateCounts()}
function updateCounts(){const c=state.cart.reduce((s,x)=>s+Number(x.qty||0),0);const w=state.wishlist.length;const b=document.getElementById('bagCount')||document.getElementById('cartBadge');const wb=document.getElementById('wishCount')||document.getElementById('wishBadge');const mb=document.getElementById('mobileBagCount');if(b)b.textContent=c;if(wb)wb.textContent=w;if(mb)mb.textContent=c}
function updateBadges(){updateCounts()}
function placeholder(cat){
  const meta=findCategoryMeta(cat||'Mobile Accessories');
  const img=safeImageUrl(meta.image||'');
  if(img)return `<div class="placeholder"><img class="lx-placeholder-img" src="${escapeHTML(img)}" alt="${escapeHTML(cat||'Product')}" loading="lazy"></div>`;
  return `<div class="placeholder"><span class="lx-placeholder-icon" aria-hidden="true">${meta.icon||'🛍️'}</span><span>${escapeHTML(cat||'Luxurious Hub')}</span></div>`;
}

function card(p){
  const id=Number(p.id),price=Number(p.price)||0,mrp=Number(p.mrp)||0,stock=Math.max(0,Number(p.stock)||0);
  const off=mrp>price&&mrp>0?Math.round((1-price/mrp)*100):0;
  const image=safeImageUrl(productImage(p,'listing'));
  const wished=state.wishlist.includes(id);
  const rating=Number(p.rating);
  const sellerName=p.seller_business_name||'Luxurious Hub';
  const sellerLink=p.public_seller_id?`<a class="seller-by" href="/seller-store.html?id=${Number(p.public_seller_id)}" onclick="event.stopPropagation()">Sold by <strong>${escapeHTML(sellerName)}</strong></a>`:`<span class="seller-by">Sold by <strong>Luxurious Hub</strong></span>`;
  return `<article class="product" data-product-id="${id}" onclick="openProductPage(${id})"><div class="product-media">${image?`<img src="${escapeHTML(image)}" alt="${escapeHTML(p.name)}" loading="lazy" decoding="async">`:placeholder(p.category)}<span class="badge">${off?`${off}% off`:escapeHTML(p.tag||'New')}</span><button class="heart" type="button" aria-label="${wished?'Remove':'Add'} ${escapeHTML(p.name)} ${wished?'from':'to'} wishlist" aria-pressed="${wished}" onclick="event.stopPropagation();toggleWish(${id})">${wished?'♥':'♡'}</button></div><div class="meta"><div class="muted">${escapeHTML(p.category)}</div><div class="name">${escapeHTML(p.name)}</div><div class="muted product-rating">${Number.isFinite(rating)&&rating>0?`<span aria-label="Rated ${rating.toFixed(1)} out of 5">${rating.toFixed(1)} ★</span>`:'New listing'} · ${stock>0?'In stock':'Out of stock'}</div><div class="prices"><span class="price">${rupee(price)}</span>${off?`<span class="mrp">${rupee(mrp)}</span><span class="off">(${off}% off)</span>`:''}</div>${sellerLink}<div class="mini-actions"><button type="button" class="mini" ${stock<1?'disabled':''} onclick="event.stopPropagation();addCart(${id})">Add to Cart</button><button type="button" class="mini" ${stock<1?'disabled':''} onclick="event.stopPropagation();buyNow(${id})">Buy Now</button></div></div></article>`;
}
function render(list,target,limit=8){
  const el=document.getElementById(target);if(!el)return;
  const items=(Array.isArray(list)?list:[]).filter(p=>p&&p.active);
  el.innerHTML=items.length
    ?items.slice(0,limit).map(card).join('')
    :'<div class="lh-empty-category" role="status" style="grid-column:1/-1;padding:22px;color:#565959;background:#F7F8F8;border-radius:6px">Products coming soon in this category. Please check back soon.</div>';
}
function renderCategoryWithMore(category,target){
  const items=state.products.filter(p=>p.category===category&&p.active);
  const grid=document.getElementById(target);
  const buttonId=target+'ViewAll';
  document.getElementById(buttonId)?.remove();
  if(!grid)return;
  render(items,target,4);
  if(items.length<=4)return;
  const btn=document.createElement('button');
  btn.id=buttonId;
  btn.type='button';
  btn.className='btn alt';
  btn.textContent='View All '+category+' →';
  btn.style.cssText='display:block;margin:16px auto 0;padding:9px 22px';
  btn.dataset.expanded='false';
  btn.onclick=()=>{
    const expanded=btn.dataset.expanded==='true';
    if(expanded){render(items,target,4);btn.dataset.expanded='false';btn.textContent='View All '+category+' →';}
    else{render(items,target,items.length);btn.dataset.expanded='true';btn.textContent='Show Less ↑';}
  };
  grid.insertAdjacentElement('afterend',btn);
}

function renderMarketplaceSections(){
  const active=state.products.filter(p=>p&&p.active);
  const deals=active.filter(p=>Number(p.mrp)>Number(p.price)&&Number(p.mrp)>0).sort((a,b)=>(Number(b.mrp)-Number(b.price))-(Number(a.mrp)-Number(a.price)));
  const dealsSection=document.getElementById('deals');if(dealsSection)dealsSection.hidden=!deals.length;
  render(deals,'dealGrid',4);
  const usedIds=new Set(deals.slice(0,4).map(p=>Number(p.id)));
  const pickDistinct=(source,count=4)=>{
    const fresh=source.filter(p=>!usedIds.has(Number(p.id)));
    const list=(fresh.length>=count?fresh:[...fresh,...source.filter(p=>!fresh.includes(p))]).slice(0,count);
    list.forEach(p=>usedIds.add(Number(p.id)));
    return list;
  };
  const bestList=pickDistinct([...active].sort((a,b)=>Number(b.rating||0)-Number(a.rating||0)),4);
  const bestSection=document.getElementById('best-sellers');if(bestSection)bestSection.hidden=!active.length;
  render(bestList,'bestSellerGrid',4);
  const newList=pickDistinct([...active].reverse(),4);
  const newSection=document.getElementById('new-arrivals');if(newSection)newSection.hidden=!active.length;
  render(newList,'newArrivalGrid',4);
  const trendList=pickDistinct([...active].sort((a,b)=>(Number(b.stock||0)-Number(a.stock||0))),4);
  const trendSection=document.getElementById('trending');if(trendSection)trendSection.hidden=!active.length;
  render(trendList,'trendingGrid',4);
  const recSection=document.getElementById('recommended');if(recSection)recSection.hidden=!active.length;
  render(active,'recommendedGrid',8);
  const brands=[...new Set(active.map(p=>String(p.brand||p.brand_name||'').trim()).filter(Boolean))].sort();
  const brandSection=document.getElementById('featured-brands');
  if(brandSection){brandSection.hidden=!brands.length;document.getElementById('brandList').innerHTML=brands.map(b=>`<button type="button" class="brand-chip" onclick="searchBrand('${escJsAttr(b)}')">${escapeHTML(b)}</button>`).join('');}
  renderRecentlyViewed();
}
function searchBrand(brand){
  const hits=state.products.filter(p=>p.active&&String(p.brand||p.brand_name||'').toLowerCase()===String(brand).toLowerCase());
  const title=document.getElementById('catalogTitle');if(title)title.textContent=brand+' products';
  const countEl=document.getElementById('listingCount');if(countEl)countEl.textContent=`${hits.length} result${hits.length===1?'':'s'}`;
  render(hits,'productGrid',40);
  document.getElementById('featured')?.scrollIntoView({behavior:'smooth'});
}
function renderRecentlyViewed(){
  const ids=readStoredArray('lh_recent').map(Number).filter((id,i,a)=>a.indexOf(id)===i).slice(0,8);
  const items=ids.map(id=>state.products.find(p=>Number(p.id)===id&&p.active)).filter(Boolean);
  const section=document.getElementById('recently-viewed');if(section)section.hidden=!items.length;
  render(items,'recentGrid',8);
}

function setPriceFilter(val,scroll=false){
  const select=document.getElementById('listingPrice');if(select)select.value=val;
  document.querySelectorAll('input[name="priceFilter"]').forEach(el=>{el.checked=el.value===val;});
  applyListingControls();
  if(scroll)document.getElementById('featured')?.scrollIntoView({behavior:'smooth'});
}

let listingLimit=12;
function applyListingControls(keepLimit=false){
  if(!keepLimit)listingLimit=12;
  const cat=document.getElementById('listingCategory')?.value||'ALL';
  const price=document.getElementById('listingPrice')?.value||'ALL';
  const sort=document.getElementById('listingSort')?.value||'featured';
  document.querySelectorAll('input[name="priceFilter"]').forEach(el=>{el.checked=el.value===price;});
  let list=state.products.filter(p=>p.active&&(cat==='ALL'||p.category===cat));
  if(price!=='ALL'){const [min,max]=price.split('-').map(Number);list=list.filter(p=>Number(p.price)>=min&&Number(p.price)<=max);}
  if(sort==='price-low')list.sort((a,b)=>Number(a.price)-Number(b.price));
  if(sort==='price-high')list.sort((a,b)=>Number(b.price)-Number(a.price));
  if(sort==='newest')list.reverse();
  if(sort==='rating')list.sort((a,b)=>Number(b.rating||0)-Number(a.rating||0));
  const countEl=document.getElementById('listingCount');
  if(countEl)countEl.textContent=`${list.length} result${list.length===1?'':'s'}`;
  render(list,'productGrid',listingLimit);
  const oldBtn=document.getElementById('productGridLoadMore');if(oldBtn)oldBtn.remove();
  if(list.length>listingLimit){
    const grid=document.getElementById('productGrid');
    if(grid){
      const btn=document.createElement('button');
      btn.id='productGridLoadMore';btn.type='button';btn.className='btn alt';
      btn.style.cssText='display:block;margin:20px auto 0;padding:10px 28px';
      btn.textContent=`Show More Products (${list.length-listingLimit} more) →`;
      btn.onclick=()=>{listingLimit+=12;applyListingControls(true);};
      grid.insertAdjacentElement('afterend',btn);
    }
  }
}
function clearListingControls(){
  const cat=document.getElementById('listingCategory');if(cat)cat.value='ALL';
  const sort=document.getElementById('listingSort');if(sort)sort.value='featured';
  const title=document.getElementById('catalogTitle');if(title)title.textContent='Popular Products';
  setPriceFilter('ALL');
}

function amzPickImg(p){
  const direct=safeImageUrl(productImage(p,'listing')||p?.image_url||'');
  if(direct)return direct;
  const meta=findCategoryMeta(p?.category||'Mobile Accessories');
  return safeImageUrl(meta.image||'');
}
function amzQuadCard(title,itemsHtml,footerLabel,footerAction){
  return `<article class="amz-qcard"><div class="amz-qcard-head"><h2>${escapeHTML(title)}</h2><button type="button" class="amz-qcard-arrow" aria-label="${escapeHTML(title)}" onclick="${footerAction}">›</button></div><div class="amz-qitems">${itemsHtml}</div><button type="button" class="amz-qfooter-link" onclick="${footerAction}">${escapeHTML(footerLabel)}</button></article>`;
}
function amzProdTile(p,showDeal=false){
  if(!p)return '';
  const id=Number(p.id),price=Number(p.price)||0,mrp=Number(p.mrp)||0;
  const off=mrp>price&&mrp>0?Math.round((1-price/mrp)*100):0;
  const img=amzPickImg(p);
  return `<button type="button" class="amz-qitem" onclick="openProductPage(${id})"><div class="amz-qthumb">${img?`<img src="${escapeHTML(img)}" alt="${escapeHTML(p.name)}" loading="lazy">`:`<img src="/assets/banners/deals-499.jpg" alt="${escapeHTML(p.name)}" loading="lazy">`}</div><span class="amz-qlabel">${escapeHTML(p.name)}</span>${showDeal?`<div class="amz-qprice-row"><span class="amz-qprice">${rupee(price)}</span>${off?`<span class="amz-qmrp">${rupee(mrp)}</span>`:''}</div>${off?`<div class="amz-qdeal-row"><span class="amz-qoff">${off}% off</span><span class="amz-qdeal-text">Limited time deal</span></div>`:''}`:''}</button>`;
}
function amzCatTile(label,sub,imgSrc,actionJs,fullBleed=false){
  return `<button type="button" class="amz-qitem" onclick="${actionJs}"><div class="amz-qthumb${fullBleed?' full-bleed':''}"><img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(label)}" loading="lazy"></div><span class="amz-qlabel">${escapeHTML(label)}${sub?' · '+escapeHTML(sub):''}</span></button>`;
}
function renderAmzQuadRows(){
  const root=document.getElementById('amzQuadRows');if(!root)return;
  const active=state.products.filter(p=>p&&p.active);
  const under499=active.filter(p=>Number(p.price)<=499).slice(0,4);
  const deals=active.filter(p=>Number(p.mrp)>Number(p.price)).sort((a,b)=>((b.mrp-b.price)/b.mrp)-((a.mrp-a.price)/a.mrp));
  const recentIds=readStoredArray('lh_recent').map(Number);
  const keepList=[...recentIds.map(id=>active.find(p=>Number(p.id)===id)).filter(Boolean),...active].filter((p,i,a)=>p&&a.findIndex(x=>Number(x.id)===Number(p.id))===i).slice(0,4);
  const recDeals=(deals.length>=4?deals:active).slice(4,8);
  const cardRecList=recDeals.length>=4?recDeals:active.slice(0,4);
  const cardDealsList=under499.length>=4?under499:(deals.length>=4?deals:active).slice(0,4);
  const fallbackImg='/assets/banners/deals-499.jpg';

  const priceTilesHtml=[
    {cl:'amz-pt-1',top:'Under',num:'₹99',lbl:'Mega savings',range:'0-199'},
    {cl:'amz-pt-2',top:'Under',num:'₹199',lbl:'Budget buys',range:'0-199'},
    {cl:'amz-pt-3',top:'Under',num:'₹299',lbl:'Value picks',range:'0-499'},
    {cl:'amz-pt-4',top:'Under',num:'₹499',lbl:'Explore more',range:'0-499'}
  ].map(t=>`<button type="button" class="amz-qitem" onclick="setPriceFilter('${t.range}',true)"><div class="amz-price-tile ${t.cl}"><small>${t.top}</small><strong>${t.num}</strong></div><span class="amz-qlabel">${t.lbl}</span></button>`).join('');

  const cards=[
    // Row 1
    amzQuadCard('All under ₹499 | Fashion, home & more',priceTilesHtml,'See all deals',"setPriceFilter('0-499',true)"),
    amzQuadCard('Trending Deals under ₹499',cardDealsList.length?cardDealsList.map(p=>amzProdTile(p,true)).join(''):amzCatTile('Value deals','Up to 60% off','/assets/banners/deals-499.jpg',"setPriceFilter('0-499',true)",true),'Shop all deals',"setPriceFilter('0-499',true)"),
    amzQuadCard('Keep shopping for',keepList.length?keepList.map(p=>amzProdTile(p,false)).join(''):amzCatTile('Explore store','All products',fallbackImg,"showCategory('ALL')",true),'View browsing history',"showCategory('ALL')"),
    amzQuadCard('Up to 70% off | Best deals on mobile accessories',
      amzCatTile('Earbuds & TWS','Up to 70% off','/assets/categories/tws-earbuds.webp',"showCategory('TWS Earbuds')")+
      amzCatTile('Power banks','Fast charging','/assets/categories/power-banks.webp',"showCategory('Power Banks')")+
      amzCatTile('Chargers','USB-C & GaN','/assets/categories/charger.webp',"showCategory('Charger')")+
      amzCatTile('Data cables','Durable braided','/assets/categories/data-cables.webp',"showCategory('Data Cables')"),
      'See all offers',"showCategory('Mobile Accessories')"),
    // Row 2
    amzQuadCard('Mobiles, laptops & work essentials',
      amzCatTile('Mobiles & 5G','Latest phones','/assets/banners/mobiles-tech.jpg',"showCategory('Mobiles & Smartphones')",true)+
      amzCatTile('Laptops & PCs','Up to 40% off','/assets/banners/laptops-office.jpg',"showCategory('Laptops & Tablets')",true)+
      amzCatTile('Headphones','Over-ear audio','/assets/categories/headphone.webp',"showCategory('Headphone')")+
      amzCatTile('Phone stands','Desk & travel','/assets/categories/holders-stands.webp',"showCategory('Holders & Stands')"),
      'Shop electronics',"showCategory('Mobiles & Smartphones')"),
    amzQuadCard('Home, kitchen & everyday upgrades',
      amzCatTile('Kitchen essentials','Starting ₹99','/assets/banners/home-kitchen.jpg',"showCategory('Kitchen & Dining')",true)+
      amzCatTile('Portable fans','Cooling picks','/assets/categories/fans.webp',"showCategory('Fans')")+
      amzCatTile('Microphones','Creator gear','/assets/categories/microphones.webp',"showCategory('Microphones')")+
      amzCatTile('Home & appliances','Browse all','/assets/banners/deals-499.jpg',"showCategory('Home & Kitchen')",true),
      'Shop home & kitchen',"showCategory('Home & Kitchen')"),
    amzQuadCard('Fashion, watches & personal style',
      amzCatTile('Watches','Everyday & classic','/assets/categories/watches.webp',"showCategory('Watches')")+
      amzCatTile('Clothing & fashion','New arrivals','/assets/banners/fashion-home.jpg',"showCategory('Clothing & Fashion')",true)+
      amzCatTile('Perfumes','Long lasting','/assets/categories/perfumes.webp',"showCategory('Perfumes')")+
      amzCatTile('Attar','Pure extracts','/assets/categories/attar.webp',"showCategory('Attar')"),
      'See more styles',"showCategory('Clothing & Fashion')"),
    amzQuadCard('Recommended deals for you',cardRecList.length?cardRecList.map(p=>amzProdTile(p,true)).join(''):amzCatTile('Top deals','Explore now',fallbackImg,"showCategory('ALL')",true),'Explore all deals',"showCategory('ALL')"),
    // Row 3
    amzQuadCard('Audio, speakers & wireless gear',
      amzCatTile('Wireless speakers','Portable sound','/assets/categories/wireless-speakers.webp',"showCategory('Wireless Speakers')")+
      amzCatTile('Neckbands','All-day battery','/assets/categories/wireless-neckband.webp',"showCategory('Wireless Neckband')")+
      amzCatTile('Wired earphones','Plug & play','/assets/categories/wired-earphones.webp',"showCategory('Wired Earphones')")+
      amzCatTile('Audio combos','Top rated','/assets/banners/audio-gadgets.jpg',"showCategory('TWS Earbuds')",true),
      'Shop all audio',"showCategory('Wireless Speakers')"),
    amzQuadCard('Fragrances, beauty & personal care',
      amzCatTile('Perfumes','Eau de Parfum','/assets/categories/perfumes.webp',"showCategory('Perfumes')")+
      amzCatTile('Attar','Signature scents','/assets/categories/attar.webp',"showCategory('Attar')")+
      amzCatTile('Beauty & skincare','Daily care','/assets/banners/fashion-home.jpg',"showCategory('Beauty & Personal Care')",true)+
      amzCatTile('Grooming','Shop essentials','/assets/banners/deals-499.jpg',"showCategory('Hair Care & Grooming')",true),
      'Explore beauty',"showCategory('Beauty & Personal Care')"),
    amzQuadCard('Office, study & creator picks',
      amzCatTile('Laptops & desks','Work setups','/assets/banners/laptops-office.jpg',"showCategory('Computers & Accessories')",true)+
      amzCatTile('Microphones','Clear voice','/assets/categories/microphones.webp',"showCategory('Microphones')")+
      amzCatTile('Holders & stands','Hands-free','/assets/categories/holders-stands.webp',"showCategory('Holders & Stands')")+
      amzCatTile('Chargers & cables','Stay powered','/assets/categories/charger.webp',"showCategory('Charger')"),
      'Browse office products',"showCategory('Office Products')"),
    amzQuadCard('Explore every department',
      amzCatTile('Mobiles & tech','Shop now','/assets/banners/mobiles-tech.jpg',"showCategory('Mobiles & Smartphones')",true)+
      amzCatTile('Home & kitchen','Shop now','/assets/banners/home-kitchen.jpg',"showCategory('Home & Kitchen')",true)+
      amzCatTile('Fashion & watches','Shop now','/assets/banners/fashion-home.jpg',"showCategory('Clothing & Fashion')",true)+
      amzCatTile('All 62 categories','Open menu','/assets/banners/audio-gadgets.jpg',"openDepartmentMenu()",true),
      'See all departments',"openDepartmentMenu()")
  ];
  root.innerHTML=cards.join('');
}

function renderAmzCarousel(){
  const track=document.getElementById('amzCarouselTrack');if(!track)return;
  const active=state.products.filter(p=>p&&p.active).slice(0,12);
  if(!active.length){track.innerHTML='<p class="muted">Products will appear here once added in Admin.</p>';return;}
  track.innerHTML=active.map(p=>{
    const id=Number(p.id),price=Number(p.price)||0,mrp=Number(p.mrp)||0;
    const off=mrp>price&&mrp>0?Math.round((1-price/mrp)*100):0;
    const rating=Number(p.rating)||0;
    const img=amzPickImg(p)||'/assets/banners/deals-499.jpg';
    return `<article class="amz-ccard" onclick="openProductPage(${id})"><div class="amz-cimg"><img src="${escapeHTML(img)}" alt="${escapeHTML(p.name)}" loading="lazy"></div><div class="amz-ctitle">${escapeHTML(p.name)}</div><div class="amz-crating">${rating>0?`${'★'.repeat(Math.round(rating))} <span style="color:#565959;font-weight:500">${rating.toFixed(1)}</span>`:'<span style="color:#565959;font-weight:500">New arrival</span>'}</div><div class="amz-cprice-line">${off?`<span class="amz-qoff">-${off}%</span>`:''}<span class="amz-cprice">${rupee(price)}</span></div>${off?`<div class="amz-cmeta">M.R.P.: <del>${rupee(mrp)}</del></div>`:''}<div class="amz-cmeta">${escapeHTML(p.category)}</div></article>`;
  }).join('');
}

async function load(){
  const cfg=await api('/api/config');
  state.config=cfg;
  const d=await api('/api/products');
  state.products=normalizeStoreProducts(d.products||[]);
  reconcileSavedShoppingState();
  renderStoreNavigation();
  renderDepartmentMenu();
  const categorySelect=document.getElementById('searchCategory');
  if(categorySelect){categorySelect.innerHTML='<option value="ALL">All</option>'+STORE_CATEGORIES.map(c=>`<option value="${escapeHTML(c.name)}">${escapeHTML(c.name)}</option>`).join('');}
  const listingCat=document.getElementById('listingCategory');
  if(listingCat){listingCat.innerHTML='<option value="ALL">All categories</option>'+STORE_CATEGORIES.map(c=>`<option value="${escapeHTML(c.name)}">${escapeHTML(c.name)}</option>`).join('');}
  renderAmzQuadRows();
  renderAmzCarousel();
  refreshStoreCategoryViews();
  renderMarketplaceSections();
  applyListingControls();
  updateCounts();
  if(new URLSearchParams(location.search).get('cart')==='1'){history.replaceState({},'','/');openCart();}
}

function showCategory(cat){
  const list=cat==='ALL'?state.products.filter(p=>p.active):state.products.filter(p=>p.active&&p.category===cat);
  const title=document.getElementById('productTitle')||document.getElementById('catalogTitle');
  if(title)title.textContent=cat==='ALL'?'All products':list.length?cat:`${cat} — coming soon`;
  const select=document.getElementById('listingCategory');if(select)select.value=cat;
  setPriceFilter('ALL',false);
  document.getElementById('featured')?.scrollIntoView({behavior:'smooth'});
}

function toggleWish(id){
  state.wishlist=state.wishlist.includes(Number(id))?state.wishlist.filter(x=>Number(x)!==Number(id)):[...state.wishlist,Number(id)];
  save();
  applyListingControls();
  refreshStoreCategoryViews();
  renderMarketplaceSections();
}
function addCart(id,requestedQty=1){
  const p=state.products.find(x=>Number(x.id)===Number(id));
  if(!p||!p.active||p.stock<1)return alert('This product is currently unavailable.');
  const qty=Math.max(1,Math.floor(Number(requestedQty)||1));
  const i=state.cart.find(x=>Number(x.id)===Number(id));
  const next=(i?.qty||0)+qty;
  if(next>p.stock)return alert('Only '+p.stock+' unit(s) are currently available.');
  if(i)i.qty=next;else state.cart.push({id:Number(id),qty});
  save();
  if(typeof toast==='function')toast('Added to your cart');
}
function buyNow(id,requestedQty=1){
  const p=state.products.find(x=>Number(x.id)===Number(id));
  if(!p||!p.active||p.stock<1)return alert('This product is currently unavailable.');
  const qty=Math.max(1,Math.floor(Number(requestedQty)||1));
  if(qty>p.stock)return alert('Only '+p.stock+' unit(s) are currently available.');
  state.cart=[{id:Number(id),qty}];save();openCheckout();
}
function openCart(){document.getElementById('cartOverlay').classList.add('show');renderCart()}
function closeCart(){document.getElementById('cartOverlay').classList.remove('show')}
function cartTotals(){let subtotal=0;for(const i of state.cart){const p=state.products.find(x=>Number(x.id)===Number(i.id));if(p)subtotal+=Number(p.price)*i.qty}let discount=0;if(state.coupon)discount=state.coupon.type==='percent'?Math.min(subtotal*state.coupon.value/100,state.coupon.max_discount||subtotal):Math.min(state.coupon.value,state.coupon.max_discount||state.coupon.value);const shipping=subtotal>=499||subtotal===0?0:49;return{subtotal,discount,shipping,total:subtotal-discount+shipping}}
function renderCart(){
  const el=document.getElementById('cartItems');if(!el)return;
  state.cart=state.cart.filter(i=>state.products.some(p=>Number(p.id)===Number(i.id)&&p.active&&Number(p.stock)>0));
  if(!state.cart.length){el.innerHTML='<div style="padding:50px 0;text-align:center;color:#565959">Your cart is empty.</div>';document.getElementById('cartSummary').innerHTML='';save();return;}
  el.innerHTML=state.cart.map(i=>{
    const p=state.products.find(x=>Number(x.id)===Number(i.id));if(!p)return '';
    const image=safeImageUrl(productImage(p,'small'));
    return `<div class="cart-item"><div>${image?`<img src="${escapeHTML(image)}" alt="${escapeHTML(p.name)}">`:placeholder(p.category)}</div><div><div class="muted">${escapeHTML(p.category)}</div><div class="name">${escapeHTML(p.name)}</div><strong>${rupee(p.price)}</strong><div class="qty"><button type="button" aria-label="Decrease ${escapeHTML(p.name)} quantity" onclick="qty(${Number(p.id)},-1)">−</button><span>${i.qty}</span><button type="button" aria-label="Increase ${escapeHTML(p.name)} quantity" ${i.qty>=p.stock?'disabled':''} onclick="qty(${Number(p.id)},1)">＋</button></div></div><button class="action" aria-label="Remove ${escapeHTML(p.name)} from cart" onclick="removeCart(${Number(p.id)})">✕</button></div>`;
  }).join('');
  const t=cartTotals();
  document.getElementById('cartSummary').innerHTML=`<div class="summary"><div class="cart-coupon"><input id="couponInput" placeholder="Coupon code" aria-label="Coupon code"><button onclick="applyCoupon()">Apply</button></div>${state.coupon?`<div class="row"><span>Coupon ${escapeHTML(state.coupon.code)}</span><strong>− ${rupee(t.discount)}</strong></div>`:''}<div class="row"><span>Subtotal</span><strong>${rupee(t.subtotal)}</strong></div><div class="row"><span>Shipping</span><span>${t.shipping?rupee(t.shipping):'Free'}</span></div><div class="row" style="font-size:17px;border-top:1px solid #ddd;padding-top:10px"><strong>Total</strong><strong>${rupee(t.total)}</strong></div><button class="btn" style="width:100%" onclick="openCheckout()">Proceed to Buy →</button></div>`;
}
function qty(id,d){const i=state.cart.find(x=>Number(x.id)===Number(id));const p=state.products.find(x=>Number(x.id)===Number(id));if(!i||!p)return;i.qty=Math.max(1,Math.min(p.stock,i.qty+d));save();renderCart()}
function removeCart(id){state.cart=state.cart.filter(x=>Number(x.id)!==Number(id));save();renderCart()}
async function applyCoupon(){const code=document.getElementById('couponInput').value.trim();if(!code)return;try{state.coupon=await api('/api/coupons/validate',{method:'POST',body:JSON.stringify({code,subtotal:cartTotals().subtotal})});renderCart()}catch(e){alert(e.message)}}

function closeModal(){
  const modal=document.getElementById('modal');
  if(modal)modal.classList.remove('show');
  const content=document.getElementById('modalContent');
  if(content)content.style.cssText='';
}

function openProduct(id){
  const p=state.products.find(x=>Number(x.id)===Number(id));if(!p)return;
  const modal=document.getElementById('modal');
  const panel=document.getElementById('modalContent')||document.getElementById('modalCard');
  if(!modal||!panel)return;
  panel.style.cssText='';
  const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const gallery=[];
  const addGalleryImage=(url,label='Product image')=>{const safeUrl=safeImageUrl(url);if(safeUrl&&!gallery.some(item=>item.url===safeUrl))gallery.push({url:safeUrl,label});};
  Object.entries(p.image_variants||{}).sort((a,b)=>({large:0,medium:1,listing:2,small:3}[a[0]]??9)-({large:0,medium:1,listing:2,small:3}[b[0]]??9)).forEach(([size,variant])=>addGalleryImage(variant?.url,variant?.title||`${size} product image`));
  addGalleryImage(productImage(p,'large'),p.name||'Product image');
  if(!gallery.length)addGalleryImage(p.image_url,p.name||'Product image');
  let specs=p.specifications||{};if(typeof specs==='string'){try{specs=JSON.parse(specs||'{}')}catch{specs={}}}
  function flatten(obj,prefix=''){
    if(Array.isArray(obj))return [[prefix||'Details',obj.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(', ')]];
    if(!obj||typeof obj!=='object')return prefix?[[prefix,String(obj??'—')]]:[];
    return Object.entries(obj).flatMap(([k,v])=>{const label=prefix?prefix+' · '+k:k;return v&&typeof v==='object'?flatten(v,label):[[label,String(v??'—')]];});
  }
  const entries=flatten(specs);
  const warrantyPattern=/warranty|guarantee|service period/i;
  const makerPattern=/brand|manufacturer|model name|model number|country of origin|manufactured by|marketed by|importer|packer/i;
  const highlights=entries.slice(0,4);
  const specificationRows=entries.filter(([k])=>!warrantyPattern.test(k)&&!makerPattern.test(k));
  const warrantyRows=entries.filter(([k])=>warrantyPattern.test(k));
  const makerRows=entries.filter(([k])=>makerPattern.test(k));
  modal.classList.add('show');
  panel.innerHTML=`<button class="action" style="float:right" onclick="closeModal()">✕</button><div class="product-detail"><div class="lh-product-gallery">${gallery.length?`<img id="lhProductMainImage" class="mainimg" src="${esc(gallery[0].url)}" alt="${esc(p.name)}" loading="eager" decoding="async">`:placeholder(p.category)}${gallery.length>1?`<div class="lh-product-thumbnails" aria-label="More product images">${gallery.map((item,index)=>`<button type="button" class="lh-product-thumb ${index===0?'active':''}" data-gallery-index="${index}" aria-label="View ${esc(item.label)}" aria-pressed="${index===0}"><img src="${esc(item.url)}" alt="" loading="lazy"></button>`).join('')}</div>`:''}</div><div><div class="eyebrow">${esc(p.category)}</div><h2 style="font-size:28px">${esc(p.name)}</h2><p class="muted" style="margin-top:10px">${esc(p.description||'Product available on Luxurious Hub.')}</p><div class="prices" style="margin:16px 0"><span class="price" style="font-size:26px">${rupee(p.price)}</span><span class="mrp">${rupee(p.mrp)}</span></div><h3 style="font:700 16px Arial;padding:12px 0;border-bottom:2px solid #18392b">Product Highlights</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 14px">${highlights.length?highlights.map(([k,v])=>`<div style="padding:11px 0;border-bottom:1px solid #e7e6df;font-size:12px;min-width:0"><div style="color:#565959;margin-bottom:5px">${esc(k)}</div><strong style="font-weight:600;overflow-wrap:anywhere">${esc(v)}</strong></div>`).join(''):'<p>No product highlights added yet.</p>'}</div><h3 style="font:700 16px Arial;padding:12px 0;margin-top:20px;border-bottom:2px solid #18392b">All Details</h3><div style="display:flex;flex-wrap:wrap;gap:6px;margin:12px 0"><button type="button" class="mini" data-spec-tab="Specifications">Specifications</button><button type="button" class="mini" data-spec-tab="Warranty">Warranty</button><button type="button" class="mini" data-spec-tab="Manufacturer Info">Manufacturer Info</button></div><div id="allDetailsContent"></div><section style="margin-top:24px;padding:16px;background:#f7f7f2;border-radius:6px"><h3 style="font:700 16px Arial">Ratings and Reviews</h3><p style="font-size:14px;margin:12px 0">${Number(p.rating)>0?'★ '+Number(p.rating).toFixed(1)+' / 5':'Not rated yet'}</p><a class="mini" style="display:inline-block;text-decoration:none" href="/product.html?id=${Number(p.id)}#reviews">Read &amp; write customer reviews →</a></section><div class="lh-detail-stock" role="status">${Number(p.stock)>0?`${Number(p.stock)} unit(s) available`:'Currently out of stock'}</div><div class="lh-detail-buy-row"><label class="lh-detail-quantity">Quantity<input id="lhProductQuantity" type="number" min="1" max="${Math.max(1,Number(p.stock)||1)}" value="1" inputmode="numeric" ${Number(p.stock)<1?'disabled':''}></label><button class="btn" ${Number(p.stock)<1?'disabled':''} onclick="addCart(${Number(p.id)},document.getElementById('lhProductQuantity')?.value||1);if(state.cart.some(item=>Number(item.id)===${Number(p.id)})){closeModal();openCart()}">Add to Cart</button><button class="btn alt" ${Number(p.stock)<1?'disabled':''} onclick="buyNow(${Number(p.id)},document.getElementById('lhProductQuantity')?.value||1)">Buy Now</button></div></div></div>`;
  let activeTab='Specifications';let expanded=false;
  function renderDetails(tab){
    activeTab=tab;const target=panel.querySelector('#allDetailsContent');if(!target)return;
    const rows=tab==='Warranty'?warrantyRows:tab==='Manufacturer Info'?makerRows:specificationRows;
    panel.querySelectorAll('[data-spec-tab]').forEach(btn=>{
      const active=btn.dataset.specTab===tab;
      btn.style.background=active?'#18392b':'#fff';btn.style.color=active?'#fff':'#1f241f';btn.style.borderColor=active?'#18392b':'#dedcd2';
    });
    const visible=expanded?rows:rows.slice(0,6);
    target.innerHTML=visible.length?visible.map(([k,v])=>`<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:11px 0;border-bottom:1px solid #e7e6df;font-size:12px"><span style="color:#565959;overflow-wrap:anywhere">${esc(k)}</span><strong style="font-weight:600;overflow-wrap:anywhere">${esc(v)}</strong></div>`).join(''):`<p style="font-size:12px;color:#565959;line-height:1.6">${tab==='Warranty'?'Warranty details have not been added yet.':tab==='Manufacturer Info'?'Manufacturer details have not been added yet.':'Specifications have not been added yet.'}</p>`;
    if(rows.length>6){const more=document.createElement('button');more.type='button';more.className='mini';more.style.marginTop='12px';more.textContent=expanded?'See Less ↑':'See More ↓';more.onclick=()=>{expanded=!expanded;renderDetails(activeTab);};target.appendChild(more);}
  }
  panel.querySelectorAll('[data-spec-tab]').forEach(btn=>{btn.onclick=()=>{expanded=false;renderDetails(btn.dataset.specTab);};});
  panel.querySelectorAll('[data-gallery-index]').forEach(btn=>{btn.onclick=()=>{const item=gallery[Number(btn.dataset.galleryIndex)];const main=panel.querySelector('#lhProductMainImage');if(!item||!main)return;main.src=item.url;main.alt=esc(p.name)+' — '+item.label;panel.querySelectorAll('[data-gallery-index]').forEach(thumb=>{const active=thumb===btn;thumb.classList.toggle('active',active);thumb.setAttribute('aria-pressed',String(active));});};});
  renderDetails('Specifications');
}

function openCheckout(){
  if(!state.cart.length){alert('Your cart is empty');return}
  closeCart();const t=cartTotals();const modal=document.getElementById('modal');
  const card=document.getElementById('modalContent')||document.getElementById('modalCard');
  if(!modal||!card){alert('Checkout panel is unavailable');return}
  modal.classList.add('show');
  card.style.cssText='background:#fff;width:100%;max-width:960px;max-height:92vh;overflow:auto;padding:24px;border-radius:8px;position:relative;box-sizing:border-box';
  card.innerHTML='<button class="action" style="float:right;border:0;background:none;font-size:24px;cursor:pointer" onclick="closeModal()">✕</button><div class="eyebrow">Secure checkout</div><h2 style="font-size:30px;margin:4px 0 18px">Delivery details</h2><div id="checkoutSavedAddresses" style="margin-bottom:14px"></div><form id="checkoutForm" style="display:grid;grid-template-columns:1fr;gap:12px"><input name="name" required placeholder="Full name" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="phone" required pattern="[0-9]{10}" inputmode="numeric" placeholder="10-digit mobile number" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="email" type="email" placeholder="Email (optional)" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="address" required placeholder="Street address" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="area" placeholder="Area / Apartment" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="landmark" placeholder="Landmark (optional)" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="city" required placeholder="City" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="state" required placeholder="State" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><input name="pincode" required pattern="[0-9]{6}" inputmode="numeric" placeholder="Pincode" style="padding:12px;border:1px solid #dedcd2;border-radius:6px"><div style="border:1px solid #dedcd2;border-radius:6px;padding:13px;background:#f7f7f2">● Cash on Delivery — Pay when your order arrives</div><div style="background:#f7f7f2;border-radius:6px;padding:16px"><div style="display:flex;justify-content:space-between;margin:6px 0"><span>Subtotal</span><strong>'+rupee(t.subtotal)+'</strong></div><div style="display:flex;justify-content:space-between;margin:6px 0"><span>Discount</span><strong>'+(t.discount?'− '+rupee(t.discount):'—')+'</strong></div><div style="display:flex;justify-content:space-between;margin:6px 0"><span>Shipping</span><strong>'+(t.shipping?rupee(t.shipping):'Free')+'</strong></div><div style="display:flex;justify-content:space-between;border-top:1px solid #dedcd2;padding-top:10px;margin-top:10px;font-size:18px"><strong>Total</strong><strong>'+rupee(t.total)+'</strong></div></div><button class="btn" type="submit">Place COD Order →</button></form>';
  document.getElementById('checkoutForm').onsubmit=submitOrder;
  loadCheckoutAddresses();
}
async function loadCheckoutAddresses(){
  const box=document.getElementById('checkoutSavedAddresses');if(!box)return;
  try{
    const s=await api('/api/customer/session');if(!s.authenticated)return;
    const r=await api('/api/customer/addresses');const addrs=r.addresses||[];if(!addrs.length)return;
    box.innerHTML='<div class="panel" style="padding:12px"><strong style="font-size:12px;display:block;margin-bottom:8px">Use a saved address:</strong><div style="display:flex;flex-wrap:wrap;gap:8px">'+addrs.map((a,idx)=>`<button type="button" class="mini" style="flex:0 0 auto" data-use-addr="${idx}">${escapeHTML(a.label||'Address')}: ${escapeHTML(a.full_name)}, ${escapeHTML(a.city)} (${escapeHTML(a.pincode)})</button>`).join('')+'</div></div>';
    box.querySelectorAll('[data-use-addr]').forEach(btn=>btn.onclick=()=>{
      const a=addrs[Number(btn.dataset.useAddr)];const f=document.getElementById('checkoutForm');if(!a||!f)return;
      f.name.value=a.full_name||'';f.phone.value=a.phone||'';f.address.value=a.address||'';f.area.value=a.area||'';f.landmark.value=a.landmark||'';f.city.value=a.city||'';f.state.value=a.state||'';f.pincode.value=a.pincode||'';
    });
  }catch{}
}
async function startOnlinePayment(){const form=document.getElementById('checkoutForm');if(!form.reportValidity())return;try{if(!window.Razorpay){await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=resolve;s.onerror=()=>reject(new Error('Could not load Razorpay checkout'));document.head.appendChild(s)})}const f=new FormData(form);const r=await api('/api/payment/create',{method:'POST',body:JSON.stringify({items:state.cart.map(i=>({productId:Number(i.id),qty:i.qty})),customer:Object.fromEntries(f.entries()),couponCode:state.coupon?.code||'',paymentMethod:'razorpay',idempotencyKey:crypto.randomUUID()})});const rz=new Razorpay({key:r.keyId,amount:Math.round(r.amount*100),currency:r.currency,name:'Luxurious Hub',description:'Luxurious Hub order '+r.orderId,order_id:r.razorpayOrderId,prefill:{name:f.get('name'),email:f.get('email'),contact:f.get('phone')},theme:{color:'#18392b'},handler:async response=>{const vr=await api('/api/payment/verify',{method:'POST',body:JSON.stringify({orderId:r.orderId,razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature})});state.cart=[];state.coupon='';save();closeModal();document.getElementById('modal').classList.add('show');(document.getElementById('modalContent')||document.getElementById('modalCard')).innerHTML=`<div style="text-align:center;padding:45px"><div style="font-size:40px">✓</div><div class="eyebrow">Payment successful</div><h2 style="font-size:32px">Order confirmed</h2><p>Your order ID is <strong>${escapeHTML(vr.orderId)}</strong></p><button id="payTrack" class="btn">Track your order →</button></div>`;document.getElementById('payTrack').onclick=()=>{closeModal();trackOrder(vr.orderId)};await load()}});rz.open()}catch(e){alert(e.message)}}
async function submitOrder(e){e.preventDefault();const f=new FormData(e.target);try{const r=await api('/api/orders',{method:'POST',body:JSON.stringify({items:state.cart.map(i=>({productId:Number(i.id),qty:i.qty})),customer:Object.fromEntries(f.entries()),couponCode:state.coupon?.code||'',paymentMethod:'cod',idempotencyKey:crypto.randomUUID()})});state.cart=[];state.coupon='';save();closeModal();document.getElementById('modal').classList.add('show');(document.getElementById('modalContent')||document.getElementById('modalCard')).innerHTML=`<div style="text-align:center;padding:45px"><div style="font-size:40px">✓</div><div class="eyebrow">Order placed successfully</div><h2 style="font-size:30px">Thank you for shopping with Luxurious Hub.</h2><p>Your order ID is <strong>${escapeHTML(r.order.id)}</strong></p><p class="muted">Cash on Delivery · We’ll confirm your order shortly.</p><button class="btn" onclick="closeModal();trackOrder('${escJsAttr(r.order.id)}')">Track your order →</button></div>`;await load()}catch(err){alert(err.message)}}

function trackOrder(order=''){
  const card=document.getElementById('modalContent')||document.getElementById('modalCard');
  if(card)card.style.cssText='';
  document.getElementById('modal').classList.add('show');
  card.innerHTML=`<button class="action" style="float:right" onclick="closeModal()">✕</button><div class="eyebrow">Order tracking</div><h2 style="font-size:30px">Track your order</h2><p class="muted">Enter your order ID and the mobile number used at checkout.</p><div class="formgrid" style="margin-top:15px"><input id="trackId" class="full" value="${escapeHTML(order)}" placeholder="Order ID"><input id="trackPhone" class="full" placeholder="Mobile number"><button class="btn full" onclick="lookupOrder()">Track Order</button></div><div id="trackResult"></div>`;
}
async function lookupOrder(){try{const phoneVal=document.getElementById('trackPhone').value.trim();const o=(await api('/api/orders/'+encodeURIComponent(document.getElementById('trackId').value)+'?phone='+encodeURIComponent(phoneVal))).order;document.getElementById('trackResult').innerHTML=`<div class="panel" style="margin-top:16px"><div style="display:flex;justify-content:space-between"><strong>${escapeHTML(o.id)}</strong><span class="status">${escapeHTML(o.status)}</span></div><p class="muted">Placed ${escapeHTML(new Date(o.created_at).toLocaleString('en-IN'))}</p><div>${o.items.map(i=>`${escapeHTML(i.name_snapshot)} × ${Number(i.qty)}`).join('<br>')}</div><p><strong>Total ${rupee(o.total)}</strong> · ${escapeHTML(o.payment_method.toUpperCase())}</p><button type="button" class="mini" onclick="downloadInvoice('${escJsAttr(o.id)}','${escJsAttr(phoneVal)}')">🧾 View / Print Invoice</button>${o.shipment?`<div class="notice-box" style="margin-top:10px"><strong>Delivery: ${escapeHTML(o.shipment.shipment_status)}</strong>${o.shipment.carrier?` · ${escapeHTML(o.shipment.carrier)}`:''}${o.shipment.estimated_delivery?`<br>Estimated delivery: ${escapeHTML(o.shipment.estimated_delivery)}`:''}${o.shipment.tracking_url?`<br><a href="${escapeHTML(o.shipment.tracking_url)}" target="_blank" rel="noopener noreferrer">Track shipment</a>`:''}${o.events?.length?`<ol>${o.events.map(ev=>`<li><strong>${escapeHTML(ev.status)}</strong> — ${escapeHTML(ev.description)}${ev.location?` · ${escapeHTML(ev.location)}`:''}<br><small>${escapeHTML(new Date(ev.created_at).toLocaleString('en-IN'))}</small></li>`).join('')}</ol>`:''}</div>`:''}</div>`}catch(e){document.getElementById('trackResult').innerHTML='<div class="notice-box" style="margin-top:16px">'+escapeHTML(e.message)+'</div>'}}
async function downloadInvoice(orderId,phone=''){
  try{
    const path=phone?`/api/orders/${encodeURIComponent(orderId)}/invoice?phone=${encodeURIComponent(phone)}`:`/api/customer/orders/${encodeURIComponent(orderId)}/invoice`;
    const r=await api(path);const inv=r.invoice;if(!inv)throw new Error('Invoice unavailable');
    const addr=[inv.customer.address,inv.customer.area,inv.customer.landmark,inv.customer.city,inv.customer.state,inv.customer.pincode].filter(Boolean).join(', ');
    const win=window.open('','_blank','width=820,height=900');
    if(!win){alert('Please allow popups to view/print the invoice.');return;}
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${escapeHTML(inv.orderId)}</title><style>body{font-family:Arial,sans-serif;color:#1f241f;padding:32px;max-width:780px;margin:auto}.top{display:flex;justify-content:space-between;border-bottom:3px solid #18392b;padding-bottom:14px;margin-bottom:20px}.brand{font:bold 22px Georgia,serif;color:#18392b}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{padding:10px;border-bottom:1px solid #dedcd2;text-align:left;font-size:13px}th{background:#f3f1e9}.totals{margin-left:auto;width:280px;font-size:14px}.totals div{display:flex;justify-content:space-between;padding:5px 0}.grand{font-weight:bold;font-size:17px;border-top:2px solid #18392b;margin-top:6px;padding-top:8px}.btn{background:#18392b;color:#fff;border:0;padding:10px 18px;border-radius:4px;cursor:pointer;margin-top:16px}@media print{.btn{display:none}}</style></head><body><div class="top"><div><div class="brand">${escapeHTML(inv.store.name||'LUXURIOUS HUB')}</div><div style="font-size:12px;color:#565959">${escapeHTML(inv.store.address||'')} ${inv.store.phone?'· '+escapeHTML(inv.store.phone):''} ${inv.store.email?'· '+escapeHTML(inv.store.email):''}</div></div><div style="text-align:right"><strong>ORDER INVOICE</strong><br><span style="font-size:12px">Order ID: ${escapeHTML(inv.orderId)}<br>Date: ${escapeHTML(new Date(inv.createdAt).toLocaleString('en-IN'))}<br>Payment: ${escapeHTML(String(inv.paymentMethod||'').toUpperCase())} (${escapeHTML(inv.paymentStatus||'')})</span></div></div><div><strong>Bill / Ship To:</strong><br>${escapeHTML(inv.customer.name)}<br>${escapeHTML(addr)}<br>Mobile: ${escapeHTML(inv.customer.phone)}${inv.customer.email?' · '+escapeHTML(inv.customer.email):''}</div><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${inv.items.map(i=>`<tr><td>${escapeHTML(i.name)}</td><td>${Number(i.qty)}</td><td>${rupee(i.price)}</td><td>${rupee(i.total)}</td></tr>`).join('')}</tbody></table><div class="totals"><div><span>Subtotal</span><span>${rupee(inv.subtotal)}</span></div><div><span>Discount${inv.couponCode?' ('+escapeHTML(inv.couponCode)+')':''}</span><span>${inv.discount?'− '+rupee(inv.discount):'₹0'}</span></div><div><span>Shipping</span><span>${inv.shipping?rupee(inv.shipping):'Free'}</span></div><div class="grand"><span>Grand Total</span><span>${rupee(inv.total)}</span></div></div><button class="btn" onclick="window.print()">Print / Save as PDF</button></body></html>`);
    win.document.close();
  }catch(e){alert(e.message||'Could not load invoice');}
}

let customerCsrf='';
async function openAccount(mode='login'){
  const card=document.getElementById('modalContent')||document.getElementById('modalCard');
  if(card)card.style.cssText='';
  document.getElementById('modal').classList.add('show');
  card.innerHTML='<button class="action" style="float:right" onclick="closeModal()">✕</button><div class="eyebrow">Luxurious Hub</div><h2 style="font-size:30px">Your account</h2><div class="muted">Sign in to view your order history, saved addresses and request eligible returns.</div><div id="customerAccountPanel" style="margin-top:18px">Loading account…</div>';
  try{const s=await api('/api/customer/session');customerCsrf=s.csrf||'';if(s.authenticated)await customerDashboard(s.customer);else customerAuthView(mode)}
  catch(e){document.getElementById('customerAccountPanel').textContent=e.message}
}
function customerAuthView(mode='login',message=''){
  const root=document.getElementById('customerAccountPanel');if(!root)return;
  const registering=mode==='register';
  root.innerHTML=`${message?`<p class="notice-box">${escapeHTML(message)}</p>`:''}<div class="admin-tabs"><button type="button" class="mini" onclick="customerAuthView('login')">Sign in</button><button type="button" class="mini" onclick="customerAuthView('register')">Create account</button></div><form id="customerAuthForm" class="formgrid" style="margin-top:14px">${registering?'<input class="full" name="name" required maxlength="120" placeholder="Full name">':''}<input class="full" name="email" type="email" required maxlength="254" placeholder="Email address">${registering?'<input class="full" name="phone" required inputmode="numeric" pattern="[0-9]{10}" placeholder="10-digit mobile number">':''}<input class="full" name="password" type="password" required minlength="10" autocomplete="${registering?'new-password':'current-password'}" placeholder="Password (minimum 10 characters)"><button class="btn full" type="submit">${registering?'Create account':'Sign in'} →</button></form><p class="muted" style="font-size:12px;margin-top:12px">Customer accounts use a password and secure session. Use an email address you can access.</p>`;
  document.getElementById('customerAuthForm').onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target).entries());try{const r=await api(registering?'/api/customer/register':'/api/customer/login',{method:'POST',body:JSON.stringify(data)});customerCsrf=r.csrf;await customerDashboard(r.customer)}catch(err){customerAuthView(mode,err.message)}};
}
async function customerDashboard(customer){
  const root=document.getElementById('customerAccountPanel');if(!root)return;
  root.innerHTML=`<div class="panel"><div style="display:flex;justify-content:space-between;gap:12px;align-items:center"><div><strong>${escapeHTML(customer.name)}</strong><div class="muted">${escapeHTML(customer.email)} · ${escapeHTML(customer.phone)}</div></div><button class="mini" onclick="customerLogout()">Sign out</button></div></div><h3 style="margin:20px 0 10px">Saved Addresses</h3><div id="customerAddresses">Loading addresses…</div><h3 style="margin:20px 0 10px">Your orders</h3><div id="customerOrders">Loading orders…</div>`;
  loadCustomerAddresses(customer);
  try{
    const r=await api('/api/customer/orders');customerCsrf=r.csrf||customerCsrf;const target=document.getElementById('customerOrders');if(!target)return;
    if(!r.orders.length){target.innerHTML='<div class="panel muted">No account-linked orders yet. Orders you place while signed in will appear here. Earlier guest orders remain available through Track Order.</div>';return}
    target.innerHTML=r.orders.map(o=>`<article class="panel" style="margin:10px 0"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>${escapeHTML(o.id)}</strong><span class="status">${escapeHTML(o.status)}</span></div><div class="muted" style="margin:6px 0">${new Date(o.created_at).toLocaleString('en-IN')} · ${escapeHTML(o.payment_method.toUpperCase())} · ${escapeHTML(o.payment_status)}</div><div>${o.items.map(i=>`${escapeHTML(i.name_snapshot)} × ${Number(i.qty)}`).join('<br>')}</div><p><strong>${rupee(o.total)}</strong>${o.tracking_number?` · Tracking: ${escapeHTML(o.tracking_number)}`:''}</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button type="button" class="mini" style="flex:0 0 auto" onclick="downloadInvoice('${escJsAttr(o.id)}')">🧾 Invoice</button>${o.returnRequest?'':o.status==='Delivered'?`<button type="button" class="mini" style="flex:0 0 auto" onclick="customerReturnForm('${escJsAttr(o.id)}')">Request a return</button>`:''}</div>${o.shipment?`<div class="notice-box"><strong>Delivery: ${escapeHTML(o.shipment.shipment_status)}</strong>${o.shipment.carrier?` · ${escapeHTML(o.shipment.carrier)}`:''}${o.shipment.estimated_delivery?`<br>Estimated delivery: ${escapeHTML(o.shipment.estimated_delivery)}`:''}${o.shipment.tracking_url?`<br><a href="${escapeHTML(o.shipment.tracking_url)}" target="_blank" rel="noopener noreferrer">Track shipment</a>`:''}${o.events?.length?`<ol>${o.events.map(ev=>`<li><strong>${escapeHTML(ev.status)}</strong> — ${escapeHTML(ev.description)}${ev.location?` · ${escapeHTML(ev.location)}`:''}<br><small>${escapeHTML(new Date(ev.created_at).toLocaleString('en-IN'))}</small></li>`).join('')}</ol>`:''}</div>`:''}${o.returnRequest?`<div class="notice-box">Return: <strong>${escapeHTML(o.returnRequest.status)}</strong> · ${escapeHTML(o.returnRequest.reason)}${o.returnRequest.admin_note?`<br>${escapeHTML(o.returnRequest.admin_note)}`:''}</div>`:''}</article>`).join('');
  }catch(e){document.getElementById('customerOrders').textContent=e.message}
}
async function loadCustomerAddresses(customer){
  const box=document.getElementById('customerAddresses');if(!box)return;
  try{
    const r=await api('/api/customer/addresses');customerCsrf=r.csrf||customerCsrf;const list=r.addresses||[];
    box.innerHTML=`${list.length?`<div style="display:grid;gap:8px;margin-bottom:10px">${list.map(a=>`<div class="panel" style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap"><div><strong>${escapeHTML(a.label||'Home')} ${a.is_default?'<span class="status">Default</span>':''}</strong><div style="font-size:12px;margin-top:4px">${escapeHTML(a.full_name)} · ${escapeHTML(a.phone)}<br>${escapeHTML([a.address,a.area,a.landmark,a.city,a.state,a.pincode].filter(Boolean).join(', '))}</div></div><div style="display:flex;gap:6px">${a.is_default?'':`<button type="button" class="mini" style="flex:0 0 auto" onclick="setDefaultAddress(${Number(a.id)})">Set default</button>`}<button type="button" class="mini" style="flex:0 0 auto" onclick="deleteCustomerAddress(${Number(a.id)})">Delete</button></div></div>`).join('')}</div>`:'<div class="muted" style="font-size:12px;margin-bottom:8px">No saved addresses yet.</div>'}<details><summary style="cursor:pointer;font-weight:600;color:#18392b">+ Add new address</summary><form id="addrForm" class="formgrid" style="margin-top:10px"><input name="label" placeholder="Label (Home / Office)" value="Home"><input name="full_name" required placeholder="Full name" value="${escapeHTML(customer?.name||'')}"><input name="phone" required pattern="[0-9]{10}" placeholder="10-digit mobile" value="${escapeHTML(customer?.phone||'')}"><input name="pincode" required pattern="[0-9]{6}" placeholder="6-digit pincode"><input class="full" name="address" required placeholder="Street address / House No."><input name="area" placeholder="Area / Apartment"><input name="landmark" placeholder="Landmark (optional)"><input name="city" required placeholder="City"><input name="state" required placeholder="State"><label class="full" style="font-size:12px"><input type="checkbox" name="is_default" checked> Set as default address</label><button class="btn full" type="submit">Save Address</button></form></details>`;
    const form=document.getElementById('addrForm');
    if(form)form.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form).entries());d.is_default=Boolean(form.is_default.checked);try{await api('/api/customer/addresses',{method:'POST',headers:{'X-CSRF-Token':customerCsrf},body:JSON.stringify(d)});await loadCustomerAddresses(customer);}catch(err){alert(err.message);}};
  }catch(e){box.textContent=e.message;}
}
async function setDefaultAddress(id){try{await api(`/api/customer/addresses/${id}/default`,{method:'PATCH',headers:{'X-CSRF-Token':customerCsrf}});const s=await api('/api/customer/session');await loadCustomerAddresses(s.customer);}catch(e){alert(e.message);}}
async function deleteCustomerAddress(id){if(!confirm('Delete this saved address?'))return;try{await api(`/api/customer/addresses/${id}`,{method:'DELETE',headers:{'X-CSRF-Token':customerCsrf}});const s=await api('/api/customer/session');await loadCustomerAddresses(s.customer);}catch(e){alert(e.message);}}
function customerReturnForm(orderId){
  const root=document.getElementById('customerOrders');const form=document.createElement('form');form.className='panel';form.style.margin='12px 0';
  form.innerHTML=`<h3>Return request · ${escapeHTML(orderId)}</h3><label>Reason<select name="reason" required style="display:block;width:100%;padding:12px;margin:8px 0"><option>Damaged item</option><option>Wrong item</option><option>Missing item</option><option>Not as described</option><option>Other</option></select></label><label>Details (optional)<textarea name="details" maxlength="1000" rows="3" style="display:block;width:100%;padding:12px;margin:8px 0" placeholder="Tell us a little more"></textarea></label><button class="btn" type="submit">Submit request</button> <button class="mini" type="button" onclick="openAccount()">Cancel</button>`;
  root.prepend(form);
  form.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form).entries());try{const r=await api('/api/customer/returns',{method:'POST',headers:{'X-CSRF-Token':customerCsrf},body:JSON.stringify({orderId,...d})});if(typeof toast==='function')toast(r.message);await openAccount()}catch(err){alert(err.message)}};
}
async function customerLogout(){try{await api('/api/customer/logout',{method:'POST'});customerCsrf='';customerAuthView('login','You have signed out.')}catch(e){alert(e.message)}}
function openWishlist(){const items=state.wishlist.map(id=>state.products.find(p=>Number(p.id)===Number(id))).filter(Boolean);openSimple('Wishlist',items.length?items.map(p=>'<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #e7e6df"><div><strong>'+escapeHTML(p.name)+'</strong><div style="margin-top:4px;color:#565959">'+rupee(p.price)+'</div></div><button class="mini" style="flex:0 0 auto" onclick="removeFromWishlist('+Number(p.id)+')">Remove</button></div>').join(''):'Your wishlist is empty.')}
function removeFromWishlist(id){state.wishlist=state.wishlist.filter(x=>Number(x)!==Number(id));save();applyListingControls();refreshStoreCategoryViews();openWishlist();if(typeof toast==='function')toast('Removed from wishlist')}
function openContact(){api('/api/config').then(c=>openSimple('Contact Us',(c.whatsapp?'<p><a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/'+String(c.whatsapp).replace(/\D/g,'')+'">Chat on WhatsApp →</a></p>':'')+'<p>Contact details can be updated in Admin Settings.</p>')).catch(()=>openSimple('Contact Us','Contact details can be updated in Admin Settings.'))}
function openPolicy(t){openSimple(t,'Please configure the final store policy content in Admin Settings before launch.')}
function openSimple(t,b){
  const card=document.getElementById('modalContent')||document.getElementById('modalCard');
  if(card)card.style.cssText='';
  document.getElementById('modal').classList.add('show');
  card.innerHTML='<button class="action" style="float:right" onclick="closeModal()">✕</button><div class="eyebrow">Luxurious Hub</div><h2 style="font-size:30px">'+escapeHTML(t)+'</h2><div style="margin-top:12px;color:#565959;line-height:1.7">'+b+'</div>';
}
function openAdmin(){window.location.href='/admin.html';}
function applyOffer(){navigator.clipboard?.writeText('LIVE15');state.coupon={code:'LIVE15',type:'percent',value:15,max_discount:500};openCart()}
function toggleFaq(btn){btn.parentElement.classList.toggle('open')}

const searchInput=document.getElementById('searchInput')||document.getElementById('search');
let searchResults=document.getElementById('searchResults');
if(searchInput){
  searchInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submitStoreSearch();if(searchResults)searchResults.classList.remove('show')}});
  if(!searchResults){searchResults=document.createElement('div');searchResults.id='searchResults';searchResults.className='search-results';searchInput.parentElement.appendChild(searchResults);}
  searchInput.addEventListener('input',()=>{
    const q=searchInput.value.toLowerCase().trim();
    if(!q){searchResults.classList.remove('show');searchResults.innerHTML='';return;}
    const selectedCategory=document.getElementById('searchCategory')?.value||'ALL';
    const hits=state.products.filter(p=>p.active&&(selectedCategory==='ALL'||p.category===selectedCategory)&&
      (String(p.name||'')+' '+String(p.category||'')+' '+String(p.description||'')+' '+JSON.stringify(p.specifications||{})).toLowerCase().includes(q)
    ).slice(0,6);
    searchResults.innerHTML=hits.length
      ?hits.map(p=>`<button class="result" type="button" style="width:100%;background:#fff;border:0;text-align:left" onclick="searchOpenProduct(${Number(p.id)})"><span>${escapeHTML(p.name)}<small style="display:block;color:#565959">${rupee(p.price)} · ${escapeHTML(p.category)}</small></span></button>`).join('')
      :'<div role="status" style="padding:15px;color:#565959;font-size:12px">No matching products found. Try another name or category.</div>';
    searchResults.classList.add('show');
  });
}
function openProductPage(id){
  const recent=readStoredArray('lh_recent').map(Number).filter(x=>x!==Number(id));
  recent.unshift(Number(id));localStorage.setItem('lh_recent',JSON.stringify(recent.slice(0,12)));
  window.location.href='/product.html?id='+encodeURIComponent(id);
}
function submitStoreSearch(){
  const q=(searchInput?.value||'').trim().toLowerCase();
  const category=document.getElementById('searchCategory')?.value||'ALL';
  const select=document.getElementById('listingCategory');if(select)select.value=category;
  const hits=state.products.filter(p=>{
    if(!p.active)return false;
    if(category!=='ALL'&&p.category!==category)return false;
    if(!q)return true;
    return (String(p.name||'')+' '+String(p.category||'')+' '+String(p.description||'')+' '+JSON.stringify(p.specifications||{})).toLowerCase().includes(q);
  });
  const title=document.getElementById('catalogTitle');
  if(title)title.textContent=q?`Search results for “${searchInput.value.trim()}”`:category==='ALL'?'All products':category;
  const countEl=document.getElementById('listingCount');
  if(countEl)countEl.textContent=`${hits.length} result${hits.length===1?'':'s'}`;
  render(hits,'productGrid',40);
  document.getElementById('featured')?.scrollIntoView({behavior:'smooth'});
}
function searchOpenProduct(id){if(searchResults)searchResults.classList.remove('show');if(searchInput)searchInput.blur();openProductPage(id)}
document.addEventListener('click',e=>{if(!e.target.closest('.search')&&searchResults)searchResults.classList.remove('show');});

function openProductImageZoom(src,alt='Product image'){
  const old=document.getElementById('productImageZoom');if(old)old.remove();
  const overlay=document.createElement('div');overlay.id='productImageZoom';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-label','Enlarged product image');
  overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:rgba(255,255,255,.98);padding:18px';
  const image=document.createElement('img');image.src=src;image.alt=alt;
  image.style.cssText='display:block;max-width:96vw;max-height:94vh;width:auto;height:auto;object-fit:contain;cursor:zoom-out';
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close enlarged image');
  close.style.cssText='position:fixed;top:10px;left:12px;z-index:1;border:0;background:#fff;font-size:30px;line-height:1;padding:5px 12px;cursor:pointer';
  const cleanup=()=>{overlay.remove();document.removeEventListener('keydown',onKey)};
  const onKey=e=>{if(e.key==='Escape')cleanup()};
  close.addEventListener('click',cleanup);overlay.addEventListener('click',e=>{if(e.target===overlay||e.target===image)cleanup()});
  overlay.append(close,image);document.body.appendChild(overlay);document.addEventListener('keydown',onKey);
}
document.addEventListener('click',e=>{
  if(!(e.target instanceof Element))return;
  const detailImage=e.target.closest('#modalContent .product-detail img');
  if(detailImage){e.preventDefault();openProductImageZoom(detailImage.currentSrc||detailImage.src,detailImage.alt);return;}
  const cardImage=e.target.closest('.product-media img');
  const card=cardImage||e.target.closest('article.product');
  if(!card||e.target.closest('button,a,input,select,textarea'))return;
  const article=card.matches('article.product')?card:card.closest('article.product');
  if(!article)return;
  const pid=article.dataset.productId;
  if(pid){openProductPage(pid);return;}
  const name=article.querySelector('.name')?.textContent?.trim();
  const product=state.products.find(p=>String(p.name).trim()===name);
  if(product)openProductPage(product.id);
});

(function addPhase3Styles(){
  if(document.getElementById('lhPhase3Styles'))return;
  const style=document.createElement('style');style.id='lhPhase3Styles';
  style.textContent=`
    .lh-product-gallery{min-width:0}
    .lh-product-gallery .mainimg{display:block;width:100%;max-height:560px;object-fit:contain;background:#F7F8F8;cursor:zoom-in}
    .lh-product-thumbnails{display:flex;gap:9px;flex-wrap:wrap;margin-top:12px}
    .lh-product-thumb{width:68px;height:68px;padding:3px;border:1px solid #D5D9D9;background:#fff;cursor:pointer;border-radius:4px}
    .lh-product-thumb.active{border:2px solid #a78a53}
    .lh-product-thumb img{width:100%;height:100%;object-fit:contain;display:block}
    .lh-detail-stock{font-size:12px;color:#18392b;font-weight:700;margin-top:14px}
    .lh-detail-buy-row{display:flex;align-items:end;gap:9px;flex-wrap:wrap;margin-top:12px}
    .lh-detail-quantity{display:grid;gap:5px;font-size:12px;color:#565959}
    .lh-detail-quantity input{width:76px;min-height:42px;padding:8px;border:1px solid #D5D9D9;border-radius:6px;background:#fff}
    .lh-detail-buy-row .btn:disabled{opacity:.45;cursor:not-allowed}
    @media(max-width:650px){.lh-product-gallery .mainimg{max-height:380px}.lh-product-thumb{width:58px;height:58px}.lh-detail-buy-row{align-items:stretch}.lh-detail-buy-row .btn{flex:1}}
  `;
  document.head.appendChild(style);
})();

renderStoreCategoryTiles();
renderDepartmentMenu();
load().catch(()=>{const g=document.getElementById('productGrid');if(g)g.innerHTML='<div class="panel">Store is starting up. Please refresh in a moment.</div>';});
updateCounts();
