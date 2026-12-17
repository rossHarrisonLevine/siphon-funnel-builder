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
  const steps=['Landing page','Presell / advertorial','Offer page','Lead capture','Cart / checkout','Pre-checkout upsell','Post-cart upsell','Pre-checkout downsell','Thank you'];
  const makeBlock=(type)=>({id:uid(),type,heading:({hero:'Headline',copy:'Explain your offer',benefits:'Benefits',proof:'Evidence and reviews',testimonial:'Customer name',faq:'Frequently asked questions',bundle:'Choose your products',image:'Photo',button:'Button label',cta:'Take the next step'})[type]||'Section',body:type==='testimonial'?'Add a verified customer quote.':'',button:type==='button'?'Button label':'',url:'',image:'',authorRole:'',proofSource:'',claimStatus:'Not reviewed',items:type==='benefits'||type==='faq'||type==='proof'?[{id:uid(),heading:type==='faq'?'Question':'Item',body:''}]:[],products:[],padding:36,color:'scheme-1'});
  const makeStep=(type='Landing page',name=type)=>({id:uid(),name,type,handle:slug(name),path:'',job:'',handoffIn:'',handoffOut:'',sections:type==='Cart / checkout'?[]:[makeBlock('hero'),makeBlock('cta')]});
  const brandDefaults=()=>({name:'Modern Yoyos',ink:'#181b24',accent:'#ffce00',secondary:'#18233d',background:'#ffffff',radius:6,headingFont:'Arial, sans-serif',bodyFont:'Arial, sans-serif',buttonStyle:'Solid'});
  const newCampaign=(name='Untitled funnel')=>({id:uid(),name,brand:brandDefaults(),objective:'Purchase',channel:'Organic / email',awareness:'Product-aware',route:routes[0],mechanism:mechanism[0],falsifier:'',secondRoute:'',stop:'',buyer:'',offer:'',objections:'',proof:'',constraints:'No unverified claims or false urgency. Shopify checkout is the source of truth.',utmSource:'',utmMedium:'',utmCampaign:slug(name),approved:false,steps:[makeStep('Landing page','Offer page'),makeStep('Cart / checkout','Shopify checkout')],connections:[],offers:[],experiments:[],metrics:[],revisions:[],revision:0,status:'Draft',updated:new Date().toISOString()});
  const availableVariant=p=>p?.variants?.find(v=>v.available);
  const itemFor=p=>{const v=availableVariant(p);return v?{variantId:v.id,quantity:1}:null;};
  const byHandle=(catalog,handle)=>catalog?.products?.find(p=>p.handle===handle);
  const offer=(name,type,details={})=>({id:uid(),name,type,description:'',trigger:'',declinePath:'',priceNote:'',items:[],...details});
  function suggestedConnections(steps=[]){
    const byHandle=handle=>steps.find(s=>s.handle===handle),guide=byHandle('yoyo-pad-maintenance'),sales=byHandle('modern-yoyo-pads'),upsell=byHandle('yoyo-upsell'),superPack=byHandle('super-pack'),checkout=byHandle('checkout'),downsell=byHandle('yoyo-downsell'),thanks=byHandle('thanks');
    const link=(from,to,kind)=>from&&to?{id:uid(),from:from.id,to:to.id,kind}:null;
    if(guide&&sales&&upsell&&!superPack&&!checkout&&!downsell&&!thanks)return[
      link(guide,sales,'Next page'),link(sales,upsell,'Post-cart upsell')
    ].filter(Boolean);
    if(guide&&sales&&superPack&&checkout&&upsell&&downsell&&thanks)return[
      link(guide,sales,'Next page'),link(sales,superPack,'Cross-sell'),link(superPack,checkout,'Checkout'),link(checkout,upsell,'Post-purchase upsell'),link(upsell,checkout,'Upsell accepted'),link(upsell,downsell,'Upsell declined'),link(downsell,checkout,'Downsell accepted'),link(downsell,thanks,'Downsell declined'),link(checkout,thanks,'Purchase complete')
    ].filter(Boolean);
    return steps.slice(0,-1).map((step,i)=>link(step,steps[i+1],'Next page')).filter(Boolean);
  }
  function legacyPadsFunnel(catalog={products:[]}){
    const pads=byHandle(catalog,'hollywood-pads-19mm-clear-slim-pads');
    const ct=byHandle(catalog,'yyf-center-trak-bearing-c-size-hand-tested');
    const kk=byHandle(catalog,'dif-e-yo-konkave-bearing-c-size-10-ball-hand-tested');
    const padItem=itemFor(pads);
    const superPackItems=[itemFor(pads),itemFor(ct),itemFor(kk)].filter(Boolean);
    const mk=(type,heading,body,extra={})=>({...makeBlock(type),heading,body,...extra});
    const campaign=newCampaign('Pads maintenance to Super Pack funnel');
    Object.assign(campaign,{objective:'Purchase',channel:'Organic search / email',awareness:'Problem-aware',route:'Embedded-mechanism',secondRoute:'Direct / product-first',mechanism:'Embedded product explanation',buyer:'Yoyo players who need help diagnosing response, fit, hardness, or bearing maintenance before buying replacement hardware.',offer:'A free, useful maintenance guide earns the visit. MODERN YOYO PADS solve the immediate response problem. The Super Pack broadens the repair and refresh order. A yoyo offer appears only after checkout intent.',falsifier:'If guide visitors already know exactly what they need, test a direct pads offer as the alternate route.',stop:'The player understands fit and feel, can buy pads or build a hardware bundle, and sees at most one declining-price yoyo ladder after the primary purchase decision.',objections:'Will 19 mm pads fit? Which hardness should I choose? Do I need pads, bearings, or both? Why buy a yoyo today? What is the actual discounted price?',proof:'Use only approved maintenance guidance, cleared customer reviews, and current Shopify catalog data. Do not imply a deal, player result, or compatibility claim that has not been verified.',constraints:'Guide and offer pages are drafts until reviewed. Shopify checkout remains the payment source of truth. Discounted yoyo prices require a separately verified Shopify discount or selling-plan configuration before launch.',utmSource:'organic',utmMedium:'content',utmCampaign:'pads-maintenance-super-pack'});
    const guide=makeStep('Presell / advertorial','Yoyo pad maintenance guide');
    Object.assign(guide,{handle:'yoyo-pad-maintenance',path:'/pages/yoyo-pad-maintenance',job:'Deliver enough maintenance value that a player can diagnose their next replacement purchase with confidence.',handoffIn:'Organic search, support links, email, and social posts about maintenance.',handoffOut:'Player clicks into MODERN YOYO PADS after understanding timing, fit, and feel.'});
    guide.sections=[
      mk('hero','Yoyo pad maintenance','Learn when response pads need replacing, how to check fit, and how to choose a feel that matches your throw.',{claimStatus:'Needs proof',proofSource:'Approved HMY yoyo pad maintenance guide'}),
      mk('benefits','Start with the question you actually have','',{items:[
        {id:uid(),heading:'When do I need new pads?',body:'Use the guide to inspect response before assuming the whole yoyo is worn out.'},
        {id:uid(),heading:'Will 19 mm pads fit?',body:'Size C is a strong indicator, not proof of fit. Check the pad well and the yoyo maker guidance.'},
        {id:uid(),heading:'Which hardness should I choose?',body:'Use response feel and binding preference to choose a starting point.'}
      ],claimStatus:'Needs proof',proofSource:'Approved HMY yoyo pad maintenance guide'}),
      mk('cta','Ready to refresh response?','Move from the guide to the pad choices built for everyday maintenance.',{button:'Choose MODERN YOYO PADS',url:'/products/hollywood-pads-19mm-clear-slim-pads',claimStatus:'No factual claim'})
    ];
    const sales=makeStep('Offer page','MODERN YOYO PADS sales page');
    Object.assign(sales,{handle:'modern-yoyo-pads',path:'/products/hollywood-pads-19mm-clear-slim-pads',job:'Help the player choose the right pads without losing the education and fit context they just earned.',handoffIn:'Maintenance guide CTA or direct product traffic.',handoffOut:'Buyer selects pads or chooses the Super Pack for a fuller maintenance refresh.'});
    sales.sections=[
      mk('hero','MODERN YOYO PADS','Choose replacement pads with the feel and fit context you need to make the right call.',{claimStatus:'Needs proof',proofSource:'Approved product specifications'}),
      mk('bundle','Choose your pads','Start with the available pad options, then build out the rest of your maintenance kit if you need bearings too.',{products:pads?[pads.id]:[],claimStatus:'Needs proof',proofSource:'Live Shopify catalog'}),
      mk('cta','Need more than pads?','Build a Super Pack with the hardware you actually need.',{button:'Build your Super Pack',url:'/pages/super-pack',claimStatus:'No factual claim'})
    ];
    const superPack=makeStep('Offer page','Super Pack bundle builder');
    Object.assign(superPack,{handle:'super-pack',path:'/pages/super-pack',job:'Let a player assemble a practical pads-and-bearings refresh bundle without forcing a one-size-fits-all kit.',handoffIn:'Pads sales page, hardware traffic, or direct bundle traffic.',handoffOut:'Buyer proceeds to Shopify checkout with the products they chose.'});
    superPack.sections=[
      mk('hero','Don’t Buy Another Yoyo. Breathe New Life Into The Yoyos You Already Own!','Build the maintenance kit your current throws actually need.',{claimStatus:'Needs proof',proofSource:'Approved Super Pack sales copy'}),
      mk('bundle','Make your bundle now','Choose pads and bearings for your own maintenance kit.',{products:[pads,ct,kk].filter(Boolean).map(p=>p.id),claimStatus:'Needs proof',proofSource:'Live Shopify catalog'}),
      mk('cta','Take your bundle to checkout','Your exact product selection and final price stay in Shopify checkout.',{button:'Continue to checkout',url:'/cart',claimStatus:'No factual claim'})
    ];
    const checkout=makeStep('Cart / checkout','Shopify checkout');
    Object.assign(checkout,{handle:'checkout',path:'/checkout',job:'Collect payment in Shopify and preserve the selected pads or bundle.',handoffIn:'Pads sale or Super Pack selection.',handoffOut:'After the primary purchase decision, show one relevant yoyo offer.'});
    const upsell=makeStep('Pre-checkout upsell','Discounted yoyo upsell');
    Object.assign(upsell,{handle:'yoyo-upsell',path:'/pages/yoyo-upsell',job:'Offer one discounted yoyo only after a pads or Super Pack purchase decision, with a real price and no invented urgency.',handoffIn:'Primary purchase accepted or checkout intent established.',handoffOut:'Accept moves to checkout. Decline moves once to the further-discounted yoyo downsell.'});
    upsell.sections=[mk('hero','Want to add a yoyo while you are here?','Choose the yoyo and customer-facing offer price in Siphon before this step can be released.',{claimStatus:'No factual claim'})];
    const downsell=makeStep('Pre-checkout downsell','Further-discounted yoyo downsell');
    Object.assign(downsell,{handle:'yoyo-downsell',path:'/pages/yoyo-downsell',job:'Give a buyer who declined the first yoyo offer one lower-price option, then end the offer sequence.',handoffIn:'Upsell declined.',handoffOut:'Accept moves to checkout. Decline exits cleanly to thank you without another offer.'});
    downsell.sections=[mk('hero','One last yoyo option','This is the lower-price version of the same yoyo offer. Select the product and real price before release.',{claimStatus:'No factual claim'})];
    const thanks=makeStep('Thank you','Thank you');
    Object.assign(thanks,{handle:'thanks',path:'/pages/thanks',job:'Confirm the purchase and end the offer sequence cleanly.',handoffIn:'Checkout completed or yoyo downsell declined.',handoffOut:'No additional offer.'});
    thanks.sections=[mk('hero','Your maintenance refresh is on the way','Thanks for giving your current throws the attention they deserve.',{claimStatus:'No factual claim'})];
    campaign.steps=[guide,sales,superPack,checkout,upsell,downsell,thanks];
    campaign.connections=suggestedConnections(campaign.steps);
    campaign.offers=[
      offer('MODERN YOYO PADS purchase','Pre-checkout',{description:'Primary pads selection from the sales page.',trigger:'Guide or direct product visit.',declinePath:'Offer Super Pack as the broader maintenance route.',items:padItem?[padItem]:[]}),
      offer('Super Pack bundle','Pre-checkout',{description:'Pads-and-bearings bundle route.',trigger:'Buyer needs more than a pad refresh.',declinePath:'Continue to checkout with the primary pads choice.',items:superPackItems}),
      offer('Discounted yoyo upsell','Upsell',{description:'One yoyo offer after the primary purchase decision. Select the specific yoyo and enter the actual price before release.',trigger:'Primary offer accepted or checkout intent established.',declinePath:'Show the further-discounted yoyo downsell once.',priceNote:'Required: yoyo variant, customer-facing discounted price, and discount mechanism.'}),
      offer('Further-discounted yoyo downsell','Downsell',{description:'One lower-price yoyo offer after the first yoyo offer is declined. Use the same yoyo only if that is the intended ladder.',trigger:'Discounted yoyo upsell declined.',declinePath:'Exit to thank you with no further offer.',priceNote:'Required: yoyo variant, lower customer-facing price, and discount mechanism.'})
    ];
    return campaign;
  }
  function newPadsFunnel(catalog={products:[]}){
    const pads=byHandle(catalog,'hollywood-pads-19mm-clear-slim-pads');
    const padItem=itemFor(pads);
    const mk=(type,heading,body,extra={})=>({...makeBlock(type),heading,body,...extra});
    const campaign=newCampaign('Pads maintenance funnel');
    Object.assign(campaign,{
      objective:'Purchase',channel:'Organic search / email',awareness:'Problem-aware',route:'Embedded-mechanism',secondRoute:'Direct / product-first',mechanism:'Embedded product explanation',
      buyer:'Yoyo players who need help diagnosing response, fit, hardness, or bearing maintenance before buying replacement hardware.',
      offer:'A useful maintenance guide earns the visit. MODERN YOYO PADS solve the immediate response problem. After purchase, one optional yoyo offer may appear with verified deal terms.',
      falsifier:'If guide visitors already know exactly what they need, test a direct pads offer as the alternate route.',
      stop:'The player can learn, buy pads, then see no more than one post-cart yoyo offer unless a deliberate branch is added.',
      objections:'Will 19 mm pads fit? Which hardness should I choose? Do I need pads or bearings? What is the actual yoyo deal?',
      proof:'Use only approved maintenance guidance, cleared customer reviews, and current Shopify catalog data. Do not imply a deal or compatibility claim that has not been verified.',
      constraints:'Pages are drafts until reviewed. Shopify checkout remains the payment source of truth. Any discounted yoyo requires a verified Shopify discount before launch.',
      utmSource:'organic',utmMedium:'content',utmCampaign:'pads-maintenance'
    });
    const guide=makeStep('Presell / advertorial','Yoyo pad maintenance guide');
    Object.assign(guide,{handle:'yoyo-pad-maintenance',path:'/pages/yoyo-pad-maintenance',job:'Give enough maintenance value that a player can diagnose their next replacement purchase with confidence.',handoffIn:'Organic search, support links, email, and social posts about maintenance.',handoffOut:'Player clicks into MODERN YOYO PADS after understanding timing, fit, and feel.'});
    guide.sections=[
      mk('hero','Yoyo pad maintenance','Learn when response pads need replacing, how to check fit, and how to choose a feel that matches your throw.',{claimStatus:'Needs proof',proofSource:'Approved HMY yoyo pad maintenance guide'}),
      mk('benefits','Start with the question you actually have','',{items:[
        {id:uid(),heading:'When do I need new pads?',body:'Use the guide to inspect response before assuming the whole yoyo is worn out.'},
        {id:uid(),heading:'Will 19 mm pads fit?',body:'Size C is a strong indicator, not proof of fit. Check the pad well and the yoyo maker guidance.'},
        {id:uid(),heading:'Which hardness should I choose?',body:'Use response feel and binding preference to choose a starting point.'}
      ],claimStatus:'Needs proof',proofSource:'Approved HMY yoyo pad maintenance guide'}),
      mk('cta','Ready to refresh response?','Move from the guide to the pad choices built for everyday maintenance.',{button:'Choose MODERN YOYO PADS',url:'/products/hollywood-pads-19mm-clear-slim-pads',claimStatus:'No factual claim'})
    ];
    const sales=makeStep('Offer page','MODERN YOYO PADS sales page');
    Object.assign(sales,{handle:'modern-yoyo-pads',path:'/products/hollywood-pads-19mm-clear-slim-pads',job:'Help the player choose the right pads without losing the education and fit context they just earned.',handoffIn:'Maintenance guide CTA or direct product traffic.',handoffOut:'Buyer completes the normal Shopify cart and checkout. The post-cart yoyo offer may follow.'});
    sales.sections=[
      mk('hero','MODERN YOYO PADS','Choose replacement pads with the feel and fit context you need to make the right call.',{claimStatus:'Needs proof',proofSource:'Approved product specifications'}),
      mk('bundle','Choose your pads','Start with the available pad options. Add optional bundle or cross-sell pages in Flow only when they earn their place.',{products:pads?[pads.id]:[],claimStatus:'Needs proof',proofSource:'Live Shopify catalog'}),
      mk('cta','Ready for fresh response?','Add the pads you chose and continue through Shopify checkout.',{button:'Add pads to cart',url:'/cart',claimStatus:'No factual claim'})
    ];
    const upsell=makeStep('Post-cart upsell','Discounted yoyo upsell');
    Object.assign(upsell,{handle:'yoyo-upsell',path:'/pages/yoyo-upsell',job:'After a pad order, make one relevant discounted yoyo offer only when the exact product, price, and discount mechanism are verified.',handoffIn:'Primary purchase is completed in Shopify.',handoffOut:'Accept continues with the Shopify post-purchase path. Decline ends the offer sequence unless a deliberate downsell branch is added.'});
    upsell.sections=[
      mk('hero','Want to add a yoyo while you are here?','Choose the yoyo, customer-facing price, and approved offer details before this page can be released.',{claimStatus:'No factual claim'}),
      mk('cta','Choose this yoyo','Set the approved destination only after the offer is configured in Shopify.',{button:'Configure offer destination',url:'/cart',claimStatus:'No factual claim'})
    ];
    campaign.steps=[guide,sales,upsell];
    campaign.connections=suggestedConnections(campaign.steps);
    campaign.offers=[offer('MODERN YOYO PADS purchase','Pre-checkout',{description:'Primary pads selection from the sales page.',trigger:'Guide or direct product visit.',declinePath:'End the path or add a deliberate cross-sell branch in Flow.',items:padItem?[padItem]:[]})];
    return campaign;
  }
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
    if(c.objective==='Purchase'&&!c.steps.some(s=>s.type==='Cart / checkout')&&!((c.connections||[]).some(x=>x.kind==='Post-cart upsell')))fail('Purchase funnel has no Shopify checkout handoff.');
    const ids=new Set(c.steps.map(s=>s.id));
    if((c.connections||[]).some(x=>!ids.has(x.from)||!ids.has(x.to)||x.from===x.to||!String(x.kind||'').trim()))fail('Funnel flow has an invalid connection.');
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
  return {uid,clone,esc,slug,safeUrl,types,routes,mechanism,steps,makeBlock,makeStep,newCampaign,newPadsFunnel,suggestedConnections,brandDefaults,seed,checkpoint,restore,move,cartLink,utmLink,preflight,compileTemplate,exportCampaign,counts,conversion,productIds};
})();
export default SiphonCore;
