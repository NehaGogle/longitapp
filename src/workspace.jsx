import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarDays,
  Check, ChevronDown, ChevronRight, CircleHelp, ClipboardList, Clock3, CloudUpload, Code2, Copy, CreditCard,
  Download, FileText, GraduationCap, History, Hospital, Image as ImageIcon, Layers3, LayoutDashboard, LayoutGrid, Link2, List, Mail,
  LogIn, LogOut, MessageSquare, Moon, MoreHorizontal, Palette, PanelLeftClose, PanelLeftOpen, Plus,
  Redo2, RotateCcw, Save, Search, Settings2, ShieldCheck, ShoppingBag, Sun, Trash2, Undo2, UserPlus,
  Upload, Users, WandSparkles, X
} from 'lucide-react';
import BrandLogo from './brand/BrandLogo.jsx';
import NicheGlyph from './brand/NicheGlyph.jsx';
import WebsiteAdministration from './admin/WebsiteAdministration.jsx';
import CoachingSite from './coaching/CoachingSite.jsx';
import { ensureCoachingConfig } from './coaching/coachingData.js';
import EcommerceSite from './ecommerce/EcommerceSite.jsx';
import { ensureCommerceConfig } from './ecommerce/ecommerceData.js';
import CommerceTab from './ecommerce/EcommerceStudio.jsx';
import PropertySite from './property/PropertySite.jsx';
import PropertyStudio from './property/PropertyStudio.jsx';
import ClinicSite from './clinic/ClinicSite.jsx';
import ClinicStudio from './clinic/ClinicStudio.jsx';
import DiningSite from './dining/DiningSite.jsx';
import DiningStudio from './dining/DiningStudio.jsx';
import { DINING_BRAND } from './dining/diningMenu.js';
import { STAY_BRAND } from './stays/stayRooms.js';
import { BEAUTY_BRAND } from './beauty/beautyServices.js';
import { TRAINING_BRAND } from './training/trainingSeed.js';
import { ConfirmDialog, EmptyState, Field, ImageEditor, Modal, Select, StatusPill, TextArea, TextInput, Toggle } from './ui.jsx';
import { DEFAULT_CONFIG, FONT_OPTIONS, PROJECT_STATUSES, SECTION_LIBRARY, clone, createProject, formatDate, getNiche, healthcareBrand, img, isHealthcareNiche, mergeConfig, niches, STATUS_COLOR, STATUS_LABEL, uid } from './data.js';
import { prepareImage } from './image.js';
import { clearSupabaseConfig, isSupabaseConfigured, saveSupabaseConfig, supabase } from './supabase.js';
import { useAuth } from './auth/AuthProvider.jsx';

const StaySite = React.lazy(()=>import('./stays/StaySite.jsx'));
const StayStudio = React.lazy(()=>import('./stays/StayStudio.jsx'));
const BeautySite = React.lazy(()=>import('./beauty/BeautySite.jsx'));
const BeautyStudio = React.lazy(()=>import('./beauty/BeautyStudio.jsx'));
const TrainingSite = React.lazy(()=>import('./training/TrainingSite.jsx'));
const TrainingStudio = React.lazy(()=>import('./training/TrainingStudio.jsx'));
const ClientSite = React.lazy(()=>import('./client.jsx'));

const TABS = [
  {id:'content',label:'Content'},
  {id:'design',label:'Design'},
  {id:'sections',label:'Sections'},
  {id:'site',label:'Site'},
  {id:'history',label:'History'}
];

const SECTION_ICONS = {
  hero:ImageIcon,trust:ShieldCheck,featured:ShoppingBag,story:BookOpen,
  testimonials:MessageSquare,faq:CircleHelp,newsletter:Mail,'hospital-services':Hospital,
  'training-timetable':CalendarDays,'training-memberships':CreditCard,
  'learning-path':GraduationCap,instructors:Users,'progress-showcase':Activity,admissions:CalendarDays,
  'ec-promos':ImageIcon,'ec-categories':LayoutGrid,'ec-trending':ShoppingBag,
  'ec-new':WandSparkles,'ec-bestsellers':ShoppingBag,'ec-sellers':Users,'ec-testimonials':MessageSquare
};

