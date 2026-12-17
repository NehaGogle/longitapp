import React, { useId, useRef, useState } from 'react';
import { CalendarDays, Check, Clock3, Clipboard, Stethoscope } from 'lucide-react';
import { Modal } from '../ui.jsx';
import {
  appointmentCanChange, appointmentRef, appointmentStatus, availableClinicSlots,
  CLINIC_TEAM, clinicDate, clinicDays, clinicModes, labelClinicDate, nextClinicDay, VISIT_MODES, WEEKDAYS
} from './clinicData.js';

export function ClinicPortrait({doctor}){
  if(Number.isInteger(doctor.portrait) && doctor.portrait>=0 && doctor.portrait<6 && !doctor.image){
    const x = (doctor.portrait%3)*50;
    const y = Math.floor(doctor.portrait/3)*100;
    return <span className="cl-portrait cl-portrait-sheet" aria-hidden="true" style={{backgroundImage:`url(${CLINIC_TEAM})`,backgroundPosition:`${x}% ${y}%`}}/>;
  }
  return <span className="cl-portrait" aria-hidden="true">{doctor.image?<img src={doctor.image} alt="" loading="lazy"/>:<Stethoscope size={29}/>}</span>;
}

export function ClinicStatus({record}){
  const status = appointmentStatus(record);
  return <span className="cl-status" data-status={status}>{status}</span>;
}

export function ClinicDoctorProfile({doctor,opening,onBook,onClose}){
  return <Modal title={doctor.name} subtitle={doctor.department} onClose={onClose} footer={<button className="cl-button" onClick={onBook}><CalendarDays size={17}/> Book appointment</button>}>
    <div className="cl-profile">
      <ClinicPortrait doctor={doctor}/>
      <div>
        {doctor.description&&<p>{doctor.description}</p>}
        <dl className="cl-facts">
          {Number(doctor.experience)>0&&<div><dt>Experience</dt><dd>{doctor.experience} years</dd></div>}
          {doctor.languages&&<div><dt>Languages</dt><dd>{doctor.languages}</dd></div>}
          <div><dt>Consultation days</dt><dd>{clinicDays(doctor).map(day=>WEEKDAYS[day]).join(', ') || 'Schedule unavailable'}</dd></div>
          <div><dt>Next opening</dt><dd>{opening?labelClinicDate(opening):'Check with reception'}</dd></div>
          <div><dt>Consultations</dt><dd>{clinicModes(doctor).join(' · ')}</dd></div>
        </dl>
      </div>
    </div>
  </Modal>;
}

