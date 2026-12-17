// Longitapp demo data model. No secrets or user credentials are stored here.
import { sampleClinicDoctors, sampleHospitalDoctors } from './clinic/clinicDoctors.js';
import { DINING_BRAND, DINING_CONFIG_DEFAULTS, DINING_CONTACT, sampleDiningMenu } from './dining/diningMenu.js';
import { STAY_BRAND, STAY_CONTACT, STAY_DEFAULTS, sampleStayRooms } from './stays/stayRooms.js';
import { BEAUTY_BRAND, BEAUTY_CONTACT, BEAUTY_DEFAULTS, sampleBeautyArtists, sampleBeautyServices } from './beauty/beautyServices.js';
import { TRAINING_BRAND, TRAINING_CONTACT, TRAINING_DEFAULTS, sampleTrainingClasses } from './training/trainingSeed.js';
import { nicheHeroSlides } from './heroPresets.js';

export const CITY_CARE_BRAND = 'City Care Health';
export const CITY_CARE_RECEPTION = 'reception@citycare.example';
export const HOSPITAL_BRAND = 'Meridian Hospital';
export const healthcareBrand = id=>id==='hospital'?HOSPITAL_BRAND:CITY_CARE_BRAND;
export const isHealthcareNiche = id=>id==='clinic'||id==='hospital';
export const CLINIC_CONFIG_DEFAULTS = {
  heroSlides:[],
  sections:['hero','trust','featured','story','faq'],
  headerNote:'Outpatient & family clinic',
  subhead:'Find a doctor, explore departments and request the right visit for you.',
  footerNote:'Outpatient & family clinic'
};
const HOSPITAL_CONFIG_DEFAULTS = {
  heroSlides:[],
  sections:['hero','hospital-services','trust','featured','story','faq'],
  headerNote:'Multispecialty hospital',
  footerNote:'Outpatient departments, planned admissions and hospital visitor services.'
};

