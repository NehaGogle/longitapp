import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Award, BarChart3, BookOpen,
  Check, CheckCircle2, ChevronRight, ClipboardCheck, Clock3, FileText, GraduationCap,
  LayoutDashboard, Lock, Megaphone, Menu, MessageSquare, Play, Plus, Presentation,
  Send, ShieldCheck, Sun, Moon, Trash2, UserCheck, Users, Video, X
} from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { ProtectedRoute } from '../auth/ProtectedRoute.jsx';
import { createProject, formatDate, uid } from '../data.js';
import {
  COACHING_ROLES, COACHING_ROLE_PROJECT_ROLES, can, courseProgress, ensureCoachingConfig,
  findEnrollment, gradeCoachingTest, makeCoachingAssignment, makeCoachingCourse, makeCoachingLesson,
  makeCoachingQuestion, normalizeCoachingData
} from './coachingData.js';
import { COACHING_DEMO_ID } from './coachingDemo.js';
import { useDemoProject } from '../demoStore.js';

const ROLE_NAV = {
  student:[
    {id:'overview',label:'Overview',icon:LayoutDashboard,permission:'progress'},
    {id:'courses',label:'My courses',icon:BookOpen,permission:'lessons'},
    {id:'notes',label:'Notes',icon:FileText,permission:'notes'},
    {id:'assignments',label:'Assignments',icon:ClipboardCheck,permission:'assignments'},
    {id:'results',label:'Results',icon:Award,permission:'tests'}
  ],
  teacher:[
    {id:'overview',label:'Overview',icon:LayoutDashboard,permission:'progress'},
    {id:'courses',label:'Course builder',icon:BookOpen,permission:'create-course'},
    {id:'lessons',label:'Video lessons',icon:Video,permission:'edit-course'},
    {id:'submissions',label:'Submissions',icon:ClipboardCheck,permission:'grade'},
    {id:'results',label:'Results',icon:BarChart3,permission:'results'},
    {id:'announcements',label:'Announcements',icon:Megaphone,permission:'announcements'}
  ],
  admin:[
    {id:'overview',label:'Overview',icon:LayoutDashboard,permission:'progress'},
    {id:'catalogue',label:'Catalogue',icon:BookOpen,permission:'manage-catalog'},
    {id:'admissions',label:'Admissions',icon:UserCheck,permission:'manage-admissions'},
    {id:'announcements',label:'Announcements',icon:Megaphone,permission:'announcements'},
    {id:'access',label:'Access & roles',icon:ShieldCheck,permission:'role-overview'}
  ]
};

const ROLE_TAB = {student:'overview',teacher:'overview',admin:'overview'};
const average = values => values.length ? Math.round(values.reduce((a,b)=>a+b,0)/values.length) : 0;

function useCoachingProject(projectId,store){
  const stored = store.projects.find(p=>p.id===projectId && p.nicheId==='coaching') || null;
  const isDemo = !stored && projectId===COACHING_DEMO_ID;
  const {project:demo,updateData:updateDemoData} = useDemoProject(isDemo?'coaching':null);
  const synthetic = useMemo(()=>{
    if(stored || isDemo) return null;
    const project = createProject({name:'Coaching learning demo',clientBrand:'Longitapp Learning',nicheId:'coaching',status:'preview'});
    project.id = projectId || 'coaching-demo';
    return project;
  },[projectId,stored,isDemo]);
  const project = stored || demo || synthetic;
  const cfg = useMemo(()=>ensureCoachingConfig(project?.config),[project?.config]);
  const [localData,setLocalData] = useState(()=>synthetic?.data || {});

  useEffect(()=>{ if(synthetic) setLocalData(synthetic.data); },[synthetic]);

  const data = stored?.data || demo?.data || localData;
  const model = useMemo(()=>normalizeCoachingData(data),[data]);

  const updateData = useCallback((updater,label,options={})=>{
    if(stored) store.updateData(stored.id,updater,{history:true,label,notification:label,...options});
    else if(isDemo) updateDemoData(updater);
    else setLocalData(current=>updater({...current}));
  },[stored,store,isDemo,updateDemoData]);

  return {cfg,model,updateData,persisted:Boolean(stored),isDemo};
}

export function CoachingDashboardRoute({role:routeRole,store}){
  const {projectId} = useParams();
  const role = COACHING_ROLES[routeRole] ? routeRole : 'student';
  const resolvedId = projectId || store.projects.find(p=>p.nicheId==='coaching')?.id || 'demo';

  return <ProtectedRoute projectId={resolvedId} roles={COACHING_ROLE_PROJECT_ROLES[role]} websiteAdmin={role==='admin'}>
    <CoachingDashboard role={role} projectId={resolvedId} store={store}/>
  </ProtectedRoute>;
}