export default function Workspace({store,onOpenPreview,onSignOut,mode='overview'}){
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const {projects,settings,notifications,unreadCount,error,saving} = store;
  const active = projects.find(p=>p.id===settings.lastProjectId) || projects[0] || null;
  const niche = getNiche(active?.nicheId || settings.lastNiche || 'commerce');
  const healthcare = isHealthcareNiche(niche.id);
  const restaurant = niche.id==='restaurant';
  const hotel = niche.id==='hotel';
  const salon = niche.id==='salon';
  const fitness = niche.id==='fitness';
  const cfg = active?.config ? mergeConfig(DEFAULT_CONFIG,active.config) : clone(DEFAULT_CONFIG);
  const siteCfg = niche.id === 'coaching' ? ensureCoachingConfig(active?.config)
    : niche.id === 'commerce' ? ensureCommerceConfig(active?.config) : cfg;
  const data = active?.data || {};

  const requestedView = mode==='studio' ? 'studio' : new URLSearchParams(location.search).get('view')==='admin' ? 'admin' : location.state?.workspaceView || 'overview';
  const [view,setView] = useState(requestedView);
  const [projectView,setProjectView] = useState('list');
  const [editing,setEditing] = useState(location.state?.tab || 'content');
  const [mobile,setMobile] = useState(false);
  const [collapsed,setCollapsed] = useState(false);
  const toggleSidebar = ()=>{
    const drawer = typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width:800px)').matches
      : window.innerWidth <= 800;
    if(drawer) setMobile(v=>!v);
    else setCollapsed(v=>!v);
  };
  const [device,setDevice] = useState('desktop');
  const [search,setSearch] = useState('');
  const [statusFilter,setStatusFilter] = useState('all');
  const [nicheFilter,setNicheFilter] = useState('all');
  const [sort,setSort] = useState('updated');
  const [toast,setToast] = useState(null);
  const [menu,setMenu] = useState(null);
  const [modal,setModal] = useState(null);
  const [confirm,setConfirm] = useState(null);
  const [sectionTarget,setSectionTarget] = useState(null);
  const [imageTarget,setImageTarget] = useState(null);
  const [dragIndex,setDragIndex] = useState(null);
  const [versionLabel,setVersionLabel] = useState('');
  const [supabaseForm,setSupabaseForm] = useState({url:'',anonKey:''});
  const [supabaseMessage,setSupabaseMessage] = useState('');
  const [importText,setImportText] = useState('');
  const touched = useRef(new Set());
  const builderRef = useRef(null);

  useEffect(()=>{
    setView(requestedView);
    if(location.state?.tab) setEditing(location.state.tab);
  },[requestedView,location.state]);
  const toastTimer = useRef(null);

  useEffect(()=>{
    if(!mobile) return;
    const onKey = event => { if(event.key === 'Escape'){ setMobile(false); setMenu(null); } };
    window.addEventListener('keydown',onKey);
    return ()=>window.removeEventListener('keydown',onKey);
  },[mobile,menu]);

  const notify = (message,type='success')=>{
    clearTimeout(toastTimer.current);
    setToast({message,type,id:uid('toast')});
    toastTimer.current = setTimeout(()=>setToast(null),2600);
  };
  useEffect(()=>()=>clearTimeout(toastTimer.current),[]);
  const theme = settings.workspaceTheme === 'dark';
  const clientTheme = settings.clientTheme === 'dark';

  useEffect(()=>{
    document.documentElement.style.colorScheme = theme ? 'dark' : 'light';
  },[theme]);

  useEffect(()=>{
    if(niche.id !== 'coaching' && editing === 'learning') setEditing('content');
    if(niche.id !== 'commerce' && editing === 'commerce') setEditing('content');
    if(niche.id !== 'property' && editing === 'listings') setEditing('content');
    if(!healthcare && editing === 'clinic') setEditing('content');
    if(!restaurant && editing === 'dining') setEditing('content');
    if(!hotel && editing === 'stays') setEditing('content');
    if(!salon && editing === 'beauty') setEditing('content');
    if(!fitness && editing === 'training') setEditing('content');
  },[niche.id,healthcare,restaurant,hotel,salon,fitness,editing]);

  useEffect(()=>{
    const onKey = e=>{
      const typing = ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);
      if(!typing && (e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='z'){
        e.preventDefault();
        if(e.shiftKey) store.redo(active?.id); else store.undo(active?.id);
      }
      if(!typing && (e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='y'){
        e.preventDefault(); store.redo(active?.id);
      }
    };
    window.addEventListener('keydown',onKey);
    return ()=>window.removeEventListener('keydown',onKey);
  },[store,active?.id]);

  const editConfig = (updater,label='Edited website',options={})=>{
    if(!active) return;
    store.updateConfig(active.id,updater,{history:true,label,...options});
  };
  const editField = (key,value,label)=>{
    if(!active) return;
    const shouldHistory = !touched.current.has(key);
    touched.current.add(key);
    store.updateConfig(active.id,c=>({...c,[key]:value}),{history:shouldHistory,label:label||`Edited ${key}`});
  };
  const endField = key => touched.current.delete(key);
  const editNested = (group,key,value,label)=>{
    if(!active) return;
    const signature = `${group}.${key}`;
    const shouldHistory = !touched.current.has(signature);
    touched.current.add(signature);
    store.updateConfig(active.id,c=>({...c,[group]:{...(c[group]||{}),[key]:value}}),{history:shouldHistory,label:label||`Edited ${key}`});
  };

  const goOverview = ()=>{
    setView('overview');
    setMobile(false);
    if(mode!=='overview'||requestedView==='admin') navigate('/overview');
  };

  const goProjects = ()=>{
    setView('projects');
    setMobile(false);
    if(mode==='studio'||requestedView==='admin') navigate('/',{state:{workspaceView:'projects'}});
  };

  const goAdministration = ()=>{
    setView('admin');
    setMobile(false);
    if(mode==='studio') navigate('/?view=admin');
  };

  const openProjectOverview = project=>{
    store.setSetting('lastProjectId',project.id);
    setView('overview');
    if(requestedView==='admin') navigate({search:''},{replace:true});
    notify('Project opened');
  };

  const selectNiche = id=>{
    store.setSetting('lastNiche',id);
    let project = projects.find(p=>p.nicheId===id);
    if(!project){
      const sampleBrand = isHealthcareNiche(id)?healthcareBrand(id):id==='restaurant'?DINING_BRAND:id==='hotel'?STAY_BRAND:id==='salon'?BEAUTY_BRAND:id==='fitness'?TRAINING_BRAND:null;
      const clientBrand = sampleBrand || getNiche(id).name;
      const name = sampleBrand || `${clientBrand} website`;
      project = store.createNewProject({name,clientBrand,nicheId:id,status:'draft'});
      notify(`Created a ${getNiche(id).name} draft project`);
    }
    store.setSetting('lastProjectId',project.id);
    setMobile(false);
    setView('studio');
    navigate(`/studio/${encodeURIComponent(project.id)}`,{state:{tab:'design'}});
  };

  const openStudio = tab=>{
    setView('studio');
    setEditing(tab);
    setMobile(false);
    if(!active?.id) return;
    if(mode==='studio') setEditing(tab);
    else navigate(`/studio/${encodeURIComponent(active.id)}`,{state:{tab}});
  };

  const openCreate = preset=>{ setModal({type:'project',mode:'create',preset}); setMobile(false); };
  const openEdit = project=>setModal({type:'project',mode:'edit',project});
  const doPreview = project=>{
    const id = project?.id || active?.id;
    if(!id){ notify('Create a project first.','error'); return; }
    onOpenPreview?.(id);
  };
  const copySiteLink = (path,label)=>{
    const url = new URL(`#${path}`,window.location.href).href;
    if(navigator.clipboard?.writeText){
      navigator.clipboard.writeText(url).then(()=>notify(`${label} copied`)).catch(()=>notify(`${label}: ${url}`,'info'));
    } else {
      notify(`${label}: ${url}`,'info');
    }
  };

  const copyLink = (project)=>{
    const id = project?.id || active?.id;
    if(!id) return notify('Create a project first.','error');
    copySiteLink(`/p/${encodeURIComponent(id)}`,'Preview link');
  };

  const unread = notifications.filter(n=>!n.read).length;
  const filteredProjects = useMemo(()=>{
    let list = [...projects];
    const q = search.trim().toLowerCase();
    if(q) list = list.filter(p=>`${p.name} ${p.clientBrand} ${getNiche(p.nicheId).name}`.toLowerCase().includes(q));
    if(statusFilter!=='all') list = list.filter(p=>p.status===statusFilter);
    if(nicheFilter!=='all') list = list.filter(p=>p.nicheId===nicheFilter);
    list.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='created'?b.createdAt.localeCompare(a.createdAt):b.updatedAt.localeCompare(a.updatedAt));
    return list;
  },[projects,search,statusFilter,nicheFilter,sort]);

  const searchResults = useMemo(()=>{
    const q = search.trim().toLowerCase();
    if(!q) return [];
    return projects.filter(p=>`${p.name} ${p.clientBrand} ${getNiche(p.nicheId).name}`.toLowerCase().includes(q)).slice(0,5);
  },[projects,search]);

  const uploadImage = async (file,target)=>{
    if(!file) return;
    try {
      const result = await prepareImage(file,{quality:settings.imageQuality||0.82});
      if(target.type==='logo') editConfig(c=>({...c,logo:result.dataUrl,logoPosition:{x:50,y:50,scale:100}}),'Logo uploaded');
      if(target.type==='hero') editConfig(c=>({...c,heroImage:result.dataUrl,heroPosition:{x:50,y:50,scale:100}}),'Hero image uploaded');
      if(target.type==='product'&&active) store.updateData(active.id,d=>({...d,products:(d.products||[]).map(p=>p.id===target.productId?{...p,image:result.dataUrl,gallery:[result.dataUrl,...(p.gallery||[])].slice(0,3)}:p)}),{history:true,label:'Product image uploaded',notification:'Product image uploaded'});
      notify(target.type==='logo'?'Logo updated':target.type==='product'?'Product image updated':'Hero image updated');
    } catch(e){ notify(e.message,'error'); }
  };

  const applyImage = (dataUrl,position)=>{
    if(!imageTarget) return;
    if(imageTarget.type==='logo') editConfig(c=>({...c,logo:dataUrl,logoPosition:position}),'Logo cropped');
    if(imageTarget.type==='hero') editConfig(c=>({...c,heroImage:dataUrl,heroPosition:position}),'Hero image cropped');
    if(imageTarget.type==='slide') editConfig(c=>({...c,heroSlides:(c.heroSlides||[]).map(s=>s.id===imageTarget.slideId?{...s,image:dataUrl,position}:s)}),'Slide image updated');
    if(imageTarget.type==='product'&&active) store.updateData(active.id,d=>({...d,products:(d.products||[]).map(p=>p.id===imageTarget.productId?{...p,image:dataUrl,gallery:[dataUrl,...(p.gallery||[])].slice(0,3)}:p)}),{history:true,label:'Product image cropped',notification:'Product image updated'});
    if(imageTarget.type==='property'&&active) store.updateData(active.id,d=>({...d,properties:(d.properties||[]).map(p=>p.id===imageTarget.propertyId?{...p,image:dataUrl}:p)}),{history:true,label:'Property image updated',notification:'Property image updated'});
    setImageTarget(null); notify('Image applied to preview');
  };

  const markSectionsCustomized = c => niche.id==='commerce'
    ? {...c,commerce:{...ensureCommerceConfig(c).commerce,sectionsCustomized:true}} : c;
  const moveSection = (from,to)=>{
    if(to<0 || to>=cfg.sections.length) return;
    const sections = [...cfg.sections];
    const [item] = sections.splice(from,1);
    sections.splice(to,0,item);
    editConfig(c=>markSectionsCustomized({...c,sections}),'Section reordered');
  };
  const duplicateSection = id=>{
    const index = cfg.sections.indexOf(id);
    if(index<0) return;
    const sections = [...cfg.sections];
    sections.splice(index+1,0,id);
    editConfig(c=>markSectionsCustomized({...c,sections}),'Section duplicated');
    notify('Section duplicated');
  };

  const saveVersion = ()=>{
    if(!active) return;
    store.saveVersion(active.id,versionLabel.trim()||'Manual save');
    setVersionLabel(''); notify('Version saved');
  };

  const supabaseAction = async action=>{
    setSupabaseMessage('');
    try {
      if(action==='save'){ saveSupabaseConfig({url:supabaseForm.url,anonKey:supabaseForm.anonKey}); setSupabaseMessage('Connection details saved for this browser. Use environment variables for deployment.'); }
      if(action==='clear'){ clearSupabaseConfig(); setSupabaseMessage('Connection details removed from this browser.'); }
      if(action==='test'){
        if(!isSupabaseConfigured()) throw new Error('Add a URL and anon key first.');
        await supabase.testConnection();
        setSupabaseMessage('Connection successful.');
      }
    } catch(e){ setSupabaseMessage(e.message); }
  };

  const editorTabs = niche.id === 'coaching'
    ? [...TABS.slice(0,4),{id:'learning',label:'Learning'},{id:'history',label:'History'}]
    : niche.id === 'commerce'
    ? [...TABS.slice(0,4),{id:'commerce',label:'Store'},{id:'history',label:'History'}]
    : niche.id === 'property'
    ? [...TABS.slice(0,4),{id:'listings',label:'Listings'},{id:'history',label:'History'}]
    : healthcare
    ? [...TABS.slice(0,4),{id:'clinic',label:niche.id==='hospital'?'Reception':'Clinic'},{id:'history',label:'History'}]
    : restaurant
    ? [...TABS.slice(0,4),{id:'dining',label:'Dining'},{id:'history',label:'History'}]
    : hotel
    ? [...TABS.slice(0,4),{id:'stays',label:'Front desk'},{id:'history',label:'History'}]
    : salon
    ? [...TABS.slice(0,4),{id:'beauty',label:'Salon'},{id:'history',label:'History'}]
    : fitness
    ? [...TABS.slice(0,4),{id:'training',label:'Gym'},{id:'history',label:'History'}]
    : TABS;
  const appClass = `app ${theme?'dark':''} ${collapsed?'sidebar-collapsed':''}`;

  if(!projects.length && view!=='admin') return <div className={appClass}>
    <main className="main main-empty"><div className="content"><EmptyState icon={Layers3} title="No projects yet" text="Create your first client project to start customizing a website." action={<button className="btn btn-primary" onClick={()=>openCreate()}><Plus size={15}/> New project</button>}/></div></main>
    {modal?.type==='project'&&<ProjectModal store={store} mode="create" preset={modal.preset} onClose={()=>setModal(null)} onDone={p=>{store.setSetting('lastProjectId',p.id);notify('Project created');}}/>}
    {toast&&<div className="toast"><Check size={16}/>{toast.message}</div>}
  </div>;

  return <div className={appClass}>
   <aside className={`sidebar${mobile?' open':''}${menu==='profile'?' menu-open':''}`}>
     <div className="brand">
        <BrandLogo variant="full" surface="dark" className="sidebar-logo" alt="LONGITAPP full logo"/>
        <span className="sidebar-icon-tile"><BrandLogo variant="icon" surface="dark" className="sidebar-logo-icon" alt="LONGITAPP icon"/></span>
      </div>
     <div className="side-label">WORKSPACE</div>
     <button title="Overview" className={`nav-item ${view==='overview'?'active':''}`} onClick={goOverview}><LayoutDashboard size={17}/> <span>Overview</span></button>

     <button title="Client projects" className={`nav-item ${view==='projects'?'active':''}`} onClick={goProjects}><Users size={17}/> <span>Client projects</span><span className="nav-count">{String(projects.length).padStart(2,'0')}</span></button>
     <button title="Website administration" className={`nav-item ${view==='admin'?'active':''}`} aria-current={view==='admin'?'page':undefined} onClick={goAdministration}><ClipboardList size={17}/> <span>Website administration</span></button>
     <div className="side-label niche-label">WEBSITE NICHES <button type="button" title="Add a niche project" onClick={()=>openCreate()} aria-label="Add a niche project"><Plus size={14}/></button></div>
     <div className="niche-nav">{niches.map(n=><button key={n.id} title={n.name} className={`niche-item ${niche.id===n.id?'selected':''}`} onClick={()=>selectNiche(n.id)}><span className="niche-icon" style={{background:n.color+'18',color:n.color}}><NicheGlyph name={n.icon} size={16}/></span><span className="niche-name">{n.name}</span><span className="dot"/></button>)}</div>
     <div className="sidebar-bottom">
       <div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Need a hand?</b><p>Your Longitapp guide is here whenever you need it.</p><button onClick={()=>setModal({type:'help'})}>Open help centre <ArrowUpRight size={13}/></button></div>
       <div className="lt-menu-wrap profile-wrap"><button className="profile profile-button" onClick={()=>setMenu(menu==='profile'?null:'profile')} aria-expanded={menu==='profile'}><div className="avatar">L</div><div className="profile-copy"><b>Your workspace</b><small>{auth.enabled ? (auth.user?.email || 'Signed in') : 'Longitapp owner · local demo'}</small></div><MoreHorizontal size={18} className="muted"/></button>
          {menu==='profile'&&<ProfileMenu store={store} auth={auth} onClose={()=>setMenu(null)} onAction={action=>{
            setMenu(null);
            if(action==='settings') setModal({type:'supabase'});
            if(action==='export') setModal({type:'data'});
            if(action==='help') setModal({type:'help'});
            if(action==='theme') store.setSetting('workspaceTheme',theme?'light':'dark');
            if(action==='login') navigate('/login');
            if(action==='signup') navigate('/signup');
            if(action==='signout') onSignOut?.();
          }}/>}
        </div>
      </div>
    </aside>
   {mobile&&<div className="scrim" onClick={()=>setMobile(false)}/>}

   <main className="main"><header className="topbar">
     <div className="top-left">
       <button className="icon-btn sidebar-toggle" title="Toggle navigation" onClick={toggleSidebar} aria-label="Toggle navigation">{(mobile||collapsed)?<PanelLeftOpen size={18} className="collapse-icon"/>:<PanelLeftClose size={18} className="collapse-icon"/>}</button>
        
       <span className="crumb">{view==='projects'?'Client projects':view==='studio'?'Design studio':'Workspace'}</span><ChevronRight size={14}/><b>{view==='admin'?'Website administration':view==='projects'?`${filteredProjects.length} projects`:active?.name||niche.name}</b>
     </div>
     <div className="top-actions">
       <div className="lt-top-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')goProjects()}} placeholder="Search projects" aria-label="Search projects"/>
         {searchResults.length>0&&<div className="lt-search-results">{searchResults.map(p=><button key={p.id} onClick={()=>{openProjectOverview(p);setSearch('')}}><b>{p.name}</b><span>{getNiche(p.nicheId).name}</span></button>)}</div>}
       </div>
       <span className="saved"><span/> {saving?'Saving…':'All changes saved'}</span>
       <div className="lt-menu-wrap">
         <button className="icon-btn" title="Notifications" onClick={()=>setMenu(menu==='notifications'?null:'notifications')}><Bell size={17}/>{unread>0&&<i className="lt-bell-dot"/>}</button>
         {menu==='notifications'&&<NotificationMenu store={store} onClose={()=>setMenu(null)} onToast={notify}/>}
       </div>
       <button className="icon-btn" title="Toggle theme" onClick={()=>store.setSetting('workspaceTheme',theme?'light':'dark')}>{theme?<Sun size={17}/>:<Moon size={17}/>}</button>
       <button className="icon-btn" title="Save version" onClick={saveVersion}><Save size={17}/></button>
     </div>
   </header>

   <div className="content">
     {view==='admin' ? <WebsiteAdministration projects={projects} onCopy={path=>copySiteLink(path,'Admin link')}/>
     : view==='projects' ? <ProjectsView store={store} projects={filteredProjects} total={projects.length} search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter} nicheFilter={nicheFilter} setNicheFilter={setNicheFilter} sort={sort} setSort={setSort} onOpen={openProjectOverview} onCreate={()=>openCreate()} onEdit={openEdit} onDuplicate={p=>{store.duplicateProject(p.id);notify('Project duplicated')}} onDelete={p=>setConfirm({title:'Delete project?',message:`Delete “${p.name}” and its local data? This cannot be undone.`,action:()=>{store.deleteProject(p.id);notify('Project deleted')}})} onPreview={doPreview} onCopy={copyLink} onStatus={(p,status)=>{store.setProjectStatus(p.id,status);notify(`Status set to ${status}`)}} viewMode={projectView} setViewMode={setProjectView}/>
     : <>
       {view!=='studio'&&<>
       <div className="welcome-row"><div><div className="eyebrow">BUILDING BEYOND TODAY. <span className="eyebrow-line"/></div><h1>Make a great <em>first impression.</em></h1><p className="welcome-sub">Build beautiful, business-ready digital experiences — tailored to every client.</p></div><div className="date-chip"><CalendarDays size={15}/> {new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</div></div>
       <div className="stats-grid">
         <Stat icon={Layers3} label="Total projects" value={String(projects.length).padStart(2,'0')} note="Across every client niche" spark={[38,52,44,68,61,82,74]}/>
         <Stat icon={Users} label="Client-ready demos" value={String(projects.length).padStart(2,'0')} note={`${projects.filter(p=>p.status==='published').length} published · ${projects.filter(p=>p.status==='draft').length} drafts`} spark={[42,48,61,57,72,66,88]}/>
         <Stat icon={Users} label="Active projects" value={String(projects.filter(p=>p.status!=='archived').length).padStart(2,'0')} note="In progress or published" spark={[30,44,39,55,62,58,70]}/>
          <Stat icon={ShieldCheck} label="Published demos" value={String(projects.filter(p=>p.status==='published').length).padStart(2,'0')} note={error?error:'Live client previews'} green={!error} spark={[25,36,50,46,64,72,80]}/>
       </div>
       <QuickActions onCreate={()=>openCreate()} onStudio={()=>openStudio('design')} onPreview={doPreview} onShare={copyLink}/>
        <div className="dashboard-split">
          <RecentProjects projects={[...projects].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,3)} onOpen={p=>{store.setSetting('lastProjectId',p.id);notify('Project opened')}} onPreview={doPreview} onCreate={()=>openCreate()} onEdit={openEdit}/>
          <ActivityPanel projects={projects}/>
        </div>

       <div className="section-head"><div><div className="eyebrow">THE TEMPLATE LIBRARY</div><h2>Choose your next showcase</h2><p>Every industry gets its own design language, pages and customer journey.</p></div><button className="btn btn-light" onClick={()=>openCreate()}><Plus size={15}/> Add a niche</button></div>
       <div className="niche-grid">{niches.map(n=><button key={n.id} className={`niche-card ${niche.id===n.id?'chosen':''}`} onClick={()=>selectNiche(n.id)}>
         <div className="card-top"><span className="large-niche-icon" style={{background:n.color+'16',color:n.color}}><NicheGlyph name={n.icon} size={21}/></span><span className="card-arrow"><ArrowUpRight size={16}/></span></div>
         <h3>{n.name}</h3><span className="card-tag">{n.tag}</span><p>{n.desc}</p>
         <div className="card-bottom"><span>{n.stats[0]} · {n.stats[1]} · {n.stats[2]}</span>{niche.id===n.id?<span className="selected-label"><Check size={13}/> Selected</span>:<ChevronRight size={16}/>}</div>
       </button>)}</div>

       </>}

       {view==='studio'&&<>
       <div className="studio-page">
       <div className="studio-heading"><div><div className="eyebrow">DESIGN STUDIO</div><h1>{active?.name||niche.name}</h1><p>Edit your {niche.name.toLowerCase()} site and preview every change live.</p></div><div className="studio-heading-actions">{active&&(!auth.enabled||auth.hasRole(active.id,['owner','editor']))&&<Link className="btn btn-light studio-admin-link" to={`/admin/${niche.id}/${encodeURIComponent(active.id)}`}><ClipboardList size={15}/> Website admin</Link>}<button className="btn btn-light" onClick={()=>doPreview()}><ArrowUpRight size={15}/> Preview site</button><button className="btn btn-primary" onClick={()=>copyLink()}><Link2 size={15}/> Share demo</button></div></div>

       <div className="builder-layout" ref={builderRef}>
         <section className="preview-panel">
           <div className="panel-heading"><div><span className="live-dot"/> LIVE WEBSITE PREVIEW</div><div className="device-actions">
             {[{id:'desktop',label:'Desktop'},{id:'tablet',label:'Tablet'},{id:'mobile',label:'Mobile'}].map(d=><button key={d.id} title={d.label} className={`device ${device===d.id?'active':''}`} onClick={()=>setDevice(d.id)}><span className={`${d.id}-shape`}/></button>)}
           </div></div>
           <div className="browser-bar"><div className="browser-dots"><i/><i/><i/></div><div className="url-bar"><ShieldCheck size={12}/> preview.longitapp.app/{active?.id||niche.id}</div><MoreHorizontal size={17}/></div>
           <div className={`preview-frame device-${device}`}>
             {niche.id === 'commerce'
                ? <EcommerceSite niche={niche} project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} onUpdateConfig={editConfig} previewRoute={`#/p/${active?.id}`}/>
                : niche.id === 'coaching'
               ? <CoachingSite project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} previewRoute={`#/p/${active?.id}`}/>
               : niche.id === 'property'
               ? <PropertySite niche={niche} project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})}/>
               : healthcare
               ? <ClinicSite niche={niche} project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})}/>
               : restaurant
               ? <DiningSite niche={niche} project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})}/>
               : hotel
               ? <React.Suspense fallback={<div className="client-not-found" role="status">Loading resort preview…</div>}>
                   <StaySite niche={niche} project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})}/>
                 </React.Suspense>
               : salon
               ? <React.Suspense fallback={<div className="client-not-found" role="status">Loading salon preview…</div>}>
                   <BeautySite niche={niche} project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})}/>
                 </React.Suspense>
               : fitness
               ? <React.Suspense fallback={<div className="client-not-found" role="status">Loading gym preview…</div>}>
                   <TrainingSite niche={niche} project={active} cfg={siteCfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})}/>
                 </React.Suspense>
               : <React.Suspense fallback={<div className="client-not-found" role="status">Loading website preview…</div>}>
                   <ClientSite niche={niche} project={active} cfg={cfg} data={data} dark={clientTheme} setDark={()=>store.setSetting('clientTheme',clientTheme?'light':'dark')} embedded device={device} onToast={notify} onUpdateData={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} onUpdateConfig={editConfig} previewRoute={`#/p/${active?.id}`}/>
                 </React.Suspense>}
           </div>
         </section>

         <aside className="editor-panel">
           <div className="editor-title"><div><div className="eyebrow">QUICK CUSTOMISE</div><h3>Make it yours</h3></div>
             <div className="lt-editor-actions">
               <button className="icon-btn" title="Undo" onClick={()=>store.undo(active.id)}><Undo2 size={16}/></button>
               <button className="icon-btn" title="Redo" onClick={()=>store.redo(active.id)}><Redo2 size={16}/></button>
               <button className="icon-btn" title="Version history" onClick={()=>setEditing('history')}><History size={16}/></button>
               <button className="icon-btn" title="Settings" onClick={()=>setModal({type:'supabase'})}><Settings2 size={17}/></button>
             </div>
           </div>
           <div className="editor-tabs">{editorTabs.map(t=><button key={t.id} className={editing===t.id?'on':''} onClick={()=>setEditing(t.id)}>{t.label}</button>)}</div>

           {editing==='content'&&<ContentTab cfg={cfg} editField={editField} endField={endField} imageTarget={setImageTarget} uploadImage={uploadImage} notify={notify}/>}
           {editing==='design'&&<DesignTab cfg={cfg} editNested={editNested} editConfig={editConfig} theme={theme} setTheme={v=>store.setSetting('workspaceTheme',v?'dark':'light')}/>}
           {editing==='sections'&&<SectionsTab cfg={siteCfg} nicheId={niche.id} editConfig={editConfig} moveSection={moveSection} duplicateSection={duplicateSection} dragIndex={dragIndex} setDragIndex={setDragIndex} onSettings={id=>setSectionTarget(id)} notify={notify}/>}
           {editing==='site'&&<SiteTab cfg={cfg} editConfig={editConfig} editField={editField} endField={endField} editNested={editNested} setImageTarget={setImageTarget} notify={notify}/>}
           {editing==='commerce'&&niche.id==='commerce'&&<CommerceTab cfg={siteCfg} data={data} editConfig={editConfig} editField={editField} endField={endField} setImageTarget={setImageTarget} updateData={(updater,options={})=>store.updateData(active.id,updater,{history:true,notification:'Marketplace updated',...options})} notify={notify}/>}
            {editing==='learning'&&niche.id==='coaching'&&<LearningTab cfg={siteCfg} data={data} store={store} project={active} notify={notify}/>}
            {editing==='listings'&&niche.id==='property'&&<PropertyStudio key={active.id} data={data} onUpdate={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} onEditImage={propertyId=>setImageTarget({type:'property',propertyId})} notify={notify}/>}
            {editing==='clinic'&&healthcare&&<ClinicStudio key={active.id} data={data} onUpdate={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} notify={notify}/>}
            {editing==='dining'&&restaurant&&<DiningStudio key={active.id} data={data} onUpdate={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} notify={notify}/>}
            {editing==='stays'&&hotel&&<React.Suspense fallback={<p className="sr-studio" role="status">Loading front desk…</p>}><StayStudio key={active.id} data={data} onUpdate={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} notify={notify}/></React.Suspense>}
            {editing==='beauty'&&salon&&<React.Suspense fallback={<p className="by-studio" role="status">Loading salon controls…</p>}><BeautyStudio key={active.id} data={data} onUpdate={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} notify={notify}/></React.Suspense>}
            {editing==='training'&&fitness&&<React.Suspense fallback={<p className="gf-studio" role="status">Loading gym controls…</p>}><TrainingStudio key={active.id} data={data} onUpdate={(updater,label)=>store.updateData(active.id,updater,{history:true,label,notification:label})} notify={notify}/></React.Suspense>}
            {editing==='history'&&<HistoryTab store={store} project={active} versionLabel={versionLabel} setVersionLabel={setVersionLabel} onSave={saveVersion} onRestore={id=>{store.restoreVersion(active.id,id);notify('Version restored')}}/>}

           <div className="editor-footer"><span><Check size={13}/> {saving?'Saving…':'Auto-saved locally'}</span><div className="editor-footer-actions"><button className="publish-btn" onClick={()=>{store.setProjectStatus(active.id,'published');notify('Demo published')}}>Publish</button><button onClick={()=>{store.resetProject(active.id);notify('Template reset to default')}}>Reset changes</button></div></div>
         </aside>
       </div>

       <div className="bottom-note"><div className="note-icon"><ShieldCheck size={17}/></div><div><b>One Longitapp workspace. Separate client experiences.</b><p>Share a niche-specific preview link. Your workspace and other templates stay private.</p></div><button onClick={()=>copyLink()}>Copy client link <Copy size={14}/></button></div>
       <footer className="footer"><span>© 2026 Longitapp · Your creative workspace</span><span>Built for thoughtful digital experiences</span></footer>
       </div>
     </>}
     </>}
   </div></main>

   {menu==='profile'&&<div className="lt-profile-scrim" onClick={()=>setMenu(null)}/>}
   {toast&&<div className={`toast ${toast.type==='error'?'toast-error':''}`}><Check size={16}/>{toast.message}</div>}
   {error&&<div className="lt-global-error"><AlertTriangle size={15}/>{error}<button onClick={()=>setModal({type:'data'})}>Open data tools</button></div>}

   {modal?.type==='project'&&<ProjectModal store={store} mode={modal.mode} project={modal.project} preset={modal.preset} onClose={()=>setModal(null)} onDone={p=>{store.setSetting('lastProjectId',p.id);setView('overview');if(mode!=='overview')navigate('/overview');notify(modal.mode==='create'?'Project created':'Project updated')}}/>}
   {modal?.type==='help'&&<HelpModal onClose={()=>setModal(null)}/>}
   {modal?.type==='supabase'&&<SupabaseModal form={supabaseForm} setForm={setSupabaseForm} message={supabaseMessage} auth={auth} onAction={supabaseAction} onClose={()=>setModal(null)}/>}
   {modal?.type==='data'&&<DataModal store={store} text={importText} setText={setImportText} notify={notify} onClose={()=>setModal(null)}/>}
   {imageTarget&&<Modal title="Adjust image" subtitle="Upload, crop and position the image before applying it" onClose={()=>setImageTarget(null)} width={700}>
     <ImageEditor value={imageTarget.type==='logo'?cfg.logo:imageTarget.type==='hero'?cfg.heroImage:imageTarget.type==='product'?(data.products||[]).find(p=>p.id===imageTarget.productId)?.image||'':imageTarget.type==='property'?(data.properties||[]).find(p=>p.id===imageTarget.propertyId)?.image||'':cfg.heroSlides?.find(s=>s.id===imageTarget.slideId)?.image||''}
       position={imageTarget.type==='logo'?cfg.logoPosition:imageTarget.type==='hero'?cfg.heroPosition:imageTarget.type==='product'?{x:50,y:50,scale:100}:cfg.heroSlides?.find(s=>s.id===imageTarget.slideId)?.position}
       aspect={imageTarget.type==='logo'?1:imageTarget.type==='product'?4/5:imageTarget.type==='property'?3/2:16/9} label={imageTarget.type} onApply={applyImage} onRemove={()=>{
         if(imageTarget.type==='logo') editConfig(c=>({...c,logo:''}),'Logo removed');
         if(imageTarget.type==='hero') editConfig(c=>({...c,heroImage:''}),'Hero image removed');
         if(imageTarget.type==='slide') editConfig(c=>({...c,heroSlides:(c.heroSlides||[]).map(s=>s.id===imageTarget.slideId?{...s,image:''}:s)}),'Slide image removed');
         if(imageTarget.type==='product'&&active) store.updateData(active.id,d=>({...d,products:(d.products||[]).map(p=>p.id===imageTarget.productId?{...p,image:'',gallery:[]}:p)}),{history:true,label:'Product image removed',notification:'Product image removed'});
         if(imageTarget.type==='property'&&active) store.updateData(active.id,d=>({...d,properties:(d.properties||[]).map(p=>p.id===imageTarget.propertyId?{...p,image:''}:p)}),{history:true,label:'Property image removed',notification:'Property image removed'});
         setImageTarget(null);
       }}/>
   </Modal>}
   {sectionTarget&&<SectionSettingsModal sectionId={sectionTarget} cfg={cfg} nicheId={niche?.id} onClose={()=>setSectionTarget(null)} onChange={(key,value)=>editNested('sectionSettings',`__${sectionTarget}.${key}`,undefined)} onUpdate={(section,key,value)=>{
     const shouldHistory = !touched.current.has(`${section}.${key}`); touched.current.add(`${section}.${key}`);
     store.updateConfig(active.id,c=>({...c,sectionSettings:{...(c.sectionSettings||{}),[section]:{...(c.sectionSettings?.[section]||{}),[key]:value}}}),{history:shouldHistory,label:`Edited ${section} settings`});
   }} onBlur={(section,key)=>touched.current.delete(`${section}.${key}`)}/>}
   {confirm&&<ConfirmDialog title={confirm.title} message={confirm.message} onConfirm={confirm.action} onClose={()=>setConfirm(null)}/>}
  </div>;
}