export const niches = [
  {id:'commerce',name:'E-commerce',tag:'Retail & marketplace',icon:'ShoppingBag',color:'#7657f6',desc:'A polished storefront that turns browsing into buying.',stats:['Products','Orders','Customers'],hero:'Find your next favourite thing.',sub:'Thoughtfully selected essentials, delivered with care.',cta:'Explore collection',metric:'2.4k+',metricLabel:'happy customers',products:['Everyday Carry Tote','Ceramic Studio Set','Minimal Desk Lamp'],prices:['₹1,299','₹2,450','₹3,899'],photo:'photo-1441986300917-64674bd600d8'},
  {id:'property',name:'Real Estate',tag:'Property & rentals',icon:'Building2',color:'#b47b47',desc:'A premium property experience built around trust.',stats:['Properties','Enquiries','Site visits'],hero:'Find a place to call yours.',sub:'Explore thoughtfully chosen homes in the neighbourhoods you love.',cta:'Explore properties',metric:'180+',metricLabel:'curated properties',products:['The Palm Residences','Skyline Penthouse','Garden View Villa'],prices:['₹85 Lakh','₹1.8 Cr','₹2.4 Cr'],photo:'photo-1600607687939-ce8a6c25118c'},
  {id:'hospital',name:'Hospital',tag:'Multispecialty & inpatient care',icon:'Hospital',color:'#3a6fa9',desc:'A hospital website for specialty departments, outpatient visits, admissions and visitors.',stats:['Departments','Admissions','Appointments'],hero:'Specialist care under one roof.',sub:'Explore hospital departments, book an outpatient consultation or prepare for a planned stay.',cta:'Book outpatient visit',metric:'8',metricLabel:'sample departments',products:[],photo:''},
  {id:'clinic',name:'Clinic',tag:'Outpatient & family care',icon:'Stethoscope',color:'#2e9b8b',desc:'A calm, reassuring digital front door for care.',stats:['Doctors','Appointments','Patients'],hero:'Care that puts you first.',sub:'Expert doctors, thoughtful care and appointments made simple.',cta:'Book an appointment',metric:'24/7',metricLabel:'care information',products:['General Medicine','Cardiology','Paediatrics'],prices:['Consultation','Specialist care','Child health'],photo:'photo-1629909613654-28e377c37b09'},
  {id:'restaurant',name:'Cafe & Restaurant',tag:'Food & hospitality',icon:'Utensils',color:'#df8754',desc:'A deliciously visual menu and effortless ordering.',stats:['Menu items','Orders today','Reservations'],hero:'Good food. Better moments.',sub:'Seasonal plates, familiar favourites and a table waiting for you.',cta:'View the menu',metric:'4.9/5',metricLabel:'guest experience',products:['Truffle Mushroom Toast','House Special Pasta','Pistachio Tiramisu'],prices:['₹320','₹460','₹280'],photo:'photo-1414235077428-338989a2e8c0'},
  {id:'coaching',name:'Coaching & E-learning',tag:'Education',icon:'GraduationCap',color:'#5578dc',desc:'An engaging learning space for students and teachers.',stats:['Courses','Active students','Lessons'],hero:'Learn today. Lead tomorrow.',sub:'Expert-led courses, practical lessons and a community that keeps you moving.',cta:'Explore courses',metric:'12k+',metricLabel:'learners empowered',products:['Full Stack Development','Business Foundations','UI/UX Design Masterclass'],prices:['24 lessons','18 lessons','32 lessons'],photo:'photo-1522202176988-66273c2fd55f'},
  {id:'hotel',name:'Hotel & Resort',tag:'Stays & experiences',icon:'Hotel',color:'#b18a55',desc:'A considered booking journey for memorable stays.',stats:['Room types','Reservations','Guests'],hero:'Make room for wonderful.',sub:'Slow down, settle in and discover a stay worth remembering.',cta:'Discover rooms',metric:'5-star',metricLabel:'stay experience',products:['Garden Suite','Ocean View Room','Signature Villa'],prices:['₹8,500/night','₹12,000/night','₹24,000/night'],photo:'photo-1566073771259-6a8506099945'},
  {id:'salon',name:'Salon & Beauty',tag:'Beauty & wellness',icon:'WandSparkles',color:'#c06b91',desc:'A beautiful booking experience for beauty brands.',stats:['Services','Bookings','Team'],hero:'Your moment to feel amazing.',sub:'Thoughtful treatments, talented artists and a little time just for you.',cta:'Book your visit',metric:'3k+',metricLabel:'glowing clients',products:['Signature Hair Ritual','Glow Facial','Nail Art Studio'],prices:['₹1,499','₹1,899','₹799'],photo:'photo-1560066984-138dadb4c035'},
  {id:'fitness',name:'Gym & Fitness',tag:'Fitness & training',icon:'Activity',color:'#5d9b70',desc:'Motivation, memberships and coaching in one place.',stats:['Programs','Members','Sessions'],hero:'Stronger starts right here.',sub:'Personal coaching and a community that makes showing up count.',cta:'Find your program',metric:'850+',metricLabel:'stronger members',products:['Strength Foundations','Personal Training','Mobility & Recovery'],prices:['8 weeks','1:1 sessions','Monthly plan'],photo:'photo-1534438327276-14e5300c3a48'}
];

export const SECTION_LIBRARY = [
  {id:'training-timetable',name:'Training timetable',description:'Next seven days of bookable classes, with coach and capacity information.',niches:['fitness']},
  {id:'training-memberships',name:'Gym memberships',description:'Membership plans and demo signup.',niches:['fitness']},
  {id:'hospital-services',name:'Hospital services',description:'Outpatient visits, admissions, diagnostics and ward information.',niches:['hospital']},
  {id:'hero',name:'Hero banner',description:'Full-width headline, image slider and primary action.'},
  {id:'trust',name:'Trust indicators',description:'Four metric tiles beneath the hero.'},
  {id:'featured',name:'Featured collection',description:'Searchable, filterable product/service cards.'},
  {id:'story',name:'Brand story',description:'Split image and narrative section.'},
  {id:'testimonials',name:'Client testimonials',description:'Learner stories with photos, roles and ratings.'},
  {id:'faq',name:'Frequently asked questions',description:'Accordion-style questions.'},
  {id:'newsletter',name:'Newsletter signup',description:'Email capture with validation and demo confirmation.'},
  {id:'learning-path',name:'Learning path',description:'Coaching-only three-step journey strip.',niches:['coaching']},
  {id:'instructors',name:'Instructor spotlight',description:'Coaching-only faculty profiles with photos and expertise.',niches:['coaching']},
  {id:'progress-showcase',name:'Progress showcase',description:'Coaching-only completion and outcome visual.',niches:['coaching']},
  {id:'admissions',name:'Admissions',description:'Coaching-only cohort admissions and application section.',niches:['coaching']},
  {id:'ec-promos',name:'Promotional banners',description:'E-commerce-only paired editorial campaign banners.',niches:['commerce']},
  {id:'ec-categories',name:'Shop by category',description:'E-commerce-only visual category navigation.',niches:['commerce']},
  {id:'ec-trending',name:'Trending products',description:'E-commerce-only popularity-led product shelf.',niches:['commerce']},
  {id:'ec-new',name:'New arrivals',description:'E-commerce-only latest collection shelf.',niches:['commerce']},
  {id:'ec-bestsellers',name:'Best sellers',description:'E-commerce-only top-rated product shelf.',niches:['commerce']},
  {id:'ec-sellers',name:'Featured seller stores',description:'E-commerce-only independent seller spotlight.',niches:['commerce']},
  {id:'ec-testimonials',name:'Customer testimonials',description:'E-commerce-only verified buyer stories.',niches:['commerce']}
];

