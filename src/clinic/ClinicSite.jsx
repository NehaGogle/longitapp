import React, { useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowRight, Baby, Bone, CalendarDays, ClipboardList, Clock3, FlaskConical,
  Brain, HeartPulse, Hospital, Mail, Menu, Moon, Search, Sparkles, Stethoscope, Sun, Video, X
} from 'lucide-react';
import { DEFAULT_CONFIG, healthcareBrand, uid } from '../data.js';
import { imageTransform, objectPosition } from '../image.js';
import { ClinicBooking, ClinicDoctorProfile, ClinicPortrait, ClinicReceipt, ClinicTracker } from './ClinicBooking.jsx';
import { HospitalServiceDetails, HospitalServices, hospitalGuides } from './HospitalServices.jsx';
import {
  appointmentMatchesDoctor, appointmentRef, changeClinicAppointment, changeClinicStatus, CLINIC_HERO, HOSPITAL_HERO, clinicList,
  clinicModes, labelClinicDate, makeClinicReference, nextClinicDay, VISIT_MODES
} from './clinicData.js';

const departmentIcons = {
  'General Medicine': Stethoscope,
  Cardiology: HeartPulse,
  Paediatrics: Baby,
  Orthopaedics: Bone,
  Dermatology: Sparkles,
  'Women’s Health': Activity,
  'Cardiac Sciences':HeartPulse,
  Neurosciences:Brain,
  'Mother & Child':Baby
};

const guides = [
  {title:'Before your visit',icon:CalendarDays,body:'Keep your booking reference and check the appointment status before travelling. If you need another time, open the appointment tracker to request a change.',action:'Manage appointment',key:'track'},
  {title:'Visit fees & insurance',icon:ClipboardList,body:'Ask reception about consultation fees, billing documents and insurance paperwork before your visit.',action:'Contact reception',key:'contact'},
  {title:'Diagnostics & lab reports',icon:FlaskConical,body:'Ask reception about sample collection, imaging appointments and how to receive a report from your visit.',action:'Find reception details',key:'reports'},
  {title:'Video appointments',icon:Video,body:'Use the appointment type filter to find doctors that accept video requests. Check the status with your booking reference before the appointment.',action:'Find video appointments',key:'video'}
];

const distinct = values=>[...new Set(values.filter(Boolean))];
const emptyFilters = {query:'',department:'',mode:'',language:''};

