import { img } from '../data.js';

export const PROPERTY_HERO_IMAGE = `${import.meta.env.BASE_URL}property/garden-residence.jpg`;
export const PROPERTY_DEMO_KEY = 'longitapp.property-demo.v1';

export const EMPTY_PROPERTY_FILTERS = {mode:'sale',query:'',type:'',limit:'',areaKey:'',beds:'',minArea:'',availability:'',furnishing:''};
export const PROPERTY_AVAILABILITY = ['Ready to move','Under construction','Available now','Available soon'];
export const PROPERTY_FURNISHING = ['Unfurnished','Semi-furnished','Fully furnished'];
export const PROPERTY_BUDGETS = {
  sale:[[10000000,'Up to ₹1 Cr'],[20000000,'Up to ₹2 Cr'],[30000000,'Up to ₹3 Cr']],
  rent:[[40000,'Up to ₹40,000 per month'],[70000,'Up to ₹70,000 per month'],[100000,'Up to ₹1 Lakh per month']]
};

export const asList = value=>Array.isArray(value)?value:[];
export const propertyMode = property=>property.mode==='rent'?'rent':'sale';

const clean = value=>String(value ?? '').trim();
const compareText = value=>clean(value).toLowerCase();

export const propertyLocation = property=>[property.location,property.city].map(clean).filter(Boolean).join(', ');
export const propertyAreaKey = property=>compareText(propertyLocation(property));

export function propertyNeighbourhoods(properties){
  const groups = new Map();
  for(const property of properties){
    if(!clean(property.location)) continue;
    const id = propertyAreaKey(property);
    if(!groups.has(id)) groups.set(id,{id,location:clean(property.location),city:clean(property.city),sale:0,rent:0});
    groups.get(id)[propertyMode(property)]++;
  }
  return [...groups.values()];
}

export function normalizePropertySearch(filters){
  const search = Object.fromEntries(Object.keys(EMPTY_PROPERTY_FILTERS).map(key=>[key,clean(filters?.[key])]));
  search.mode = search.mode==='rent'?'rent':'sale';
  return search;
}

export function propertySearchLabel(filters){
  const budget = PROPERTY_BUDGETS[filters.mode].find(([value])=>String(value)===filters.limit)?.[1];
  return [filters.query,filters.type,filters.beds&&`${filters.beds}+ beds`,filters.minArea&&`${Number(filters.minArea).toLocaleString('en-IN')}+ sq ft`,filters.availability,filters.furnishing,budget].filter(Boolean).join(' · ');
}

export function propertyPrice(value){
  const cleaned = String(value ?? '').replaceAll(',','').trim();
  const match = cleaned.match(/^(?:₹\s*|(?:INR|Rs\.?)\s*)?(\d+(?:\.\d+)?)\s*(crores?|cr\b|lakhs?|lacs?|l\b|k\b)?(?=\s|\/|$)/i);
  if(!match) return null;
  const unit = match[2]?.toLowerCase();
  const multiplier = unit?.startsWith('cr') ? 10000000 : unit?.startsWith('l') ? 100000 : unit==='k' ? 1000 : 1;
  return Number(match[1])*multiplier;
}

export function filterProperties(properties,filters,sort,saved){
  const query = compareText(filters.query);
  const results = properties.filter(property=>{
    if(saved && !saved.has(property.id)) return false;
    if(filters.mode && propertyMode(property)!==filters.mode) return false;
    if(filters.type && property.type!==filters.type) return false;
    if(filters.areaKey && propertyAreaKey(property)!==filters.areaKey) return false;
    if(filters.beds && !(Number(property.beds)>=Number(filters.beds))) return false;
    if(filters.minArea && !(Number(property.area)>=Number(filters.minArea))) return false;
    if(filters.availability && property.availability!==filters.availability) return false;
    if(filters.furnishing && property.furnishing!==filters.furnishing) return false;
    const price = propertyPrice(property.price);
    if(filters.limit && (price===null || price>Number(filters.limit))) return false;
    return !query || [property.name,property.location,property.city,property.type].some(value=>String(value || '').toLowerCase().includes(query));
  });
  if(sort==='recommended') return results;
  if(sort==='largest') return results.sort((left,right)=>(Number(right.area)||0)-(Number(left.area)||0));
  const direction = sort==='highest'?-1:1;
  return results.sort((left,right)=>{
    const a = propertyPrice(left.price);
    const b = propertyPrice(right.price);
    if(a===null) return b===null?0:1;
    if(b===null) return -1;
    return (a-b)*direction;
  });
}

export function propertyPriceLabel(property){
  const label = String(property.price || '').trim() || 'Price on request';
  return property.mode==='rent' && propertyPrice(label)!==null && !/\bmonth\b|\bmo\b|\bmonthly\b/i.test(label) ? `${label} / month` : label;
}

const PHOTO = {
  palm:img('photo-1600210492486-724fe5c67fb0',900),
  skyline:img('photo-1600607687920-4e2a09cf159d',900),
  garden:PROPERTY_HERO_IMAGE,
  grove:img('photo-1600607687939-ce8a6c25118c',900),
  courtyard:img('photo-1616486338812-3dadae4b4ace',900),
  canopy:img('photo-1600566753086-00f18fb6b3ea',900),
  orchard:img('photo-1600596542815-ffad4c1539a9',900),
  terrace:img('photo-1600607688006-2c1f6f54f1d5',900)
};