function Stat({icon:Icon,label,value,note,green,spark}){
  return <div className="stat-card">
    <div className="stat-top"><div className="stat-icon"><Icon size={17}/></div>{spark&&<div className="stat-spark" aria-hidden="true">{spark.map((h,i)=><i key={i} style={{height:`${h}%`}}/>)}</div>}</div>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}{green&&<span className="status-pill"><i/> Live</span>}</div>
    <div className="stat-note">{note}</div>
  </div>;
}

function QuickActions({onCreate,onStudio,onPreview,onShare}){
  const actions=[
    {icon:Plus,label:'New project',hint:'Start a client site',onClick:onCreate,primary:true},
    {icon:Palette,label:'Open studio',hint:'Customize a website',onClick:onStudio},
    {icon:ArrowUpRight,label:'Preview',hint:'See the live demo',onClick:onPreview},
    {icon:Link2,label:'Copy demo link',hint:'Copy a client link',onClick:onShare}
  ];
  return <div className="quick-actions">{actions.map(a=><button key={a.label} className={`quick-action ${a.primary?'primary':''}`} onClick={a.onClick}><span><a.icon size={17}/></span><b>{a.label}</b><small>{a.hint}</small></button>)}</div>;
}

function ActivityPanel({projects}){
  const recent=[...projects].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,4);
  const counts=niches.map(n=>({name:n.name,color:n.color,count:projects.filter(p=>p.nicheId===n.id).length})).filter(n=>n.count>0).sort((a,b)=>b.count-a.count).slice(0,5);
  const max=Math.max(1,...counts.map(n=>n.count));
  return <div className="activity-panel">
    <div className="activity-head"><div className="eyebrow">RECENT ACTIVITY</div><h2>Workspace pulse</h2></div>
    <div className="activity-chart" aria-label="Projects by niche">{counts.length?counts.map(n=><div key={n.name} className="activity-bar" title={`${n.name}: ${n.count}`}><span style={{height:`${(n.count/max)*100}%`,background:n.color}}/><small>{n.name.split(' ')[0]}</small></div>):<div className="activity-empty">No activity yet</div>}</div>
    <div className="activity-list">{recent.length?recent.map(p=><div key={p.id}><span className="activity-dot" style={{background:getNiche(p.nicheId).color}}/><b>{p.name}</b><small>{STATUS_LABEL(p.status)} · {formatDate(p.updatedAt)}</small></div>):<div className="activity-empty">Create a project to see activity here</div>}</div>
  </div>;
}

