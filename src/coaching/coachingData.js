// Coaching & E-learning data contracts. All records stay in the project's
// existing `data` JSON so the workspace store, history and undo/redo continue
// to work. No new authentication mechanism is introduced here.

import { DEFAULT_CONFIG, clone, mergeConfig, uid } from '../data.js';

export const COACHING_ROLES = {
  student:{id:'student',label:'Student',icon:'GraduationCap',description:'Learn, enrol, take notes and track results.'},
  teacher:{id:'teacher',label:'Teacher',icon:'Presentation',description:'Build courses, review work and publish results.'},
  admin:{id:'admin',label:'Owner / Admin',icon:'ShieldCheck',description:'Oversight, publishing and catalogue controls.'}
};

// coaching role -> existing Supabase project role contract from Stage 2.
// platform_admin continues to bypass all gates in ProtectedRoute.
export const COACHING_ROLE_PROJECT_ROLES = {
  student:['client','viewer'],
  teacher:['editor'],
  admin:['owner']
};

export const COACHING_PERMISSIONS = {
  student:['discover','enrol','lessons','notes','assignments','tests','progress'],
  teacher:['discover','lessons','notes','assignments','tests','progress','create-course','edit-course','publish-course','grade','results','announcements'],
  admin:['discover','progress','results','publish-course','manage-catalog','manage-admissions','announcements','role-overview']
};

export function can(role,permission){
  return Boolean(COACHING_PERMISSIONS[role]?.includes(permission));
}

// The canonical section list for the current Coaching & E-learning template.
export const COACHING_LATEST_SECTIONS = ['hero','trust','learning-path','featured','instructors','progress-showcase','testimonials','admissions','faq','newsletter'];

