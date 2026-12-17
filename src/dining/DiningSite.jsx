import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, Coffee, Leaf, Mail, Menu, Moon, Plus, Receipt, Search, ShoppingBag, Sun, Utensils, X } from 'lucide-react';
import { DEFAULT_CONFIG, uid } from '../data.js';
import { imageTransform, objectPosition } from '../image.js';
import { DiningDishDetails, DiningOrder, DiningReceipt, DiningReservation, DiningTracker, DishPhoto } from './DiningDialogs.jsx';
import { changeDiningCart, changeDiningStatus, DINING_HERO, diningCurrency, diningList, diningRef, diningStock, makeDiningRef, placeDiningOrder, requestDiningTable } from './diningData.js';
import { DINING_BRAND, DINING_MENUS } from './diningMenu.js';

const emptyFilters = {service:'',category:'',query:'',vegetarian:false};
const isVegetarian = dish=>['Vegetarian','Vegan'].includes(dish.diet);

export default function DiningSite({niche,project,cfg,data={},dark,setDark,embedded,device,previewRoute,onUpdateData,onToast}){
  const root = useRef(null);
  const [filters,setFilters] = useState(emptyFilters);
  const [dialog,setDialog] = useState(null);
  const [menuOpen,setMenuOpen] = useState(false);
  const dishes = diningList(data.menu).filter(dish=>dish.active!==false);
  const cart = diningList(data.cart);
  const bagCount = cart.reduce((sum,line)=>sum+(Number(line.qty) || 0),0);
  const sections = diningList(cfg.sections);
  const settings = cfg.sectionSettings || {};
  const brand = cfg.brand || DINING_BRAND;
  const hasMenu = sections.includes('featured');
  const hasStory = sections.includes('story');
  const showBag = cfg.features?.showCart!==false;
  const showTracking = cfg.features?.showOrders!==false;
  const isDemo = previewRoute==='#/demo/restaurant';
  const serviceDishes = filters.service?dishes.filter(dish=>!dish.service||dish.service===filters.service||dish.service==='All day'):dishes;
  const categories = [...new Set(serviceDishes.map(dish=>dish.category).filter(Boolean))];
  const matches = serviceDishes.filter(dish=>{
    const query = filters.query.trim().toLowerCase();
    return (!filters.category||dish.category===filters.category) && (!filters.vegetarian||isVegetarian(dish)) &&
      [dish.name,dish.description,dish.category].join(' ').toLowerCase().includes(query);
  });

  useEffect(()=>{setFilters(emptyFilters);setDialog(null);setMenuOpen(false);},[project?.id]);

  const scroll = id=>{
    setMenuOpen(false);
    root.current?.querySelector(`[id="${id}"]`)?.scrollIntoView?.({block:'start'});
  };
  const jumpMenu = service=>{setFilters({...emptyFilters,service:service || ''});scroll('explore');};
  const open = (kind,details={})=>{setMenuOpen(false);setDialog({kind,...details});};
  const close = ()=>setDialog(null);
  const quantity = (id,delta)=>{
    const before = Number(cart.find(line=>line.id===id)?.qty) || 0;
    const result = onUpdateData(current=>changeDiningCart(current,id,delta),'Order bag updated');
    const after = Number(diningList((result?.data || result)?.cart).find(line=>line.id===id)?.qty) || 0;
    if(delta>0) onToast?.(before!==after?'Added to your order.':'This item has reached its available quantity.',before!==after?'success':'error');
  };
  const submit = (type,details)=>{
    const reference = makeDiningRef(type==='orders'?'JT-O':'JT-T');
    const update = type==='orders'?placeDiningOrder:requestDiningTable;
    const result = onUpdateData(current=>update(current,details,reference),type==='orders'?'Dining order placed':'Table reservation requested');
    if(!diningList((result?.data || result)?.[type]).some(record=>diningRef(record)===reference)) return false;
    open('receipt',{type,reference});
    return true;
  };
  const selectedDish = dishes.find(dish=>dish.id===dialog?.dishId);
  const receipt = dialog?.kind==='receipt'&&diningList(data[dialog.type]).find(record=>diningRef(record)===dialog.reference);
  const customNav = JSON.stringify(cfg.navLinks)!==JSON.stringify(DEFAULT_CONFIG.navLinks);
  const style = {
    '--di-bg-choice':cfg.colors?.background!==DEFAULT_CONFIG.colors.background?cfg.colors?.background:undefined,
    '--di-ink-choice':cfg.colors?.text!==DEFAULT_CONFIG.colors.text?cfg.colors?.text:undefined,
    '--di-action':cfg.colors?.buttonBackground!==DEFAULT_CONFIG.colors.buttonBackground?cfg.colors?.buttonBackground:undefined,
    '--di-action-text':cfg.colors?.buttonText,
    '--di-accent':cfg.accent!==niche.color?cfg.accent:undefined,
    '--di-body':cfg.typography?.bodyFont,
    '--di-heading':cfg.typography?.headingFont && cfg.typography.headingFont!==DEFAULT_CONFIG.typography.headingFont?cfg.typography.headingFont:undefined,
    '--di-gutter':`${cfg.layout?.containerWidth ?? 6}%`
  };

  return <div ref={root} className={`site di-site${dark?' site-dark di-dark':''}${embedded?` di-${device}`:''}`} style={style}>
    <header className="di-header"><div className="di-container di-header-inner">
      <button className="di-brand" aria-label={`${brand} home`} onClick={()=>scroll('home')}>
        <span>{cfg.logo?<img src={cfg.logo} alt="" style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/>:<Leaf size={21}/>}</span><strong>{brand}</strong>
      </button>
      <nav aria-label="Restaurant navigation" className={menuOpen?'di-nav-open':''}>
        {customNav?diningList(cfg.navLinks).map(link=>{
          if(['#home','#explore','#story','#contact','#faq'].includes(link.href)) return <button key={link.id} onClick={()=>scroll(link.href.slice(1))}>{link.label}</button>;
          if(/^(https?:\/\/|mailto:)/i.test(link.href)) return <a key={link.id} href={link.href}>{link.label}</a>;
          return null;
        }):<>{hasMenu&&<button onClick={()=>jumpMenu()}>Menu</button>}<button onClick={()=>open('reserve')}>Reservations</button>{hasStory&&<button onClick={()=>scroll('story')}>Visit us</button>}</>}
        {showTracking&&<button onClick={()=>open('track')}>Track a booking</button>}
      </nav>
      <div className="di-header-actions">
        <button className="di-icon" aria-label="Toggle website theme" onClick={()=>setDark?.(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
        {showBag&&<button className="di-button di-bag" aria-label={`Order bag (${bagCount})`} onClick={()=>open('bag')}><ShoppingBag size={17}/><span>Order bag</span><b>{bagCount}</b></button>}
        <button className="di-icon di-menu-toggle" aria-label={menuOpen?'Close restaurant menu':'Open restaurant menu'} aria-expanded={menuOpen} onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X size={19}/>:<Menu size={19}/>}</button>
      </div>
    </div></header>
    <main className="di-main" id="home">
      {sections.map((section,index)=>{
        const first = sections.indexOf(section)===index;
        const key = `${section}-${index}`;
        switch(section){
          case 'hero': return <DiningHero key={key} brand={brand} niche={niche} cfg={cfg} settings={settings.hero} onMenu={hasMenu?()=>jumpMenu():null} onReserve={()=>open('reserve')}/>;
          case 'trust': return <div key={key} className="di-container di-quick" aria-label="Ways to dine">
            {hasMenu&&<><QuickDining icon={Coffee} title="Café menu" detail="Coffee, brunch & something sweet" onClick={()=>jumpMenu('Café')}/><QuickDining icon={Utensils} title="Dining menu" detail="Small plates & seasonal mains" onClick={()=>jumpMenu('Dining')}/></>}
            <QuickDining icon={CalendarDays} title="Book a table" detail="Lunch and evening seatings" onClick={()=>open('reserve')}/>
          </div>;
          case 'featured': return <section key={key} className="di-section di-container" id={first?'explore':undefined}>
            <div className="di-section-title"><h2>{settings.featured?.title&&settings.featured.title!==DEFAULT_CONFIG.sectionSettings.featured.title?settings.featured.title:'Explore the menu'}</h2><p aria-live="polite">{matches.length} {matches.length===1?'item':'items'}{filters.service?` on the ${filters.service.toLowerCase()} menu`:''}</p></div>
            <div className="di-filter-bar">
              {settings.featured?.showFilters!==false&&<div className="di-filter-tabs" aria-label="Menu type">{['',...DINING_MENUS].map(service=><button key={service} aria-pressed={filters.service===service} onClick={()=>setFilters({...filters,service,category:''})}>{service||'All day'}</button>)}</div>}
              {settings.featured?.showSearch!==false&&<label className="di-search"><Search size={17}/><input aria-label="Search menu" placeholder="Search menu" value={filters.query} onChange={event=>setFilters({...filters,query:event.target.value})}/></label>}
            </div>
            {settings.featured?.showFilters!==false&&<div className="di-category-row"><div className="di-category-tabs" aria-label="Dish category">{['',...categories].map(category=><button key={category} aria-pressed={filters.category===category} onClick={()=>setFilters({...filters,category})}>{category||'All dishes'}</button>)}</div><label><input type="checkbox" checked={filters.vegetarian} onChange={event=>setFilters({...filters,vegetarian:event.target.checked})}/> Vegetarian only</label></div>}
            {matches.length>0?<div className="di-menu-grid" style={{'--di-columns':cfg.layout?.featuredColumns || 3}}>{matches.map(dish=><DishCard key={dish.id} dish={dish} showPrice={settings.featured?.showPrices!==false} onDetails={()=>open('dish',{dishId:dish.id})} onAdd={showBag?()=>quantity(dish.id,1):null}/>)}</div>:<div className="di-empty"><Utensils size={25}/><p>No dishes match your selection.</p><button className="di-button di-secondary" onClick={()=>setFilters(emptyFilters)}>Clear filters</button></div>}
          </section>;
          case 'story': return <section key={key} className="di-section di-container di-visit" id={first?'story':undefined}>
            <div><h2>{settings.story?.title&&settings.story.title!==DEFAULT_CONFIG.sectionSettings.story.title?settings.story.title:`Visit ${brand}`}</h2><p>{settings.story?.body&&settings.story.body!==DEFAULT_CONFIG.sectionSettings.story.body?settings.story.body:'Drop in for a coffee or book a table for lunch or dinner.'}</p><button className="di-button" onClick={()=>open('reserve')}><CalendarDays size={17}/> Reserve a table</button></div>
            <div className="di-hours"><Clock3 size={24}/><div><strong>Table seatings</strong><p>Lunch · 11:30 am to 1:30 pm<br/>Dinner · 5:30 pm to 8:30 pm</p>{cfg.footerEmail&&<a href={`mailto:${cfg.footerEmail}`}>{cfg.footerEmail}</a>}</div></div>
          </section>;
          case 'faq': return <section key={key} className="di-section di-container di-faq" id={first?'faq':undefined}><h2>{settings.faq?.title&&settings.faq.title!==DEFAULT_CONFIG.sectionSettings.faq.title?settings.faq.title:'Before you visit'}</h2>
            <details><summary>How do I check my reservation?</summary><p>Use Track a booking and enter the reference from your table request to see its status.</p></details>
            <details><summary>Can I order for pickup or delivery?</summary><p>Choose pickup or delivery when you place a demo order. Any delivery fee appears in your bag before checkout.</p></details>
            <details><summary>Can I make a seating request?</summary><p>Add details such as a high chair or outdoor seating when you request a table.</p></details>
          </section>;
          case 'newsletter': return <DiningNewsletter key={key} settings={settings.newsletter} onUpdate={onUpdateData} notify={onToast}/>;
          case 'testimonials': return <blockquote key={key} className="di-section di-container di-quote">{settings.testimonials?.quote}<footer>{settings.testimonials?.author}</footer></blockquote>;
          default:return null;
        }
      })}
    </main>
    <footer className="di-footer" id="contact"><div className="di-container">
      <div><strong>{brand}</strong><p>{isDemo?'Sample café and bistro. Orders and reservations are saved in this browser.':cfg.footerNote}</p></div>
      <div><button onClick={()=>open('reserve')}>Reserve a table</button>{showTracking&&<button onClick={()=>open('track')}>Track a booking</button>}{cfg.footerEmail&&<a href={`mailto:${cfg.footerEmail}`}><Mail size={15}/>{cfg.footerEmail}</a>}</div>
      {cfg.developedByCredit&&<small>Developed by Longitapp</small>}
    </div></footer>
    {dialog?.kind==='dish'&&selectedDish&&<DiningDishDetails dish={selectedDish} onAdd={showBag?()=>{quantity(selectedDish.id,1);open('bag');}:null} onClose={close}/>}
    {dialog?.kind==='bag'&&<DiningOrder data={data} onQuantity={quantity} onSubmit={details=>submit('orders',details)} onClose={close}/>}
    {dialog?.kind==='reserve'&&<DiningReservation reservations={data.reservations} onSubmit={details=>submit('reservations',details)} onClose={close}/>}
    {receipt&&<DiningReceipt type={dialog.type} record={receipt} onTrack={reference=>open('track',{reference})} onClose={close}/>}
    {dialog?.kind==='track'&&<DiningTracker data={data} initialReference={dialog.reference} onCancel={(type,id)=>onUpdateData(current=>{
      if(type==='orders'&&!diningList(current.orders).some(order=>order.id===id&&order.status==='Placed')) return current;
      return changeDiningStatus(current,type,id,'Cancelled');
    },'Dining request cancelled')} onClose={close}/>}
  </div>;
}

function DiningHero({brand,niche,cfg,settings,onMenu,onReserve}){
  const [slide,setSlide] = useState(0);
  const slides = diningList(cfg.heroSlides);
  const active = Math.min(slide,Math.max(0,slides.length-1));
  const current = slides[active];
  const image = current?.image || cfg.heroImage || DINING_HERO;
  const position = current?.image?current.position:cfg.heroPosition;
  const title = (current?.headline!==niche.hero&&current?.headline) || cfg.headline || niche.hero;
  const subtitle = (current?.subhead!==niche.sub&&current?.subhead) || cfg.subhead || niche.sub;
  return <section className="di-hero"><div className="di-container di-hero-inner">
    <div className="di-hero-copy">
      {settings?.showKicker!==false&&cfg.headerNote&&<span className="di-kicker"><span aria-hidden="true"/>{cfg.headerNote===DEFAULT_CONFIG.headerNote?'All-day café & bistro':cfg.headerNote}</span>}
      <h1>{title===niche.hero?<>Good food.<br/><em>Better moments.</em></>:title}</h1><p>{subtitle}</p>
      <div className="di-actions">{onMenu&&<button className="di-button" onClick={onMenu}>{cfg.cta || 'View the menu'}<ArrowRight size={17}/></button>}<button className="di-button di-secondary" aria-label="Table reservation" onClick={onReserve}><CalendarDays size={17}/> Reserve a table</button></div>
    </div>
    <figure className="di-hero-photo"><img src={image} alt={image===DINING_HERO?`A table set for dinner inside ${brand}`:''} fetchpriority="high" style={{objectPosition:objectPosition(position),transform:imageTransform(position)}}/>
      {slides.length>1&&settings?.showPagination!==false&&<div className="di-slider"><button className="di-icon" aria-label="Previous slide" onClick={()=>setSlide((active+slides.length-1)%slides.length)}><ChevronLeft size={17}/></button><span>{active+1} / {slides.length}</span><button className="di-icon" aria-label="Next slide" onClick={()=>setSlide((active+1)%slides.length)}><ChevronRight size={17}/></button></div>}
    </figure>
  </div></section>;
}

function QuickDining({icon:Icon,title,detail,onClick}){
  return <button onClick={onClick}><span className="di-quick-icon"><Icon size={23}/></span><span><strong>{title}</strong><small>{detail}</small></span><ArrowRight size={18}/></button>;
}

function DishCard({dish,showPrice,onDetails,onAdd}){
  const available = diningStock(dish)>0;
  return <article className="di-dish"><button className="di-dish-figure" aria-label={`View ${dish.name}`} onClick={onDetails}><DishPhoto dish={dish}/></button>
    <div className="di-dish-body"><div className="di-dish-meta"><span>{dish.category || 'Menu'}</span>{dish.diet&&<span className="di-diet">{dish.diet}</span>}{dish.spicy&&<span>Spicy</span>}</div>
      <h3><button onClick={onDetails}>{dish.name}</button></h3><p>{dish.description}</p><div className="di-dish-bottom">{showPrice&&<strong>{diningCurrency(dish.price)}</strong>}
        {onAdd&&<button className="di-button di-secondary di-add" aria-label={`Add ${dish.name}`} disabled={!available} onClick={onAdd}>{available?<><Plus size={15}/> Add</>:'Sold out'}</button>}
      </div></div>
  </article>;
}

function DiningNewsletter({settings,onUpdate,notify}){
  return <section className="di-section di-container di-news"><h2>{settings?.title || 'Menu updates'}</h2><form onSubmit={event=>{
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase();
    onUpdate(current=>{
      const list = diningList(current.newsletter);
      return list.some(item=>item.email===email)?current:{...current,newsletter:[{id:uid('sub'),email,date:new Date().toISOString()},...list]};
    },'Restaurant newsletter signup');
    event.currentTarget.reset();notify?.('Subscription saved.');
  }}><input aria-label="Email address" name="email" type="email" required placeholder="Email address"/><button className="di-button" type="submit">{settings?.button || 'Subscribe'}</button></form></section>;
}
