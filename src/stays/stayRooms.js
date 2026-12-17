export const STAY_BRAND = 'Tide & Timber';
export const STAY_CONTACT = 'stays@tideandtimber.example';
export const STAY_TYPES = ['Rooms','Suites','Villas'];
export const STAY_DEFAULTS = {
  heroSlides:[],
  sections:['hero','featured','trust','story','faq'],
  headline:'Stay close to the coast.',
  subhead:'Sea-facing rooms, garden suites and private villas on the South Goa coast.',
  headerNote:'South Goa · Coastal hotel & resort',
  footerNote:'A coastal stay in South Goa, with rooms, suites and private villas.'
};

const rooms = [
  {id:'garden-suite',name:'Garden Suite',type:'Suites',rate:8500,capacity:2,inventory:5,size:42,beds:'King bed',view:'Garden view',description:'A timber-lined retreat with a private terrace facing the garden.',amenities:['Breakfast','Garden terrace','Wi-Fi','Resort pool']},
  {id:'ocean-view-room',name:'Ocean View Room',type:'Rooms',rate:12000,capacity:2,inventory:4,size:46,beds:'King bed',view:'Sea view',description:'Floor-to-ceiling balcony doors frame the coastline from your room.',amenities:['Breakfast','Sea-view balcony','Wi-Fi','Resort pool']},
  {id:'signature-villa',name:'Signature Pool Villa',type:'Villas',rate:24000,capacity:4,inventory:2,size:108,beds:'King bed + twin beds',view:'Pool & garden view',description:'A private courtyard, plunge pool and two sleeping areas for a longer escape.',amenities:['Breakfast','Private pool','Courtyard','Wi-Fi']},
  {id:'family-residence',name:'Family Residence',type:'Suites',rate:16700,capacity:5,inventory:3,size:78,beds:'King, twin + daybed',view:'Courtyard view',description:'An airy two-bedroom residence with a separate lounge and room to spread out.',amenities:['Breakfast','Lounge','Wi-Fi','Resort pool']}
];

export function sampleStayRooms(){
  return rooms.map((room,photo)=>({...room,amenities:[...room.amenities],photo,active:true,available:true}));
}