export const SECTION_ICONS = {
  hero:'ImageIcon',
  trust:'ShieldCheck',
  featured:'ShoppingBag',
  story:'BookOpen',
  testimonials:'MessageSquare',
  faq:'CircleHelp',
  newsletter:'Mail',
  'learning-path':'GraduationCap',
  instructors:'Users',
  'progress-showcase':'Activity',
  admissions:'CalendarDays',
  'ec-promos':'ImageIcon','ec-categories':'LayoutGrid','ec-trending':'ShoppingBag',
  'ec-new':'Sparkles','ec-bestsellers':'Star','ec-sellers':'Users','ec-testimonials':'MessageSquare'
};

export const PROJECT_STATUSES = [
  {id:'draft',label:'Draft',color:'#8b90a0'},
  {id:'preview',label:'Preview',color:'#7657f6'},
  {id:'published',label:'Published',color:'#2e9b8b'}
];

export const FONT_OPTIONS = [
  {id:'DM Sans',label:'DM Sans'},
  {id:'Manrope',label:'Manrope'},
  {id:'Georgia',label:'Georgia'},
  {id:'Arial',label:'Arial'},
  {id:'Inter',label:'Inter'}
];

export function mergeConfig(base,override){
  const result = clone(base);
  if(!override || typeof override !== 'object') return result;
  Object.entries(override).forEach(([key,value])=>{
    const current = result[key];
    if(value && typeof value === 'object' && !Array.isArray(value) && current && typeof current === 'object' && !Array.isArray(current)) result[key] = mergeConfig(current,value);
    else result[key] = value;
  });
  return result;
}

