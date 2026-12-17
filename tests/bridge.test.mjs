import {test} from 'node:test';
import assert from 'node:assert/strict';
import C from '../extensions/app-home/src/lib/core.mjs';
import {loadCatalog,listFunnels,persistFunnel,decode,QUERIES} from '../extensions/app-home/src/lib/shopify.mjs';
const response=data=>new Response(JSON.stringify({data}),{status:200});
const fetchMock=handler=>async(url,req)=>{assert.equal(url,'shopify:admin/api/2026-10/graphql.json');return handler(JSON.parse(req.body));};
const p={id:'gid://shopify/Product/123',title:'Test pad',handle:'test-pad',featuredImage:null,variants:{nodes:[{id:'gid://shopify/ProductVariant/456',title:'Clear',price:'14.99',availableForSale:true}],pageInfo:{hasNextPage:true,endCursor:'variant1'}}};
test('sync catalog uses authenticated direct endpoint, handles product and variant pagination',async()=>{
 let n=0;const out=await loadCatalog(fetchMock(({query,variables})=>{
  if(query===QUERIES.shop)return response({shop:{name:'Dev shop',myshopifyDomain:'dev.myshopify.com',currencyCode:'USD',primaryDomain:{url:'https://dev.myshopify.com'}}});
  if(query===QUERIES.products){n++;return response({products:{nodes:n===1?[p]:[],pageInfo:{hasNextPage:n===1,endCursor:'product1'}}});}
  if(query===QUERIES.variants){assert.equal(variables.after,'variant1');return response({product:{variants:{nodes:[{id:'gid://shopify/ProductVariant/789',title:'Grey',price:'12.00',availableForSale:false}],pageInfo:{hasNextPage:false,endCursor:null}}}});}
  assert.fail('Unexpected API call');
 }));
 assert.equal(n,2);assert.equal(out.products.length,1);assert.equal(out.products[0].variants[1].available,false);assert.equal(out.products[0].variants[0].id,'456');assert.equal(out.domain,'https://dev.myshopify.com');
});
test('shop-owned records roundtrip, no merchant product write',async()=>{
 const c=C.newCampaign('Test');C.checkpoint(c,'Test');
 let written=0;const node={handle:'funnel-'+c.id,updatedAt:'2026-12-17T18:00:00Z',values:{name:c.name,payload:{schema:2,campaign:c}}};
 const saved=await persistFunnel(c,null,fetchMock(({query,variables})=>{
  if(query===QUERIES.funnel)return response({metaobjectByHandle:null});
  assert.equal(query,QUERIES.save);assert.equal(variables.handle.type,'$app:siphon_funnel');assert.equal(variables.values.payload.campaign.name,'Test');written++;
  return response({metaobjectUpsert:{metaobject:node,userErrors:[]}});
 }));
 assert.equal(written,1);assert.equal(saved.campaign.revision,1);
 const result=await listFunnels(fetchMock(({query})=>{assert.equal(query,QUERIES.funnels);return response({metaobjects:{nodes:[node],pageInfo:{hasNextPage:false}}});}));
 assert.equal(result[0].campaign.id,c.id);
 assert.equal(decode({...node,values:{payload:JSON.stringify(node.values.payload)}}).campaign.id,c.id);
});
test('stale revision prevents overwrite',async()=>{
 const c=C.newCampaign('Test');
 await assert.rejects(persistFunnel(c,'old',fetchMock(({query})=>{assert.equal(query,QUERIES.funnel);return response({metaobjectByHandle:{updatedAt:'new'}}); })),/newer version/);
});
test('errors do not report successful save',async()=>{
 const c=C.newCampaign('Test');await assert.rejects(persistFunnel(c,null,fetchMock(({query})=>query===QUERIES.funnel?response({metaobjectByHandle:null}):response({metaobjectUpsert:{metaobject:null,userErrors:[{message:'Access denied'}]}}))),/Access denied/);
});
test('rejects invalid cross-record identifier',()=>assert.throws(()=>decode({handle:'different',values:{payload:{schema:2,campaign:C.newCampaign('Test')}}}),/identifier mismatch/));
test('pads funnel blueprint preserves the guide to downsell offer path',()=>{
 const catalog={products:[
  {id:'pad',title:'MODERN YOYO PADS',handle:'hollywood-pads-19mm-clear-slim-pads',variants:[{id:'pad-clear',title:'Clear',price:'10.00',available:true}]},
  {id:'ct',title:'Center Trak bearing',handle:'yyf-center-trak-bearing-c-size-hand-tested',variants:[{id:'ct-1',title:'Standard',price:'8.00',available:true}]},
  {id:'kk',title:'Konkave bearing',handle:'dif-e-yo-konkave-bearing-c-size-10-ball-hand-tested',variants:[{id:'kk-1',title:'Standard',price:'9.00',available:true}]}
 ]};
 const c=C.newPadsFunnel(catalog);
 assert.deepEqual(c.steps.map(s=>s.name),['Yoyo pad maintenance guide','MODERN YOYO PADS sales page','Super Pack bundle builder','Shopify checkout','Discounted yoyo upsell','Further-discounted yoyo downsell','Thank you']);
 assert.deepEqual(c.steps.map(s=>s.type),['Presell / advertorial','Offer page','Offer page','Cart / checkout','Pre-checkout upsell','Pre-checkout downsell','Thank you']);
 assert.equal(c.steps[0].path,'/pages/yoyo-pad-maintenance');
 assert.equal(c.steps[5].handoffIn,'Upsell declined.');
 assert.deepEqual(c.offers.map(o=>o.type),['Pre-checkout','Pre-checkout','Upsell','Downsell']);
 assert.equal(c.offers[1].items.length,3);
 assert.equal(c.offers[2].items.length,0);
 assert.match(c.offers[3].priceNote,/Required/);
 assert.equal(c.connections.length,9);
 assert.ok(c.connections.some(x=>x.kind==='Upsell declined'));
 assert.ok(c.connections.some(x=>x.kind==='Downsell declined'));
});
