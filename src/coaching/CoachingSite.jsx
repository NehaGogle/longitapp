import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, Award, BookOpen, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, Clock3, FileText, GraduationCap,
  LayoutDashboard, Mail, Menu, Moon, Quote, Search, ShieldCheck,
  Sparkles, Star, Sun, Trophy, Users, Video, X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, img, uid } from '../data.js';
import { imageTransform, objectPosition } from '../image.js';
import { courseProgress, gradeCoachingTest, normalizeCoachingData } from './coachingData.js';
import { COACHING_DEMO_ID } from './coachingDemo.js';

const WORKSHOP_IMAGE = `${import.meta.env.BASE_URL}coaching/mentor-workshop.jpg`;
const ANY_LEVEL = 'Any level';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'lessons', label: 'Lessons' },
  { id: 'notes', label: 'Notes' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'tests', label: 'Tests' }
];

const MENTORS = {
  'Mira Kapoor': {photo:'photo-1573496359142-b8d87734a5a2',bio:'Mira helps learners turn research into clearer product decisions and practical prototypes.'},
  'Arjun Mehta': {photo:'photo-1560250097-0b93528c311a',bio:'Arjun breaks application architecture into decisions learners can explain and put into practice.'},
  'Neha Rao': {photo:'photo-1580489944761-15a19d654956',bio:'Neha coaches learners on structure, delivery and confidence through short rehearsal sessions.'}
};

const TESTIMONIALS = [
  { name: 'Ishita Verma', role: 'Product designer, Bengaluru', photo: 'photo-1534528741775-53994a69daeb', quote: 'The critique loop changed how I work. I stopped guessing what “good” looked like and started having evidence for every decision.' },
  { name: 'Rohan Desai', role: 'Frontend engineer, Pune', photo: 'photo-1500648767791-00dcc994a43e', quote: 'I have bought plenty of courses. This is the first one where I actually finished the projects and could show the work afterwards.' },
  { name: 'Ananya Iyer', role: 'Team lead, Chennai', photo: 'photo-1544005313-94ddf0286df2', quote: 'Sessions are tight, feedback is specific, and the progress record made it easy to share what I had learned with my manager.' }
];

function dashboardPath(role, projectId, previewRoute) {
  const id = String(previewRoute || '').startsWith('#/demo/') ? COACHING_DEMO_ID : projectId;
  return `/coaching/${role}${id ? `/${encodeURIComponent(id)}` : ''}`;
}

