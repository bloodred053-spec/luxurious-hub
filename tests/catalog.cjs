const assert = require('node:assert/strict');
require('../public/categories-tree.js');
const mobile = { category: 'Smartphones & Basic Mobiles', specifications: { Brand: 'Samsung' } };
for (const key of ['Electronics','Mobiles & Accessories','Mobiles','Samsung']) {
  assert.ok(lhProductMatchesCategory(mobile,key),key);
}
for (const key of ['Mobile Accessories','OPPO','Watches']) {
  assert.ok(!lhProductMatchesCategory(mobile,key),key);
}
assert.ok(lhProductMatchesCategory({category:'Charger'},'Mobile Accessories'));
assert.ok(lhProductMatchesCategory({category:'Sarees'},'Clothing & Fashion'));
assert.ok(lhProductMatchesCategory({category:'Watches',specifications:{assigned_categories:['Gift Cards & Gifts']}},'Gift Cards & Gifts'));
console.log(LH_CATEGORY_TREE.length,'departments,',buyCategories.length,'distinct labels');
for(const [item,parent] of [['Echo Dot','Echo & Alexa'],['Fire TV Stick','Fire TV'],['Kindle Paperwhite','Kindle E-readers & eBooks'],['Mobiles','Mobiles & Computers'],['Laptops & Tablets','Mobiles & Computers'],['Mobile Recharges','Gift Cards & Mobile Recharges']]){
  assert.ok(lhProductMatchesCategory({category:item},parent),item);
}
assert.deepEqual(new Set(Object.values(buySections).flat()),new Set(LH_CATEGORY_TREE.map(d=>d.name)));
assert.ok(!lhProductMatchesCategory({category:'Echo Dot'},'Mobiles'));
