import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, BarChart3, Bell, Check, CheckCircle2,
  ChevronRight, ClipboardList, CreditCard, Heart, LayoutDashboard, Lock, MapPin, Menu,
  Package, Plus, Search, Settings, ShieldCheck, ShoppingBag, Store, Tag, Trash2,
  Truck, UserRound, Users, X
} from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { ProtectedRoute } from '../auth/ProtectedRoute.jsx';
import { createProject, formatDate, img, uid } from '../data.js';
import { useDemoProject } from '../demoStore.js';
import {
  canCommerce, COMMERCE_ROLES, COMMERCE_ROLE_PROJECT_ROLES, ensureCommerceConfig,
  inr, normalizeCommerceData
} from './ecommerceData.js';

const NAV = {
  customer:[
    {id:'overview',label:'Overview',icon:LayoutDashboard,permission:'orders'},
    {id:'orders',label:'My orders',icon:ClipboardList,permission:'orders'},
    {id:'tracking',label:'Order tracking',icon:Truck,permission:'orders'},
    {id:'wishlist',label:'Wishlist',icon:Heart,permission:'wishlist'},
    {id:'addresses',label:'Saved addresses',icon:MapPin,permission:'addresses'},
    {id:'profile',label:'Profile',icon:UserRound,permission:'profile'},
    {id:'notifications',label:'Notifications',icon:Bell,permission:'notifications'},
    {id:'settings',label:'Account settings',icon:Settings,permission:'profile'}
  ],
  seller:[
    {id:'overview',label:'Seller overview',icon:LayoutDashboard,permission:'store'},
    {id:'store',label:'Store profile',icon:Store,permission:'settings'},
    {id:'products',label:'Product management',icon:ShoppingBag,permission:'products'},
    {id:'inventory',label:'Inventory',icon:Package,permission:'inventory'},
    {id:'orders',label:'Orders',icon:ClipboardList,permission:'orders'},
    {id:'analytics',label:'Sales analytics',icon:BarChart3,permission:'analytics'},
    {id:'reviews',label:'Customer reviews',icon:CheckCircle2,permission:'reviews'},
    {id:'settings',label:'Store settings',icon:Settings,permission:'settings'}
  ],
  admin:[
    {id:'overview',label:'Admin overview',icon:LayoutDashboard,permission:'browse'},
    {id:'customers',label:'Customers',icon:UserRound,permission:'customers'},
    {id:'sellers',label:'Sellers',icon:Store,permission:'sellers'},
    {id:'approvals',label:'Seller approvals',icon:CheckCircle2,permission:'approval'},
    {id:'moderation',label:'Product moderation',icon:ShieldCheck,permission:'moderation'},
    {id:'categories',label:'Categories',icon:Tag,permission:'categories'},
    {id:'orders',label:'Order monitoring',icon:ClipboardList,permission:'orders'},
    {id:'commission',label:'Commission',icon:CreditCard,permission:'commission'},
    {id:'reports',label:'Reports',icon:BarChart3,permission:'reports'},
    {id:'settings',label:'Platform settings',icon:Settings,permission:'settings'}
  ]
};

function useCommerceProject(projectId,store){
  const stored = store.projects.find(p=>p.id===projectId && p.nicheId==='commerce')||null;
  const {project:demo,updateData:updateDemo} = useDemoProject(!stored && projectId==='demo'?'commerce':null);
  const synthetic = useMemo(()=>{
    if(stored || demo) return null;
    const project=createProject({name:'E-commerce marketplace demo',clientBrand:'Atelier & Co.',nicheId:'commerce',status:'preview'});
    project.id=projectId||'commerce-demo';
    return project;
  },[projectId,stored,demo]);
  const project=stored||demo||synthetic;
  const cfg=useMemo(()=>ensureCommerceConfig(project?.config),[project?.config]);
  const [localData,setLocalData]=useState(()=>synthetic?.data||{});
  useEffect(()=>{if(synthetic)setLocalData(synthetic.data)},[synthetic]);
  const data=stored?.data || demo?.data || localData;
  const model=useMemo(()=>normalizeCommerceData(data,cfg),[data,cfg]);
  const updateData=useCallback((updater,label,options={})=>{
    if(stored) store.updateData(stored.id,updater,{history:true,label,notification:label,...options});
    else if(demo) updateDemo(updater);
    else setLocalData(current=>updater({...current}));
  },[stored,store,demo,updateDemo]);
  return {project,cfg,model,updateData,persisted:Boolean(stored)};
}

export function EcommerceDashboardRoute({role:routeRole,store}){
  const {projectId}=useParams();
  const role=COMMERCE_ROLES[routeRole]?routeRole:'customer';
  const resolvedId=projectId||store.projects.find(p=>p.nicheId==='commerce')?.id||'demo';
  return <ProtectedRoute projectId={resolvedId} roles={COMMERCE_ROLE_PROJECT_ROLES[role]} websiteAdmin={role==='admin'}>
    <EcommerceDashboard role={role} projectId={resolvedId} store={store}/>
  </ProtectedRoute>;
}