export default function CoachingSite({ project, cfg, data, dark, setDark, onToast, onUpdateData, embedded, previewRoute }) {
  const rootRef = useRef(null);
  const model = useMemo(() => normalizeCoachingData(data), [data]);
  const [query, setQuery] = useState(model.search || '');
  const [category, setCategory] = useState(model.filter || 'All');
  const [level, setLevel] = useState(ANY_LEVEL);
  const [activeId, setActiveId] = useState(null);
  const [tab, setTab] = useState('overview');
  const [playingId, setPlayingId] = useState(null);
  const [note, setNote] = useState('');
  const [work, setWork] = useState('');
  const [answers, setAnswers] = useState({});
  const [menu, setMenu] = useState(false);
  const [newsletter, setNewsletter] = useState('');
  const [applying, setApplying] = useState(false);
  const [application, setApplication] = useState({ name: '', email: '', goal: '' });
  useEffect(() => {
    setActiveId(null);setMenu(false);setApplying(false);
    setQuery(model.search || '');setCategory(model.filter || 'All');setLevel(ANY_LEVEL);
    if(!embedded) window.scrollTo?.(0,0);
  }, [project?.id,embedded]);

  const sections = Array.isArray(cfg.sections) ? cfg.sections : [];
  const settings = cfg.sectionSettings || {};
  const active = model.courses.find(c => c.id === activeId) || null;
  const enrollment = model.enrollments.find(item=>item.courseId===active?.id);
  const progress = active ? courseProgress(active, enrollment) : 0;
  const published = model.courses.filter(course=>course.published);
  const topics = [...new Set(published.map(course=>course.category))].filter(topic=>topic!=='All');
  const categories = ['All',...topics];
  const levels = [ANY_LEVEL,...new Set(published.map(course=>course.level))];
  const selectedCategory = categories.includes(category) ? category : 'All';
  const selectedLevel = levels.includes(level) ? level : ANY_LEVEL;
  const hasFilters = Boolean(query.trim() || selectedCategory!=='All' || selectedLevel!==ANY_LEVEL);
  const brand = cfg.brand || project?.clientBrand || 'Northstar Academy';
  const portal = dashboardPath('student',project?.id,previewRoute);

  const courses = published.filter(course => {
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || `${course.name} ${course.category} ${course.teacher} ${course.description}`.toLowerCase().includes(q);
    const matchesCategory = selectedCategory === 'All' || course.category === selectedCategory;
    const matchesLevel = selectedLevel === ANY_LEVEL || course.level === selectedLevel;
    return matchesQuery && matchesCategory && matchesLevel;
  });

  const update = (mutator, label) => onUpdateData?.(mutator, label);
  const notify = (message, type = 'success') => onToast?.(message, type);

  const openCourse = (course,nextTab='overview')=>{
    const record = model.enrollments.find(item=>item.courseId===course.id);
    const nextLesson = record && course.lessons.find(lesson=>!record.completedLessons.includes(lesson.id));
    setActiveId(course.id);setTab(nextTab);setPlayingId(nextLesson?.id || null);
    setNote('');setWork('');setAnswers({});
  };

  const enroll = course => {
    const exists = model.enrollments.some(e => e.courseId === course.id);
    if (!exists) {
      const record = {id:uid('enroll'),courseId:course.id,learner:'Demo learner',enrolledAt:new Date().toISOString(),completedLessons:[]};
      update(d=>(d.enrollments||[]).some(e=>e.courseId===course.id)?d:{...d,enrollments:[record,...(d.enrollments||[])]},`Enrolled in ${course.name}`);
      notify('Enrolled. Your course is available in the student portal.');
    }
    openCourse(course,'lessons');
  };

  const toggleLesson = (course, lesson) => {
    if (!model.enrollments.some(e => e.courseId === course.id)) return notify('Enrol in this course first.', 'error');
    update(d => ({ ...d, enrollments: (d.enrollments || []).map(e => {
      if (e.courseId !== course.id) return e;
      const done = e.completedLessons || [];
      return { ...e, completedLessons: done.includes(lesson.id) ? done.filter(id => id !== lesson.id) : [...done, lesson.id] };
    }) }), `${lesson.title} progress updated`);
  };

  const saveNote = (course, lessonId) => {
    if (!note.trim()) return notify('Write a note before saving.', 'error');
    update(d => ({ ...d, notes: [{ id: uid('note'), courseId: course.id, lessonId, text: note.trim(), createdAt: new Date().toISOString(), author: 'Demo learner' }, ...(d.notes || [])] }), 'Learning note saved');
    setNote(''); notify('Note saved to your notebook.');
  };

  const submitAssignment = (course, assignment) => {
    if (!work.trim()) return notify('Add your work before submitting.', 'error');
    update(d => ({ ...d, assignments: [{ id: uid('assignment'), courseId: course.id, assignmentId: assignment.id, text: work.trim(), status: 'Submitted', submittedAt: new Date().toISOString(), learner: 'Demo learner' }, ...(d.assignments || [])] }), 'Assignment submitted');
    setWork(''); notify('Assignment submitted for review.');
  };

  const submitTest = (course, test) => {
    const result = gradeCoachingTest(test,answers);
    if(!result) return;
    update(d => ({ ...d, tests: [{ id: uid('result'), courseId: course.id, testId: test.id, ...result, completedAt: new Date().toISOString(), learner: 'Demo learner' }, ...(d.tests || [])] }), 'Course test result saved');
    setAnswers({});notify(`Test submitted. Your score is ${result.score}%.`);
  };

  const submitApplication = () => {
    const name = application.name.trim();
    const email = application.email.trim();
    if (!name || !email.includes('@')) return notify('Add your name and a valid email.', 'error');
    update(d => ({ ...d, admissions: [{ id: uid('apply'), name, email, goal:application.goal.trim(), date: new Date().toISOString(), status: 'New' }, ...(d.admissions || [])] }), 'Cohort application received');
    setApplying(false); setApplication({ name: '', email: '', goal: '' });
    notify('Your application was saved.');
  };

  const goSection = id => {
    setMenu(false);
    rootRef.current?.querySelector(`#${id}`)?.scrollIntoView?.({block:'start'});
  };
  const navigation = [['featured','courses','Courses'],['learning-path','path','How it works'],['instructors','instructors','Mentors'],['testimonials','testimonials','Learner stories']].filter(([section])=>sections.includes(section));

  return <div ref={rootRef} className={`coach-site${dark?' coach-dark':''}${embedded?' coach-embedded':''}`}>
    <header className="ca-header">
      <button className="ca-logo" onClick={() => goSection('home')} aria-label="Back to top">
        {cfg.logo ? <img className="ca-logo-mark" src={cfg.logo} alt="" style={{objectPosition:objectPosition(cfg.logoPosition)}}/> : <span className="ca-logo-mark"><GraduationCap size={21}/></span>}
        <b>{brand}</b>
      </button>
      <nav id="coaching-navigation" className={menu ? 'open' : ''} aria-label="Primary">
        {navigation.map(([,id,label])=><button key={id} onClick={()=>goSection(id)}>{label}</button>)}
      </nav>
      <div className="ca-header-actions">
        <button className="ca-icon-btn" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>setDark?.(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
        <Link className="ca-header-cta" to={portal} aria-label="Student portal"><LayoutDashboard size={17}/><span>Student portal</span></Link>
        <button className="ca-icon-btn ca-menu-btn" aria-label={menu?'Close menu':'Open menu'} aria-expanded={menu} aria-controls="coaching-navigation" onClick={()=>setMenu(!menu)}>{menu?<X size={18}/>:<Menu size={18}/>}</button>
      </div>
    </header>

    <main id="home" className="ca-main">
    {sections.map(id => {
      const s = settings[id] || {};
      switch (id) {
        case 'hero': return <HeroSection key={id} cfg={cfg} isDemo={project?.id===COACHING_DEMO_ID} onExplore={()=>goSection('courses')} onApply={()=>setApplying(true)}/>;
        case 'trust': return <TrustSection key={id} courses={published} />;
        case 'learning-path': return <PathSection key={id} s={s} />;
        case 'featured': return <CatalogSection key={id} s={s} courses={courses} categories={categories} levels={levels} query={query} setQuery={setQuery} category={selectedCategory} setCategory={setCategory} level={selectedLevel} setLevel={setLevel} hasFilters={hasFilters} clearFilters={()=>{setQuery('');setCategory('All');setLevel(ANY_LEVEL)}} openCourse={openCourse} enroll={enroll} model={model}/>;
        case 'story': return <StorySection key={id} cfg={cfg} s={s} onApply={() => goSection('admissions')} />;
        case 'instructors': return <InstructorSection key={id} s={s} courses={published} onBrowse={mentor=>{
          setQuery(mentor);setCategory('All');setLevel(ANY_LEVEL);goSection('courses');
        }}/>;
        case 'progress-showcase': return <ProgressSection key={id} s={s} model={model} />;
        case 'testimonials': return <QuoteSection key={id} s={s} />;
        case 'admissions': return <AdmissionsSection key={id} s={s} onApply={() => setApplying(true)} onCourses={() => goSection('courses')} />;
        case 'faq': return <FaqSection key={id} s={s} email={cfg.footerEmail}/>;
        case 'newsletter': return <NewsletterSection key={id} s={s} email={newsletter} setEmail={setNewsletter} onSubmit={() => {
          if (!newsletter.includes('@')) return notify('Enter a valid email address.', 'error');
          update(d => ({ ...d, newsletter: [...(d.newsletter || []), { id: uid('news'), email: newsletter.trim(), date: new Date().toISOString() }] }), 'Newsletter signup');
          setNewsletter(''); notify('You are on the list.');
        }} />;
        default: return null;
      }
    })}
    </main>

    <footer className="ca-footer">
      <div className="ca-footer-top">
        <div className="ca-footer-brand">
          <span className="ca-logo-mark"><GraduationCap size={18} /></span>
          <b>{brand}</b>
          <p>{cfg.footerNote || 'An independent academy for people who want to make things, explain things and lead things.'}</p>
        </div>
        <div className="ca-footer-col"><h4>Explore</h4><button onClick={() => goSection('courses')}>All courses</button><button onClick={() => goSection('path')}>Our method</button><button onClick={() => goSection('instructors')}>Faculty</button><button onClick={() => goSection('testimonials')}>Learner stories</button></div>
        <div className="ca-footer-col"><h4>Portals</h4><Link to={dashboardPath('student', project?.id, previewRoute)}>Student portal</Link><Link to={dashboardPath('teacher', project?.id, previewRoute)}>Teacher portal</Link><Link to={dashboardPath('admin', project?.id, previewRoute)}>Owner / Admin portal</Link></div>
        <div className="ca-footer-col"><h4>Admissions</h4><button onClick={() => goSection('admissions')}>Apply to a cohort</button><button onClick={() => goSection('faq')}>FAQ</button><a href={`mailto:${cfg.footerEmail || 'hello@northstar.academy'}`}><Mail size={12} /> {cfg.footerEmail || 'hello@northstar.academy'}</a></div>
      </div>
      <div className="ca-footer-bottom"><span>© {new Date().getFullYear()} {brand}</span>{cfg.developedByCredit && <span>Developed by Longitapp</span>}</div>
    </footer>

    {active && <CourseModal key={active.id}
      course={active} enrollment={enrollment} progress={progress} model={model} tab={tab} setTab={setTab}
      playingId={playingId} setPlayingId={setPlayingId} note={note} setNote={setNote}
      work={work} setWork={setWork} answers={answers} setAnswers={setAnswers}
      onClose={() => setActiveId(null)} onEnroll={() => enroll(active)} onToggleLesson={toggleLesson}
      onSaveNote={saveNote} onSubmitAssignment={submitAssignment} onSubmitTest={submitTest}
    />}
    {applying && <ApplicationModal value={application} setValue={setApplication} onClose={() => setApplying(false)} onSubmit={submitApplication} />}
  </div>;
}

/* ── Public sections ────────────────────────────────────────────────────── */

function HeroSection({ cfg, isDemo, onExplore, onApply }) {
  const [slide,setSlide] = useState(0);
  const slides = Array.isArray(cfg.heroSlides) ? cfg.heroSlides : [];
  const active = Math.min(slide,Math.max(0,slides.length-1));
  const current = slides[active];
  const headline = current?.headline || cfg.headline;
  const image = current?.image || cfg.heroImage || WORKSHOP_IMAGE;
  const position = current?.image ? current.position : cfg.heroPosition;
  return <section className="ca-hero" aria-labelledby="coaching-headline">
    <div className="ca-hero-inner">
      <div className="ca-hero-copy">
        <span className="ca-hero-topic"><Sparkles size={15}/>{isDemo?'Mentor-led courses':cfg.headerNote}</span>
        <h1 id="coaching-headline" aria-live="polite">{isDemo&&headline==='Build skills you can put to work.' ? <>Build skills you<br className="ca-title-break"/> can <em>put to work.</em></> : headline}</h1>
        <p>{current?.subhead || cfg.subhead}</p>
        <div className="ca-hero-actions">
          <button className="ca-btn ca-btn-gold" onClick={onExplore}>{cfg.cta || 'Browse courses'}</button>
          <button className="ca-btn ca-btn-outline" onClick={onApply}>Apply for a cohort</button>
        </div>
      </div>
      <figure className="ca-hero-visual">
        <img src={image} alt={image===WORKSHOP_IMAGE?'Mentor and learners reviewing a project together':''}
          fetchpriority="high" style={{objectPosition:objectPosition(position),transform:imageTransform(position)}}/>
        {slides.length>1&&cfg.sectionSettings?.hero?.showPagination!==false&&<div className="ca-hero-carousel" role="group" aria-label="Course slides">
          <button aria-label="Previous slide" onClick={()=>setSlide((active+slides.length-1)%slides.length)}><ChevronLeft size={18}/></button>
          <span>{active+1} / {slides.length}</span>
          <button aria-label="Next slide" onClick={()=>setSlide((active+1)%slides.length)}><ChevronRight size={18}/></button>
        </div>}
      </figure>
    </div>
  </section>;
}

function TrustSection({ courses }) {
  const stats = [
    {value:courses.length,label:'Published courses',icon:BookOpen},
    {value:new Set(courses.map(course=>course.teacher)).size,label:'Course mentors',icon:Users},
    {value:courses.reduce((sum,course)=>sum+course.lessons.length,0),label:'Lessons to explore',icon:Video}
  ];
  return <section className="ca-stats" aria-label="Academy at a glance">
    <div className="ca-stats-grid">{stats.map(({value,label,icon:Icon})=><article key={label}>
      <span><Icon size={21}/></span><div><b>{value}</b><small>{label}</small></div>
    </article>)}</div>
  </section>;
}

function PathSection({ s }) {
  const steps = [
    { n: '01', title: s.one || 'Learn', text: 'Short, focused lessons with a mentor who explains the why, not just the how.', icon: BookOpen },
    { n: '02', title: s.two || 'Practise', text: 'Apply each idea to a real brief, then get feedback that tells you what to change.', icon: ClipboardCheck },
    { n: '03', title: s.three || 'Prove', text: 'Submit work, pass checks and carry a verified result into your next opportunity.', icon: Award }
  ];
  return <section className="ca-method" id="path">
    <div className="ca-section-head"><h2>{s.title || 'How learning works'}</h2></div>
    <div className="ca-method-grid">{steps.map(step=><article key={step.n}>
      <span className="ca-method-icon"><step.icon size={22} /></span>
      <h3>{step.title}</h3><p>{step.text}</p>
    </article>)}</div>
  </section>;
}

function CatalogSection({s,courses,categories,levels,query,setQuery,category,setCategory,level,setLevel,hasFilters,clearFilters,openCourse,enroll,model}) {
  return <section className="ca-catalog" id="courses">
    <div className="ca-section-head ca-catalog-head">
      <h2>{s.title==='A FEW GOOD THINGS'?'Explore courses':s.title || 'Explore courses'}</h2>
      <p>Search by subject, skill level or mentor. Open any course to see what you’ll learn.</p>
    </div>
    <div className="ca-filter-bar">
      <label className="ca-search"><Search size={18}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search courses, mentors or topics" aria-label="Search courses"/></label>
      <label className="ca-filter-select"><span>Topic</span><select value={category} onChange={event=>setCategory(event.target.value)} aria-label="Filter by category">{categories.map(item=><option key={item} value={item}>{item==='All'?'All topics':item}</option>)}</select><ChevronDown size={15}/></label>
      <label className="ca-filter-select"><span>Level</span><select value={level} onChange={event=>setLevel(event.target.value)} aria-label="Filter by level">{levels.map(item=><option key={item}>{item}</option>)}</select><ChevronDown size={15}/></label>
    </div>
    <div className="ca-filter-results"><span aria-live="polite">{courses.length} {courses.length===1?'course':'courses'}</span>{hasFilters&&<button className="ca-text-link" onClick={clearFilters}>Clear filters</button>}</div>
    {!courses.length ? <div className="ca-empty"><BookOpen size={25}/><b>{hasFilters?'No courses match those filters.':'No courses are published yet.'}</b>{hasFilters&&<p>Try a different subject or level.</p>}</div> :
      <div className="ca-course-grid">{courses.map(course=>{
        const enrollment = model.enrollments.find(item=>item.courseId===course.id);
        const progress = courseProgress(course,enrollment);
        return <article className="ca-course-card" key={course.id}>
          <button className="ca-course-media" aria-label={`Open ${course.name}`} onClick={()=>openCourse(course)}>
            {course.image ? <img src={course.image} alt="" loading="lazy"/> : <GraduationCap size={44}/>}
            <span className="ca-course-category">{course.category}</span>
          </button>
          <div className="ca-course-body">
            <div className="ca-course-meta"><span><Clock3 size={14}/>{course.duration}</span><span>{course.level}</span></div>
            <h3>{course.name}</h3><p>{course.description}</p>
            <div className="ca-course-mentor"><span className="ca-avatar-sm">{course.teacher.split(' ').filter(Boolean).slice(0,2).map(word=>word[0]).join('')}</span><span>{course.teacher}</span><span className="ca-course-rating"><Star size={14}/> {course.rating}</span></div>
            {enrollment&&<div className="ca-course-progress"><progress max="100" value={progress} aria-label={`${course.name} progress`}/><small>{progress}% complete</small></div>}
            <div className="ca-course-foot">
              <strong>{course.price}</strong>
              {enrollment
                ? <button className="ca-card-cta" aria-label={`Continue ${course.name}`} onClick={()=>enroll(course)}>Continue learning</button>
                : <button className="ca-card-cta" aria-label={`Enrol in ${course.name}`} onClick={()=>enroll(course)}>Enrol now</button>}
            </div>
          </div>
        </article>;
      })}</div>}
  </section>;
}

function StorySection({ cfg, s, onApply }) {
  return <section className="ca-story" id="story">
    <div className="ca-story-visual">
      <img src={img('photo-1516321318423-f06f85e504b3', 900)} alt="A mentor working through a lesson" />
    </div>
    <div className="ca-story-copy" data-reveal>
      <div className="ca-eyebrow"><i />WHY THIS ACADEMY</div>
      <h2>{s.title || 'Learning that leaves you able to do the work.'}</h2>
      <p>{s.body || cfg.subhead || 'We design every cohort around practice, feedback and a visible record of progress.'}</p>
      <div className="ca-check-list"><span><CheckCircle2 size={16} /> Project-first curriculum</span><span><CheckCircle2 size={16} /> Mentors who work in the field</span><span><CheckCircle2 size={16} /> Evidence you can share</span></div>
      <button className="ca-text-link" onClick={onApply}>See how admissions work <ArrowRight size={15} /></button>
    </div>
  </section>;
}

function InstructorSection({s,courses,onBrowse}) {
  const mentors = [...new Set(courses.map(course=>course.teacher))];
  return <section className="ca-faculty" id="instructors">
    <div className="ca-section-head"><h2>{s.title || 'Meet the mentors'}</h2>{s.note&&<p>{s.note}</p>}</div>
    {mentors.length ? <div className="ca-faculty-grid">{mentors.map(name=>{
      const profile = MENTORS[name];
      const taught = courses.filter(course=>course.teacher===name);
      const subjects = [...new Set(taught.map(course=>course.category))];
      return <article key={name}>
        {profile&&<div className="ca-faculty-photo"><img src={img(profile.photo,500)} alt={name} loading="lazy"/></div>}
        <div className="ca-faculty-body"><h3>{name}</h3><small>{subjects.join(' · ')}</small>{profile&&<p>{profile.bio}</p>}
          <div className="ca-faculty-foot"><span>{taught.length} {taught.length===1?'course':'courses'}</span><button className="ca-text-link" aria-label={`View courses taught by ${name}`} onClick={()=>onBrowse(name)}>View courses</button></div>
        </div>
      </article>;
    })}</div> : <p>No mentors are listed for published courses yet.</p>}
  </section>;
}

function ProgressSection({ s, model }) {
  const progress = model.enrollments.map(enrollment=>{
    const lessons = model.courses.find(course=>course.id===enrollment.courseId)?.lessons || [];
    return {total:lessons.length,completed:lessons.filter(lesson=>enrollment.completedLessons.includes(lesson.id)).length};
  });
  const totalLessons = progress.reduce((sum,item)=>sum+item.total,0);
  const completed = progress.reduce((sum,item)=>sum+item.completed,0);
  const percent = totalLessons ? Math.round(completed / totalLessons * 100) : 0;
  return <section className="ca-progress-band">
    <div className="ca-progress-copy" data-reveal><div className="ca-eyebrow"><i />VISIBLE MOMENTUM</div><h2>{s.title || 'Progress you can see'}</h2><p>{s.note || 'Every lesson, note and result stays in one place — and travels with you.'}</p><div className="ca-progress-chips"><span><CheckCircle2 size={14} /> {completed} lessons completed</span><span><ClipboardCheck size={14} /> {model.assignments.length} submissions</span><span><Trophy size={14} /> {model.tests.length} results recorded</span></div></div>
    <div className="ca-progress-visual"><div className="ca-progress-ring" style={{ '--pct': `${percent}%` }}><div><b>{percent}%</b><span>COURSE PROGRESS</span></div></div></div>
  </section>;
}

function QuoteSection({ s }) {
  return <section className="ca-stories" id="testimonials">
    <div className="ca-section-head"><div><h2>{s.title || 'Learner stories'}</h2></div>{s.quote&&<p>{`“${s.quote}” — ${s.author || 'A learner'}`}</p>}</div>
    <div className="ca-stories-grid">{TESTIMONIALS.map(t=><article key={t.name}>
      <Quote size={26} className="ca-quote-icon" />
      <p>“{t.quote}”</p>
      <div className="ca-stars">{Array.from({ length: 5 }).map((_, j) => <Star key={j} size={13} />)}</div>
      <div className="ca-person"><img src={img(t.photo,120)} alt="" loading="lazy"/><div><b>{t.name}</b><small>{t.role}</small></div></div>
    </article>)}</div>
  </section>;
}

function AdmissionsSection({ s, onApply, onCourses }) {
  const steps = [
    { n: '01', title: 'Apply', text: 'Tell us where you are headed. It takes two minutes.' },
    { n: '02', title: 'Review', text: 'The admissions team reviews your goals and updates your application status.' },
    { n: '03', title: 'Begin', text: 'Browse the course, meet your mentor and open your first lesson.' }
  ];
  return <section className="ca-admissions" id="admissions">
    <div className="ca-admissions-card" data-reveal>
      <div className="ca-admissions-copy"><h2>{s.title || 'Apply for a cohort'}</h2><p>{s.body || 'Tell us which skills you want to build and what you’d like to work on.'}</p><div className="ca-admissions-cta"><button className="ca-btn ca-btn-ink" onClick={onApply}>Apply for the cohort</button><button className="ca-text-link light" onClick={onCourses}>Browse courses first</button></div></div>
      <div className="ca-admissions-steps">{steps.map(step => <div key={step.n}><span>{step.n}</span><div><b>{step.title}</b><p>{step.text}</p></div></div>)}</div>
    </div>
  </section>;
}

function FaqSection({ s, email }) {
  const items = [
    ['Can I try a course before enrolling?', 'Yes. The public catalogue and lesson preview are fully interactive in this demo. Enrolment simply unlocks progress tracking.'],
    ['Where do my notes and results go?', 'They are saved with the project data in your Longitapp workspace and appear in the student dashboard.'],
    ['What makes the cohorts different?', 'Small groups, a named mentor, weekly feedback loops and a portfolio project you can show to employers.'],
    ['Who can see teacher and admin portals?', 'In Supabase mode they are gated by project roles. In local demo mode they are clearly labelled previews.']
  ];
  const [open, setOpen] = useState(0);
  return <section className="ca-faq" id="faq">
    <div className="ca-faq-intro"><h2>{s.title || 'Questions, answered.'}</h2>{email&&<a href={`mailto:${email}`}>{email}</a>}</div>
    <div className="ca-faq-list">{items.map(([q, a], i) => <div className={`ca-faq-item ${open === i ? 'open' : ''}`} key={q}><button aria-expanded={open===i} onClick={() => setOpen(open === i ? -1 : i)}><b>{q}</b><span><ChevronDown size={16} /></span></button>{open === i && <p>{a}</p>}</div>)}</div>
  </section>;
}

function NewsletterSection({ s, email, setEmail, onSubmit }) {
  return <section className="ca-newsletter">
    <div data-reveal><div className="ca-eyebrow"><i />STAY IN THE LOOP</div><h2>{s.title || 'Get the next cohort update.'}</h2><p>One thoughtful email a month. New cohorts, free workshops and mentor notes.</p></div>
    <form className="ca-newsletter-form" onSubmit={e => { e.preventDefault(); onSubmit(); }}><input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email address" /><button type="submit">{s.button || 'Join the list'}</button></form>
  </section>;
}

/* ── Dialogs ────────────────────────────────────────────────────────────── */

function LearningDialog({label,closeLabel,onClose,compact=false,children}) {
  const dialog = useRef(null);
  const closeButton = useRef(null);
  useEffect(()=>{
    const previous = document.activeElement;
    closeButton.current?.focus();
    return ()=>{ if(previous?.isConnected) previous.focus(); };
  },[]);

  const onKeyDown = event=>{
    if(event.key==='Escape'){
      event.stopPropagation();
      onClose();
    }
    if(event.key!=='Tab') return;
    const focusable = [...dialog.current.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], video[controls]')];
    const first = focusable[0];
    const last = focusable.at(-1);
    const next = event.shiftKey && document.activeElement===first ? last : !event.shiftKey && document.activeElement===last ? first : null;
    if(next){event.preventDefault();next.focus();}
  };

  return <div className="ca-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
    <div ref={dialog} className={`ca-modal${compact?' ca-application':''}`} role="dialog" aria-modal="true" aria-label={label} onKeyDown={onKeyDown}>
      <button ref={closeButton} className="ca-icon-btn ca-modal-close" onClick={onClose} title={closeLabel} aria-label={closeLabel}><X size={20}/></button>
      {children}
    </div>
  </div>;
}

function ApplicationModal({value,setValue,onClose,onSubmit}) {
  const set = (key,val)=>setValue(previous=>({...previous,[key]:val}));
  return <LearningDialog compact label="Cohort application" closeLabel="Close application" onClose={onClose}>
    <h2>Apply for a cohort</h2>
    <p>Share your contact details and learning goal with the admissions team.</p>
    <form className="ca-application-form" onSubmit={event=>{event.preventDefault();onSubmit()}}>
      <label>Full name<input required autoComplete="name" value={value.name} onChange={event=>set('name',event.target.value)}/></label>
      <label>Email address<input required type="email" autoComplete="email" value={value.email} onChange={event=>set('email',event.target.value)}/></label>
      <label>What do you want to learn?<textarea rows="3" value={value.goal} onChange={event=>set('goal',event.target.value)} placeholder="A short description of your goal"/></label>
      <button className="ca-btn ca-btn-gold" type="submit">Submit application</button>
    </form>
  </LearningDialog>;
}

function CourseModal({course,enrollment,progress,model,tab,setTab,playingId,setPlayingId,note,setNote,work,setWork,answers,setAnswers,onClose,onEnroll,onToggleLesson,onSaveNote,onSubmitAssignment,onSubmitTest}) {
  const lesson = course.lessons.find(item=>item.id===playingId) || course.lessons[0];
  const notes = model.notes.filter(item=>item.courseId===course.id && item.lessonId===lesson?.id);
  const [assignmentId,setAssignmentId] = useState(course.assignments[0]?.id || '');
  const assignment = course.assignments.find(item=>item.id===assignmentId) || course.assignments[0];
  const submissions = model.assignments.filter(item=>item.courseId===course.id && item.assignmentId===assignment?.id);
  const [testId,setTestId] = useState(course.tests[0]?.id || '');
  const test = course.tests.find(item=>item.id===testId) || course.tests[0];
  const results = model.tests.filter(item=>item.courseId===course.id && item.testId===test?.id);
  const allAnswered = test?.questions.every(question=>Number.isInteger(answers[question.id]));
  const lessonDone = enrollment?.completedLessons.includes(lesson?.id);
  const selectLesson = id=>{setPlayingId(id);setNote('')};
  const needsEnrollment = !enrollment && ['notes','assignments','tests'].includes(tab);

  return <LearningDialog label={course.name} closeLabel="Close course" onClose={onClose}>
    <div className="ca-modal-hero">
      <div><span>{course.category} · {course.level}</span><h2>{course.name}</h2><p>{course.teacher} · {course.duration} · {course.lessons.length} lessons</p></div>
      {course.image&&<img src={course.image} alt=""/>}
    </div>
    {enrollment&&<div className="ca-modal-progress"><progress aria-label="Course progress" max="100" value={progress}/><span>{progress}% complete</span></div>}
    <nav className="ca-modal-tabs" aria-label="Course sections">
      {TABS.map(item=><button key={item.id} aria-current={tab===item.id?'page':undefined} className={tab===item.id?'on':''} onClick={()=>setTab(item.id)}>{item.label}</button>)}
    </nav>
    <div className="ca-modal-body">
      {needsEnrollment ? <div className="ca-empty"><ShieldCheck size={24}/><b>Enrol to use this part of the course.</b><button className="ca-btn ca-btn-gold" onClick={onEnroll}>Enrol in this course</button></div> : <>
      {tab==='overview'&&<div className="ca-overview">
        <p>{course.description}</p>
        {!!course.outcomes.length&&<><h3>What you’ll learn</h3><ul>{course.outcomes.map(outcome=><li key={outcome}><Check size={16}/>{outcome}</li>)}</ul></>}
        <div className="ca-facts"><span><Users size={16}/> {course.teacher}</span><span><Clock3 size={16}/> {course.duration}</span><span><Star size={16}/> {course.rating}</span></div>
        <div className="ca-hero-actions">
          {enrollment ? <button className="ca-btn ca-btn-gold" onClick={()=>setTab('lessons')}>Continue learning</button> : <><button className="ca-btn ca-btn-gold" onClick={onEnroll}>Enrol in this course</button><button className="ca-btn ca-btn-outline" onClick={()=>setTab('lessons')}>Preview lessons</button></>}
        </div>
      </div>}
      {tab==='lessons'&&(lesson ? <div className="ca-lessons">
        <aside aria-label="Lessons">{course.lessons.map(item=>{
          const done = enrollment?.completedLessons.includes(item.id);
          return <button key={item.id} className={item.id===lesson.id?'on':''} aria-current={item.id===lesson.id?'step':undefined} onClick={()=>selectLesson(item.id)}><span className={done?'done':''}>{done?<Check size={15}/>:<BookOpen size={15}/>}</span><span><b>{item.title}</b><small>{item.duration}</small></span></button>;
        })}</aside>
        <div className="ca-player-wrap">
          <h3>{lesson.title}</h3>
          {lesson.videoUrl&&<video key={lesson.id} src={lesson.videoUrl} controls preload="metadata" poster={course.image || undefined}/>}
          {lesson.videoUrl?.endsWith('/flower.mp4')&&<small className="ca-hint">Sample video player</small>}
          {lesson.description&&<p>{lesson.description}</p>}
          {enrollment ? <button className="ca-btn ca-btn-outline" onClick={()=>onToggleLesson(course,lesson)}>{lessonDone?'Mark as not complete':'Mark lesson complete'}</button> : <button className="ca-btn ca-btn-gold" onClick={onEnroll}>Enrol to track progress</button>}
        </div>
      </div> : <div className="ca-empty"><BookOpen size={23}/><b>No lessons have been added yet.</b></div>)}
      {tab==='notes'&&<div className="ca-panel">
        {lesson ? <>
          <label className="ca-panel-field">Lesson<select value={lesson.id} onChange={event=>selectLesson(event.target.value)}>{course.lessons.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <label className="ca-panel-field">Learning note<textarea rows="4" value={note} onChange={event=>setNote(event.target.value)} placeholder="Capture an idea, question or next step"/></label>
          <button className="ca-btn ca-btn-gold" disabled={!note.trim()} onClick={()=>onSaveNote(course,lesson.id)}>Save note</button>
          {notes.length ? notes.map(item=><article className="ca-note" key={item.id}><small>{formatDate(item.createdAt)}</small><p>{item.text}</p></article>) : <div className="ca-empty small">No notes for this lesson yet.</div>}
        </> : <div className="ca-empty small">Add a lesson before writing notes.</div>}
      </div>}
      {tab==='assignments'&&<div className="ca-panel">
        {assignment ? <>
          <label className="ca-panel-field">Assignment<select value={assignment.id} onChange={event=>{setAssignmentId(event.target.value);setWork('')}}>{course.assignments.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          <p>{assignment.brief}</p>{assignment.due&&<small className="ca-hint">Due {assignment.due}</small>}
          <label className="ca-panel-field">Your work<textarea rows="4" value={work} onChange={event=>setWork(event.target.value)} placeholder="Paste your work or a short summary"/></label>
          <button className="ca-btn ca-btn-gold" disabled={!work.trim()} onClick={()=>onSubmitAssignment(course,assignment)}>Submit assignment</button>
          {submissions.map(item=><article className="ca-note" key={item.id}><b>{item.status}{item.grade!=null?` · ${item.grade}%`:''}</b><p>{item.text}</p><small>{formatDate(item.submittedAt)}</small></article>)}
        </> : <div className="ca-empty small">No assignments in this course yet.</div>}
      </div>}
      {tab==='tests'&&<div className="ca-panel">
        {test ? <>
          <label className="ca-panel-field">Test<select value={test.id} onChange={event=>{setTestId(event.target.value);setAnswers({})}}>{course.tests.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
          {test.questions.map((question,index)=><fieldset className="ca-question" key={question.id}><legend>{index+1}. {question.prompt}</legend>{question.options.map((option,position)=><label key={position}><input type="radio" name={`q-${question.id}`} checked={answers[question.id]===position} onChange={()=>setAnswers(current=>({...current,[question.id]:position}))}/>{option}</label>)}</fieldset>)}
          <button className="ca-btn ca-btn-gold" disabled={!allAnswered} onClick={()=>onSubmitTest(course,test)}>Submit test</button>
          {results.map(result=><article className="ca-note" key={result.id}><b>{result.score}%</b><p>Completed {formatDate(result.completedAt)}</p></article>)}
        </> : <div className="ca-empty small">No tests in this course yet.</div>}
      </div>}
      </>}
    </div>
  </LearningDialog>;
}
