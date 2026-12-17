import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronRight, ClipboardList, Inbox, LayoutDashboard, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { ProtectedRoute } from '../auth/ProtectedRoute.jsx';
import NicheGlyph from '../brand/NicheGlyph.jsx';
import { formatDate, getNiche, niches, uid, withNicheHero } from '../data.js';
import { useDemoProject } from '../demoStore.js';
import { imageTransform, objectPosition } from '../image.js';
import { nicheOperations, recordList, requestStatuses } from '../nicheOperations.js';
import { ConfirmDialog, ImageEditor, Modal } from '../ui.jsx';
import CommerceStudio from '../ecommerce/EcommerceStudio.jsx';
import { inr } from '../ecommerce/ecommerceData.js';
import PropertyStudio from '../property/PropertyStudio.jsx';
import ClinicStudio from '../clinic/ClinicStudio.jsx';
import DiningStudio from '../dining/DiningStudio.jsx';
import StayStudio from '../stays/StayStudio.jsx';
import BeautyStudio from '../beauty/BeautyStudio.jsx';
import TrainingStudio from '../training/TrainingStudio.jsx';
import AdminAssistant from './AdminAssistant.jsx';
import { adminAppearance } from './assistantSettings.js';
import './nicheAdmin.css';

const roles = ['owner','editor'];
const operations = {property:PropertyStudio,hospital:ClinicStudio,clinic:ClinicStudio,restaurant:DiningStudio,hotel:StayStudio,salon:BeautyStudio,fitness:TrainingStudio};

export default function NicheAdmin({store}){
  const {niche,projectId} = useParams();
  const valid = niches.some(item=>item.id===niche);
  return <ProtectedRoute projectId={projectId} roles={roles} websiteAdmin>
    {valid ? <AdminRoute key={`${niche}/${projectId || 'sample'}`} nicheId={niche} projectId={projectId} store={store}/> : <MissingAdmin/>}
  </ProtectedRoute>;
}