export const uid = (prefix='id') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;
export const now = () => new Date().toISOString();
export const getNiche = id => niches.find(n => n.id === id) || niches[0];
export const img = (id, w=1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=82`;
export const clone = value => {
  try { return structuredClone(value); } catch { return JSON.parse(JSON.stringify(value)); }
};
export const formatDate = value => {
  try { return new Date(value).toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'}); }
  catch { return '—'; }
};

export const DEFAULT_CONFIG = {
  brand:'Atelier & Co.',
  headline:'Find your next favourite thing.',
  subhead:'Thoughtfully selected essentials, delivered with care.',
  cta:'Explore collection',
  ctaUrl:'#explore',
  secondaryCta:'',
  secondaryCtaUrl:'',
  accent:'#7657f6',
  logo:'',
  logoPosition:{x:50,y:50,scale:100},
  heroImage:'',
  heroPosition:{x:50,y:50,scale:100},
  heroSlides:[],
  sections:['hero','trust','featured','story','newsletter'],
  navLinks:[
    {id:'nav-home',label:'Home',href:'#home'},
    {id:'nav-explore',label:'Explore',href:'#explore'},
    {id:'nav-story',label:'Our story',href:'#story'},
    {id:'nav-contact',label:'Contact',href:'#contact'}
  ],
  headerNote:'A MORE THOUGHTFUL WAY TO DISCOVER',
  footerNote:'Thoughtful experiences, made around you.\nWe would love to hear from you.',
  footerEmail:'hello@example.com',
  footerSocialLabel:'Instagram',
  footerSocialUrl:'https://instagram.com',
  developedByCredit:false,
  typography:{bodyFont:'DM Sans',headingFont:'Manrope',bodySize:14,headingSize:53},
  colors:{background:'#fbfaf7',text:'#24241f',buttonBackground:'#252722',buttonText:'#ffffff'},
  layout:{featuredColumns:3,trustColumns:4,heroHeight:380,containerWidth:5,heroAlign:'left'},
  sectionSettings:{
    hero:{showKicker:true,showMeta:true,showPagination:true,overlay:'0.85'},
    trust:{title:'Made for you'},
    featured:{title:'A FEW GOOD THINGS',showPrices:true,showSearch:true,showFilters:true},
    story:{title:'Good things happen when you put people first.',body:'We believe the best experiences feel effortless. Every detail is considered, every interaction is intentional, and everything begins with you.'},
    testimonials:{quote:'“It just felt right from the very first moment.”',author:'A happy customer'},
    faq:{title:'Questions, answered.'},
    newsletter:{title:'A little good news, now and then.',button:'Sign me up'},
    'learning-path':{title:'A path you can actually follow',one:'Learn',two:'Practise',three:'Prove'},
    instructors:{title:'Learn with people who do the work',note:'Mentors bring real projects into every cohort.'},
    'progress-showcase':{title:'Progress you can see',note:'Every lesson, note and result stays in one place.'},
    admissions:{title:'Your next skill starts with one decision.',body:'Small cohorts, real projects and a mentor in your corner. Applications for the next intake are now open.'},
    portal:{title:'Your learning dashboard',subtitle:'Lessons, notes, assignments and results in one focused place.'}
  },
  features:{showCart:true,showOrders:true,showManagement:false}
};

export function defaultSlideContent(niche){
  return [
    {image:'',headline:niche.hero,subhead:niche.sub,position:{x:50,y:50,scale:100}},
    {image:img('photo-1600210492486-724fe5c67fb0',1600),headline:'Considered from every angle.',subhead:'Details that make every visit feel personal.',position:{x:50,y:50,scale:100}},
    {image:img('photo-1600607687920-4e2a09cf159d',1600),headline:'Made for the moments that matter.',subhead:'A little more care in everything we do.',position:{x:50,y:50,scale:100}}
  ];
}

export function withNicheHero(config,nicheId){
  const niche = niches.find(item=>item.id===nicheId);
  if(!niche || config?.heroPreset===false) return config;
  const slides = config?.heroSlides;
  if(slides?.length){
    const stock = defaultSlideContent(niche);
    if(slides.length!==stock.length || !stock.every((item,index)=>{
      const slide = slides[index];
      return slide?.image===item.image && slide.headline===item.headline && slide.subhead===item.subhead &&
        Object.keys(item.position).every(key=>slide.position?.[key]===item.position[key]);
    })) return config;
  }
  return {...config,heroSlides:nicheHeroSlides(nicheId)};
}

const COACHING_SAMPLE_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

function coachingSeed(){
  const lesson = (title,duration,description,videoUrl='')=>({id:uid('lesson'),title,duration,videoUrl,description});
  const test = title=>({id:uid('test'),title,questions:[
    {id:uid('q'),prompt:'Which habit builds the strongest learning progress?',options:['Binge-watch every lesson','Practise one concept immediately','Skip the review'],answer:1,explanation:'Short, immediate practice turns information into skill.'},
    {id:uid('q'),prompt:'What makes feedback most useful?',options:['It arrives late','It is specific and actionable','It only gives a score'],answer:1,explanation:'Specific next steps help a learner improve.'}
  ]});
  const courses = [
    {
      id:uid('course'),name:'Product Design Foundations',category:'Design',level:'Beginner',duration:'6 weeks',
      price:'₹4,999',rating:4.9,students:1240,teacher:'Mira Kapoor',published:true,
      image:img('photo-1559028012-481c04fa702d',700),
      description:'A project-led introduction to research, wireframes and polished product interfaces.',
      outcomes:['Run a useful discovery interview','Build a clickable prototype','Present a design decision with confidence'],
      lessons:[
        lesson('Welcome and studio setup','08:20','Pick one everyday task that feels harder than it should. Write the goal, who needs it, and how you would know it improved.',COACHING_SAMPLE_VIDEO),
        lesson('Research that changes decisions','18:45','Ask a participant to describe the last time they attempted the task. Capture what happened before proposing a solution.'),
        lesson('Wireframes to interface','22:10','Sketch two different screen flows. Label the next action on each screen, then ask a partner where they expect to go next.'),
        lesson('Critique and iteration','16:30','Give feedback in three parts: what you observed, why it matters, and one specific change to try. Revise one screen using that format.')
      ],
      assignments:[{id:uid('assignment'),title:'Prototype critique',brief:'Review one interface and suggest three concrete improvements.',due:'Friday'}],
      tests:[test('Foundations check')]
    },
    {
      id:uid('course'),name:'Full-Stack Launchpad',category:'Technology',level:'Intermediate',duration:'9 weeks',
      price:'₹8,499',rating:4.8,students:860,teacher:'Arjun Mehta',published:true,
      image:img('photo-1516321318423-f06f85e504b3',700),
      description:'Ship a complete application while learning the architecture decisions behind it.',
      outcomes:['Model a clean data layer','Build an authenticated API','Deploy a working product'],
      lessons:[
        lesson('Architecture map','12:15','Pick a feature and trace one request from the browser through the API to storage. Identify what each layer owns.',COACHING_SAMPLE_VIDEO),
        lesson('Data modelling','24:05','List the records your feature needs, the key each record uses, and the relationships you must preserve when editing data.'),
        lesson('Authentication boundaries','19:40','Separate sign-in from permission checks. For one editable record, write down who can read it, who can edit it, and where the app verifies those rules.')
      ],
      assignments:[{id:uid('assignment'),title:'Ship your first module',brief:'Build and document one production-ready module.',due:'Sunday'}],
      tests:[test('Architecture check')]
    },
    {
      id:uid('course'),name:'Confident Public Speaking',category:'Business',level:'All levels',duration:'4 weeks',
      price:'₹3,299',rating:4.7,students:540,teacher:'Neha Rao',published:true,
      image:img('photo-1475721027785-f74eccf877e2',700),
      description:'A practical speaking programme with rehearsal loops and real feedback.',
      outcomes:['Structure a clear talk','Handle questions calmly','Deliver with deliberate presence'],
      lessons:[
        lesson('Find your message','10:00','Write the single point your audience should remember. Use a concrete example to make the point meaningful to them.',COACHING_SAMPLE_VIDEO),
        lesson('Structure for impact','17:25','Open with a question, explain your point with one example, and finish with an action your audience can take.'),
        lesson('Rehearsal lab','21:15','Record a two-minute run. On playback, find one spot to pause and one phrase to simplify. Try the talk again.')
      ],
      assignments:[{id:uid('assignment'),title:'Five-minute talk',brief:'Record a short talk and submit a self-review.',due:'Monday'}],
      tests:[test('Delivery check')]
    }
  ];
  const first = courses[0];
  return {
    courses,
    enrollments:[{id:uid('enroll'),courseId:first.id,learner:'Demo learner',enrolledAt:new Date().toISOString(),completedLessons:[first.lessons[0].id,first.lessons[1].id]}],
    notes:[{id:uid('note'),courseId:first.id,lessonId:first.lessons[1].id,text:'Ask two discovery questions before proposing a solution.',createdAt:new Date().toISOString(),author:'Demo learner'}],
    assignments:[{id:uid('assign'),courseId:first.id,assignmentId:first.assignments[0].id,text:'The onboarding flow hides the primary action below the fold.',status:'Graded',grade:88,submittedAt:new Date().toISOString(),learner:'Demo learner'}],
    tests:[{id:uid('result'),courseId:first.id,testId:first.tests[0].id,score:100,completedAt:new Date().toISOString(),learner:'Demo learner'}],
    announcements:[],
    categories:['All','Design','Technology','Business','Wellness'],
    filter:'All',
    search:''
  };
}

export function createDefaultData(nicheId, cfg){
  const niche = getNiche(nicheId);
  const baseImages = [img(niche.photo,700),img('photo-1600210492486-724fe5c67fb0',700),img('photo-1600607687920-4e2a09cf159d',700)];
  const items = niche.products.map((name,i)=>({id:uid('item'),name,price:niche.prices[i],image:baseImages[i],category:niche.tag,description:niche.desc,stock:12,active:true}));
  const common = {
    newsletter:[],
    messages:[],
    events:[]
  };
  switch(nicheId){
    case 'commerce': return {...common,products:items,cart:[],orders:[],categories:['All','Essentials','Home','Lighting'],filter:'All',search:''};
    case 'property': return {...common,properties:items.map((p,i)=>({...p,location:['Downtown','Riverside','Green Park'][i],beds:[2,3,4][i],baths:[2,3,4][i],type:['Apartment','Penthouse','Villa'][i]})),inquiries:[],visits:[],filter:'All',search:''};
    case 'hospital': return {...common,doctors:sampleHospitalDoctors(),appointments:[]};
    case 'clinic': return {...common,doctors:sampleClinicDoctors(),appointments:[],patients:[],filter:'All',search:''};
    case 'restaurant': return {...common,menu:sampleDiningMenu(),cart:[],orders:[],reservations:[],filter:'All',search:''};
    case 'coaching': return {...common,...coachingSeed()};
    case 'hotel': return {...common,rooms:sampleStayRooms(),bookings:[],guests:[],filter:'All',search:''};
    case 'salon': return {...common,services:sampleBeautyServices(),appointments:[],staff:sampleBeautyArtists(),filter:'All',search:''};
    case 'fitness': return {...common,classes:sampleTrainingClasses(),bookings:[],memberships:[],filter:'All',search:''};
    default: return {...common,items,filter:'All',search:''};
  }
}

export function createProject({name,nicheId='commerce',clientBrand,status='draft',clientEmail=''}={}){
  const niche = getNiche(nicheId);
  const config = clone(DEFAULT_CONFIG);
  config.brand = clientBrand || name || niche.name;
  config.headline = niche.hero;
  config.subhead = niche.sub;
  config.cta = niche.cta;
  config.accent = niche.color;
  if(nicheId==='fitness'){
    Object.assign(config,clone(TRAINING_DEFAULTS));
    if(config.brand===TRAINING_BRAND) config.footerEmail = TRAINING_CONTACT;
  }
  if(nicheId==='salon'){
    Object.assign(config,clone(BEAUTY_DEFAULTS));
    if(config.brand===BEAUTY_BRAND) config.footerEmail = BEAUTY_CONTACT;
  }
  if(nicheId==='hotel'){
    Object.assign(config,clone(STAY_DEFAULTS));
    config.layout.featuredColumns = 4;
    if(config.brand===STAY_BRAND) config.footerEmail = STAY_CONTACT;
  }
  if(nicheId==='restaurant'){
    Object.assign(config,clone(DINING_CONFIG_DEFAULTS));
    if(config.brand===DINING_BRAND) config.footerEmail = DINING_CONTACT;
  }
  if(nicheId==='hospital'){
    Object.assign(config,clone(HOSPITAL_CONFIG_DEFAULTS));
    if(config.brand===HOSPITAL_BRAND) config.footerEmail = 'reception@meridian.example';
  }
  if(nicheId==='clinic'){
    Object.assign(config,clone(CLINIC_CONFIG_DEFAULTS));
    if(config.brand===CITY_CARE_BRAND) config.footerEmail = CITY_CARE_RECEPTION;
  }
  if(nicheId==='coaching'){
    config.sections = ['hero','trust','learning-path','featured','instructors','progress-showcase','testimonials','admissions','faq','newsletter'];
    config.navLinks = [
      {id:uid('nav'),label:'Courses',href:'#courses'},
      {id:uid('nav'),label:'Learning path',href:'#path'},
      {id:uid('nav'),label:'Mentors',href:'#instructors'},
      {id:uid('nav'),label:'Student portal',href:'#/coaching/student'}
    ];
    config.headerNote = 'LIVE COHORTS · MENTOR LED · PROJECT BASED';
    config.typography.headingFont = 'Manrope';
  }
  config.heroSlides = nicheHeroSlides(nicheId);
  const timestamp = now();
  return {
    id:uid('project'),
    name:name || `${clientBrand || niche.name} website`,
    nicheId,
    clientBrand:clientBrand || name || niche.name,
    clientEmail,
    status,
    createdAt:timestamp,
    updatedAt:timestamp,
    config,
    data:createDefaultData(nicheId,config)
  };
}

export function initialProjects(){
  const a = createProject({name:'Atelier & Co. storefront',clientBrand:'Atelier & Co.',nicheId:'commerce',status:'published'});
  const b = createProject({name:'Palm Estates showcase',clientBrand:'Palm Estates',nicheId:'property',status:'preview'});
  const c = createProject({name:CITY_CARE_BRAND,clientBrand:CITY_CARE_BRAND,nicheId:'clinic',status:'draft'});
  b.config.brand='Palm Estates';
  b.config.headline='Find a place to call yours.';
  b.config.subhead='Explore thoughtfully chosen homes in the neighbourhoods you love.';
  return [a,b,c];
}

export const STATUS_LABEL = id => PROJECT_STATUSES.find(s=>s.id===id)?.label || 'Draft';
export const STATUS_COLOR = id => PROJECT_STATUSES.find(s=>s.id===id)?.color || '#8b90a0';