export default function CoachingDashboard({role,projectId,store}){
  const auth = useAuth();
  const {cfg,model,updateData,persisted,isDemo} = useCoachingProject(projectId,store);
  const [tab,setTab] = useState(ROLE_TAB[role] || 'overview');
  const [resumeCourseId,setResumeCourseId] = useState('');
  const [mobile,setMobile] = useState(false);
  const [notice,setNotice] = useState(null);
  const timer = useRef(null);

  useEffect(()=>{setTab(ROLE_TAB[role] || 'overview');setResumeCourseId('');setMobile(false);window.scrollTo?.(0,0);},[role,projectId]);
  useEffect(()=>()=>clearTimeout(timer.current),[]);

  const notify = (message,type='success')=>{
    clearTimeout(timer.current);
    setNotice({message,type});
    timer.current = setTimeout(()=>setNotice(null),2600);
  };
  const mutate = (updater,label,message)=>{ updateData(updater,label); if(message) notify(message); };
  const may = permission => can(role,permission);
  const portal = cfg.sectionSettings?.portal || {};
  const nav = (ROLE_NAV[role] || []).filter(item=>may(item.permission));
  const siteHref = persisted ? `/p/${encodeURIComponent(projectId)}` : '/demo/coaching';
  const dark = store.settings.clientTheme==='dark';
  const isOverview = tab==='overview';
  const pageName = isOverview ? (portal.title || `${COACHING_ROLES[role].label} dashboard`) : nav.find(item=>item.id===tab)?.label;

  const patchCourse = (courseId,updater,label,live=false)=>updateData(
    d=>({...d,courses:(d.courses||[]).map(course=>course.id===courseId?updater(course):course)}),
    label,
    live ? {history:false,notification:''} : {}
  );

  const addAnnouncement = (title,body)=>{
    if(!title.trim() || !body.trim()){ notify('Add a title and message.','error'); return false; }
    mutate(d=>({...d,announcements:[{id:uid('announce'),title:title.trim(),body:body.trim(),date:new Date().toISOString(),author:'Longitapp'},...(d.announcements||[])]}),'Announcement published','Announcement published.');
    return true;
  };

  const common = {model,cfg,notify,mutate,patchCourse,addAnnouncement,role,projectId};

  return <div className={`dash dash-${role}${dark?' dash-dark':''}`}>
    <aside className={`dash-side ${mobile?'open':''}`}>
      <div className="dash-brand"><span><GraduationCap size={20}/></span><div><b>{cfg.brand || 'Academy'}</b><small>Learning portal</small></div><button className="dash-close" onClick={()=>setMobile(false)} aria-label="Close dashboard menu"><X size={17}/></button></div>
      <div className="dash-role-card"><span className="dash-role-icon">{role==='student'?<GraduationCap size={19}/>:role==='teacher'?<Presentation size={19}/>:<ShieldCheck size={19}/>}</span><div><small>Current portal</small><b>{COACHING_ROLES[role].label}</b></div></div>
      <nav>{nav.map(item=>{
        const Icon = item.icon;
        return <button key={item.id} aria-current={tab===item.id?'page':undefined} className={tab===item.id?'active':''} onClick={()=>{setTab(item.id);setMobile(false)}}><Icon size={16}/>{item.label}<ChevronRight size={14}/></button>;
      })}</nav>
      <div className="dash-side-foot">
        <Link to={siteHref}><ArrowLeft size={15}/> Back to public site</Link>
        {role!=='admin'&&<Link to="/"><LayoutDashboard size={15}/> Longitapp workspace</Link>}
      </div>
    </aside>
    {mobile&&<button className="dash-scrim" aria-label="Close menu" onClick={()=>setMobile(false)}/>}

    <main className="dash-main">
      <header className="dash-top">
        <button className="dash-menu" onClick={()=>setMobile(true)} aria-label="Open dashboard menu"><Menu size={18}/></button>
        <div><div className="dash-kicker">{COACHING_ROLES[role].label} portal</div><h1>{pageName}</h1>{isOverview&&<p>{portal.subtitle || COACHING_ROLES[role].description}</p>}</div>
        <div className="dash-top-actions">
          {auth.enabled&&<span className="dash-badge secure"><Lock size={12}/> Role protected</span>}
          <button className="dash-theme" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>store.setSetting('clientTheme',dark?'light':'dark')}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
          <Link className="dash-site-link" to={siteHref}>View site <ArrowRight size={14}/></Link>
        </div>
      </header>

      {!auth.enabled&&<div className="dash-demo-bar"><span>{isDemo?'Demo progress is saved in this browser.':'Local role preview'}</span><div aria-label="Preview a role">{Object.keys(COACHING_ROLES).map(id=><Link key={id} aria-current={role===id?'page':undefined} className={role===id?'active':''} to={`/coaching/${id}/${encodeURIComponent(projectId)}`}>{COACHING_ROLES[id].label}</Link>)}</div></div>}

      <div className="dash-content">
        {tab==='overview'&&(role==='student'
          ? <StudentOverview {...common} onOpen={id=>{setResumeCourseId(id);setTab('courses')}} onNavigate={setTab}/>
          : role==='teacher' ? <TeacherOverview {...common} onNavigate={setTab}/> : <AdminOverview {...common} onNavigate={setTab}/>)}
        {tab==='courses'&&role==='student'&&<StudentCourses {...common} initialCourseId={resumeCourseId}/>}
        {tab==='notes'&&role==='student'&&<NotesPanel {...common}/>}
        {tab==='assignments'&&role==='student'&&<AssignmentsPanel {...common}/>}
        {tab==='results'&&role==='student'&&<ResultsPanel {...common}/>}
        {tab==='courses'&&role==='teacher'&&<TeacherCourses {...common}/>}
        {tab==='lessons'&&role==='teacher'&&<TeacherLessons {...common}/>}
        {tab==='submissions'&&role==='teacher'&&<SubmissionsPanel {...common}/>}
        {tab==='results'&&role==='teacher'&&<TeacherResults {...common}/>}
        {tab==='catalogue'&&role==='admin'&&<AdminCatalogue {...common}/>}
        {tab==='admissions'&&may('manage-admissions')&&<AdmissionsPanel {...common}/>}
        {tab==='announcements'&&<AnnouncementsPanel {...common}/>}
        {tab==='access'&&role==='admin'&&<AccessPanel {...common} auth={auth}/>}
      </div>
    </main>
    {notice&&<div className={`dash-toast ${notice.type==='error'?'error':''}`}><Check size={15}/>{notice.message}</div>}
  </div>;
}

