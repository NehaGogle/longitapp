import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthProvider.jsx';
import { ProtectedRoute } from './auth/ProtectedRoute.jsx';
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage } from './auth/AuthPages.jsx';
import Workspace from './workspace.jsx';
import CoachingSite from './coaching/CoachingSite.jsx';
import { CoachingDashboardRoute } from './coaching/CoachingDashboards.jsx';
import { ensureCoachingConfig } from './coaching/coachingData.js';
import EcommerceSite from './ecommerce/EcommerceSite.jsx';
import { ensureCommerceConfig } from './ecommerce/ecommerceData.js';
import PropertySite from './property/PropertySite.jsx';
import ClinicSite from './clinic/ClinicSite.jsx';
import DiningSite from './dining/DiningSite.jsx';

const EcommerceDashboardRoute = React.lazy(()=>import('./ecommerce/EcommerceDashboards.jsx')
  .then(module=>({default:module.EcommerceDashboardRoute})));
const StaySite = React.lazy(()=>import('./stays/StaySite.jsx'));
const BeautySite = React.lazy(()=>import('./beauty/BeautySite.jsx'));
const TrainingSite = React.lazy(()=>import('./training/TrainingSite.jsx'));
const ClientSite = React.lazy(()=>import('./client.jsx'));
import { getNiche, isHealthcareNiche, mergeConfig, niches, withNicheHero } from './data.js';
import { useStore } from './store.js';
import { useDemoProject } from './demoStore.js';
import PublicServices from './PublicServices.jsx';
const NicheAdmin = React.lazy(()=>import('./admin/NicheAdmin.jsx'));

