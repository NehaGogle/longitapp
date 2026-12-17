import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Compass, Leaf, Mail, Menu, Moon, Sun, Users, Utensils, Waves, X } from 'lucide-react';
import { DEFAULT_CONFIG, uid } from '../data.js';
import { imageTransform, objectPosition } from '../image.js';
import { StayBooking, StayComparison, StayDateFields, StayReceipt, StayRoomDetails, StayRoomPhoto, StayTracker } from './StayDialogs.jsx';
import { availableStayUnits, bookStay, makeStayReference, nightCount, STAY_HERO, stayCapacity, stayDateLabel, stayList, stayMoney, stayRate, stayRef, stayToday, updateStayStatus } from './stayData.js';
import { STAY_BRAND, STAY_DEFAULTS, STAY_TYPES } from './stayRooms.js';

const emptySearch = {date:'',endDate:'',guests:'2'};
const experiences = [
  {icon:Waves,title:'Infinity pool',body:'A sea-facing pool terrace with space to slow down between swims.'},
  {icon:Utensils,title:'Coastal dining',body:'Breakfast and seasonal plates served on the open-air terrace.'},
  {icon:Leaf,title:'Wellness studio',body:'Ask the front desk about spa appointments and morning sessions.'},
  {icon:Compass,title:'Beach walks',body:'Start from the resort and explore the coastal paths at your own pace.'}
];

