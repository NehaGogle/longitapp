import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, Droplets, Flower2, Gem, Leaf, Mail, Menu, Moon, Scissors, Search, Sparkles, Sun, X } from 'lucide-react';
import { DEFAULT_CONFIG, uid } from '../data.js';
import { imageTransform, objectPosition } from '../image.js';
import { ArtistDetails, BeautyBooking, BeautyPhoto, BeautyReceipt, BeautyTracker, ServiceDetails } from './BeautyDialogs.jsx';
import { BEAUTY_HERO, beautyArtists, beautyDate, beautyList, beautyMoney, beautyPrice, beautyReference, makeBeautyReference, saveBeautyAppointment, serviceMinutes, updateBeautyStatus } from './beautyData.js';
import { BEAUTY_BRAND, BEAUTY_DEFAULTS } from './beautyServices.js';

const categoryIcons = {Hair:Scissors,Colour:Droplets,Skin:Flower2,Nails:Gem,Bridal:Sparkles,Treatments:Leaf};

export default function BeautySite({niche,project,cfg,data={},dark,setDark,embedded,device,previewRoute,onUpdateData,onToast}){
  const root = useRef(null);
  const [category,setCategory] = useState('');
  const [query,setQuery] = useState('');
  const [sort,setSort] = useState('featured');
  const [nav,setNav] = useState(false);
  const [dialog,setDialog] = useState(null);
  const services = beautyList(data.services).filter(service=>service.active!==false);
  const artists = beautyArtists(data).filter(artist=>artist.active!==false);
  const appointments = beautyList(data.appointments);
  const categories = [...new Set(services.map(service=>service.category).filter(Boolean))];
  const brand = cfg.brand || BEAUTY_BRAND;
  const sections = beautyList(cfg.sections);
  const settings = cfg.sectionSettings || {};
  const isDemo = previewRoute==='#/demo/salon';
  const hasMenu = sections.includes('featured');
  const canBook = services.length>0&&artists.length>0;
  const selectedService = services.find(service=>service.id===dialog?.serviceId);
  const selectedArtist = artists.find(artist=>artist.id===dialog?.artistId);
  const booking = dialog?.reference&&appointments.find(record=>beautyReference(record)===dialog.reference);
  const customNav = JSON.stringify(cfg.navLinks)!==JSON.stringify(DEFAULT_CONFIG.navLinks);

  useEffect(()=>{setCategory('');setQuery('');setSort('featured');setNav(false);setDialog(null);},[project?.id]);

  const scroll = id=>{
    setNav(false);
    root.current?.querySelector(`[id="${id}"]`)?.scrollIntoView?.({block:'start'});
  };
  const chooseCategory = value=>{setCategory(value);setQuery('');scroll('explore');};
  const open = (kind,details={})=>{setNav(false);setDialog({kind,...details});};
  const close = ()=>setDialog(null);
  const book = details=>open('booking',details);
  const submit = values=>{
    const reference = dialog.reference || makeBeautyReference();
    const result = onUpdateData(current=>saveBeautyAppointment(current,values,reference),values.id?'Salon visit rescheduled':'Salon visit booked');
    const saved = beautyList((result?.data || result)?.appointments).find(record=>beautyReference(record)===reference);
    if(!saved || saved.date!==values.date || saved.time!==values.time || saved.artistId!==values.artistId) return false;
    open('receipt',{reference});
    return true;
  };
  const reschedule = record=>{
    const service = services.find(item=>record.serviceId?item.id===record.serviceId:item.name===record.item);
    const artist = artists.find(item=>record.artistId?item.id===record.artistId:item.name===record.staff);
    if(!service){onToast?.('This service is unavailable. Contact the studio to change your visit.','error');return;}
    book({serviceId:service.id,artistId:artist?.id,reference:beautyReference(record)});
  };
  const matches = services.filter(service=>(!category||category===service.category)&&
    [service.name,service.category,service.description].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  if(sort==='price') matches.sort((a,b)=>beautyPrice(a.price)-beautyPrice(b.price));
  if(sort==='duration') matches.sort((a,b)=>serviceMinutes(a)-serviceMinutes(b));

  return <div ref={root} className={`site by-site${dark?' site-dark by-dark':''}${embedded?` by-${device}`:''}`} style={{
    '--by-accent':cfg.accent!==niche.color?cfg.accent:undefined,
    '--by-bg-choice':cfg.colors?.background!==DEFAULT_CONFIG.colors.background?cfg.colors?.background:undefined,
    '--by-ink-choice':cfg.colors?.text!==DEFAULT_CONFIG.colors.text?cfg.colors?.text:undefined,
    '--by-button-bg':cfg.colors?.buttonBackground!==DEFAULT_CONFIG.colors.buttonBackground?cfg.colors?.buttonBackground:undefined,
    '--by-button-text':cfg.colors?.buttonText,
    '--by-body':cfg.typography?.bodyFont,
    '--by-heading':cfg.typography?.headingFont!==DEFAULT_CONFIG.typography.headingFont?cfg.typography?.headingFont:undefined,
    '--by-gutter':`${cfg.layout?.containerWidth ?? 5}%`
  }}>
    <header className="by-header"><div className="by-wrap by-header-inner">
      <button className="by-brand" aria-label={`${brand} home`} onClick={()=>scroll('home')}><span>{cfg.logo?<img src={cfg.logo} alt="" style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/>:<Flower2 size={22}/>}</span><strong>{brand}</strong></button>
      <nav aria-label="Salon navigation" className={nav?'by-nav-open':''}>
        {customNav?beautyList(cfg.navLinks).map(link=>{
          if(['#home','#explore','#categories','#story','#faq','#contact'].includes(link.href)) return <button key={link.id} onClick={()=>scroll(link.href.slice(1))}>{link.label}</button>;
          if(/^(https?:\/\/|mailto:)/i.test(link.href || '')) return <a key={link.id} href={link.href}>{link.label}</a>;
          return null;
        }):<>{hasMenu&&<button onClick={()=>chooseCategory('')}>Services</button>}{sections.includes('story')&&<button onClick={()=>scroll('story')}>Our artists</button>}<button onClick={()=>scroll('contact')}>Visit studio</button></>}
        <button onClick={()=>open('track')}>Manage appointment</button>
      </nav>
      <div className="by-header-actions"><button className="by-icon" aria-label="Toggle website theme" onClick={()=>setDark?.(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
        <button className="by-button by-header-book" aria-label="Book appointment" disabled={!canBook} onClick={()=>book()}><CalendarDays size={17}/><span>Book appointment</span></button>
        <button className="by-icon by-nav-toggle" aria-label={nav?'Close salon menu':'Open salon menu'} aria-expanded={nav} onClick={()=>setNav(!nav)}>{nav?<X size={19}/>:<Menu size={19}/>}</button></div>
    </div></header>
    <main className="by-main" id="home">{sections.map((section,index)=>{
      const first = sections.indexOf(section)===index;
      const key = `${section}-${index}`;
      switch(section){
        case 'hero': return <BeautyHero key={key} cfg={cfg} niche={niche} settings={settings.hero} onBook={canBook?()=>book():null} onServices={hasMenu?()=>chooseCategory(''):null}/>;
        case 'trust': return hasMenu&&categories.length>0&&<section key={key} className="by-wrap by-categories" id={first?'categories':undefined} aria-label="Service categories">{categories.map(value=>{
          const Icon=categoryIcons[value] || Sparkles;
          return <button key={value} onClick={()=>chooseCategory(value)}><span><Icon size={23}/></span><strong>{value}</strong><ArrowRight className="by-category-arrow" size={16}/></button>;
        })}</section>;
        case 'featured': return <section key={key} className="by-wrap by-section" id={first?'explore':undefined}>
          <div className="by-section-head"><div><h2>{settings.featured?.title&&settings.featured.title!==DEFAULT_CONFIG.sectionSettings.featured.title?settings.featured.title:'The service menu'}</h2><p aria-live="polite">{matches.length} {matches.length===1?'service':'services'}{category?` in ${category.toLowerCase()}`:''}</p></div>{(query||category)&&<button className="by-link" onClick={()=>{setCategory('');setQuery('');}}>Clear filters</button>}</div>
          <div className="by-filters">
            {settings.featured?.showFilters!==false&&<div className="by-tabs" aria-label="Filter services">{['',...categories].map(value=><button key={value} aria-pressed={category===value} onClick={()=>setCategory(value)}>{value||'All services'}</button>)}</div>}
            <div className="by-search-controls">{settings.featured?.showSearch!==false&&<label className="by-search"><Search size={16}/><input aria-label="Search services" value={query} placeholder="Search services" onChange={event=>setQuery(event.target.value)}/></label>}
              {settings.featured?.showFilters!==false&&<label><span>Sort by</span><select aria-label="Sort services" value={sort} onChange={event=>setSort(event.target.value)}><option value="featured">Featured</option><option value="price">Price</option><option value="duration">Duration</option></select></label>}</div>
          </div>
          {matches.length?<div className="by-services" style={{'--by-columns':cfg.layout?.featuredColumns || 3}}>{matches.map(service=><ServiceCard key={service.id} service={service} showPrice={settings.featured?.showPrices!==false} onDetails={()=>open('service',{serviceId:service.id})} onBook={canBook?()=>book({serviceId:service.id}):null}/>)}</div>:
            <div className="by-empty"><Scissors size={23}/><p>No services match those filters.</p><button className="by-button by-secondary" onClick={()=>{setCategory('');setQuery('');}}>See all services</button></div>}
        </section>;
        case 'story': return <section key={key} className="by-wrap by-section by-team" id={first?'story':undefined}><div className="by-section-head"><div><h2>{settings.story?.title&&settings.story.title!==DEFAULT_CONFIG.sectionSettings.story.title?settings.story.title:'Meet your artists'}</h2><p>{settings.story?.body&&settings.story.body!==DEFAULT_CONFIG.sectionSettings.story.body?settings.story.body:'Choose an artist for your visit or see what each person specialises in.'}</p></div></div>
          <div className="by-team-grid">{artists.map(artist=><article key={artist.id}><BeautyPhoto item={artist} portrait/><div><h3>{artist.name}</h3><span>{artist.role}</span>{artist.categories?.length>0&&<p>{artist.categories.join(' · ')}</p>}<button className="by-link" onClick={()=>open('artist',{artistId:artist.id})}>View {artist.name}’s profile</button></div></article>)}</div></section>;
        case 'faq': return <section key={key} className="by-wrap by-section by-faq" id={first?'faq':undefined}><h2>{settings.faq?.title&&settings.faq.title!==DEFAULT_CONFIG.sectionSettings.faq.title?settings.faq.title:'Before your visit'}</h2>
          <details><summary>Can I choose my artist?</summary><p>Yes. Select a service first and the booking form will show the artists who offer it.</p></details>
          <details><summary>How do I change my appointment?</summary><p>Enter the reference under Manage appointment to view, reschedule or cancel an upcoming visit.</p></details>
          <details><summary>Can I request a bridal look?</summary><p>Choose Bridal Beauty Trial and use the notes field to share the look you would like to try with your artist.</p></details>
        </section>;
        case 'newsletter': return <BeautyNewsletter key={key} settings={settings.newsletter} onUpdate={onUpdateData} notify={onToast}/>;
        case 'testimonials': return <blockquote key={key} className="by-wrap by-section by-quote">{settings.testimonials?.quote}<footer>{settings.testimonials?.author}</footer></blockquote>;
        default:return null;
      }
    })}</main>
    <footer className="by-footer" id="contact"><div className="by-wrap"><div><strong>{brand}</strong><p>{isDemo?'Sample salon & beauty studio. Demo appointments are saved in this browser.':cfg.footerNote}</p></div><div><strong>Studio hours</strong><p>Mon–Sat · 10 am to 7 pm</p>{cfg.footerEmail&&<a href={`mailto:${cfg.footerEmail}`}><Mail size={16}/>{cfg.footerEmail}</a>}</div><div><button onClick={()=>open('track')}>Manage appointment</button>{canBook&&<button onClick={()=>book()}>Book a visit</button>}</div>{cfg.developedByCredit&&<small>Developed by Longitapp</small>}</div></footer>
    {dialog?.kind==='service'&&selectedService&&<ServiceDetails service={selectedService} onBook={()=>book({serviceId:selectedService.id})} onClose={close}/>}
    {dialog?.kind==='artist'&&selectedArtist&&<ArtistDetails artist={selectedArtist} services={services} onBook={()=>book({artistId:selectedArtist.id})} onClose={close}/>}
    {dialog?.kind==='booking'&&<BeautyBooking services={services} artists={artists} appointments={appointments} initialService={selectedService} initialArtist={selectedArtist} previous={booking} onBook={submit} onClose={close}/>}
    {dialog?.kind==='receipt'&&booking&&<BeautyReceipt record={booking} onManage={reference=>open('track',{reference})} onClose={close}/>}
    {dialog?.kind==='track'&&<BeautyTracker appointments={appointments} initialReference={dialog.reference} onReschedule={reschedule} onCancel={record=>onUpdateData(current=>record.date>=beautyDate()?updateBeautyStatus(current,record.id,'Cancelled'):current,'Salon visit cancelled')} onClose={close}/>}
  </div>;
}

function BeautyHero({cfg,niche,settings,onBook,onServices}){
  const [slide,setSlide] = useState(0);
  const slides = beautyList(cfg.heroSlides);
  const active = Math.min(slide,Math.max(0,slides.length-1));
  const current = slides[active];
  const image = current?.image || cfg.heroImage || BEAUTY_HERO;
  const position = current?.image?current.position:cfg.heroPosition;
  const title = (current?.headline!==niche.hero&&current?.headline) || cfg.headline || niche.hero;
  const subtitle = (current?.subhead!==niche.sub&&current?.subhead) || cfg.subhead || niche.sub;
  return <section className="by-hero"><div className="by-wrap by-hero-inner"><div className="by-hero-copy">
    {settings?.showKicker!==false&&cfg.headerNote&&<span className="by-kicker"><Flower2 size={18}/>{cfg.headerNote===DEFAULT_CONFIG.headerNote?BEAUTY_DEFAULTS.headerNote:cfg.headerNote}</span>}
    <h1>{title===BEAUTY_DEFAULTS.headline?<>Make time<br/>{' '}<em>for yourself.</em></>:title}</h1><p>{subtitle}</p>
    <div className="by-actions">{onBook&&<button className="by-button" onClick={onBook}>{cfg.cta || 'Book your visit'} <ArrowRight size={17}/></button>}{onServices&&<button className="by-button by-secondary" onClick={onServices}>Explore services</button>}</div>
  </div><figure className="by-hero-photo"><img src={image} alt={image===BEAUTY_HERO?'A hair stylist finishing a client’s style at the salon':''} fetchpriority="high" style={{objectPosition:objectPosition(position),transform:imageTransform(position)}}/>
    {slides.length>1&&settings?.showPagination!==false&&<div className="by-slider"><button className="by-icon" aria-label="Previous slide" onClick={()=>setSlide((active+slides.length-1)%slides.length)}><ChevronLeft size={17}/></button><span>{active+1} / {slides.length}</span><button className="by-icon" aria-label="Next slide" onClick={()=>setSlide((active+1)%slides.length)}><ChevronRight size={17}/></button></div>}
  </figure></div></section>;
}

function ServiceCard({service,showPrice,onDetails,onBook}){
  return <article className="by-service"><button className="by-service-image" aria-label={`View ${service.name}`} onClick={onDetails}><BeautyPhoto item={service}/></button><div className="by-service-body"><div className="by-service-meta"><span>{service.category || 'Salon service'}</span><span><Clock3 size={14}/> {serviceMinutes(service)} min</span></div>
    <h3><button onClick={onDetails}>{service.name}</button></h3><p>{service.description}</p><div className="by-service-actions">{showPrice&&<strong>{beautyMoney(service.price)}</strong>}{onBook&&<button className="by-button by-secondary" aria-label={`Book ${service.name}`} onClick={onBook}>Book service</button>}</div></div></article>;
}

function BeautyNewsletter({settings,onUpdate,notify}){
  return <section className="by-wrap by-section by-news"><h2>{settings?.title || 'Studio updates'}</h2><form onSubmit={event=>{
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase();
    onUpdate(current=>{
      const subscribers = beautyList(current.newsletter);
      return subscribers.some(item=>item.email===email)?current:{...current,newsletter:[{id:uid('sub'),email,date:new Date().toISOString()},...subscribers]};
    },'Studio newsletter signup');
    event.currentTarget.reset();notify?.('Subscription saved.');
  }}><input aria-label="Email address" name="email" type="email" placeholder="Email address" required/><button className="by-button" type="submit">{settings?.button || 'Subscribe'}</button></form></section>;
}
