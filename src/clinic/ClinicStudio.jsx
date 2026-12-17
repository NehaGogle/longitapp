import React, { useId, useState } from 'react';
import { CalendarDays, ClipboardList, Plus, Stethoscope } from 'lucide-react';
import { uid } from '../data.js';
import { Modal } from '../ui.jsx';
import { ClinicPortrait, ClinicStatus } from './ClinicBooking.jsx';
import {
  appointmentMatchesDoctor, appointmentRef, appointmentStatus, changeClinicStatus, clinicDays, clinicDoctorSlots,
  clinicList, clinicStatusOptions, labelClinicDate, VISIT_MODES, WEEKDAYS
} from './clinicData.js';

const statusLabels = {Confirmed:'Confirm',Completed:'Complete',Cancelled:'Cancel'};
const statuses = ['Requested','Confirmed','Completed','Cancelled'];

export default function ClinicStudio({data,onUpdate,notify}){
  const [view,setView] = useState('appointments');
  const [editing,setEditing] = useState(null);
  const doctors = clinicList(data.doctors);
  const appointments = clinicList(data.appointments);

  const saveDoctor = draft=>{
    const previous = editing.id && doctors.find(doctor=>doctor.id===editing.id);
    const doctor = {...previous,...draft,id:previous?.id || uid('doctor')};
    const label = previous?'Doctor profile updated':'Doctor added to directory';
    onUpdate(current=>({
      ...current,
      doctors:previous?clinicList(current.doctors).map(item=>item.id===doctor.id?doctor:item):[...clinicList(current.doctors),doctor],
      appointments:previous?clinicList(current.appointments).map(record=>
        !record.doctorId&&record.doctor===previous.name?{...record,doctorId:doctor.id}:record
      ):current.appointments
    }),label);
    setEditing(null);
    notify(label);
  };

  return <div className="cl-studio">
    <div className="cl-studio-nav" aria-label="Clinic management">
      <button aria-pressed={view==='appointments'} onClick={()=>setView('appointments')}><ClipboardList size={15}/> Appointments</button>
      <button aria-pressed={view==='doctors'} onClick={()=>setView('doctors')}><Stethoscope size={15}/> Doctors</button>
    </div>
    {view==='appointments'
      ? <AppointmentQueue appointments={appointments} doctors={doctors} onStatus={(record,status)=>{
          const label = `Appointment ${status.toLowerCase()}`;
          onUpdate(current=>changeClinicStatus(current,record.id,status),label);
          notify(label);
        }}/>
      : <section className="cl-studio-section"><div className="cl-studio-heading"><h4>Doctor directory</h4><button className="btn btn-primary" onClick={()=>setEditing({})}><Plus size={15}/> Add doctor</button></div>
          {!doctors.length&&<p className="cl-studio-empty">Add a doctor to start accepting appointment requests.</p>}
          {doctors.map(doctor=><article key={doctor.id} className="cl-studio-record cl-studio-doctor">
            <ClinicPortrait doctor={doctor}/><div><strong>{doctor.name}</strong><p>{doctor.department}</p><p>{doctor.active===false?'Hidden from the website':`${clinicDays(doctor).length} consultation days · ${clinicDoctorSlots(doctor).length} slots per day`}</p></div>
            <button className="btn btn-light" aria-label={`Edit ${doctor.name}`} onClick={()=>setEditing(doctor)}>Edit</button>
          </article>)}
        </section>}
    {editing&&<DoctorEditor doctor={editing} onSave={saveDoctor} onClose={()=>setEditing(null)}/>}
  </div>;
}

