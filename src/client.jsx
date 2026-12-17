import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowRight, ArrowUpRight, BedDouble, BookOpen, Building2,
  CalendarDays, Check, ChevronDown, ChevronRight, ClipboardCheck, ClipboardList, Clock3,
  CreditCard, Dumbbell, ExternalLink, FileText, GraduationCap, HeartPulse, Hotel,
  Image as ImageIcon, Mail, MapPin, Menu, MessageSquare, Minus, Moon, Package, Play,
  Plus, Receipt, Scissors, Search, Settings2, ShieldCheck, ShoppingBag, ShoppingCart,
  Star, Stethoscope, Sun, Trash2, Users, Utensils, Video, WandSparkles, X
} from 'lucide-react';
import { ConfirmDialog, Field, Modal, Select, TextArea, TextInput, Toggle } from './ui.jsx';
import { getNiche, img, uid } from './data.js';
import { imageTransform, objectPosition } from './image.js';

const ICONS = {Activity,Building2,GraduationCap,HeartPulse,Hotel,ShoppingBag,Utensils,WandSparkles};
const ICON_FOR_NICHE = {
  commerce:ShoppingBag,property:Building2,clinic:HeartPulse,restaurant:Utensils,
  coaching:GraduationCap,hotel:Hotel,salon:WandSparkles,fitness:Activity
};
const COLLECTION = {
  commerce:'products',property:'properties',clinic:'doctors',restaurant:'menu',
  coaching:'courses',hotel:'rooms',salon:'services',fitness:'classes'
};
const money = value => Number(String(value ?? '').replace(/[^\d.]/g,'')) || 0;
const today = () => new Date().toISOString().slice(0,10);

function Icon({name,size=16,...rest}){ const C = ICONS[name] || Package; return <C size={size} {...rest}/>; }

function FieldRow({label,children}){ return <label className="lt-form-row"><span>{label}</span>{children}</label>; }

function Notice({children,type='success'}){ return <div className={`lt-notice ${type}`}><Check size={14}/>{children}</div>; }

