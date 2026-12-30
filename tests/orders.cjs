const {request}=require(process.cwd()+'/node_modules/playwright');
(async()=>{
const ctx=await request.newContext({baseURL:'http://localhost:8791/api/'});
const send=async(path,data,csrf,method='POST')=>{
 const res=await ctx.fetch(path,{method,data,headers:csrf?{'X-CSRF-Token':csrf}:{}});
 const result=await res.json(); console.log(path,res.status(),result.error||'');if(!res.ok())throw Error(path);return result;
};
const {csrf}=await send('admin/login',{username:process.env.ADMIN_USERNAME,password:process.env.ADMIN_PASSWORD});
const user={email:'fixture'+Date.now()+'@example.com',password:'test-fixture-123',contactName:'Example',businessName:'Local fixture',phone:'9000000000'};
const seller=await send('seller/register',user);
await send('admin/sellers/'+seller.id,{status:'approved'},csrf,'PATCH');
const login=await send('seller/login',user);
const item=await send('seller/products',{name:'Test phone',category:'Smartphones & Basic Mobiles',stock:3,price:4500,mrp:5000,specifications:{Brand:'Vivo'}},login.csrf);
await send('admin/seller-products/'+item.id+'/approval',{status:'approved'},csrf,'PATCH');
const assert=require('node:assert/strict');
const data={idempotencyKey:crypto.randomUUID(),customer:{name:'Local',phone:user.phone,address:'Local fixture',city:'Mumbai',state:'Maharashtra',pincode:'400001'},items:[{productId:item.id,qty:3}]};
const stock=async()=> (await send('seller/products',undefined,null,'GET')).products.find(x=>x.id===item.id).stock;
assert.equal((await ctx.post('orders',{data:{...data,expectedTotal:1}})).status(),409);
assert.equal((await ctx.post('payment/create',{data})).status(),503);
const a=await send('orders',data);
assert.equal((await send('orders',data)).order.id,a.order.id);
assert.equal(await stock(),0);
for(let i=0;i<2;i++)await send('admin/orders/'+a.order.id,{status:'Cancelled'},csrf,'PATCH');
assert.equal(await stock(),3);
await send('seller/stock/'+item.id,{stock:7,previous:3},login.csrf,'PATCH');
assert.equal(await stock(),7);
assert.equal((await ctx.patch('seller/stock/'+item.id,{headers:{'X-CSRF-Token':login.csrf},data:{stock:9,previous:3}})).status(),409);
await ctx.dispose();
})()
