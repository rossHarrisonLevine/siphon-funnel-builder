import '@shopify/ui-extensions/preact';
import {render} from 'preact';
import {useEffect,useRef,useState} from 'preact/hooks';
import C from './lib/core.mjs';
import {loadCatalog,listFunnels,persistFunnel} from './lib/shopify.mjs';

export default async function extension(){render(<App/>,document.body);}
const text=e=>String(e.currentTarget.value??'');
const labelOf={buyer:'Buyer and problem context',offer:'Offer and economics',falsifier:'Route falsifier',stop:'Mechanism stop condition',proof:'Proof bank and sources',objections:'Objections',constraints:'Constraints'};
const choice=(value,label)=>({value,label:label??value});
const strip=x=>String(x??'');
const field=(label,value,onInput,area=false,disabled=false)=>area?
 <s-text-area label={label} value={strip(value)} rows={4} onInput={e=>onInput(text(e))} disabled={disabled}/>:<s-text-field label={label} value={strip(value)} onInput={e=>onInput(text(e))} disabled={disabled}/>;
function Select({label,value,options,onChange,disabled=false}){
 return <s-select label={label} value={value??''} disabled={disabled} onChange={e=>onChange(text(e))}>{options.map(o=>{const x=typeof o==='string'?choice(o):o;return <s-option key={x.value} value={x.value}>{x.label}</s-option>;})}</s-select>;
}
/** @param {{children: import('preact').ComponentChildren, onClick: () => void, disabled?: boolean, variant?: 'primary'|'secondary'|'auto'|'tertiary', tone?: 'auto'|'neutral'|'critical', loading?: boolean}} props */
function Btn({children,onClick,disabled=false,variant='secondary',tone='auto',loading=false}){return <s-button variant={variant} tone={tone} disabled={disabled} loading={loading} onClick={onClick}>{children}</s-button>;}
const EMPTY={asOf:'',source:'Not connected',products:[],currency:'',domain:'',shop:'',moreProducts:false};
const normalizeCampaign=c=>({...c,brand:{...C.brandDefaults(),...(c.brand||{})},connections:Object.prototype.hasOwnProperty.call(c,'connections')&&Array.isArray(c.connections)?c.connections:C.suggestedConnections(c.steps)});
function App(){
 const [catalog,setCatalog]=useState(EMPTY),[records,setRecords]=useState([]),[draft,setDraft]=useState(null),[base,setBase]=useState(null);
 const [dirty,setDirty]=useState(false),[tab,setTab]=useState('Build'),[stage,setStage]=useState(0),[selected,setSelected]=useState(0);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[info,setInfo]=useState(''),[importText,setImport]=useState(''),[showImport,setShowImport]=useState(false);
 const [newName,setNewName]=useState(''),[loaded,setLoaded]=useState(false);
 const saveLock=useRef(false),loadLock=useRef(false);
 async function refresh(){
   if(loadLock.current)return;loadLock.current=true;setLoading(true);setError('');setInfo('');
   try{
    const [a,raw]=await Promise.all([loadCatalog(),listFunnels()]);const b=raw.map(r=>({...r,campaign:normalizeCampaign(r.campaign)}));setCatalog(a);setRecords(b);setLoaded(true);
    if(!dirty&&draft){const record=b.find(x=>x.campaign.id===draft.id);if(record){setDraft(C.clone(record.campaign));setBase(record.updatedAt);}else{setDraft(null);setBase(null);}}
    else if(!dirty&&!draft&&b.length){setDraft(C.clone(b[0].campaign));setBase(b[0].updatedAt);}
    setInfo(a.products.length+' active products loaded from '+a.shop+'.');
   }catch(e){setError(e.message||String(e));}
   finally{setLoading(false);loadLock.current=false;}
 }
 useEffect(()=>{refresh();},[]);
 function choose(record){if(dirty||saving)return;setDraft(C.clone(record.campaign));setBase(record.updatedAt);setStage(0);setSelected(0);setTab('Build');setInfo('');}
 function make(){if(dirty||saving||!newName.trim())return;setDraft(C.newCampaign(newName.trim()));setBase(null);setNewName('');setDirty(true);setStage(0);setSelected(0);setTab('Build');}
 function makePadsFunnel(){if(dirty||saving||!loaded)return;setDraft(C.newPadsFunnel(catalog));setBase(null);setDirty(true);setStage(0);setSelected(0);setTab('Build');setInfo('Pads funnel blueprint created as a draft. Select the yoyo and verified deal terms before launch.');}
 function resetPadsFunnel(){if(!draft||dirty||saving||!loaded)return;const next=C.newPadsFunnel(catalog);next.id=draft.id;next.revision=draft.revision;next.revisions=C.clone(draft.revisions||[]);setDraft(next);setDirty(true);setStage(0);setSelected(0);setTab('Flow');setInfo('This saved Pads Funnel is now reset to the simple three-page structure. Save a revision to keep it.');}
 function edit(fn,approvalChange=false){
   if(saveLock.current||loading)return;
   setDraft(prev=>{if(!prev)return prev;const next=C.clone(prev);fn(next);if(!approvalChange){next.approved=false;next.status='Draft';}return next;});setDirty(true);setInfo('');
 }
 function discard(){if(saving)return;const item=records.find(r=>r.campaign.id===draft?.id);setDraft(item?C.clone(item.campaign):null);setBase(item?.updatedAt||null);setDirty(false);setStage(0);setSelected(0);setInfo('Unsaved draft discarded.');}
 async function save(){
   if(!draft||!dirty||saveLock.current||!loaded)return;
   setError('');setInfo('');setSaving(true);saveLock.current=true;
   const next=C.clone(draft);C.checkpoint(next,'Saved in Shopify Admin');
   try{
    const rec=await persistFunnel(next,base);setDraft(C.clone(rec.campaign));setBase(rec.updatedAt);setRecords(old=>[rec,...old.filter(r=>r.campaign.id!==rec.campaign.id)]);setDirty(false);setInfo('Saved to Shopify as revision '+rec.campaign.revision+'.');
   }catch(e){setError(e.message||String(e));}
   finally{setSaving(false);saveLock.current=false;}
 }
 function duplicate(){if(!draft||dirty||saving)return;const next=C.clone(draft);next.id=C.uid();next.name+=' copy';next.revision=0;next.revisions=[];next.approved=false;next.status='Draft';setDraft(next);setBase(null);setDirty(true);setInfo('Copy created. Save to Shopify to keep it.');}
 function importDraft(){if(dirty||saving)return;try{
  const raw=JSON.parse(importText);const c=raw.campaign??raw;
  if(typeof c.name!=='string'||!Array.isArray(c.steps)||!Array.isArray(c.offers)||!Array.isArray(c.revisions)||!Array.isArray(c.experiments)||!Array.isArray(c.metrics))throw new Error('Paste a single Siphon campaign export or campaign document.');
  const n={...C.newCampaign(c.name),...C.clone(c),id:C.uid(),revision:0,revisions:[],approved:false,status:'Draft'};
  n.connections=Object.prototype.hasOwnProperty.call(c,'connections')&&Array.isArray(c.connections)?c.connections:C.suggestedConnections(n.steps);
  for(const step of n.steps){if(!Array.isArray(step.sections))throw new Error('Invalid step data.');for(const b of step.sections){if(!C.types[b.type]||!Array.isArray(b.items)||!Array.isArray(b.products))throw new Error('Invalid block data.');}}
  setDraft(n);setBase(null);setDirty(true);setShowImport(false);setImport('');setStage(0);setSelected(0);setTab('Build');setInfo('Imported as a new draft. Product references must be from the connected shop.');
 }catch(e){setError(e.message);}}
 const current=draft?.steps[Math.min(stage,Math.max(0,draft.steps.length-1))],block=current?.sections[Math.min(selected,Math.max(0,current.sections.length-1))];
 const sIdx=draft?.steps.indexOf(current)??0,bIdx=current?.sections.indexOf(block)??0;
 const setCampaign=(k,v,approval=false)=>edit(c=>{c[k]=v;},approval);
 const setStep=(k,v)=>edit(c=>{c.steps[sIdx][k]=v;});
 const setBlock=(k,v)=>edit(c=>{c.steps[sIdx].sections[bIdx][k]=v;});
 const busy=saving||loading;
 return <s-page heading="Siphon Funnel Builder" inlineSize="large">
  <s-button slot="primary-action" variant="primary" onClick={save} disabled={!draft||!dirty||!loaded||busy} loading={saving}>Save revision</s-button>
  <s-button slot="secondary-actions" variant="secondary" onClick={refresh} disabled={busy||dirty}>Refresh Shopify data</s-button>
  <s-stack direction="block" gap="base">
   {error&&<s-banner tone="critical" heading="Action not completed">{error}</s-banner>}
   {info&&<s-banner tone="success">{info}</s-banner>}
   {loading&&<s-spinner accessibilityLabel="Loading Shopify data"/>}
   {!loaded&&!loading&&<s-banner tone="warning">Shopify data could not be loaded. Refresh to reconnect. No snapshot is presented as live.</s-banner>}
   <s-section heading={catalog.shop||'Shopify connection'}>
    <s-stack direction="inline" gap="base" alignItems="center">
     <s-badge tone={loaded?'success':'warning'}>{loaded?'Connected':'Not connected'}</s-badge><s-text>{catalog.products.length} active products</s-text><s-text>{records.length} saved funnels</s-text>
     {loaded&&<s-text color="subdued">Catalog refreshed {new Date(catalog.asOf).toLocaleString()}</s-text>}
    </s-stack>
    {catalog.moreProducts&&<s-banner tone="warning">Catalog pagination limit reached. Refresh or narrow the intended catalog before publishing.</s-banner>}
   </s-section>
   <s-section heading="Funnels">
    <s-stack direction="block" gap="base">
     <s-stack direction="inline" gap="base" alignItems="end">
      {field('New funnel name',newName,setNewName,false,busy||dirty)}
      <Btn variant="primary" onClick={make} disabled={busy||dirty||!newName.trim()||!loaded}>Create funnel</Btn>
      <Btn onClick={()=>setShowImport(!showImport)} disabled={busy||dirty||!loaded}>Import campaign</Btn>
     </s-stack>
     <s-box border="base" borderRadius="base" padding="base" background="subdued"><s-stack gap="small"><s-heading>Simple Pads Funnel</s-heading><s-paragraph>Pre-sale guide → MODERN YOYO PADS sale page → post-cart yoyo upsell. Add Super Pack, cross-sells, order bumps, or downsells only as deliberate branches in Flow.</s-paragraph><s-paragraph color="subdued">Creates an editable draft with current catalog references. It does not publish storefront pages or create a discount.</s-paragraph><Btn variant="primary" onClick={makePadsFunnel} disabled={busy||dirty||!loaded}>Create simple Pads Funnel</Btn></s-stack></s-box>
     {showImport&&<s-stack gap="base">{field('Paste a Siphon campaign JSON export',importText,setImport,true,busy||dirty)}<Btn onClick={importDraft} disabled={busy||dirty||!importText.trim()}>Import as draft</Btn></s-stack>}
     {records.length>0?<s-table>
       <s-table-header-row><s-table-header listSlot="primary">Funnel</s-table-header><s-table-header listSlot="labeled">Revision</s-table-header><s-table-header listSlot="labeled">Steps</s-table-header><s-table-header listSlot="labeled">Status</s-table-header><s-table-header listSlot="labeled">Action</s-table-header></s-table-header-row>
       <s-table-body>{records.map(r=><s-table-row key={r.campaign.id}><s-table-cell>{r.campaign.name}</s-table-cell><s-table-cell>{r.campaign.revision}</s-table-cell><s-table-cell>{r.campaign.steps.length}</s-table-cell><s-table-cell>{r.campaign.status}</s-table-cell><s-table-cell><Btn disabled={busy||dirty} onClick={()=>choose(r)}>Open</Btn></s-table-cell></s-table-row>)}</s-table-body>
     </s-table>:<s-paragraph color="subdued">No saved funnels in this shop. Create a new campaign or import one from Siphon.</s-paragraph>}
    </s-stack>
   </s-section>
   {draft&&<s-section heading={draft.name}>
    <s-stack gap="base">
     <s-stack direction="inline" gap="base" alignItems="center"><s-badge tone={dirty?'warning':'success'}>{dirty?'Unsaved draft':'Saved in Shopify'}</s-badge><s-text>Revision {draft.revision}</s-text><Btn disabled={dirty||busy} onClick={duplicate}>Duplicate</Btn>{/^Pads maintenance(?: to Super Pack)? funnel$/i.test(draft.name)&&<Btn disabled={dirty||busy} onClick={resetPadsFunnel}>Reset to simple Pads Funnel</Btn>}{dirty&&<Btn tone="critical" disabled={busy} onClick={discard}>Discard unsaved changes</Btn>}</s-stack>
     {field('Campaign name',draft.name,v=>setCampaign('name',v),false,busy)}
     <s-stack direction="inline" gap="small">{['Build','Flow','Brand Kit','Strategy','Offers','Analytics','Launch review','Revisions','Export'].map(x=><Btn key={x} variant={tab===x?'primary':'secondary'} onClick={()=>setTab(x)}>{x}</Btn>)}</s-stack>
     {tab==='Build'&&<Build draft={draft} catalog={catalog} current={current} block={block} sIdx={sIdx} bIdx={bIdx} busy={busy} edit={edit} setStage={setStage} setSelected={setSelected} setStep={setStep} setBlock={setBlock}/>}
     {tab==='Flow'&&<FunnelFlow draft={draft} busy={busy} edit={edit} setStage={setStage} setSelected={setSelected} setTab={setTab}/>}
     {tab==='Brand Kit'&&<BrandKit draft={draft} busy={busy} edit={edit}/>} 
     {tab==='Strategy'&&<Strategy draft={draft} busy={busy} change={setCampaign}/>}
     {tab==='Offers'&&<Offers draft={draft} catalog={catalog} edit={edit} busy={busy}/>}
     {tab==='Analytics'&&<Analytics draft={draft} edit={edit} busy={busy}/>}
     {tab==='Launch review'&&<Review draft={draft} catalog={catalog} change={setCampaign} busy={busy}/>}
     {tab==='Revisions'&&<History draft={draft} edit={edit} busy={busy}/>}
     {tab==='Export'&&<Export draft={draft} catalog={catalog}/>}
    </s-stack>
   </s-section>}
   <s-paragraph color="subdued">Development release Rev A-09. Saves only app-owned drafts. Storefront publishing, discounts and checkout changes are not enabled.</s-paragraph>
  </s-stack>
 </s-page>;
}
function Build({draft,catalog,current,block,sIdx,bIdx,busy,edit,setStage,setSelected,setStep,setBlock}){
 const [stepType,setStepType]=useState(C.steps[0]),[blockType,setBlockType]=useState('hero'),[product,setProduct]=useState(''),[device,setDevice]=useState('desktop');
 return <s-stack gap="base">
 <s-section heading="Funnel path">
  <s-stack gap="small">{draft.steps.map((st,i)=><s-box key={st.id} border="base" borderRadius="base" padding="base" background={i===sIdx?'subdued':'base'}>
    <s-stack direction="inline" gap="small" alignItems="center">
     <Btn variant={i===sIdx?'primary':'secondary'} onClick={()=>{setStage(i);setSelected(0);}}>{st.name||st.type}</Btn>
     <s-badge>{st.type}</s-badge><s-text>{st.sections.length} sections</s-text>
     <Btn disabled={busy||i===0} onClick={()=>{edit(c=>C.move(c.steps,i,i-1));setStage(i-1);}}>Move up</Btn>
     <Btn disabled={busy||i===draft.steps.length-1} onClick={()=>{edit(c=>C.move(c.steps,i,i+1));setStage(i+1);}}>Move down</Btn>
     <Btn disabled={busy||draft.steps.length<=1} tone="critical" onClick={()=>{edit(c=>{c.steps.splice(i,1);});setStage(Math.max(0,i-1));setSelected(0);}}>Remove step</Btn>
    </s-stack>
   </s-box>)}</s-stack>
  <s-stack direction="inline" alignItems="end" gap="base"><Select label="Funnel step type" value={stepType} options={C.steps} onChange={setStepType} disabled={busy}/><Btn disabled={busy} onClick={()=>{edit(c=>c.steps.push(C.makeStep(stepType,stepType)));setStage(draft.steps.length);setSelected(0);}}>Add step</Btn></s-stack>
 </s-section>
 {current&&<s-section heading="Page settings">
  {field('Page name',current.name,v=>setStep('name',v),false,busy)}
  {field('Page handle',current.handle,v=>setStep('handle',C.slug(v)),false,busy)}
  {field('Planned storefront path',current.path,v=>setStep('path',v),false,busy)}
  {field('What must this step accomplish?',current.job,v=>setStep('job',v),true,busy)}
  {field('Incoming handoff',current.handoffIn,v=>setStep('handoffIn',v),false,busy)}
  {field('Outgoing handoff',current.handoffOut,v=>setStep('handoffOut',v),false,busy)}
 </s-section>}
 {current&&current.type!=='Cart / checkout'&&<s-grid gridTemplateColumns="repeat(auto-fit, minmax(280px, 1fr))" gap="base">
  <s-grid-item><s-section heading="Add to this page"><s-stack gap="base"><s-paragraph>Add a section and it appears in the page canvas immediately.</s-paragraph><Select label="New section type" value={blockType} options={Object.entries(C.types).map(([value,label])=>choice(value,label))} onChange={setBlockType} disabled={busy}/><Btn variant="primary" disabled={busy||current.sections.length>=25} onClick={()=>{edit(c=>c.steps[sIdx].sections.push(C.makeBlock(blockType)));setSelected(current.sections.length);}}>Add section to page</Btn></s-stack></s-section></s-grid-item>
  <s-grid-item><s-section heading="Live page canvas">
   <s-stack direction="inline" gap="small"><Btn variant={device==='desktop'?'primary':'secondary'} onClick={()=>setDevice('desktop')}>Desktop</Btn><Btn variant={device==='mobile'?'primary':'secondary'} onClick={()=>setDevice('mobile')}>Mobile</Btn></s-stack>
   <s-box maxInlineSize={device==='mobile'?'375px':'100%'} padding="base" background="subdued" borderRadius="base">
    <s-stack gap="base">{current.sections.map((b,i)=><s-box key={b.id} background={bIdx===i?'subdued':'base'} border="base" borderRadius="base" padding="base">
     <s-clickable accessibilityLabel={'Edit '+(b.heading||C.types[b.type])} onClick={()=>setSelected(i)}><s-stack gap="small">
       <s-stack direction="inline" gap="small" alignItems="center"><s-heading>{b.heading}</s-heading><s-badge tone={bIdx===i?'success':'info'}>{bIdx===i?'Editing':'Click to edit'} · {C.types[b.type]}</s-badge></s-stack>{b.body&&<s-paragraph>{b.body}</s-paragraph>}
       {b.image&&C.safeUrl(b.image)&&<s-image src={b.image} alt="Section image" objectFit="contain" aspectRatio="16/9"/>}
       {b.items.map(x=><s-box key={x.id} padding="base" border="base"><s-heading>{x.heading}</s-heading><s-paragraph>{x.body}</s-paragraph></s-box>)}
       {b.type==='bundle'&&b.products.map(id=>{const p=catalog.products.find(x=>x.id===id);return <s-box key={id} border="base" padding="base">{p?<s-stack direction="inline" gap="small" alignItems="center">{p.image&&<s-thumbnail src={p.image} alt={p.title}/>}<s-text>{p.title}</s-text><s-badge>{p.variants.length} variants</s-badge></s-stack>:<s-text tone="critical">Product not found in current catalog</s-text>}</s-box>;})}
       {b.button&&<s-badge tone="info">{b.button}</s-badge>}
     </s-stack></s-clickable><s-stack direction="inline" gap="small"><Btn disabled={busy||i===0} onClick={()=>{edit(c=>C.move(c.steps[sIdx].sections,i,i-1));setSelected(i-1);}}>Move up</Btn><Btn disabled={busy||i===current.sections.length-1} onClick={()=>{edit(c=>C.move(c.steps[sIdx].sections,i,i+1));setSelected(i+1);}}>Move down</Btn><Btn disabled={busy||current.sections.length>=25} onClick={()=>{edit(c=>{const copy=C.clone(b);copy.id=C.uid();c.steps[sIdx].sections.splice(i+1,0,copy);});setSelected(i+1);}}>Duplicate</Btn><Btn tone="critical" disabled={busy} onClick={()=>{edit(c=>c.steps[sIdx].sections.splice(i,1));setSelected(Math.max(0,i-1));}}>Remove</Btn></s-stack>
    </s-box>)}</s-stack>
   </s-box>
   <s-paragraph color="subdued">Structural preview only. Shopify theme rendering is checked separately.</s-paragraph>
  </s-section></s-grid-item>
  <s-grid-item><s-section heading="Editing visible section">
   {block?<s-stack gap="base">
    <s-badge>{C.types[block.type]}</s-badge>
    {field(block.type==='testimonial'?'Customer name':'Heading',block.heading,v=>setBlock('heading',v),false,busy)}{field(block.type==='testimonial'?'Verified customer quote':'Body copy',block.body,v=>setBlock('body',v),true,busy)}
    {['hero','cta','button'].includes(block.type)&&<s-stack gap="base">{field('Button text',block.button,v=>setBlock('button',v),false,busy)}{field('Button destination',block.url,v=>setBlock('url',v),false,busy)}</s-stack>}
    {['hero','copy','image'].includes(block.type)&&field('Image URL (preview only)',block.image,v=>setBlock('image',v),false,busy)}
    {block.type==='testimonial'&&field('Customer role or context',block.authorRole,v=>setBlock('authorRole',v),false,busy)}
    <Select label="Claim review" value={block.claimStatus} options={['Not reviewed','Needs proof','Verified','No factual claim']} disabled={busy} onChange={v=>setBlock('claimStatus',v)}/>
    {field('Proof source',block.proofSource,v=>setBlock('proofSource',v),true,busy)}
    {['faq','benefits','proof','copy'].includes(block.type)&&<s-stack gap="small">
      {block.items.map((it,i)=><s-box key={it.id} border="base" padding="base"><s-stack gap="small">{field('Item heading',it.heading,v=>edit(c=>{c.steps[sIdx].sections[bIdx].items[i].heading=v;}),false,busy)}{field('Item content',it.body,v=>edit(c=>{c.steps[sIdx].sections[bIdx].items[i].body=v;}),true,busy)}<Btn tone="critical" disabled={busy} onClick={()=>edit(c=>c.steps[sIdx].sections[bIdx].items.splice(i,1))}>Remove item</Btn></s-stack></s-box>)}
      <Btn disabled={busy||block.items.length>=50} onClick={()=>edit(c=>c.steps[sIdx].sections[bIdx].items.push({id:C.uid(),heading:'New item',body:''}))}>Add item</Btn>
    </s-stack>}
    {block.type==='bundle'&&<s-stack gap="small">
     <Select label="Select live Shopify product" value={product} options={[choice('','Choose product'),...catalog.products.map(p=>choice(p.id,p.title))]} onChange={setProduct} disabled={busy}/>
     <Btn disabled={busy||!product||block.products.includes(product)||block.products.length>=50} onClick={()=>{setBlock('products',[...block.products,product]);setProduct('');}}>Add product</Btn>
     {block.products.map(id=><s-stack key={id} direction="inline" gap="small" alignItems="center"><s-text>{catalog.products.find(p=>p.id===id)?.title||'Unavailable product'}</s-text><Btn tone="critical" disabled={busy} onClick={()=>setBlock('products',block.products.filter(x=>x!==id))}>Remove</Btn></s-stack>)}
    </s-stack>}
   </s-stack>:<s-paragraph>Click a section on the page canvas to edit it.</s-paragraph>}
  </s-section></s-grid-item>
 </s-grid>}
 {current?.type==='Cart / checkout'&&<s-banner tone="info">Checkout remains Shopify-hosted. Siphon does not collect payment details.</s-banner>}
 </s-stack>;
}
function FunnelFlow({draft,busy,edit,setStage,setSelected,setTab}){
 const [from,setFrom]=useState(''),[to,setTo]=useState(''),[kind,setKind]=useState('Next page'),[branch,setBranch]=useState('Cross-sell offer');
 const steps=draft.steps,connections=Array.isArray(draft.connections)?draft.connections:[];
 const byId=id=>steps.find(s=>s.id===id),stepOptions=[choice('','Choose page'),...steps.map(s=>choice(s.id,s.name||s.type))];
 const branchOptions=['Cross-sell offer','Order bump','Post-cart upsell','Downsell','Thank you page'];
 const openPage=id=>{const i=steps.findIndex(s=>s.id===id);if(i<0)return;setStage(i);setSelected(0);setTab('Build');};
 const addBranch=()=>{if(!from)return;const config={
   'Cross-sell offer':{type:'Offer page',name:'Cross-sell offer',kind:'Cross-sell'},
   'Order bump':{type:'Offer page',name:'Order bump',kind:'Order bump'},
   'Post-cart upsell':{type:'Post-cart upsell',name:'Post-cart upsell',kind:'Post-cart upsell'},
   'Downsell':{type:'Pre-checkout downsell',name:'Downsell',kind:'Upsell declined'},
   'Thank you page':{type:'Thank you',name:'Thank you',kind:'Purchase complete'}
 }[branch];let added=null;
 edit(c=>{added=C.makeStep(config.type,config.name);c.steps.push(added);c.connections=Array.isArray(c.connections)?c.connections:[];c.connections.push({id:C.uid(),from,to:added.id,kind:config.kind});});
 if(added){setTo(added.id);setKind(config.kind);}
 };
 return <s-stack gap="base">
  <s-section heading="Funnel flow"><s-stack gap="base">
   <s-banner tone="info">This is the funnel decision map. Click any page to build it in the live canvas. Add branches here when the business logic needs them, not because a template assumed they belong.</s-banner>
   <s-grid gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))" gap="base">
    <s-grid-item><Select label="From page" value={from} options={stepOptions} onChange={setFrom} disabled={busy}/></s-grid-item>
    <s-grid-item><Select label="To existing page" value={to} options={stepOptions} onChange={setTo} disabled={busy}/></s-grid-item>
    <s-grid-item><Select label="Connection" value={kind} options={['Next page','Cross-sell','Order bump','Upsell accepted','Upsell declined','Downsell accepted','Downsell declined','Post-cart upsell','Purchase complete','Exit']} onChange={setKind} disabled={busy}/></s-grid-item>
    <s-grid-item><Btn variant="primary" disabled={busy||!from||!to||from===to||connections.some(c=>c.from===from&&c.to===to&&c.kind===kind)} onClick={()=>edit(c=>{c.connections=Array.isArray(c.connections)?c.connections:[];c.connections.push({id:C.uid(),from,to,kind});})}>Connect pages</Btn></s-grid-item>
   </s-grid>
   <s-grid gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))" gap="base">
    <s-grid-item><Select label="New branch type" value={branch} options={branchOptions} onChange={setBranch} disabled={busy}/></s-grid-item>
    <s-grid-item><Btn disabled={busy||!from} onClick={addBranch}>Add branch from this page</Btn></s-grid-item>
   </s-grid>
  </s-stack></s-section>
  <s-section heading="Live flowchart"><s-stack gap="base">
   {steps.map(step=>{const outgoing=connections.filter(c=>c.from===step.id);return <s-box key={step.id} border="base" borderRadius="base" padding="base" background="subdued"><s-stack gap="small">
    <s-stack direction="inline" gap="small" alignItems="center"><Btn variant="primary" onClick={()=>openPage(step.id)}>{step.name||step.type}</Btn><s-badge>{step.type}</s-badge><s-text>{step.path||'No planned path yet'}</s-text></s-stack>
    {outgoing.length?outgoing.map(link=>{const target=byId(link.to);return <s-stack key={link.id} direction="inline" gap="small" alignItems="center"><s-badge tone="info">{link.kind}</s-badge><s-text>leads to</s-text><Btn onClick={()=>openPage(link.to)}>{target?.name||'Missing page'}</Btn><Btn tone="critical" disabled={busy} onClick={()=>edit(c=>{c.connections=(c.connections||[]).filter(x=>x.id!==link.id);})}>Remove connection</Btn></s-stack>;}):<s-text color="subdued">No outgoing connection yet.</s-text>}
   </s-stack></s-box>;})}
  </s-stack></s-section>
 </s-stack>;
}
function BrandKit({draft,busy,edit}){
 const brand={...C.brandDefaults(),...(draft.brand||{})};
 const set=(key,value)=>edit(c=>{c.brand={...C.brandDefaults(),...(c.brand||{}),[key]:value};});
 return <s-stack gap="base">
  <s-banner tone="info">Brand Kit is the default visual system for this funnel. New sections inherit these choices. The full drag-and-drop Studio will use the same saved tokens.</s-banner>
  <s-grid gridTemplateColumns="repeat(auto-fit, minmax(280px, 1fr))" gap="base">
   <s-grid-item><s-section heading="Typography and shape"><s-stack gap="base">
    {field('Brand name',brand.name,v=>set('name',v),false,busy)}
    <Select label="Heading font" value={brand.headingFont} options={['Arial, sans-serif','Georgia, serif','Trebuchet MS, sans-serif','Courier New, monospace']} onChange={v=>set('headingFont',v)} disabled={busy}/>
    <Select label="Body font" value={brand.bodyFont} options={['Arial, sans-serif','Georgia, serif','Trebuchet MS, sans-serif','Courier New, monospace']} onChange={v=>set('bodyFont',v)} disabled={busy}/>
    <Select label="Button treatment" value={brand.buttonStyle} options={['Solid','Outline']} onChange={v=>set('buttonStyle',v)} disabled={busy}/>
    <s-number-field label="Corner radius" value={String(brand.radius)} min={0} max={24} onInput={e=>set('radius',Math.max(0,Math.min(24,Number(text(e))||0)))} disabled={busy}/>
   </s-stack></s-section></s-grid-item>
   <s-grid-item><s-section heading="Color tokens"><s-stack gap="base">
    {field('Text color',brand.ink,v=>set('ink',v),false,busy)}
    {field('Primary action color',brand.accent,v=>set('accent',v),false,busy)}
    {field('Secondary color',brand.secondary,v=>set('secondary',v),false,busy)}
    {field('Background color',brand.background,v=>set('background',v),false,busy)}
   </s-stack></s-section></s-grid-item>
  </s-grid>
  <s-section heading="Inherited components"><s-stack gap="small"><s-heading>{brand.name}</s-heading><s-paragraph>Buttons, photos, proof cards, and product selectors begin with these shared tokens. A future local override will be clearly marked and resettable.</s-paragraph><s-badge tone="info">Primary button: {brand.buttonStyle}</s-badge></s-stack></s-section>
 </s-stack>;
}
function Strategy({draft,busy,change}){
 return <s-stack gap="base">
  <Select label="Route" options={C.routes} value={draft.route} onChange={v=>change('route',v)} disabled={busy}/>
  <Select label="Second best route" options={['',...C.routes]} value={draft.secondRoute} onChange={v=>change('secondRoute',v)} disabled={busy}/>
  <Select label="Mechanism" options={C.mechanism} value={draft.mechanism} onChange={v=>change('mechanism',v)} disabled={busy}/>
  {['objective','channel','awareness'].map(k=><s-box key={k}>{field(k[0].toUpperCase()+k.slice(1),draft[k],v=>change(k,v),false,busy)}</s-box>)}
  {Object.entries(labelOf).map(([k,label])=><s-box key={k}>{field(label,draft[k],v=>change(k,v),true,busy)}</s-box>)}
 </s-stack>;
}
function Offers({draft,catalog,edit,busy}){
 const [product,setProduct]=useState(''),[variant,setVariant]=useState(''),[quantity,setQuantity]=useState('1'),[offerIdx,setOfferIdx]=useState(0);
 const p=catalog.products.find(p=>p.id===product),o=draft.offers[offerIdx];
 return <s-stack gap="base">
  <Btn disabled={busy} onClick={()=>{edit(c=>c.offers.push({id:C.uid(),name:'New offer',type:'Pre-checkout',items:[]}));setOfferIdx(draft.offers.length);}}>Add offer</Btn>
  <Select label="Offer" value={String(offerIdx)} options={draft.offers.map((o,i)=>choice(String(i),o.name))} onChange={v=>setOfferIdx(+v)} disabled={busy}/>
  {o&&<s-stack gap="base">
    {field('Offer name',o.name,v=>edit(c=>{c.offers[offerIdx].name=v;}),false,busy)}
    <Select label="Offer type" value={o.type||'Pre-checkout'} options={['Pre-checkout','Order bump','Upsell','Downsell']} onChange={v=>edit(c=>{c.offers[offerIdx].type=v;})} disabled={busy}/>
    {field('Offer role and buyer-facing description',o.description,v=>edit(c=>{c.offers[offerIdx].description=v;}),true,busy)}
    {field('When should this offer appear?',o.trigger,v=>edit(c=>{c.offers[offerIdx].trigger=v;}),true,busy)}
    {field('What happens when it is declined?',o.declinePath,v=>edit(c=>{c.offers[offerIdx].declinePath=v;}),true,busy)}
    {field('Customer-facing price note',o.priceNote,v=>edit(c=>{c.offers[offerIdx].priceNote=v;}),false,busy)}
    <Select label="Product" value={product} options={[choice('','Choose product'),...catalog.products.map(p=>choice(p.id,p.title))]} onChange={v=>{setProduct(v);setVariant('');}} disabled={busy}/>
    <Select label="Variant" value={variant} options={[choice('','Choose variant'),...(p?.variants||[]).filter(v=>v.available).map(v=>choice(v.id,v.title+' | '+catalog.currency+' '+v.price))]} onChange={setVariant} disabled={busy}/>
    <s-number-field label="Quantity" value={quantity} min={1} disabled={busy} onInput={e=>setQuantity(text(e))}/>
    <Btn disabled={busy||!variant||!Number.isInteger(+quantity)||+quantity<1} onClick={()=>edit(c=>c.offers[offerIdx].items.push({variantId:variant,quantity:+quantity}))}>Add variant</Btn>
    {o.items.map((item,i)=>{const v=catalog.products.flatMap(p=>p.variants.map(v=>({...v,product:p.title}))).find(v=>v.id===item.variantId);return <s-stack key={i} direction="inline" gap="small" alignItems="center"><s-text>{v?v.product+' / '+v.title:'Unavailable variant'} x {item.quantity}</s-text><Btn tone="critical" disabled={busy} onClick={()=>edit(c=>c.offers[offerIdx].items.splice(i,1))}>Remove item</Btn></s-stack>;})}
    <s-text>Cart permalink (preview only)</s-text>
    <s-text-area label="Shopify cart link" value={C.cartLink(o.items,catalog.domain)} readOnly rows={2}/>
    <Btn tone="critical" disabled={busy} onClick={()=>{edit(c=>c.offers.splice(offerIdx,1));setOfferIdx(0);}}>Remove offer</Btn>
  </s-stack>}
  <s-banner tone="info">Offers generate cart links only. A price note documents the intended deal, not a live discount. Discounts, post-purchase charge logic and live checkout activation are not enabled.</s-banner>
 </s-stack>;
}
function Analytics({draft,edit,busy}){
 return <s-stack gap="base">
  <s-banner tone="info">Manual reporting only. No live pixel or event tracking is connected.</s-banner>
  <Btn disabled={busy} onClick={()=>edit(c=>c.metrics.push({id:C.uid(),date:new Date().toISOString().slice(0,10),visitors:0,advanced:0,purchases:0,revenue:0}))}>Add reporting period</Btn>
  {draft.metrics.map((m,i)=><s-box key={m.id||i} border="base" padding="base"><s-stack gap="small">
   {field('Reporting period',m.date,v=>edit(c=>{c.metrics[i].date=v;}),false,busy)}
   {['visitors','advanced','purchases','revenue'].map(k=><s-number-field key={k} label={k} value={String(m[k]??0)} min={0} onInput={e=>edit(c=>{c.metrics[i][k]=Math.max(0,Number(text(e))||0);})} disabled={busy}/>)}
   <s-text>Conversion: {m.visitors?((Number(m.purchases)||0)/m.visitors*100).toFixed(2)+'%':'Not available'}</s-text>
   <Btn tone="critical" disabled={busy} onClick={()=>edit(c=>c.metrics.splice(i,1))}>Remove reporting period</Btn>
  </s-stack></s-box>)}
  <Btn disabled={busy} onClick={()=>edit(c=>c.experiments.push({id:C.uid(),hypothesis:'',variable:'',metric:'',threshold:'',start:'',end:'',variantA:'',variantB:''}))}>Add A/B test plan</Btn>
  {draft.experiments.map((x,i)=><s-box key={x.id||i} border="base" padding="base"><s-stack gap="small">
   {['hypothesis','variable','metric','threshold','start','end','variantA','variantB'].map(k=><s-box key={k}>{field(k,x[k],v=>edit(c=>{c.experiments[i][k]=v;}),false,busy)}</s-box>)}
   <Btn tone="critical" disabled={busy} onClick={()=>edit(c=>c.experiments.splice(i,1))}>Remove test plan</Btn>
  </s-stack></s-box>)}
 </s-stack>;
}
function Review({draft,catalog,change,busy}){
 let result;try{result=C.preflight(draft,catalog);}catch(e){result={verdict:'FIX FIRST',errors:[e.message],warnings:[]};}
 return <s-stack gap="base">
   {['utmSource','utmMedium','utmCampaign'].map(k=><s-box key={k}>{field(k,draft[k],v=>change(k,v),false,busy)}</s-box>)}
   <s-checkbox label="Owner approved copy and offer" checked={draft.approved} disabled={busy} onChange={e=>change('approved',Boolean(e.currentTarget.checked),true)}/>
   <s-banner tone={result.errors.length?'warning':'success'} heading={result.verdict}>{result.errors.length} blockers; {result.warnings.length} verification items.</s-banner>
   {result.errors.map((v,i)=><s-text key={i} tone="critical">{v}</s-text>)}{result.warnings.map((v,i)=><s-text key={i}>{v}</s-text>)}
 </s-stack>;
}
function History({draft,edit,busy}){
 return <s-stack gap="base">{draft.revisions.length===0&&<s-paragraph>No saved revision yet.</s-paragraph>}
  {draft.revisions.slice().reverse().map(x=><s-stack key={x.revision} direction="inline" gap="base" alignItems="center"><s-text>Revision {x.revision} | {x.note} | {String(x.date).slice(0,10)}</s-text><Btn disabled={busy} onClick={()=>edit(c=>{const rev=c.revision,history=c.revisions;Object.assign(c,C.clone(x.snapshot));c.revision=rev;c.revisions=history;})}>Restore into new draft</Btn></s-stack>)}
 </s-stack>;
}
function Export({draft,catalog}){
 let result='';try{const out=C.exportCampaign(draft,catalog);out.offerLinks=draft.offers.map(o=>({name:o.name,url:C.cartLink(o.items,catalog.domain)}));result=JSON.stringify(out,null,2);}catch(e){return <s-banner tone="critical">Export blocked: {e.message}</s-banner>;}
 return <s-stack gap="base"><s-banner tone="info">Copy this JSON to the Siphon deploy workflow. It contains draft templates, strategy, revision history and offer links. Exporting does not publish anything.</s-banner><s-text-area label="Campaign export JSON" value={result} readOnly rows={12}/></s-stack>;
}
