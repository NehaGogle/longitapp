import { uid } from '../data.js';

export const STAY_HERO = `${import.meta.env.BASE_URL}stays/tide-and-timber.jpg`;
export const STAY_DEMO_KEY = 'longitapp.stay-demo.v1';
const formatDate = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'});
const visibleDate = new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const dayMs = 86400000;
const closedStatuses = new Set(['Cancelled','Checked out','Completed','No show']);

export const stayList = value=>Array.isArray(value)?value:[];
export const stayToday = ()=>formatDate.format(new Date());
export const stayRef = booking=>booking?.reference || booking?.id;
export const stayRate = room=>Math.max(0,Number(room?.rate ?? String(room?.price || '').replace(/[^\d.]/g,'')) || 0);
export const stayMoney = amount=>`₹${Number(amount || 0).toLocaleString('en-IN')}`;
export const stayInventory = room=>Math.max(0,Math.floor(Number(room?.inventory ?? 1)) || 0);
export const stayCapacity = room=>Math.max(1,Math.floor(Number(room?.capacity ?? 2)) || 1);

function dayValue(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return NaN;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===value?parsed:NaN;
}

export function addStayDays(date,days){
  const start = dayValue(date);
  return Number.isFinite(start)?new Date(start+dayMs*days).toISOString().slice(0,10):'';
}

export function nightCount(checkIn,checkOut){
  const nights = (dayValue(checkOut)-dayValue(checkIn))/dayMs;
  return Number.isFinite(nights)&&nights>0?nights:0;
}

export function stayDateLabel(date){
  const start = dayValue(date);
  return Number.isFinite(start)?visibleDate.format(start):'Date unavailable';
}

export function availableStayUnits(room,checkIn,checkOut,bookings){
  if(!room || room.active===false || room.available===false) return 0;
  const inventory = stayInventory(room);
  const start = dayValue(checkIn);
  const end = dayValue(checkOut);
  if(!(end>start)) return inventory;
  const events = new Map();
  for(const booking of stayList(bookings)){
    const sameRoom = booking.roomId?booking.roomId===room.id:booking.item===room.name;
    if(!sameRoom || closedStatuses.has(booking.status)) continue;
    const arrival = dayValue(booking.date);
    const departure = dayValue(booking.endDate);
    const occupiedFrom = Math.max(start,arrival);
    const occupiedUntil = Math.min(end,departure>arrival?departure:arrival+dayMs);
    if(!(occupiedUntil>occupiedFrom)) continue;
    events.set(occupiedFrom,(events.get(occupiedFrom) || 0)+1);
    events.set(occupiedUntil,(events.get(occupiedUntil) || 0)-1);
  }
  let occupied = 0;
  let peak = 0;
  for(const [,change] of [...events].sort(([a],[b])=>a-b)){
    occupied += change;
    peak = Math.max(peak,occupied);
  }
  return Math.max(0,inventory-peak);
}

export function bookStay(data,details,reference){
  const room = stayList(data.rooms).find(item=>item.id===details.roomId);
  const nights = nightCount(details.date,details.endDate);
  const guests = Number(details.guests);
  if(!room || !details.name || !nights || details.date<stayToday() || !Number.isInteger(guests) || guests<1 || guests>stayCapacity(room)) return data;
  if(!availableStayUnits(room,details.date,details.endDate,data.bookings)) return data;
  const rate = stayRate(room);
  const record = {...details,id:uid('stay'),reference,item:room.name,rate,nights,total:rate*nights,status:'Confirmed'};
  return {...data,bookings:[record,...stayList(data.bookings)]};
}

const moves = {Requested:['Confirmed','Cancelled'],Confirmed:['Checked in','Cancelled'],'Checked in':['Checked out']};
export const stayTransitions = status=>moves[status] || [];
export function updateStayStatus(data,id,status){
  return {...data,bookings:stayList(data.bookings).map(booking=>booking.id===id&&stayTransitions(booking.status).includes(status)?{...booking,status}:booking)};
}

export function makeStayReference(){
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return `TT-${Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('').toUpperCase()}`;
}

export function getStayDemoData(initial){
  try {
    const saved = JSON.parse(localStorage.getItem(STAY_DEMO_KEY) || 'null');
    if(saved) return {...initial,bookings:stayList(saved.bookings),newsletter:stayList(saved.newsletter)};
  } catch { /* The current demo can still run in memory. */ }
  return initial;
}

export function saveStayDemoData(data){
  const {bookings,newsletter} = data;
  try {localStorage.setItem(STAY_DEMO_KEY,JSON.stringify({bookings,newsletter}));} catch { /* The current demo can still run in memory. */ }
}
