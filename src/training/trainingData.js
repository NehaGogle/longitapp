import { uid } from '../data.js';
import { clinicDate, labelClinicDate, makeClinicReference, WEEKDAYS } from '../clinic/clinicData.js';
import { TRAINING_PLANS } from './trainingSeed.js';

export const TRAINING_HERO = `${import.meta.env.BASE_URL}training/forge-floor.jpg`;
export const TRAINING_DEMO_KEY = 'longitapp.training-demo.v1';
export const trainingList = value=>Array.isArray(value)?value:[];
export const trainingDate = clinicDate;
export const trainingDateLabel = labelClinicDate;
export const trainingRef = record=>record?.reference || record?.id;
export const trainingMoney = value=>`₹${Number(value || 0).toLocaleString('en-IN')}`;
export const trainingCapacity = item=>Math.max(0,Math.floor(Number(item?.capacity ?? item?.stock ?? 12)) || 0);
export const trainingDuration = item=>Math.max(15,Math.floor(Number(item?.duration)) || 45);
export const makeTrainingRef = type=>makeClinicReference(type==='memberships'?'FF-M':'FF-C');

const weekdayIndex = new Map(WEEKDAYS.map((day,index)=>[day.toLowerCase(),index]));
export function parseTrainingSchedule(value){
  const sessions = new Map();
  for(const part of String(value || '').split(/[,\n]/)){
    const match = part.trim().match(/^(\w{3})\s+((?:[01]\d|2[0-3]):[0-5]\d)$/);
    const day = weekdayIndex.get(match?.[1].toLowerCase());
    if(day!==undefined) sessions.set(`${day} ${match[2]}`,{day,time:match[2]});
  }
  return [...sessions.values()].sort((a,b)=>a.day-b.day || a.time.localeCompare(b.time));
}

export function trainingDays(count=7,from=new Date()){
  const cursor = new Date(from);
  return Array.from({length:count},()=>{
    const value = {date:trainingDate(cursor),day:cursor.getDay(),number:cursor.getDate()};
    cursor.setDate(cursor.getDate()+1);
    return value;
  });
}

export function trainingRemaining(item,date,time,bookings){
  const taken = trainingList(bookings).filter(record=>{
    const sameClass = record.classId?record.classId===item.id:record.item===item.name;
    return sameClass&&record.date===date&&(!record.time||record.time===time)&&record.status!=='Cancelled';
  }).reduce((sum,record)=>sum+(Number(record.guests) || 1),0);
  return Math.max(0,trainingCapacity(item)-taken);
}

export function trainingSessions(item,days,bookings,now=new Date()){
  if(item.active===false) return [];
  const schedule = parseTrainingSchedule(item.schedule);
  return days.flatMap(({date,day})=>schedule.filter(session=>session.day===day && new Date(`${date}T${session.time}:00`)>now)
    .map(({time})=>({date,time,remaining:trainingRemaining(item,date,time,bookings)})));
}

export function bookTrainingClass(data,details,reference){
  const item = trainingList(data.classes).find(entry=>entry.id===details.classId&&entry.active!==false);
  if(!item||!details.name||!/^\d{4}-\d{2}-\d{2}$/.test(details.date || '')) return data;
  const day = new Date(`${details.date}T12:00:00`);
  if(!Number.isFinite(day.getTime())||trainingDate(day)!==details.date||!trainingSessions(item,[{date:details.date,day:day.getDay()}],data.bookings).some(slot=>slot.time===details.time&&slot.remaining>0)) return data;
  const record = {...details,id:uid('class'),item:item.name,coach:item.coach,reference,guests:1,status:'Confirmed'};
  return {...data,bookings:[record,...trainingList(data.bookings)]};
}

export function joinTrainingPlan(data,details,reference){
  const plan = TRAINING_PLANS.find(item=>item.name===details.plan);
  const existing = trainingList(data.memberships);
  if(!plan||!details.name||(details.email&&existing.some(record=>record.status!=='Cancelled'&&record.email?.toLowerCase()===details.email.toLowerCase()))) return data;
  const record = {...details,id:uid('membership'),date:trainingDate(),reference,price:plan.price,period:plan.period,status:'Active'};
  return {...data,memberships:[record,...existing]};
}

const bookingMoves = {Confirmed:['Attended','Cancelled'],Requested:['Confirmed','Cancelled']};
const membershipMoves = {Active:['Paused','Cancelled'],Paused:['Active','Cancelled']};
export const trainingTransitions = (type,status)=>(type==='memberships'?membershipMoves:bookingMoves)[status] || [];
export function updateTrainingStatus(data,type,id,status){
  return {...data,[type]:trainingList(data[type]).map(record=>record.id===id&&trainingTransitions(type,record.status).includes(status)?{...record,status}:record)};
}

export function getTrainingDemoData(initial){
  try {
    const saved = JSON.parse(localStorage.getItem(TRAINING_DEMO_KEY) || 'null');
    if(saved) return {...initial,bookings:trainingList(saved.bookings),memberships:trainingList(saved.memberships),newsletter:trainingList(saved.newsletter)};
  } catch { /* The demo can still run in memory. */ }
  return initial;
}

export function saveTrainingDemoData(data){
  const {bookings,memberships,newsletter} = data;
  try {localStorage.setItem(TRAINING_DEMO_KEY,JSON.stringify({bookings,memberships,newsletter}));} catch { /* The demo can still run in memory. */ }
}