export default function ClientSite({niche,project,cfg,data,dark,setDark,embedded=false,device='desktop',onToast,onUpdateData,onUpdateConfig,previewRoute}){
  const [slide,setSlide] = useState(0);
  const [menu,setMenu] = useState(false);
  const [modal,setModal] = useState(null);
  const [activeItem,setActiveItem] = useState(null);
  const [query,setQuery] = useState('');
  const [filter,setFilter] = useState('All');
  const [notice,setNotice] = useState('');
  const [form,setForm] = useState({});
  const [confirm,setConfirm] = useState(null);
  const [activeLesson,setActiveLesson] = useState(0);
  const [playing,setPlaying] = useState(false);
  const [tab,setTab] = useState('Lessons');
  const noticeTimer = useRef(null);

  const NicheIcon = ICON_FOR_NICHE[niche.id] || ShoppingBag;
  const accent = cfg.accent || niche.color;
  const collectionKey = COLLECTION[niche.id] || 'items';
  const items = Array.isArray(data?.[collectionKey]) ? data[collectionKey] : [];
  const slides = cfg.heroSlides?.length ? cfg.heroSlides : [
    {id:'fallback-1',image:cfg.heroImage || img(niche.photo,1600),headline:cfg.headline,subhead:cfg.subhead,position:cfg.heroPosition},
    {id:'fallback-2',image:img('photo-1600210492486-724fe5c67fb0',1600),headline:'Considered from every angle.',subhead:'Details that make every visit feel personal.'},
    {id:'fallback-3',image:img('photo-1600607687920-4e2a09cf159d',1600),headline:'Made for the moments that matter.',subhead:'A little more care in everything we do.'}
  ];
  const current = slides[Math.min(slide,slides.length-1)] || slides[0];
  const heroImage = current?.image || cfg.heroImage || img(niche.photo,1600);
  const heroText = current?.headline || cfg.headline;
  const heroSub = current?.subhead || cfg.subhead;
  const heroPos = current?.position || cfg.heroPosition;
  const settings = cfg.sectionSettings || {};
  const isCommerce = niche.id === 'commerce';

  useEffect(()=>{ setSlide(0); setModal(null); setQuery(''); setFilter('All'); },[project?.id]);
  useEffect(()=>()=>clearTimeout(noticeTimer.current),[]);

  const update = (updater,label)=>onUpdateData?.(updater,label);
  const show = (message,type='success')=>{ clearTimeout(noticeTimer.current); setNotice(message); onToast?.(message,type); noticeTimer.current = setTimeout(()=>setNotice(''),2600); };
  const set = (key,value)=>setForm(f=>({...f,[key]:value}));

  const navigate = href => {
    setMenu(false);
    if(!href || href === '#'){ show('That link has not been configured yet.','error'); return; }
    if(/^https?:\/\//i.test(href)){ window.open(href,'_blank','noopener,noreferrer'); return; }
    if(href.startsWith('mailto:')){ window.location.href = href; return; }
    const target = document.getElementById(href.replace(/^#/,''));
    if(target) target.scrollIntoView({behavior:'smooth',block:'start'});
    else show('That section is not enabled in this preview.','error');
  };

  const filteredItems = useMemo(()=>{
    let list = items.filter(i=>i.active !== false);
    const q = query.trim().toLowerCase();
    if(q) list = list.filter(i=>`${i.name} ${i.description||''} ${i.category||''}`.toLowerCase().includes(q));
    if(filter && filter !== 'All') list = list.filter(i=>(i.category||i.department||i.type||'All') === filter);
    return list;
  },[items,query,filter]);

  const openItem = item => { setActiveItem(item); setModal('detail'); setActiveLesson(0); setTab('Lessons'); };
  const cart = Array.isArray(data?.cart) ? data.cart : [];
  const cartCount = cart.reduce((sum,i)=>sum+(i.qty||0),0);
  const openTool = type => { setForm({}); setActiveItem(null); setModal(type); };

  const addToCart = (item,qty=1)=>{
    update(d=>{
      const next = {...d,cart:[...(d.cart||[])]};
      const found = next.cart.find(i=>i.id===item.id);
      if(found) found.qty += qty; else next.cart.push({id:item.id,name:item.name,price:money(item.price),image:item.image,qty});
      return next;
    },`Added ${item.name} to cart`);
    show(`${item.name} added to your cart`);
  };
  const changeQty = (id,delta)=>update(d=>({...d,cart:(d.cart||[]).map(i=>i.id===id?{...i,qty:i.qty+delta}:i).filter(i=>i.qty>0)}),'Cart quantity updated');
  const cartTotal = cart.reduce((sum,i)=>sum+money(i.price)*(i.qty||0),0);

  const checkout = () => {
    if(!cart.length){ show('Your cart is empty.','error'); return; }
    if(!form.customerName?.trim() || !form.customerEmail?.includes('@')){ show('Add your name and a valid email to continue.','error'); return; }
    const order = {id:uid('order'),items:cart,total:cartTotal,name:form.customerName,email:form.customerEmail,address:form.address||'',date:new Date().toISOString(),status:'Placed'};
    update(d=>({...d,cart:[],orders:[order,...(d.orders||[])]}),'Demo order placed');
    setForm({}); setModal('orders');
    show('Demo order placed successfully');
  };

  const submitRecord = (key,record,label)=>{
    update(d=>({...d,[key]:[record,...(d[key]||[])]}),label);
    setForm({}); setModal(null); show(`${label} saved`);
  };

  const siteStyle = {
    '--accent':accent,
    '--site-bg':cfg.colors?.background || '#fbfaf7',
    '--site-text':cfg.colors?.text || '#24241f',
    '--button-bg':cfg.colors?.buttonBackground || '#252722',
    '--button-text':cfg.colors?.buttonText || '#ffffff',
    '--body-font':`'${cfg.typography?.bodyFont || 'DM Sans'}'`,
    '--heading-font':`'${cfg.typography?.headingFont || 'Manrope'}'`,
    '--body-size':`${cfg.typography?.bodySize || 14}px`,
    '--heading-size':`${cfg.typography?.headingSize || 53}px`,
    '--container-width':`${cfg.layout?.containerWidth ?? 5}%`
  };

  const navLinks = cfg.navLinks?.length ? cfg.navLinks : [
    {id:'home',label:'Home',href:'#home'},{id:'explore',label:'Explore',href:'#explore'},
    {id:'story',label:'Our story',href:'#story'},{id:'contact',label:'Contact',href:'#contact'}
  ];

  return <div className={`site ${dark?'site-dark':''} site-device-${embedded?device:'desktop'}`} style={siteStyle}>
   <div className="announcement">{cfg.headerNote || `A MORE THOUGHTFUL WAY TO ${niche.tag.toUpperCase()}`} <span>✦</span> MADE FOR YOU</div>
   <header className="site-header">
     <div className="site-brand">
       {cfg.logo ? <img className="site-logo-img" src={cfg.logo} alt={`${cfg.brand} logo`} style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/> : <span className="site-logo"><NicheIcon size={19}/></span>}
       <b>{cfg.brand || niche.name}</b>
     </div>
     <nav className={menu?'nav-open':''}>
       {navLinks.map(link=><a key={link.id} href={link.href || '#'} onClick={e=>{e.preventDefault();navigate(link.href)}}>{link.label}</a>)}
     </nav>
     <div className="site-head-actions">
       <button className="site-theme" onClick={()=>setDark(!dark)} aria-label="Toggle website theme">{dark?<Sun size={16}/>:<Moon size={16}/>}</button>
       {cartCount>0&&<button className="site-cart" onClick={()=>setModal('cart')} aria-label={`Open cart, ${cartCount} items`}><ShoppingCart size={16}/><span>{cartCount}</span></button>}
       <button className="site-action" onClick={()=>navigate('#explore')}>{cfg.cta || niche.cta} <ArrowUpRight size={14}/></button>
       <button className="site-menu" onClick={()=>setMenu(!menu)} aria-label="Toggle menu">{menu?<X size={18}/>:<Menu size={18}/>}</button>
     </div>
   </header>

   {cfg.sections.includes('hero')&&<section className="site-hero" id="home" style={{minHeight:cfg.layout?.heroHeight?`${cfg.layout.heroHeight}px`:undefined}}>
     <img className="hero-photo" src={heroImage} alt="" style={{objectPosition:objectPosition(heroPos),transform:imageTransform(heroPos)}}/>
     <div className="hero-shade" style={{opacity:settings.hero?.overlay ? +settings.hero.overlay : undefined}}/>
     <div className={`hero-copy align-${cfg.layout?.heroAlign || 'left'}`}>
       {settings.hero?.showKicker!==false&&<span className="hero-kicker"><i/> {niche.tag.toUpperCase()} <i/></span>}
       <h1>{heroText}</h1>
       <p>{heroSub}</p>
       <div className="hero-actions">
         <button onClick={()=>navigate(cfg.ctaUrl || '#explore')}>{cfg.cta || niche.cta} <ArrowRight size={16}/></button>
         {cfg.secondaryCta&&<button className="hero-secondary" onClick={()=>navigate(cfg.secondaryCtaUrl || '#explore')}>{cfg.secondaryCta} <ArrowUpRight size={14}/></button>}
       </div>
       {settings.hero?.showMeta!==false&&<div className="hero-meta"><span>✳ CURATED WITH CARE</span><span>SCROLL TO DISCOVER ↓</span></div>}
     </div>
     {settings.hero?.showPagination!==false&&<div className="hero-pagination">
       <button onClick={()=>setSlide((slide+slides.length-1)%slides.length)} aria-label="Previous slide">←</button>
       <span>0{slide+1} <i/> 0{slides.length}</span>
       <button onClick={()=>setSlide((slide+1)%slides.length)} aria-label="Next slide">→</button>
     </div>}
     <div className="hero-side-label">{niche.name.toUpperCase()} — EST. 2020</div>
   </section>}

   {cfg.sections.includes('trust')&&<section className={`trust-strip cols-${cfg.layout?.trustColumns || 4}`}>
     <div><b>{niche.metric}</b><span>{niche.metricLabel}</span></div>
     <div><b>{settings.trust?.title || 'Made for you'}</b><span>Thoughtful by design</span></div>
     <div><b>Easy, always</b><span>A seamless experience</span></div>
     <div><b>Here to help</b><span>Real people, real support</span></div>
   </section>}

   {cfg.sections.includes('featured')&&<section className="site-products" id="explore">
     <div className="site-section-top">
       <div><span className="site-kicker">{settings.featured?.title || 'A FEW GOOD THINGS'}</span><h2>{featuredTitle(niche)}</h2></div>
       <a href="#contact" onClick={e=>{e.preventDefault();navigate('#contact')}}>Explore all <ArrowUpRight size={14}/></a>
     </div>
     <FeatureTools niche={niche} data={data} features={cfg.features} cartCount={cartCount} onOpen={openTool} onToast={show} onUpdate={update} itemCount={items.length}/>
     <div className="lt-feature-controls">
       {settings.featured?.showSearch!==false&&<label className="lt-feature-search"><Search size={14}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${niche.name.toLowerCase()}…`} aria-label="Search listings"/></label>}
       {settings.featured?.showFilters!==false&&<Select value={filter} onChange={setFilter} options={[{id:'All',label:'All categories'},...filterOptions(niche,items).filter(v=>v!=='All')]}/>}
     </div>
     {notice&&<Notice>{notice}</Notice>}
     {filteredItems.length ? <div className={`product-grid cols-${cfg.layout?.featuredColumns || 3}`}>
       {filteredItems.map((item,i)=><article className="product-card" key={item.id||i}>
         <div className="product-image">
           <img src={item.image || img(niche.photo,700)} alt={item.name}/>
           <span>0{i+1}</span>
           <button aria-label={`View ${item.name}`} onClick={()=>openItem(item)}><ArrowUpRight size={16}/></button>
         </div>
         <div className="product-info" onClick={()=>openItem(item)}>
           <div><h3>{item.name}</h3><p>{item.description || niche.desc}</p></div>
           {settings.featured?.showPrices!==false&&<b>{item.price}</b>}
         </div>
       </article>)}
     </div> : <div className="lt-empty small"><Search size={20}/><b>No matches found</b><p>Try a different search or filter.</p><button className="btn btn-light" onClick={()=>{setQuery('');setFilter('All')}}>Clear search</button></div>}
   </section>}

   {cfg.sections.includes('story')&&<section className="story-section" id="story">
     <div className="story-image"><img src={img(niche.id==='hotel'?'photo-1571896349842-33c89424de2d':niche.id==='restaurant'?'photo-1414235077428-338989a2e8c0':'photo-1600210492486-724fe5c67fb0',1000)} alt="Our approach"/><span>THE DETAILS MATTER</span></div>
     <div className="story-copy">
       <span className="site-kicker">A LITTLE ABOUT US</span>
       <h2>{settings.story?.title || 'Good things happen when you put people first.'}</h2>
       <p>{settings.story?.body || 'We believe the best experiences feel effortless. Every detail is considered, every interaction is intentional, and everything begins with you.'}</p>
       <a href="#contact" onClick={e=>{e.preventDefault();navigate('#contact')}}>Get to know us <ArrowUpRight size={15}/></a>
       <div className="story-sign">Thoughtfully yours, <b>{cfg.brand || niche.name}</b></div>
     </div>
   </section>}

   {cfg.sections.includes('testimonials')&&<section className="testimonial"><span className="site-kicker">KIND WORDS</span><h2>{settings.testimonials?.quote || '“It just felt right from the very first moment.”'}</h2><p>— {settings.testimonials?.author || 'A happy customer'}</p></section>}
   {cfg.sections.includes('faq')&&<section className="faq-section"><span className="site-kicker">GOOD TO KNOW</span><h2>{settings.faq?.title || 'Questions, answered.'}</h2><div>
     <details><summary>How do I get started? <Plus size={15}/></summary><p>Reach out to our team and we will guide you through the next steps.</p></details>
     <details><summary>Can I get help choosing? <Plus size={15}/></summary><p>Of course. We are always happy to help you find the right option.</p></details>
   </div></section>}
   {cfg.sections.includes('newsletter')&&<section className="newsletter"><div><span className="site-kicker">STAY IN THE LOOP</span><h2>{settings.newsletter?.title || 'A little good news, now and then.'}</h2></div>
     <form onSubmit={e=>{
       e.preventDefault();
       const email = form.newsletterEmail || '';
       if(!email.includes('@')){ show('Enter a valid email address.','error'); return; }
       if((data.newsletter||[]).some(n=>n.email===email)){ show('This email is already subscribed.','error'); return; }
       update(d=>({...d,newsletter:[{id:uid('sub'),email,date:new Date().toISOString()},...(d.newsletter||[])]}),'Newsletter subscription');
       set('newsletterEmail',''); show('Thanks for joining us!');
     }}>
       <input type="email" required placeholder="Your email address" value={form.newsletterEmail||''} onChange={e=>set('newsletterEmail',e.target.value)} aria-label="Email address"/>
       <button type="submit">{settings.newsletter?.button || 'Sign me up'} <ArrowRight size={15}/></button>
     </form>
   </section>}

   <footer className="site-footer" id="contact">
     <div className="footer-main">
       <div>
         <div className="site-brand footer-brand">{cfg.logo?<img className="site-logo-img" src={cfg.logo} alt={`${cfg.brand} logo`} style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/>:<span className="site-logo"><NicheIcon size={19}/></span>}<b>{cfg.brand || niche.name}</b></div>
         <p>{(cfg.footerNote || '').split('\n').map((line,i)=><React.Fragment key={i}>{line}<br/></React.Fragment>)}</p>
       </div>
       <div><b>EXPLORE</b>{navLinks.slice(0,3).map(l=><a key={l.id} href={l.href||'#'} onClick={e=>{e.preventDefault();navigate(l.href)}}>{l.label}</a>)}</div>
       <div><b>GET IN TOUCH</b>
         <a href={`mailto:${cfg.footerEmail || 'hello@example.com'}`}>{cfg.footerEmail || 'hello@example.com'}</a>
         <a href="#contact" onClick={e=>{e.preventDefault();navigate('#contact')}}>Contact us</a>
         <a href={cfg.footerSocialUrl || 'https://instagram.com'} target="_blank" rel="noopener noreferrer">{cfg.footerSocialLabel || 'Instagram'} ↗</a>
       </div>
     </div>
     <div className="footer-bottom"><span>© 2026 {cfg.brand || niche.name}. All rights reserved.</span><span>Privacy · Terms · Made with intention</span>{cfg.developedByCredit&&<span>Developed by Longitapp</span>}</div>
   </footer>

   {modal==='detail'&&activeItem&&<DetailModal niche={niche} item={activeItem} cfg={cfg} data={data} onClose={()=>setModal(null)} onToast={show} onUpdate={update} onAddToCart={addToCart} openModal={setModal} setForm={setForm} form={form} activeLesson={activeLesson} setActiveLesson={setActiveLesson} playing={playing} setPlaying={setPlaying} tab={tab} setTab={setTab}/>}
   {modal==='cart'&&<CartModal cart={cart} total={cartTotal} form={form} setForm={setForm} onQty={changeQty} onCheckout={checkout} onClose={()=>setModal(null)} onOrders={()=>setModal('orders')}/>}
   {modal==='orders'&&<OrdersModal orders={data.orders||[]} onClose={()=>setModal(null)} onToast={show}/>}
   {modal==='inquiry'&&<InquiryModal item={activeItem} form={form} setForm={setForm} onSubmit={(record)=>submitRecord('inquiries',record,'Inquiry')} onToast={show} onClose={()=>setModal(null)}/>}
   {modal==='visit'&&<VisitModal item={activeItem} form={form} setForm={setForm} onSubmit={(record)=>submitRecord('visits',record,'Site visit')} onToast={show} onClose={()=>setModal(null)}/>}
   {modal==='appointment'&&<AppointmentModal item={activeItem} data={data} form={form} setForm={setForm} onSubmit={(record)=>submitRecord('appointments',record,'Appointment')} onToast={show} onClose={()=>setModal(null)}/>}
   {modal==='appointments'&&<RecordListModal title="Appointment management" records={data.appointments||[]} onClose={()=>setModal(null)} onStatus={(id,status)=>{update(d=>({...d,appointments:(d.appointments||[]).map(a=>a.id===id?{...a,status}:a)}),'Appointment updated');show(`Appointment marked ${status}`)}}/>}
   {modal==='reservation'&&<ReservationModal form={form} setForm={setForm} onSubmit={(record)=>submitRecord('reservations',record,'Reservation')} onToast={show} onClose={()=>setModal(null)}/>}
   {modal==='booking'&&<BookingModal item={activeItem} niche={niche} form={form} setForm={setForm} onSubmit={(record)=>submitRecord(niche.id==='hotel'?'bookings':niche.id==='salon'?'appointments':'bookings',record,'Booking')} onToast={show} onClose={()=>setModal(null)}/>}
   {modal==='checkin'&&<CheckInModal records={data.bookings||[]} onClose={()=>setModal(null)} onStatus={(id,status)=>{update(d=>({...d,bookings:(d.bookings||[]).map(b=>b.id===id?{...b,status}:b)}),'Booking updated');show(`Booking marked ${status}`)}}/>}
   {modal==='manage'&&<ManageModal niche={niche} items={items} collectionKey={collectionKey} onClose={()=>setModal(null)} onUpdate={update} onToast={show} onAskConfirm={setConfirm}/>}
   {modal==='students'&&<StudentDashboard data={data} courses={items} onClose={()=>setModal(null)} onOpen={item=>{setActiveItem(item);setModal('detail')}}/>}
   {modal==='inquiries'&&<RecordListModal title="Property inquiries" records={data.inquiries||[]} onClose={()=>setModal(null)}/>}
   {modal==='visits'&&<RecordListModal title="Site visits" records={data.visits||[]} onClose={()=>setModal(null)}/>}
   {modal==='memberships'&&<MembershipModal form={form} setForm={setForm} records={data.memberships||[]} onSubmit={(record)=>submitRecord('memberships',record,'Membership')} onToast={show} onClose={()=>setModal(null)}/>}
   {modal==='contact'&&<ContactModal form={form} setForm={setForm} onSubmit={(record)=>submitRecord('messages',record,'Message')} onToast={show} onClose={()=>setModal(null)}/>}
   {confirm&&<ConfirmDialog title={confirm.title} message={confirm.message} onConfirm={confirm.action} onClose={()=>setConfirm(null)}/>}
 </div>;
}

function filterOptions(niche,items){
  const key = niche.id==='clinic'?'department':niche.id==='property'?'type':'category';
  const values = [...new Set(items.map(i=>i[key]).filter(Boolean))];
  return values.length ? values : ['All'];
}

function featuredTitle(niche){
  if(niche.id==='clinic') return 'Care for every chapter.';
  if(niche.id==='coaching') return 'Find your next skill.';
  if(niche.id==='hotel') return 'A stay to remember.';
  if(niche.id==='property') return 'Homes worth coming home to.';
  if(niche.id==='restaurant') return 'Made fresh, made for you.';
  return 'Made to be discovered.';
}

function FeatureTools({niche,data,features={},cartCount,onOpen,onToast,onUpdate,itemCount}){
  const buttons = [];
  if((niche.id==='commerce'||niche.id==='restaurant') && features.showCart!==false){
    buttons.push({label:`Cart (${cartCount})`,icon:ShoppingCart,action:()=>onOpen('cart')});
    if(features.showOrders!==false) buttons.push({label:'Order history',icon:Receipt,action:()=>onOpen('orders')});
  }
  if(niche.id==='commerce' && features.showManagement!==false) buttons.push({label:'Seller products',icon:Settings2,action:()=>onOpen('manage')});
  if(niche.id==='property'){
    buttons.push({label:'Make an inquiry',icon:Mail,action:()=>onOpen('inquiry')});
    buttons.push({label:`Inquiries (${(data.inquiries||[]).length})`,icon:ClipboardList,action:()=>onOpen('inquiries')});
    buttons.push({label:`Visits (${(data.visits||[]).length})`,icon:CalendarDays,action:()=>onOpen('visits')});
  }
  if(niche.id==='clinic'){
    buttons.push({label:'Book appointment',icon:CalendarDays,action:()=>onOpen('appointment')});
    buttons.push({label:`Appointments (${(data.appointments||[]).length})`,icon:ClipboardList,action:()=>onOpen('appointments')});
  }
  if(niche.id==='restaurant') buttons.push({label:'Table reservation',icon:Users,action:()=>onOpen('reservation')});
  if(niche.id==='coaching'){
    buttons.push({label:'Student dashboard',icon:GraduationCap,action:()=>onOpen('students')});
    buttons.push({label:'Teacher tools',icon:Settings2,action:()=>onOpen('manage')});
  }
  if(niche.id==='hotel'){
    buttons.push({label:'Check-in/out',icon:BedDouble,action:()=>onOpen('checkin')});
    buttons.push({label:`Bookings (${(data.bookings||[]).length})`,icon:Receipt,action:()=>onOpen('checkin')});
  }
  if(niche.id==='salon') buttons.push({label:`Appointments (${(data.appointments||[]).length})`,icon:Scissors,action:()=>onOpen('appointments')});
  if(niche.id==='fitness'){
    buttons.push({label:'My bookings',icon:Dumbbell,action:()=>onOpen('checkin')});
    buttons.push({label:'Memberships',icon:CreditCard,action:()=>onOpen('memberships')});
  }
  buttons.push({label:'Contact',icon:Mail,action:()=>onOpen('contact')});
  return <div className="lt-feature-tools">
    {buttons.map((b,i)=><button key={i} className="lt-tool-btn" onClick={b.action}><b.icon size={13}/>{b.label}</button>)}
    {itemCount===0&&<span className="lt-tool-empty">No items yet — add one in management.</span>}
  </div>;
}

function DetailModal({niche,item,cfg,data,onClose,onToast,onUpdate,onAddToCart,openModal,setForm,form,activeLesson,setActiveLesson,playing,setPlaying,tab,setTab}){
  const [qty,setQty] = useState(1);
  const isShop = niche.id==='commerce'||niche.id==='restaurant';
  const isCourse = niche.id==='coaching';
  const lessons = item.lessons || ['Welcome & overview','Core concepts','Worked example','Practice task'];
  const lesson = lessons[activeLesson] || lessons[0];
  const notes = (data.notes||[]).filter(n=>n.courseId===item.id && n.lesson===lesson);
  const primary = ()=>{
    if(isShop) onAddToCart(item,qty);
    else if(niche.id==='property') openModal('inquiry');
    else if(niche.id==='clinic'){ setForm(f=>({...f,doctor:item.name,department:item.department||''})); openModal('appointment'); }
    else if(niche.id==='restaurant') onAddToCart(item,qty);
    else if(isCourse){ onUpdate(d=>({...d,enrollments:[{id:uid('enroll'),courseId:item.id,date:new Date().toISOString()},...(d.enrollments||[])]}),'Enrolled in course'); onToast('You are enrolled. Start with lesson 1.'); }
    else if(niche.id==='hotel'||niche.id==='salon'||niche.id==='fitness') openModal('booking');
    else openModal('contact');
  };
  return <Modal title={item.name} subtitle={item.category||item.department||item.type||niche.tag} onClose={onClose} width={isCourse?720:560} footer={<>
    <button className="btn btn-light" onClick={onClose}>Close</button>
    <button className="btn btn-primary" onClick={primary}>{isShop?'Add to cart':niche.id==='property'?'Enquire':niche.id==='clinic'?'Book appointment':isCourse?'Enrol now':'Book now'} <ArrowRight size={14}/></button>
  </>}>
    <div className="lt-detail">
      <img src={item.image||img(niche.photo,900)} alt={item.name}/>
      <div className="lt-detail-body">
        <div className="lt-detail-meta"><b>{item.price}</b>{item.stock!==undefined&&<span>{item.stock} available</span>}{item.experience&&<span>{item.experience} years experience</span>}{item.capacity&&<span>Sleeps {item.capacity}</span>}{item.coach&&<span>Coach {item.coach}</span>}</div>
        <p>{item.description||niche.desc}</p>
        {isShop&&<div className="lt-qty"><span>Quantity</span><button onClick={()=>setQty(Math.max(1,qty-1))}><Minus size={13}/></button><b>{qty}</b><button onClick={()=>setQty(qty+1)}><Plus size={13}/></button></div>}
        {niche.id==='property'&&<div className="lt-detail-actions"><button className="btn btn-light" onClick={()=>openModal('visit')}><CalendarDays size={14}/> Book a site visit</button></div>}
        {isCourse&&<CourseInterface item={item} lessons={lessons} lesson={lesson} activeLesson={activeLesson} setActiveLesson={setActiveLesson} playing={playing} setPlaying={setPlaying} tab={tab} setTab={setTab} notes={notes} data={data} onUpdate={onUpdate} onToast={onToast}/>}
      </div>
    </div>
  </Modal>;
}

function CourseInterface({item,lessons,lesson,activeLesson,setActiveLesson,playing,setPlaying,tab,setTab,notes,data,onUpdate,onToast}){
  const [note,setNote] = useState('');
  const [answer,setAnswer] = useState('');
  return <div className="lt-course">
    <div className="lt-course-tabs">{['Lessons','Notes','Assignments','Tests'].map(t=><button key={t} className={tab===t?'on':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {tab==='Lessons'&&<div className="lt-course-grid">
      <div className="lt-lesson-list">{lessons.map((l,i)=><button key={l} className={i===activeLesson?'on':''} onClick={()=>{setActiveLesson(i);setPlaying(false)}}><Play size={12}/>{l}</button>)}</div>
      <div className="lt-video">
        <button className="lt-video-play" onClick={()=>setPlaying(!playing)}>{playing?<Video size={22}/>:<Play size={22}/>}</button>
        <b>{lesson}</b><span>{playing?'Playing demo lesson':'Lesson video demo — press play'}</span>
        <div className="lt-progress"><i style={{width:`${Math.round(((activeLesson+1)/lessons.length)*100)}%`}}/></div>
      </div>
    </div>}
    {tab==='Notes'&&<div className="lt-course-panel">
      <TextArea rows={4} value={note} placeholder={`Your note for ${lesson}`} onChange={setNote}/>
      <button className="btn btn-primary" onClick={()=>{if(!note.trim())return onToast('Write a note first.','error');onUpdate(d=>({...d,notes:[{id:uid('note'),courseId:item.id,lesson,text:note,date:new Date().toISOString()},...(d.notes||[])]}),'Lesson note saved');setNote('');onToast('Note saved')}}>Save note</button>
      {notes.length===0?<p className="lt-muted">No notes for this lesson yet.</p>:notes.map(n=><div className="lt-note" key={n.id}><b>{n.lesson}</b><p>{n.text}</p></div>)}
    </div>}
    {tab==='Assignments'&&<div className="lt-course-panel">
      <p className="lt-muted">Submit your assignment for {item.name}.</p>
      <TextArea rows={4} value={answer} placeholder="Paste your work or a short summary" onChange={setAnswer}/>
      <button className="btn btn-primary" onClick={()=>{if(!answer.trim())return onToast('Add your work before submitting.','error');onUpdate(d=>({...d,assignments:[{id:uid('assign'),courseId:item.id,text:answer,date:new Date().toISOString(),status:'Submitted'},...(d.assignments||[])]}),'Assignment submitted');setAnswer('');onToast('Assignment submitted')}}>Submit assignment</button>
      {(data.assignments||[]).filter(a=>a.courseId===item.id).map(a=><div className="lt-note" key={a.id}><b>{a.status}</b><p>{a.text}</p></div>)}
    </div>}
    {tab==='Tests'&&<div className="lt-course-panel">
      <p><b>Quick check:</b> Which approach keeps a website fast and accessible?</p>
      <div className="lt-test-options">{['Use semantic HTML and optimized images','Add more animations','Hide text from screen readers'].map(o=><label key={o}><input type="radio" name={`test-${item.id}`} checked={answer===o} onChange={()=>setAnswer(o)}/>{o}</label>)}</div>
      <button className="btn btn-primary" onClick={()=>{if(!answer)return onToast('Choose an answer first.','error');const score=answer.startsWith('Use semantic')?100:40;onUpdate(d=>({...d,tests:[{id:uid('test'),courseId:item.id,score,date:new Date().toISOString()},...(d.tests||[])]}),'Test submitted');onToast(`Test submitted — ${score}%`)}}>Submit test</button>
      {(data.tests||[]).filter(t=>t.courseId===item.id).map(t=><div className="lt-note" key={t.id}><b>Score: {t.score}%</b></div>)}
    </div>}
  </div>;
}

function CartModal({cart,total,form,setForm,onQty,onCheckout,onClose,onOrders}){
  return <Modal title="Your cart" subtitle="Demo checkout — no payment is taken" onClose={onClose} width={560} footer={<>
    <button className="btn btn-light" onClick={onClose}>Continue browsing</button>
    <button className="btn btn-primary" onClick={onCheckout} disabled={!cart.length}><CreditCard size={14}/> Place demo order · ₹{total.toLocaleString()}</button>
  </>}>
    {cart.length===0?<div className="lt-empty small"><ShoppingCart size={22}/><b>Your cart is empty</b><p>Add something from the collection to get started.</p></div>:<>
      <div className="lt-cart-list">{cart.map(i=><div className="lt-cart-row" key={i.id}>
        <img src={i.image} alt=""/><div><b>{i.name}</b><span>₹{money(i.price).toLocaleString()}</span></div>
        <div className="lt-qty"><button onClick={()=>onQty(i.id,-1)}><Minus size={12}/></button><b>{i.qty}</b><button onClick={()=>onQty(i.id,1)}><Plus size={12}/></button></div>
      </div>)}</div>
      <div className="lt-form-grid">
        <FieldRow label="Your name"><TextInput value={form.customerName} onChange={v=>setForm(f=>({...f,customerName:v}))} placeholder="Full name"/></FieldRow>
        <FieldRow label="Email"><TextInput type="email" value={form.customerEmail} onChange={v=>setForm(f=>({...f,customerEmail:v}))} placeholder="you@example.com"/></FieldRow>
        <FieldRow label="Delivery / contact address"><TextArea rows={2} value={form.address} onChange={v=>setForm(f=>({...f,address:v}))} placeholder="Optional for demo"/></FieldRow>
      </div>
      <button className="lt-link-btn" onClick={onOrders}><Receipt size={13}/> View order history</button>
    </>}
  </Modal>;
}

function OrdersModal({orders,onClose,onToast}){
  return <Modal title="Order history" subtitle="Demo orders are saved in this browser" onClose={onClose} width={620} footer={<button className="btn btn-light" onClick={onClose}>Close</button>}>
    {!orders.length?<div className="lt-empty small"><Receipt size={22}/><b>No orders yet</b><p>Placed demo orders will appear here.</p></div>:<div className="lt-record-list">{orders.map(o=><div className="lt-record" key={o.id}>
      <div><b>{o.id}</b><span>{new Date(o.date).toLocaleString()}</span></div>
      <div><b>{o.items.map(i=>`${i.name} ×${i.qty}`).join(', ')}</b><span>{o.name} · {o.email}</span></div>
      <div><b>₹{money(o.total).toLocaleString()}</b><span>{o.status}</span></div>
    </div>)}</div>}
  </Modal>;
}

function RecordListModal({title,records,onClose,onStatus}){
  return <Modal title={title} onClose={onClose} width={680} footer={<button className="btn btn-light" onClick={onClose}>Close</button>}>
    {!records.length?<div className="lt-empty small"><ClipboardList size={22}/><b>No records yet</b><p>New submissions will appear here.</p></div>:<div className="lt-record-list">{records.map(r=><div className="lt-record" key={r.id}>
      <div><b>{r.name||r.patient||r.customer||r.id}</b><span>{r.email||r.phone||''}</span></div>
      <div><b>{r.date||''} {r.time||''}</b><span>{r.doctor||r.item||r.service||r.property||''}</span></div>
      <div><span className="lt-status-pill"><i/>{r.status||'Requested'}</span>{onStatus&&<div className="lt-inline-actions"><button onClick={()=>onStatus(r.id,'Confirmed')}>Confirm</button><button onClick={()=>onStatus(r.id,'Cancelled')}>Cancel</button></div>}</div>
    </div>)}</div>}
  </Modal>;
}

function InquiryModal({item,form,setForm,onSubmit,onToast,onClose}){
  return <Modal title="Property inquiry" subtitle={item?.name} onClose={onClose} footer={<button className="btn btn-primary" onClick={()=>{
    if(!form.inquiryName?.trim()||!form.inquiryEmail?.includes('@')) return onToast('Enter your name and a valid email address.','error');
    onSubmit({id:uid('inq'),property:item?.name,propertyId:item?.id,name:form.inquiryName,email:form.inquiryEmail,message:form.inquiryMessage||'',date:new Date().toISOString(),status:'New'});
  }}>Send inquiry</button>}>
    <div className="lt-form-grid">
      <FieldRow label="Name"><TextInput value={form.inquiryName} onChange={v=>setForm(f=>({...f,inquiryName:v}))} placeholder="Your name"/></FieldRow>
      <FieldRow label="Email"><TextInput type="email" value={form.inquiryEmail} onChange={v=>setForm(f=>({...f,inquiryEmail:v}))} placeholder="you@example.com"/></FieldRow>
      <FieldRow label="Message"><TextArea rows={3} value={form.inquiryMessage} onChange={v=>setForm(f=>({...f,inquiryMessage:v}))} placeholder="I would like to know more about this property"/></FieldRow>
    </div>
  </Modal>;
}

function VisitModal({item,form,setForm,onSubmit,onToast,onClose}){
  return <Modal title="Book a site visit" subtitle={item?.name} onClose={onClose} footer={<button className="btn btn-primary" onClick={()=>{
    if(!form.visitName?.trim()||!form.visitDate) return onToast('Enter your name and choose a preferred date.','error');
    onSubmit({id:uid('visit'),property:item?.name,name:form.visitName,date:form.visitDate,time:form.visitTime||'11:00',status:'Requested'});
  }}>Request visit</button>}>
    <div className="lt-form-grid">
      <FieldRow label="Your name"><TextInput value={form.visitName} onChange={v=>setForm(f=>({...f,visitName:v}))}/></FieldRow>
      <FieldRow label="Preferred date"><TextInput type="date" min={today()} value={form.visitDate} onChange={v=>setForm(f=>({...f,visitDate:v}))}/></FieldRow>
      <FieldRow label="Preferred time"><TextInput type="time" value={form.visitTime||'11:00'} onChange={v=>setForm(f=>({...f,visitTime:v}))}/></FieldRow>
    </div>
  </Modal>;
}

function AppointmentModal({item,data,form,setForm,onSubmit,onToast,onClose}){
  const departments = [...new Set((data.doctors||[]).map(d=>d.department).filter(Boolean))];
  return <Modal title="Book an appointment" subtitle={item?.name} onClose={onClose} footer={<button className="btn btn-primary" onClick={()=>{
    if(!form.patientName?.trim()||!form.appointmentDate||!form.doctor) return onToast('Enter a patient name, choose a doctor and select a date.','error');
    onSubmit({id:uid('appt'),patient:form.patientName,phone:form.patientPhone||'',age:form.patientAge||'',doctor:form.doctor,department:form.department||'',date:form.appointmentDate,time:form.appointmentTime||'10:00',reason:form.reason||'',status:'Requested'});
  }}>Confirm appointment</button>}>
    <div className="lt-form-grid">
      <FieldRow label="Doctor"><Select value={form.doctor||item?.name||''} onChange={v=>setForm(f=>({...f,doctor:v}))} options={(data.doctors||[]).map(d=>({id:d.name,label:d.name}))} placeholder="Choose a doctor"/></FieldRow>
      <FieldRow label="Department"><Select value={form.department||''} onChange={v=>setForm(f=>({...f,department:v}))} options={departments.length?departments:['General Medicine','Cardiology','Paediatrics']} placeholder="Select department"/></FieldRow>
      <FieldRow label="Patient name"><TextInput value={form.patientName} onChange={v=>setForm(f=>({...f,patientName:v}))}/></FieldRow>
      <FieldRow label="Phone"><TextInput value={form.patientPhone} onChange={v=>setForm(f=>({...f,patientPhone:v}))}/></FieldRow>
      <FieldRow label="Age"><TextInput type="number" min="0" max="120" value={form.patientAge} onChange={v=>setForm(f=>({...f,patientAge:v}))}/></FieldRow>
      <FieldRow label="Date"><TextInput type="date" min={today()} value={form.appointmentDate} onChange={v=>setForm(f=>({...f,appointmentDate:v}))}/></FieldRow>
      <FieldRow label="Time"><TextInput type="time" value={form.appointmentTime||'10:00'} onChange={v=>setForm(f=>({...f,appointmentTime:v}))}/></FieldRow>
      <FieldRow label="Reason"><TextArea rows={2} value={form.reason} onChange={v=>setForm(f=>({...f,reason:v}))}/></FieldRow>
    </div>
  </Modal>;
}

function ReservationModal({form,setForm,onSubmit,onToast,onClose}){
  return <Modal title="Table reservation" onClose={onClose} footer={<button className="btn btn-primary" onClick={()=>{
    if(!form.reserveName?.trim()||!form.reserveDate) return onToast('Enter your name and choose a reservation date.','error');
    onSubmit({id:uid('res'),name:form.reserveName,phone:form.reservePhone||'',guests:form.reserveGuests||2,date:form.reserveDate,time:form.reserveTime||'19:00',status:'Requested'});
  }}>Request table</button>}>
    <div className="lt-form-grid">
      <FieldRow label="Name"><TextInput value={form.reserveName} onChange={v=>setForm(f=>({...f,reserveName:v}))}/></FieldRow>
      <FieldRow label="Phone"><TextInput value={form.reservePhone} onChange={v=>setForm(f=>({...f,reservePhone:v}))}/></FieldRow>
      <FieldRow label="Guests"><Select value={form.reserveGuests||'2'} onChange={v=>setForm(f=>({...f,reserveGuests:v}))} options={['1','2','3','4','5','6','8']}/></FieldRow>
      <FieldRow label="Date"><TextInput type="date" min={today()} value={form.reserveDate} onChange={v=>setForm(f=>({...f,reserveDate:v}))}/></FieldRow>
      <FieldRow label="Time"><TextInput type="time" value={form.reserveTime||'19:00'} onChange={v=>setForm(f=>({...f,reserveTime:v}))}/></FieldRow>
    </div>
  </Modal>;
}

function BookingModal({item,niche,form,setForm,onSubmit,onToast,onClose}){
  const isHotel = niche.id==='hotel';
  return <Modal title={isHotel?'Reserve your stay':niche.id==='salon'?'Book your visit':'Book your class'} subtitle={item?.name} onClose={onClose} footer={<button className="btn btn-primary" onClick={()=>{
    if(!form.guestName?.trim()||!form.bookDate) return onToast('Enter a name and choose a date.','error');
    onSubmit({id:uid('book'),item:item?.name,name:form.guestName,email:form.guestEmail||'',phone:form.guestPhone||'',date:form.bookDate,endDate:form.endDate||'',guests:form.guestCount||1,staff:form.staff||'',status:'Confirmed'});
  }}>Confirm booking</button>}>
    <div className="lt-form-grid">
      <FieldRow label={isHotel?'Primary guest':'Your name'}><TextInput value={form.guestName} onChange={v=>setForm(f=>({...f,guestName:v}))}/></FieldRow>
      <FieldRow label="Email"><TextInput type="email" value={form.guestEmail} onChange={v=>setForm(f=>({...f,guestEmail:v}))}/></FieldRow>
      <FieldRow label="Phone"><TextInput value={form.guestPhone} onChange={v=>setForm(f=>({...f,guestPhone:v}))}/></FieldRow>
      <FieldRow label={isHotel?'Check-in':'Date'}><TextInput type="date" min={today()} value={form.bookDate} onChange={v=>setForm(f=>({...f,bookDate:v}))}/></FieldRow>
      {isHotel&&<FieldRow label="Check-out"><TextInput type="date" min={form.bookDate||today()} value={form.endDate} onChange={v=>setForm(f=>({...f,endDate:v}))}/></FieldRow>}
      <FieldRow label="Guests"><Select value={form.guestCount||'1'} onChange={v=>setForm(f=>({...f,guestCount:v}))} options={['1','2','3','4','5','6']}/></FieldRow>
      {niche.id==='salon'&&<FieldRow label="Preferred artist"><Select value={form.staff||''} onChange={v=>setForm(f=>({...f,staff:v}))} options={['Aanya','Riya','Meera']} placeholder="No preference"/></FieldRow>}
    </div>
  </Modal>;
}

function CheckInModal({records,onClose,onStatus}){
  return <Modal title="Check-in / check-out" subtitle="Demo guest management" onClose={onClose} width={680} footer={<button className="btn btn-light" onClick={onClose}>Close</button>}>
    {!records.length?<div className="lt-empty small"><BedDouble size={22}/><b>No bookings yet</b><p>Create a booking from a listing first.</p></div>:<div className="lt-record-list">{records.map(r=><div className="lt-record" key={r.id}>
      <div><b>{r.name}</b><span>{r.item}</span></div>
      <div><b>{r.date}</b><span>{r.endDate?`to ${r.endDate}`:''} · {r.guests} guest(s)</span></div>
      <div><span className="lt-status-pill"><i/>{r.status}</span><div className="lt-inline-actions"><button onClick={()=>onStatus(r.id,'Checked in')}>Check in</button><button onClick={()=>onStatus(r.id,'Checked out')}>Check out</button></div></div>
    </div>)}</div>}
  </Modal>;
}

function ManageModal({niche,items,collectionKey,onClose,onUpdate,onToast,onAskConfirm}){
  const [draft,setDraft] = useState({name:'',price:'',description:'',category:''});
  const [editing,setEditing] = useState(null);
  const add = ()=>{
    if(!draft.name.trim()||!draft.price.trim()) return onToast('Add a name and price.','error');
    const record = {...draft,id:uid('item'),image:img(niche.photo,700),stock:10,active:true};
    onUpdate(d=>({...d,[collectionKey]:editing?(d[collectionKey]||[]).map(i=>i.id===editing?{...i,...record}:i):[record,...(d[collectionKey]||[])]}),editing?'Item updated':'Item added');
    setDraft({name:'',price:'',description:'',category:''});setEditing(null);onToast(editing?'Item updated':'Item added');
  };
  return <Modal title={`${niche.name} management`} subtitle="Add, edit or remove listings in this demo" onClose={onClose} width={720} footer={<button className="btn btn-light" onClick={onClose}>Done</button>}>
    <div className="lt-manage-form">
      <FieldRow label="Name"><TextInput value={draft.name} onChange={v=>setDraft(d=>({...d,name:v}))}/></FieldRow>
      <FieldRow label="Price / detail"><TextInput value={draft.price} onChange={v=>setDraft(d=>({...d,price:v}))}/></FieldRow>
      <FieldRow label="Category"><TextInput value={draft.category} onChange={v=>setDraft(d=>({...d,category:v}))}/></FieldRow>
      <FieldRow label="Description"><TextInput value={draft.description} onChange={v=>setDraft(d=>({...d,description:v}))}/></FieldRow>
      <button className="btn btn-primary" onClick={add}>{editing?'Save changes':'Add item'}</button>
      {editing&&<button className="btn btn-light" onClick={()=>{setEditing(null);setDraft({name:'',price:'',description:'',category:''})}}>Cancel edit</button>}
    </div>
    <div className="lt-record-list">{items.map(i=><div className="lt-record" key={i.id}>
      <div><b>{i.name}</b><span>{i.category||niche.tag}</span></div><div><b>{i.price}</b><span>{i.stock??'—'} in stock</span></div>
      <div className="lt-inline-actions"><button onClick={()=>{setEditing(i.id);setDraft({name:i.name,price:i.price,description:i.description||'',category:i.category||''})}}>Edit</button><button onClick={()=>onAskConfirm({title:'Remove item?',message:`Remove ${i.name} from this project?`,action:()=>onUpdate(d=>({...d,[collectionKey]:(d[collectionKey]||[]).filter(x=>x.id!==i.id)}),'Item removed')})}>Remove</button></div>
    </div>)}</div>
  </Modal>;
}

function StudentDashboard({data,courses,onClose,onOpen}){
  const enrollments = data.enrollments||[];
  return <Modal title="Student dashboard" subtitle="Your learning progress" onClose={onClose} footer={<button className="btn btn-light" onClick={onClose}>Close</button>}>
    {!enrollments.length?<div className="lt-empty small"><GraduationCap size={22}/><b>No courses yet</b><p>Enrol in a course to see it here.</p></div>:<div className="lt-record-list">{enrollments.map(e=>{
      const course = courses.find(c=>c.id===e.courseId);
      return <div className="lt-record" key={e.id}><div><b>{course?.name||'Course'}</b><span>Enrolled {new Date(e.date).toLocaleDateString()}</span></div><div className="lt-progress"><i style={{width:`${course?.progress||0}%`}}/></div><button className="btn btn-light" onClick={()=>course&&onOpen(course)}>Continue</button></div>;
    })}</div>}
  </Modal>;
}

function MembershipModal({form,setForm,records,onSubmit,onToast,onClose}){
  return <Modal title="Gym memberships" subtitle="Demo membership signup" onClose={onClose} width={620} footer={<button className="btn btn-primary" onClick={()=>{
    if(!form.memberName?.trim()||!form.memberPlan) return onToast('Enter a member name and choose a plan.','error');
    onSubmit({id:uid('member'),name:form.memberName,email:form.memberEmail||'',plan:form.memberPlan,date:new Date().toISOString(),status:'Active'});
  }}>Add membership</button>}>
    <div className="lt-form-grid">
      <FieldRow label="Member name"><TextInput value={form.memberName} onChange={v=>setForm(f=>({...f,memberName:v}))}/></FieldRow>
      <FieldRow label="Email"><TextInput type="email" value={form.memberEmail} onChange={v=>setForm(f=>({...f,memberEmail:v}))}/></FieldRow>
      <FieldRow label="Plan"><Select value={form.memberPlan||''} onChange={v=>setForm(f=>({...f,memberPlan:v}))} options={['Monthly','Quarterly','Annual','Personal training']} placeholder="Choose a plan"/></FieldRow>
    </div>
    {!records.length?<p className="lt-muted">No memberships yet.</p>:<div className="lt-record-list">{records.map(r=><div className="lt-record" key={r.id}><div><b>{r.name}</b><span>{r.email}</span></div><div><b>{r.plan}</b><span>{r.status}</span></div></div>)}</div>}
  </Modal>;
}

function ContactModal({form,setForm,onSubmit,onToast,onClose}){
  return <Modal title="Contact this business" onClose={onClose} footer={<button className="btn btn-primary" onClick={()=>{
    if(!form.contactName?.trim()||!form.contactEmail?.includes('@')) return onToast('Enter your name and a valid email address.','error');
    onSubmit({id:uid('msg'),name:form.contactName,email:form.contactEmail,message:form.contactMessage||'',date:new Date().toISOString(),status:'New'});
  }}>Send message</button>}>
    <div className="lt-form-grid">
      <FieldRow label="Name"><TextInput value={form.contactName} onChange={v=>setForm(f=>({...f,contactName:v}))}/></FieldRow>
      <FieldRow label="Email"><TextInput type="email" value={form.contactEmail} onChange={v=>setForm(f=>({...f,contactEmail:v}))}/></FieldRow>
      <FieldRow label="Message"><TextArea rows={4} value={form.contactMessage} onChange={v=>setForm(f=>({...f,contactMessage:v}))}/></FieldRow>
    </div>
  </Modal>;
}