export default function ClinicSite({niche,project,cfg,data,dark,setDark,embedded,device,previewRoute,onUpdateData,onToast}){
  const root = useRef(null);
  const [filters,setFilters] = useState(emptyFilters);
  const [menu,setMenu] = useState(false);
  const [dialog,setDialog] = useState(null);
  const doctors = clinicList(data?.doctors).filter(doctor=>doctor?.active!==false && doctor?.id);
  const appointments = clinicList(data?.appointments);
  const departments = distinct(doctors.map(doctor=>doctor.department));
  const languages = distinct(doctors.flatMap(doctor=>String(doctor.languages || '').split(',').map(value=>value.trim()))).sort();
  const sections = clinicList(cfg.sections);
  const settings = cfg.sectionSettings || {};
  const hospital = niche.id==='hospital';
  const brand = cfg.brand || healthcareBrand(niche.id);
  const isDemo = previewRoute===`#/demo/${niche.id}`;
  const BrandIcon = hospital?Hospital:Stethoscope;
  const showDirectory = sections.includes('featured');
  const showDepartments = sections.includes('trust') && showDirectory && departments.length>0;
  const customNav = JSON.stringify(cfg.navLinks)!==JSON.stringify(DEFAULT_CONFIG.navLinks);
  const themeClass = dark?' site-dark cl-dark':'';
  const openings = new Map(doctors.map(doctor=>[doctor.id,nextClinicDay(doctor,appointments)]));
  const selected = doctors.find(doctor=>doctor.id===dialog?.doctorId);
  const record = dialog?.reference && appointments.find(item=>appointmentRef(item)===dialog.reference);

  useEffect(()=>{setFilters(emptyFilters);setDialog(null);setMenu(false)},[project?.id]);

  const navigate = id=>{
    setMenu(false);
    root.current?.querySelector(`[id="${id}"]`)?.scrollIntoView?.({block:'start'});
  };
  const selectDepartment = department=>{
    setFilters({...emptyFilters,department});navigate('explore');
  };
  const open = (kind,options={})=>{setMenu(false);setDialog({kind,...options});};
  const close = ()=>setDialog(null);
  const request = (doctorId,options={})=>open('book',{doctorId,mode:filters.mode,...options});
  const submitAppointment = values=>{
    const reference = dialog.reference || makeClinicReference(hospital?'MH':'CC');
    const result = onUpdateData?.(current=>changeClinicAppointment(current,{...values,reference}),values.id?'Appointment rescheduled':'Appointment requested');
    const next = result?.data || result;
    const saved = clinicList(next?.appointments).find(item=>appointmentRef(item)===reference);
    if(!saved || saved.date!==values.date || saved.time!==values.time || saved.mode!==values.mode) return false;
    open('receipt',{reference});
    onToast?.('Appointment saved.');
    return true;
  };
  const reschedule = item=>{
    const doctor = doctors.find(doctor=>appointmentMatchesDoctor(item,doctor));
    if(!doctor){onToast?.('This doctor’s schedule is unavailable. Contact reception.','error');return;}
    request(doctor.id,{reference:appointmentRef(item)});
  };

  const matches = doctors.filter(doctor=>{
    const query = filters.query.trim().toLowerCase();
    const text = [doctor.name,doctor.department,doctor.languages].join(' ').toLowerCase();
    return text.includes(query) && (!filters.department || doctor.department===filters.department)
      && (!filters.mode || clinicModes(doctor).includes(filters.mode))
      && (!filters.language || String(doctor.languages || '').split(',').some(value=>value.trim()===filters.language));
  });

  return <div ref={root} className={`site cl-site${hospital?' cl-hospital':''}${themeClass}${embedded?` cl-embedded cl-device-${device}`:''}`} style={{
    '--cl-brand':cfg.accent && cfg.accent!==niche.color?cfg.accent:undefined,
    '--cl-bg-custom':cfg.colors?.background!==DEFAULT_CONFIG.colors.background?cfg.colors?.background:undefined,
    '--cl-ink-custom':cfg.colors?.text!==DEFAULT_CONFIG.colors.text?cfg.colors?.text:undefined,
    '--cl-button-color':cfg.colors?.buttonBackground!==DEFAULT_CONFIG.colors.buttonBackground?cfg.colors?.buttonBackground:undefined,
    '--cl-button-text':cfg.colors?.buttonText,
    '--cl-body':cfg.typography?.bodyFont ? `'${cfg.typography.bodyFont}'` : undefined,
    '--cl-display':cfg.typography?.headingFont ? `'${cfg.typography.headingFont}'` : undefined,
    '--cl-gutter':`${cfg.layout?.containerWidth ?? 5}%`
  }}>
    <header className="cl-header">
      <div className="cl-header-inner cl-content">
        <button className="cl-brand" aria-label={`${brand} home`} onClick={()=>navigate('home')}><span>{cfg.logo?<img src={cfg.logo} alt="" style={{objectPosition:objectPosition(cfg.logoPosition),transform:imageTransform(cfg.logoPosition)}}/>:<BrandIcon size={23}/>}</span><strong>{brand}</strong></button>
        <nav aria-label={`${niche.name} navigation`} className={menu?'open':''}>
          {customNav ? clinicList(cfg.navLinks).map(link=>{
            if(['#home','#explore','#departments','#services','#story','#faq','#contact'].includes(link.href)) return <button key={link.id} onClick={()=>navigate(link.href.slice(1))}>{link.label}</button>;
            if(/^(https?:\/\/|mailto:)/i.test(link.href || '')) return <a key={link.id} href={link.href}>{link.label}</a>;
            return null;
          }) : <>
            {showDepartments&&<button onClick={()=>navigate('departments')}>Departments</button>}
            {showDirectory&&<button onClick={()=>navigate('explore')}>Find a doctor</button>}
            {sections.includes('story')&&<button onClick={()=>navigate('story')}>{hospital?'Visitor information':'Visit information'}</button>}
          </>}
          <button className="cl-nav-mobile" onClick={()=>open('track')}>Manage appointment</button>
        </nav>
        <div className="cl-header-actions">
          <button className="cl-icon" aria-label="Toggle website theme" onClick={()=>setDark?.(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
          <button className="cl-link cl-header-track" onClick={()=>open('track')}>Manage appointment</button>
          <button className="cl-button cl-header-book" aria-label="Book an appointment" onClick={()=>request()} disabled={!doctors.length}><CalendarDays size={18}/><span>Book appointment</span></button>
          <button className="cl-icon cl-menu" aria-label={`${menu?'Close':'Open'} ${niche.id} menu`} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X size={20}/>:<Menu size={20}/>}</button>
        </div>
      </div>
    </header>

    <main id="home" className="cl-main">
      {sections.map((section,index)=>{
        const key = `${section}-${index}`;
        const first = sections.indexOf(section)===index;
        switch(section){
          case 'hero': return <React.Fragment key={key}>
            <ClinicHero cfg={cfg} niche={niche} settings={settings.hero} onBook={()=>request()} canBook={doctors.length>0} secondary={hospital&&sections.includes('hospital-services')?{label:'Explore hospital services',onClick:()=>navigate('services')}:showDirectory&&{label:'Explore doctors',onClick:()=>navigate('explore')}}/>
            {first&&settings.hero?.showMeta!==false&&<div className="cl-quick cl-content" aria-label="Patient services">
              {showDirectory&&<ClinicShortcut icon={Stethoscope} title="Find a specialist" description="Search by department or language" onClick={()=>navigate('explore')}/>}
              <ClinicShortcut icon={ClipboardList} title="Manage a booking" description="Check status, reschedule or cancel" onClick={()=>open('track')}/>
              {sections.includes('story')&&<ClinicShortcut icon={BrandIcon} title={hospital?'Hospital visitor guide':'Plan your visit'} description={hospital?'Admissions and ward visits':'Visit prep, billing and lab reports'} onClick={()=>navigate('story')}/>}
            </div>}
          </React.Fragment>;
          case 'hospital-services': return hospital&&<HospitalServices key={key} id={first?'services':undefined} onChoose={service=>open('hospital-service',{service})}/>;
          case 'trust': return showDepartments&&<section className="cl-section cl-content" key={key} id={first?'departments':undefined}>
            <div className="cl-section-head"><div><h2>{settings.trust?.title && settings.trust.title!==DEFAULT_CONFIG.sectionSettings.trust.title?settings.trust.title:'Explore departments'}</h2><p>Choose a department to see its doctors and available appointments.</p></div></div>
            <div className="cl-departments">{departments.map(department=>{
              const Icon = departmentIcons[department] || Stethoscope;
              const count = doctors.filter(doctor=>doctor.department===department).length;
              return <button key={department} onClick={()=>selectDepartment(department)}><span><Icon size={24}/></span><strong>{department}</strong><small>{count} {count===1?'doctor':'doctors'}</small><ArrowRight className="cl-dept-arrow" size={17}/></button>;
            })}</div>
          </section>;
          case 'featured': return <section className="cl-section cl-content" key={key} id={first?'explore':undefined}>
            <div className="cl-section-head"><div><h2>{settings.featured?.title && settings.featured.title!==DEFAULT_CONFIG.sectionSettings.featured.title?settings.featured.title:'Find a doctor'}</h2><p aria-live="polite">{matches.length} {matches.length===1?'doctor':'doctors'} {Object.values(filters).some(Boolean)?'match your search':'in the directory'}</p></div>{Object.values(filters).some(Boolean)&&<button className="cl-link" onClick={()=>setFilters(emptyFilters)}>Clear filters</button>}</div>
            <ClinicFilters filters={filters} onChange={setFilters} departments={departments} languages={languages} video={doctors.some(doctor=>doctor.video)} showSearch={settings.featured?.showSearch!==false} showFilters={settings.featured?.showFilters!==false}/>
            {matches.length ? <div className="cl-doctors" style={{'--cl-doctor-columns':cfg.layout?.featuredColumns || 3}}>{matches.map(doctor=><DoctorCard key={doctor.id} doctor={doctor} opening={openings.get(doctor.id)} onProfile={()=>open('profile',{doctorId:doctor.id})} onBook={()=>request(doctor.id)}/>)}</div> : <div className="cl-empty"><Stethoscope size={23}/><h3>{doctors.length?'No doctors match these filters':'Doctor directory is empty'}</h3>{doctors.length>0&&<button className="cl-button cl-outline" onClick={()=>setFilters(emptyFilters)}>See all doctors</button>}</div>}
          </section>;
          case 'story': return <section className="cl-section cl-content cl-guide" key={key} id={first?'story':undefined}>
            <div className="cl-section-head"><div><h2>{settings.story?.title && settings.story.title!==DEFAULT_CONFIG.sectionSettings.story.title?settings.story.title:hospital?'Patient & visitor information':'Patient visit guide'}</h2><p>{settings.story?.body && settings.story.body!==DEFAULT_CONFIG.sectionSettings.story.body?settings.story.body:hospital?'Plan an admission, a ward visit or your next outpatient appointment.':'Find the information you need before an appointment.'}</p></div></div>
            <div className="cl-guide-grid">{(hospital?hospitalGuides:guides).map(({title,icon:Icon,body,action,key})=><article key={key}><Icon size={24}/><h3>{title}</h3><p>{body}</p><button className="cl-link" onClick={()=>{
              if(key==='track') open('track');
              if(key==='contact'||key==='reports') navigate('contact');
              if(key==='video'){setFilters({...emptyFilters,mode:VISIT_MODES[1]});navigate('explore');}
              if(hospital&&key!=='contact') open('hospital-service',{service:key});
            }}>{action}</button></article>)}</div>
          </section>;
          case 'faq': return <section className="cl-section cl-content cl-faq" key={key} id={first?'faq':undefined}><h2>{settings.faq?.title && settings.faq.title!==DEFAULT_CONFIG.sectionSettings.faq.title?settings.faq.title:'Appointment FAQs'}</h2>
            <details><summary>How do I know my appointment is confirmed?</summary><p>Enter your booking reference in Manage appointment. The current status and requested time are shown there.</p></details>
            <details><summary>Can I change my appointment time?</summary><p>Open Manage appointment, enter your reference and choose Reschedule to request an available time.</p></details>
            <details><summary>Where can I ask about lab reports?</summary><p>Contact reception for information about collection and report delivery.</p></details>
          </section>;
          case 'newsletter': return <ClinicNewsletter key={key} settings={settings.newsletter} onUpdateData={onUpdateData} onToast={onToast}/>;
          case 'testimonials': return <blockquote className="cl-section cl-content cl-quote" key={key}>{settings.testimonials?.quote}<footer>{settings.testimonials?.author}</footer></blockquote>;
          default:return null;
        }
      })}
    </main>
    <footer className="cl-footer" id="contact"><div className="cl-content cl-footer-inner">
      <div><strong>{brand}</strong><p>{isDemo?`${hospital?'Hospital':'Clinic'} demo. Appointment requests are saved in this browser.`:cfg.footerNote}</p></div>
      <div><strong>Patient services</strong>{doctors.length>0&&<button onClick={()=>request()}>Book an appointment</button>}<button onClick={()=>open('track')}>Manage appointment</button></div>
      <div><strong>Reception</strong>{cfg.footerEmail&&<a href={`mailto:${cfg.footerEmail}`}><Mail size={16}/>{cfg.footerEmail}</a>}</div>
      {cfg.developedByCredit&&<small>Developed by Longitapp</small>}
    </div></footer>
    {dialog?.kind==='profile'&&selected&&<ClinicDoctorProfile doctor={selected} opening={openings.get(selected.id)} onBook={()=>request(selected.id)} onClose={close}/>}
    {dialog?.kind==='book'&&<ClinicBooking doctors={doctors} appointments={appointments} initialDoctor={selected} initialMode={dialog.mode} appointment={record} isDemo={isDemo} onSubmit={submitAppointment} onClose={close}/>}
    {dialog?.kind==='receipt'&&record&&<ClinicReceipt record={record} onManage={reference=>open('track',{reference})} onClose={close}/>}
    {dialog?.kind==='track'&&<ClinicTracker appointments={appointments} initialReference={dialog.reference} onReschedule={reschedule} onCancel={item=>onUpdateData?.(current=>changeClinicStatus(current,item.id,'Cancelled'),'Appointment cancelled')} onClose={close}/>}
    {dialog?.kind==='hospital-service'&&<HospitalServiceDetails id={dialog.service} onClose={close} onDoctors={showDirectory?()=>{close();navigate('explore')}:undefined} onContact={()=>{close();navigate('contact')}}/>}
  </div>;
}

function ClinicShortcut({icon:Icon,title,description,onClick}){
  return <button onClick={onClick}><span className="cl-quick-icon"><Icon size={21}/></span><span className="cl-quick-copy"><strong>{title}</strong><small>{description}</small></span><ArrowRight size={18}/></button>;
}

function ClinicHero({cfg,niche,settings,onBook,canBook,secondary}){
  const [slide,setSlide] = useState(0);
  const slides = clinicList(cfg.heroSlides);
  const active = Math.min(slide,Math.max(0,slides.length-1));
  const current = slides[active];
  const hospital = niche.id==='hospital';
  const image = current?.image || cfg.heroImage || (hospital?HOSPITAL_HERO:CLINIC_HERO);
  const alt = image===HOSPITAL_HERO?'Main entrance of a modern hospital':image===CLINIC_HERO?'A doctor speaking with a patient in a bright clinic':'';
  const position = current?.image ? current.position : cfg.heroPosition;
  const title = (current?.headline!==niche.hero && current?.headline) || cfg.headline || niche.hero;
  const body = (current?.subhead!==niche.sub && current?.subhead) || cfg.subhead || niche.sub;
  const label = cfg.headerNote===DEFAULT_CONFIG.headerNote?niche.name:cfg.headerNote;
  return <section className="cl-hero" aria-label="Welcome">
    <div className="cl-content cl-hero-inner">
      <div className="cl-hero-copy">
        {settings?.showKicker!==false&&label&&<span className="cl-hero-label"><HeartPulse size={17}/>{label}</span>}
        <h1>{title===niche.hero?(hospital?<>Specialist care <em>under one roof.</em></>:<>Care that puts <em>you first.</em></>):title}</h1><p>{body}</p>
        <div className="cl-actions">{canBook&&<button className="cl-button" onClick={onBook}><CalendarDays size={18}/>{cfg.cta || 'Book an appointment'}</button>}{secondary&&<button className="cl-button cl-outline" onClick={secondary.onClick}>{secondary.label}</button>}</div>
      </div>
      <figure className="cl-hero-image"><img src={image} alt={alt} fetchpriority="high" style={{objectPosition:objectPosition(position),transform:imageTransform(position)}}/>
        {slides.length>1&&settings?.showPagination!==false&&<div className="cl-slides" aria-label="Clinic slides"><button aria-label="Previous slide" onClick={()=>setSlide((active+slides.length-1)%slides.length)}>‹</button><span>{active+1} / {slides.length}</span><button aria-label="Next slide" onClick={()=>setSlide((active+1)%slides.length)}>›</button></div>}
      </figure>
    </div>
  </section>;
}

function ClinicFilters({filters,onChange,departments,languages,video,showSearch,showFilters}){
  if(!showSearch&&!showFilters) return null;
  const update = (key,value)=>onChange({...filters,[key]:value});
  return <div className="cl-directory-filters" aria-label="Doctor filters">
    {showSearch&&<label><span><Search size={17}/> Search doctors</span><input value={filters.query} placeholder="Name or specialty" onChange={event=>update('query',event.target.value)}/></label>}
    {showFilters&&<>
      <label>Department<select value={filters.department} onChange={event=>update('department',event.target.value)}><option value="">All departments</option>{departments.map(department=><option key={department}>{department}</option>)}</select></label>
      {video&&<label>Appointment type<select value={filters.mode} onChange={event=>update('mode',event.target.value)}><option value="">Any type</option>{VISIT_MODES.map(mode=><option key={mode}>{mode}</option>)}</select></label>}
      {languages.length>0&&<label>Language<select value={filters.language} onChange={event=>update('language',event.target.value)}><option value="">Any language</option>{languages.map(language=><option key={language}>{language}</option>)}</select></label>}
    </>}
  </div>;
}

function DoctorCard({doctor,opening,onProfile,onBook}){
  return <article className="cl-doctor"><div className="cl-doctor-summary"><ClinicPortrait doctor={doctor}/><div><small>{doctor.department}</small><h3>{doctor.name}</h3>{Number(doctor.experience)>0&&<p>{doctor.experience} years of experience</p>}</div></div>
    <p className="cl-doctor-language">{doctor.languages || clinicModes(doctor).join(' · ')}</p>
    <div className="cl-doctor-opening"><Clock3 size={16}/>{opening?`Next opening · ${labelClinicDate(opening)}`:'No upcoming times listed'}</div>
    <div className="cl-doctor-actions"><button className="cl-link" aria-label={`View ${doctor.name}`} onClick={onProfile}>View profile</button><button className="cl-button cl-outline" aria-label={`Book with ${doctor.name}`} onClick={onBook}>Book visit</button></div>
  </article>;
}

function ClinicNewsletter({settings,onUpdateData,onToast}){
  return <section className="cl-section cl-content cl-newsletter"><h2>{settings?.title===DEFAULT_CONFIG.sectionSettings.newsletter.title?'Clinic updates':settings?.title || 'Clinic updates'}</h2>
    <form onSubmit={event=>{
      event.preventDefault();
      const email = String(new FormData(event.currentTarget).get('email') || '').trim().toLowerCase();
      onUpdateData?.(current=>{
        const list = clinicList(current.newsletter);
        if(list.some(item=>String(item.email).toLowerCase()===email)) return current;
        return {...current,newsletter:[{id:uid('sub'),email,date:new Date().toISOString()},...list]};
      },'Clinic newsletter signup');
      event.currentTarget.reset();onToast?.('Subscription saved.');
    }}><input type="email" name="email" aria-label="Email address" placeholder="Email address" required/><button className="cl-button" type="submit">{settings?.button || 'Sign me up'}</button></form>
  </section>;
}