function ClientShell({niche,project,cfg,data,dark,setDark,onUpdateData,previewRoute,fromWorkspace,onExit,sample=false}){
  const [toast,setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = (message,type='success')=>{
    clearTimeout(toastTimer.current);
    setToast({message,type});
    toastTimer.current = setTimeout(()=>setToast(null),2600);
  };
  useEffect(()=>()=>clearTimeout(toastTimer.current),[]);

  const isCoaching = niche.id === 'coaching';
  const isCommerce = niche.id === 'commerce';
  const preset = withNicheHero(cfg,niche.id);
  const siteCfg = isCoaching ? ensureCoachingConfig(preset) : isCommerce ? ensureCommerceConfig(preset) : preset;

  return <div className={`client-shell${sample?' sample-site':''}`}>
    {isCommerce
      ? <EcommerceSite niche={niche} project={project} cfg={siteCfg} data={data}
          dark={dark} setDark={setDark}
          onUpdateData={onUpdateData} previewRoute={previewRoute}/>
      : isCoaching
      ? <CoachingSite project={project} cfg={siteCfg} data={data}
          dark={dark} setDark={setDark} onToast={notify}
          onUpdateData={onUpdateData} previewRoute={previewRoute}/>
      : niche.id==='property'
      ? <PropertySite niche={niche} project={project} cfg={siteCfg} data={data}
          dark={dark} setDark={setDark} onToast={notify} onUpdateData={onUpdateData} previewRoute={previewRoute}/>
      : isHealthcareNiche(niche.id)
      ? <ClinicSite niche={niche} project={project} cfg={siteCfg} data={data}
          dark={dark} setDark={setDark} onToast={notify} onUpdateData={onUpdateData} previewRoute={previewRoute}/>
      : niche.id==='restaurant'
      ? <DiningSite niche={niche} project={project} cfg={siteCfg} data={data}
          dark={dark} setDark={setDark} onToast={notify} onUpdateData={onUpdateData} previewRoute={previewRoute}/>
      : niche.id==='hotel'
      ? <React.Suspense fallback={<div className="client-not-found" role="status">Loading resort preview…</div>}>
          <StaySite niche={niche} project={project} cfg={siteCfg} data={data} dark={dark} setDark={setDark} onToast={notify} onUpdateData={onUpdateData} previewRoute={previewRoute}/>
        </React.Suspense>
      : niche.id==='salon'
      ? <React.Suspense fallback={<div className="client-not-found" role="status">Loading salon preview…</div>}>
          <BeautySite niche={niche} project={project} cfg={siteCfg} data={data} dark={dark} setDark={setDark} onToast={notify} onUpdateData={onUpdateData} previewRoute={previewRoute}/>
        </React.Suspense>
      : niche.id==='fitness'
      ? <React.Suspense fallback={<div className="client-not-found" role="status">Loading gym preview…</div>}>
          <TrainingSite niche={niche} project={project} cfg={siteCfg} data={data} dark={dark} setDark={setDark} onToast={notify} onUpdateData={onUpdateData} previewRoute={previewRoute}/>
        </React.Suspense>
      : <React.Suspense fallback={<div className="client-not-found" role="status">Loading website preview…</div>}>
          <ClientSite niche={niche} project={project} cfg={siteCfg} data={data}
            dark={dark} setDark={setDark} onToast={notify}
            onUpdateData={onUpdateData} previewRoute={previewRoute}/>
        </React.Suspense>}
    <PublicServices key={previewRoute} niche={niche} data={data} cfg={siteCfg} onUpdate={onUpdateData} previewRoute={previewRoute} dark={dark}/>
    {fromWorkspace&&<button className="client-exit" onClick={onExit}><ArrowLeft size={14}/> Back to Longitapp</button>}
    {toast&&<div className={`toast ${toast.type==='error'?'toast-error':''}`}>{toast.message}</div>}
  </div>;
}

function DemoRoute({store,nicheId}){
  const validId = niches.some(niche=>niche.id===nicheId) ? nicheId : 'commerce';
  const {project,updateData} = useDemoProject(validId);
  const dark = store.settings.clientTheme==='dark';
  return <ClientShell key={validId} sample niche={getNiche(validId)} project={project} cfg={project.config} data={project.data} dark={dark}
    setDark={()=>store.setSetting('clientTheme',dark?'light':'dark')} onUpdateData={updateData} previewRoute={`#/demo/${validId}`}/>;
}

function PreviewRoute({store,id,fromWorkspace,onExit}){
  const project = store.projects.find(p=>p.id===id);
  if(!project) return <div className="client-shell"><div className="client-not-found"><AlertTriangle size={26}/><h2>This preview link is not available</h2><p>It may have been deleted from this browser or copied incorrectly.</p><button className="btn btn-primary" onClick={onExit}>Return to workspace</button></div></div>;

  return <ClientShell
    niche={getNiche(project.nicheId)}
    project={project}
    cfg={mergeConfig(project.config,{})}
    data={project.data}
    dark={store.settings.clientTheme==='dark'}
    setDark={()=>store.setSetting('clientTheme',store.settings.clientTheme==='dark'?'light':'dark')}
    onUpdateData={(updater,label)=>store.updateData(project.id,updater,{history:true,label,notification:label})}
    previewRoute={`#/p/${project.id}`}
    fromWorkspace={fromWorkspace}
    onExit={onExit}
  />;
}

function useSignOut(){
  const auth = useAuth();
  const navigate = useNavigate();
  return async ()=>{
    await auth.signOut();
    navigate('/login',{replace:true});
  };
}

function WorkspaceRoute({store,onOpenPreview,routeMode='overview'}){
  const onSignOut = useSignOut();
  return <ProtectedRoute>
    <Workspace store={store} onOpenPreview={onOpenPreview} onSignOut={onSignOut} mode={routeMode}/>
  </ProtectedRoute>;
}

function StudioRoute({store,onOpenPreview}){
  const {projectId} = useParams();
  const onSignOut = useSignOut();
  const applied = useRef(null);

  useEffect(()=>{
    if(projectId && applied.current !== projectId && store.projects.some(p=>p.id===projectId)){
      applied.current = projectId;
      store.setSetting('lastProjectId',projectId);
    }
  },[projectId,store.projects,store.setSetting]);

  return <ProtectedRoute projectId={projectId} roles={['owner','editor']}>
    <Workspace store={store} onOpenPreview={onOpenPreview} onSignOut={onSignOut} mode="studio"/>
  </ProtectedRoute>;
}

function NotFound({onExit}){
  return <div className="client-shell"><div className="client-not-found"><AlertTriangle size={26}/><h2>Page not found</h2><p>The link may be incorrect or the page may have moved.</p><button className="btn btn-primary" onClick={onExit}>Return to Longitapp</button></div></div>;
}

const commerceDashboard = (role,store) => <React.Suspense fallback={<div className="route-loading">Loading marketplace dashboard…</div>}>
  <EcommerceDashboardRoute role={role} store={store}/>
</React.Suspense>;

const adminPage = store => <React.Suspense fallback={<div className="route-loading" role="status">Loading administration…</div>}>
  <NicheAdmin store={store}/>
</React.Suspense>;

function AppRoutes(){
  const store = useStore();
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const legacyNiche = new URLSearchParams(window.location.search).get('client');

  const openPreview = id=>navigate(`/p/${encodeURIComponent(id)}?from=workspace`);
  const exitPreview = ()=>navigate('/');

  if(legacyNiche && pathname==='/') return <DemoRoute store={store} nicheId={legacyNiche}/>;

  return <Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/signup" element={<SignupPage/>}/>
    <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
    <Route path="/reset-password" element={<ResetPasswordPage/>}/>
    <Route path="/" element={<WorkspaceRoute store={store} onOpenPreview={openPreview}/>}/>
    <Route path="/overview" element={<WorkspaceRoute store={store} onOpenPreview={openPreview} routeMode="overview"/>}/>
    <Route path="/studio/:projectId" element={<StudioRoute store={store} onOpenPreview={openPreview}/>}/>
    <Route path="/coaching/student" element={<CoachingDashboardRoute role="student" store={store}/>}/>
    <Route path="/coaching/student/:projectId" element={<CoachingDashboardRoute role="student" store={store}/>}/>
    <Route path="/coaching/teacher" element={<CoachingDashboardRoute role="teacher" store={store}/>}/>
    <Route path="/coaching/teacher/:projectId" element={<CoachingDashboardRoute role="teacher" store={store}/>}/>
    <Route path="/coaching/admin" element={<CoachingDashboardRoute role="admin" store={store}/>}/>
    <Route path="/coaching/admin/:projectId" element={<CoachingDashboardRoute role="admin" store={store}/>}/>
    <Route path="/commerce/customer" element={commerceDashboard('customer',store)}/>
    <Route path="/commerce/customer/:projectId" element={commerceDashboard('customer',store)}/>
    <Route path="/commerce/seller" element={commerceDashboard('seller',store)}/>
    <Route path="/commerce/seller/:projectId" element={commerceDashboard('seller',store)}/>
    <Route path="/commerce/admin" element={commerceDashboard('admin',store)}/>
    <Route path="/commerce/admin/:projectId" element={commerceDashboard('admin',store)}/>
    <Route path="/admin" element={<Navigate to="/?view=admin" replace/>}/>
    <Route path="/admin/:niche" element={adminPage(store)}/>
    <Route path="/admin/:niche/:projectId" element={adminPage(store)}/>
    <Route path="/demo/:niche" element={<DemoRouteBridge store={store}/>}/>
    <Route path="/p/:id" element={<PreviewRouteBridge store={store} onExit={exitPreview}/>}/>
    <Route path="*" element={<NotFound onExit={exitPreview}/>}/>
  </Routes>;
}

function DemoRouteBridge({store}){
  const {niche} = useParams();
  return <DemoRoute store={store} nicheId={decodeURIComponent(niche || '')}/>;
}

function PreviewRouteBridge({store,onExit}){
  const {id} = useParams();
  const location = useLocation();
  const fromWorkspace = new URLSearchParams(location.search).get('from') === 'workspace';
  return <PreviewRoute store={store} id={decodeURIComponent(id || '')} fromWorkspace={fromWorkspace} onExit={onExit}/>;
}

export default function App({authClient,authEnabled}){
  return <AuthProvider client={authClient} enabled={authEnabled}>
    <HashRouter>
      <AppRoutes/>
    </HashRouter>
  </AuthProvider>;
}