export default function EcommerceDashboard({role,projectId,store}){
  const auth=useAuth();
  const navigate=useNavigate();
  const {project,cfg,model,updateData,persisted}=useCommerceProject(projectId,store);
  const [tab,setTab]=useState('overview');
  const [mobile,setMobile]=useState(false);
  const [notice,setNotice]=useState(null);
  const [search,setSearch]=useState('');
  const [draft,setDraft]=useState({});
  const [editing,setEditing]=useState(null);
  const timer=useRef(null);

  useEffect(()=>setTab('overview'),[role,projectId]);
  useEffect(()=>()=>clearTimeout(timer.current),[]);

  const notify=(message,type='success')=>{
    clearTimeout(timer.current);setNotice({message,type});
    timer.current=setTimeout(()=>setNotice(null),2600);
  };
  const mutate=(updater,label,message)=>{updateData(updater,label);if(message)notify(message)};
  const may=permission=>canCommerce(role,permission);
  const nav=NAV[role].filter(item=>may(item.permission));
  const siteHref=projectId==='demo' ? '/demo/commerce' : `/p/${encodeURIComponent(projectId||'')}`;
  const ownProducts=model.products.filter(p=>p.seller===model.storeProfile?.name||p.brand===model.storeProfile?.name);
  const visibleProducts=role==='seller'?ownProducts:model.products;
  const filteredProducts=visibleProducts.filter(p=>`${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(search.toLowerCase()));
  const orders=model.orders;
  const revenue=orders.reduce((sum,order)=>sum+(order.total||0),0);
  const common={model,cfg,role,mutate,notify,navigate,roleTab:setTab,orders,products:visibleProducts,draft,setDraft,editing,setEditing,search,setSearch,filteredProducts,ownProducts,projectId};

  const logout=async()=>{await auth.signOut();navigate('/login',{replace:true})};

  return <div className={`ec-dash ec-dash-${role}`}>
    <aside className={`ec-side ${mobile?'open':''}`}>
      <div className="ec-side-brand"><span><ShoppingBag size={17}/></span><div><b>{cfg.brand}</b><small>LONGITAPP MARKETPLACE</small></div><button onClick={()=>setMobile(false)} aria-label="Close dashboard menu"><X size={17}/></button></div>
      <div className="ec-role-card"><span>{role==='customer'?<ShoppingBag size={18}/>:role==='seller'?<Store size={18}/>:<ShieldCheck size={18}/>}</span><div><small>SIGNED IN AS</small><b>{COMMERCE_ROLES[role].label}</b></div></div>
      <div className="ec-side-label">{role==='admin'?'STORE':'WORKSPACE'}</div>
      <nav>{nav.map(item=>{const Icon=item.icon;return <button key={item.id} className={tab===item.id?'active':''} onClick={()=>{setTab(item.id);setMobile(false)}}><Icon size={16}/>{item.label}<ChevronRight size={13}/></button>})}</nav>
      <div className="ec-side-foot"><Link to={siteHref}><ArrowLeft size={14}/> Back to public site</Link>{role!=='admin'&&<Link to="/"><LayoutDashboard size={14}/> Longitapp workspace</Link>}</div>
    </aside>
    {mobile&&<button className="ec-dash-scrim" aria-label="Close menu" onClick={()=>setMobile(false)}/>}
    <main className="ec-main">
      <header className="ec-top">
        <button className="ec-dash-menu" aria-label="Open dashboard menu" onClick={()=>setMobile(true)}><Menu size={18}/></button>
        <div><small>{project?.clientBrand||cfg.brand} · {COMMERCE_ROLES[role].label}</small><h1>{COMMERCE_ROLES[role].description}</h1><p>{model.products.length} products · {orders.length} orders · {inr(revenue)} order value</p></div>
        <div className="ec-top-actions">
          {!persisted&&<span className="ec-badge warn">Demo data · not saved to workspace</span>}
          {!auth.enabled&&<span className="ec-badge">Local role preview</span>}
          {auth.enabled&&<span className="ec-badge secure"><Lock size={11}/> Role protected</span>}
          <Link className="ec-badge" to={siteHref}>View site <ArrowRight size={12}/></Link>
        </div>
      </header>
      {!auth.enabled&&<div className="ec-demo-bar"><span><AlertTriangle size={13}/> Local demo: role switching previews permissions. Supabase mode enforces project roles.</span><div>{Object.keys(COMMERCE_ROLES).map(id=><Link key={id} className={role===id?'active':''} to={`/commerce/${id}/${projectId}`}>{COMMERCE_ROLES[id].label}</Link>)}</div></div>}
      <div className="ec-dash-content">
        {tab==='overview'&&(role==='customer'?<CustomerOverview {...common}/>:role==='seller'?<SellerOverview {...common}/>:<AdminOverview {...common}/>)}
        {tab==='orders'&&role==='customer'&&<CustomerOrders {...common}/>}
        {tab==='tracking'&&<TrackingPanel {...common}/>}
        {tab==='wishlist'&&role==='customer'&&<CustomerWishlist {...common}/>}
        {tab==='addresses'&&role==='customer'&&<AddressesPanel {...common}/>}
        {tab==='profile'&&role==='customer'&&<ProfilePanel {...common}/>}
        {tab==='notifications'&&role==='customer'&&<NotificationsPanel {...common}/>}
        {tab==='settings'&&role==='customer'&&<CustomerSettings {...common} logout={logout}/>}
        {tab==='store'&&role==='seller'&&<StoreProfilePanel {...common}/>}
        {tab==='products'&&role==='seller'&&<SellerProducts {...common}/>}
        {tab==='inventory'&&role==='seller'&&<InventoryPanel {...common}/>}
        {tab==='orders'&&role==='seller'&&<SellerOrders {...common}/>}
        {tab==='analytics'&&role==='seller'&&<AnalyticsPanel {...common}/>}
        {tab==='reviews'&&role==='seller'&&<ReviewsPanel {...common}/>}
        {tab==='settings'&&role==='seller'&&<SellerSettings {...common}/>}
        {tab==='customers'&&role==='admin'&&<CustomersPanel {...common}/>}
        {tab==='sellers'&&role==='admin'&&<SellersPanel {...common}/>}
        {tab==='approvals'&&role==='admin'&&<ApprovalsPanel {...common}/>}
        {tab==='moderation'&&role==='admin'&&<ModerationPanel {...common}/>}
        {tab==='categories'&&role==='admin'&&<CategoriesPanel {...common}/>}
        {tab==='orders'&&role==='admin'&&<AdminOrders {...common}/>}
        {tab==='commission'&&role==='admin'&&<CommissionPanel {...common}/>}
        {tab==='reports'&&role==='admin'&&<ReportsPanel {...common}/>}
        {tab==='settings'&&role==='admin'&&<PlatformSettings {...common}/>}
      </div>
    </main>
    {notice&&<div className={`ec-dash-toast ${notice.type==='error'?'error':''}`}><Check size={14}/>{notice.message}</div>}
  </div>;
}

function Stat({icon:Icon,label,value,note}){
  return <article className="ec-stat"><span><Icon size={17}/></span><div><small>{label}</small><b>{value}</b><p>{note}</p></div></article>;
}
function Panel({title,note,action,children}){
  return <section className="ec-panel"><div className="ec-panel-head"><div><h2>{title}</h2>{note&&<p>{note}</p>}</div>{action}</div>{children}</section>;
}
function Empty({title,text}){return <div className="ec-empty-panel"><b>{title}</b>{text}</div>}

function AdminOverview({model,orders,roleTab}){
  const pending = model.sellerApprovals.length;
  const hidden = model.products.filter(product => product.active === false).length;
  const revenue = orders.reduce((sum,order) => sum + (order.total || 0), 0);
  return <>
    <div className="ec-stat-grid">
      <Stat icon={Store} label="Sellers" value={model.sellers.length} note="Across the marketplace"/>
      <Stat icon={CheckCircle2} label="Approvals" value={pending} note="Waiting for review"/>
      <Stat icon={ShoppingBag} label="Listings" value={model.products.length} note={`${hidden} hidden`}/>
      <Stat icon={CreditCard} label="Platform revenue" value={inr(revenue)} note="Demo order value"/>
    </div>
    <div className="ec-two-col">
      <Panel title="Platform health" note="Catalogue and order health at a glance" action={<button onClick={() => roleTab('reports')}>View reports</button>}>
        <div className="ec-order-card"><div><b>Active listings</b><small>Visible to every shopper</small></div><b>{model.products.length - hidden}</b></div>
        <div className="ec-order-card"><div><b>Hidden listings</b><small>Removed by moderation</small></div><b>{hidden}</b></div>
        <div className="ec-order-card"><div><b>Demo orders</b><small>Monitored across all stores</small></div><b>{orders.length}</b></div>
      </Panel>
      <Panel title="Seller approvals" note="New store applications" action={<button onClick={() => roleTab('approvals')}>Review queue</button>}>
        {pending ? model.sellerApprovals.slice(0,3).map(application => <div className="ec-order-card" key={application.id}>
          <div><b>{application.name}</b><small>{application.category} · Applied {formatDate(application.date)}</small></div>
          <span className="ec-status pending">Pending</span>
        </div>) : <Empty title="Queue clear" text="No applications are waiting."/>}
      </Panel>
    </div>
    <Panel title="Recent marketplace orders" note="Platform-wide demo activity" action={<button onClick={() => roleTab('orders')}>Monitor orders</button>}>
      {orders.length ? orders.slice(0,5).map(order => <div className="ec-order-card" key={order.id}>
        <div><b>{order.id}</b><small>{order.name || 'Guest customer'} · {order.shippingMethod || 'Standard'} delivery</small></div>
        <b>{inr(order.total)}</b><span className="ec-status live">{order.status}</span>
      </div>) : <Empty title="No orders yet" text="Demo orders will appear here."/>}
    </Panel>
  </>;
}

function CustomerOverview({model,orders,roleTab}){
  const recent=orders[0];
  return <>
    <div className="ec-stat-grid"><Stat icon={ShoppingBag} label="Orders" value={orders.length} note="Demo purchases"/><Stat icon={Heart} label="Wishlist" value={model.wishlist.length} note="Saved pieces"/><Stat icon={Package} label="In cart" value={model.cart.length} note="Ready for checkout"/><Stat icon={CreditCard} label="Order value" value={inr(orders.reduce((s,o)=>s+(o.total||0),0))} note="Lifetime demo total"/></div>
    <div className="ec-two-col">
      <Panel title="Recent purchases" note="Your latest demo order and its current stage" action={<button onClick={()=>roleTab('orders')}>View all orders</button>}>
        {recent?<><div className="ec-order-card"><div><b>{recent.id}</b><small>{formatDate(recent.date)} · {recent.items.length} items</small></div><b>{inr(recent.total)}</b><span className="ec-status live">{recent.status}</span></div><Timeline order={recent}/></>:<Empty title="No orders yet" text="Place a demo order to see it here."/>}
      </Panel>
      <Panel title="Wishlist preview" action={<button onClick={()=>roleTab('wishlist')}>Open wishlist</button>}>
        {model.wishlist.length?model.wishlist.map(id=>model.products.find(p=>p.id===id)).filter(Boolean).map(p=><div className="ec-order-card" key={p.id}><div><b>{p.name}</b><small>{p.brand}</small></div><b>{inr(p.price)}</b></div>):<Empty title="Nothing saved" text="Pieces you love will appear here."/>}
      </Panel>
    </div>
  </>;
}
function CustomerOrders({orders}){
  return <Panel title="Order history" note="Every demo order is stored with this project">
    {orders.length?orders.map(order=><article className="ec-order-card" key={order.id}><div><b>{order.id}</b><small>{formatDate(order.date)} · {order.shippingMethod||'Standard'} delivery</small></div><b>{inr(order.total)}</b><span className="ec-status live">{order.status}</span></article>):<Empty title="No orders yet" text="Your demo orders will appear here."/>}
  </Panel>;
}
function Timeline({order}){
  const steps=order?.timeline?.length?order.timeline:[{label:'Order placed',done:true,date:order?.date},{label:'Preparing',done:false},{label:'Out for delivery',done:false},{label:'Delivered',done:false}];
  return <div className="ec-timeline">{steps.map((s,i)=><div key={i} className={s.done?'done':''}><i/><div><b>{s.label}</b><small>{s.date?formatDate(s.date):'Pending'}</small></div></div>)}</div>;
}
function TrackingPanel({orders}){
  const order=orders[0];
  return <Panel title="Order tracking" note="Live stages from your most recent demo order">
    {order?<><div className="ec-order-card"><div><b>{order.id}</b><small>{order.items.length} items · {order.address}</small></div><b>{inr(order.total)}</b></div><Timeline order={order}/></>:<Empty title="Nothing to track" text="Place a demo order to see its delivery timeline."/>}
  </Panel>;
}
function CustomerWishlist({model,mutate}){
  const items=model.wishlist.map(id=>model.products.find(p=>p.id===id)).filter(Boolean);
  return <Panel title="Wishlist" note="Move saved pieces into your cart when you are ready">
    {items.length?items.map(p=><div className="ec-order-card" key={p.id}><div className="ec-product-mini"><img src={p.image} alt=""/><div><b>{p.name}</b><small>{p.brand}</small></div></div><b>{inr(p.price)}</b><button className="ec-mini-btn" onClick={()=>mutate(d=>({...d,cart:[...(d.cart||[]),{id:p.id,name:p.name,price:p.price,image:p.image,qty:1,seller:p.seller}]}),'Moved to cart','Moved to cart')}>Move to cart</button></div>):<Empty title="Empty wishlist" text="Save products from the public site to see them here."/>}
  </Panel>;
}
function AddressesPanel({model,mutate,draft,setDraft}){
  return <Panel title="Saved addresses" note="Used to speed up demo checkout" action={<button onClick={()=>{setDraft({label:'New address',line:'',city:'',pincode:''})}}><Plus size={12}/> Add address</button>}>
    <div className="ec-three-col">{model.addresses.map(a=><div className="ec-customer-card" key={a.id}><small>{a.label}</small><h3>{a.name||'Recipient not set'}</h3><p>{[a.line,a.city,a.pincode].filter(Boolean).join(', ')||'No address details yet.'}</p><button className="ec-mini-btn" onClick={()=>mutate(d=>({...d,addresses:d.addresses.filter(x=>x.id!==a.id)}),'Address removed','Address removed')}>Remove</button></div>)}</div>
    <form className="ec-dash-form" style={{marginTop:20}} onSubmit={e=>{e.preventDefault();if(!draft.line)return;mutate(d=>({...d,addresses:[...(d.addresses||[]),{id:uid('address'),label:draft.label||'Address',name:draft.name||'',line:draft.line,city:draft.city||'',pincode:draft.pincode||''}]}),'Address saved','Address saved');setDraft({})}}>
      <label>Label<input value={draft.label||''} onChange={e=>setDraft({...draft,label:e.target.value})}/></label>
      <label>Street<input value={draft.line||''} onChange={e=>setDraft({...draft,line:e.target.value})}/></label>
      <label>City<input value={draft.city||''} onChange={e=>setDraft({...draft,city:e.target.value})}/></label>
      <label>PIN code<input value={draft.pincode||''} onChange={e=>setDraft({...draft,pincode:e.target.value})}/></label>
      <button type="submit">Save address</button>
    </form>
  </Panel>;
}
function ProfilePanel({model,mutate,draft,setDraft}){
  const profile=model.profile||{name:'',email:'',phone:''};
  return <Panel title="Personal information" note="Stored with the project in this demo"><form className="ec-dash-form" onSubmit={e=>{e.preventDefault();mutate(d=>({...d,profile:{...profile,...draft}}),'Profile updated','Profile saved')}}>
    <label>Full name<input value={draft.name??profile.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
    <label>Email<input type="email" value={draft.email??profile.email} onChange={e=>setDraft({...draft,email:e.target.value})}/></label>
    <label>Phone<input value={draft.phone??profile.phone} onChange={e=>setDraft({...draft,phone:e.target.value})}/></label>
    <button type="submit">Save profile</button>
  </form></Panel>;
}
function NotificationsPanel({model,mutate}){
  return <Panel title="Notifications" note="Demo messages about your account" action={<button onClick={()=>mutate(d=>({...d,notifications:(d.notifications||[]).map(n=>({...n,read:true}))}),'Notifications read','All marked as read')}>Mark all read</button>}>
    {model.notifications.map(n=><div className="ec-order-card" key={n.id}><div><b>{n.title}</b><small>{n.body} · {formatDate(n.date)}</small></div><span className={n.read?'ec-status':'ec-status pending'}>{n.read?'Read':'New'}</span></div>)}
  </Panel>;
}
function CustomerSettings({logout}){
  return <Panel title="Account settings" note="Security is handled by the existing Longitapp auth layer"><div className="ec-dash-form"><button onClick={logout}>Logout</button></div></Panel>;
}

function SellerOverview({model,orders,ownProducts,roleTab}){
  const sellerOrders=orders.filter(o=>(o.items||[]).some(i=>ownProducts.some(p=>p.id===i.id)));
  const revenue=sellerOrders.reduce((s,o)=>s+(o.total||0),0);
  const bars=[38,52,44,68,61,80,74].map((height,i)=>({month:['M','T','W','T','F','S','S'][i],height}));
  return <>
    <div className="ec-stat-grid"><Stat icon={Store} label="Store products" value={ownProducts.length} note="Live listings"/><Stat icon={Package} label="Low stock" value={ownProducts.filter(p=>p.stock<25).length} note="Needs attention"/><Stat icon={ClipboardList} label="Store orders" value={sellerOrders.length} note="Across all listings"/><Stat icon={CreditCard} label="Revenue" value={inr(revenue)} note="Demo order value"/></div>
    <div className="ec-two-col">
      <Panel title="Sales performance" note="Weekly demo order trend" action={<button onClick={()=>roleTab('analytics')}>Full analytics</button>}>
        <div className="ec-chart">{bars.map((bar,i)=><div key={i}><i style={{height:`${bar.height}%`}}/><small>{bar.month}</small></div>)}</div>
      </Panel>
      <Panel title="Inventory watch" action={<button onClick={()=>roleTab('inventory')}>Manage inventory</button>}>
        {ownProducts.slice(0,5).map(p=><div className="ec-order-card" key={p.id}><div className="ec-product-mini"><img src={p.image} alt=""/><div><b>{p.name}</b><small>{p.category}</small></div></div><span className={p.stock<25?'ec-status pending':'ec-status live'}>{p.stock} in stock</span></div>)}
      </Panel>
    </div>
  </>;
}
function StoreProfilePanel({model,mutate,draft,setDraft}){
  const profile=model.storeProfile||{};
  return <Panel title="Store profile" note="Shown on your public seller cards"><form className="ec-dash-form" onSubmit={e=>{e.preventDefault();mutate(d=>({...d,storeProfile:{...profile,...draft}}),'Store profile updated','Store profile saved')}}>
    <label>Store name<input value={draft.name??(profile.name||'')} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
    <label>Tagline<input value={draft.tagline??(profile.tagline||'')} onChange={e=>setDraft({...draft,tagline:e.target.value})}/></label>
    <label>Description<textarea rows="3" value={draft.description??(profile.description||'')} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
    <button type="submit">Save store profile</button>
  </form></Panel>;
}
function SellerProducts({products,mutate,draft,setDraft,editing,setEditing,search,setSearch}){
  const storeName=products[0]?.seller||'Atelier Studio';
  return <Panel title="Product management" note="You can only manage products in your own store" action={<button onClick={()=>{setEditing(null);setDraft({name:'',price:'',category:'Essentials',stock:10})}}><Plus size={12}/> Add product</button>}>
    <div className="ec-filter-bar" style={{marginBottom:16}}><input aria-label="Search your products" placeholder="Search your products" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    <form className="ec-dash-form" style={{marginBottom:20}} onSubmit={e=>{e.preventDefault();if(!draft.name||!draft.price)return;const record={id:editing||uid('product'),name:draft.name,price:Number(String(draft.price).replace(/[^\d.]/g,''))||0,category:draft.category||'Essentials',stock:Number(draft.stock)||10,brand:storeName,seller:storeName,image:editing?products.find(p=>p.id===editing)?.image:img('photo-1441986300917-64674bd600d8',900),active:true,description:draft.description||'',rating:4.6,reviews:0,colors:['Sand'],sizes:[],specs:[]};mutate(d=>({...d,products:editing?(d.products||[]).map(p=>p.id===editing?record:p):[record,...(d.products||[])]}),editing?'Product updated':'Product added',editing?'Product updated':'Product added');setDraft({});setEditing(null)}}>
      <label>Name<input value={draft.name||''} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
      <label>Price<input value={draft.price||''} onChange={e=>setDraft({...draft,price:e.target.value})}/></label>
      <label>Category<input value={draft.category||''} onChange={e=>setDraft({...draft,category:e.target.value})}/></label>
      <label>Stock<input type="number" value={draft.stock??10} onChange={e=>setDraft({...draft,stock:e.target.value})}/></label>
      <button type="submit">{editing?'Save changes':'Add product'}</button>
      {editing&&<button type="button" className="ec-mini-btn" onClick={()=>{setEditing(null);setDraft({})}}>Cancel</button>}
    </form>
    <table className="ec-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Actions</th></tr></thead><tbody>
      {(search?products.filter(p=>`${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase())):products).map(p=><tr key={p.id}><td><div className="ec-product-mini"><img src={p.image} alt=""/><div><b>{p.name}</b><small>{p.brand}</small></div></div></td><td>{p.category}</td><td>{inr(p.price)}</td><td><div className="ec-table-actions"><button onClick={()=>{setEditing(p.id);setDraft({name:p.name,price:String(p.price),category:p.category,stock:p.stock,description:p.description})}}>Edit</button><button onClick={()=>mutate(d=>({...d,products:d.products.filter(x=>x.id!==p.id)}),'Product deleted','Product deleted')}>Delete</button></div></td></tr>)}
    </tbody></table>
  </Panel>;
}
function InventoryPanel({products,mutate}){
  return <Panel title="Inventory & stock" note="Adjust stock without leaving the dashboard"><table className="ec-table"><thead><tr><th>Product</th><th>Stock</th><th>Status</th><th>Quick adjust</th></tr></thead><tbody>
    {products.map(p=><tr key={p.id}><td><div className="ec-product-mini"><img src={p.image} alt=""/><b>{p.name}</b></div></td><td>{p.stock}</td><td><span className={p.stock<25?'ec-status pending':'ec-status live'}>{p.stock<25?'Low':'Healthy'}</span></td><td><div className="ec-table-actions"><button onClick={()=>mutate(d=>({...d,products:d.products.map(x=>x.id===p.id?{...x,stock:x.stock+10}:x)}),'Stock updated','Stock increased')}>+10</button><button onClick={()=>mutate(d=>({...d,products:d.products.map(x=>x.id===p.id?{...x,stock:Math.max(0,x.stock-10)}:x)}),'Stock updated','Stock reduced')}>−10</button></div></td></tr>)}
  </tbody></table></Panel>;
}
function SellerOrders({orders,products,mutate}){
  const statuses=['Placed','Preparing','Shipped','Delivered'];
  const mine=orders.filter(o=>(o.items||[]).some(i=>products.some(p=>p.id===i.id)));
  return <Panel title="Store orders" note="Update stages for orders containing your products">
    {mine.length?<table className="ec-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>{mine.map(o=><tr key={o.id}><td><b>{o.id}</b><small>{formatDate(o.date)}</small></td><td>{o.name}</td><td>{inr(o.total)}</td><td><select aria-label={`Status for ${o.id}`} value={o.status} onChange={e=>mutate(d=>({...d,orders:d.orders.map(x=>x.id===o.id?{...x,status:e.target.value}:x)}),'Order status updated','Order status updated')}>{statuses.map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table>:<Empty title="No store orders" text="Demo orders containing your products will appear here."/>}
  </Panel>;
}
function AnalyticsPanel({orders,products}){
  const revenue=orders.reduce((s,o)=>s+(o.total||0),0);
  const bars=[32,48,40,66,58,84,72].map((height,i)=>({height,month:['M','T','W','T','F','S','S'][i]}));
  return <><div className="ec-stat-grid"><Stat icon={CreditCard} label="Gross revenue" value={inr(revenue)} note="Demo orders"/><Stat icon={ShoppingBag} label="Units sold" value={orders.reduce((s,o)=>s+o.items.reduce((n,i)=>n+(i.qty||0),0),0)} note="Across all products"/><Stat icon={Store} label="Catalogue" value={products.length} note="Your listings"/><Stat icon={Activity} label="Avg. order" value={inr(orders.length?Math.round(revenue/orders.length):0)} note="Order value"/></div>
  <Panel title="Sales analytics" note="Revenue trend"><div className="ec-chart">{bars.map((b,i)=><div key={i}><i style={{height:`${b.height}%`}}/><small>{b.month}</small></div>)}</div></Panel></>;
}
function ReviewsPanel({model,mutate,products}){
  const ids=new Set(products.map(p=>p.id));
  return <Panel title="Customer reviews" note="Reply to reviews on your products">
    {model.reviews.filter(r=>ids.has(r.productId)).map(r=><div className="ec-order-card" key={r.id}><div><b>{r.name} · {r.rating}★</b><small>{r.body}</small></div><button className="ec-mini-btn" onClick={()=>mutate(d=>({...d,reviews:d.reviews.map(x=>x.id===r.id?{...x,reply:'Thanks for the kind words — we appreciate it.'}:x)}),'Reply added','Reply saved')}>{r.reply?'Edit reply':'Reply'}</button></div>)}
  </Panel>;
}
function SellerSettings({model,mutate}){
  return <Panel title="Store settings" note="Control how your storefront appears in the marketplace"><label className="ec-dash-form"><span>Accept demo orders</span><input type="checkbox" checked={model.storeSettings?.acceptOrders!==false} onChange={e=>mutate(d=>({...d,storeSettings:{...(d.storeSettings||{}),acceptOrders:e.target.checked}}),'Store settings updated','Store settings saved')}/></label></Panel>;
}

function CustomersPanel({model}){
  const customers=[...new Map(model.orders.map(o=>[o.email,{email:o.email,name:o.name,orders:model.orders.filter(x=>x.email===o.email).length,spend:model.orders.filter(x=>x.email===o.email).reduce((s,x)=>s+(x.total||0),0)}])).values()];
  return <Panel title="Customer management" note="Only platform staff can see this list">
    {customers.length?<table className="ec-table"><thead><tr><th>Customer</th><th>Orders</th><th>Spend</th></tr></thead><tbody>{customers.map(c=><tr key={c.email}><td><b>{c.name||'Customer'}</b><small>{c.email}</small></td><td>{c.orders}</td><td>{inr(c.spend)}</td></tr>)}</tbody></table>:<Empty title="No customers yet" text="Demo orders will create customer records here."/>}
  </Panel>;
}
function SellersPanel({model,mutate}){
  return <Panel title="Seller management" note="Marketplace-wide seller oversight">
    <table className="ec-table"><thead><tr><th>Store</th><th>Category</th><th>Products</th><th>Status</th></tr></thead><tbody>{model.sellers.map(s=><tr key={s.id}><td><b>{s.name}</b><small>{s.description}</small></td><td>{s.tag}</td><td>{model.products.filter(p=>p.seller===s.name||p.brand===s.name).length}</td><td><button className="ec-mini-btn" onClick={()=>mutate(d=>({...d,sellers:d.sellers.map(x=>x.id===s.id?{...x,active:x.active===false}:x)}),'Seller updated','Seller status toggled')}>{s.active===false?'Activate':'Suspend'}</button></td></tr>)}</tbody></table>
  </Panel>;
}
function ApprovalsPanel({model,mutate}){
  return <Panel title="Seller approvals" note="Review and approve new seller applications">
    {model.sellerApprovals.length?<table className="ec-table"><thead><tr><th>Applicant</th><th>Category</th><th>Applied</th><th>Decision</th></tr></thead><tbody>{model.sellerApprovals.map(a=><tr key={a.id}><td><b>{a.name}</b></td><td>{a.category}</td><td>{formatDate(a.date)}</td><td><div className="ec-table-actions"><button onClick={()=>mutate(d=>({...d,sellerApprovals:d.sellerApprovals.filter(x=>x.id!==a.id),sellers:[...(d.sellers||[]),{id:uid('seller'),name:a.name,tag:a.category,rating:4.7,image:'photo-1441986300917-64674bd600d8',description:'Newly approved marketplace seller.'}]}),'Seller approved','Seller approved')}>Approve</button><button onClick={()=>mutate(d=>({...d,sellerApprovals:d.sellerApprovals.filter(x=>x.id!==a.id)}),'Seller rejected','Application rejected')}>Reject</button></div></td></tr>)}</tbody></table>:<Empty title="Queue clear" text="No pending seller applications."/>}
  </Panel>;
}
function ModerationPanel({model,mutate}){
  return <Panel title="Product moderation" note="Hide or restore listings across all stores"><table className="ec-table"><thead><tr><th>Product</th><th>Seller</th><th>Status</th><th>Action</th></tr></thead><tbody>{model.products.map(p=><tr key={p.id}><td><div className="ec-product-mini"><img src={p.image} alt=""/><b>{p.name}</b></div></td><td>{p.seller}</td><td><span className={p.active===false?'ec-status hidden':'ec-status live'}>{p.active===false?'Hidden':'Live'}</span></td><td><button className="ec-mini-btn" onClick={()=>mutate(d=>({...d,products:d.products.map(x=>x.id===p.id?{...x,active:x.active===false}:x)}),'Moderation updated',p.active===false?'Product restored':'Product hidden')}>{p.active===false?'Restore':'Hide'}</button></td></tr>)}</tbody></table></Panel>;
}
function CategoriesPanel({model,mutate,draft,setDraft}){
  return <Panel title="Category management" note="Categories used by discovery filters">
    <div className="ec-studio-actions" style={{marginBottom:16}}>{model.categories.map(c=><span className="ec-badge" key={c}>{c}</span>)}</div>
    <form className="ec-dash-form" onSubmit={e=>{e.preventDefault();if(!draft.category)return;mutate(d=>({...d,categories:[...(d.categories||[]),draft.category]}),'Category added','Category added');setDraft({})}}><label>New category<input value={draft.category||''} onChange={e=>setDraft({...draft,category:e.target.value})}/></label><button type="submit">Add category</button></form>
  </Panel>;
}
function AdminOrders({orders,mutate}){
  return <Panel title="Order monitoring" note="Platform-wide order health"><table className="ec-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><b>{o.id}</b><small>{formatDate(o.date)}</small></td><td>{o.name}</td><td>{inr(o.total)}</td><td><span className="ec-status live">{o.status}</span></td></tr>)}</tbody></table>{!orders.length&&<Empty title="No orders" text="Demo orders will be monitored here."/>}</Panel>;
}
function CommissionPanel({model,mutate}){
  const revenue=model.orders.reduce((s,o)=>s+(o.total||0),0);
  return <><div className="ec-stat-grid"><Stat icon={CreditCard} label="Commission rate" value={`${model.commissionRate||0}%`} note="Platform fee"/><Stat icon={BarChart3} label="Est. commission" value={inr(Math.round(revenue*(model.commissionRate||0)/100))} note="On demo orders"/></div><Panel title="Commission management"><form className="ec-dash-form" onSubmit={e=>{e.preventDefault();mutate(d=>({...d,commissionRate:Number(draft.rate)||0}),'Commission updated','Commission rate saved')}}><label>Rate (%)<input type="number" min="0" max="100" value={draft.rate??(model.commissionRate||0)} onChange={e=>setDraft({...draft,rate:e.target.value})}/></label><button type="submit">Save rate</button></form></Panel></>;
}
function ReportsPanel({model}){
  const exportReport=()=>{
    try{
      const payload=JSON.stringify({products:model.products.length,orders:model.orders.length,sellers:model.sellers.length,revenue:model.orders.reduce((s,o)=>s+(o.total||0),0)},null,2);
      const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='marketplace-report.json';link.click();URL.revokeObjectURL(url);
    }catch{}
  };
  return <Panel title="Reports" note="Download a snapshot of demo marketplace metrics" action={<button onClick={exportReport}>Export JSON</button>}><div className="ec-three-col"><div className="ec-customer-card"><small>PRODUCTS</small><h3>{model.products.length}</h3></div><div className="ec-customer-card"><small>ORDERS</small><h3>{model.orders.length}</h3></div><div className="ec-customer-card"><small>REVENUE</small><h3>{inr(model.orders.reduce((s,o)=>s+(o.total||0),0))}</h3></div></div></Panel>;
}
function PlatformSettings({model,mutate}){
  const [maintenance,setMaintenance] = React.useState(Boolean(model.platformSettings?.maintenance));
  return <Panel title="Platform settings" note="Settings are stored with this project"><form className="ec-dash-form" onSubmit={e=>{e.preventDefault();mutate(d=>({...d,platformSettings:{...(d.platformSettings||{}),maintenance}}),'Platform settings updated','Platform settings saved')}}><label><span>Maintenance mode</span><input type="checkbox" name="maintenance" checked={maintenance} onChange={e=>setMaintenance(e.target.checked)}/></label><button type="submit">Save settings</button></form></Panel>;
}