function RecentProjects({projects,onOpen,onPreview,onCreate,onEdit}){
  return <div className="lt-recent">
    <div className="lt-recent-head"><div><div className="eyebrow">RECENT PROJECTS</div><h2>Pick up where you left off</h2></div><button className="btn btn-light" onClick={onCreate}><Plus size={14}/> New project</button></div>
    {!projects.length?<EmptyState icon={Layers3} title="No projects yet" text="Create a project to see it here." action={<button className="btn btn-primary" onClick={onCreate}>Create project</button>}/>:<div className="lt-recent-list">{projects.map(p=><div className="lt-recent-row" key={p.id}>
      <button className="lt-recent-main" onClick={()=>onOpen(p)}><span className="lt-recent-icon" style={{background:getNiche(p.nicheId).color+'18',color:getNiche(p.nicheId).color}}><NicheGlyph name={getNiche(p.nicheId).icon} size={16}/></span><span><b>{p.name}</b><small>{getNiche(p.nicheId).name} · Updated {formatDate(p.updatedAt)}</small></span></button>
      <StatusPill color={STATUS_COLOR(p.status)}>{STATUS_LABEL(p.status)}</StatusPill>
      <div className="lt-inline-actions"><button onClick={()=>onPreview(p)}>Preview</button><button onClick={()=>onEdit(p)}>Edit</button></div>
    </div>)}</div>}
  </div>;
}

