import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BadgeCheck, Check, ChevronLeft, ChevronRight,
  Clock3, CreditCard, Heart, LayoutGrid, List, Lock, MapPin, Menu, Minus, Moon, Package,
  Plus, Search, ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles, Star,
  Store, Sun, Trash2, Truck, UserRound, X, ZoomIn
} from 'lucide-react';
import { ConfirmDialog, Field, Modal, Select, TextArea, TextInput } from '../ui.jsx';
import { DEFAULT_CONFIG, formatDate, img, uid } from '../data.js';
import { imageTransform, objectPosition } from '../image.js';
import {
  cartTotals, ensureCommerceConfig, filteredProducts, inr, makeOrder,
  money, normalizeCommerceData
} from './ecommerceData.js';

function FormRow({label,children}){ return <label className="ec-form-row"><span>{label}</span>{children}</label>; }
function Stars({value=0,count}){ return <span className="ec-stars" aria-label={`${value} out of 5 stars`}><Star size={12} fill="currentColor"/>{value.toFixed(1)}{count!=null&&<em>({count})</em>}</span>; }

const MARKETPLACE_HERO = `${import.meta.env.BASE_URL}commerce/marketplace-hero.jpg`;

function ProductCard({product,cfg,showPrices,onView,onWish,wished,shelf=false}){
  const style = cfg?.commerce?.productCardStyle || 'boutique';
  return <article className={`${shelf?'ec-shelf-card':'product-card'} ec-card ec-card-${style}`} data-product={product.id}>
    <div className="ec-card-media">
      <button className="ec-card-image" aria-label={`${shelf?'Explore':'View'} ${product.name}`} onClick={()=>onView(product.id)}>
        <img src={product.image} alt="" loading="lazy" decoding="async" sizes="(max-width: 640px) 50vw, 25vw"/>
        <span>Quick view</span>
      </button>
      {product.badge&&<span className="ec-badge">{product.badge}</span>}
      <button className="ec-card-wish" aria-label={wished?`Remove ${product.name} from wishlist`:`Save ${product.name} to wishlist`} aria-pressed={wished} onClick={()=>onWish(product.id)}><Heart size={17} fill={wished?'currentColor':'none'}/></button>
    </div>
    <div className="ec-card-body">
      <div className="ec-card-meta"><span>{product.brand}</span><Stars value={product.rating} count={product.reviews}/></div>
      <h3>{product.name}</h3>
      {showPrices&&<div className="ec-card-price"><b>{inr(product.price)}</b>{product.compareAt&&<s>{inr(product.compareAt)}</s>}</div>}
    </div>
  </article>;
}

function ProductRow({product,showPrices,onView,onWish,wished}){
  return <article className="ec-row-product">
    <img src={product.image} alt={product.name} loading="lazy" decoding="async"/>
    <div><span>{product.brand} · {product.category}</span><h3>{product.name}</h3><p>{product.description}</p><Stars value={product.rating} count={product.reviews}/></div>
    <div className="ec-row-actions">{showPrices&&<b>{inr(product.price)}</b>}<button onClick={()=>onView(product.id)}>View item</button><button aria-label={wished?`Remove ${product.name} from wishlist`:`Save ${product.name} to wishlist`} onClick={()=>onWish(product.id)}><Heart size={15} fill={wished?'currentColor':'none'}/></button></div>
  </article>;
}

function Qty({value,onChange,small}){
  return <div className={`ec-qty ${small?'small':''}`}><button aria-label="Decrease quantity" onClick={()=>onChange(Math.max(1,value-1))}><Minus size={13}/></button><span>{value}</span><button aria-label="Increase quantity" onClick={()=>onChange(value+1)}><Plus size={13}/></button></div>;
}

function OrderTimeline({order}){
  const timeline = Array.isArray(order?.timeline)&&order.timeline.length ? order.timeline : [
    {label:'Order placed',done:true,date:order?.date},{label:'Preparing your order',done:false},{label:'Out for delivery',done:false},{label:'Delivered',done:false}
  ];
  return <div className="ec-timeline">{timeline.map((step,i)=><div key={i} className={step.done?'done':''}><i/><div><b>{step.label}</b><small>{step.date?formatDate(step.date):'Pending'}</small></div></div>)}</div>;
}

function ManageModal({products,onClose,onUpdate,onToast,onAskConfirm}){
  const [draft,setDraft] = useState({name:'',price:'',category:'',description:''});
  const [editing,setEditing] = useState(null);
  const set = (key,value)=>setDraft(current=>({...current,[key]:value}));
  const add = ()=>{
    if(!draft.name.trim()||!draft.price.trim()){ onToast('Add a name and price.','error'); return; }
    const record = {
      ...draft,id:editing||uid('item'),price:money(draft.price),image:img('photo-1441986300917-64674bd600d8',700),
      gallery:[],brand:'Atelier Studio',seller:'Atelier Studio',stock:10,active:true,rating:4.6,reviews:0,colors:['Sand'],sizes:[],specs:[]
    };
    onUpdate(d=>({...d,products:editing?(d.products||[]).map(p=>p.id===editing?{...p,...record}:p):[record,...(d.products||[])]}),editing?'Item updated':'Item added');
    setDraft({name:'',price:'',category:'',description:''});setEditing(null);onToast(editing?'Item updated':'Item added');
  };
  return <Modal title="E-commerce management" subtitle="Add, edit or remove listings in this demo" onClose={onClose} width={720} footer={<button className="btn btn-light" onClick={onClose}>Done</button>}>
    <div className="lt-manage-form ec-manage-form">
      <FormRow label="Name"><TextInput value={draft.name} onChange={v=>set('name',v)}/></FormRow>
      <FormRow label="Price / detail"><TextInput value={draft.price} onChange={v=>set('price',v)}/></FormRow>
      <FormRow label="Category"><TextInput value={draft.category} onChange={v=>set('category',v)}/></FormRow>
      <FormRow label="Description"><TextInput value={draft.description} onChange={v=>set('description',v)}/></FormRow>
      <button className="btn btn-primary" onClick={add}>{editing?'Save changes':'Add item'}</button>
      {editing&&<button className="btn btn-light" onClick={()=>{setEditing(null);setDraft({name:'',price:'',category:'',description:''})}}>Cancel edit</button>}
    </div>
    <div className="lt-record-list">{products.map(p=><div className="lt-record" key={p.id}>
      <div><b>{p.name}</b><span>{p.category||'Essentials'}</span></div><div><b>{inr(p.price)}</b><span>{p.stock??0} in stock</span></div>
      <div className="lt-inline-actions"><button onClick={()=>{setEditing(p.id);setDraft({name:p.name,price:String(p.price),category:p.category||'',description:p.description||''})}}>Edit</button><button onClick={()=>onAskConfirm({title:'Remove item?',message:`Remove ${p.name} from this project?`,action:()=>onUpdate(d=>({...d,products:(d.products||[]).filter(x=>x.id!==p.id)}),'Item removed')})}>Remove</button></div>
    </div>)}</div>
  </Modal>;
}

