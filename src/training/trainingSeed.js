export const TRAINING_BRAND = 'Forge Floor';
export const TRAINING_CONTACT = 'team@forgefloor.example';
export const TRAINING_DEFAULTS = {
  headline:'Build your base.',
  subhead:'Coach-led strength, conditioning and mobility for every starting point.',
  headerNote:'Strength · Conditioning · Mobility',
  footerNote:'A training gym with coach-led classes and flexible memberships.',
  cta:'Explore the timetable',
  sections:['hero','training-timetable','featured','story','training-memberships','faq'],
  heroSlides:[]
};
export const TRAINING_CATEGORIES = ['Strength','Coaching','Conditioning','Mobility'];

const classes = [
  {id:'strength-foundations',name:'Strength Foundations',category:'Strength',coach:'Arjun',duration:55,capacity:12,photo:1,schedule:'Mon 07:00, Thu 18:30, Sat 08:00',description:'Coach-led practice of the core barbell movements, with options for first-time lifters.'},
  {id:'personal-training',name:'Personal Training',category:'Coaching',coach:'Neha',duration:50,capacity:1,photo:2,schedule:'Tue 08:00, Wed 18:30, Sat 11:00',description:'A one-to-one session to talk through your goals and work with a coach at your own pace.'},
  {id:'mobility-recovery',name:'Mobility & Recovery',category:'Mobility',coach:'Vikram',duration:45,capacity:14,photo:3,schedule:'Tue 18:30, Thu 08:00, Sat 09:00',description:'A guided mobility class with easy-to-adjust ranges and a relaxed pace.'},
  {id:'engine-room',name:'Engine Room',category:'Conditioning',coach:'Neha',duration:45,capacity:10,photo:4,schedule:'Mon 18:30, Wed 07:00, Fri 18:30',description:'Coach-led bike, row and bodyweight stations with pace options.'},
  {id:'kettlebell-strong',name:'Kettlebell Strong',category:'Strength',coach:'Arjun',duration:50,capacity:12,photo:5,schedule:'Tue 07:00, Thu 19:30, Sun 09:00',description:'Practice kettlebell technique in a small group with a coach nearby.'},
  {id:'reset-flow',name:'Reset Flow',category:'Mobility',coach:'Vikram',duration:40,capacity:14,photo:6,schedule:'Wed 08:00, Fri 17:30, Sun 10:00',description:'Breathing, gentle movement and floor-based mobility to end the week.'}
];

export const TRAINING_COACHES = [
  {name:'Arjun',role:'Strength coach',photo:7,description:'Barbell fundamentals, kettlebell technique and small-group strength.'},
  {name:'Neha',role:'Conditioning & personal training',photo:8,description:'One-to-one coaching and adjustable conditioning circuits.'},
  {name:'Vikram',role:'Mobility coach',photo:9,description:'Guided mobility, control and recovery sessions.'}
];

export const TRAINING_PLANS = [
  {name:'Monthly',price:2499,period:'1 month',summary:'Start with a month of open gym and group classes.',benefits:['Open gym access','Group class booking','Studio induction']},
  {name:'Quarterly',price:6499,period:'3 months',summary:'A three-month plan to build a steady routine.',benefits:['Open gym access','Group class booking','Coach goal check-in']},
  {name:'Annual',price:21999,period:'12 months',summary:'A full year at the gym, with scheduled coach check-ins.',benefits:['Open gym access','Group class booking','Quarterly coach check-in']}
];

export const sampleTrainingClasses = ()=>classes.map(item=>({...item,active:true}));
