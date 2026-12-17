import { uid } from '../data.js';
import { DEFAULT_DAYS, DEFAULT_SLOTS } from './clinicDoctors.js';

export const CLINIC_HERO = `${import.meta.env.BASE_URL}clinic/consultation.jpg`;
export const HOSPITAL_HERO = `${import.meta.env.BASE_URL}clinic/hospital-entrance.jpg`;
export const CLINIC_TEAM = `${import.meta.env.BASE_URL}clinic/care-team.jpg`;
export const CLINIC_DEMO_KEY = 'longitapp.clinic-demo.v1';
export const HOSPITAL_DEMO_KEY = 'longitapp.hospital-demo.v1';
export const VISIT_MODES = ['In person','Video consultation'];
export const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export const clinicList = value=>Array.isArray(value)?value:[];
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const dateFormat = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'});
const spokenDateFormat = new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'});

export function clinicDate(value=new Date()){
  return dateFormat.format(value);
}

export function labelClinicDate(value){
  const date = new Date(`${value}T12:00:00`);
  if(!Number.isFinite(date.getTime())) return value || 'Date unavailable';
  return spokenDateFormat.format(date);
}

export function clinicDays(doctor){
  if(Array.isArray(doctor?.days)) return doctor.days;
  if(doctor?.available==='Daily') return [0,1,2,3,4,5,6];
  if(doctor?.available==='Mon–Fri') return [1,2,3,4,5];
  if(doctor?.available==='Tue–Sat') return [2,3,4,5,6];
  return DEFAULT_DAYS;
}

export function clinicDoctorSlots(doctor){
  return Array.isArray(doctor?.slots)?[...new Set(doctor.slots.filter(time=>timePattern.test(time)))].sort():DEFAULT_SLOTS;
}

export const clinicModes = doctor=>doctor?.video ? VISIT_MODES : VISIT_MODES.slice(0,1);
export const appointmentStatus = record=>record.status==='Pending'?'Requested':record.status || 'Requested';
export const appointmentRef = record=>record?.reference || record?.id;
export const appointmentCanChange = record=>['Requested','Confirmed'].includes(appointmentStatus(record));
export const appointmentMatchesDoctor = (record,doctor)=>record.doctorId?record.doctorId===doctor.id:record.doctor===doctor.name;

export function availableClinicSlots(doctor,date,appointments,excludeId,now=new Date()){
  if(!doctor || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return [];
  const today = clinicDate(now);
  if(date<today) return [];
  const day = new Date(`${date}T12:00:00`);
  if(!Number.isFinite(day.getTime()) || clinicDate(day)!==date || !clinicDays(doctor).includes(day.getDay())) return [];
  const busy = new Set(clinicList(appointments).filter(record=>{
    return appointmentMatchesDoctor(record,doctor) && record.date===date && record.id!==excludeId && appointmentStatus(record)!=='Cancelled';
  }).map(record=>record.time));
  return clinicDoctorSlots(doctor).filter(time=>!busy.has(time) && new Date(`${date}T${time}:00`)>now);
}

export function nextClinicDay(doctor,appointments,excludeId){
  if(!doctor) return '';
  const date = new Date();
  for(let attempt=0;attempt<21;attempt++){
    const value = clinicDate(date);
    if(availableClinicSlots(doctor,value,appointments,excludeId).length) return value;
    date.setDate(date.getDate()+1);
  }
  return '';
}

export function makeClinicReference(prefix='CC'){
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const parts = Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('').toUpperCase().match(/.{4}/g);
  return `${prefix}-${parts.join('-')}`;
}

export function changeClinicAppointment(data,{id,reference,doctorId,date,time,mode,patient,email,phone}){
  const list = clinicList(data.appointments);
  const original = id && list.find(record=>record.id===id);
  if(id && (!original || !appointmentCanChange(original))) return data;
  const doctor = clinicList(data.doctors).find(item=>item.id===doctorId && item.active!==false);
  if(!doctor || !patient?.trim() || !clinicModes(doctor).includes(mode) || !availableClinicSlots(doctor,date,list,id).includes(time)) return data;
  if(original?.date===date && original.time===time && (original.mode || VISIT_MODES[0])===mode) return data;
  const record = {...original,id:id || uid('appt'),reference:reference || appointmentRef(original) || makeClinicReference(),doctorId,doctor:doctor.name,
    department:doctor.department || '',date,time,mode,patient,email,phone,status:'Requested'};
  return {...data,appointments:id?list.map(item=>item.id===id?record:item):[record,...list]};
}

export function clinicStatusOptions(record){
  const status = appointmentStatus(record);
  if(status==='Requested') return ['Confirmed','Cancelled'];
  if(status==='Confirmed') return ['Completed','Cancelled'];
  return [];
}

export function changeClinicStatus(data,id,status){
  return {...data,appointments:clinicList(data.appointments).map(record=>record.id===id&&clinicStatusOptions(record).includes(status)?{...record,status}:record)};
}

export function getHealthcareDemoData(project){
  const key = project.nicheId==='hospital'?HOSPITAL_DEMO_KEY:CLINIC_DEMO_KEY;
  let stored;
  try { stored=JSON.parse(localStorage.getItem(key) || 'null'); } catch { stored=null; }
  return {...project.data,appointments:clinicList(stored?.appointments),newsletter:clinicList(stored?.newsletter)};
}

export function saveHealthcareDemoData(nicheId,data){
  const key = nicheId==='hospital'?HOSPITAL_DEMO_KEY:CLINIC_DEMO_KEY;
  const {appointments,newsletter} = data;
  try {localStorage.setItem(key,JSON.stringify({appointments,newsletter}));} catch { /* The current preview still works in memory. */ }
}
