import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Dumbbell, Mail, Menu, Moon, Search, Sun, Users, X } from 'lucide-react';
import { DEFAULT_CONFIG, uid } from '../data.js';
import { WEEKDAYS } from '../clinic/clinicData.js';
import { imageTransform, objectPosition } from '../image.js';
import { ClassDetails, TrainingClassForm, TrainingJoinForm, TrainingPhoto, TrainingReceipt, TrainingTracker } from './TrainingDialogs.jsx';
import { bookTrainingClass, joinTrainingPlan, makeTrainingRef, TRAINING_HERO, trainingCapacity, trainingDateLabel, trainingDays, trainingDuration, trainingList, trainingMoney, trainingRef, trainingSessions, updateTrainingStatus } from './trainingData.js';
import { TRAINING_BRAND, TRAINING_COACHES, TRAINING_DEFAULTS, TRAINING_PLANS } from './trainingSeed.js';

export default function TrainingSite({niche,project,cfg,data={},dark,setDark,embedded,device,previewRoute,onUpdateData,onToast}){
  const root = useRef(null);
  const [dialog,setDialog] = useState(null);
  const [navigation,setNavigation] = useState(false);
  const [category,setCategory] = useState('');
  const [query,setQuery] = useState('');
  const [coach,setCoach] = useState('');
  const [selectedDay,setSelectedDay] = useState('');
  const programs = trainingList(data.classes).filter(item=>item.active!==false);
  const bookings = trainingList(data.bookings);
  const memberships = trainingList(data.memberships);
  const days = trainingDays();
  const roster = [...new Set(programs.map(item=>item.coach).filter(Boolean))];
  const categories = [...new Set(programs.map(item=>item.category).filter(Boolean))];
  const sections = trainingList(cfg.sections);
  const settings = cfg.sectionSettings || {};
  const brand = cfg.brand || TRAINING_BRAND;
  const timetable = sections.includes('training-timetable');
  const plans = sections.includes('training-memberships');
  const classSection = sections.includes('featured');
  const isDemo = previewRoute==='#/demo/fitness';
  const customNav = JSON.stringify(cfg.navLinks)!==JSON.stringify(DEFAULT_CONFIG.navLinks);
  const byDay = new Map(days.map(day=>[day.date,programs.filter(item=>!coach||item.coach===coach)
    .flatMap(item=>trainingSessions(item,[day],bookings).map(session=>({...session,item})))
    .sort((a,b)=>a.time.localeCompare(b.time))]));
  const current = days.find(day=>day.date===selectedDay) || days.find(day=>byDay.get(day.date).length) || days[0];
  const todaySessions = byDay.get(current.date);
  const matches = programs.filter(item=>(!category||item.category===category)&&
    [item.name,item.category,item.description,item.coach].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const selected = programs.find(item=>dialog?.id===item.id);
  const receipt = dialog?.kind==='receipt'&&trainingList(data[dialog.type]).find(record=>trainingRef(record)===dialog.reference);

  useEffect(()=>{setDialog(null);setNavigation(false);setCategory('');setQuery('');setCoach('');setSelectedDay('');},[project?.id]);

  const scroll = id=>{
    setNavigation(false);
    root.current?.querySelector(`[id="${id}"]`)?.scrollIntoView?.({block:'start'});
  };
  const open = (kind,details={})=>{setNavigation(false);setDialog({kind,...details});};
  const close = ()=>setDialog(null);
  const submit = (type,details)=>{
    const reference = makeTrainingRef(type);
    const membership = type==='memberships';
    const save = membership?joinTrainingPlan:bookTrainingClass;
    const result = onUpdateData(current=>save(current,details,reference),membership?'Gym membership added':'Gym class booked');
    if(!trainingList((result?.data || result)?.[type]).some(record=>trainingRef(record)===reference)) return false;
    open('receipt',{type,reference});
    return true;
  };

  return <div ref={root} className={`site gf-site${dark?' site-dark gf-dark':''}${embedded?` gf-${device}`:''}`} style={{
    '--gf-accent-choice':cfg.accent!==niche.color?cfg.accent:undefined,
    '--gf-bg-choice':cfg.colors?.background!==DEFAULT_CONFIG.colors.background?cfg.colors?.background:undefined,
    '--gf-ink-choice':cfg.colors?.text!==DEFAULT_CONFIG.colors.text?cfg.colors?.text:undefined,
    '--gf-button-bg':cfg.colors?.buttonBackground!==DEFAULT_CONFIG.colors.buttonBackground?cfg.colors?.buttonBackground:undefined,
    '--gf-button-text':cfg.colors?.buttonText!==DEFAULT_CONFIG.colors.buttonText?cfg.colors?.buttonText:undefined,
    '--gf-body':cfg.typography?.bodyFont,
    '--gf-display':cfg.typography?.headingFont!==DEFAULT_CONFIG.typography.headingFont?cfg.typography?.headingFont:undefined,
    '--gf-gutter':`${cfg.layout?.containerWidth ?? 5}%`
  }}>
    <header className="gf-header"><div className="gf-wrap gf-header-inner">
      <button className="gf-brand" aria-label={`${brand} home`} onClick={()=>scroll('home')}><span>{cfg.logo?<img src={cfg.logo} alt="" style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/>:<Dumbbell size={22}/>}</span><strong>{brand}</strong></button>
      <nav aria-label="Gym navigation" className={navigation?'gf-nav-open':''}>
        {customNav?trainingList(cfg.navLinks).map(link=>{
          if(['#home','#schedule','#explore','#story','#memberships','#faq','#contact'].includes(link.href)) return <button key={link.id} onClick={()=>scroll(link.href.slice(1))}>{link.label}</button>;
          if(/^(https?:\/\/|mailto:)/i.test(link.href || '')) return <a key={link.id} href={link.href}>{link.label}</a>;
          return null;
        }):<>{timetable&&<button onClick={()=>scroll('schedule')}>Timetable</button>}{classSection&&<button onClick={()=>scroll('explore')}>Classes</button>}{sections.includes('story')&&<button onClick={()=>scroll('story')}>Coaches</button>}</>}
        <button onClick={()=>open('track')}>My training</button>
      </nav>
      <div className="gf-header-actions"><button className="gf-icon" aria-label="Toggle website theme" onClick={()=>setDark?.(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button><button className="gf-button gf-join" aria-label="Memberships" onClick={()=>open('join')}><Dumbbell size={17}/><span>Memberships</span></button><button className="gf-icon gf-nav-toggle" aria-label={navigation?'Close gym menu':'Open gym menu'} aria-expanded={navigation} onClick={()=>setNavigation(!navigation)}>{navigation?<X size={19}/>:<Menu size={19}/>}</button></div>
    </div></header>
    <main className="gf-main" id="home">{sections.map((section,index)=>{
      const first = sections.indexOf(section)===index;
      const key = `${section}-${index}`;
      switch(section){
        case 'hero':return <TrainingHero key={key} cfg={cfg} niche={niche} settings={settings.hero} onSchedule={timetable?()=>scroll('schedule'):classSection?()=>scroll('explore'):null} onPlans={()=>plans?scroll('memberships'):open('join')}/>;
        case 'training-timetable':return <section key={key} className="gf-wrap gf-section gf-timetable" id={first?'schedule':undefined}>
          <div className="gf-section-head"><div><h2>Training timetable</h2><p>Upcoming sessions over the next 7 days.</p></div>{roster.length>1&&<label>Coach<select value={coach} onChange={event=>{setCoach(event.target.value);setSelectedDay('');}}><option value="">All coaches</option>{roster.map(name=><option key={name}>{name}</option>)}</select></label>}</div>
          <div className="gf-days" aria-label="Timetable dates">{days.map((day,index)=><button key={day.date} aria-label={trainingDateLabel(day.date)} aria-pressed={day.date===current.date} onClick={()=>setSelectedDay(day.date)}><span>{index===0?'Today':WEEKDAYS[day.day]}</span><strong>{day.number}</strong></button>)}</div>
          <div className="gf-session-list" aria-live="polite">{todaySessions.length?todaySessions.map(slot=><article key={`${slot.item.id}-${slot.time}`} className="gf-session"><time><Clock3 size={16}/>{slot.time}</time><div><h3>{slot.item.name}</h3><p>{slot.item.coach || 'Gym team'} · {trainingDuration(slot.item)} min</p></div><span>{slot.remaining?`${slot.remaining} left`:'Full'}</span><button className="gf-button gf-secondary" aria-label={`Book ${slot.item.name} at ${slot.time}`} disabled={!slot.remaining} onClick={()=>open('booking',{id:slot.item.id,session:slot})}>Book<span> session</span></button></article>):<p className="gf-empty">No sessions on this day. Choose another date.</p>}</div>
        </section>;
        case 'featured':return <section key={key} className="gf-wrap gf-section" id={first?'explore':undefined}><div className="gf-section-head"><div><h2>{settings.featured?.title&&settings.featured.title!==DEFAULT_CONFIG.sectionSettings.featured.title?settings.featured.title:'Find your class'}</h2><p aria-live="polite">{matches.length} {matches.length===1?'class':'classes'}</p></div></div>
          {(settings.featured?.showFilters!==false||settings.featured?.showSearch!==false)&&<div className="gf-filter-bar">
            {settings.featured?.showFilters!==false&&<div className="gf-tabs" aria-label="Class types">{['',...categories].map(value=><button key={value} aria-pressed={category===value} onClick={()=>setCategory(value)}>{value||'All classes'}</button>)}</div>}
            {settings.featured?.showSearch!==false&&<label className="gf-search"><Search size={16}/><input aria-label="Search classes" placeholder="Search classes" value={query} onChange={event=>setQuery(event.target.value)}/></label>}</div>}
          {matches.length?<div className="gf-class-grid" style={{'--gf-columns':cfg.layout?.featuredColumns || 3}}>{matches.map(item=><article className="gf-class" key={item.id}><button className="gf-image-button" aria-label={`View ${item.name}`} onClick={()=>open('details',{id:item.id})}><TrainingPhoto item={item}/></button><div className="gf-class-content">
            <div className="gf-class-meta"><span>{item.category || 'Training'}</span><span><Clock3 size={14}/> {trainingDuration(item)} min</span></div><h3>{item.name}</h3><p>{item.description}</p><div className="gf-class-bottom"><span><Users size={15}/> {trainingCapacity(item)} spaces</span><button className="gf-button gf-secondary" aria-label={`Book ${item.name}`} onClick={()=>open('booking',{id:item.id})}>Book class</button></div>
          </div></article>)}</div>:<div className="gf-empty"><p>No classes match those filters.</p><button className="gf-button gf-secondary" onClick={()=>{setCategory('');setQuery('');}}>Clear filters</button></div>}
        </section>;
        case 'story':return <section key={key} className="gf-wrap gf-section gf-coaches" id={first?'story':undefined}><div className="gf-section-head"><div><h2>{settings.story?.title&&settings.story.title!==DEFAULT_CONFIG.sectionSettings.story.title?settings.story.title:'Meet the coaches'}</h2><p>{settings.story?.body&&settings.story.body!==DEFAULT_CONFIG.sectionSettings.story.body?settings.story.body:'Find a coach by the kind of training you want to do.'}</p></div></div><div className="gf-coach-grid">{TRAINING_COACHES.map(item=><article key={item.name}><TrainingPhoto item={item} coach/><div><h3>{item.name}</h3><strong>{item.role}</strong><p>{item.description}</p>{timetable&&roster.includes(item.name)&&<button className="gf-link" onClick={()=>{setCoach(item.name);setSelectedDay('');scroll('schedule');}}>View {item.name}’s classes <ArrowRight size={14}/></button>}</div></article>)}</div></section>;
        case 'training-memberships':return <section key={key} className="gf-wrap gf-section gf-plans" id={first?'memberships':undefined}><div className="gf-section-head"><div><h2>Memberships</h2><p>Choose how long you want to train with us.</p></div></div>
          <div className="gf-plan-grid">{TRAINING_PLANS.map(plan=><article key={plan.name}><h3>{plan.name}</h3><div className="gf-plan-price"><strong>{trainingMoney(plan.price)}</strong><span>/ {plan.period}</span></div><p>{plan.summary}</p><ul>{plan.benefits.map(benefit=><li key={benefit}><Check size={16}/>{benefit}</li>)}</ul><button className="gf-button" onClick={()=>open('join',{plan})}>Choose {plan.name} <ArrowRight size={16}/></button></article>)}</div>
        </section>;
        case 'faq':return <section key={key} className="gf-wrap gf-section gf-faq" id={first?'faq':undefined}><h2>{settings.faq?.title&&settings.faq.title!==DEFAULT_CONFIG.sectionSettings.faq.title?settings.faq.title:'Before your first session'}</h2>
          <details><summary>Where can I find my booking?</summary><p>Use My training and enter the reference from your confirmation.</p></details><details><summary>What if a class is full?</summary><p>The timetable shows spaces left. Choose another session if the one you want is full.</p></details><details><summary>Can I start with one class?</summary><p>Yes, this preview supports individual class booking and separate demo membership signup.</p></details>
        </section>;
        case 'newsletter':return <TrainingNewsletter key={key} settings={settings.newsletter} onUpdate={onUpdateData} notify={onToast}/>;
        case 'testimonials':return <blockquote key={key} className="gf-wrap gf-section gf-quote">{settings.testimonials?.quote}<footer>{settings.testimonials?.author}</footer></blockquote>;
        default:return null;
      }
    })}</main>
    <footer className="gf-footer" id="contact"><div className="gf-wrap"><div><strong>{brand}</strong><p>{isDemo?'Sample gym. Class bookings and memberships are saved in this browser.':cfg.footerNote}</p></div><div><button onClick={()=>open('track')}>My training</button>{cfg.footerEmail&&<a href={`mailto:${cfg.footerEmail}`}><Mail size={16}/>{cfg.footerEmail}</a>}</div>{cfg.developedByCredit&&<small>Developed by Longitapp</small>}</div></footer>
    {dialog?.kind==='details'&&selected&&<ClassDetails item={selected} onBook={()=>open('booking',{id:selected.id})} onClose={close}/>}
    {dialog?.kind==='booking'&&selected&&<TrainingClassForm item={selected} bookings={bookings} initialSession={dialog.session} onSubmit={details=>submit('bookings',details)} onClose={close}/>}
    {dialog?.kind==='join'&&<TrainingJoinForm initialPlan={dialog.plan} onSubmit={details=>submit('memberships',details)} onClose={close}/>}
    {receipt&&<TrainingReceipt record={receipt} type={dialog.type} onManage={reference=>open('track',{reference})} onClose={close}/>}
    {dialog?.kind==='track'&&<TrainingTracker bookings={bookings} memberships={memberships} initialReference={dialog.reference} onCancel={(type,record)=>onUpdateData(current=>{
      const fresh = trainingList(current[type]).find(item=>item.id===record.id);
      if(type==='bookings'&&(!fresh||new Date(`${fresh.date}T${fresh.time || '23:59'}:00`)<=new Date())) return current;
      return updateTrainingStatus(current,type,record.id,'Cancelled');
    },'Training booking or membership cancelled')} onClose={close}/>}
  </div>;
}

function TrainingHero({cfg,niche,settings,onSchedule,onPlans}){
  const [slide,setSlide] = useState(0);
  const slides = trainingList(cfg.heroSlides);
  const active = Math.min(slide,Math.max(0,slides.length-1));
  const current = slides[active];
  const image = current?.image || cfg.heroImage || TRAINING_HERO;
  const position = current?.image?current.position:cfg.heroPosition;
  const title = (current?.headline!==niche.hero&&current?.headline) || cfg.headline || niche.hero;
  const subtitle = (current?.subhead!==niche.sub&&current?.subhead) || cfg.subhead || niche.sub;
  return <section className="gf-hero"><div className="gf-wrap gf-hero-inner"><div className="gf-hero-copy">
    {settings?.showKicker!==false&&cfg.headerNote&&<span className="gf-kicker"><Dumbbell size={17}/>{cfg.headerNote===DEFAULT_CONFIG.headerNote?TRAINING_DEFAULTS.headerNote:cfg.headerNote}</span>}
    <h1>{title===TRAINING_DEFAULTS.headline?<>Build your<br/>{' '}<em>base.</em></>:title}</h1><p>{subtitle}</p>
    <div className="gf-actions">{onSchedule&&<button className="gf-button" onClick={onSchedule}>{cfg.cta || 'Explore the timetable'} <ArrowRight size={17}/></button>}<button className="gf-button gf-secondary" onClick={onPlans}>View memberships</button></div>
  </div><figure className="gf-hero-photo"><img src={image} alt={image===TRAINING_HERO?'A lifter training with a barbell inside Forge Floor':''} fetchpriority="high" style={{objectPosition:objectPosition(position),transform:imageTransform(position)}}/>
    {slides.length>1&&settings?.showPagination!==false&&<div className="gf-slider"><button className="gf-icon" aria-label="Previous slide" onClick={()=>setSlide((active+slides.length-1)%slides.length)}><ChevronLeft size={17}/></button><span>{active+1} / {slides.length}</span><button className="gf-icon" aria-label="Next slide" onClick={()=>setSlide((active+1)%slides.length)}><ChevronRight size={17}/></button></div>}
  </figure></div></section>;
}

function TrainingNewsletter({settings,onUpdate,notify}){
  return <section className="gf-wrap gf-section gf-news"><h2>{settings?.title || 'Gym updates'}</h2><form onSubmit={event=>{
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase();
    onUpdate(current=>{
      const list = trainingList(current.newsletter);
      return list.some(item=>item.email===email)?current:{...current,newsletter:[{id:uid('sub'),email,date:new Date().toISOString()},...list]};
    },'Gym newsletter signup');
    event.currentTarget.reset();notify?.('Subscription saved.');
  }}><input name="email" aria-label="Email address" type="email" placeholder="Email address" required/><button className="gf-button" type="submit">{settings?.button || 'Subscribe'}</button></form></section>;
}
