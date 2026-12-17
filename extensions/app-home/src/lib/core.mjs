const SiphonCore = (() => {
  const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slug=x=>String(x||'untitled').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'').slice(0,48)||'untitled';
  const safeUrl=x=>/^(https:\/\/|\/(?!\/)|#[a-zA-Z0-9_-]+$)/.test(String(x||''))?String(x):'';
  const para=x=>'<p>'+esc(x).replace(/\n/g,'<br>')+'</p>';
  const types={hero:'Hero',copy:'Text and image',benefits:'Benefits / comparison',proof:'Testimonials / proof',testimonial:'Testimonial',faq:'FAQ',bundle:'Product / bundle selector',image:'Photo',button:'Button',cta:'Call to action'};
  const routes=['Direct / product-first','Comparison','Problem-solution','Story / advertorial','Open-loop','Embedded-mechanism','Comparative-mechanism','Root-cause','Nonmechanism'];
  const mechanism=['None / nonmechanism','Embedded product explanation','Comparative differentiation','Root-cause reframe'];
  const steps=['Landing page','Presell / advertorial','Offer page','Lead capture','Cart / checkout','Pre-checkout upsell','Pre-checkout downsell','Thank you'];
  const makeBlock=(type)=>({id:uid(),type,heading:({hero:'Headline',copy:'Explain your offer',benefits:'Benefits',proof:'Evidence and reviews',testimonial:'Customer name',faq:'Frequently asked questions',bundle:'Choose your products',image:'Photo',button:'Button label',cta:'Take the next step'})[type]||'Section',body:type==='testimonial'?'Add a verified customer quote.':'',button:type==='button'?'Button label':'',url:'',image:'',authorRole:'',proofSource:'',claimStatus:'Not reviewed',items:type==='benefits'||type==='faq'||type==='proof'?[{id:uid(),heading:type==='faq'?'Question':'Item',body:''}]:[],products:[],padding:36,color:'scheme-1'});
  const makeStep=(type='Landing page',name=type)=>({id:uid(),name,type,handle:slug(name),path:'',job:'',handoffIn:'',handoffOut:'',sections:type==='Cart / checkout'?[]:[makeBlock('hero'),makeBlock('cta')]});
  const brandDefaults=()=>({name:'Modern Yoyos',ink:'#181b24',accent:'#ffce00',secondary:'#18233d',background:'#ffffff',radius:6,headingFont:'Arial, sans-serif',bodyFont:'Arial, sans-serif',buttonStyle:'Solid'});
  const newCampaign=(name='Untitled funnel')=>({id:uid(),name,brand:brandDefaults(),objective:'Purchase',channel:'Organic / email',awareness:'Product-aware',route:routes[0],mechanism:mechanism[0],falsifier:'',secondRoute:'',stop:'',buyer:'',offer:'',objections:'',proof:'',constraints:'No unverified claims or false urgency. Shopify checkout is the source of truth.',utmSource:'',utmMedium:'',utmCampaign:slug(name),approved:false,steps:[makeStep('Landing page','Offer page'),makeStep('Cart / checkout','Shopify checkout')],offers:[],experiments:[],metrics:[],revisions:[],revision:0,status:'Draft',updated:new Date().toISOString()});
  const productIds=(catalog)=>catalog.products.map(p=>p.id);
  const pick=(catalog,handle)=>catalog.products.find(p=>p.handle===handle)?.id;
  function seed(catalog){
    const pads=pick(catalog,'hollywood-pads-19mm-clear-slim-pads'),ct=pick(catalog,'yyf-center-trak-bearing-c-size-hand-tested'),kk=pick(catalog,'dif-e-yo-konkave-bearing-c-size-10-ball-hand-tested');
    const mk=(type,heading,body,extra={})=>({...makeBlock(type),heading,body,...extra});
    const pad=newCampaign('MODERN YOYO PADS');
    Object.assign(pad,{buyer:'Engaged yoyoer evaluating replacement response pads; compatibility and feel are likely decision factors.',offer:'Current Shopify variants and prices, exact fit and proof to be reviewed.',route:routes[0],secondRoute:routes[5],falsifier:'If customers do not understand how replacement pads affect play, test an education-first route.',stop:'Stop when the buyer can select the right fit and hardness.',objections:'Fit, hardness, price, why replace pads?',proof:'Current Shopify product listings verify options. Player use and testimonials require a cleared source and permission.'});
    pad.steps[0].sections=[mk('hero','MODERN YOYO PADS','Choose replacement pads for your yoyo.'),mk('bundle','Choose your pads','Select the option and quantity.',{products:[pads].filter(Boolean)}),mk('faq','Common questions','',{items:[{id:uid(),heading:'How do I check fit?',body:'[Approved fit and dimensions guidance]'}],claimStatus:'Needs proof'})];pad.steps[0].job='Help a product-aware player choose and buy.';
    const guide=newCampaign('Yoyo pad maintenance guide');Object.assign(guide,{objective:'Education / purchase',channel:'Organic search',awareness:'Problem-aware',route:routes[5],secondRoute:routes[2],mechanism:mechanism[1],buyer:'Players maintaining their current yoyos.',offer:'Educational guide followed by a relevant pads link.',stop:'Fit, replacement timing and hardness guidance are understood.',proof:'Existing approved maintenance guide is authoritative. Draft placeholders must be replaced before use.',falsifier:'If visitors already understand maintenance, test the direct product route.'});
    guide.steps=[makeStep('Presell / advertorial','Maintenance guide'),makeStep('Offer page','Pad sales page'),makeStep('Cart / checkout','Shopify checkout')];guide.steps[0].sections=[mk('hero','Yoyo pad maintenance','Review draft: approved guide content to be inserted.'),mk('benefits','Guide sections','',{items:['Inspect your pads','Check fit','Choose hardness'].map(heading=>({id:uid(),heading,body:'[Approved guide copy]'}))}),mk('cta','Find replacement pads','',{button:'View pads',url:'/products/hollywood-pads-19mm-clear-slim-pads'})];guide.steps[1].sections=clone(pad.steps[0].sections);
    const superpack=newCampaign('Super Pack bundle builder');Object.assign(superpack,{buyer:'Owners of yoyos who want useful replacement hardware.',route:routes[2],secondRoute:routes[0],mechanism:mechanism[0],offer:'Choose pads and bearings at actual Shopify prices. Planned bundle savings require verified configuration.',objections:'Fit, price, selection and how the bundle is fulfilled.',stop:'Buyer can choose the exact items and quantities.',falsifier:'If traffic arrives already wanting the bundle, test going straight to selection.',proof:'Shopify product listings establish available variants and current prices.'});
    superpack.steps[0].sections=[mk('hero','Don’t Buy Another Yoyo. Breathe New Life Into The Yoyos You Already Own!','With new pads and bearings.'),mk('bundle','Make your bundle now','Choose replacement pads and bearings.',{products:[pads,ct,kk].filter(Boolean)}),mk('benefits','Customize your maintenance kit','',{items:[{id:uid(),heading:'Response pads',body:'Choose from the available pad options.'},{id:uid(),heading:'Bearings',body:'Choose a bearing style and quantity.'}]})];superpack.steps[0].job='Explain the replacement-hardware offer and lead directly into the bundle selector.';
    return {version:2,brand:{name:'Modern Yoyos',ink:'#181b24',accent:'#ffce00',background:'#ffffff',radius:6},catalog,selected:superpack.id,campaigns:[superpack,pad,guide]};
  }
  function checkpoint(c,note='Saved revision'){
    const snap=clone(c);delete snap.revisions;
    c.revision=(c.revision||0)+1;c.updated=new Date().toISOString();
    snap.revision=c.revision;snap.updated=c.updated;
    c.revisions.push({revision:c.revision,date:c.updated,note,snapshot:snap});
    return c.revision;
  }
  function restore(c,number){const r=c.revisions.find(x=>x.revision===number);if(!r)throw Error('Revision not found');const history=c.revisions,revision=c.revision;Object.assign(c,clone(r.snapshot));c.revisions=history;c.revision=revision;c.approved=false;c.status='Draft';return checkpoint(c,'Restored revision '+number);}
  function move(a,from,to){if(from<0||from>=a.length||to<0||to>=a.length)return;const [x]=a.splice(from,1);a.splice(to,0,x);}
  function cartLink(items,domain=''){const clean=new Map();for(const i of items){if(!/^\d+$/.test(String(i.variantId))||!Number.isInteger(+i.quantity)||+i.quantity<1)continue;clean.set(String(i.variantId),(clean.get(String(i.variantId))||0)+Number(i.quantity));}return clean.size?domain+'/cart/'+[...clean].map(([id,q])=>id+':'+q).join(',')+'?storefront=true':'';}
  function utmLink(url,c){if(!safeUrl(url))return '';const p=new URL(url,'https://modernyoyos.com');for(const [k,v] of [['utm_source',c.utmSource],['utm_medium',c.utmMedium],['utm_campaign',c.utmCampaign]])if(v)p.searchParams.set(k,v);return url.startsWith('/')?p.pathname+p.search+p.hash:p.href;}
  function preflight(c,catalog){
    const errors=[],warnings=[];const fail=(x)=>errors.push(x),warn=x=>warnings.push(x);
    for(const [k,label] of [['buyer','Buyer context'],['offer','Offer and economics'],['falsifier','Route falsifier'],['secondRoute','Second-best route'],['stop','Mechanism stop condition'],['proof','Proof bank'],['objections','Objections']])if(!String(c[k]||'').trim())fail('Architecture: '+label+' is missing.');
    if(!c.steps.length)fail('No funnel steps.');
    if(c.objective==='Purchase'&&!c.steps.some(s=>s.type==='Cart / checkout'))fail('Purchase funnel has no Shopify checkout step.');
    for(const s of c.steps){
      if(s.type==='Cart / checkout')continue;
      if(!s.job.trim())warn(s.name+': per-asset job not defined.');
      if(!s.sections.length)fail(s.name+': no sections.');
      for(const b of s.sections){
        const strings=[b.heading,b.body,b.button,...b.items.flatMap(x=>[x.heading,x.body])];
        if(strings.some(x=>/\[[^\]]+\]/.test(x||'')))fail(s.name+' / '+b.heading+': unresolved copy placeholder.');
        if(b.claimStatus==='Not reviewed')fail(s.name+' / '+b.heading+': claim status needs review.'); if(b.claimStatus==='Needs proof'||b.type==='proof'||b.claimStatus==='Verified'){if(b.claimStatus!=='Verified'||!b.proofSource.trim())fail(s.name+' / '+b.heading+': evidence not verified.');}
        if(b.type==='bundle'&&(!b.products.length||b.products.some(id=>!catalog.products.find(p=>p.id===id))))fail(s.name+': missing valid catalog products in bundle.');
        if(b.button && !safeUrl(b.url))fail(s.name+' / '+b.heading+': button has no valid destination.');
      }
      if(!s.sections.some(b=>b.type==='bundle'||(b.button&&safeUrl(b.url))))warn(s.name+': no purchase/click action in this step.');
    }
    for(const o of c.offers){if(!o.items.length||o.items.some(i=>!Number.isInteger(+i.quantity)||+i.quantity<1||!catalog.products.some(p=>p.variants.some(v=>v.id===i.variantId&&v.available))))fail('Offer ladder: invalid or unavailable item in '+o.name+'.');}
    if(!c.utmSource||!c.utmMedium||!c.utmCampaign)fail('Tracking: campaign UTM fields incomplete.');
    if(c.experiments.some(x=>!x.hypothesis||!x.variable||!x.metric||!x.threshold||!x.start||!x.end||x.end<x.start||!safeUrl(x.variantA)||!safeUrl(x.variantB)))fail('Experiment: hypothesis, variable, metric, threshold, variants or dates are incomplete.');
    if(!c.approved)fail('Owner copy and offer approval not recorded.');
    if(catalog.moreProducts||catalog.products.some(p=>p.incompleteVariants))warn('Catalog snapshot is incomplete.');
    warn('Live event tracking, pixel, actual checkout and current deal terms require external release verification.');
    return {errors,warnings,verdict:errors.length?'FIX FIRST':'READY FOR LIVE VERIFICATION'};
  }
  function sectionTemplate(b,catalog){
    const shared={heading:b.heading,padding:Math.max(0,Math.min(100,Math.round(Number(b.padding||0)/4)*4)),color_scheme:b.color||'scheme-1'};
    const content=(type,settings,blocks)=>({type:'hmy-studio-'+type,settings,...(blocks?{blocks:Object.fromEntries(blocks.map((x,i)=>['b'+(i+1),x])),block_order:blocks.map((x,i)=>'b'+(i+1))}:{})});
    if(b.type==='hero'||b.type==='cta')return content(b.type==='hero'?'hero':'callout',{...shared,body:para(b.body),button_label:b.button||'',...(safeUrl(b.url)?{button_link:safeUrl(b.url)}:{})});
    if(b.type==='faq')return content('faq',shared,b.items.map(x=>({type:'question',settings:{question:x.heading,answer:para(x.body)}})));
    if(b.type==='bundle')return content('bundle',{...shared,body:para(b.body)},b.products.map(id=>catalog.products.find(p=>p.id===id)).filter(Boolean).map(p=>({type:'product',settings:{product:p.handle,display_name:p.handle==='hollywood-pads-19mm-clear-slim-pads'?'MODERN YOYO PADS':p.title}})));
    let items=b.items.length?b.items:[{heading:b.heading,body:b.body}];return content('content',shared,items.map(x=>({type:'card',settings:{heading:x.heading,body:para(x.body)}})));
  }
  function compileTemplate(step,catalog){if(step.sections.length>25)throw Error('Shopify permits 25 sections per template; split this step.');const sections={};step.sections.forEach((b,i)=>{if(b.items.length>50||b.products.length>50)throw Error('Shopify section limit exceeded.');sections['s'+(i+1)]=sectionTemplate(b,catalog);});return {sections,order:Object.keys(sections)};}
  function exportCampaign(c,catalog){
    return {format:'siphon-export-v2',campaign:clone(c),templates:c.steps.filter(s=>s.sections.length).map(s=>({filename:'templates/page.siphon-'+slug(c.name).slice(0,24)+'-'+slug(s.handle||s.name).slice(0,24)+'-'+s.id.slice(0,6)+'.json',template:compileTemplate(s,catalog)})),preflight:preflight(c,catalog),offerLinks:c.offers.map(o=>({name:o.name,url:cartLink(o.items,'https://modernyoyos.com')}))};
  }
  function counts(m){return {visit:+m.visitors||0,advance:+m.advanced||0,sale:+m.purchases||0,revenue:+m.revenue||0};}
  function conversion(n,d){return d>0?n/d:null;}
  return {uid,clone,esc,slug,safeUrl,types,routes,mechanism,steps,makeBlock,makeStep,newCampaign,brandDefaults,seed,checkpoint,restore,move,cartLink,utmLink,preflight,compileTemplate,exportCampaign,counts,conversion,productIds};
})();
export default SiphonCore;