function uniqueSections(sections){
  const seen = new Set();
  return (Array.isArray(sections) ? sections : []).filter(id=>{
    if(typeof id !== 'string' || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

// Insert missing template sections next to their canonical predecessor while
// keeping every section the client already chose (including extra ones).
function withLatestSections(sections){
  const result = uniqueSections(sections);
  COACHING_LATEST_SECTIONS.forEach((id,index)=>{
    if(result.includes(id)) return;
    const predecessor = COACHING_LATEST_SECTIONS[index-1];
    const at = predecessor ? result.indexOf(predecessor) : -1;
    result.splice(at >= 0 ? at + 1 : result.length,0,id);
  });
  return result;
}

// Derives the latest coaching config from any saved config. Pure: never
// mutates its input. Used by renderers as a safety net and by the persisted
// migration in store.js.
export function ensureCoachingConfig(raw){
  const cfg = mergeConfig(DEFAULT_CONFIG, raw || {});
  cfg.sections = withLatestSections(cfg.sections);
  cfg.sectionSettings = mergeConfig(DEFAULT_CONFIG.sectionSettings,cfg.sectionSettings || {});
  if(!cfg.navLinks.some(link=>String(link.href||'').includes('/coaching/student'))){
    cfg.navLinks = [...cfg.navLinks,{id:uid('nav'),label:'Student portal',href:'#/coaching/student'}];
  }
  cfg.headerNote = cfg.headerNote || 'LIVE COHORTS · MENTOR LED · PROJECT BASED';
  return cfg;
}

// Persisted migration: upgrades an old coaching project in place so the added
// sections and defaults are written to storage. Non-coaching projects and
// already-current projects are returned unchanged.
export function migrateCoachingProject(project){
  if(!project || project.nicheId !== 'coaching') return {project,changed:false};
  const config = ensureCoachingConfig(project.config);
  if(JSON.stringify(config) === JSON.stringify(project.config || {})) return {project,changed:false};
  return {project:{...project,config},changed:true};
}

export function migrateCoachingProjects(projects){
  let changed = false;
  const migrated = (Array.isArray(projects) ? projects : []).map(project=>{
    const result = migrateCoachingProject(project);
    if(result.changed) changed = true;
    return result.project;
  });
  return {projects:migrated,changed};
}

const asArray = value => Array.isArray(value) ? value : [];

export function normalizeLesson(lesson){
  if(typeof lesson === 'string') return {id:uid('lesson'),title:lesson,duration:'—',videoUrl:'',description:''};
  return {
    id:lesson?.id || uid('lesson'),
    title:lesson?.title || 'Untitled lesson',
    duration:lesson?.duration || '—',
    videoUrl:lesson?.videoUrl || '',
    description:lesson?.description || ''
  };
}

function normalizeTest(test){
  const questions = asArray(test?.questions).map(q=>({
    id:q.id || uid('q'),
    prompt:q.prompt || 'Choose the best answer.',
    options:asArray(q.options).length ? q.options : ['Option A','Option B','Option C'],
    answer:Number.isInteger(q.answer) ? q.answer : 0,
    explanation:q.explanation || 'Review this concept before trying again.'
  }));
  return {id:test?.id || uid('test'),title:test?.title || 'Knowledge check',questions};
}

function normalizeCourse(course){
  const raw = course || {};
  const assignments = asArray(raw.assignments).map(a=>({
    id:a.id || uid('assignment'),title:a.title || 'Assignment',brief:a.brief || '',due:a.due || ''
  }));
  const tests = asArray(raw.tests).map(normalizeTest);
  return {
    id:raw.id || uid('course'),
    name:raw.name || raw.title || 'Untitled course',
    category:raw.category || 'General',
    level:raw.level || 'All levels',
    duration:raw.duration || 'Self-paced',
    price:raw.price || 'Included',
    rating:raw.rating || 4.8,
    students:raw.students || 0,
    teacher:raw.teacher || 'Longitapp mentor',
    image:raw.image || '',
    description:raw.description || '',
    outcomes:asArray(raw.outcomes),
    lessons:asArray(raw.lessons).map(normalizeLesson),
    assignments,
    tests:tests.filter(test=>test.questions.length),
    published:raw.published !== false
  };
}

export function normalizeCoachingData(raw){
  const source = raw && typeof raw === 'object' ? clone(raw) : {};
  const courses = asArray(source.courses).map(normalizeCourse);
  return {
    ...source,
    courses,
    enrollments:asArray(source.enrollments).map(e=>({
      id:e.id || uid('enroll'),
      courseId:e.courseId,
      learner:e.learner || 'Demo learner',
      enrolledAt:e.enrolledAt || new Date().toISOString(),
      completedLessons:asArray(e.completedLessons)
    })),
    notes:asArray(source.notes).map(n=>({
      id:n.id || uid('note'),courseId:n.courseId,lessonId:n.lessonId || n.lesson || '',
      text:n.text || '',createdAt:n.createdAt || new Date().toISOString(),author:n.author || 'Demo learner'
    })),
    assignments:asArray(source.assignments).map(a=>({
      id:a.id || uid('assign'),courseId:a.courseId,assignmentId:a.assignmentId || '',
      text:a.text || '',status:a.status || 'Submitted',grade:a.grade ?? null,
      submittedAt:a.submittedAt || new Date().toISOString(),learner:a.learner || 'Demo learner'
    })),
    tests:asArray(source.tests).map(t=>({
      id:t.id || uid('result'),courseId:t.courseId,testId:t.testId || '',score:Number(t.score)||0,
      answers:t.answers || {},completedAt:t.completedAt || new Date().toISOString(),learner:t.learner || 'Demo learner'
    })),
    announcements:asArray(source.announcements),
    admissions:asArray(source.admissions),
    categories:asArray(source.categories).length ? source.categories : ['All','Design','Technology','Business','Wellness'],
    filter:source.filter || 'All',
    search:source.search || ''
  };
}

export const findCourse = (data,courseId) => normalizeCoachingData(data).courses.find(c=>c.id===courseId) || null;
export const findEnrollment = (data,courseId) => normalizeCoachingData(data).enrollments.find(e=>e.courseId===courseId) || null;

export function courseProgress(course,enrollment){
  if(!course || !enrollment || !course.lessons.length) return 0;
  const done = course.lessons.filter(l=>enrollment.completedLessons.includes(l.id)).length;
  return Math.round((done/course.lessons.length)*100);
}

export function gradeCoachingTest(test,answers){
  if(!test?.questions.length) return null;
  const response = {};
  let correct = 0;
  for(const question of test.questions){
    const selected = answers[question.id];
    if(!Number.isInteger(selected) || selected<0 || selected>=question.options.length) return null;
    response[question.id] = selected;
    if(selected===question.answer) correct++;
  }
  return {score:Math.round(correct/test.questions.length*100),answers:response};
}

export const makeCoachingLesson = (title='New lesson',duration='05:00',videoUrl='') => ({
  id:uid('lesson'),title,duration,videoUrl,description:'A focused session with a practical takeaway.'
});

export const makeCoachingAssignment = (title='New assignment',brief='',due='') => ({
  id:uid('assignment'),title,brief,due
});

export const makeCoachingQuestion = (prompt='New question',options=['Option A','Option B','Option C'],answer=0) => ({
  id:uid('q'),prompt,options,answer,explanation:'Review this concept before trying again.'
});

export function makeCoachingCourse({name,category,level,description,teacher}){
  return {
    id:uid('course'),name:name || 'New course',category:category || 'General',level:level || 'All levels',
    duration:'Self-paced',price:'Included',rating:5,students:0,teacher:teacher || 'Longitapp mentor',
    image:'',description:description || '',outcomes:[],
    lessons:[makeCoachingLesson('Welcome to the course','05:00')],
    assignments:[],tests:[normalizeTest(null)],published:false
  };
}