function ContactModal({onClose,onSubmit}){
  const [form,setForm] = useState({name:'',email:'',message:''});
  const set = (key,value)=>setForm(current=>({...current,[key]:value}));
  return <Modal title="Contact this business" subtitle="We usually reply within one working day." onClose={onClose} footer={<button className="btn btn-light" onClick={onClose}>Close</button>}>
    <div className="ec-form-stack">
      <FormRow label="Name"><TextInput value={form.name} onChange={v=>set('name',v)}/></FormRow>
      <FormRow label="Email"><TextInput type="email" value={form.email} onChange={v=>set('email',v)}/></FormRow>
      <FormRow label="Message"><TextArea value={form.message} onChange={v=>set('message',v)} placeholder="Please send more details."/></FormRow>
      <button className="btn btn-primary" onClick={()=>onSubmit(form)}>Send message</button>
    </div>
  </Modal>;
}

export default function EcommerceSite({niche,project,cfg,data,dark,setDark,embedded=false,device='desktop',onToast,onUpdateData,onUpdateConfig,previewRoute}){
  const config = useMemo(()=>ensureCommerceConfig(cfg),[cfg]);
  const model = useMemo(()=>normalizeCommerceData(data,config),[data,config]);
  const [view,setView] = useState('home');
  const [selectedId,setSelectedId] = useState(null);
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All');
  const [filters,setFilters] = useState({brands:[],rating:0,available:false,min:'',max:''});
  const [sort,setSort] = useState('featured');
  const [layout,setLayout] = useState('grid');
  const [visible,setVisible] = useState(6);
  const [drawer,setDrawer] = useState(null);
  const [menu,setMenu] = useState(false);
  const [quickId,setQuickId] = useState(null);
  const [confirm,setConfirm] = useState(null);
  const [modal,setModal] = useState(null);
  const [notice,setNotice] = useState(null);
  const [suggest,setSuggest] = useState(false);
  const [loading,setLoading] = useState(false);
  const [slide,setSlide] = useState(0);
  const [imageIndex,setImageIndex] = useState(0);
  const [zoom,setZoom] = useState(false);
  const [quantity,setQuantity] = useState(1);
  const [variant,setVariant] = useState({color:'',size:''});
  const [coupon,setCoupon] = useState('');
  const [couponInput,setCouponInput] = useState('');
  const [checkoutForm,setCheckoutForm] = useState({name:'',email:'',phone:'',line:'',city:'',pincode:'',shipping:'Standard',payment:'Demo checkout — no real payment'});
  const [accountTab,setAccountTab] = useState('Overview');
  const [profile,setProfile] = useState({name:'',email:'',phone:''});
  const timer = useRef(null);
  const loadTimer = useRef(null);
  const suggestRef = useRef(null);

  useEffect(()=>{
    setView('home');setSelectedId(null);setQuery('');setCategory('All');setDrawer(null);setModal(null);setSlide(0);
    setFilters({brands:[],rating:0,available:false,min:'',max:''});setVisible(6);
  },[project?.id]);
  useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(loadTimer.current)},[]);
  useEffect(()=>{
    const close = event=>{ if(suggestRef.current&&!suggestRef.current.contains(event.target)) setSuggest(false); };
    document.addEventListener('mousedown',close);
    return ()=>document.removeEventListener('mousedown',close);
  },[]);

  const show = (message,type='success')=>{
    if(onToast){onToast(message,type);return;}
    clearTimeout(timer.current);setNotice({message,type});
    timer.current=setTimeout(()=>setNotice(null),2600);
  };
  const update = (updater,label)=>onUpdateData?.(updater,label);
  const mutate = (updater,label,message)=>{update(updater,label);if(message)show(message)};
  const startLoading = ()=>{
    setLoading(true);clearTimeout(loadTimer.current);
    loadTimer.current=setTimeout(()=>setLoading(false),220);
  };

  const products = model.products;
  const cart = model.cart;
  const cartCount = cart.reduce((sum,item)=>sum+(item.qty||0),0);
  const wishlist = model.wishlist;
  const totals = cartTotals(cart,config,coupon);
  const checkoutTotals = cartTotals(cart,config,coupon,checkoutForm.shipping);
  const showPrices = config.sectionSettings?.featured?.showPrices !== false;
  const sections = Array.isArray(config.sections)?config.sections:[];
  const DEFAULT_EXTRA_SECTIONS = ['ec-promos','ec-categories','ec-trending','ec-new','ec-bestsellers','ec-sellers','ec-testimonials'];
  const sectionsCustomized = config.commerce?.sectionsCustomized === true;
  const has = id=>sections.includes(id)||(!sectionsCustomized&&DEFAULT_EXTRA_SECTIONS.includes(id));
  const brandOptions = [...new Set(products.map(p=>p.brand))];
  const categoryOptions = model.categories?.length?model.categories:['All',...new Set(products.map(p=>p.category))];
  const visibleProducts = useMemo(()=>filteredProducts(products,{query,category,...filters,sort}).slice(0,visible),[products,query,category,filters,sort,visible]);
  const suggestions = useMemo(()=>query.trim()?filteredProducts(products,{query}).slice(0,5):[],[products,query]);
  const selected = products.find(p=>p.id===selectedId)||null;
  const quick = products.find(p=>p.id===quickId)||null;
  const featureTools = config.features?.showCart !== false;

  const go = (next,id)=>{
    setDrawer(null);setMenu(false);setSuggest(false);setView(next);
    if(id){setSelectedId(id);setImageIndex(0);setZoom(false);setQuantity(1);setVariant({color:'',size:''});
      mutate(d=>({...d,recent:[id,...(d.recent||[]).filter(x=>x!==id)].slice(0,8)}),'',null);
    }
    if(typeof window!=='undefined') window.scrollTo?.(0,0);
  };

  const browse = (nextCategory='All',nextSort='featured')=>{
    setCategory(nextCategory);
    setSort(nextSort);
    setQuery('');
    setVisible(6);
    setFilters({brands:[],rating:0,available:false,min:'',max:''});
    go('shop');
  };

  const askConfirm = options=>setConfirm(options);

  const toggleWish = id=>{
    const on = wishlist.includes(id);
    mutate(d=>({...d,wishlist:on?(d.wishlist||[]).filter(x=>x!==id):[id,...(d.wishlist||[])]}),on?'Removed from wishlist':'Saved to wishlist',on?'Removed from wishlist':'Saved to wishlist');
  };

  const addToCart = (product,qty=1,opts={})=>{
    if(!product) return;
    if(product.stock<=0){show('This item is currently out of stock.','error');return;}
    const color=opts.color||variant.color||product.colors?.[0]||'';
    const size=opts.size||variant.size||product.sizes?.[0]||'';
    mutate(d=>{
      const next={...d,cart:[...(d.cart||[])]};
      const key=item=>item.id===product.id&&item.color===color&&item.size===size;
      const found=next.cart.find(key);
      if(found) found.qty+=qty;
      else next.cart.push({id:product.id,name:product.name,price:money(product.price),image:product.image,qty,color,size,seller:product.seller||product.brand});
      return next;
    },`Added ${product.name} to cart`,`${product.name} added to your cart`);
  };

  const changeQty = (index,qty)=>mutate(d=>{
    const cart=[...(d.cart||[])];
    if(qty<1) cart.splice(index,1); else cart[index]={...cart[index],qty};
    return {...d,cart};
  },'Cart quantity updated');

  const removeCart = index=>mutate(d=>({...d,cart:(d.cart||[]).filter((_,i)=>i!==index)}),'Item removed from cart','Item removed from cart');

  const moveToCart = id=>{
    const product=products.find(p=>p.id===id);
    if(product){addToCart(product);mutate(d=>({...d,wishlist:(d.wishlist||[]).filter(x=>x!==id)}),'','Moved to cart');}
  };

  const placeOrder = (destination='confirmation')=>{
    if(!cart.length){show('Your cart is empty.','error');return;}
    if(!checkoutForm.name.trim()||!/@/.test(checkoutForm.email)){show('Add your name and a valid email to continue.','error');return;}
    if(destination!=='account'&&(!checkoutForm.line.trim()||!checkoutForm.city.trim())){show('Add a delivery address to continue.','error');return;}
    const order=makeOrder(cart,config,checkoutForm,coupon);
    mutate(d=>({...d,cart:[],orders:[order,...(d.orders||[])]}),'Demo order placed','Demo order placed successfully');
    setSelectedId(order.id);setCoupon('');setDrawer(null);
    if(destination==='account'){setAccountTab('Orders');setView('account');}
    else setView('confirmation');
  };

  const applyCoupon = ()=>{
    const code=couponInput.trim().toUpperCase();
    if(code===String(config.commerce.coupon||'').toUpperCase()){setCoupon(code);show('Coupon applied — 10% off your order');}
    else show('That demo coupon is not valid.','error');
  };

  const submitContact = form=>{
    if(!form.name.trim()||!/@/.test(form.email)||!form.message.trim()){show('Add your name, a valid email and a message.','error');return;}
    mutate(d=>({...d,messages:[{id:uid('msg'),...form,date:new Date().toISOString()},...(d.messages||[])]}),'Message saved','Thanks — your message has been sent');
    setModal(null);
  };

  const submitNewsletter = email=>{
    if(!/@/.test(email||'')){show('Enter a valid email address.','error');return false;}
    mutate(d=>({...d,newsletter:[{id:uid('news'),email,date:new Date().toISOString()},...(d.newsletter||[])]}),'Newsletter signup','You’re on the list');
    return true;
  };

  const slideCount = config.heroSlides?.length || 1;
  const slideIndex = Math.min(slide,slideCount-1);
  const heroSlide = config.heroSlides?.[slideIndex];
  const heroImage = heroSlide?.image || config.heroImage || MARKETPLACE_HERO;
  const heroPosition = heroSlide?.image ? heroSlide.position : config.heroPosition;
  const heroHeadline = (heroSlide?.headline !== niche?.hero && heroSlide?.headline) || config.headline;
  const heroSubhead = (heroSlide?.subhead !== niche?.sub && heroSlide?.subhead) || config.subhead;
  const cycleSlide = delta=>setSlide((slideIndex+delta+slideCount)%slideCount);
  const shoppingLinks = [
    {label:'Shop',action:()=>browse(),active:view==='shop'&&sort!=='newest'&&sort!=='popularity'},
    {label:'New arrivals',action:()=>browse('All','newest'),active:view==='shop'&&sort==='newest'},
    {label:'Best sellers',action:()=>browse('All','popularity'),active:view==='shop'&&sort==='popularity'},
    {label:'Stores',action:()=>go('sellers'),active:view==='sellers'},
  ];

  const header = <header className="ec-header">
    <div className="ec-header-inner">
      <button className="ec-menu-btn" aria-label="Open shopping menu" onClick={()=>setMenu(true)}><Menu size={19}/></button>
      <button className="ec-logo" onClick={()=>go('home')} aria-label={`${config.brand} home`}>
        {config.logo?<img src={config.logo} alt={`${config.brand} logo`}/>:<span className="ec-logo-mark"><ShoppingBag size={17}/></span>}
        <b>{config.brand}</b>
      </button>
      <div className="ec-header-search" ref={suggestRef}>
        <Search size={18}/>
        <input aria-label="Search products" placeholder="Search products, brands and stores" value={query}
          onChange={e=>{setQuery(e.target.value);setVisible(6);setSuggest(true);startLoading();if(view!=='shop')setView('shop')}}
          onFocus={()=>setSuggest(true)} onKeyDown={e=>{
            if(e.key==='Enter')go('shop');
            if(e.key==='Escape')setSuggest(false);
          }}/>
        {suggest&&config.commerce.showSuggestions&&suggestions.length>0&&<div className="ec-suggest">
          <small>SUGGESTIONS</small>
          {suggestions.map(p=><button key={p.id} onClick={()=>{setSuggest(false);go('product',p.id)}}><img src={p.image} alt=""/><span>{p.name}<em>{p.brand}</em></span><b>{showPrices?inr(p.price):''}</b></button>)}
        </div>}
      </div>
      <div className="ec-header-actions">
        <button aria-label="Toggle website theme" title="Toggle website theme" onClick={()=>setDark?.(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}</button>
        <button aria-label={`Open wishlist, ${wishlist.length} saved`} onClick={()=>go('wishlist')}><Heart size={17}/>{wishlist.length>0&&<i>{wishlist.length}</i>}</button>
        {featureTools&&<><button aria-label="Open cart" className="ec-cart-button" onClick={()=>setDrawer('cart')}><ShoppingBag size={18}/><span>Cart</span><b>{cartCount}</b></button>
          <button aria-label="Order history" className="ec-orders-button" onClick={()=>go('account')}><Package size={16}/>Order history</button></>}
        <button aria-label="Your account" className="ec-account-btn" onClick={()=>go('account')}><UserRound size={17}/></button>
      </div>
    </div>
    <div className="ec-header-nav">
      <nav className="ec-main-nav" aria-label="Marketplace">
        {shoppingLinks.map(({label,action,active})=><button key={label} className={active?'active':''} onClick={action}>{label}</button>)}
      </nav>
      <nav className="ec-cat-nav" aria-label="Product categories">
        {categoryOptions.filter(cat=>cat!=='All').map(cat=><button key={cat} className={view==='shop'&&category===cat?'active':''} onClick={()=>browse(cat)}>{cat}</button>)}
      </nav>
    </div>
  </header>;

  const footer = <footer className="ec-footer" id="contact">
    <div className="ec-footer-top">
      <div className="ec-footer-brand"><span className="ec-logo-mark"><ShoppingBag size={18}/></span><b>{config.brand}</b><p>{config.footerNote||'Thoughtful experiences, made around you.'}</p><button onClick={()=>setModal('contact')}>Contact</button></div>
      <div><small>SHOP</small><button onClick={()=>browse()}>All products</button><button onClick={()=>browse('All','newest')}>New arrivals</button><button onClick={()=>browse('All','popularity')}>Best sellers</button></div>
      <div><small>DISCOVER</small><button onClick={()=>go('sellers')}>Our sellers</button><button onClick={()=>go('account')}>Your account</button><button onClick={()=>go('wishlist')}>Wishlist</button></div>
      <div><small>STAY IN TOUCH</small><a href={`mailto:${config.footerEmail||'hello@example.com'}`}>{config.footerEmail||'hello@example.com'}</a><p>Mon–Sat, 9am–7pm</p></div>
    </div>
    <div className="ec-footer-bottom"><span>© 2026 {config.brand}. Demo marketplace — no real payments.</span>{config.developedByCredit&&<span>Developed by Longitapp</span>}</div>
  </footer>;

  const promos = <section className="ec-promos" id="promos">
    {(config.commerce.promos||[]).map((promo,i)=><article key={promo.id} className={`ec-promo ec-promo-${i}`}>
      <img src={img(promo.image,900)} alt="" loading="lazy" decoding="async"/>
      <div><small>{promo.tag}</small><h3>{promo.title}</h3><p>{promo.body}</p><button onClick={()=>browse()}>{promo.cta}</button></div>
    </article>)}
  </section>;

  const categoryBlock = <section className="ec-categories" id="categories">
    <div className="ec-section-head"><h2>{config.sectionSettings?.['ec-categories']?.title||'Shop by category'}</h2><button onClick={()=>browse()}>All products</button></div>
    <div className="ec-category-grid">{categoryOptions.filter(cat=>cat!=='All').map(cat=>{
      const items = products.filter(product=>product.category===cat);
      return <button key={cat} onClick={()=>browse(cat)}>
        {items[0] ? <img src={items[0].image} alt="" loading="lazy"/> : <span className="ec-category-icon"><ShoppingBag size={24}/></span>}
        <span><b>{cat}</b><small>{items.length} {items.length===1?'product':'products'}</small></span>
        <ChevronRight size={18} aria-hidden="true"/>
      </button>;
    })}</div>
  </section>;

  const shelf = (id,title,note,list)=>has(id)&&<section className="ec-shelf" id={id}>
    <div className="ec-section-head"><div><h2>{config.sectionSettings?.[id]?.title||title}</h2><p>{config.sectionSettings?.[id]?.note||note}</p></div><button onClick={()=>browse()}>Shop all</button></div>
    <div className="ec-shelf-grid">{list.slice(0,4).map(product=><ProductCard key={product.id} product={product} cfg={config} showPrices={showPrices} onView={setQuickId} onWish={toggleWish} wished={wishlist.includes(product.id)} shelf/>)}</div>
  </section>;

  const sellersBlock = has('ec-sellers')&&<section className="ec-sellers" id="sellers">
    <div className="ec-section-head"><div><small>INDEPENDENT STUDIOS</small><h2>{config.sectionSettings?.['ec-sellers']?.title||'Stores worth knowing'}</h2></div></div>
    <div className="ec-seller-grid">{model.sellers.map(seller=><article key={seller.id}><img src={img(seller.image,700)} alt="" loading="lazy"/><div><small>{seller.tag}</small><h3>{seller.name}</h3><p>{seller.description}</p><span><Star size={12} fill="currentColor"/> {seller.rating} seller rating</span><button onClick={()=>{setQuery(seller.name);go('shop')}}>Visit store <ArrowRight size={13}/></button></div></article>)}</div>
  </section>;

  const testimonials = has('ec-testimonials')&&<section className="ec-testimonials">
    <div className="ec-section-head"><div><small>CUSTOMER NOTES</small><h2>{config.sectionSettings?.['ec-testimonials']?.title||'Kind words from real customers'}</h2></div></div>
    <div className="ec-review-grid">{model.reviews.slice(0,3).map(review=><blockquote key={review.id}><Stars value={review.rating}/><p>“{review.body}”</p><cite>{review.name} · Verified buyer</cite></blockquote>)}</div>
  </section>;

  const shopControls = <div className="ec-shop-controls">
    <div className="ec-filter-bar">
      <label className="ec-search-field"><Search size={14}/><input aria-label="Search marketplace products" placeholder="Search e-commerce…" value={query} onChange={e=>{setQuery(e.target.value);setVisible(6);startLoading()}}/></label>
      <label className="ec-filter-select"><span>Category</span><Select value={category} options={categoryOptions} onChange={v=>{setCategory(v);setVisible(6)}}/></label>
      <label className="ec-filter-select"><span>Sort</span><Select value={sort} options={[{id:'featured',label:'Featured'},{id:'price-low',label:'Price: low to high'},{id:'price-high',label:'Price: high to low'},{id:'rating',label:'Top rated'},{id:'newest',label:'Newest'},{id:'popularity',label:'Most popular'}]} onChange={v=>{setSort(v);startLoading()}}/></label>
      <button className="ec-filter-toggle" onClick={()=>setDrawer('filters')}><SlidersHorizontal size={15}/> Filters {Object.values(filters).flat().filter(Boolean).length>0&&<i>•</i>}</button>
    </div>
    <div className="ec-shop-meta"><span>{filteredProducts(products,{query,category,...filters,sort}).length} products</span><div className="ec-view-toggle"><button aria-label="Grid view" className={layout==='grid'?'active':''} onClick={()=>setLayout('grid')}><LayoutGrid size={15}/></button><button aria-label="List view" className={layout==='list'?'active':''} onClick={()=>setLayout('list')}><List size={15}/></button></div></div>
  </div>;

  const productGrid = <div className={`product-grid cols-${config.layout?.featuredColumns||3} ${layout==='list'?'as-list':''} ${loading?'is-loading':''}`}>
    {visibleProducts.map(product=>layout==='list'
      ? <ProductRow key={product.id} product={product} showPrices={showPrices} onView={setQuickId} onWish={toggleWish} wished={wishlist.includes(product.id)}/>
      : <ProductCard key={product.id} product={product} cfg={config} showPrices={showPrices} onView={setQuickId} onWish={toggleWish} wished={wishlist.includes(product.id)}/>)}
  </div>;

  const home = <main className="ec-main ec-home">
    {has('hero')&&<section className={`ec-hero ec-hero-${config.commerce.heroLayout}`}>
      <div className="ec-hero-copy">
        <h1>{heroHeadline}</h1>
        <p>{heroSubhead}</p>
        <div className="ec-hero-actions">
          <button className="ec-btn dark" onClick={()=>browse()}>{config.cta||'Explore collection'}</button>
          {has('ec-sellers')&&<button className="ec-btn text" onClick={()=>go('sellers')}>Meet the makers</button>}
        </div>
      </div>
      <div className="ec-hero-media">
        <img src={heroImage} alt={heroImage===MARKETPLACE_HERO?'Blue canvas tote, yellow table lamp and blue ceramic mug':''}
          fetchpriority="high" decoding="async" style={{objectPosition:objectPosition(heroPosition),transform:imageTransform(heroPosition)}}/>
        {slideCount>1&&config.sectionSettings?.hero?.showPagination!==false&&<div className="ec-hero-pagination" role="group" aria-label="Collection slides">
          <button aria-label="Previous slide" onClick={()=>cycleSlide(-1)}><ChevronLeft size={17}/></button>
          <span aria-live="polite">{slideIndex+1} / {slideCount}</span>
          <button aria-label="Next slide" onClick={()=>cycleSlide(1)}><ChevronRight size={17}/></button>
        </div>}
      </div>
    </section>}

    {has('trust')&&<section className="ec-trust"><div><BadgeCheck size={18}/><b>Curated, never mass-produced</b></div><div><Truck size={18}/><b>Free shipping over {inr(config.commerce.freeShippingThreshold)}</b></div><div><ShieldCheck size={18}/><b>30-day easy returns</b></div><div><Sparkles size={18}/><b>Secure demo checkout</b></div></section>}

    {has('ec-categories')&&categoryBlock}

    {has('featured')&&<section className="ec-featured" id="explore">
      <div className="ec-section-head"><h2>{config.sectionSettings?.featured?.title===DEFAULT_CONFIG.sectionSettings.featured.title?'Featured products':config.sectionSettings?.featured?.title||'Featured products'}</h2><button onClick={()=>browse()}>Shop all</button></div>
      {shopControls}
      {productGrid}
      {filteredProducts(products,{query,category,...filters,sort}).length>visible&&<button className="ec-load-more" onClick={()=>{setVisible(v=>v+6);startLoading()}}>Load more pieces</button>}
      {!visibleProducts.length&&<div className="ec-empty"><Search size={24}/><b>No pieces found</b><p>Try clearing your search or choosing another category.</p><button onClick={()=>{setQuery('');setCategory('All');setFilters({brands:[],rating:0,available:false,min:'',max:''})}}>Clear filters</button></div>}
    </section>}

    {shelf('ec-trending','Trending now','What everyone is reaching for this week.',[...products].sort((a,b)=>b.reviews-a.reviews))}
    {has('ec-promos')&&promos}
    {shelf('ec-new','New arrivals','Just landed, carefully chosen.',[...products].reverse())}
    {shelf('ec-bestsellers','Best sellers','Tried, tested and loved.',[...products].sort((a,b)=>b.rating-a.rating))}

    {has('story')&&<section className="ec-story" id="story"><img src={img('photo-1490481651871-ab68de25d43d',1200)} alt="Studio interior" loading="lazy"/><div><small>OUR STORY</small><h2>{config.sectionSettings?.story?.title||'Good design should feel effortless.'}</h2><p>{config.sectionSettings?.story?.body||'We bring together independent makers and considered objects so discovery feels personal, not noisy.'}</p><button className="ec-btn dark" onClick={()=>go('sellers')}>Meet the sellers <ArrowRight size={14}/></button></div></section>}

    {sellersBlock}
    {testimonials}

    {has('newsletter')&&<section className="ec-newsletter"><div><h2>{config.sectionSettings?.newsletter?.title||'A little good news, now and then.'}</h2><p>New arrivals, maker stories and the occasional offer.</p></div>
      <form onSubmit={event=>{event.preventDefault();const value=new FormData(event.currentTarget).get('email');if(submitNewsletter(value))event.currentTarget.reset()}}>
        <label>Email address<input name="email" type="email" placeholder="you@example.com" aria-label="Email address"/></label>
        <button className="ec-btn dark">{config.sectionSettings?.newsletter?.button||'Sign me up'}</button>
      </form>
    </section>}
  </main>;

  const shop = <main className="ec-main ec-page">
    <div className="ec-page-head"><div><small>SHOP THE MARKETPLACE</small><h1>{category==='All'?'All pieces':`${category} collection`}</h1><p>{query?`Results for “${query}”`:'Considered pieces from independent studios.'}</p></div><button onClick={()=>go('home')}><ArrowLeft size={14}/> Back to home</button></div>
    {shopControls}
    {productGrid}
    {filteredProducts(products,{query,category,...filters,sort}).length>visible&&<button className="ec-load-more" onClick={()=>{setVisible(v=>v+6);startLoading()}}>Load more pieces</button>}
    {!visibleProducts.length&&<div className="ec-empty"><Search size={24}/><b>No pieces found</b><p>Try a different search, price range or rating.</p><button onClick={()=>{setQuery('');setCategory('All');setFilters({brands:[],rating:0,available:false,min:'',max:''})}}>Clear all filters</button></div>}
  </main>;

  const productPage = selected && <main className="ec-main ec-page ec-pdp">
    <button className="ec-back" onClick={()=>go('shop')}><ArrowLeft size={14}/> Back to shop</button>
    <div className="ec-pdp-grid">
      <div className={`ec-gallery ${zoom?'zoomed':''}`}>
        <button className="ec-gallery-main" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}><img src={selected.gallery[imageIndex]||selected.image} alt={selected.name}/><span><ZoomIn size={14}/> {zoom?'Zoom out':'Zoom in'}</span></button>
        <div className="ec-gallery-thumbs">{selected.gallery.map((src,i)=><button key={i} className={imageIndex===i?'active':''} onClick={()=>{setImageIndex(i);setZoom(false)}}><img src={src} alt={`${selected.name} view ${i+1}`} loading="lazy"/></button>)}</div>
      </div>
      <div className="ec-pdp-info">
        <small>{selected.brand} · {selected.category}</small><h1>{selected.name}</h1>
        <Stars value={selected.rating} count={selected.reviews}/>
        <div className="ec-pdp-price"><b>{inr(selected.price)}</b>{selected.compareAt&&<s>{inr(selected.compareAt)}</s>}{selected.compareAt&&<span>{Math.round((1-selected.price/selected.compareAt)*100)}% off</span>}</div>
        <p>{selected.description}</p>
        {selected.colors.length>0&&<div className="ec-variant"><span>Colour <b>{variant.color||selected.colors[0]}</b></span><div>{selected.colors.map(color=><button key={color} aria-label={`Select ${color}`} className={variant.color===color||(!variant.color&&color===selected.colors[0])?'active':''} onClick={()=>setVariant(v=>({...v,color}))}>{color}</button>)}</div></div>}
        {selected.sizes.length>0&&<div className="ec-variant"><span>Size <b>{variant.size||selected.sizes[0]}</b></span><div>{selected.sizes.map(size=><button key={size} aria-label={`Select ${size}`} className={variant.size===size?'active':''} onClick={()=>setVariant(v=>({...v,size}))}>{size}</button>)}</div></div>}
        <div className="ec-pdp-buy"><Qty value={quantity} onChange={setQuantity}/><button className="ec-btn dark" onClick={()=>addToCart(selected,quantity)}><ShoppingCart size={15}/> Add to cart</button><button className="ec-btn outline" onClick={()=>{addToCart(selected,quantity);setCheckoutForm(f=>({...f}));setDrawer(null);setView('checkout')}}>Buy now</button></div>
        <button className="ec-wish-full" onClick={()=>toggleWish(selected.id)}><Heart size={15} fill={wishlist.includes(selected.id)?'currentColor':'none'}/>{wishlist.includes(selected.id)?'Saved to wishlist':'Add to wishlist'}</button>
        <div className="ec-pdp-delivery"><div><Truck size={16}/><span><b>Free delivery</b> over {inr(config.commerce.freeShippingThreshold)}</span></div><div><ShieldCheck size={16}/><span><b>30-day returns</b> on every order</span></div><div><Store size={16}/><span><b>Sold by</b> {selected.seller}</span></div></div>
        <details className="ec-specs" open><summary>Product specifications</summary>{selected.specs.map(([key,value])=><div key={key}><span>{key}</span><b>{value}</b></div>)}</details>
      </div>
    </div>
    <section className="ec-pdp-reviews"><div className="ec-section-head"><div><small>REVIEWS</small><h2>What buyers are saying</h2></div></div>{model.reviews.filter(r=>r.productId===selected.id).map(review=><article key={review.id}><Stars value={review.rating}/><p>{review.body}</p><cite>{review.name} · Verified buyer</cite>{review.reply&&<small>Seller reply: {review.reply}</small>}</article>)}{!model.reviews.some(r=>r.productId===selected.id)&&<p>No reviews yet for this piece.</p>}</section>
    <section className="ec-shelf"><div className="ec-section-head"><div><small>YOU MAY ALSO LIKE</small><h2>Related pieces</h2></div></div><div className="ec-shelf-grid">{products.filter(p=>p.id!==selected.id&&(p.category===selected.category||p.brand===selected.brand)).slice(0,4).map(product=><ProductCard key={product.id} product={product} cfg={config} showPrices={showPrices} onView={setQuickId} onWish={toggleWish} wished={wishlist.includes(product.id)} shelf/>)}</div></section>
    {model.recent.filter(id=>id!==selected.id).length>0&&<section className="ec-shelf"><div className="ec-section-head"><div><small>PICK UP WHERE YOU LEFT OFF</small><h2>Recently viewed</h2></div></div><div className="ec-shelf-grid">{model.recent.filter(id=>id!==selected.id).map(id=>products.find(p=>p.id===id)).filter(Boolean).slice(0,4).map(product=><ProductCard key={product.id} product={product} cfg={config} showPrices={showPrices} onView={setQuickId} onWish={toggleWish} wished={wishlist.includes(product.id)} shelf/>)}</div></section>}
  </main>;

  const cartBody = <div className="ec-cart-body">
    {cart.length===0?<div className="ec-empty"><ShoppingCart size={24}/><b>Your cart is empty</b><p>Good things are waiting. Start with the collection.</p><button onClick={()=>{setDrawer(null);go('shop')}}>Continue shopping</button></div>:<>
      <div className="ec-cart-list">{cart.map((item,index)=><div className="ec-cart-row" key={`${item.id}-${index}`}>
        <img src={item.image} alt="" loading="lazy"/><div><b>{item.name}</b><small>{[item.color,item.size].filter(Boolean).join(' · ')||item.seller}</small><span>{inr(item.price)}</span></div>
        <Qty small value={item.qty} onChange={value=>changeQty(index,value)}/><button aria-label={`Remove ${item.name}`} onClick={()=>removeCart(index)}><Trash2 size={14}/></button>
      </div>)}</div>
      <div className="ec-cart-coupon"><input aria-label="Coupon code" placeholder="Coupon code (try WELCOME10)" value={couponInput} onChange={e=>setCouponInput(e.target.value)}/><button onClick={applyCoupon}>Apply</button></div>
      <div className="ec-cart-totals"><div><span>Subtotal</span><b>{inr(totals.subtotal)}</b></div>{totals.discount>0&&<div><span>Discount</span><b>− {inr(totals.discount)}</b></div>}<div><span>Shipping</span><b>{totals.shipping?inr(totals.shipping):'Free'}</b></div><div className="grand"><span>Total</span><b>{inr(totals.total)}</b></div></div>
      <form className="ec-cart-checkout" onSubmit={e=>{e.preventDefault();placeOrder('account')}}>
        <div className="ec-form-grid"><FormRow label="Full name"><TextInput value={checkoutForm.name} onChange={v=>setCheckoutForm(f=>({...f,name:v}))} placeholder="Full name"/></FormRow><FormRow label="Email"><TextInput type="email" value={checkoutForm.email} onChange={v=>setCheckoutForm(f=>({...f,email:v}))} placeholder="you@example.com"/></FormRow></div>
        <button className="ec-btn dark full" type="submit">Place demo order</button>
      </form>
      <div className="ec-cart-actions"><button className="ec-btn light" onClick={()=>setDrawer(null)}>Continue shopping</button><button className="ec-btn dark" onClick={()=>{setDrawer(null);setView('checkout')}}>Proceed to checkout</button></div>
      <small className="ec-cart-note"><Lock size={12}/> Demo checkout — no real payment is taken.</small>
    </>}
  </div>;

  const cartDrawer = drawer==='cart'&&<div className="lt-overlay ec-drawer-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawer(null)}}>
    <div className="lt-modal ec-cart-drawer" role="dialog" aria-label="Your cart"><div className="ec-drawer-head"><div><small>YOUR SELECTION</small><h3>Your cart</h3></div><button onClick={()=>setDrawer(null)} aria-label="Close cart"><X size={17}/></button></div>{cartBody}</div>
  </div>;

  const filtersDrawer = drawer==='filters'&&<div className="lt-overlay ec-drawer-overlay left" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawer(null)}}>
    <div className="lt-modal ec-filter-drawer" role="dialog" aria-label="Product filters"><div className="ec-drawer-head"><div><small>REFINE</small><h3>Filters</h3></div><button onClick={()=>setDrawer(null)} aria-label="Close filters"><X size={17}/></button></div>
      <div className="ec-filter-panel">
        <div><b>Brand</b>{brandOptions.map(brand=><label key={brand}><input type="checkbox" checked={filters.brands.includes(brand)} onChange={e=>{const brands=e.target.checked?[...filters.brands,brand]:filters.brands.filter(b=>b!==brand);setFilters(f=>({...f,brands}));setVisible(6)}}/>{brand}</label>)}</div>
        <div><b>Rating</b>{[4.8,4.5,4].map(rating=><label key={rating}><input type="radio" name="rating" checked={filters.rating===rating} onChange={()=>{setFilters(f=>({...f,rating}));setVisible(6)}}/>{rating}★ and above</label>)}</div>
        <div><b>Availability</b><label><input type="checkbox" checked={filters.available} onChange={e=>{setFilters(f=>({...f,available:e.target.checked}));setVisible(6)}}/>In stock only</label></div>
        <div><b>Price</b><div className="ec-price-range"><input aria-label="Minimum price" placeholder="Min" value={filters.min} onChange={e=>setFilters(f=>({...f,min:e.target.value}))}/><input aria-label="Maximum price" placeholder="Max" value={filters.max} onChange={e=>setFilters(f=>({...f,max:e.target.value}))}/></div></div>
      </div>
      <div className="ec-cart-actions"><button className="ec-btn light" onClick={()=>{setFilters({brands:[],rating:0,available:false,min:'',max:''});setVisible(6)}}>Clear filters</button><button className="ec-btn dark" onClick={()=>setDrawer(null)}>Show products</button></div>
    </div>
  </div>;

  const mobileMenu = menu&&<div className="lt-overlay ec-drawer-overlay left" onMouseDown={e=>{if(e.target===e.currentTarget)setMenu(false)}}>
    <div className="lt-modal ec-menu-drawer" role="dialog" aria-label="Shopping menu"><div className="ec-drawer-head"><b>{config.brand}</b><button onClick={()=>setMenu(false)} aria-label="Close menu"><X size={17}/></button></div>
      <nav>{[...shoppingLinks,{label:'Wishlist',action:()=>go('wishlist')},{label:'Your account',action:()=>go('account')}].map(({label,action})=><button key={label} onClick={action}>{label}<ChevronRight size={14}/></button>)}</nav>
      <small>Secure demo marketplace · No real payments</small>
    </div>
  </div>;

  const cartPage = <main className="ec-main ec-page ec-cart-page"><div className="ec-page-head"><div><small>YOUR BAG</small><h1>Shopping cart</h1><p>{cartCount} item{cartCount===1?'':'s'} selected with care.</p></div></div>{cartBody}</main>;

  const checkout = <main className="ec-main ec-page ec-checkout"><button className="ec-back" onClick={()=>go('cart')}><ArrowLeft size={14}/> Back to cart</button><div className="ec-page-head"><div><h1>Checkout</h1><p>Demo orders do not charge a payment.</p></div></div>
    <div className="ec-checkout-grid"><form className="ec-checkout-form" onSubmit={e=>{e.preventDefault();placeOrder()}}>
      <fieldset><legend><span>1</span> Customer details</legend><div className="ec-form-grid"><FormRow label="Full name"><TextInput value={checkoutForm.name} onChange={v=>setCheckoutForm(f=>({...f,name:v}))} placeholder="Full name"/></FormRow><FormRow label="Email"><TextInput type="email" value={checkoutForm.email} onChange={v=>setCheckoutForm(f=>({...f,email:v}))} placeholder="you@example.com"/></FormRow><FormRow label="Phone"><TextInput value={checkoutForm.phone} onChange={v=>setCheckoutForm(f=>({...f,phone:v}))} placeholder="Optional"/></FormRow></div></fieldset>
      <fieldset><legend><span>2</span> Delivery address</legend><div className="ec-form-grid"><FormRow label="Street address"><TextInput value={checkoutForm.line} onChange={v=>setCheckoutForm(f=>({...f,line:v}))} placeholder="Flat, street, area"/></FormRow><FormRow label="City"><TextInput value={checkoutForm.city} onChange={v=>setCheckoutForm(f=>({...f,city:v}))} placeholder="City"/></FormRow><FormRow label="PIN code"><TextInput value={checkoutForm.pincode} onChange={v=>setCheckoutForm(f=>({...f,pincode:v}))} placeholder="PIN code"/></FormRow></div></fieldset>
      <fieldset><legend><span>3</span> Shipping method</legend><div className="ec-choice-row">{[{id:'Standard',label:'Standard',note:'3–5 working days',price:0},{id:'Express',label:'Express',note:'Next working day',price:149}].map(option=><label key={option.id} className={checkoutForm.shipping===option.id?'active':''}><input type="radio" name="shipping" checked={checkoutForm.shipping===option.id} onChange={()=>setCheckoutForm(f=>({...f,shipping:option.id}))}/><b>{option.label}</b><small>{option.note}</small><span>{option.price?inr(option.price):'Free'}</span></label>)}</div></fieldset>
      <fieldset><legend><span>4</span> Payment method</legend><div className="ec-payment-note"><CreditCard size={18}/><span><b>Demo checkout</b><small>No card details needed and no real payment is taken.</small></span></div><div className="ec-choice-row">{['Demo checkout','Cash on delivery'].map(method=><label key={method} className={checkoutForm.payment===method?'active':''}><input type="radio" name="payment" checked={checkoutForm.payment===method} onChange={()=>setCheckoutForm(f=>({...f,payment:method}))}/><b>{method}</b></label>)}</div></fieldset>
      <button className="ec-btn dark full" type="submit">Place demo order</button>
    </form>
    <aside className="ec-checkout-summary"><small>ORDER SUMMARY</small>{cart.map((item,i)=><div key={i}><img src={item.image} alt=""/><span><b>{item.name}</b><small>Qty {item.qty}</small></span><b>{inr(money(item.price)*item.qty)}</b></div>)}
      <div><span>Subtotal</span><b>{inr(checkoutTotals.subtotal)}</b></div>{checkoutTotals.discount>0&&<div><span>Discount</span><b>− {inr(checkoutTotals.discount)}</b></div>}<div><span>Shipping</span><b>{checkoutTotals.shipping?inr(checkoutTotals.shipping):'Free'}</b></div><div className="grand"><span>Total</span><b>{inr(checkoutTotals.total)}</b></div><small><Lock size={12}/> Demo only — no real payment</small></aside></div>
  </main>;

  const confirmationOrder = model.orders.find(order=>order.id===selectedId)||model.orders[0];
  const confirmation = <main className="ec-main ec-page ec-confirmation"><div className="ec-confirm-card"><span><Check size={28}/></span><small>ORDER CONFIRMED</small><h1>Thank you — your demo order is placed.</h1><p>Order {confirmationOrder?.id||''} · A confirmation would normally arrive by email.</p><button className="ec-btn dark" onClick={()=>go('account')}>Track your order <ArrowRight size={14}/></button><button className="ec-btn text" onClick={()=>go('shop')}>Continue shopping</button></div>
    {confirmationOrder&&<div className="ec-confirm-track"><div className="ec-section-head"><div><small>ORDER TIMELINE</small><h2>What happens next</h2></div></div><OrderTimeline order={confirmationOrder}/></div>}
  </main>;

  const wishlistPage = <main className="ec-main ec-page"><div className="ec-page-head"><div><small>SAVED PIECES</small><h1>Your wishlist</h1><p>Everything you want to come back to, in one place.</p></div></div>
    {wishlist.length===0?<div className="ec-empty"><Heart size={24}/><b>Nothing saved yet</b><p>Tap the heart on any piece to keep it here.</p><button onClick={()=>go('shop')}>Explore products</button></div>:<div className="ec-wishlist-grid">{wishlist.map(id=>products.find(p=>p.id===id)).filter(Boolean).map(product=><ProductCard key={product.id} product={product} cfg={config} showPrices={showPrices} onView={setQuickId} onWish={toggleWish} wished shelf/>)}</div>}
    {wishlist.length>0&&<div className="ec-wishlist-move">{wishlist.map(id=>products.find(p=>p.id===id)).filter(Boolean).map(product=><div key={product.id}><b>{product.name}</b><button onClick={()=>moveToCart(product.id)}>Move to cart <ArrowRight size={13}/></button></div>)}</div>}
  </main>;

  const sellersPage = <main className="ec-main ec-page"><div className="ec-page-head"><div><small>OUR MAKERS</small><h1>Stores worth knowing</h1><p>Independent studios, chosen for their craft.</p></div></div>{sellersBlock}</main>;

  const accountNav = ['Overview','Orders','Tracking','Wishlist','Addresses','Profile','Notifications','Settings'];
  const accountPage = <main className="ec-main ec-page ec-account"><div className="ec-page-head"><div><small>YOUR ACCOUNT</small><h1>Hello{profile.name?`, ${profile.name.split(' ')[0]}`:''}</h1><p>Orders, saved pieces and the details that make checkout easier.</p></div></div>
    <div className="ec-account-grid"><aside>{accountNav.map(item=><button key={item} className={accountTab===item?'active':''} onClick={()=>setAccountTab(item)}>{item}</button>)}<button onClick={()=>show('Demo sign out — no active session in preview mode')}>Logout</button></aside>
      <div className="ec-account-panel">
        {accountTab==='Overview'&&<><div className="ec-account-stats"><div><b>{model.orders.length}</b><span>Orders</span></div><div><b>{wishlist.length}</b><span>Saved pieces</span></div><div><b>{cartCount}</b><span>In cart</span></div></div><h3>Recent purchases</h3>{model.orders.slice(0,3).map(order=><div className="ec-account-order" key={order.id}><span>{order.id}</span><b>{inr(order.total)}</b><em>{order.status}</em></div>)}{!model.orders.length&&<p>No orders yet.</p>}</>}
        {accountTab==='Orders'&&<><h3>Order history</h3>{model.orders.map(order=><article className="ec-account-order" key={order.id}><div><b>{order.id}</b><small>{formatDate(order.date)} · {order.items.length} items</small></div><b>{inr(order.total)}</b><span>{order.status}</span></article>)}{!model.orders.length&&<div className="ec-empty"><Package size={22}/><b>No orders yet</b><p>Your demo orders will appear here.</p></div>}</>}
        {accountTab==='Tracking'&&(confirmationOrder?<><h3>Order tracking</h3><p>Order {confirmationOrder.id}</p><OrderTimeline order={confirmationOrder}/></>:<div className="ec-empty"><Truck size={22}/><b>Nothing to track</b><p>Place a demo order to see its timeline.</p></div>)}
        {accountTab==='Wishlist'&&<><h3>Saved pieces</h3>{wishlist.length?wishlist.map(id=>products.find(p=>p.id===id)).filter(Boolean).map(p=><div className="ec-account-order" key={p.id}><b>{p.name}</b><button onClick={()=>moveToCart(p.id)}>Move to cart</button></div>):<p>Nothing saved yet.</p>}</>}
        {accountTab==='Addresses'&&<><h3>Saved addresses</h3>{model.addresses.map(address=><div className="ec-account-order" key={address.id}><div><b>{address.label}</b><small>{[address.line,address.city,address.pincode].filter(Boolean).join(', ')||'No address saved yet'}</small></div></div>)}<button className="ec-btn outline" onClick={()=>mutate(d=>({...d,addresses:[...(d.addresses||[]),{id:uid('address'),label:'New address',name:'',line:'',city:'',pincode:''}]}),'Address added','Address added')}>Add address</button></>}
        {accountTab==='Profile'&&<form className="ec-form-stack" onSubmit={e=>{e.preventDefault();show('Profile saved in this demo')}}><h3>Personal information</h3><FormRow label="Full name"><TextInput value={profile.name} onChange={v=>setProfile(p=>({...p,name:v}))} placeholder="Your name"/></FormRow><FormRow label="Email"><TextInput value={profile.email} onChange={v=>setProfile(p=>({...p,email:v}))} placeholder="you@example.com"/></FormRow><FormRow label="Phone"><TextInput value={profile.phone} onChange={v=>setProfile(p=>({...p,phone:v}))} placeholder="Phone number"/></FormRow><button className="ec-btn dark">Save profile</button></form>}
        {accountTab==='Notifications'&&<><h3>Notifications</h3>{model.notifications.map(note=><div className="ec-account-order" key={note.id}><div><b>{note.title}</b><small>{note.body}</small></div><button onClick={()=>mutate(d=>({...d,notifications:(d.notifications||[]).map(n=>n.id===note.id?{...n,read:true}:n)}),'Notification read')}>{note.read?'Read':'Mark read'}</button></div>)}</>}
        {accountTab==='Settings'&&<><h3>Account settings</h3><p>Preferences are stored with this project in the demo.</p><button className="ec-btn outline" onClick={()=>{setDark?.(!dark)}}>Switch to {dark?'light':'dark'} theme</button><button className="ec-btn outline" onClick={()=>{setModal('manage')}}>Manage store listings</button></>}
      </div>
    </div>
  </main>;

  const content = view==='home'?home:view==='shop'?shop:view==='product'?productPage:view==='cart'?cartPage:view==='checkout'?checkout:view==='confirmation'?confirmation:view==='wishlist'?wishlistPage:view==='sellers'?sellersPage:accountPage;

  return <div className={`site ec-site ${dark?'site-dark ec-dark':''} ec-device-${embedded?device:'desktop'} ec-layout-${config.commerce.heroLayout}`} style={{
    '--ec-accent':config.accent===DEFAULT_CONFIG.accent?'#3245db':config.accent||'#3245db',
    '--body-font':`'${config.typography?.bodyFont||'DM Sans'}'`,'--heading-font':`'${config.typography?.headingFont||'Manrope'}'`,
    '--container-width':`${config.layout?.containerWidth??5}%`
  }}>
    <div className="ec-announcement"><span><Truck size={15}/> FREE SHIPPING OVER {inr(config.commerce.freeShippingThreshold)}</span>{config.headerNote&&config.headerNote!==DEFAULT_CONFIG.headerNote&&<span>{config.headerNote}</span>}</div>
    {header}
    {content}
    {footer}
    {cartDrawer}
    {filtersDrawer}
    {mobileMenu}
    {quick&&<Modal title={quick.name} subtitle={`${quick.brand} · ${quick.category}`} onClose={()=>setQuickId(null)} width={760} footer={<button className="btn btn-light" onClick={()=>setQuickId(null)}>Close</button>}>
      <div className="ec-quick"><img src={quick.image} alt={quick.name}/><div><Stars value={quick.rating} count={quick.reviews}/><p>{quick.description}</p>{showPrices&&<b>{inr(quick.price)}</b>}<button className="ec-btn dark" onClick={()=>{addToCart(quick);setQuickId(null);setDrawer('cart')}}>Add to cart</button><button className="ec-btn outline" onClick={()=>{setQuickId(null);go('product',quick.id)}}>View full details</button></div></div>
    </Modal>}
    {modal==='contact'&&<ContactModal onClose={()=>setModal(null)} onSubmit={submitContact}/>}
    {modal==='manage'&&config.features?.showManagement&&<ManageModal products={products} onClose={()=>setModal(null)} onUpdate={update} onToast={show} onAskConfirm={askConfirm}/>}
    {config.features?.showManagement&&<button className="ec-manage-trigger" onClick={()=>setModal('manage')}><Store size={14}/> Seller products</button>}
    {confirm&&<ConfirmDialog title={confirm.title} message={confirm.message} onConfirm={confirm.action} onClose={()=>setConfirm(null)}/>}
    {notice&&<div className={`ec-toast ${notice.type==='error'?'error':''}`}><Check size={14}/>{notice.message}</div>}
  </div>;
}