function Stat({icon:Icon,label,value,note,tone}){
  return <article className={`dash-stat ${tone||''}`}><span><Icon size={17}/></span><div><small>{label}</small><b>{value}</b><p>{note}</p></div></article>;
}

function Empty({icon:Icon,title,text}){
  return <div className="dash-empty"><Icon size={23}/><b>{title}</b><p>{text}</p></div>;
}

function enrolledCourses(model){
  return model.enrollments.map(enrollment=>{
    const course = model.courses.find(c=>c.id===enrollment.courseId);
    return course ? {course,enrollment,progress:courseProgress(course,enrollment)} : null;
  }).filter(Boolean);
}

function StudentOverview({model,onOpen,onNavigate}){
  const courses = enrolledCourses(model);
  const completed = courses.reduce((sum,item)=>sum+(item.enrollment.completedLessons||[]).length,0);
  const scores = model.tests.map(t=>t.score);
  const pending = model.assignments.filter(a=>a.status!=='Graded').length;
  return <>
    <div className="dash-stats">
      <Stat icon={BookOpen} label="Enrolled courses" value={String(courses.length).padStart(2,'0')} note="Active learning paths"/>
      <Stat icon={CheckCircle2} label="Lessons complete" value={String(completed).padStart(2,'0')} note="Across all courses" tone="lime"/>
      <Stat icon={Award} label="Average score" value={average(scores)+'%'} note={`${scores.length} tests recorded`} tone="coral"/>
      <Stat icon={ClipboardCheck} label="Awaiting review" value={String(pending).padStart(2,'0')} note="Submitted assignments"/>
    </div>
    <div className="dash-grid two">
      <section className="dash-card">
        <div className="dash-card-head"><h2>Continue learning</h2><button className="dash-link" onClick={()=>onNavigate('courses')}>All courses <ArrowRight size={14}/></button></div>
        {!courses.length?<Empty icon={BookOpen} title="No enrolments yet" text="Open the public site and enrol in a course to begin."/>:<div className="dash-course-list">{courses.map(({course,progress})=><button className="dash-course-row" key={course.id} onClick={()=>onOpen(course.id)}>
          <div className="dash-course-thumb">{course.image?<img src={course.image} alt=""/>:<GraduationCap size={19}/>}</div>
          <div><b>{course.name}</b><small>{course.teacher} · {course.lessons.length} lessons</small><div className="dash-bar"><i style={{width:`${progress}%`}}/></div></div>
          <strong>{progress}%</strong>
        </button>)}</div>}
      </section>
      <section className="dash-card accent-card">
        <div className="dash-card-head"><h2>Your progress</h2></div>
        <div className="dash-momentum"><b>{average(courses.map(c=>c.progress))}%</b><span>average completion</span></div>
        <p>Every completed lesson updates the course progress shown here and on the public catalogue.</p>
        <button className="dash-primary" onClick={()=>onNavigate('courses')}>Open lessons <ArrowRight size={14}/></button>
      </section>
    </div>
    {!!model.announcements.length&&<section className="dash-card"><div className="dash-card-head"><h2>Announcements</h2></div><div className="dash-note-list">{model.announcements.slice(0,3).map(item=><article key={item.id}><small>{formatDate(item.date)}</small><p><b>{item.title}</b></p><p>{item.body}</p></article>)}</div></section>}
  </>;
}

function StudentCourses({model,mutate,initialCourseId}){
  const courses = enrolledCourses(model);
  const [courseId,setCourseId] = useState(initialCourseId || courses[0]?.course.id || '');
  const course = courses.find(item=>item.course.id===courseId)?.course || courses[0]?.course || null;
  const enrollment = course ? findEnrollment(model,course.id) : null;
  const firstIncomplete = course?.lessons.find(item=>!enrollment?.completedLessons.includes(item.id));
  const [lessonId,setLessonId] = useState(firstIncomplete?.id || course?.lessons[0]?.id || '');
  const lesson = course?.lessons.find(l=>l.id===lessonId) || course?.lessons[0] || null;
  const progress = course ? courseProgress(course,enrollment) : 0;

  useEffect(()=>{ if(!course) return; setLessonId(current=>course.lessons.some(l=>l.id===current)?current:(course.lessons[0]?.id||'')); },[course?.id]);

  if(!course) return <Empty icon={BookOpen} title="No course available" text="Ask a teacher to publish a course, or enrol from the public site."/>;

  const toggleLesson = ()=>{
    if(!enrollment || !lesson) return;
    mutate(d=>({...d,enrollments:(d.enrollments||[]).map(e=>{
      if(e.courseId!==course.id) return e;
      const done = e.completedLessons||[];
      return {...e,completedLessons:done.includes(lesson.id)?done.filter(id=>id!==lesson.id):[...done,lesson.id]};
    })}),'Lesson progress updated');
  };

  return <div className="dash-grid lessons-layout">
    <section className="dash-card">
      <div className="dash-card-head"><h2>My courses</h2><span className="dash-pill">{courses.length} enrolled</span></div>
      <div className="dash-select-list">{courses.length?courses.map(({course:c,progress:p})=><button key={c.id} className={course.id===c.id?'active':''} onClick={()=>setCourseId(c.id)}><span>{c.name}</span><small>{p}%</small></button>):<p className="dash-muted">Enrol on the public site to see courses here.</p>}</div>
      <div className="dash-progress-block"><div><span>Course progress</span><b>{progress}%</b></div><div className="dash-bar big"><i style={{width:`${progress}%`}}/></div></div>
      <div className="dash-lesson-list">{course.lessons.map((l,i)=>{
        const done = enrollment?.completedLessons.includes(l.id);
        return <button key={l.id} className={l.id===lesson?.id?'active':''} onClick={()=>setLessonId(l.id)} aria-label={`Open lesson ${l.title}`}>
          <span className={done?'done':''}>{done?<Check size={12}/>:<Play size={11}/>}</span><span><b>{i+1}. {l.title}</b><small>{l.duration}</small></span>{l.videoUrl&&<Video size={13}/>}
        </button>;
      })}</div>
    </section>
    <section className="dash-card player-card">
      <div className="dash-card-head"><h2>{lesson?.title || 'Lesson preview'}</h2><span className="dash-pill">{lesson?.duration||'—'}</span></div>
      {lesson?.videoUrl&&<video className="dash-video" src={lesson.videoUrl} controls preload="metadata" poster={course.image}/>}
      {lesson?.videoUrl?.endsWith('/flower.mp4')&&<small className="dash-muted">Sample video player</small>}
      <p>{lesson?.description || 'Work through this lesson, then mark it complete to update your progress.'}</p>
      <button className="dash-primary" disabled={!enrollment || !lesson} onClick={toggleLesson}>{enrollment?.completedLessons.includes(lesson?.id)?'Mark as not complete':'Mark lesson complete'} <Check size={14}/></button>
      {!enrollment&&<p className="dash-muted">Enrol in this course from the public site to track completion.</p>}
    </section>
  </div>;
}

