const endpoint='shopify:admin/api/2026-10/graphql.json';
export const QUERIES = {
 shop: `query SiphonShop { shop { name myshopifyDomain currencyCode primaryDomain { url } } }`,
 products: `query SiphonProducts($after: String) { products(first: 12, after: $after, query: "status:active") { nodes { id title handle featuredImage { url } variants(first: 20) { nodes { id title price availableForSale } pageInfo { hasNextPage endCursor } } } pageInfo { hasNextPage endCursor } } }`,
 variants: `query SiphonVariants($id: ID!, $after: String) { product(id: $id) { variants(first: 50, after: $after) { nodes { id title price availableForSale } pageInfo { hasNextPage endCursor } } } }`,
 funnels: `query SiphonFunnels($after: String) { metaobjects(type: "$app:siphon_funnel", first: 25, after: $after) { nodes { handle updatedAt values } pageInfo { hasNextPage endCursor } } }`,
 funnel: `query SiphonFunnel($handle: MetaobjectHandleInput!) { metaobjectByHandle(handle: $handle) { handle updatedAt values } }`,
 save: `mutation SiphonSave($handle: MetaobjectHandleInput!, $values: JSON!) { metaobjectUpsert(handle: $handle, values: $values) { metaobject { handle updatedAt values } userErrors { field message code } } }`,
};
export async function gql(query,variables={},fetcher=fetch){
 const r=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables})});
 if(!r.ok)throw new Error('Shopify request failed ('+r.status+').');
 const j=await r.json();if(j.errors?.length)throw new Error(j.errors.map(e=>e.message).join('; '));if(!j.data)throw new Error('No Shopify data returned.');return j.data;
}
const nodeVariant=v=>({id:v.id.split('/').pop(),title:v.title,price:String(v.price),available:v.availableForSale===true});
export async function loadCatalog(fetcher=fetch){
 const {shop}=await gql(QUERIES.shop,{},fetcher);const products=[];let after=null,moreProducts=false;
 for(let n=0;n<30;n++){
  const r=(await gql(QUERIES.products,{after},fetcher)).products;
  for(const p of r.nodes){
    let vs=[...p.variants.nodes],page=p.variants.pageInfo;
    for(let k=0;page.hasNextPage&&k<50;k++){
      const next=(await gql(QUERIES.variants,{id:p.id,after:page.endCursor},fetcher)).product?.variants;
      if(!next)throw new Error('Product catalog changed during sync. Try refresh.');
      vs.push(...next.nodes);page=next.pageInfo;
    }
    products.push({id:p.id,title:p.title,handle:p.handle,image:p.featuredImage?.url||'',variants:vs.map(nodeVariant),incompleteVariants:page.hasNextPage});
  }
  moreProducts=r.pageInfo.hasNextPage;if(!moreProducts)break;after=r.pageInfo.endCursor;
 }
 return {asOf:new Date().toISOString(),source:'Live Shopify Admin catalog',currency:shop.currencyCode,shop:shop.name,domain:shop.primaryDomain?.url||'https://'+shop.myshopifyDomain,shopDomain:shop.myshopifyDomain,products,moreProducts};
}
const handleFor=id=>{if(!/^[a-zA-Z0-9-]{1,100}$/.test(id))throw new Error('Invalid funnel ID');return {type:'$app:siphon_funnel',handle:'funnel-'+id.toLowerCase()};};
export function decode(node){
 if(!node)return null;
 let p=node.values?.payload;if(typeof p==='string')p=JSON.parse(p);
 if(!p||p.schema!==2||!p.campaign?.id||!Array.isArray(p.campaign.steps)||!Array.isArray(p.campaign.revisions))throw new Error('Incompatible funnel document '+node.handle);
 if(handleFor(p.campaign.id).handle!==node.handle)throw new Error('Funnel identifier mismatch.');
 return {campaign:p.campaign,updatedAt:node.updatedAt,handle:node.handle};
}
export async function listFunnels(fetcher=fetch){
 const data=[];let after=null;
 for(let i=0;i<200;i++){
  const page=(await gql(QUERIES.funnels,{after},fetcher)).metaobjects;
  data.push(...page.nodes.map(decode));if(!page.pageInfo.hasNextPage)return data;after=page.pageInfo.endCursor;
 }
 throw new Error('Funnel listing exceeded safe pagination. No records were changed.');
}
export async function persistFunnel(c,expectedUpdatedAt,fetcher=fetch){
 const handle=handleFor(c.id);
 const current=(await gql(QUERIES.funnel,{handle},fetcher)).metaobjectByHandle;
 if((current?.updatedAt||null)!==(expectedUpdatedAt||null))throw new Error('A newer version exists in Shopify. Copy your draft export first, discard the unsaved changes, then refresh. Your local draft has not been overwritten.');
 const payload={schema:2,campaign:c};const values={name:c.name.trim().slice(0,255),payload};
 if(!values.name)throw new Error('Funnel name is required.');
 const result=(await gql(QUERIES.save,{handle,values},fetcher)).metaobjectUpsert;
 if(result.userErrors?.length)throw new Error(result.userErrors.map(e=>e.message).join('; '));
 if(!result.metaobject)throw new Error('Shopify did not confirm save.');
 return decode(result.metaobject);
}
