import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Bath, BedDouble, Bookmark, Building2, CalendarDays, Check,
  ChevronLeft, ChevronRight, Columns3, Heart, House, Mail, MapPin, Maximize,
  Menu, Moon, Search, SlidersHorizontal, Sun, X
} from 'lucide-react';
import { DEFAULT_CONFIG, uid } from '../data.js';
import { imageTransform, objectPosition } from '../image.js';
import { Modal } from '../ui.jsx';
import {
  asList, EMPTY_PROPERTY_FILTERS, filterProperties, normalizePropertySearch, PROPERTY_BUDGETS,
  PROPERTY_HERO_IMAGE, propertyLocation, propertyMode, propertyNeighbourhoods, propertyPriceLabel, propertySearchLabel
} from './propertyData.js';
import { CompareControl, PropertyComparison, PropertyNeighbourhoods, SavedPropertySearches } from './PropertyDiscovery.jsx';

const FILTER_MODES = [['sale','Buy'],['rent','Rent']];
const DEFAULT_LINKS = DEFAULT_CONFIG.navLinks;
const COMPARE_LIMIT = 3;

export default function PropertySite({niche,project,cfg,data,dark,setDark,embedded,device,onToast,onUpdateData,previewRoute}){
  const root = useRef(null);
  const [filters,setFilters] = useState(EMPTY_PROPERTY_FILTERS);
  const [draft,setDraft] = useState(EMPTY_PROPERTY_FILTERS);
  const [sort,setSort] = useState('recommended');
  const [shortlist,setShortlist] = useState(false);
  const [comparison,setComparison] = useState([]);
  const [dialog,setDialog] = useState(null);
  const [menu,setMenu] = useState(false);
  const properties = asList(data?.properties).filter(item=>item && item.active!==false);
  const saved = new Set(asList(data?.savedProperties));
  const savedSearches = asList(data?.savedPropertySearches).filter(search=>search?.id && search.filters);
  const comparedProperties = comparison.map(id=>properties.find(property=>property.id===id)).filter(Boolean);
  const areas = propertyNeighbourhoods(properties);
  const savedCount = properties.filter(property=>saved.has(property.id)).length;
  const sections = asList(cfg.sections);
  const settings = cfg.sectionSettings || {};
  const hasListings = sections.includes('featured');
  const hasHero = sections.includes('hero');
  const showPrices = settings.featured?.showPrices!==false;
  const showFilters = settings.featured?.showFilters!==false;
  const showSearch = settings.featured?.showSearch!==false;
  const results = filterProperties(properties,filters,sort,shortlist?saved:null);
  const brand = cfg.brand || 'Palm Estates';
  const isDemo = previewRoute==='#/demo/property';
  const searchSummary = !shortlist && propertySearchLabel(filters);
  const isSearchSaved = savedSearches.some(search=>JSON.stringify(normalizePropertySearch(search.filters))===JSON.stringify(filters));

  useEffect(()=>{
    setFilters(EMPTY_PROPERTY_FILTERS);setDraft(EMPTY_PROPERTY_FILTERS);setSort('recommended');
    setDialog(null);setShortlist(false);setMenu(false);setComparison([]);
  },[project?.id]);

  const scrollTo = id=>{
    setMenu(false);
    root.current?.querySelector(`[id="${id}"]`)?.scrollIntoView?.({block:'start'});
  };
  const applyFilters = next=>{
    const search = normalizePropertySearch(next);
    setDraft(search);setFilters(search);setShortlist(false);setSort('recommended');
    scrollTo('explore');
  };
  const browse = mode=>applyFilters({...EMPTY_PROPERTY_FILTERS,mode});
  const browseArea = (area,mode)=>applyFilters({...EMPTY_PROPERTY_FILTERS,mode,areaKey:area.id,query:area.location});
  const showShortlist = ()=>{
    setFilters({...EMPTY_PROPERTY_FILTERS,mode:''});setShortlist(true);setSort('recommended');
    scrollTo('explore');
  };
  const toggleSaved = property=>onUpdateData?.(current=>{
    const ids = asList(current.savedProperties);
    const next = ids.includes(property.id)?ids.filter(id=>id!==property.id):[...ids,property.id];
    return {...current,savedProperties:next};
  },saved.has(property.id)?'Property removed from shortlist':'Property saved to shortlist');
  const toggleComparison = property=>{
    if(!comparison.includes(property.id) && comparedProperties.length>=COMPARE_LIMIT){onToast?.('Choose up to three properties to compare.','error');return;}
    const ids = comparedProperties.map(item=>item.id);
    setComparison(ids.includes(property.id)?ids.filter(id=>id!==property.id):[...ids,property.id]);
  };
  const saveSearch = ()=>{
    const entry = {id:uid('property-search'),filters,label:searchSummary};
    onUpdateData?.(current=>{
      const searches = asList(current.savedPropertySearches);
      if(searches.some(search=>JSON.stringify(normalizePropertySearch(search.filters))===JSON.stringify(filters))) return current;
      return {...current,savedPropertySearches:[entry,...searches]};
    },'Property search saved');
    onToast?.('Search saved in this browser.');
  };
  const removeSearch = id=>onUpdateData?.(current=>({...current,savedPropertySearches:asList(current.savedPropertySearches).filter(search=>search.id!==id)}),'Saved property search removed');
  const openRequest = (kind,property)=>{setMenu(false);setDialog({kind,property});};
  const submitRequest = (key,record)=>{
    onUpdateData?.(current=>({...current,[key]:[record,...asList(current[key])]}),key==='visits'?'Site visit requested':'Property inquiry received');
    setDialog(null);
    onToast?.(key==='visits'?'Visit request saved.':'Your inquiry was saved.');
  };

  const search = <PropertySearch properties={properties} draft={draft} onDraft={setDraft} onSubmit={()=>applyFilters(draft)} showFilters={showFilters} showSearch={showSearch}/>;
  const link = ({id,label,href})=>{
    const internal = ['#home','#explore','#neighbourhoods','#story','#contact','#faq'].includes(href);
    if(internal) return <button key={id} onClick={()=>scrollTo(href.slice(1))}>{label}</button>;
    if(/^https?:\/\//i.test(href || '') || /^mailto:/i.test(href || '')) return <a key={id} href={href}>{label}</a>;
    return null;
  };
  const customNavigation = JSON.stringify(cfg.navLinks) !== JSON.stringify(DEFAULT_LINKS);
  const selected = dialog?.property && properties.find(item=>item.id===dialog.property.id);

  return <div ref={root} className={`re-site${dark?' re-dark':''}${embedded?` re-embedded re-device-${device}`:''}`} style={{
    '--re-brand':cfg.accent===niche.color?'#1c4839':cfg.accent || '#1c4839',
    '--re-body':cfg.typography?.bodyFont ? `'${cfg.typography.bodyFont}'` : undefined,
    '--re-heading':cfg.typography?.headingFont && cfg.typography.headingFont!==DEFAULT_CONFIG.typography.headingFont ? `'${cfg.typography.headingFont}'` : undefined,
    '--re-gutter':`${cfg.layout?.containerWidth ?? 5}%`
  }}>
    <header className="re-header">
      <div className="re-header-inner">
        <button className="re-logo" aria-label={`${brand} home`} onClick={()=>scrollTo('home')}>
          <span>{cfg.logo?<img src={cfg.logo} alt="" style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/>:<Building2 size={23}/>}</span><b>{brand}</b>
        </button>
        <nav className={menu?'open':''} aria-label="Property navigation">
          {customNavigation ? asList(cfg.navLinks).map(link) : <>
            {hasListings&&<><button onClick={()=>browse('sale')}>Buy</button><button onClick={()=>browse('rent')}>Rent</button></>}
            {hasListings&&areas.length>0&&<button onClick={()=>scrollTo('neighbourhoods')}>Neighbourhoods</button>}
            {sections.includes('story')&&<button onClick={()=>scrollTo('story')}>About us</button>}
            <button onClick={()=>scrollTo('contact')}>Contact</button>
          </>}
        </nav>
        <div className="re-header-actions">
          {hasListings&&<button className="re-icon re-saved-toggle" aria-label={`Open shortlist, ${savedCount} saved`} aria-pressed={shortlist} onClick={showShortlist}><Heart size={19} fill={savedCount?'currentColor':'none'}/>{savedCount>0&&<b>{savedCount}</b>}</button>}
          <button className="re-icon" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>setDark?.(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
          <button className="re-button re-header-contact" aria-label="Make an inquiry" onClick={()=>openRequest('inquiry')}><Mail size={17}/><span>Make an inquiry</span></button>
          <button className="re-icon re-menu-button" aria-label={menu?'Close menu':'Open menu'} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X size={21}/>:<Menu size={21}/>}</button>
        </div>
      </div>
    </header>

    <main id="home" className="re-main">
      {sections.map((section,index)=>{
        const key = `${section}-${index}`;
        const first = sections.indexOf(section)===index;
        switch(section){
          case 'hero': return <PropertyHero key={key} cfg={cfg} niche={niche} settings={settings.hero} onBrowse={hasListings?()=>browse('sale'):undefined} search={first&&hasListings&&(showFilters||showSearch)?search:null}/>;
          case 'featured': return <section className="re-listings re-content" key={key} id={first?'explore':undefined}>
            <div className="re-section-head">
              <div><h2>{shortlist?'Your shortlist':settings.featured?.title===DEFAULT_CONFIG.sectionSettings.featured.title?'Explore properties':settings.featured?.title || 'Explore properties'}</h2><p aria-live="polite">{results.length} {results.length===1?'property':'properties'}{shortlist?' saved':filters.mode==='rent'?' for rent':' for sale'}</p></div>
              {!shortlist&&<label className="re-sort">Sort by<select value={sort} onChange={event=>setSort(event.target.value)}><option value="recommended">Recommended</option>{showPrices&&<><option value="lowest">Price: low to high</option><option value="highest">Price: high to low</option></>}<option value="largest">Largest area</option></select></label>}
              {shortlist&&<button className="re-button re-outline" onClick={()=>browse('sale')}>Back to all properties</button>}
            </div>
            {!hasHero&&first&&!shortlist&&(showFilters||showSearch)&&search}
            {!shortlist&&(showFilters||showSearch)&&<div className="re-discovery-tools">
              {searchSummary&&<span className="re-filter-summary"><span>{searchSummary}</span><button aria-label="Clear property filters" onClick={()=>browse(filters.mode)}><X size={15}/></button></span>}
              {searchSummary&&<button className="re-text-action" onClick={saveSearch} disabled={isSearchSaved}><Bookmark size={16}/>{isSearchSaved?'Search saved':'Save this search'}</button>}
              <button className="re-text-action" onClick={()=>openRequest('searches')}><Bookmark size={16}/> Saved searches{savedSearches.length>0&&` (${savedSearches.length})`}</button>
            </div>}
            {results.length ? <div className="re-property-grid" style={{'--re-columns':cfg.layout?.featuredColumns || 3}}>{results.map(property=><PropertyCard key={property.id} property={property} showPrice={showPrices} saved={saved.has(property.id)} onSave={()=>toggleSaved(property)} compared={comparison.includes(property.id)} onCompare={toggleComparison} onOpen={()=>openRequest('detail',property)}/>)}</div> :
              <div className="re-empty"><Search size={27}/><h3>{shortlist?'Your shortlist is empty':filters.mode==='rent'&&!properties.some(item=>item.mode==='rent')?'No rentals are listed yet':'No properties match your search'}</h3><button className="re-button re-outline" onClick={()=>browse(shortlist?'sale':filters.mode)}>Browse properties</button></div>}
            {first&&areas.length>0&&<PropertyNeighbourhoods areas={areas} onBrowse={browseArea}/>}
          </section>;
          case 'trust': return <section className="re-content re-method" key={key} aria-label="How to find a property">
            {[[House,'Explore properties','Narrow listings by location, home type and budget.'],[Heart,'Keep a shortlist','Save the properties you want to revisit.'],[CalendarDays,'Request a viewing','Pick a preferred date and time for a site visit.']].map(([Icon,title,body])=><article key={title}><Icon size={24}/><div><h3>{title}</h3><p>{body}</p></div></article>)}
          </section>;
          case 'story': return <section className="re-content re-story" key={key} id={first?'story':undefined}>
            <img src={properties[0]?.image || PROPERTY_HERO_IMAGE} alt="" loading="lazy"/><div><h2>{settings.story?.title===DEFAULT_CONFIG.sectionSettings.story.title?'A more personal property search':settings.story?.title || 'A more personal property search'}</h2><p>{settings.story?.body===DEFAULT_CONFIG.sectionSettings.story.body?'Tell us where you want to live and what matters most. We’ll help you narrow the search and arrange a visit.':settings.story?.body}</p><button className="re-button re-outline" onClick={()=>openRequest('inquiry')}>Talk to us</button></div>
          </section>;
          case 'testimonials': return <blockquote className="re-content re-quote" key={key}>{settings.testimonials?.quote}<footer>{settings.testimonials?.author}</footer></blockquote>;
          case 'faq': return <section className="re-content re-faq" id={first?'faq':undefined} key={key}>
            <h2>{settings.faq?.title || 'Questions, answered.'}</h2>
            <details><summary>How do I request a site visit?</summary><p>Open a listing and choose Book a site visit. Select the date and time you prefer, then submit the request.</p></details>
            <details><summary>Where is my shortlist saved?</summary><p>The shortlist is saved in this browser. Use the heart in the header to return to it.</p></details>
          </section>;
          case 'newsletter': return <PropertyNewsletter key={key} settings={settings.newsletter} data={data} onUpdate={onUpdateData} onToast={onToast}/>;
          default:return null;
        }
      })}
    </main>

    <footer className="re-footer" id="contact"><div className="re-content re-footer-inner">
      <div><strong>{brand}</strong>{cfg.footerNote&&<p>{cfg.footerNote}</p>}</div>
      <div><button onClick={()=>openRequest('inquiry')}>{hasListings?'Ask about a property':'Contact us'}</button>{cfg.footerEmail&&<a href={`mailto:${cfg.footerEmail}`}><Mail size={15}/>{cfg.footerEmail}</a>}</div>
      {cfg.developedByCredit&&<small>Developed by Longitapp</small>}
    </div></footer>

    {hasListings&&!dialog&&comparedProperties.length>0&&<div className="re-compare-tray" aria-label="Property comparison selection">
      <span aria-live="polite"><Columns3 size={18}/> {comparedProperties.length} of {COMPARE_LIMIT} selected</span>
      <button className="re-text-action" onClick={()=>setComparison([])}>Clear</button>
      <button className="re-button" disabled={comparedProperties.length<2} onClick={()=>openRequest('compare')}>Compare properties</button>
    </div>}
    {dialog?.kind==='compare'&&<PropertyComparison properties={comparedProperties} showPrices={showPrices} onRemove={toggleComparison} onOpen={property=>openRequest('detail',property)} onClose={()=>setDialog(null)}/>}
    {dialog?.kind==='searches'&&<SavedPropertySearches searches={savedSearches} onApply={search=>{applyFilters(search);setDialog(null)}} onRemove={removeSearch} onClose={()=>setDialog(null)}/>}
    {dialog?.kind==='detail'&&selected&&<PropertyDetail key={selected.id} property={selected} showPrice={showPrices} saved={saved.has(selected.id)} onSave={()=>toggleSaved(selected)} compared={comparison.includes(selected.id)} onCompare={toggleComparison} onClose={()=>setDialog(null)} onRequest={kind=>openRequest(kind,selected)}/>}
    {(dialog?.kind==='inquiry'||dialog?.kind==='visit')&&<PropertyRequest key={`${dialog.kind}-${selected?.id}`} kind={dialog.kind} property={selected} isDemo={isDemo} onClose={()=>setDialog(null)} onSubmit={submitRequest}/>}
  </div>;
}

function PropertyHero({cfg,niche,settings,onBrowse,search}){
  const [index,setIndex] = useState(0);
  const slides = asList(cfg.heroSlides);
  const current = Math.min(index,Math.max(0,slides.length-1));
  const slide = slides[current];
  const image = slide?.image || cfg.heroImage || PROPERTY_HERO_IMAGE;
  const position = slide?.image?slide.position:cfg.heroPosition;
  const title = (slide?.headline!==niche.hero && slide?.headline) || cfg.headline || niche.hero;
  const subtitle = (slide?.subhead!==niche.sub && slide?.subhead) || cfg.subhead || niche.sub;
  return <section className={`re-hero${search?' re-hero-with-search':''}`}>
    <div className="re-hero-frame">
      <img src={image} alt={image===PROPERTY_HERO_IMAGE?'Contemporary garden residence among tropical trees':''} fetchpriority="high" style={{objectPosition:objectPosition(position),transform:imageTransform(position)}}/>
      <div className="re-hero-copy re-content">
        {settings?.showKicker!==false&&cfg.headerNote&&cfg.headerNote!==DEFAULT_CONFIG.headerNote&&<span className="re-hero-label"><MapPin size={15}/>{cfg.headerNote}</span>}
        <h1>{title}</h1><p>{subtitle}</p>
        {onBrowse&&!search&&<button className="re-button re-hero-cta" onClick={onBrowse}>{cfg.cta || 'Explore properties'}</button>}
      </div>
      {slides.length>1&&settings?.showPagination!==false&&<div className="re-slides" aria-label="Property slides">
        <button aria-label="Previous slide" onClick={()=>setIndex((current+slides.length-1)%slides.length)}><ChevronLeft size={18}/></button>
        <span aria-live="polite">{current+1} / {slides.length}</span>
        <button aria-label="Next slide" onClick={()=>setIndex((current+1)%slides.length)}><ChevronRight size={18}/></button>
      </div>}
    </div>
    {search&&<div className="re-hero-search re-content">{search}</div>}
  </section>;
}

function PropertySearch({properties,draft,onDraft,onSubmit,showFilters,showSearch}){
  const [advanced,setAdvanced] = useState(false);
  const advancedId = useId();
  const listings = properties.filter(property=>propertyMode(property)===draft.mode);
  const distinct = key=>[...new Set(listings.map(property=>property[key]).filter(Boolean))];
  const types = distinct('type');
  const availability = distinct('availability');
  const furnishing = distinct('furnishing');
  const count = [draft.beds,draft.minArea,draft.availability,draft.furnishing].filter(Boolean).length;
  const update = (key,value)=>onDraft({...draft,[key]:value});
  return <form className="re-search-form" aria-label="Find a property" onSubmit={event=>{event.preventDefault();onSubmit()}}>
    <div className="re-search-top">
      <div className="re-search-modes" aria-label="Listing purpose">{FILTER_MODES.map(([mode,label])=><button type="button" key={mode} aria-pressed={draft.mode===mode} onClick={()=>{
        if(mode!==draft.mode) onDraft({...draft,mode,type:'',limit:'',availability:'',furnishing:''});
      }}>{label}</button>)}</div>
      {showFilters&&<button type="button" className="re-text-action re-more-filters" aria-expanded={advanced} aria-controls={advancedId} onClick={()=>setAdvanced(!advanced)}><SlidersHorizontal size={16}/> More filters{count>0&&` (${count})`}</button>}
    </div>
    <div className="re-search-fields">
      {showSearch&&<label className="re-search-location"><span><MapPin size={16}/> Location or property</span><input value={draft.query} onChange={event=>onDraft({...draft,query:event.target.value,areaKey:''})} placeholder="Search a neighbourhood"/></label>}
      {showFilters&&<><label><span>Property type</span><select value={draft.type} onChange={event=>update('type',event.target.value)}><option value="">Any type</option>{types.map(type=><option key={type}>{type}</option>)}</select></label>
        <label><span>Max budget</span><select value={draft.limit} onChange={event=>update('limit',event.target.value)}><option value="">Any budget</option>{PROPERTY_BUDGETS[draft.mode].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></>}
      <button className="re-button re-search-submit" type="submit"><Search size={18}/> Search properties</button>
    </div>
    {showFilters&&<div className="re-advanced-filters" id={advancedId} hidden={!advanced}>
      <label>Bedrooms<select value={draft.beds} onChange={event=>update('beds',event.target.value)}><option value="">Any bedrooms</option>{[1,2,3,4,5].map(beds=><option value={beds} key={beds}>{beds}+ beds</option>)}</select></label>
      <label>Minimum area (sq ft)<input type="number" min="1" step="1" value={draft.minArea} placeholder="Any area" onChange={event=>update('minArea',event.target.value)}/></label>
      {!!availability.length&&<label>Availability<select value={draft.availability} onChange={event=>update('availability',event.target.value)}><option value="">Any availability</option>{availability.map(value=><option key={value}>{value}</option>)}</select></label>}
      {!!furnishing.length&&<label>Furnishing<select value={draft.furnishing} onChange={event=>update('furnishing',event.target.value)}><option value="">Any furnishing</option>{furnishing.map(value=><option key={value}>{value}</option>)}</select></label>}
    </div>}
  </form>;
}

function PropertySpecs({property}){
  const specs = [[BedDouble,property.beds,'beds'],[Bath,property.baths,'baths'],[Maximize,property.area,'sq ft']];
  return <div className="re-specs">{specs.filter(([,value])=>Number(value)>0).map(([Icon,value,label])=><span key={label}><Icon size={16}/>{Number(value).toLocaleString('en-IN')} {label}</span>)}</div>;
}

function SaveProperty({property,saved,onSave}){
  return <button className="re-icon re-favorite" aria-pressed={saved} aria-label={saved?`Remove ${property.name} from shortlist`:`Save ${property.name}`} onClick={onSave}><Heart size={19} fill={saved?'currentColor':'none'}/></button>;
}

function PropertyCard({property,showPrice,saved,onSave,compared,onCompare,onOpen}){
  return <article className="re-card">
    <div className="re-card-photo">
      <button aria-label={`View ${property.name}`} onClick={onOpen}><img src={property.image || PROPERTY_HERO_IMAGE} alt="" loading="lazy"/></button>
      <span className="re-type-tag">{propertyMode(property)==='rent'?'For rent':'For sale'}</span>
      <SaveProperty property={property} saved={saved} onSave={onSave}/>
    </div>
    <div className="re-card-body"><p className="re-location"><MapPin size={15}/>{propertyLocation(property) || property.type || 'Location on request'}</p>
      <h3><button onClick={onOpen}>{property.name}</button></h3>
      {showPrice&&<b className="re-card-price">{propertyPriceLabel(property)}</b>}
      <PropertySpecs property={property}/>
      <div className="re-card-actions">{property.availability&&<small>{property.availability}</small>}<CompareControl property={property} selected={compared} onToggle={onCompare}/></div>
    </div>
  </article>;
}

function PropertyDetail({property,showPrice,saved,onSave,compared,onCompare,onClose,onRequest}){
  const gallery = [...new Set([property.image,...asList(property.gallery)].filter(Boolean))];
  const [image,setImage] = useState(null);
  return <Modal title={property.name} subtitle={[property.type,property.location,property.city].filter(Boolean).join(' · ')} onClose={onClose} width={820} footer={<>
    <button className="re-button re-outline" onClick={()=>onRequest('inquiry')}>Make an inquiry</button><button className="re-button" onClick={()=>onRequest('visit')}><CalendarDays size={17}/> Book a site visit</button>
  </>}>
    <div className="re-detail">
      <div className="re-detail-image"><img src={image || gallery[0] || PROPERTY_HERO_IMAGE} alt={property.name}/><SaveProperty property={property} saved={saved} onSave={onSave}/></div>
      {gallery.length>1&&<div className="re-detail-gallery">{gallery.map((url,index)=><button key={url} aria-pressed={(image||gallery[0])===url} aria-label={`View photo ${index+1}`} onClick={()=>setImage(url)}><img src={url} alt=""/></button>)}</div>}
      {showPrice&&<b className="re-card-price">{propertyPriceLabel(property)}</b>}
      <PropertySpecs property={property}/>
      {(property.availability||property.furnishing)&&<dl className="re-property-facts">
        {property.availability&&<div><dt>Availability</dt><dd>{property.availability}</dd></div>}
        {property.furnishing&&<div><dt>Furnishing</dt><dd>{property.furnishing}</dd></div>}
      </dl>}
      {property.description&&<p>{property.description}</p>}
      {!!asList(property.amenities).length&&<div className="re-amenities"><b>Features</b><ul>{asList(property.amenities).map((name,index)=><li key={`${name}-${index}`}><Check size={15}/>{name}</li>)}</ul></div>}
      <div><CompareControl property={property} selected={compared} onToggle={onCompare}/></div>
    </div>
  </Modal>;
}

function PropertyRequest({kind,property,isDemo,onClose,onSubmit}){
  const isVisit = kind==='visit';
  const formId = useId();
  const today = new Intl.DateTimeFormat('sv-SE').format(new Date());
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') || '').trim();
    if(!name){event.currentTarget.elements.name.focus();return;}
    const email = String(fields.get('email') || '').trim();
    const listing = {propertyId:property?.id,property:property?.name};
    if(isVisit) onSubmit('visits',{id:uid('visit'),...listing,name,email,date:fields.get('date'),time:fields.get('time'),status:'Requested'});
    else onSubmit('inquiries',{id:uid('inq'),...listing,name,email,message:String(fields.get('message') || '').trim(),date:new Date().toISOString(),status:'New'});
  };
  return <Modal title={isVisit?'Book a site visit':'Property inquiry'} subtitle={property?.name} onClose={onClose} footer={<button className="re-button" type="submit" form={formId}>{isVisit?'Request visit':'Send inquiry'}</button>}>
    <form id={formId} className="re-request-form" onSubmit={submit}>
      <label>{isVisit?'Your name':'Name'}<input name="name" autoFocus autoComplete="name" required/></label>
      <label>{isVisit?'Email (optional)':'Email'}<input name="email" type="email" autoComplete="email" required={!isVisit}/></label>
      {isVisit?<><label>Preferred date<input name="date" type="date" min={today} required/></label><label>Preferred time<input name="time" type="time" defaultValue="11:00" required/></label></>:<label>Message<textarea name="message" rows="4" placeholder="Tell us what you would like to know"/></label>}
      {isDemo ? <p>Demo requests are saved in this browser.</p> : isVisit&&<p>The property team can confirm availability after reviewing your request.</p>}
    </form>
  </Modal>;
}

function PropertyNewsletter({settings,data,onUpdate,onToast}){
  return <section className="re-content re-newsletter"><h2>{settings?.title===DEFAULT_CONFIG.sectionSettings.newsletter.title?'Get new listing updates':settings?.title || 'Get new listing updates'}</h2>
    <form onSubmit={event=>{
      event.preventDefault();
      const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase();
      if(asList(data?.newsletter).some(item=>String(item.email).toLowerCase()===email)){onToast?.('This email is already subscribed.','error');return;}
      onUpdate?.(current=>({...current,newsletter:[{id:uid('sub'),email,date:new Date().toISOString()},...asList(current.newsletter)]}),'Property newsletter subscription');
      event.currentTarget.reset();onToast?.('Your subscription was saved.');
    }}><input aria-label="Email address" placeholder="Email address" name="email" type="email" required/><button className="re-button" type="submit">{settings?.button || 'Sign me up'}</button></form>
  </section>;
}