function ProjectsView({store,projects,total,search,setSearch,statusFilter,setStatusFilter,nicheFilter,setNicheFilter,sort,setSort,onOpen,onCreate,onEdit,onDuplicate,onDelete,onPreview,onCopy,onStatus,viewMode,setViewMode}){
  return <div className="lt-projects">
    <div className="section-head"><div><div className="eyebrow">CLIENT PROJECTS</div><h2>{total} workspace project{total===1?'':'s'}</h2><p>Each project keeps its own branding, content, settings and demo data.</p></div><div className="project-head-actions"><div className="lt-view-toggle" aria-label="Project view"><button title="List view" className={viewMode==='list'?'on':''} onClick={()=>setViewMode('list')}><List size={15}/></button><button title="Grid view" className={viewMode==='grid'?'on':''} onClick={()=>setViewMode('grid')}><LayoutGrid size={15}/></button></div><button className="btn btn-primary" onClick={onCreate}><Plus size={15}/> New project</button></div></div>
    <div className="lt-filter-bar">
      <label><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, brand or niche"/></label>
      <Select value={statusFilter} onChange={setStatusFilter} options={[{id:'all',label:'All statuses'},...PROJECT_STATUSES]} />
      <Select value={nicheFilter} onChange={setNicheFilter} options={[{id:'all',label:'All niches'},...niches.map(n=>({id:n.id,label:n.name}))]} />
      <Select value={sort} onChange={setSort} options={[{id:'updated',label:'Recently updated'},{id:'created',label:'Recently created'},{id:'name',label:'Name A–Z'}]} />
    </div>
    {!projects.length?<EmptyState icon={Search} title="No projects match" text="Try clearing the search or filters, or create a new project." action={<button className="btn btn-light" onClick={()=>{setSearch('');setStatusFilter('all');setNicheFilter('all')}}>Clear filters</button>}/>:viewMode==='grid'?<div className="lt-project-grid">
      {projects.map(p=>{
        const n=getNiche(p.nicheId);
        return <article className="lt-project-card" key={p.id}>
          <button className="lt-project-card-cover" onClick={()=>onOpen(p)} style={{background:`linear-gradient(135deg,${n.color}28,rgba(146,46,255,.12))`}}><NicheGlyph name={n.icon} size={28}/><span>{n.name}</span></button>
          <div className="lt-project-card-body">
            <div className="lt-project-card-top"><b>{p.name}</b><StatusPill color={STATUS_COLOR(p.status)}>{STATUS_LABEL(p.status)}</StatusPill></div>
            <small>{p.clientBrand} · Updated {formatDate(p.updatedAt)}</small>
            <select className="lt-status-select" value={p.status} onChange={e=>onStatus(p,e.target.value)} aria-label={`Status for ${p.name}`}>{PROJECT_STATUSES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select>
            <div className="lt-inline-actions"><button onClick={()=>onPreview(p)}>Preview</button><button onClick={()=>onEdit(p)}>Edit</button><button onClick={()=>onDuplicate(p)}>Duplicate</button><button onClick={()=>onCopy(p)}>Copy link</button><button className="danger" onClick={()=>onDelete(p)}>Delete</button></div>
          </div>
        </article>;
      })}
    </div>:<div className="lt-project-table">
      <div className="lt-project-row head"><span>Project</span><span>Niche</span><span>Status</span><span>Updated</span><span>Actions</span></div>
      {projects.map(p=><div className="lt-project-row" key={p.id}>
        <button className="lt-project-name" onClick={()=>onOpen(p)}><span className="lt-recent-icon" style={{background:getNiche(p.nicheId).color+'18',color:getNiche(p.nicheId).color}}><NicheGlyph name={getNiche(p.nicheId).icon} size={15}/></span><span><b>{p.name}</b><small>{p.clientBrand}</small></span></button>
        <span>{getNiche(p.nicheId).name}</span>
        <select className="lt-status-select" value={p.status} onChange={e=>onStatus(p,e.target.value)} aria-label={`Status for ${p.name}`}>{PROJECT_STATUSES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select>
        <span>{formatDate(p.updatedAt)}</span>
        <div className="lt-inline-actions"><button onClick={()=>onPreview(p)}>Preview</button><button onClick={()=>onEdit(p)}>Edit</button><button onClick={()=>onDuplicate(p)}>Duplicate</button><button onClick={()=>onCopy(p)}>Copy link</button><button className="danger" onClick={()=>onDelete(p)}>Delete</button></div>
      </div>)}
    </div>}
  </div>;
}

function NotificationMenu({store,onClose,onToast}){
  const notes = store.notifications;
  return <div className="lt-dropdown lt-notifications">
    <div className="lt-dropdown-head"><b>Notifications</b><div><button onClick={()=>{store.markAllRead();onToast('All marked as read')}}>Mark all read</button><button onClick={()=>{store.clearNotifications();onToast('Notifications cleared')}}>Clear</button></div></div>
    {!notes.length?<div className="lt-empty small"><Bell size={20}/><b>You are all caught up</b><p>Project activity will appear here.</p></div>:<div className="lt-note-list">{notes.slice(0,8).map(n=><button key={n.id} className={n.read?'read':''} onClick={()=>store.markNotificationRead(n.id)}><i className={`lt-note-dot ${n.type}`}/><span><b>{n.message}</b><small>{new Date(n.createdAt).toLocaleString()}</small></span></button>)}</div>}
  </div>;
}

function ProfileMenu({store,auth,onClose,onAction}){
  const signedIn = Boolean(auth.enabled && auth.session);
  const roleLabel = auth.enabled
    ? (auth.profile?.global_role || auth.memberships?.[0]?.role || 'authenticated')
    : 'local demo';
  const identity = auth.user?.email || (signedIn ? 'Signed in' : 'Longitapp owner');
  return <div className="lt-dropdown lt-profile-menu">
    <div className="lt-dropdown-head"><b>Workspace</b><small>{identity} · {roleLabel}</small></div>
    <button onClick={()=>onAction('settings')}><Settings2 size={15}/> Connection settings</button>
    <button onClick={()=>onAction('theme')}><Moon size={15}/> Toggle workspace theme</button>
    <button onClick={()=>onAction('export')}><Download size={15}/> Export / import data</button>
    <button onClick={()=>onAction('help')}><CircleHelp size={15}/> Help centre</button>
    <div className="lt-profile-auth">
      {signedIn
        ? <button className="btn btn-light" onClick={()=>onAction('signout')}><LogOut size={15}/> Log out</button>
        : <>
            <button className="btn btn-primary" onClick={()=>onAction('login')}><LogIn size={15}/> Sign in</button>
            <button className="btn btn-light" onClick={()=>onAction('signup')}><UserPlus size={15}/> Create account</button>
          </>}
    </div>
  </div>;
}

function ProjectModal({store,mode,project,preset,onClose,onDone}){
  const [form,setForm] = useState(()=>({
    name:project?.name||'',
    clientBrand:project?.clientBrand||'',
    nicheId:project?.nicheId||preset?.nicheId||store.settings.lastNiche||'commerce',
    clientEmail:project?.clientEmail||'',
    status:project?.status||'draft'
  }));
  const [error,setError] = useState('');
  const set = (key,value)=>setForm(f=>({...f,[key]:value}));
  const submit = ()=>{
    if(!form.name.trim()){ setError('Give the project a name.'); return; }
    if(!form.clientBrand.trim()){ setError('Add the client business name used on their website.'); return; }
    if(form.clientEmail && !form.clientEmail.includes('@')){ setError('Enter a valid client email or leave it blank.'); return; }
    const payload = {...form,name:form.name.trim(),clientBrand:form.clientBrand.trim()};
    if(mode==='create'){
      const created = store.createNewProject(payload);
      onDone?.(created);
    } else {
      const patch = {...payload};
      if(payload.nicheId !== project.nicheId){
        const fresh = createProject({name:payload.name,clientBrand:payload.clientBrand,nicheId:payload.nicheId,status:payload.status,clientEmail:payload.clientEmail});
        patch.config = fresh.config;
        patch.data = fresh.data;
        store.pushNotification('Niche changed — template data refreshed');
      } else {
        patch.config = {...project.config,brand:payload.clientBrand};
      }
      store.setProjectMeta(project.id,patch);
      onDone?.(project);
    }
    onClose();
  };
  return <Modal title={mode==='create'?'Create client project':'Edit project'} subtitle="Client websites only show their own business branding" onClose={onClose} footer={<><button className="btn btn-light" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={submit}>{mode==='create'?'Create project':'Save project'}</button></>}>
    <div className="lt-form-grid">
      <FieldRow label="Project name"><TextInput value={form.name} onChange={v=>set('name',v)} placeholder="e.g. Palm Estates website"/></FieldRow>
      <FieldRow label="Client business name"><TextInput value={form.clientBrand} onChange={v=>set('clientBrand',v)} placeholder="Shown on the client website"/></FieldRow>
      <FieldRow label="Niche"><Select value={form.nicheId} onChange={v=>set('nicheId',v)} options={niches.map(n=>({id:n.id,label:n.name}))}/></FieldRow>
      <FieldRow label="Client email (optional)"><TextInput type="email" value={form.clientEmail} onChange={v=>set('clientEmail',v)} placeholder="client@example.com"/></FieldRow>
      <FieldRow label="Status"><Select value={form.status} onChange={v=>set('status',v)} options={PROJECT_STATUSES}/></FieldRow>
    </div>
    {error&&<p className="lt-error"><AlertTriangle size={13}/>{error}</p>}
    <p className="lt-hint">No passwords or sensitive client information are stored in browser storage.</p>
  </Modal>;
}

function HelpModal({onClose}){
  return <Modal title="Longitapp guide" subtitle="Quick answers for the master workspace" onClose={onClose} width={680} footer={<button className="btn btn-primary" onClick={onClose}>Got it</button>}>
    <div className="lt-help-grid">
      <div><span><LayoutDashboard size={17}/></span><b>Dashboard</b><p>Search, filter and manage client projects. Each project has independent settings and data.</p></div>
      <div><span><Palette size={17}/></span><b>Customize</b><p>Use Content, Design, Sections, Site and History to change the live preview instantly.</p></div>
      <div><span><Link2 size={17}/></span><b>Share</b><p>Copy a private preview link. Clients see only the assigned niche and their own branding.</p></div>
      <div><span><ShieldCheck size={17}/></span><b>Data</b><p>Demo data stays in this browser. Set Supabase environment variables to enable real accounts, protected routes and RLS-backed access.</p></div>
    </div>
  </Modal>;
}

function SupabaseModal({form,setForm,message,auth,onAction,onClose}){
  return <Modal title="Connection settings" subtitle="Optional Supabase preparation — never add a service-role key here" onClose={onClose} width={640} footer={<button className="btn btn-light" onClick={onClose}>Close</button>}>
    <div className="lt-form-grid">
      <FieldRow label="Supabase project URL"><TextInput value={form.url} onChange={v=>setForm(f=>({...f,url:v}))} placeholder="https://your-project.supabase.co"/></FieldRow>
      <FieldRow label="Anon / public key"><TextInput value={form.anonKey} onChange={v=>setForm(f=>({...f,anonKey:v}))} placeholder="Public anon key"/></FieldRow>
    </div>
    <div className="lt-inline-actions"><button className="btn btn-light" onClick={()=>onAction('save')}>Save connection</button><button className="btn btn-outline" onClick={()=>onAction('test')}>Test connection</button><button className="btn btn-danger-ghost" onClick={()=>onAction('clear')}>Clear</button></div>
    {message&&<Notice>{message}</Notice>}
    <div className="lt-auth-status">
      <ShieldCheck size={16}/>
      <div><b>{auth.enabled ? 'Supabase authentication active' : 'Local demo mode'}</b><p>{auth.enabled ? 'Account actions use Supabase Auth. Roles and data access are enforced by Row Level Security.' : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable sign-up, login, protected routes and role-based access.'}</p></div>
    </div>
    <p className="lt-hint">Browser-stored URL and anon key are development overrides only. Passwords are never stored locally.</p>
  </Modal>;
}

function DataModal({store,text,setText,notify,onClose}){
  const [error,setError] = useState('');
  const download = ()=>{
    const blob = new Blob([store.exportData()],{type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download='longitapp-projects.json'; a.click();
    URL.revokeObjectURL(url); notify('Data exported');
  };
  const importFile = async file=>{
    if(!file) return;
    try { setText(await file.text()); } catch { setError('That file could not be read.'); }
  };
  return <Modal title="Export / import data" subtitle="Move demo projects between browsers" onClose={onClose} width={640} footer={<><button className="btn btn-light" onClick={download}><Download size={14}/> Download JSON</button><button className="btn btn-primary" onClick={()=>{if(store.importData(text)){notify('Data imported');onClose()}else setError('Import failed. Check the file contents.')}}><Upload size={14}/> Import</button></>}>
    <p className="lt-hint">Exports include projects, settings and saved versions. Uploaded images are included as data URLs, so keep the file private.</p>
    <label className="lt-file-label"><CloudUpload size={15}/> Choose a Longitapp JSON file<input type="file" accept="application/json,.json" hidden onChange={e=>importFile(e.target.files?.[0])}/></label>
    <TextArea rows={7} value={text} onChange={setText} placeholder="Paste exported JSON here"/>
    {error&&<p className="lt-error"><AlertTriangle size={13}/>{error}</p>}
  </Modal>;
}

function ContentTab({cfg,editField,endField,imageTarget,uploadImage,notify}){
  return <div className="editor-fields">
    <Field label="Brand name"><input value={cfg.brand} onChange={e=>editField('brand',e.target.value,'Brand name changed')} onBlur={()=>endField('brand')}/></Field>
    <Field label="Hero headline"><textarea rows="2" value={cfg.headline} onChange={e=>editField('headline',e.target.value,'Headline changed')} onBlur={()=>endField('headline')}/></Field>
    <Field label="Supporting text"><textarea rows="2" value={cfg.subhead} onChange={e=>editField('subhead',e.target.value,'Supporting text changed')} onBlur={()=>endField('subhead')}/></Field>
    <Field label="Primary button"><input value={cfg.cta} onChange={e=>editField('cta',e.target.value,'Button changed')} onBlur={()=>endField('cta')}/></Field>
    <Field label="Primary button link"><input value={cfg.ctaUrl} onChange={e=>editField('ctaUrl',e.target.value,'Button link changed')} onBlur={()=>endField('ctaUrl')} placeholder="#explore or https://…"/></Field>
    <Field label="Secondary button (optional)"><input value={cfg.secondaryCta} onChange={e=>editField('secondaryCta',e.target.value,'Secondary button changed')} onBlur={()=>endField('secondaryCta')} placeholder="Button label"/></Field>
    {cfg.secondaryCta&&<Field label="Secondary button link"><input value={cfg.secondaryCtaUrl} onChange={e=>editField('secondaryCtaUrl',e.target.value,'Secondary link changed')} onBlur={()=>endField('secondaryCtaUrl')} placeholder="#story or https://…"/></Field>}
    <div className="upload-row"><div><b>Brand logo</b><small>PNG, JPG, WebP or SVG</small></div><div className="lt-upload-actions"><label className="upload-btn"><CloudUpload size={15}/> Upload<input type="file" accept="image/*,.svg" hidden onChange={e=>uploadImage(e.target.files?.[0],{type:'logo'})}/></label><button className="lt-mini-btn" onClick={()=>imageTarget({type:'logo'})}>Crop</button></div></div>
    <div className="upload-row"><div><b>Hero image</b><small>Choose your own image</small></div><div className="lt-upload-actions"><label className="upload-btn"><ImageIcon size={15}/> Replace<input type="file" accept="image/*" hidden onChange={e=>uploadImage(e.target.files?.[0],{type:'hero'})}/></label><button className="lt-mini-btn" onClick={()=>imageTarget({type:'hero'})}>Crop</button></div></div>
    <p className="lt-hint">Uploads are downscaled before being saved locally. Use Crop to set the focal point and zoom.</p>
  </div>;
}

function DesignTab({cfg,editNested,editConfig,theme,setTheme}){
  const t = cfg.typography||{}; const c = cfg.colors||{}; const l = cfg.layout||{};
  return <div className="editor-fields">
    <Field label="Brand accent colour"><div className="color-input"><input type="color" value={cfg.accent} onChange={e=>editConfig(x=>({...x,accent:e.target.value}),'Accent colour changed')}/><code>{cfg.accent}</code></div></Field>
    <div className="field"><label>Colour presets</label><div className="swatches">{['#7657f6','#1e8c7a','#d17a4c','#b47b47','#c06b91','#315d9a','#242a35'].map(color=><button key={color} style={{background:color}} onClick={()=>editConfig(x=>({...x,accent:color}),'Accent preset applied')} aria-label={color}/>)}</div></div>
    <div className="lt-divider"><b>Typography</b></div>
    <Field label="Body font"><Select value={t.bodyFont||'DM Sans'} onChange={v=>editNested('typography','bodyFont',v,'Body font changed')} options={FONT_OPTIONS}/></Field>
    <Field label="Heading font"><Select value={t.headingFont||'Manrope'} onChange={v=>editNested('typography','headingFont',v,'Heading font changed')} options={FONT_OPTIONS}/></Field>
    <Field label={`Body size · ${t.bodySize||14}px`}><input type="range" min="11" max="20" value={t.bodySize||14} onChange={e=>editNested('typography','bodySize',+e.target.value,'Body size changed')}/></Field>
    <Field label={`Heading size · ${t.headingSize||53}px`}><input type="range" min="30" max="72" value={t.headingSize||53} onChange={e=>editNested('typography','headingSize',+e.target.value,'Heading size changed')}/></Field>
    <div className="lt-divider"><b>Colours</b></div>
    {[{key:'background',label:'Site background'},{key:'text',label:'Body text'},{key:'buttonBackground',label:'Button background'},{key:'buttonText',label:'Button text'}].map(item=><Field key={item.key} label={item.label}><div className="color-input"><input type="color" value={c[item.key]||'#ffffff'} onChange={e=>editNested('colors',item.key,e.target.value,`${item.label} changed`)}/><code>{c[item.key]||'#ffffff'}</code></div></Field>)}
    <div className="lt-divider"><b>Layout</b></div>
    <Field label="Featured columns"><Select value={String(l.featuredColumns||3)} onChange={v=>editNested('layout','featuredColumns',+v,'Columns changed')} options={[{id:'1',label:'One column'},{id:'2',label:'Two columns'},{id:'3',label:'Three columns'},{id:'4',label:'Four columns'}]}/></Field>
    <Field label="Trust columns"><Select value={String(l.trustColumns||4)} onChange={v=>editNested('layout','trustColumns',+v,'Trust columns changed')} options={[{id:'2',label:'Two columns'},{id:'4',label:'Four columns'}]}/></Field>
    <Field label={`Hero height · ${l.heroHeight||380}px`}><input type="range" min="280" max="560" step="10" value={l.heroHeight||380} onChange={e=>editNested('layout','heroHeight',+e.target.value,'Hero height changed')}/></Field>
    <Field label="Hero alignment"><Select value={l.heroAlign||'left'} onChange={v=>editNested('layout','heroAlign',v,'Hero alignment changed')} options={[{id:'left',label:'Left'},{id:'center',label:'Centre'}]}/></Field>
    <div className="field"><label>Appearance</label><div className="theme-choice"><button className={!theme?'selected':''} onClick={()=>setTheme(false)}><Sun size={15}/> Light</button><button className={theme?'selected':''} onClick={()=>setTheme(true)}><Moon size={15}/> Dark</button></div></div>
    <div className="field"><label>Image presentation</label><div className="info-note">Images use responsive cover sizing. Set the focal point and zoom from the Content tab.</div></div>
  </div>;
}

function SectionsTab({cfg,nicheId,editConfig,moveSection,duplicateSection,dragIndex,setDragIndex,onSettings,notify}){
  const [showAdd,setShowAdd] = useState(false);
  const library = SECTION_LIBRARY.filter(s=>!s.niches || s.niches.includes(nicheId));
  const available = library.filter(s=>!cfg.sections.includes(s.id));
  const markCustom = c => nicheId==='commerce'
    ? {...c,commerce:{...ensureCommerceConfig(c).commerce,sectionsCustomized:true}} : c;
  return <div className="editor-fields">
    <div className="section-list">{cfg.sections.map((id,i)=>{
      const meta = SECTION_LIBRARY.find(s=>s.id===id) || {name:id};
      const Icon = SECTION_ICONS[id] || Layers3;
      return <div key={`${id}-${i}`} className={`section-row ${dragIndex===i?'dragging':''}`} draggable
        onDragStart={()=>setDragIndex(i)} onDragOver={e=>e.preventDefault()} onDrop={()=>{if(dragIndex!==null&&dragIndex!==i)moveSection(dragIndex,i);setDragIndex(null)}} onDragEnd={()=>setDragIndex(null)}>
        <span className="drag" title="Drag to reorder">⠿</span><Icon size={14}/><span className="lt-section-name" onClick={()=>onSettings(id)}>{meta.name}</span>
        <div className="lt-row-actions"><button title="Move up" onClick={()=>moveSection(i,i-1)}>↑</button><button title="Move down" onClick={()=>moveSection(i,i+1)}>↓</button><button title="Duplicate" onClick={()=>duplicateSection(id)}><Copy size={12}/></button><button title="Settings" onClick={()=>onSettings(id)}><Settings2 size={12}/></button><button title="Remove" onClick={()=>editConfig(c=>markCustom({...c,sections:c.sections.filter((_,j)=>j!==i)}),'Section removed')}><X size={13}/></button></div>
      </div>;
    })}</div>
    <button className="btn btn-outline full" onClick={()=>setShowAdd(!showAdd)}><Plus size={15}/> Add section</button>
    {showAdd&&<div className="add-options">{available.length?available.map(s=><button key={s.id} onClick={()=>{editConfig(c=>markCustom({...c,sections:[...c.sections,s.id]}),'Section added');setShowAdd(false);notify('Section added to your preview')}}>{s.name} <Plus size={13}/></button>):<span className="lt-hint">All available sections are already in use.</span>}</div>}
    <div className="info-note">Drag a row or use the arrows to reorder. Section order is saved in this browser.</div>
  </div>;
}

function SiteTab({cfg,editConfig,editField,endField,editNested,setImageTarget,notify}){
  const slides = cfg.heroSlides||[];
  const addSlide = ()=>editConfig(c=>({...c,heroSlides:[...(c.heroSlides||[]),{id:uid('slide'),image:'',headline:c.headline,subhead:c.subhead,position:{x:50,y:50,scale:100}}]}),'Slide added');
  return <div className="editor-fields">
    <div className="lt-divider"><b>Header</b></div>
    <Field label="Announcement text"><input value={cfg.headerNote||''} onChange={e=>editField('headerNote',e.target.value,'Header text changed')} onBlur={()=>endField('headerNote')}/></Field>
    <div className="lt-divider"><b>Navigation links</b></div>
    {(cfg.navLinks||[]).map((link,i)=><div className="lt-nav-row" key={link.id}>
      <input value={link.label} onChange={e=>editConfig(c=>({...c,navLinks:c.navLinks.map((n,j)=>j===i?{...n,label:e.target.value}:n)}),'Navigation label changed')} placeholder="Label"/>
      <input value={link.href} onChange={e=>editConfig(c=>({...c,navLinks:c.navLinks.map((n,j)=>j===i?{...n,href:e.target.value}:n)}),'Navigation link changed')} placeholder="#home or https://…"/>
      <button title="Remove link" onClick={()=>editConfig(c=>({...c,navLinks:c.navLinks.filter((_,j)=>j!==i)}),'Navigation link removed')}><X size={13}/></button>
    </div>)}
    <button className="lt-link-btn" onClick={()=>editConfig(c=>({...c,navLinks:[...(c.navLinks||[]),{id:uid('nav'),label:'New link',href:'#home'}]}),'Navigation link added')}><Plus size={13}/> Add navigation link</button>
    <div className="lt-divider"><b>Hero slider</b></div>
    {slides.map((slide,i)=><div className="lt-slide-row" key={slide.id}>
      <div className="lt-slide-head"><b>Slide {i+1}</b><div className="lt-inline-actions"><button onClick={()=>setImageTarget({type:'slide',slideId:slide.id})}>{slide.image?'Replace image':'Upload image'}</button><button onClick={()=>editConfig(c=>({...c,heroSlides:c.heroSlides.map((s,j)=>j===i?{...s,image:''}:s)}),'Slide image cleared')}>Clear</button><button className="danger" onClick={()=>editConfig(c=>({...c,heroPreset:false,heroSlides:c.heroSlides.filter((_,j)=>j!==i)}),'Slide removed')}>Remove</button></div></div>
      <input value={slide.headline||''} onChange={e=>editConfig(c=>({...c,heroSlides:c.heroSlides.map((s,j)=>j===i?{...s,headline:e.target.value}:s)}),'Slide headline changed')} placeholder="Slide headline"/>
      <input value={slide.subhead||''} onChange={e=>editConfig(c=>({...c,heroSlides:c.heroSlides.map((s,j)=>j===i?{...s,subhead:e.target.value}:s)}),'Slide text changed')} placeholder="Slide supporting text"/>
    </div>)}
    <button className="lt-link-btn" onClick={addSlide}><Plus size={13}/> Add slider image</button>
    <div className="lt-divider"><b>Footer</b></div>
    <Field label="Footer note"><TextArea rows={2} value={cfg.footerNote||''} onChange={v=>editField('footerNote',v,'Footer note changed')} onBlur={()=>endField('footerNote')}/></Field>
    <Field label="Contact email"><input value={cfg.footerEmail||''} onChange={e=>editField('footerEmail',e.target.value,'Footer email changed')} onBlur={()=>endField('footerEmail')}/></Field>
    <Field label="Social label"><input value={cfg.footerSocialLabel||''} onChange={e=>editField('footerSocialLabel',e.target.value,'Social label changed')} onBlur={()=>endField('footerSocialLabel')}/></Field>
    <Field label="Social URL"><input value={cfg.footerSocialUrl||''} onChange={e=>editField('footerSocialUrl',e.target.value,'Social URL changed')} onBlur={()=>endField('footerSocialUrl')} placeholder="https://instagram.com"/></Field>
    <Toggle checked={cfg.developedByCredit} onChange={v=>editConfig(c=>({...c,developedByCredit:v}),'Credit toggled')} label="Show developed-by credit" description="Adds a small “Developed by Longitapp” line to the client footer."/>
    <div className="lt-divider"><b>Feature controls</b></div>
    <Toggle checked={cfg.features?.showCart!==false} onChange={v=>editNested('features','showCart',v,'Cart toggled')} label="Show cart/order tools"/>
    <Toggle checked={cfg.features?.showManagement!==false} onChange={v=>editNested('features','showManagement',v,'Management toggled')} label="Show management tools"/>
  </div>;
}

function LearningTab({cfg,data,store,project,notify}){
  const portal = cfg.sectionSettings?.portal || {};
  const learningSections = [
    {id:'learning-path',label:'Learning path strip'},
    {id:'instructors',label:'Instructor spotlight'},
    {id:'progress-showcase',label:'Progress showcase'},
    {id:'admissions',label:'Admissions'}
  ];
  const [draft,setDraft] = useState({title:portal.title||'',subtitle:portal.subtitle||'',categories:(data.categories||[]).join(', ')});
  const [announcement,setAnnouncement] = useState({title:'',body:''});

  useEffect(()=>{
    const settings = cfg.sectionSettings?.portal || {};
    setDraft({title:settings.title||'',subtitle:settings.subtitle||'',categories:(data.categories||[]).join(', ')});
  },[project?.id]);

  const updateConfig = (updater,label)=>store.updateConfig(project.id,updater,{history:true,label,notification:label});
  const updateData = (updater,label)=>store.updateData(project.id,updater,{history:true,label,notification:label});
  const savePortal = ()=>{
    updateConfig(c=>({...c,sectionSettings:{...(c.sectionSettings||{}),portal:{...(c.sectionSettings?.portal||{}),title:draft.title,subtitle:draft.subtitle}}}),'Learning portal text changed');
    notify('Portal text saved');
  };
  const saveCategories = ()=>{
    const categories = draft.categories.split(',').map(v=>v.trim()).filter(Boolean);
    if(!categories.length) return notify('Add at least one category.','error');
    updateData(d=>({...d,categories:['All',...categories.filter(c=>c!=='All')]}),'Course categories changed');
    notify('Course categories saved');
  };
  const publishAnnouncement = ()=>{
    if(!announcement.title.trim()||!announcement.body.trim()) return notify('Add an announcement title and message.','error');
    updateData(d=>({...d,announcements:[{id:uid('announce'),title:announcement.title.trim(),body:announcement.body.trim(),date:new Date().toISOString(),author:'Longitapp'},...(d.announcements||[])]}),'Announcement published');
    setAnnouncement({title:'',body:''}); notify('Announcement published');
  };
  const toggleSection = (id,on)=>updateConfig(c=>({...c,sections:on?[...(c.sections||[]),id]:(c.sections||[]).filter(s=>s!==id)}),on?'Learning section added':'Learning section removed');

  return <div className="editor-fields">
    <div className="lt-divider"><b>Learning portal</b></div>
    <Field label="Portal title"><input value={draft.title} onChange={e=>setDraft(d=>({...d,title:e.target.value}))} placeholder="Your learning dashboard"/></Field>
    <Field label="Portal subtitle"><TextArea rows={2} value={draft.subtitle} onChange={v=>setDraft(d=>({...d,subtitle:v}))} placeholder="Lessons, notes, assignments and results in one place."/></Field>
    <button className="btn btn-primary" onClick={savePortal}>Save portal text</button>
    <div className="lt-divider"><b>Coaching sections</b></div>
    {learningSections.map(section=><label className="lt-learning-toggle" key={section.id}>
      <input type="checkbox" checked={(cfg.sections||[]).includes(section.id)} onChange={e=>toggleSection(section.id,e.target.checked)}/>
      <span>{section.label}</span>
    </label>)}
    <div className="lt-divider"><b>Course categories</b></div>
    <Field label="Categories (comma separated)"><input value={draft.categories} onChange={e=>setDraft(d=>({...d,categories:e.target.value}))} placeholder="Design, Technology, Business"/></Field>
    <button className="btn btn-light" onClick={saveCategories}>Save categories</button>
    <div className="lt-divider"><b>Announcement</b></div>
    <Field label="Title"><input value={announcement.title} onChange={e=>setAnnouncement(a=>({...a,title:e.target.value}))} placeholder="New cohort opens Friday"/></Field>
    <Field label="Message"><TextArea rows={3} value={announcement.body} onChange={v=>setAnnouncement(a=>({...a,body:v}))} placeholder="Share a quick update with learners"/></Field>
    <button className="btn btn-light" onClick={publishAnnouncement}>Publish announcement</button>
    <p className="lt-hint">Learning data is saved with this project's existing JSON, so undo, redo and named versions keep working.</p>
  </div>;
}

function HistoryTab({store,project,versionLabel,setVersionLabel,onSave,onRestore}){
  const versions = store.history.filter(h=>h.projectId===project?.id);
  const canUndo = (store.undoStacks[project?.id]||[]).length>0;
  const canRedo = (store.redoStacks[project?.id]||[]).length>0;
  return <div className="editor-fields">
    <div className="lt-inline-actions"><button className="btn btn-light" disabled={!canUndo} onClick={()=>store.undo(project.id)}><Undo2 size={13}/> Undo</button><button className="btn btn-light" disabled={!canRedo} onClick={()=>store.redo(project.id)}><Redo2 size={13}/> Redo</button></div>
    <Field label="Save a named version"><div className="lt-save-row"><input value={versionLabel} onChange={e=>setVersionLabel(e.target.value)} placeholder="e.g. Before autumn edits"/><button className="btn btn-primary" onClick={onSave}><Save size={13}/> Save</button></div></Field>
    <div className="lt-divider"><b>Saved versions</b></div>
    {!versions.length?<div className="lt-empty small"><History size={20}/><b>No saved versions yet</b><p>Use Save or the save icon to create one.</p></div>:<div className="lt-version-list">{versions.map(v=><div className="lt-version" key={v.id}><div><b>{v.label}</b><small>{new Date(v.timestamp).toLocaleString()}</small></div><button className="lt-mini-btn" onClick={()=>onRestore(v.id)}>Restore</button></div>)}</div>}
  </div>;
}

function SectionSettingsModal({sectionId,cfg,nicheId,onUpdate,onBlur,onClose}){
  const s = cfg.sectionSettings?.[sectionId] || {};
  const meta = SECTION_LIBRARY.find(x=>x.id===sectionId) || {name:sectionId,description:''};
  const input = (key,label,multiline=false)=><Field label={label}>{multiline?<TextArea rows={3} value={s[key]||''} onChange={v=>onUpdate(sectionId,key,v)} onBlur={()=>onBlur(sectionId,key)}/>:<input value={s[key]??''} onChange={e=>onUpdate(sectionId,key,e.target.value)} onBlur={()=>onBlur(sectionId,key)}/>}</Field>;
  const toggle = (key,label)=><Toggle checked={s[key]!==false} onChange={v=>onUpdate(sectionId,key,v)} label={label}/>;
  return <Modal title={meta.name} subtitle={meta.description} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Done</button>}>
    {sectionId==='hero'&&<>{toggle('showKicker','Show kicker')}{toggle('showMeta','Show hero meta')}{toggle('showPagination','Show slider controls')}{input('overlay','Shade opacity (0–1)')}</>}
    {sectionId==='trust'&&input('title','Second metric title')}
    {sectionId==='featured'&&<>{input('title','Eyebrow title')}{toggle('showPrices','Show prices')}{toggle('showSearch','Show search')}{toggle('showFilters','Show filters')}</>}
    {sectionId==='story'&&<>{input('title','Story heading')}{input('body','Story paragraph',true)}</>}
    {sectionId==='faq'&&input('title','FAQ heading')}
    {sectionId==='newsletter'&&<>{input('title','Newsletter heading')}{input('button','Button label')}</>}
    {sectionId==='learning-path'&&<>{input('title','Path heading')}{input('one','Step one')}{input('two','Step two')}{input('three','Step three')}</>}
    {sectionId==='instructors'&&<>{input('title','Mentor heading')}{input('note','Mentor note',true)}</>}
    {sectionId==='progress-showcase'&&<>{input('title','Progress heading')}{input('note','Progress note',true)}</>}
    {sectionId==='testimonials'&&nicheId!=='coaching'&&<>{input('quote','Quote',true)}{input('author','Attribution')}</>}
    {sectionId==='testimonials'&&nicheId==='coaching'&&<>{input('title','Stories heading')}{input('quote','Featured quote',true)}{input('author','Quote author')}</>}
    {sectionId==='admissions'&&<>{input('title','Admissions heading')}{input('body','Admissions copy',true)}</>}
    {['ec-promos','ec-categories','ec-trending','ec-new','ec-bestsellers','ec-sellers','ec-testimonials'].includes(sectionId)&&<>{input('title','Section heading')}{input('note','Supporting note',true)}{sectionId==='ec-promos'&&input('button','Banner button label')}</>}
    {!['hero','trust','featured','story','testimonials','faq','newsletter','learning-path','instructors','progress-showcase','admissions','ec-promos','ec-categories','ec-trending','ec-new','ec-bestsellers','ec-sellers','ec-testimonials'].includes(sectionId)&&<p className="lt-hint">This section uses the client’s own content and has no extra settings.</p>}
  </Modal>;
}

function Notice({children}){ return <div className="lt-notice"><Check size={14}/>{children}</div>; }
function FieldRow({label,children}){ return <label className="lt-form-row"><span>{label}</span>{children}</label>; }