export default function StaySite({niche,project,cfg,data={},dark,setDark,embedded,device,previewRoute,onUpdateData,onToast}){
  const root = useRef(null);
  const [search,setSearch] = useState(emptySearch);
  const [applied,setApplied] = useState(null);
  const [category,setCategory] = useState('');
  const [sort,setSort] = useState('featured');
  const [compare,setCompare] = useState([]);
  const [dialog,setDialog] = useState(null);
  const [nav,setNav] = useState(false);
  const brand = cfg.brand || STAY_BRAND;
  const rooms = stayList(data.rooms).filter(room=>room.active!==false&&room.available!==false);
  const bookings = stayList(data.bookings);
  const sections = stayList(cfg.sections);
  const settings = cfg.sectionSettings || {};
  const roomSection = sections.includes('featured');
  const amenitiesSection = sections.includes('trust');
  const customNav = JSON.stringify(cfg.navLinks)!==JSON.stringify(DEFAULT_CONFIG.navLinks);
  const compared = rooms.filter(room=>compare.includes(room.id));
  const selected = rooms.find(room=>room.id===dialog?.roomId);
  const receipt = dialog?.kind==='receipt'&&bookings.find(booking=>stayRef(booking)===dialog.reference);
  const isDemo = previewRoute==='#/demo/hotel';

  useEffect(()=>{setSearch(emptySearch);setApplied(null);setCategory('');setSort('featured');setCompare([]);setDialog(null);setNav(false);},[project?.id]);

  const scroll = id=>{
    setNav(false);
    root.current?.querySelector(`[id="${id}"]`)?.scrollIntoView?.({block:'start'});
  };
  const open = (kind,options={})=>{setNav(false);setDialog({kind,...options});};
  const close = ()=>setDialog(null);
  const checkAvailability = event=>{
    event.preventDefault();
    if(!nightCount(search.date,search.endDate) || search.date<stayToday()){onToast?.('Choose a check-out date after check-in.','error');return;}
    setApplied(search);setCategory('');scroll('explore');
  };
  const toggleCompare = id=>{
    if(!compare.includes(id)&&compared.length>=3){onToast?.('Compare up to 3 rooms at a time.','error');return;}
    setCompare(compare.includes(id)?compare.filter(value=>value!==id):[...compared.map(room=>room.id),id]);
  };
  const submitStay = details=>{
    const reference = makeStayReference();
    const result = onUpdateData(current=>bookStay(current,details,reference),'Hotel stay booked');
    if(!stayList((result?.data || result)?.bookings).some(booking=>stayRef(booking)===reference)) return false;
    open('receipt',{reference});
    return true;
  };
  const resultRooms = rooms.filter(room=>(!category||room.type===category)&&(!applied || (stayCapacity(room)>=Number(applied.guests)&&availableStayUnits(room,applied.date,applied.endDate,bookings)>0)));
  if(sort==='price') resultRooms.sort((a,b)=>stayRate(a)-stayRate(b));
  if(sort==='capacity') resultRooms.sort((a,b)=>stayCapacity(b)-stayCapacity(a));

  return <div ref={root} className={`site sr-site${dark?' site-dark sr-dark':''}${embedded?` sr-${device}`:''}`} style={{
    '--sr-brand':cfg.accent!==niche.color?cfg.accent:undefined,
    '--sr-bg-choice':cfg.colors?.background!==DEFAULT_CONFIG.colors.background?cfg.colors?.background:undefined,
    '--sr-text-choice':cfg.colors?.text!==DEFAULT_CONFIG.colors.text?cfg.colors?.text:undefined,
    '--sr-button-choice':cfg.colors?.buttonBackground!==DEFAULT_CONFIG.colors.buttonBackground?cfg.colors?.buttonBackground:undefined,
    '--sr-button-text':cfg.colors?.buttonText,
    '--sr-body':cfg.typography?.bodyFont,
    '--sr-heading':cfg.typography?.headingFont,
    '--sr-gutter':`${cfg.layout?.containerWidth ?? 5}%`
  }}>
    <header className="sr-header"><div className="sr-wrap sr-header-inner">
      <button className="sr-brand" aria-label={`${brand} home`} onClick={()=>scroll('home')}><span>{cfg.logo?<img src={cfg.logo} alt="" style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/>:<Waves size={23}/>}</span><strong>{brand}</strong></button>
      <nav aria-label="Resort navigation" className={nav?'sr-nav-open':''}>
        {customNav?stayList(cfg.navLinks).map(link=>{
          if(['#home','#explore','#amenities','#story','#faq','#contact'].includes(link.href)) return <button key={link.id} onClick={()=>scroll(link.href.slice(1))}>{link.label}</button>;
          if(/^(https?:\/\/|mailto:)/i.test(link.href)) return <a key={link.id} href={link.href}>{link.label}</a>;
          return null;
        }):<>{roomSection&&<button onClick={()=>scroll('explore')}>Rooms & villas</button>}{amenitiesSection&&<button onClick={()=>scroll('amenities')}>Experiences</button>}{sections.includes('story')&&<button onClick={()=>scroll('story')}>Plan your stay</button>}</>}
        <button onClick={()=>open('track')}>Manage booking</button>
      </nav>
      <div className="sr-header-actions"><button className="sr-icon" aria-label="Toggle website theme" onClick={()=>setDark?.(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
        {roomSection&&<button className="sr-button sr-header-book" aria-label="Check room availability" onClick={()=>scroll(sections.includes('hero')?'availability':'explore')}><CalendarDays size={18}/><span>Check availability</span></button>}
        <button className="sr-icon sr-nav-toggle" aria-label={nav?'Close resort menu':'Open resort menu'} aria-expanded={nav} onClick={()=>setNav(!nav)}>{nav?<X size={19}/>:<Menu size={19}/>}</button></div>
    </div></header>
    <main className="sr-main" id="home">
      {sections.map((section,index)=>{
        const first = sections.indexOf(section)===index;
        const key = `${section}-${index}`;
        switch(section){
          case 'hero':return <React.Fragment key={key}><StayHero cfg={cfg} niche={niche} settings={settings.hero} onRooms={roomSection?()=>scroll('explore'):null} onAmenities={amenitiesSection?()=>scroll('amenities'):null}/>
            {first&&roomSection&&<form className="sr-wrap sr-stay-search" id="availability" aria-label="Search stay availability" onSubmit={checkAvailability}>
              <StayDateFields values={search} onChange={(field,value)=>setSearch({...search,[field]:value})}/><button className="sr-button" type="submit">Search stays <ArrowRight size={17}/></button>
            </form>}
          </React.Fragment>;
          case 'featured': return <section className="sr-wrap sr-section" key={key} id={first?'explore':undefined}>
            <div className="sr-section-head"><div><h2>{settings.featured?.title&&settings.featured.title!==DEFAULT_CONFIG.sectionSettings.featured.title?settings.featured.title:'Rooms, suites & villas'}</h2><p aria-live="polite">{applied?`${stayDateLabel(applied.date)} to ${stayDateLabel(applied.endDate)} · ${applied.guests} guests · ${resultRooms.length} matching room types`:'Compare the space, views and comforts of each stay.'}</p></div>
              {applied&&<button className="sr-link" onClick={()=>{setApplied(null);setSearch(emptySearch);}}>Clear dates</button>}
            </div>
            {settings.featured?.showFilters!==false&&<div className="sr-filter-row"><div className="sr-tabs" aria-label="Room category">{['',...STAY_TYPES.filter(type=>rooms.some(room=>room.type===type))].map(type=><button key={type} aria-pressed={category===type} onClick={()=>setCategory(type)}>{type||'All stays'}</button>)}</div>
              <label>Sort by<select value={sort} onChange={event=>setSort(event.target.value)}><option value="featured">Featured</option><option value="price">Nightly rate</option><option value="capacity">Guest capacity</option></select></label></div>}
            {compared.length>0&&<div className="sr-compare-bar"><p>{compared.length} of 3 selected</p><div className="sr-actions"><button className="sr-link" onClick={()=>setCompare([])}>Clear selection</button><button className="sr-button sr-secondary" disabled={compared.length<2} onClick={()=>open('compare')}>Compare rooms ({compared.length})</button></div></div>}
            {resultRooms.length?<div className="sr-room-grid" style={{'--sr-columns':cfg.layout?.featuredColumns || 3}}>{resultRooms.map(room=><RoomCard key={room.id} room={room} showRate={settings.featured?.showPrices!==false} selected={compare.includes(room.id)}
              onCompare={()=>toggleCompare(room.id)} onDetails={()=>open('room',{roomId:room.id})} onBook={()=>open('booking',{roomId:room.id})}/>)}</div>:<div className="sr-empty"><Waves size={24}/><p>No stays match these dates and filters.</p><button className="sr-button sr-secondary" onClick={()=>{setApplied(null);setSearch(emptySearch);setCategory('');}}>See all room types</button></div>}
          </section>;
          case 'trust': return <section className="sr-wrap sr-section sr-experiences" key={key} id={first?'amenities':undefined}><div className="sr-section-head"><div><h2>{settings.trust?.title&&settings.trust.title!==DEFAULT_CONFIG.sectionSettings.trust.title?settings.trust.title:'Resort experiences'}</h2><p>Make time for the pool, the table and the coast.</p></div></div><div>{experiences.map(({icon:Icon,title,body})=><article key={title}><Icon size={25}/><h3>{title}</h3><p>{body}</p></article>)}</div></section>;
          case 'story': return <section className="sr-wrap sr-section sr-arrival" key={key} id={first?'story':undefined}><div><h2>{settings.story?.title&&settings.story.title!==DEFAULT_CONFIG.sectionSettings.story.title?settings.story.title:'Plan your arrival'}</h2><p>{settings.story?.body&&settings.story.body!==DEFAULT_CONFIG.sectionSettings.story.body?settings.story.body:'Keep your booking reference handy. Reach the resort team for directions, transfers or a special arrival request.'}</p><button className="sr-button" onClick={()=>open('track')}>Manage your booking</button></div><dl className="sr-facts"><div><dt>Check-in</dt><dd>3:00 pm onward</dd></div><div><dt>Check-out</dt><dd>By 11:00 am</dd></div>{cfg.footerEmail&&<div><dt>Reservations desk</dt><dd><a href={`mailto:${cfg.footerEmail}`}>{cfg.footerEmail}</a></dd></div>}</dl></section>;
          case 'faq': return <section className="sr-wrap sr-section sr-faq" key={key} id={first?'faq':undefined}><h2>{settings.faq?.title&&settings.faq.title!==DEFAULT_CONFIG.sectionSettings.faq.title?settings.faq.title:'Good to know'}</h2>
            <details><summary>Which rooms work for families?</summary><p>Use the guest filter to see options for your party. Compare room layouts, capacity and amenities from the room list.</p></details>
            <details><summary>How do I manage a booking?</summary><p>Enter your reference under Manage booking to see the room, stay dates and current status.</p></details>
            <details><summary>Can I request a pickup or early arrival?</summary><p>Include a note with your booking, or contact the reservations desk to check availability.</p></details>
          </section>;
          case 'newsletter':return <StayNewsletter key={key} settings={settings.newsletter} onUpdate={onUpdateData} onToast={onToast}/>;
          case 'testimonials':return <blockquote className="sr-wrap sr-section sr-quote" key={key}>{settings.testimonials?.quote}<footer>{settings.testimonials?.author}</footer></blockquote>;
          default:return null;
        }
      })}
    </main>
    <footer className="sr-footer" id="contact"><div className="sr-wrap"><div><strong>{brand}</strong><p>{isDemo?'Sample coastal hotel and resort. Demo bookings are saved in this browser.':cfg.footerNote}</p></div><div><button onClick={()=>open('track')}>Manage booking</button>{cfg.footerEmail&&<a href={`mailto:${cfg.footerEmail}`}><Mail size={16}/>{cfg.footerEmail}</a>}</div>{cfg.developedByCredit&&<small>Developed by Longitapp</small>}</div></footer>
    {dialog?.kind==='room'&&selected&&<StayRoomDetails room={selected} selected={compare.includes(selected.id)} onCompare={()=>toggleCompare(selected.id)} onBook={()=>open('booking',{roomId:selected.id})} onClose={close}/>}
    {dialog?.kind==='compare'&&<StayComparison rooms={compared} onBook={roomId=>open('booking',{roomId})} onClose={close}/>}
    {dialog?.kind==='booking'&&selected&&<StayBooking room={selected} filters={applied || search} bookings={bookings} onBook={submitStay} onClose={close}/>}
    {receipt&&<StayReceipt booking={receipt} onTrack={reference=>open('track',{reference})} onClose={close}/>}
    {dialog?.kind==='track'&&<StayTracker bookings={bookings} initialReference={dialog.reference} onCancel={id=>onUpdateData(current=>{
      const booking = stayList(current.bookings).find(item=>item.id===id);
      return booking?.date>=stayToday()?updateStayStatus(current,id,'Cancelled'):current;
    },'Stay cancelled')} onClose={close}/>}
  </div>;
}

function StayHero({cfg,niche,settings,onRooms,onAmenities}){
  const [slide,setSlide] = useState(0);
  const slides = stayList(cfg.heroSlides);
  const active = Math.min(slide,Math.max(0,slides.length-1));
  const current = slides[active];
  const image = current?.image || cfg.heroImage || STAY_HERO;
  const position = current?.image?current.position:cfg.heroPosition;
  const title = (current?.headline!==niche.hero&&current?.headline) || cfg.headline || niche.hero;
  const subtitle = (current?.subhead!==niche.sub&&current?.subhead) || cfg.subhead || niche.sub;
  return <section className="sr-hero"><img src={image} alt={image===STAY_HERO?'Coastal resort terrace and infinity pool overlooking the sea':''} fetchpriority="high" style={{objectPosition:objectPosition(position),transform:imageTransform(position)}}/>
    <div className="sr-wrap sr-hero-copy">
      {settings?.showKicker!==false&&cfg.headerNote&&<span className="sr-kicker"><Compass size={18}/>{cfg.headerNote===DEFAULT_CONFIG.headerNote?STAY_DEFAULTS.headerNote:cfg.headerNote}</span>}
      <h1>{title===STAY_DEFAULTS.headline?<>Stay close<br/>{' '}<em>to the coast.</em></>:title}</h1><p>{subtitle}</p>
      <div className="sr-actions">{onRooms&&<button className="sr-button" onClick={onRooms}>{cfg.cta || 'Explore rooms'} <ArrowRight size={16}/></button>}{onAmenities&&<button className="sr-button sr-secondary" onClick={onAmenities}>Resort experiences</button>}</div>
    </div>
    {slides.length>1&&settings?.showPagination!==false&&<div className="sr-slider"><button className="sr-icon" aria-label="Previous slide" onClick={()=>setSlide((active+slides.length-1)%slides.length)}><ChevronLeft size={18}/></button><span>{active+1} / {slides.length}</span><button className="sr-icon" aria-label="Next slide" onClick={()=>setSlide((active+1)%slides.length)}><ChevronRight size={18}/></button></div>}
  </section>;
}

function RoomCard({room,showRate,selected,onCompare,onDetails,onBook}){
  return <article className="sr-room"><button className="sr-room-image" aria-label={`View ${room.name}`} onClick={onDetails}><StayRoomPhoto room={room}/></button>
    <div className="sr-room-content"><div className="sr-room-meta"><span>{room.view || room.type || 'Stay'}</span><span><Users size={14}/> {stayCapacity(room)} guests</span></div>
      <h3><button onClick={onDetails}>{room.name}</button></h3><p>{room.description}</p><div className="sr-room-price">{showRate&&<><strong>{stayMoney(stayRate(room))}</strong> <small>/ night</small></>}</div>
      <div className="sr-room-actions"><label><input type="checkbox" checked={selected} onChange={onCompare} aria-label={`Compare ${room.name}`}/> Compare</label><button className="sr-button sr-secondary" aria-label={`Book ${room.name}`} onClick={onBook} disabled={!availableStayUnits(room,'','',[])}>Book room</button></div>
    </div>
  </article>;
}

function StayNewsletter({settings,onUpdate,onToast}){
  return <section className="sr-wrap sr-section sr-news"><h2>{settings?.title || 'Resort updates'}</h2><form onSubmit={event=>{
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase();
    onUpdate(current=>{
      const subscribers = stayList(current.newsletter);
      return subscribers.some(item=>item.email===email)?current:{...current,newsletter:[{id:uid('sub'),email,date:new Date().toISOString()},...subscribers]};
    },'Resort newsletter signup');
    event.currentTarget.reset();onToast?.('Subscription saved.');
  }}><input aria-label="Email address" name="email" type="email" placeholder="Email address" required/><button className="sr-button" type="submit">{settings?.button || 'Subscribe'}</button></form></section>;
}
