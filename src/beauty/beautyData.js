import { uid } from '../data.js';
import { clinicDate, labelClinicDate, makeClinicReference } from '../clinic/clinicData.js';
import { BEAUTY_DAYS, sampleBeautyArtists } from './beautyServices.js';

export const BEAUTY_HERO = `${import.meta.env.BASE_URL}beauty/mysa-hero.jpg`;
export const BEAUTY_DEMO_KEY = 'longitapp.beauty-demo.v1';
export const beautyList = value=>Array.isArray(value)?value:[];
export const beautyDate = clinicDate;
export const beautyDateLabel = labelClinicDate;
export const makeBeautyReference = ()=>makeClinicReference('MY');
export const beautyReference = record=>record?.reference || record?.id;
export const beautyPrice = price=>Math.max(0,Number(String(price ?? 0).replace(/[^\d.-]/g,'')) || 0);
export const beautyMoney = price=>`₹${beautyPrice(price).toLocaleString('en-IN')}`;
export const serviceMinutes = service=>Math.max(15,Math.floor(Number(service?.duration)) || 60);
export const artistDays = artist=>Array.isArray(artist?.days)?artist.days:BEAUTY_DAYS;
export const artistOffers = (artist,service)=>artist?.active!==false && (!artist?.categories?.length||artist.categories.includes(service.category));
export const beautyCanChange = record=>['Requested','Confirmed'].includes(record?.status);

export function beautyArtists(data){
  if(!Array.isArray(data?.staff)) return sampleBeautyArtists();
  return data.staff.map((artist,index)=>typeof artist==='string'?{id:`artist-${index}`,name:artist,role:'Salon artist',days:[...BEAUTY_DAYS],opens:'10:00',closes:'19:00',active:true}:artist).filter(artist=>artist?.id);
}

export function timeMinutes(time){
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time || '')) return NaN;
  const [hours,minutes] = time.split(':').map(Number);
  return hours*60+minutes;
}

const formatTime = value=>`${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;

export function beautySlots(artist,service,date,appointments,excludeId,now=new Date()){
  if(!artist || !service || !artistOffers(artist,service) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || date<beautyDate(now)) return [];
  const day = new Date(`${date}T12:00:00`);
  if(!Number.isFinite(day.getTime()) || beautyDate(day)!==date || !artistDays(artist).includes(day.getDay())) return [];
  const opens = timeMinutes(artist.opens || '10:00');
  const closes = timeMinutes(artist.closes || '19:00');
  const duration = serviceMinutes(service);
  const blocks = beautyList(appointments).filter(item=>{
    const sameArtist = item.artistId?item.artistId===artist.id:item.staff===artist.name;
    return sameArtist && item.date===date && item.id!==excludeId && item.status!=='Cancelled';
  }).map(item=>({start:timeMinutes(item.time),duration:serviceMinutes(item)}));
  const options = [];
  for(let start=opens;start+duration<=closes;start+=30){
    const time = formatTime(start);
    const blocked = blocks.some(block=>start<block.start+block.duration && start+duration>block.start);
    if(!blocked && new Date(`${date}T${time}:00`)>now) options.push(time);
  }
  return options;
}

export function nextBeautyDate(artist,service,appointments,excludeId){
  if(!artist || !service) return '';
  const day = new Date();
  for(let tries=0;tries<21;tries++){
    const date = beautyDate(day);
    if(beautySlots(artist,service,date,appointments,excludeId).length) return date;
    day.setDate(day.getDate()+1);
  }
  return '';
}

export function saveBeautyAppointment(data,details,reference){
  const list = beautyList(data.appointments);
  const previous = details.id&&list.find(item=>item.id===details.id);
  if(details.id&&!beautyCanChange(previous)) return data;
  const service = beautyList(data.services).find(item=>item.id===details.serviceId&&item.active!==false);
  const artist = beautyArtists(data).find(item=>item.id===details.artistId&&item.active!==false);
  const duration = previous?.duration || serviceMinutes(service);
  if(!details.name || !artist || !service || !beautySlots(artist,{...service,duration},details.date,list,details.id).includes(details.time)) return data;
  if(previous?.date===details.date&&previous.time===details.time&&previous.artistId===details.artistId) return data;
  const record = {...previous,...details,id:details.id || uid('salon'),reference,item:service.name,staff:artist.name,
    price:previous?.price ?? beautyPrice(service.price),duration,status:'Confirmed'};
  return {...data,appointments:details.id?list.map(item=>item.id===details.id?record:item):[record,...list]};
}

const transitions = {Requested:['Confirmed','Cancelled'],Confirmed:['Completed','Cancelled']};
export const beautyTransitions = status=>transitions[status] || [];
export function updateBeautyStatus(data,id,status){
  return {...data,appointments:beautyList(data.appointments).map(item=>item.id===id&&beautyTransitions(item.status).includes(status)?{...item,status}:item)};
}

export function getBeautyDemoData(initial){
  try {
    const saved = JSON.parse(localStorage.getItem(BEAUTY_DEMO_KEY) || 'null');
    if(saved) return {...initial,appointments:beautyList(saved.appointments),newsletter:beautyList(saved.newsletter)};
  } catch { /* The demo can still run in memory. */ }
  return initial;
}

export function saveBeautyDemoData(data){
  const {appointments,newsletter} = data;
  try {localStorage.setItem(BEAUTY_DEMO_KEY,JSON.stringify({appointments,newsletter}));} catch { /* The current demo remains available in memory. */ }
}