export function ClinicBooking({doctors,appointments,initialDoctor,initialMode,appointment,isDemo,onSubmit,onClose}){
  const formId = useId();
  const [doctorId,setDoctorId] = useState(initialDoctor?.id || appointment?.doctorId || doctors.find(doctor=>clinicModes(doctor).includes(initialMode))?.id || doctors[0]?.id || '');
  const [date,setDate] = useState('');
  const [time,setTime] = useState('');
  const [mode,setMode] = useState(appointment?.mode || initialMode || VISIT_MODES[0]);
  const [error,setError] = useState('');
  const doctor = doctors.find(item=>item.id===doctorId);
  const modes = clinicModes(doctor);
  const visitMode = modes.includes(mode) ? mode : modes[0];
  const slots = availableClinicSlots(doctor,date,appointments,appointment?.id);
  const selectedTime = slots.includes(time)?time:slots[0] || '';
  const opening = nextClinicDay(doctor,appointments,appointment?.id);

  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const patient = appointment?.patient || appointment?.name || String(fields.get('patient') || '').trim();
    if(!patient){setError('Enter the patient name.');return;}
    const email = appointment?.email || String(fields.get('email') || '').trim();
    const phone = appointment?.phone || String(fields.get('phone') || '').trim();
    if(!selectedTime){setError('Choose an available date and time.');return;}
    if(appointment?.date===date && appointment.time===selectedTime && (appointment.mode || VISIT_MODES[0])===visitMode){setError('Choose a different time or appointment type.');return;}
    if(!onSubmit({id:appointment?.id,doctorId,date,time:selectedTime,mode:visitMode,patient,email,phone})) setError('That slot is no longer available. Choose another time.');
  };

  return <Modal title={appointment?'Reschedule appointment':'Book an appointment'} onClose={onClose} footer={<button className="cl-button" type="submit" form={formId}>{appointment?'Request new time':'Confirm appointment'}</button>}>
    <form id={formId} className="cl-form" onSubmit={submit}>
      <div className="cl-form-grid">
        <label>Doctor<select value={doctorId} required disabled={Boolean(appointment)} onChange={event=>{setDoctorId(event.target.value);setTime('');setError('')}}><option value="">Choose a doctor</option>{doctors.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label>Appointment type<select value={visitMode} onChange={event=>{setMode(event.target.value);setError('')}}>{modes.map(value=><option key={value}>{value}</option>)}</select></label>
      </div>
      <div className="cl-form-grid">
        <label>Date<input type="date" value={date} min={clinicDate()} required onChange={event=>{setDate(event.target.value);setTime('');setError('')}}/></label>
        {opening&&<button type="button" className="cl-link cl-next-opening" onClick={()=>{setDate(opening);setTime('');setError('')}}>Next opening · {labelClinicDate(opening)}</button>}
      </div>
      {date&&<fieldset className="cl-slot-picker"><legend>Available times</legend>
        {slots.length ? <div>{slots.map(slot=><button className="cl-slot" type="button" key={slot} aria-pressed={selectedTime===slot} onClick={()=>{setTime(slot);setError('')}}>{slot}</button>)}</div> : <p>No times are available on this date. Choose a different day.</p>}
      </fieldset>}
      {!appointment&&<div className="cl-form-grid"><label className="cl-wide">Patient name<input name="patient" autoComplete="name" required placeholder="Full name"/></label>
        <label>Phone (optional)<input name="phone" type="tel" autoComplete="tel" placeholder="Phone number"/></label>
        <label>Email (optional)<input name="email" type="email" autoComplete="email" placeholder="name@example.com"/></label></div>}
      <p className="cl-form-hint">{isDemo?'Use sample details. This demo saves the request in this browser.':'Your selected time is a request for the team to review.'}</p>
      {error&&<p className="cl-form-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

function AppointmentFacts({record}){
  return <dl className="cl-facts cl-appointment-facts">
    <div><dt>Doctor</dt><dd>{record.doctor}</dd></div><div><dt>Department</dt><dd>{record.department || 'Consultation'}</dd></div>
    <div><dt>Requested date and time</dt><dd>{labelClinicDate(record.date)} · {record.time}</dd></div>
    <div><dt>Appointment type</dt><dd>{record.mode || VISIT_MODES[0]}</dd></div>
  </dl>;
}

export function ClinicReceipt({record,onManage,onClose}){
  const referenceField = useRef(null);
  const [copied,setCopied] = useState(false);
  const reference = appointmentRef(record);
  const copy = async()=>{
    try {
      if(!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(reference);
      setCopied(true);
    } catch { referenceField.current?.select(); }
  };
  return <Modal title="Appointment requested" onClose={onClose} footer={<button className="cl-button" onClick={()=>onManage(reference)}>Manage this appointment</button>}>
    <div className="cl-receipt"><div className="cl-receipt-lead"><span><Check size={21}/></span><p>Your requested time is recorded. Keep the booking reference to check its status or make changes.</p></div>
      <div className="cl-reference"><label>Booking reference<input ref={referenceField} value={reference} readOnly/></label><button className="cl-button cl-outline" onClick={copy}><Clipboard size={16}/>{copied?'Copied':'Copy reference'}</button></div>
      <AppointmentFacts record={record}/>
    </div>
  </Modal>;
}

export function ClinicTracker({appointments,initialReference='',onReschedule,onCancel,onClose}){
  const [reference,setReference] = useState(initialReference);
  const [searched,setSearched] = useState(initialReference);
  const [confirmCancel,setConfirmCancel] = useState(false);
  const record = searched && appointments.find(item=>appointmentRef(item)?.toUpperCase()===searched.toUpperCase());
  return <Modal title="Manage appointment" onClose={onClose}>
    <form className="cl-reference cl-tracker-search" onSubmit={event=>{event.preventDefault();setSearched(reference.trim());setConfirmCancel(false)}}>
      <label>Booking reference<input required value={reference} placeholder="Enter your booking reference" onChange={event=>setReference(event.target.value)}/></label>
      <button className="cl-button" type="submit">Find appointment</button>
    </form>
    {searched&&!record&&<p className="cl-form-error" role="alert">No appointment matches this reference in this browser.</p>}
    {record&&<div className="cl-tracked"><div><b>{appointmentRef(record)}</b><ClinicStatus record={record}/></div><AppointmentFacts record={record}/>
      {appointmentCanChange(record)&&<div className="cl-actions">
        <button className="cl-button cl-outline" onClick={()=>onReschedule(record)}><Clock3 size={16}/> Reschedule</button>
        {!confirmCancel&&<button className="cl-danger" onClick={()=>setConfirmCancel(true)}>Cancel appointment</button>}
      </div>}
      {confirmCancel&&appointmentCanChange(record)&&<div className="cl-cancel-prompt"><p>Cancel this appointment request?</p><div className="cl-actions"><button className="cl-button cl-outline" onClick={()=>setConfirmCancel(false)}>Keep appointment</button><button className="cl-danger" onClick={()=>{onCancel(record);setConfirmCancel(false)}}>Confirm cancellation</button></div></div>}
    </div>}
  </Modal>;
}