function AppointmentQueue({appointments,doctors,onStatus}){
  const [status,setStatus] = useState('');
  const [date,setDate] = useState('');
  const [doctorId,setDoctorId] = useState('');
  const [query,setQuery] = useState('');
  const records = appointments.filter(record=>{
    const doctor = doctors.find(item=>item.id===doctorId);
    return (!status || appointmentStatus(record)===status) && (!date || record.date===date) &&
      (!doctor || appointmentMatchesDoctor(record,doctor)) &&
      [record.patient || record.name,appointmentRef(record)].join(' ').toLowerCase().includes(query.trim().toLowerCase());
  }).sort((a,b)=>`${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`));
  return <section className="cl-studio-section">
    <div className="cl-studio-heading"><h4>Appointment queue</h4></div>
    <div className="cl-studio-counts">{statuses.slice(0,2).map(value=><button key={value} aria-pressed={status===value} onClick={()=>setStatus(status===value?'':value)}><strong>{appointments.filter(record=>appointmentStatus(record)===value).length}</strong>{value}</button>)}</div>
    <div className="cl-form-grid cl-studio-filters">
      <label className="cl-wide">Search appointments<input placeholder="Patient name or reference" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <label>Status<select value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Visit date<input type="date" value={date} onChange={event=>setDate(event.target.value)}/></label>
      {doctors.length>1&&<label className="cl-wide">Filter by doctor<select value={doctorId} onChange={event=>setDoctorId(event.target.value)}><option value="">All doctors</option>{doctors.map(doctor=><option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select></label>}
    </div>
    {records.length===0&&<p className="cl-studio-empty">{appointments.length?'No appointments match these filters.':'Requests from your website preview will appear here.'}</p>}
    {records.map(record=><AppointmentRow key={record.id} record={record} onStatus={onStatus}/>)}
  </section>;
}

function AppointmentRow({record,onStatus}){
  const [confirmCancel,setConfirmCancel] = useState(false);
  const actions = clinicStatusOptions(record);
  const contacts = [record.phone,record.email].filter(Boolean);
  return <article className="cl-studio-record">
    <div className="cl-studio-record-head"><strong>{record.patient || record.name || 'Patient'}</strong><ClinicStatus record={record}/></div>
    <p>{record.doctor} · {record.mode || VISIT_MODES[0]}</p>
    <p><CalendarDays size={14}/> {labelClinicDate(record.date)} · {record.time}</p>
    <p>Ref. {appointmentRef(record)}</p>
    {contacts.length>0&&<p>{contacts.join(' · ')}</p>}
    {actions.length>0&&<div className="cl-studio-record-actions">{confirmCancel?<>
      <button className="btn btn-light" onClick={()=>setConfirmCancel(false)}>Keep appointment</button>
      <button className="btn btn-danger" onClick={()=>{onStatus(record,'Cancelled');setConfirmCancel(false);}}>Confirm cancellation</button>
    </>:actions.map(status=><button className={`btn ${status==='Cancelled'?'btn-light':'btn-primary'}`} key={status} onClick={()=>{
      if(status==='Cancelled') setConfirmCancel(true);
      else onStatus(record,status);
    }}>{statusLabels[status]}</button>)}</div>}
  </article>;
}

function DoctorEditor({doctor,onSave,onClose}){
  const formId = useId();
  const [days,setDays] = useState(()=>clinicDays(doctor));
  const [error,setError] = useState('');
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = name=>String(fields.get(name) || '').trim();
    const name = value('name');
    const department = value('department');
    const submittedSlots = [...new Set(value('slots').split(/[\s,]+/).filter(Boolean))];
    const slots = clinicDoctorSlots({slots:submittedSlots});
    const active = fields.has('active');
    if(!name || !department){setError('Enter a doctor name and department.');return;}
    if(slots.length!==submittedSlots.length){setError('Enter times in 24-hour format, for example 09:00, 14:30.');return;}
    if(active && (!days.length || !slots.length)){setError('Choose at least one clinic day and time for a visible doctor.');return;}
    onSave({name,department,days:[...days].sort(),slots,active,video:fields.has('video'),experience:Number(value('experience')),
      languages:value('languages'),image:value('image'),description:value('description')});
  };
  return <Modal title={doctor.id?'Edit doctor':'Add doctor'} onClose={onClose} footer={<button className="btn btn-primary" type="submit" form={formId}>Save doctor</button>}>
    <form id={formId} className="cl-form" onSubmit={submit}>
      <div className="cl-form-grid">
        <label>Doctor name<input name="name" defaultValue={doctor.name} required/></label>
        <label>Department<input name="department" defaultValue={doctor.department} required/></label>
        <label>Years of experience<input name="experience" type="number" min="0" step="1" defaultValue={doctor.experience}/></label>
        <label>Languages<input name="languages" placeholder="English, Hindi" defaultValue={doctor.languages}/></label>
        <label className="cl-wide">Photo URL<input name="image" type="url" defaultValue={doctor.image}/></label>
        <label className="cl-wide">Profile description<textarea name="description" rows="3" defaultValue={doctor.description}/></label>
      </div>
      <fieldset className="cl-studio-days"><legend>Consultation days</legend><div>{WEEKDAYS.map((day,index)=><label key={day}><input type="checkbox" checked={days.includes(index)} onChange={event=>setDays(event.target.checked?[...days,index]:days.filter(value=>value!==index))}/>{day}</label>)}</div></fieldset>
      <label>Appointment times<input name="slots" defaultValue={clinicDoctorSlots(doctor).join(', ')} placeholder="09:00, 10:30, 14:00"/></label>
      <label className="cl-check"><input name="video" type="checkbox" defaultChecked={Boolean(doctor.video)}/> Accept video consultation requests</label>
      <label className="cl-check"><input name="active" type="checkbox" defaultChecked={doctor.active!==false}/> Show in the doctor directory</label>
      {error&&<p role="alert" className="cl-form-error">{error}</p>}
    </form>
  </Modal>;
}
