/* Shared Amazon-style Hierarchical Category & Sub-Category Tree for Luxurious Hub.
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
      if (parts.includes(target)) return true;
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
