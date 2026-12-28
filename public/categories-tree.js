/* Shared Amazon-style Hierarchical Category & Sub-Category Tree for Buythings.
 * Used identically by Admin (Product Maintenance & Manage Categories/Parameters)
 * and Customer Storefront (Mega-Menu & Multi-Category Filtering).
 */
(function (global) {
  'use strict';

  const LH_CATEGORY_TREE = [
    {
      name: 'Electronics',
      groups: [
        {
          name: 'Electronics Departments',
          items: [
            'Accessories',
            'Cameras & Photography',
            'Car & Vehicle Electronics',
            'Computers & Accessories',
            'GPS & Accessories',
            'Home Audio',
            'Home Theater, TV & Video',
            'Mobiles & Accessories',
            'Portable Media Players',
            'Radio Communication',
            'Telephones & Accessories',
            'Warranties',
            'eBook Readers & Accessories',
            'Wearable Technology',
            'General Purpose Batteries & Battery Chargers',
            'Headphones, Earbuds & Accessories',
            'Power Accessories'
          ]
        },
        {
          name: 'Mobiles & Accessories',
          items: [
            'Mobiles',
            'Mobiles & Smartphones',
            'Mobile accessories',
            'Cases & Covers',
            'Screen guards',
            'Power Banks',
            'Headsets',
            'Data Cables',
            'Chargers',
            'Selfie Sticks',
            'Skin Stickers',
            'Internal Batteries',
            'Mounts & Stands',
            'Holders & Stands',
            'Lens Kits',
            'Replacement Parts',
            'Mobile Broadband Devices',
            'SIM Cards',
            'Smartphones & Basic Mobiles',
            'Smartwatches',
            'TWS Earbuds',
            'Wireless Neckband',
            'Wireless Speakers',
            'Headphone',
            'Wired Earphones',
            'Microphones'
          ]
        },
        {
          name: 'Mobile brands',
          items: [
            'Mi', 'OnePlus', 'Samsung', 'Huawei', 'Apple', 'Motorola',
            'Nokia', 'Vivo', '10.or', 'Coolpad', 'Honor', 'Lenovo', 'LG', 'Micromax'
          ]
        },
        {
          name: 'Accessories brand',
          items: [
            'OnePlus', 'AmazonBasics', 'Intex', 'Ambrane', 'Lenovo', 'Spigen',
            'Jabra', 'Apple', 'Syska', 'Boat', 'Mivi', 'iVoltaa'
          ]
        },
        {
          name: 'Laptop & Accessories',
          items: [
            'Laptops',
            'Laptops & Tablets',
            'Thin and light laptops',
            '2-in-1 Laptops',
            'Gaming laptops',
            'Budget laptops'
          ]
        },
        {
          name: 'Laptop brands',
          items: [
            'Acer', 'Apple', 'Dell', 'HP', 'Lenovo',
            'Microsoft Surface', 'Samsung', 'Xiaomi', 'Laptop Buying Guide'
          ]
        },
        {
          name: 'Tablets',
          items: ['Lenovo', 'Apple', 'Samsung', 'Micromax', 'iBall']
        },
        {
          name: 'PC Accessories',
          items: [
            'Keyboards', 'Mice', 'Laptop Bags', 'PC Speakers',
            'Batteries', 'Cables', 'GameZone'
          ]
        },
        {
          name: 'Data storage',
          items: [
            'Memory cards', 'Pen Drives', 'Hard Drives',
            'Solid State Drives', 'Network Attached Storage'
          ]
        },
        {
          name: 'Storage brands',
          items: [
            'Samsung', 'Sandisk', 'WD', 'Seagate',
            'Strontium', 'Sony', 'HP', 'Kingston'
          ]
        }
      ]
    },
    {
      name: 'Watches, Jewellery & Eyewear',
      groups: [
        {
          name: 'Timepieces & Luxury',
          items: [
            'Watches', 'Smartwatches & Wearables', 'Jewellery',
            'Sunglasses & Eyewear'
          ]
        }
      ]
    },
    {
      name: 'Beauty, Perfumes & Attar',
      groups: [
        {
          name: 'Fragrances & Personal Care',
          items: [
            'Perfumes', 'Attar', 'Beauty & Personal Care',
            'Luxury Beauty & Skincare', 'Hair Care & Grooming'
          ]
        }
      ]
    },
    {
      name: 'Fashion & Apparel',
      groups: [
        {
          name: 'Apparel & Footwear',
          items: [
            'Clothing & Fashion', "Men's Clothing", "Women's Clothing",
            'Kids & Baby Fashion', 'Shoes & Handbags',
            'Bags, Wallets & Luggage', 'Luggage & Travel'
          ]
        }
      ]
    },
    {
      name: 'Home, Kitchen & Furniture',
      groups: [
        {
          name: 'Living & Decor',
          items: [
            'Home & Kitchen', 'Kitchen & Dining', 'Furniture',
            'Home Decor & Lighting', 'Bedding & Bath', 'Home Improvement',
            'Garden & Outdoors', 'Solar & Smart Home'
          ]
        }
      ]
    },
    {
      name: 'Appliances',
      groups: [
        {
          name: 'Home & Large Appliances',
          items: [
            'Large Appliances', 'Home Appliances',
            'Air Conditioners & Coolers', 'Refrigerators & Washing Machines',
            'Fans', 'TVs & Home Entertainment'
          ]
        }
      ]
    },
    {
      name: 'Sports, Toys, Books & Auto',
      groups: [
        {
          name: 'Lifestyle & Essentials',
          items: [
            'Sports & Fitness', 'Toys & Games', 'Baby Products',
            'Books', 'Office Products', 'Stationery & School Supplies',
            'Software & Digital Tools', 'Automotive',
            'Car & Motorbike Accessories', 'Pet Supplies',
            'Musical Instruments', 'Industrial & Scientific',
            'Video Games & Consoles', 'Movies & Music',
            'Health & Household', 'Grocery & Gourmet Foods',
            'Gift Cards & Gifts'
          ]
        }
      ]
    }
  ];

  // Build flat list of unique paths:
  // e.g. "Electronics", "Electronics > Mobiles & Accessories", "Electronics > Mobiles & Accessories > Power Banks"

  const electronics=LH_CATEGORY_TREE[0].groups;
  electronics[2].items.push('OPPO','Realme','Redmi','iQOO','Nothing','Google Pixel');
  electronics[1].items.push('Charger','Smartwatches & Wearables');
  electronics[1].items[2]='Mobile Accessories';
  const digital={
    'Echo & Alexa':{'Echo devices':'Echo Dot|Echo Pop|Echo Show|Echo Studio|Echo Spot|Echo Sub','Alexa & smart home':'Smart Speakers|Smart Displays|Alexa Accessories|Smart Lights|Smart Plugs|Works with Alexa'},
    'Fire TV':{'Streaming devices':'Fire TV Stick|Fire TV Stick 4K|Fire TV Cube|Fire TV Smart TVs|Fire TV Remotes|Fire TV Accessories'},
    'Kindle E-readers & eBooks':{'Kindle devices':'Kindle|Kindle Paperwhite|Kindle Scribe|Kindle Accessories','Digital books':'Kindle eBooks|Kindle Unlimited|Kindle Comics'},
    'Audible Audiobooks':{'Listen':'Audiobooks|Hindi Audiobooks|Audio Originals'},
    'Prime Video':{'Video':'Movies|TV Shows|Video Rentals'},
    'Music':{'Listen to music':'Digital Music|Podcasts|Music Subscriptions'}
  };
  const shop={
    'Mobiles & Computers':{'Mobile phones':'Mobiles|Mobiles & Smartphones|Smartphones & Basic Mobiles|Mobile Accessories|Cases & Covers|Power Banks|Chargers|Smartwatches|Headsets','Computers':'Laptops & Tablets|Computers & Accessories|PC Accessories|Monitors|Printers|Data storage|Software & Digital Tools'},
    'TV, Appliances, Electronics':{'Televisions & appliances':'TVs & Home Entertainment|Large Appliances|Home Appliances|Appliances','Electronics & audio':'Electronics|Cameras & Photography|Headphone|TWS Earbuds|Wireless Speakers|Musical Instruments'},
    "Men's Fashion":{'Clothes & accessories':"Men's Clothing|Men’s Shoes|Watches|Sunglasses & Eyewear|Bags, Wallets & Luggage"},
    "Women's Fashion":{'Clothes & accessories':"Women's Clothing|Women’s Shoes|Handbags|Jewellery|Watches"},
    'Home, Kitchen & Pets':{'For the home':'Home & Kitchen|Furniture|Kitchen & Dining|Home Decor & Lighting|Garden & Outdoors|Pet Supplies'},
    'Beauty, Health & Grocery':{'Daily essentials':'Beauty & Personal Care|Perfumes|Attar|Health & Household|Grocery & Gourmet Foods'},
    'Sports, Fitness, Bags & Luggage':{'Sports & travel':'Sports & Fitness|Luggage & Travel|Bags, Wallets & Luggage'},
    'Toys, Baby Products & Kids’ Fashion':{'For children':'Toys & Games|Baby Products|Kids & Baby Fashion'},
    'Car, Motorbike & Industrial':{'Tools & vehicles':'Automotive|Industrial & Scientific|Home Improvement'},
    'Books & Education':{'Reading & learning':'Books|Office Products|Stationery & School Supplies'},
    'Movies, Music & Video Games':{'Media':'Movies & Music|Video Games & Consoles'}
  };
  const programs={'Gift Cards & Mobile Recharges':{'Gift & recharge':'Gift Cards & Gifts|Mobile Recharges'},'Business Shopping':{'Business essentials':'Office Products|Industrial & Scientific|Computers & Accessories'}};
  global.buySections={'Digital Content and Devices':Object.keys(digital),'Shop by Category':Object.keys(shop),'Programs & Features':Object.keys(programs)};
  const additions={...digital,...shop,...programs,
    "Men's Clothing":{'Men’s Fashion':'Shirts|T-Shirts|Jeans|Trousers|Kurtas|Innerwear|Men’s Sportswear|Men’s Shoes'},
    "Women's Clothing":{'Women’s Fashion':'Sarees|Kurtis|Salwar Suits|Dresses|Tops|Women’s Jeans|Women’s Shoes|Handbags'},
    'Kids & Baby Fashion':{'Kids’ Fashion':'Boys’ Clothing|Girls’ Clothing|Baby Clothing|Kids’ Footwear'},
    'Beauty & Personal Care':{'Beauty':'Makeup|Skin Care|Hair Care|Bath & Body|Fragrances|Nail Care|Shaving & Grooming'},
    'Furniture':{'Furniture by Room':'Sofas|Beds|Wardrobes|Dining Tables|Mattresses|Office Chairs|Study Tables'},
    'Kitchen & Dining':{'Kitchen Essentials':'Cookware|Dinnerware|Water Bottles|Kitchen Storage|Bakeware|Kitchen Tools'},
    'Large Appliances':{'Major Appliances':'Air Conditioners|Refrigerators|Washing Machines|Dishwashers|Microwave Ovens'},
    'Home Appliances':{'Small Appliances':'Mixer Grinders|Air Fryers|Induction Cooktops|Vacuum Cleaners|Water Purifiers|Irons|Geysers'},
    'Cameras & Photography':{'Photography':'DSLR Cameras|Mirrorless Cameras|Action Cameras|Camera Lenses|Tripods|Camera Bags'},
    'Jewellery':{'Fine Jewellery':'Rings|Earrings|Necklaces|Bracelets|Bangles'},
    'Handmade':{'Indian Handicrafts':'Handloom|Pottery|Traditional Art|Handcrafted Decor'},
    'Travel & Tickets':{'Travel':'Flights|Bus Tickets|Train Tickets|Hotels'},

    'Computers & Accessories':{'Laptops & Tablets':'Gaming Laptops|Business Laptops|Chromebooks|Desktop PCs|Monitors|Printers|Routers|Computer Components'},
    'TVs & Home Entertainment':{'TV & Audio':'Smart TVs|Projectors|Soundbars|Home Theatre|Streaming Devices'},
    'Books':{'Books by genre':'Fiction|Non-fiction|Exam Preparation|Textbooks|Comics|Children’s Books|Kindle eBooks|Audiobooks'},
    'Grocery & Gourmet Foods':{'Fresh & Pantry':'Fruit & Vegetables|Dairy|Snacks|Beverages|Rice & Flour|Cooking Oils|Spices|Dry Fruits|Breakfast Foods'},
    'Health & Household':{'Health & Wellness':'Vitamins|Medical Supplies|Personal Hygiene|Nutrition|Household Cleaning|Laundry'},
    'Baby Products':{'Baby Care':'Diapers|Feeding|Baby Clothing|Strollers|Nursery'},
    'Toys & Games':{'Play':'Board Games|Building Sets|Puzzles|Dolls|Outdoor Toys|Learning Toys'},
    'Sports & Fitness':{'Sports Equipment':'Cricket|Football|Badminton|Cycling|Yoga|Gym Equipment|Camping'},
    'Automotive':{'Car & Motorbike Accessories':'Car Care|Helmets|Tyres|Car Electronics|Motorbike Parts'},
    'Pet Supplies':{'Pets':'Dogs|Cats|Birds|Aquariums'},
    'Industrial & Scientific':{'Business Supplies':'Lab Equipment|Safety Equipment|Power Tools|Electrical Supplies'},
    'Office Products':{'Stationery & School Supplies':'Pens|Notebooks|Paper|Desk Organisers|Art Supplies'},
    'Musical Instruments':{'Instruments':'Guitars|Pianos|Drums|Studio Equipment'},
    'Movies & Music':{'Entertainment':'DVDs|Blu-ray|CDs|Vinyl'},
    'Video Games & Consoles':{'Gaming':'PlayStation|Xbox|Nintendo|PC Games|Controllers'},
    'Software & Digital Tools':{'Software':'Office Suites|Operating Systems|Accounting'},
    'Luggage & Travel':{'Travel Gear':'Suitcases|Backpacks|Travel Accessories|Duffle Bags'},
    'Garden & Outdoors':{'Gardening':'Plants|Seeds|Pots|Garden Tools|Outdoor Furniture'},
    'Gift Cards & Gifts':{'Gifting':'Gift Cards|Gift Hampers|Personalised Gifts'},
    'Home Improvement':{'DIY':'Hardware|Lighting|Bathroom Fittings|Paint|Solar & Smart Home'}
  };
  for(const [name,groups] of Object.entries(additions)){
    LH_CATEGORY_TREE.push({name,groups:Object.entries(groups).map(([name,items])=>({name,items:items.split('|')}))});
  }
  global.buySections['Shop by Category'].push(...LH_CATEGORY_TREE.map(d=>d.name).filter(n=>!Object.values(global.buySections).flat().includes(n)));
  const groups=LH_CATEGORY_TREE.flatMap(d=>d.groups);
  const accessories=electronics[1].items.slice(2).filter(x=>!x.match(/Smart|SIM|Broadband/));
  global.buyChildren=name=>{
    if(name==='Mobile Accessories'||name==='Accessories')return accessories.filter(x=>x!=='Mobile Accessories');
    if(name==='Home & Kitchen')return ['Kitchen & Dining','Furniture','Bedding & Bath','Home Decor & Lighting','Home Appliances'];
    if(name==='Clothing & Fashion')return ["Men's Clothing","Women's Clothing","Kids & Baby Fashion","Shoes & Handbags"];
    const dept=LH_CATEGORY_TREE.find(d=>d.name===name);
    if(dept)return dept.groups.map(g=>g.name);
    return groups.find(g=>g.name===name)?.items||[];
  };
  global.buyBrands=electronics[2].items;
  global.buyCategories=[...new Set(lhFlattenCategories().map(x=>x.label))];
  const parents=new Map();
  for(const {label,dept,group} of lhFlattenCategories()){
    const key=label.toLowerCase();
    if(!parents.has(key))parents.set(key,new Set());
    for(const value of [dept,group])parents.get(key).add(value.toLowerCase());
  }
  for(const root of ['Home & Kitchen','Clothing & Fashion','Accessories']){
    for(const child of global.buyChildren(root))parents.get(child.toLowerCase())?.add(root.toLowerCase());
  }
  for(const a of accessories)parents.get(a.toLowerCase()).add('mobile accessories');
  for(const a of ['mobiles','mobiles & smartphones','smartphones & basic mobiles']){
    for(const b of ['mobiles','mobiles & smartphones','smartphones & basic mobiles'])parents.get(a).add(b);
  }
  function lhFlattenCategories() {
    const out = [];
    const seen = new Set();
    const add = (path, dept, group, label, depth) => {
      if (seen.has(path)) return;
      seen.add(path);
      out.push({ path, dept, group, label, depth });
    };
    for (const dept of LH_CATEGORY_TREE) {
      add(dept.name, dept.name, '', dept.name, 0);
      for (const grp of dept.groups) {
        const gPath = `${dept.name} > ${grp.name}`;
        add(gPath, dept.name, grp.name, grp.name, 1);
        for (const item of grp.items) {
          add(`${gPath} > ${item}`, dept.name, grp.name, item, 2);
        }
      }
    }
    return out;
  }

  // A category may also be a department with its own sections.
  for(const [label,values] of parents){
    for(const value of values){
      for(const parent of parents.get(value)||[])values.add(parent);
    }
  }
  function lhNormalizeAssignedCategories(product) {
    const specs = product?.specifications && typeof product.specifications === 'object'
      ? product.specifications
      : (() => {
          try { return JSON.parse(product?.specifications || '{}'); } catch { return {}; }
        })();
    const raw = specs.assigned_categories;
    const list = Array.isArray(raw) ? raw.map(x => String(x || '').trim()).filter(Boolean) : [];
    const primary = String(product?.category || '').trim();
    if (primary && !list.includes(primary)) list.unshift(primary);
    return [...new Set(list)];
  }

  function lhProductMatchesCategory(product, targetCategory) {
    const target = String(targetCategory || '').trim().toLowerCase();
    if (!target || target === 'all') return true;

    const assigned = lhNormalizeAssignedCategories(product);
    for (const entry of assigned) {
      const lower = entry.toLowerCase();
      if (lower === target) return true;
      const parts = lower.split('>').map(s => s.trim()).filter(Boolean);
      if (parts.includes(target) || parts.some(part=>parents.get(part)?.has(target))) return true;
    }

    // Fallback: check product Brand parameter if user clicks a brand category (e.g., Samsung, Apple, OnePlus)
    const specs = product?.specifications && typeof product.specifications === 'object'
      ? product.specifications
      : (() => {
          try { return JSON.parse(product?.specifications || '{}'); } catch { return {}; }
        })();
    const brand = String(specs.Brand || specs.brand || '').trim().toLowerCase();
    if (brand && brand === target) return true;

    // Fallback: check Electronics top-level rollup for legacy single-category products
    if (target === 'electronics') {
      const electronicsKeywords = [
        'mobile', 'smartphone', 'laptop', 'tablet', 'computer', 'tv', 'camera',
        'smartwatch', 'earbud', 'neckband', 'speaker', 'headphone', 'earphone',
        'power bank', 'charger', 'cable', 'holder', 'stand', 'microphone',
        'electronic', 'audio', 'storage', 'ssd', 'hard drive', 'pen drive',
        'keyboard', 'mice', 'mouse', 'headset', 'battery', 'gps', 'radio'
      ];
      const primary = String(product?.category || '').toLowerCase();
      if (electronicsKeywords.some(k => primary.includes(k))) return true;
    }

    return false;
  }

  global.LH_CATEGORY_TREE = LH_CATEGORY_TREE;
  global.lhFlattenCategories = lhFlattenCategories;
  global.lhNormalizeAssignedCategories = lhNormalizeAssignedCategories;
  global.lhProductMatchesCategory = lhProductMatchesCategory;
})(typeof window !== 'undefined' ? window : globalThis);

const DEFAULT_HERO_SLIDES = [
  ['Mobile accessories','Sound on. World off.','Explore earphones, speakers and everyday phone gear.','mobiles-tech','Mobile Accessories','Shop accessories'],
  ['Watches & fragrances','Finishing touches','Find a new watch or signature scent.','fashion-home','Watches','Shop watches'],
  ['Home & kitchen','Kitchen essentials','Discover appliances and tools for everyday cooking.','home-kitchen','Home & Kitchen','Explore kitchen']
].map(([eyebrow,title,subtitle,file,link,cta])=>({eyebrow,title,subtitle,image:'/banners/'+file+'.jpg',link,cta}));