function AdminShell({theme,niche,brand,appearance,logo,logoPosition,section,sitePath,items,current,onSelect,children}){
  const [mobile,setMobile] = useState(false);
  const [collapsed,setCollapsed] = useState(false);
  const dark = theme==='dark';

  useEffect(()=>{
    const title = document.title;
    const icon = document.head.querySelector('link[rel="icon"]');
    const iconHref = icon?.getAttribute('href');
    document.title = appearance.title===`${brand} admin` ? `${brand} Admin` : appearance.title;
    if(logo && icon) icon.setAttribute('href',logo);
    return ()=>{
      document.title = title;
      if(logo && icon && iconHref) icon.setAttribute('href',iconHref);
    };
  },[brand,logo,appearance.title]);

  useEffect(()=>{
    const close = event=>{ if(event.key==='Escape') setMobile(false); };
    window.addEventListener('keydown',close);
    return ()=>window.removeEventListener('keydown',close);
  },[]);

  function toggleSidebar(){
    const drawer = typeof window.matchMedia==='function' ? window.matchMedia('(max-width:800px)').matches : window.innerWidth<=800;
    if(drawer) setMobile(value=>!value);
    else setCollapsed(value=>!value);
  }

  return <div className={`app na-app${dark?' dark':''}${collapsed?' sidebar-collapsed':''}`} data-density={appearance.density} style={{'--na-color':appearance.accent}}>
    <aside className={`sidebar${mobile?' open':''}`} aria-label="Administration sidebar">
      <div className="na-brand" title={brand}>
        {logo ? <span className="na-brand-mark"><img src={logo} alt={`${brand} logo`} style={{objectPosition:objectPosition(logoPosition),transform:imageTransform(logoPosition)}}/></span> : <span className="na-brand-mark" role="img" aria-label={`${brand} logo`}><NicheGlyph name={niche.icon} size={25}/></span>}
        <div className="na-brand-identity"><strong>{brand}</strong><small>{niche.name}</small></div>
      </div>
      <nav className="na-nav" aria-label="Administration sections">
        {items.map(([id,label,Icon,count])=><button key={id} className={`nav-item${current===id?' active':''}`} title={label} aria-pressed={current===id} onClick={()=>{onSelect(id);setMobile(false)}}><Icon size={17}/><span>{label}</span>{count>0&&<b className="nav-count">{count}</b>}</button>)}
      </nav>
    </aside>
    {mobile&&<button className="scrim na-scrim" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
    <main className="main">
      <header className="topbar"><div className="top-left">
        <button className="icon-btn sidebar-toggle" aria-label="Toggle navigation" onClick={toggleSidebar}>{mobile||collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button>
        <span className="crumb">{brand}</span><ChevronRight size={14}/><b>{section}</b>
      </div><Link to={sitePath} className="btn btn-light na-site-action"><ArrowUpRight size={16}/> View website</Link></header>
      <div className="content na-content">{children}</div>
    </main>
  </div>;
}

function MissingAdmin(){
  return <main className="app na-missing"><h1>Website dashboard unavailable</h1><p>Check the admin link for your website.</p></main>;
}

function AdminRoute({nicheId,projectId,store}){
  const demo = useDemoProject(projectId ? null : nicheId);
  const project = projectId ? store.projects.find(item=>item.id===projectId && item.nicheId===nicheId) : demo.project;
  if(!project) return <MissingAdmin/>;
  const updateData = projectId ? (updater,label)=>store.updateData(projectId,updater,{history:false,label}) : demo.updateData;
  const updateConfig = projectId ? (updater,label)=>store.updateConfig(projectId,updater,{label}) : demo.updateConfig;
  return <AdminWorkspace niche={getNiche(nicheId)} project={project} updateData={updateData} updateConfig={updateConfig} error={projectId ? store.error : ''} sample={!projectId} theme={store.settings.workspaceTheme}/>;
}

function AdminWorkspace({niche,project,updateData,updateConfig,error,sample,theme}){
  const [tab,setTab] = useState('overview');
  const [notice,setNotice] = useState('');
  const config = withNicheHero(project.config,niche.id);
  const brand = config.brand || project.name;
  const appearance = adminAppearance(config,niche,brand);
  const adminTheme = appearance.theme==='workspace' ? theme : appearance.theme;
  const data = project.data || {};
  const profile = nicheOperations[niche.id];
  const openRequests = recordList(data.customerRequests).filter(request=>request.status!=='Resolved').length;
  const sitePath = sample ? `/demo/${niche.id}` : `/p/${encodeURIComponent(project.id)}`;
  const tabs = [['overview','Overview',LayoutDashboard],['operations',appearance.operationsLabel,ClipboardList],['inbox',appearance.inboxLabel,Inbox,openRequests],['website',appearance.contentLabel,Settings],['assistant','AI editor',Sparkles]];
  const section = tabs.find(([id])=>id===tab)[1];

  function select(id){ setTab(id);setNotice(''); }

  return <AdminShell theme={adminTheme} niche={niche} brand={brand} appearance={appearance} logo={config.logo} logoPosition={config.logoPosition} section={section} sitePath={sitePath} items={tabs} current={tab} onSelect={select}>
    <div>
      <div className="welcome-row na-heading"><div><h1>{appearance.title}</h1>{appearance.intro&&<p className="welcome-sub">{appearance.intro}</p>}</div></div>
      {error&&<div className="na-notice" role="alert">{error}</div>}
      {notice&&<div className="na-notice" role="status">{notice}</div>}
      {tab==='overview'&&<>
        <div className="stats-grid na-metrics">{profile.metrics.map(([key,label])=><button key={key} className="stat-card" onClick={()=>select('operations')}><span className="stat-icon"><ClipboardList size={16}/></span><strong className="stat-value">{recordList(data[key]).length}</strong><small className="stat-label">{label}</small></button>)}<button className="stat-card" onClick={()=>select('inbox')}><span className="stat-icon"><Inbox size={16}/></span><strong className="stat-value">{openRequests}</strong><small className="stat-label">Open website enquiries</small></button></div>
        <div className="na-overview-grid">
          <section className="na-panel"><h2>Recent enquiries</h2>{recordList(data.customerRequests).length ? <ul className="na-recent">{data.customerRequests.slice(0,4).map(request=><li key={request.reference}><strong>{request.topic}</strong><span>{request.status}</span></li>)}</ul> : <p>Enquiries submitted on the public website appear here.</p>}<button className="btn btn-light" onClick={()=>select('inbox')}>Open inbox</button></section>
          <section className="na-panel"><h2>{appearance.contentLabel}</h2><p>{recordList(config.heroSlides).length} hero slides · {recordList(config.siteUpdates).length} published updates</p><button className="btn btn-light" onClick={()=>select('website')}>Manage website content</button></section>
        </div>
      </>}
      {tab==='operations'&&<section className="na-panel"><h2>{appearance.operationsLabel}</h2><Operations nicheId={niche.id} project={project} data={data} config={config} updateData={updateData} updateConfig={updateConfig} notify={setNotice}/></section>}
      {tab==='inbox'&&<RequestInbox data={data} updateData={updateData}/>}
      {tab==='website'&&<WebsiteSettings config={config} updateConfig={updateConfig} notify={setNotice}/>}
      {tab==='assistant'&&<AdminAssistant project={project} niche={niche} config={config} sample={sample} updateConfig={updateConfig} onApplied={target=>setNotice(target==='admin'?'Admin dashboard updated':'Public website copy updated')}/>}
    </div>
  </AdminShell>;
}

function RequestInbox({data,updateData}){
  const [query,setQuery] = useState('');
  const [filter,setFilter] = useState('');
  const list = recordList(data.customerRequests).filter(request=>(!filter || request.status===filter) &&
    [request.name,request.email,request.reference,request.topic,request.related].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  return <section className="na-panel"><h2>Website enquiries</h2>
    <div className="na-filters"><label className="lt-top-search"><Search size={16}/> <input type="search" aria-label="Search enquiries" placeholder="Name, topic or reference" value={query} onChange={event=>setQuery(event.target.value)}/></label><select aria-label="Filter enquiry status" value={filter} onChange={event=>setFilter(event.target.value)}><option value="">All statuses</option>{requestStatuses.map(status=><option key={status}>{status}</option>)}</select></div>
    {!list.length&&<p className="na-empty">{query||filter?'No enquiries match these filters.':'New enquiries from the public website will appear here.'}</p>}
    <div className="na-records">{list.map(request=><article key={request.reference} className="na-record"><div>
      <strong>{request.topic}</strong><span>{request.name} · {request.email}</span><small>{request.reference} · {formatDate(request.createdAt)}</small>
      {request.related&&<p>{request.related}</p>}{request.message&&<p>{request.message}</p>}
    </div><label>Enquiry status<select aria-label={`Status for ${request.reference}`} value={request.status} onChange={event=>{
      const status = event.target.value;
      updateData(current=>({...current,customerRequests:recordList(current.customerRequests).map(item=>item.reference===request.reference?{...item,status}:item)}),'Enquiry status changed');
    }}>{requestStatuses.map(status=><option key={status}>{status}</option>)}</select></label></article>)}</div>
  </section>;
}

function Operations({nicheId,project,config,data,updateData,updateConfig,notify}){
  const [image,setImage] = useState(null);
  const Studio = operations[nicheId];
  const imageCollection = nicheId==='property' ? 'properties' : 'products';
  const item = image && recordList(data[imageCollection]).find(record=>record.id===image);
  function saveImage(value,position){
    updateData(current=>({...current,[imageCollection]:recordList(current[imageCollection]).map(record=>{
      if(record.id!==image) return record;
      const gallery = recordList(record.gallery).filter(source=>source!==record.image);
      return {...record,image:value,gallery:value?[value,...gallery]:gallery,position};
    })}),'Catalogue photo changed');
    setImage(null);
  }
  return <>
    {Studio&&<Studio data={data} onUpdate={updateData} notify={notify} onEditImage={setImage}/>}
    {nicheId==='commerce'&&<>
      <OrderDesk data={data} updateData={updateData}/>
      <CommerceStudio data={data} cfg={config} editConfig={updateConfig} updateData={(updater,options)=>updateData(updater,options.label)} notify={notify}
        editField={(field,value,label)=>updateConfig(current=>({...current,[field]:value}),label)} setImageTarget={target=>setImage(target.productId)}/>
    </>}
    {nicheId==='coaching'&&<CoachingDesk project={project} data={data} updateData={updateData}/>}
    {item&&<Modal title={`Photo for ${item.name}`} onClose={()=>setImage(null)} width={680}>
      <ImageEditor value={item.image} position={item.position} onApply={saveImage} onRemove={()=>saveImage('')}/>
    </Modal>}
  </>;
}

const fulfilment = ['Placed','Preparing','Out for delivery','Delivered','Cancelled'];
const deliverySteps = ['Order placed','Preparing your order','Out for delivery','Delivered'];

function OrderDesk({data,updateData}){
  const orders = recordList(data.orders);
  return <section className="na-subsection"><h3>Order fulfilment</h3>
    {orders.length ? <div className="na-records">{orders.map(order=><article className="na-record" key={order.id}><div><strong>{order.id} · {inr(order.total)}</strong><span>{recordList(order.items).map(item=>`${item.name} × ${item.qty}`).join(', ')}</span><small>{formatDate(order.date)}</small></div><label>Fulfilment status<select aria-label={`Order status for ${order.id}`} value={order.status} onChange={event=>{
      const status = event.target.value;
      updateData(current=>({...current,orders:recordList(current.orders).map(record=>{
        if(record.id!==order.id) return record;
        const date = new Date().toISOString();
        const timeline = status==='Cancelled' ? [{label:deliverySteps[0],done:true,date:record.date},{label:'Cancelled',done:true,date}] : deliverySteps.map((label,index)=>{
          const done = index<=fulfilment.indexOf(status);
          return {label,done,date:done ? record.timeline?.find(step=>step.label===label)?.date || (index===0 ? record.date : date) : ''};
        });
        return {...record,status,timeline};
      })}),'Order fulfilment changed');
    }}>{fulfilment.map(status=><option key={status}>{status}</option>)}</select></label></article>)}</div> : <p className="na-empty">Orders placed in the storefront appear here.</p>}
  </section>;
}

function CoachingDesk({project,data,updateData}){
  const auth = useAuth();
  const statuses = ['New','In review','Accepted','Declined'];
  const admissions = recordList(data.admissions);
  return <>
    <section className="na-subsection"><h3>Course catalogue</h3><div className="na-records">{recordList(data.courses).map(course=><article className="na-record" key={course.id}><div><strong>{course.name}</strong><span>{course.teacher} · {recordList(course.lessons).length} lessons</span></div><label className="na-checkbox"><input type="checkbox" checked={course.published!==false} onChange={event=>{
      const published = event.target.checked;
      updateData(current=>({...current,courses:recordList(current.courses).map(item=>item.id===course.id?{...item,published}:item)}),'Course visibility changed');
    }}/> Published</label></article>)}</div></section>
    <section className="na-subsection"><h3>Cohort applications</h3>{admissions.length ? <div className="na-records">{admissions.map(application=><article className="na-record" key={application.id}><div><strong>{application.name}</strong><span>{application.email}</span><p>{application.goal}</p></div><label>Application status<select aria-label={`Status for ${application.name}`} value={application.status || 'New'} onChange={event=>{
      const status = event.target.value;
      updateData(current=>({...current,admissions:recordList(current.admissions).map(item=>item.id===application.id?{...item,status}:item)}),'Application status changed');
    }}>{statuses.map(status=><option key={status}>{status}</option>)}</select></label></article>)}</div> : <p className="na-empty">Applications submitted on the academy website appear here.</p>}</section>
    {(!auth.enabled || auth.hasRole(project.id,['owner']))&&<Link className="btn btn-light" to={`/coaching/admin/${encodeURIComponent(project.id)}`}>Open learning administration <ArrowUpRight size={15}/></Link>}
  </>;
}

function WebsiteSettings({config,updateConfig,notify}){
  const slides = recordList(config.heroSlides);
  const updates = recordList(config.siteUpdates);
  const [selected,setSelected] = useState(null);
  const [removing,setRemoving] = useState(null);
  const editing = selected && slides.find(slide=>slide.id===selected.id);

  function saveSlide(event){
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const content = {headline:form.get('headline').trim(),subhead:form.get('subhead').trim(),image:form.get('image').trim()};
    updateConfig(current=>({...current,heroPreset:false,heroSlides:selected.create ? [...recordList(current.heroSlides),{...selected.slide,...content}] : recordList(current.heroSlides).map(item=>item.id===selected.id?{...item,...content}:item)}),'Hero slide saved');
    setSelected(null);
    notify('Hero slide saved');
  }

  function move(id,offset){
    updateConfig(current=>{
      const next = [...recordList(current.heroSlides)];
      const index = next.findIndex(slide=>slide.id===id);
      const target = index+offset;
      if(index<0 || target<0 || target>=next.length) return current;
      [next[index],next[target]] = [next[target],next[index]];
      return {...current,heroPreset:false,heroSlides:next};
    },'Hero slides reordered');
  }

  function publish(event){
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const update = {id:uid('update'),title:form.get('title').trim(),message:form.get('message').trim()};
    if(!update.title || !update.message) return;
    updateConfig(current=>({...current,siteUpdates:[update,...recordList(current.siteUpdates)]}),'Website update published');
    event.currentTarget.reset();
    notify('Website update published');
  }

  return <div className="na-content-grid">
    <section className="na-panel"><div className="na-panel-heading"><h2>Hero slides</h2><button className="btn btn-primary" onClick={()=>setSelected({create:true,slide:{id:uid('slide'),image:'',position:{x:50,y:50,scale:100}}})}><Plus size={16}/> Add slide</button></div>
      <p>Arrange slides in the order visitors should see them.</p>
      <label className="na-checkbox na-carousel-control"><input type="checkbox" checked={config.sectionSettings?.hero?.showPagination!==false} onChange={event=>{
        const showPagination = event.target.checked;
        updateConfig(current=>({...current,sectionSettings:{...current.sectionSettings,hero:{...current.sectionSettings?.hero,showPagination}}}),'Slider controls changed');
      }}/> Show slider controls</label>
      <div className="na-records">{slides.map((slide,index)=><article key={slide.id} className="na-record na-slide"><div>{slide.image&&<img src={slide.image} alt="" loading="lazy"/>}<strong>{slide.headline || config.headline || 'Main headline'}</strong></div><div className="na-row-actions">
        <button className="btn btn-light" onClick={()=>setSelected(slide)} aria-label={`Edit slide ${index+1}`}>Edit</button>
        <button className="icon-btn" aria-label={`Move slide ${index+1} up`} disabled={index===0} onClick={()=>move(slide.id,-1)}><ArrowUp size={16}/></button>
        <button className="icon-btn" aria-label={`Move slide ${index+1} down`} disabled={index===slides.length-1} onClick={()=>move(slide.id,1)}><ArrowDown size={16}/></button>
        <button className="icon-btn" aria-label={`Remove slide ${index+1}`} onClick={()=>setRemoving({id:slide.id,field:'heroSlides',label:'slide'})}><Trash2 size={16}/></button>
      </div></article>)}</div>
    </section>
    <section className="na-panel"><h2>Website updates</h2><p>Updates appear in the help menu on the public website.</p>
      <form className="na-form" onSubmit={publish}><label>Update title<input name="title" required maxLength={100}/></label><label>Update message<textarea name="message" required maxLength={800} rows={3}/></label><button className="btn btn-primary" type="submit">Publish update</button></form>
      <div className="na-records">{updates.map(update=><article className="na-record" key={update.id}><div><strong>{update.title}</strong><p>{update.message}</p></div><button className="icon-btn" aria-label={`Remove ${update.title}`} onClick={()=>setRemoving({id:update.id,field:'siteUpdates',label:'website update'})}><Trash2 size={16}/></button></article>)}</div>
    </section>
    {selected&&<Modal title={editing?'Edit hero slide':'Add hero slide'} onClose={()=>setSelected(null)}><form className="na-form" onSubmit={saveSlide}>
      <label>Slide headline<input name="headline" maxLength={100} defaultValue={selected.headline} placeholder={config.headline}/></label>
      <label>Slide text<textarea name="subhead" rows={3} maxLength={240} defaultValue={selected.subhead}/></label>
      {editing?.image?.startsWith('data:') ? <input type="hidden" name="image" value={editing.image}/> : <label>Slide image path or URL<input name="image" maxLength={2048} defaultValue={selected.image}/></label>}
      <button className="btn btn-primary" type="submit">Save slide</button>
    </form></Modal>}
    {removing&&<ConfirmDialog title={`Remove ${removing.label}?`} message={`The ${removing.label} will be removed from the public website.`} confirmLabel="Remove" onClose={()=>setRemoving(null)} onConfirm={()=>{
      updateConfig(current=>({...current,heroPreset:removing.field==='heroSlides'?false:current.heroPreset,[removing.field]:recordList(current[removing.field]).filter(item=>item.id!==removing.id)}),`Removed ${removing.label}`);
    }}/>}
  </div>;
}
