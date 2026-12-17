export const BEAUTY_BRAND = 'Mysa Beauty Studio';
export const BEAUTY_CONTACT = 'hello@mysabeauty.example';
export const BEAUTY_CATEGORIES = ['Hair','Colour','Skin','Nails','Bridal','Treatments'];
export const BEAUTY_DAYS = [1,2,3,4,5,6];
export const BEAUTY_DEFAULTS = {
  heroSlides:[],
  sections:['hero','trust','featured','story','faq'],
  headline:'Make time for yourself.',
  subhead:'A neighbourhood studio for considered hair, skin and nail care, with time set aside just for you.',
  headerNote:'Hair · Skin · Nails',
  footerNote:'An appointment-based salon for hair, skin, nails and bridal styling.'
};

const services = [
  {id:'hair-ritual',name:'Signature Hair Ritual',category:'Hair',price:1499,duration:60,photo:1,description:'A consultation, tailored cut, finish and styling tips for your hair.'},
  {id:'balayage',name:'Balayage & Gloss',category:'Colour',price:4800,duration:150,photo:2,description:'Hand-painted highlights, gloss and a polished finish.'},
  {id:'glow-facial',name:'Glow Facial',category:'Skin',price:1899,duration:60,photo:3,description:'A gentle cleanse, facial massage and hydrating mask.'},
  {id:'nail-art',name:'Nail Art Studio',category:'Nails',price:799,duration:45,photo:4,description:'Nail shaping, a tidy finish and a simple custom nail design.'},
  {id:'bridal-preview',name:'Bridal Beauty Trial',category:'Bridal',price:3200,duration:90,photo:5,description:'Try a hair and makeup look before your event with an artist.'},
  {id:'scalp-ritual',name:'Scalp & Hair Spa',category:'Treatments',price:1650,duration:60,photo:6,description:'A conditioning treatment, scalp massage and finishing blow-dry.'},
  {id:'blow-dry',name:'Wash & Blowout',category:'Hair',price:950,duration:45,photo:6,description:'A wash, style and finish for straight or textured hair.'},
  {id:'gel-manicure',name:'Gloss Gel Manicure',category:'Nails',price:1150,duration:60,photo:4,description:'A precise manicure, your choice of gel colour and cuticle oil.'}
];

const artists = [
  {id:'aanya',name:'Aanya',role:'Lead hair stylist',categories:['Hair','Colour','Treatments'],photo:7,days:BEAUTY_DAYS,description:'Precision cuts, textured styling and low-maintenance colour.'},
  {id:'riya',name:'Riya',role:'Skin & hair artist',categories:['Skin','Hair','Treatments'],photo:8,days:[2,3,4,5,6],description:'Facials, conditioning rituals and soft everyday finishes.'},
  {id:'meera',name:'Meera',role:'Nail & bridal artist',categories:['Nails','Bridal'],photo:9,days:[1,3,4,5,6],description:'Detailed manicures, occasion makeup and bridal trials.'}
];

export const sampleBeautyServices = ()=>services.map(service=>({...service,active:true}));
export const sampleBeautyArtists = ()=>artists.map(artist=>({...artist,days:[...artist.days],categories:[...artist.categories],opens:'10:00',closes:'19:00',active:true}));
