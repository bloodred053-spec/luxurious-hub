/* All 15 local .webp category images */
const VISUAL_CATEGORIES = [
  { name: 'Watches', img: '/assets/categories/watches.webp' },
  { name: 'Perfumes', img: '/assets/categories/perfumes.webp' },
  { name: 'Attar', img: '/assets/categories/attar.webp' },
  { name: 'TWS Earbuds', img: '/assets/categories/tws-earbuds.webp' },
  { name: 'Headphone', img: '/assets/categories/headphone.webp' },
  { name: 'Wireless Speakers', img: '/assets/categories/wireless-speakers.webp' },
  { name: 'Wireless Neckband', img: '/assets/categories/wireless-neckband.webp' },
  { name: 'Wired Earphones', img: '/assets/categories/wired-earphones.webp' },
  { name: 'Power Banks', img: '/assets/categories/power-banks.webp' },
  { name: 'Charger', img: '/assets/categories/charger.webp' },
  { name: 'Data Cables', img: '/assets/categories/data-cables.webp' },
  { name: 'Microphones', img: '/assets/categories/microphones.webp' },
  { name: 'Holders & Stands', img: '/assets/categories/holders-stands.webp' },
  { name: 'Mobile Accessories', img: '/assets/categories/mobile-accessories.webp' },
  { name: 'Fans', img: '/assets/categories/fans.webp' }
];



function findCategoryImage(product) {
  let cat=product.category;
  if(cat==='Mobile Accessories'){
    const hints=[[/earbuds/i,'TWS Earbuds'],[/charger/i,'Charger'],[/cable/i,'Data Cables'],[/power bank/i,'Power Banks'],[/speaker/i,'Wireless Speakers'],[/stand|holder/i,'Holders & Stands'],[/neckband/i,'Wireless Neckband'],[/headphone/i,'Headphone'],[/earphone/i,'Wired Earphones']];
    cat=hints.find(([pattern])=>pattern.test(product.name))?.[1]||cat;
  }
  const m = VISUAL_CATEGORIES.find(c => c.name === cat);
  return m ? m.img : '/assets/no-image.svg';
}
