import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_CONFIG, clone, createDefaultData, createProject, getNiche, initialProjects, mergeConfig, niches, now, uid, withNicheHero } from './data.js';
import { migrateCoachingProjects } from './coaching/coachingData.js';
import { migrateClinicProjects } from './clinic/clinicMigration.js';
import { migrateDiningProjects } from './dining/diningMigration.js';
import { migrateStayProjects } from './stays/stayMigration.js';
import { migrateBeautyProjects } from './beauty/beautyMigration.js';
import { migrateTrainingProjects } from './training/trainingMigration.js';

const KEYS = {
  projects:'longitapp.projects.v1',
  settings:'longitapp.settings.v1',
  notifications:'longitapp.notifications.v1',
  history:'longitapp.history.v1',
  initialized:'longitapp.initialized.v1',
  legacy:'studio-configs'
};

const DEFAULT_SETTINGS = {
  workspaceTheme:'dark',
  clientTheme:'light',
  lastNiche:'commerce',
  lastProjectId:'',
  imageQuality:0.82,
  compactPreview:false,
  workspaceName:'Longitapp'
};

function readJSON(key,fallback){
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function writeJSON(key,value){
  localStorage.setItem(key,JSON.stringify(value));
}

function migrateLegacyConfigs(){
  const legacy = readJSON(KEYS.legacy,{});
  if(!legacy || typeof legacy !== 'object') return [];
  return niches.filter(n => legacy[n.id] && typeof legacy[n.id] === 'object').map(n => {
    const project = createProject({name:`${n.name} imported project`,clientBrand:legacy[n.id].brand || n.name,nicheId:n.id,status:'draft'});
    project.id = `legacy-${n.id}`;
    project.config = mergeConfig(project.config,legacy[n.id]);
    return project;
  });
}

function migrateProjects(projects){
  const coaching = migrateCoachingProjects(projects);
  const clinic = migrateClinicProjects(coaching.projects);
  const dining = migrateDiningProjects(clinic.projects);
  const stays = migrateStayProjects(dining.projects);
  const salon = migrateBeautyProjects(stays.projects);
  const training = migrateTrainingProjects(salon.projects);
  let addedSlides = false;
  const withSlides = training.projects.map(project=>{
    const config = withNicheHero(project.config,project.nicheId);
    if(config===project.config) return project;
    addedSlides = true;
    return {...project,config};
  });
  return {projects:withSlides,changed:addedSlides || coaching.changed || clinic.changed || dining.changed || stays.changed || salon.changed || training.changed};
}

function persistMigrations(projects){
  const result = migrateProjects(projects);
  if(result.changed) writeJSON(KEYS.projects,result.projects);
  return result.projects;
}

function seed(){
  if(localStorage.getItem(KEYS.initialized)) return persistMigrations(readJSON(KEYS.projects,[]));
  const legacy = migrateLegacyConfigs();
  const projects = legacy.length ? legacy : initialProjects();
  localStorage.setItem(KEYS.initialized,'1');
  const migrated = persistMigrations(projects);
  writeJSON(KEYS.projects,migrated);
  return migrated;
}

const CAP_HISTORY = 24;
const PROJECTS_CHANGED = 'longitapp:projects-changed';
const STORAGE_ERROR = 'Local storage is full. Remove a large uploaded image or export your data before continuing.';

export function useStore(){
  const [projects,setProjects] = useState(()=>seed());
  const [settings,setSettings] = useState(()=>({...DEFAULT_SETTINGS,...readJSON(KEYS.settings,{})}));
  const [notifications,setNotifications] = useState(()=>readJSON(KEYS.notifications,[]));
  const [history,setHistory] = useState(()=>readJSON(KEYS.history,[]));
  const [undoStacks,setUndoStacks] = useState(()=>readJSON('longitapp.undo.v1',{}));
  const [redoStacks,setRedoStacks] = useState(()=>readJSON('longitapp.redo.v1',{}));
  const [error,setError] = useState('');
  const [projectError,setProjectError] = useState('');
  const [saving,setSaving] = useState(false);
  const projectsRef = useRef(projects);
  const projectRaw = useRef(localStorage.getItem(KEYS.projects));
  const historyRef = useRef(history);
  const undoRef = useRef(undoStacks);
  const redoRef = useRef(redoStacks);

  const refreshProjects = useCallback(()=>{
    try {
      const raw = localStorage.getItem(KEYS.projects);
      if(raw===projectRaw.current) return projectsRef.current;
      const next = JSON.parse(raw || '[]');
      if(Array.isArray(next)){
        projectRaw.current = raw;
        projectsRef.current = next;
        setProjects(next);
      }
    } catch { /* Keep the current list if the stored value cannot be read. */ }
    return projectsRef.current;
  },[]);

  const persistProjects = useCallback(next=>{
    projectsRef.current = next;
    setProjects(next);
    try {
      const raw = JSON.stringify(next);
      localStorage.setItem(KEYS.projects,raw);
      projectRaw.current = raw;
      setProjectError('');
      window.dispatchEvent(new Event(PROJECTS_CHANGED));
    } catch { setProjectError(STORAGE_ERROR); }
  },[]);

  useEffect(()=>{
    const onStorage = event=>{
      if(event.key===KEYS.projects || event.key===null) refreshProjects();
    };
    window.addEventListener('storage',onStorage);
    window.addEventListener(PROJECTS_CHANGED,refreshProjects);
    refreshProjects();
    return ()=>{
      window.removeEventListener('storage',onStorage);
      window.removeEventListener(PROJECTS_CHANGED,refreshProjects);
    };
  },[refreshProjects]);
  useEffect(()=>{historyRef.current=history},[history]);
  useEffect(()=>{undoRef.current=undoStacks},[undoStacks]);
  useEffect(()=>{redoRef.current=redoStacks},[redoStacks]);

  useEffect(()=>{
    const timer = setTimeout(()=>{
      setSaving(true);
      try {
        writeJSON(KEYS.settings,settings);
        writeJSON(KEYS.notifications,notifications.slice(0,60));
        writeJSON(KEYS.history,history.slice(0,CAP_HISTORY*8));
        writeJSON('longitapp.undo.v1',undoStacks);
        writeJSON('longitapp.redo.v1',redoStacks);
        setError('');
      } catch (e) {
        setError(STORAGE_ERROR);
      } finally { setSaving(false); }
    },180);
    return () => clearTimeout(timer);
  },[settings,notifications,history,undoStacks,redoStacks]);

  const pushNotification = useCallback((message,type='info')=>{
    setNotifications(prev => [{id:uid('note'),message,type,read:false,createdAt:now()},...prev].slice(0,60));
  },[]);

  const pushHistory = useCallback((projectId,snapshot,label)=>{
    const entry = {id:uid('version'),projectId,label,timestamp:now(),snapshot:clone(snapshot)};
    setHistory(prev => [entry,...prev.filter(h=>h.id!==entry.id)].slice(0,CAP_HISTORY*8));
  },[]);

  const commitProject = useCallback((id,updater,{history:makeHistory=true,label='Edited website',notification}={})=>{
    const latest = refreshProjects();
    const before = latest.find(p=>p.id===id);
    if(!before) return null;
    const beforeSnapshot = makeHistory ? clone({config:before.config,data:before.data}) : null;
    const next = updater(clone(before));
    if(!next) return null;
    next.updatedAt = now();
    persistProjects(latest.map(p=>p.id===id?next:p));
    if(makeHistory){
      pushHistory(id,beforeSnapshot,label);
      const undo = {...(undoRef.current || {})};
      undo[id] = [...(undo[id] || []),{snapshot:beforeSnapshot,label,timestamp:now()}].slice(-40);
      undoRef.current = undo;
      setUndoStacks(undo);
      const redo = {...(redoRef.current || {})};
      redo[id] = [];
      redoRef.current = redo;
      setRedoStacks(redo);
    }
    if(notification) pushNotification(notification,'success');
    return next;
  },[persistProjects,pushHistory,pushNotification,refreshProjects]);

  const updateConfig = useCallback((id,updater,options)=>commitProject(id,project=>{
    project.config = typeof updater === 'function' ? updater(project.config || clone(DEFAULT_CONFIG)) : {...project.config,...updater};
    return project;
  },options),[commitProject]);

  const updateData = useCallback((id,updater,options)=>commitProject(id,project=>{
    project.data = typeof updater === 'function' ? updater(project.data || {}) : {...project.data,...updater};
    return project;
  },options),[commitProject]);

  const createNewProject = useCallback((input)=>{
    const project = createProject(input);
    persistProjects([project,...refreshProjects()]);
    setSettings(prev=>({...prev,lastNiche:project.nicheId,lastProjectId:project.id}));
    pushNotification(`Created ${project.name}`,'success');
    return project;
  },[persistProjects,pushNotification,refreshProjects]);

  const deleteProject = useCallback(id=>{
    const latest = refreshProjects();
    const project = latest.find(p=>p.id===id);
    const updated = latest.filter(p=>p.id!==id);
    persistProjects(updated);
    setHistory(prev=>prev.filter(h=>h.projectId!==id));
    const undo = {...undoRef.current}; delete undo[id]; setUndoStacks(undo); undoRef.current=undo;
    const redo = {...redoRef.current}; delete redo[id]; setRedoStacks(redo); redoRef.current=redo;
    setSettings(prev=>prev.lastProjectId===id?{...prev,lastProjectId:updated[0]?.id || ''}:prev);
    if(project) pushNotification(`Deleted ${project.name}`,'warning');
  },[persistProjects,pushNotification,refreshProjects]);

  const duplicateProject = useCallback(id=>{
    const latest = refreshProjects();
    const source = latest.find(p=>p.id===id);
    if(!source) return null;
    const copy = clone(source);
    copy.id = uid('project');
    copy.name = `${source.name} (copy)`;
    copy.status = 'draft';
    copy.createdAt = copy.updatedAt = now();
    persistProjects([copy,...latest]);
    pushNotification(`Duplicated ${source.name}`,'success');
    return copy;
  },[persistProjects,pushNotification,refreshProjects]);

  const setProjectStatus = useCallback((id,status,{notify=true}={})=>commitProject(id,project=>{
    project.status = status;
    return project;
  },{history:true,label:`Status → ${status}`,notification:notify?`Project status changed to ${status}`:undefined}),[commitProject,pushNotification]);

  const setProjectMeta = useCallback((id,meta)=>commitProject(id,project=>{
    Object.assign(project,meta);
    return project;
  },{history:true,label:'Project details updated',notification:'Project details saved'}),[commitProject]);

  const saveVersion = useCallback((id,label='Manual save')=>{
    const project = projectsRef.current.find(p=>p.id===id);
    if(!project) return;
    pushHistory(id,{config:project.config,data:project.data},label);
    pushNotification(`Saved version: ${label}`,'success');
  },[pushHistory,pushNotification]);

  const restoreVersion = useCallback((id,versionId)=>{
    const entry = historyRef.current.find(h=>h.id===versionId && h.projectId===id);
    if(!entry) return;
    commitProject(id,project=>{
      project.config = clone(entry.snapshot.config);
      project.data = clone(entry.snapshot.data);
      return project;
    },{history:true,label:`Restored ${new Date(entry.timestamp).toLocaleString()}`,notification:'Previous version restored'});
  },[commitProject,pushNotification]);

  const undo = useCallback(id=>{
    const stack = {...(undoRef.current || {})};
    const entry = stack[id]?.pop();
    if(!entry) return false;
    stack[id] = stack[id] || [];
    undoRef.current = stack; setUndoStacks(stack);
    const current = projectsRef.current.find(p=>p.id===id);
    if(current){
      const redo = {...(redoRef.current || {})};
      redo[id] = [...(redo[id] || []),{snapshot:clone({config:current.config,data:current.data}),label:entry.label,timestamp:now()}];
      redoRef.current = redo; setRedoStacks(redo);
    }
    commitProject(id,project=>{
      project.config = clone(entry.snapshot.config);
      project.data = clone(entry.snapshot.data);
      return project;
    },{history:false,notification:`Undid ${entry.label}`});
    return true;
  },[commitProject,pushNotification]);

  const redo = useCallback(id=>{
    const stack = {...(redoRef.current || {})};
    const entry = stack[id]?.pop();
    if(!entry) return false;
    stack[id] = stack[id] || [];
    redoRef.current = stack; setRedoStacks(stack);
    const current = projectsRef.current.find(p=>p.id===id);
    if(current){
      const undo = {...(undoRef.current || {})};
      undo[id] = [...(undo[id] || []),{snapshot:clone({config:current.config,data:current.data}),label:entry.label,timestamp:now()}];
      undoRef.current = undo; setUndoStacks(undo);
    }
    commitProject(id,project=>{
      project.config = clone(entry.snapshot.config);
      project.data = clone(entry.snapshot.data);
      return project;
    },{history:false,notification:`Redid ${entry.label}`});
    return true;
  },[commitProject,pushNotification]);

  const resetProject = useCallback(id=>{
    const project = projectsRef.current.find(p=>p.id===id);
    if(!project) return;
    const niche = getNiche(project.nicheId);
    const fresh = createProject({name:project.name,clientBrand:project.clientBrand,nicheId:project.nicheId,status:project.status,clientEmail:project.clientEmail});
    commitProject(id,p=>{
      p.config = fresh.config; p.data = createDefaultData(project.nicheId,fresh.config);
      return p;
    },{history:true,label:'Template reset',notification:`${niche.name} template reset to defaults`});
  },[commitProject,pushNotification]);

  const setSetting = useCallback((key,value)=>setSettings(prev=>({...prev,[key]:value})),[]);

  const markNotificationRead = useCallback(id=>setNotifications(prev=>prev.map(n=>n.id===id?{...n,read:true}:n)),[]);
  const markAllRead = useCallback(()=>setNotifications(prev=>prev.map(n=>({...n,read:true}))),[]);
  const clearNotifications = useCallback(()=>setNotifications([]),[]);

  const exportData = useCallback(()=>JSON.stringify({
    exportedAt:now(),projects,settings,history:history.slice(0,CAP_HISTORY*8),
    version:1
  },null,2),[projects,settings,history]);

  const importData = useCallback(raw=>{
    try {
      const parsed = JSON.parse(raw);
      if(!Array.isArray(parsed.projects)) throw new Error('The file does not contain a Longitapp project list.');
      const projects = migrateProjects(parsed.projects).projects;
      persistProjects(projects);
      if(parsed.settings) setSettings({...DEFAULT_SETTINGS,...parsed.settings});
      if(Array.isArray(parsed.history)) setHistory(parsed.history);
      pushNotification(`Imported ${parsed.projects.length} project(s)`,'success');
      return true;
    } catch(e){ setError(e.message); return false; }
  },[persistProjects,pushNotification]);

  const value = useMemo(()=>({
    projects,settings,history,notifications,error:error || projectError,saving,
    undoStacks,redoStacks,
    unreadCount:notifications.filter(n=>!n.read).length,
    updateConfig,updateData,createNewProject,deleteProject,duplicateProject,
    setProjectStatus,setProjectMeta,saveVersion,restoreVersion,undo,redo,resetProject,
    setSetting,markNotificationRead,markAllRead,clearNotifications,
    exportData,importData,pushNotification,setError
  }),[projects,settings,history,notifications,error,projectError,saving,undoStacks,redoStacks,updateConfig,updateData,createNewProject,deleteProject,duplicateProject,setProjectStatus,setProjectMeta,saveVersion,restoreVersion,undo,redo,resetProject,setSetting,markNotificationRead,markAllRead,clearNotifications,exportData,importData,pushNotification]);

  return value;
}