export function getPropertyDemoData(stored=true){
  const properties = [
    {id:'palm-residences',name:'The Palm Residences',location:'Whitefield',type:'Apartment',price:'₹85 Lakh',beds:2,baths:2,area:1240,availability:'Ready to move',furnishing:'Semi-furnished',image:PHOTO.palm,gallery:[PHOTO.palm,PHOTO.grove],amenities:['Covered parking','Balcony','Lift'],description:'A light-filled two-bedroom residence with an open living area and a sheltered balcony overlooking mature planting.'},
    {id:'skyline-penthouse',name:'Skyline Penthouse',location:'Indiranagar',type:'Penthouse',price:'₹1.8 Cr',beds:3,baths:3,area:2180,availability:'Ready to move',furnishing:'Fully furnished',image:PHOTO.skyline,amenities:['Private terrace','Lift','Covered parking'],description:'A three-bedroom penthouse with generous entertaining space and a private terrace for evenings above the neighbourhood.'},
    {id:'garden-view-villa',name:'Garden View Villa',location:'Sarjapur',type:'Villa',price:'₹2.4 Cr',beds:4,baths:4,area:3100,availability:'Ready to move',furnishing:'Semi-furnished',image:PHOTO.garden,amenities:['Private garden','Covered parking','Home office'],description:'A contemporary family villa with a quiet garden, warm stone finishes and an indoor-outdoor living room.'},
    {id:'orchard-house',name:'Orchard House',location:'Yelahanka',type:'Villa',price:'₹2.8 Cr',beds:4,baths:4,area:3500,availability:'Under construction',furnishing:'Unfurnished',image:PHOTO.orchard,amenities:['Private garden','Study','Covered parking'],description:'A four-bedroom villa with a ground-floor study and separate family and guest living rooms.'},
    {id:'park-view-apartment',name:'Park View Apartment',location:'Jayanagar',type:'Apartment',price:'₹1.35 Cr',beds:3,baths:2,area:1550,availability:'Ready to move',furnishing:'Semi-furnished',image:PHOTO.courtyard,amenities:['Balcony','Lift','Covered parking'],description:'A three-bedroom flat with a separate dining space and a balcony overlooking the garden.'},
    {id:'terrace-court',name:'Terrace Court',location:'Whitefield',type:'Apartment',price:'₹1.15 Cr',beds:3,baths:3,area:1680,availability:'Under construction',furnishing:'Unfurnished',image:PHOTO.terrace,amenities:['Balcony','Lift'],description:'A three-bedroom apartment with a separate office nook and an open kitchen and dining room.'},
    {id:'grove-apartment',name:'Grove Apartment',location:'Whitefield',type:'Apartment',mode:'rent',price:'₹36,000',beds:2,baths:2,area:1100,availability:'Available now',furnishing:'Semi-furnished',image:PHOTO.grove,amenities:['Lift','Covered parking'],description:'A two-bedroom rental with a practical floor plan and an airy living room.'},
    {id:'courtyard-residence',name:'Courtyard Residence',location:'Indiranagar',type:'Apartment',mode:'rent',price:'₹58,000',beds:3,baths:2,area:1580,availability:'Available now',furnishing:'Fully furnished',image:PHOTO.courtyard,amenities:['Balcony','Lift'],description:'A three-bedroom rental with soft natural light and easy access to neighbourhood shops.'},
    {id:'canopy-villa',name:'Canopy Villa',location:'Sarjapur',type:'Villa',mode:'rent',price:'₹92,000',beds:4,baths:4,area:2850,availability:'Available soon',furnishing:'Semi-furnished',image:PHOTO.canopy,amenities:['Private garden','Home office'],description:'A four-bedroom rental with separate spaces for work, gathering and a quieter daily routine.'},
    {id:'maple-studio',name:'Maple Studio',location:'Jayanagar',type:'Studio',mode:'rent',price:'₹27,000',beds:1,baths:1,area:580,availability:'Available now',furnishing:'Fully furnished',image:PHOTO.terrace,amenities:['Lift','Work nook'],description:'A furnished studio with a compact kitchenette and an alcove for working from home.'},
    {id:'orchard-apartment',name:'Orchard Apartment',location:'Yelahanka',type:'Apartment',mode:'rent',price:'₹46,000',beds:3,baths:2,area:1600,availability:'Available soon',furnishing:'Unfurnished',image:PHOTO.palm,amenities:['Balcony','Covered parking'],description:'A three-bedroom rental with a private balcony and space for a full dining table.'},
    {id:'highline-penthouse',name:'Highline Penthouse',location:'Indiranagar',type:'Penthouse',mode:'rent',price:'₹98,000',beds:3,baths:3,area:2300,availability:'Available now',furnishing:'Fully furnished',image:PHOTO.skyline,amenities:['Private terrace','Lift','Covered parking'],description:'A furnished penthouse with three bedrooms and a private outdoor terrace.'}
  ].map(property=>({mode:'sale',...property,city:'Bengaluru',active:true}));
  let saved;
  if(stored){
    try { saved = JSON.parse(localStorage.getItem(PROPERTY_DEMO_KEY) || 'null'); } catch { saved = null; }
  }
  return {properties,savedProperties:asList(saved?.savedProperties),savedPropertySearches:asList(saved?.savedPropertySearches),inquiries:asList(saved?.inquiries),visits:asList(saved?.visits),newsletter:asList(saved?.newsletter)};
}

export function savePropertyDemoData(data){
  const {savedProperties,savedPropertySearches,inquiries,visits,newsletter} = data;
  try { localStorage.setItem(PROPERTY_DEMO_KEY,JSON.stringify({savedProperties,savedPropertySearches,inquiries,visits,newsletter})); } catch { /* The current preview still works in memory. */ }
}