function NotesPanel({model,mutate}){
  const courses = enrolledCourses(model).map(item=>item.course);
  const [courseId,setCourseId] = useState(courses[0]?.id || '');
  const course = courses.find(item=>item.id===courseId) || courses[0] || null;
  const [lessonId,setLessonId] = useState(course?.lessons[0]?.id || '');
  const [text,setText] = useState('');
  useEffect(()=>{ setLessonId(course?.lessons[0]?.id || ''); },[course?.id]);
  const notes = model.notes.filter(n=>!courseId || n.courseId===courseId);

  const save = ()=>{
    if(!text.trim() || !course || !lessonId) return;
    mutate(d=>({...d,notes:[{id:uid('note'),courseId:course.id,lessonId,text:text.trim(),createdAt:new Date().toISOString(),author:'Student'},...(d.notes||[])]}),'Learning note saved','Note added to your notebook.');
    setText('');
  };

  return <div className="dash-grid two">
    <section className="dash-card"><div className="dash-card-head"><h2>New note</h2></div><div className="dash-form">
      <label>Course<select value={courseId} onChange={e=>setCourseId(e.target.value)}>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Lesson<select value={lessonId} onChange={e=>setLessonId(e.target.value)}>{(course?.lessons||[]).map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
      <label>Note<textarea rows="5" value={text} onChange={e=>setText(e.target.value)} placeholder="Capture an idea or question"/></label>
      <button className="dash-primary" onClick={save} disabled={!lessonId || !text.trim()}>Save note <Send size={14}/></button>
    </div></section>
    <section className="dash-card"><div className="dash-card-head"><h2>Notebook</h2><span className="dash-pill">{notes.length} notes</span></div>
      {!notes.length?<Empty icon={FileText} title="No notes yet" text="Write your first note beside a lesson."/>:<div className="dash-note-list">{notes.map(n=>{
        const c = model.courses.find(x=>x.id===n.courseId);
        return <article key={n.id}><small>{c?.name||'Course'} · {formatDate(n.createdAt)}</small><p>{n.text}</p></article>;
      })}</div>}
    </section>
  </div>;
}

function AssignmentsPanel({model,mutate}){
  const courses = enrolledCourses(model).map(item=>item.course);
  const [courseId,setCourseId] = useState(courses[0]?.id || '');
  const course = courses.find(item=>item.id===courseId) || courses[0] || null;
  const [assignmentId,setAssignmentId] = useState(course?.assignments[0]?.id || '');
  const assignment = course?.assignments.find(a=>a.id===assignmentId) || course?.assignments[0] || null;
  const [text,setText] = useState('');
  useEffect(()=>{ setAssignmentId(course?.assignments[0]?.id || ''); },[course?.id]);
  const mine = model.assignments.filter(a=>!courseId || a.courseId===courseId);

  const submit = ()=>{
    if(!text.trim() || !course || !assignment) return;
    mutate(d=>({...d,assignments:[{id:uid('assign'),courseId:course.id,assignmentId:assignment.id,text:text.trim(),status:'Submitted',submittedAt:new Date().toISOString(),learner:'Student'},...(d.assignments||[])]}),'Assignment submitted','Assignment sent for review.');
    setText('');
  };

  return <div className="dash-grid two">
    <section className="dash-card"><div className="dash-card-head"><h2>Submit work</h2></div><div className="dash-form">
      <label>Course<select value={courseId} onChange={e=>setCourseId(e.target.value)}>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Assignment<select value={assignmentId} onChange={e=>setAssignmentId(e.target.value)}>{(course?.assignments||[]).map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
      {assignment&&<p className="dash-brief">{assignment.brief} <small>Due {assignment.due||'anytime'}</small></p>}
      <label>Your work<textarea rows="5" value={text} onChange={e=>setText(e.target.value)} placeholder="Paste your work or a short summary"/></label>
      <button className="dash-primary" onClick={submit} disabled={!assignment || !text.trim()}>Submit assignment <ArrowRight size={14}/></button>
    </div></section>
    <section className="dash-card"><div className="dash-card-head"><h2>My submissions</h2><span className="dash-pill">{mine.length} total</span></div>
      {!mine.length?<Empty icon={ClipboardCheck} title="Nothing submitted yet" text="Your assignments will appear here."/>:<div className="dash-note-list">{mine.map(a=><article key={a.id}><small>{model.courses.find(c=>c.id===a.courseId)?.name||'Course'} · {formatDate(a.submittedAt)}</small><p>{a.text}</p><span className={`dash-status ${a.status==='Graded'?'graded':''}`}>{a.status}{a.grade!=null?` · ${a.grade}%`:''}</span></article>)}</div>}
    </section>
  </div>;
}

function ResultsPanel({model,mutate}){
  const courses = enrolledCourses(model).map(item=>item.course);
  const [courseId,setCourseId] = useState(courses[0]?.id || '');
  const course = courses.find(c=>c.id===courseId) || courses[0] || null;
  const [testId,setTestId] = useState(course?.tests[0]?.id || '');
  const test = course?.tests.find(t=>t.id===testId) || course?.tests[0] || null;
  const [answers,setAnswers] = useState({});
  useEffect(()=>{ setTestId(course?.tests[0]?.id || ''); setAnswers({}); },[course?.id]);
  const results = model.tests.filter(t=>!courseId || t.courseId===courseId);
  const result = gradeCoachingTest(test,answers);

  const submit = ()=>{
    if(!result) return;
    mutate(d=>({...d,tests:[{id:uid('result'),courseId:course.id,testId:test.id,...result,completedAt:new Date().toISOString(),learner:'Student'},...(d.tests||[])]}),'Test result saved',`Test submitted. Your score is ${result.score}%.`);
    setAnswers({});
  };

  return <div className="dash-grid two">
    <section className="dash-card"><div className="dash-card-head"><h2>Take a test</h2></div><div className="dash-form">
      {courses.length ? <><label>Course<select value={courseId} onChange={e=>setCourseId(e.target.value)}>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      {test ? <label>Test<select value={test.id} onChange={e=>{setTestId(e.target.value);setAnswers({})}}>{course.tests.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label> : <p className="dash-muted">This course has no tests yet.</p>}</> : <p className="dash-muted">Enrol in a course to take a test.</p>}
      {(test?.questions||[]).map((q,i)=><div className="dash-question" key={q.id}><b>{i+1}. {q.prompt}</b>{q.options.map((option,j)=><label key={j}><input type="radio" name={`result-${q.id}`} checked={answers[q.id]===j} onChange={()=>setAnswers(a=>({...a,[q.id]:j}))}/>{option}</label>)}</div>)}
      {test&&<button className="dash-primary" onClick={submit} disabled={!result}>Submit test <Award size={14}/></button>}
    </div></section>
    <section className="dash-card"><div className="dash-card-head"><h2>Results</h2><span className="dash-pill">Average {average(model.tests.map(t=>t.score))}%</span></div>
      {!results.length?<Empty icon={Award} title="No results yet" text="Complete a test to record your score."/>:<div className="dash-result-list">{results.map(r=><div key={r.id}><span>{model.courses.find(c=>c.id===r.courseId)?.name||'Course'}</span><b>{r.score}%</b><small>{formatDate(r.completedAt)}</small></div>)}</div>}
    </section>
  </div>;
}

function TeacherOverview({model,onNavigate}){
  const published = model.courses.filter(c=>c.published).length;
  const submissions = model.assignments;
  const toGrade = submissions.filter(a=>a.status!=='Graded').length;
  const scores = model.tests.map(t=>t.score);
  return <>
    <div className="dash-stats">
      <Stat icon={BookOpen} label="Courses" value={String(model.courses.length).padStart(2,'0')} note={`${published} published`}/>
      <Stat icon={Video} label="Lessons" value={String(model.courses.reduce((n,c)=>n+c.lessons.length,0)).padStart(2,'0')} note="Across your catalogue" tone="lime"/>
      <Stat icon={ClipboardCheck} label="Submissions" value={String(submissions).padStart(2,'0')} note={`${toGrade} awaiting grading`} tone="coral"/>
      <Stat icon={BarChart3} label="Average score" value={average(scores)+'%'} note={`${scores.length} results`}/>
    </div>
    <div className="dash-grid two">
      <section className="dash-card"><div className="dash-card-head"><h2>Recent submissions</h2><button className="dash-link" onClick={()=>onNavigate('submissions')}>Review all <ArrowRight size={14}/></button></div>
        {!model.assignments.length?<Empty icon={ClipboardCheck} title="No submissions yet" text="Student work will appear here."/>:<div className="dash-note-list">{model.assignments.slice(0,4).map(a=><article key={a.id}><small>{model.courses.find(c=>c.id===a.courseId)?.name||'Course'} · {a.learner}</small><p>{a.text}</p><span className={`dash-status ${a.status==='Graded'?'graded':''}`}>{a.status}</span></article>)}</div>}
      </section>
      <section className="dash-card accent-card"><div className="dash-card-head"><h2>Course health</h2></div>
        {model.courses.slice(0,4).map(c=>{
          const enrolled = model.enrollments.filter(e=>e.courseId===c.id);
          const percent = enrolled.length ? Math.round(enrolled.reduce((sum,e)=>sum+courseProgress(c,e),0)/enrolled.length) : 0;
          return <div className="dash-health" key={c.id}><span>{c.name}</span><b>{percent}%</b><div className="dash-bar"><i style={{width:`${percent}%`}}/></div></div>;
        })}
        <button className="dash-primary" onClick={()=>onNavigate('courses')}>Open course builder <ArrowRight size={14}/></button>
      </section>
    </div>
  </>;
}

function TeacherCourses({model,patchCourse,updateData,notify}){
  const [courseId,setCourseId] = useState(model.courses[0]?.id || '');
  const course = model.courses.find(c=>c.id===courseId) || model.courses[0] || null;
  const [draft,setDraft] = useState({});
  const [question,setQuestion] = useState({prompt:'',one:'',two:'',three:'',answer:0});

  useEffect(()=>{ setDraft(course?{name:course.name,category:course.category,level:course.level,duration:course.duration,price:course.price,teacher:course.teacher,description:course.description}:{}); },[course?.id]);

  const addCourse = ()=>{
    const created = makeCoachingCourse({});
    updateData(d=>({...d,courses:[created,...(d.courses||[])]}),'Course created');
    setCourseId(created.id);
    notify('New draft course created.');
  };
  const patch = (updater,label,live=false)=>course&&patchCourse(course.id,updater,label,live);
  const setField = (key,value)=>setDraft(d=>({...d,[key]:value}));
  const saveDetails = ()=>{ if(course) patch(c=>({...c,...draft}),'Course details saved'); notify('Course details saved.'); };

  const addQuestion = ()=>{
    if(!course || !question.prompt.trim() || !question.one.trim() || !question.two.trim()) return notify('Add a question and at least two options.','error');
    const q = makeCoachingQuestion(question.prompt.trim(),[question.one.trim(),question.two.trim(),question.three.trim()].filter(Boolean),Number(question.answer));
    patch(c=>({...c,tests:c.tests.length?c.tests.map((t,i)=>i===0?{...t,questions:[...t.questions,q]}:t):[{id:uid('test'),title:'Knowledge check',questions:[q]}]}),'Test question added');
    setQuestion({prompt:'',one:'',two:'',three:'',answer:0});
    notify('Question added to the first test.');
  };

  if(!course) return <div className="dash-card"><Empty icon={BookOpen} title="No courses yet" text="Create the first course for this academy."/><button className="dash-primary" onClick={addCourse}><Plus size={14}/> New course</button></div>;

  return <div className="dash-grid builder-layout">
    <section className="dash-card">
      <div className="dash-card-head"><h2>Course builder</h2><button className="dash-primary small" onClick={addCourse}><Plus size={14}/> New course</button></div>
      <div className="dash-select-list compact">{model.courses.map(c=><button key={c.id} className={course.id===c.id?'active':''} onClick={()=>setCourseId(c.id)}><span>{c.name}</span><small>{c.published?'Published':'Draft'}</small></button>)}</div>
      <div className="dash-form">
        {[['name','Course name'],['category','Category'],['level','Level'],['duration','Duration'],['price','Price'],['teacher','Mentor']].map(([key,label])=><label key={key}>{label}<input value={draft[key]||''} onChange={e=>setField(key,e.target.value)}/></label>)}
        <label>Description<textarea rows="3" value={draft.description||''} onChange={e=>setField('description',e.target.value)}/></label>
        <div className="dash-inline"><button className="dash-primary" onClick={saveDetails}>Save changes</button><button className="dash-secondary" onClick={()=>patch(c=>({...c,published:!c.published}),course.published?'Course unpublished':'Course published')}>{course.published?'Unpublish course':'Publish course'}</button></div>
      </div>
    </section>
    <section className="dash-card">
      <div className="dash-card-head"><h2>Content</h2><span className="dash-pill">{course.lessons.length} lessons · {course.assignments.length} assignments</span></div>
      <div className="dash-subhead">Video lessons</div>
      {course.lessons.map((lesson,i)=><div className="dash-edit-row" key={lesson.id}>
        <input aria-label={`Lesson ${i+1} title`} value={lesson.title} onChange={e=>patch(c=>({...c,lessons:c.lessons.map((l,j)=>j===i?{...l,title:e.target.value}:l)}),'Lesson title changed',true)}/>
        <input aria-label={`Lesson ${i+1} duration`} value={lesson.duration} onChange={e=>patch(c=>({...c,lessons:c.lessons.map((l,j)=>j===i?{...l,duration:e.target.value}:l)}),'Lesson duration changed',true)}/>
        <input aria-label={`Lesson ${i+1} video URL`} placeholder="Video URL (optional)" value={lesson.videoUrl||''} onChange={e=>patch(c=>({...c,lessons:c.lessons.map((l,j)=>j===i?{...l,videoUrl:e.target.value}:l)}),'Lesson video changed',true)}/>
        <button className="dash-icon danger" aria-label={`Remove lesson ${lesson.title}`} onClick={()=>patch(c=>({...c,lessons:c.lessons.filter((_,j)=>j!==i)}),'Lesson removed')}><Trash2 size={14}/></button>
      </div>)}
      <button className="dash-link" onClick={()=>patch(c=>({...c,lessons:[...c.lessons,makeCoachingLesson()]}),'Lesson added')}><Plus size={14}/> Add lesson</button>
      <div className="dash-subhead">Assignments</div>
      {course.assignments.map((assignment,i)=><div className="dash-edit-row" key={assignment.id}>
        <input aria-label={`Assignment ${i+1} title`} value={assignment.title} onChange={e=>patch(c=>({...c,assignments:c.assignments.map((a,j)=>j===i?{...a,title:e.target.value}:a)}),'Assignment changed',true)}/>
        <input aria-label={`Assignment ${i+1} brief`} value={assignment.brief||''} onChange={e=>patch(c=>({...c,assignments:c.assignments.map((a,j)=>j===i?{...a,brief:e.target.value}:a)}),'Assignment brief changed',true)}/>
        <button className="dash-icon danger" aria-label={`Remove assignment ${assignment.title}`} onClick={()=>patch(c=>({...c,assignments:c.assignments.filter((_,j)=>j!==i)}),'Assignment removed')}><Trash2 size={14}/></button>
      </div>)}
      <button className="dash-link" onClick={()=>patch(c=>({...c,assignments:[...c.assignments,makeCoachingAssignment()]}),'Assignment added')}><Plus size={14}/> Add assignment</button>
      <div className="dash-subhead">Test questions</div>
      {(course.tests[0]?.questions||[]).map((q,i)=><div className="dash-question compact" key={q.id}><b>{i+1}. {q.prompt}</b><small>{q.options.length} options · correct answer {q.answer+1}</small></div>)}
      <div className="dash-form compact-grid">
        <input aria-label="Question prompt" placeholder="Question prompt" value={question.prompt} onChange={e=>setQuestion(q=>({...q,prompt:e.target.value}))}/>
        <input aria-label="Option one" placeholder="Option 1" value={question.one} onChange={e=>setQuestion(q=>({...q,one:e.target.value}))}/>
        <input aria-label="Option two" placeholder="Option 2" value={question.two} onChange={e=>setQuestion(q=>({...q,two:e.target.value}))}/>
        <input aria-label="Option three" placeholder="Option 3 (optional)" value={question.three} onChange={e=>setQuestion(q=>({...q,three:e.target.value}))}/>
        <select aria-label="Correct answer" value={question.answer} onChange={e=>setQuestion(q=>({...q,answer:+e.target.value}))}><option value="0">Correct: option 1</option><option value="1">Correct: option 2</option><option value="2">Correct: option 3</option></select>
        <button className="dash-secondary" onClick={addQuestion}>Add question</button>
      </div>
    </section>
  </div>;
}

function TeacherLessons({model,patchCourse}){
  const lessons = model.courses.flatMap(course=>course.lessons.map(lesson=>({course,lesson})));
  return <section className="dash-card"><div className="dash-card-head"><h2>Video lessons</h2><span className="dash-pill">{lessons.length} lessons</span></div>
    {!lessons.length?<Empty icon={Video} title="No lessons yet" text="Add lessons from the course builder."/>:<div className="dash-table">{lessons.map(({course,lesson})=><div className="dash-table-row" key={lesson.id}>
      <span><b>{lesson.title}</b><small>{course.name}</small></span>
      <input aria-label={`Video URL for ${lesson.title}`} placeholder="Paste a video URL to enable playback" value={lesson.videoUrl||''} onChange={e=>patchCourse(course.id,c=>({...c,lessons:c.lessons.map(l=>l.id===lesson.id?{...l,videoUrl:e.target.value}:l)}),'Lesson video changed',true)}/>
      <span className={`dash-status ${lesson.videoUrl?'graded':''}`}>{lesson.videoUrl?'Video ready':'Preview only'}</span>
    </div>)}</div>}
  </section>;
}

function SubmissionsPanel({model,mutate}){
  return <section className="dash-card"><div className="dash-card-head"><h2>Assignment submissions</h2><span className="dash-pill">{model.assignments.length} total</span></div>
    {!model.assignments.length?<Empty icon={ClipboardCheck} title="No submissions yet" text="Student work will appear here for grading."/>:<div className="dash-table">{model.assignments.map(a=><div className="dash-table-row submission" key={a.id}>
      <span><b>{model.courses.find(c=>c.id===a.courseId)?.name||'Course'}</b><small>{a.learner} · {formatDate(a.submittedAt)}</small></span>
      <p>{a.text}</p>
      <div className="dash-grade"><input aria-label={`Grade for ${a.id}`} type="number" min="0" max="100" defaultValue={a.grade??''} placeholder="Score" onBlur={e=>{
        const value = e.target.value === '' ? null : Math.max(0,Math.min(100,Number(e.target.value)));
        mutate(d=>({...d,assignments:(d.assignments||[]).map(item=>item.id===a.id?{...item,grade:value,status:value==null?'Submitted':'Graded'}:item)}),'Assignment graded');
      }}/><span>/100</span></div>
      <span className={`dash-status ${a.status==='Graded'?'graded':''}`}>{a.status}</span>
    </div>)}</div>}
  </section>;
}

function TeacherResults({model}){
  return <section className="dash-card"><div className="dash-card-head"><h2>Test results</h2><span className="dash-pill">Average {average(model.tests.map(t=>t.score))}%</span></div>
    {!model.tests.length?<Empty icon={BarChart3} title="No results yet" text="Test scores will appear here."/>:<div className="dash-table">{model.tests.map(t=><div className="dash-table-row" key={t.id}>
      <span><b>{model.courses.find(c=>c.id===t.courseId)?.name||'Course'}</b><small>{t.learner} · {formatDate(t.completedAt)}</small></span>
      <div className="dash-bar"><i style={{width:`${t.score}%`}}/></div><b>{t.score}%</b>
    </div>)}</div>}
  </section>;
}

function AdminOverview({model,onNavigate}){
  const published = model.courses.filter(c=>c.published).length;
  return <>
    <div className="dash-stats">
      <Stat icon={BookOpen} label="Catalogue" value={String(model.courses.length).padStart(2,'0')} note={`${published} live · ${model.courses.length-published} drafts`}/>
      <Stat icon={Users} label="Enrolments" value={String(model.enrollments.length).padStart(2,'0')} note="Demo learner records"/>
      <Stat icon={Megaphone} label="Announcements" value={String(model.announcements.length).padStart(2,'0')} note="Published updates"/>
      <Stat icon={ShieldCheck} label="Access model" value="3" note="Student · Teacher · Owner" tone="lime"/>
    </div>
    <div className="dash-grid two">
      <section className="dash-card"><div className="dash-card-head"><h2>Catalogue status</h2><button className="dash-link" onClick={()=>onNavigate('catalogue')}>Manage <ArrowRight size={14}/></button></div>
        {model.courses.map(c=><div className="dash-health" key={c.id}><span>{c.name}</span><b>{c.published?'Live':'Draft'}</b><div className="dash-bar"><i style={{width:c.published?'100%':'35%'}}/></div></div>)}
      </section>
      <section className="dash-card accent-card"><div className="dash-card-head"><h2>Owner controls</h2></div>
        <p>Publish courses, manage announcements and review how coaching roles map to Supabase project roles.</p>
        <div className="dash-inline"><button className="dash-primary" onClick={()=>onNavigate('catalogue')}>Open catalogue</button><button className="dash-secondary" onClick={()=>onNavigate('access')}>Review access</button></div>
      </section>
    </div>
  </>;
}

function AdminCatalogue({model,patchCourse,updateData,notify}){
  const [confirmId,setConfirmId] = useState(null);
  return <section className="dash-card"><div className="dash-card-head"><h2>Catalogue</h2><span className="dash-pill">{model.courses.length} courses</span></div>
    {!model.courses.length?<Empty icon={BookOpen} title="No courses yet" text="A teacher can create courses from the course builder."/>:<div className="dash-table">{model.courses.map(course=><div className="dash-table-row catalogue" key={course.id}>
      <span><b>{course.name}</b><small>{course.category} · {course.teacher}</small></span>
      <span>{course.students.toLocaleString()} learners</span>
      <button className="dash-secondary" onClick={()=>patchCourse(course.id,c=>({...c,published:!c.published}),course.published?'Course unpublished':'Course published')}>{course.published?'Unpublish':'Publish'}</button>
      {confirmId===course.id?<span className="dash-confirm"><button onClick={()=>{updateData(d=>({...d,courses:(d.courses||[]).filter(c=>c.id!==course.id)}),'Course removed');setConfirmId(null);notify('Course removed.');}}>Confirm delete</button><button onClick={()=>setConfirmId(null)}>Cancel</button></span>:<button className="dash-icon danger" aria-label={`Delete ${course.name}`} onClick={()=>setConfirmId(course.id)}><Trash2 size={14}/></button>}
    </div>)}</div>}
  </section>;
}

function AdmissionsPanel({model,mutate}){
  return <section className="dash-card">
    <div className="dash-card-head"><h2>Cohort applications</h2><span className="dash-pill">{model.admissions.length}</span></div>
    {!model.admissions.length ? <Empty icon={UserCheck} title="No applications yet" text="Applications from the public coaching site appear here."/> : <div className="dash-admissions">
      {model.admissions.map(application=><article key={application.id}>
        <div><b>{application.name}</b><a href={`mailto:${application.email}`}>{application.email}</a><small>{formatDate(application.date)}</small>{application.goal&&<p>{application.goal}</p>}</div>
        <label>Status<select value={application.status || 'New'} aria-label={`Status for ${application.name}`} onChange={event=>{
          const status = event.target.value;
          mutate(data=>({...data,admissions:(data.admissions||[]).map(item=>item.id===application.id?{...item,status}:item)}),'Application status updated');
        }}><option>New</option><option>In review</option><option>Accepted</option><option>Declined</option></select></label>
      </article>)}
    </div>}
  </section>;
}

function AnnouncementsPanel({model,addAnnouncement}){
  const [title,setTitle] = useState('');
  const [body,setBody] = useState('');
  return <div className="dash-grid two">
    <section className="dash-card"><div className="dash-card-head"><h2>Publish an update</h2></div><div className="dash-form">
      <label>Title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. New cohort opens Friday"/></label>
      <label>Message<textarea rows="5" value={body} onChange={e=>setBody(e.target.value)} placeholder="Share what learners should know"/></label>
      <button className="dash-primary" onClick={()=>{if(addAnnouncement(title,body)){setTitle('');setBody('');}}}>Publish announcement <Send size={14}/></button>
    </div></section>
    <section className="dash-card"><div className="dash-card-head"><h2>Published updates</h2><span className="dash-pill">{model.announcements.length}</span></div>
      {!model.announcements.length?<Empty icon={Megaphone} title="No announcements yet" text="Your updates will appear here."/>:<div className="dash-note-list">{model.announcements.map(a=><article key={a.id}><small>{formatDate(a.date)} · {a.author||'Longitapp'}</small><p><b>{a.title}</b> {a.body}</p></article>)}</div>}
    </section>
  </div>;
}

function AccessPanel({auth}){
  return <section className="dash-card"><div className="dash-card-head"><h2>Role access map</h2><span className="dash-badge secure"><Lock size={12}/> {auth.enabled?'Supabase mode':'Local demo'}</span></div>
    <p className="dash-intro">Coaching roles use the existing Supabase project roles. Route access is checked by the same protected-route guard as the Longitapp studio.</p>
    <div className="dash-access-grid">{Object.entries(COACHING_ROLE_PROJECT_ROLES).map(([role,roles])=><article key={role}>
      <span className="dash-role-icon">{role==='student'?<GraduationCap size={18}/>:role==='teacher'?<Presentation size={18}/>:<ShieldCheck size={18}/>}</span>
      <h3>{COACHING_ROLES[role].label}</h3>
      <p>{COACHING_ROLES[role].description}</p>
      <div>{roles.map(r=><span key={r} className="dash-chip">{r}</span>)}</div>
    </article>)}</div>
    <div className="dash-callout"><UserCheck size={17}/><span>Platform admins bypass project role checks. In local demo mode all role links are previews only; enable Supabase environment variables for real enforcement.</span></div>
  </section>;
}
