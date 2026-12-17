import React, { useId, useState } from 'react';
import { CalendarDays, Check, Clipboard, Clock3, Scissors, Sparkles, UserRound } from 'lucide-react';
import { Modal } from '../ui.jsx';
import { WEEKDAYS } from '../clinic/clinicData.js';
import { artistDays, artistOffers, beautyCanChange, beautyDate, beautyDateLabel, beautyMoney, beautyReference, beautySlots, nextBeautyDate, serviceMinutes } from './beautyData.js';

export function BeautyPhoto({item,portrait=false}){
  const src = item.image || (Number.isInteger(item.photo)?`${import.meta.env.BASE_URL}beauty/editorial-${item.photo}.jpg`:'');
  return <div className={portrait?'by-portrait':'by-photo'}>{src?<img src={src} alt={item.name} loading="lazy"/>:portrait?<UserRound size={25}/>:<Scissors size={27}/>}</div>;
}

export function BeautyStatus({record}){
  return <span className="by-status" data-status={record.status}>{record.status || 'Confirmed'}</span>;
}

export function ServiceDetails({service,onBook,onClose}){
  return <Modal title={service.name} subtitle={`${service.category || 'Salon service'} · ${serviceMinutes(service)} min · ${beautyMoney(service.price)}`} onClose={onClose} footer={<button className="by-button" onClick={onBook}><CalendarDays size={17}/> Book now</button>}>
    <div className="by-service-detail"><BeautyPhoto item={service}/><p>{service.description}</p></div>
  </Modal>;
}

export function ArtistDetails({artist,services,onBook,onClose}){
  const offers = services.filter(service=>artistOffers(artist,service));
  return <Modal title={artist.name} subtitle={artist.role} onClose={onClose} footer={offers.length>0&&<button className="by-button" onClick={onBook}>Book with {artist.name}</button>}>
    <div className="by-profile"><BeautyPhoto item={artist} portrait/><div><p>{artist.description}</p><dl className="by-facts"><div><dt>Working days</dt><dd>{artistDays(artist).map(day=>WEEKDAYS[day]).join(' · ') || 'No days listed'}</dd></div><div><dt>Services</dt><dd>{offers.map(service=>service.name).join(', ') || 'No services listed'}</dd></div></dl></div></div>
  </Modal>;
}

export function BeautyBooking({services,artists,appointments,initialService,initialArtist,previous,onBook,onClose}){
  const formId = useId();
  const [serviceId,setServiceId] = useState(initialService?.id || services.find(service=>initialArtist&&artistOffers(initialArtist,service))?.id || services[0]?.id || '');
  const [artistId,setArtistId] = useState(initialArtist?.id || '');
  const [date,setDate] = useState('');
  const [time,setTime] = useState('');
  const [error,setError] = useState('');
  const service = services.find(item=>item.id===serviceId);
  const availableArtists = service?artists.filter(artist=>artistOffers(artist,service)):[];
  const artist = availableArtists.find(item=>item.id===artistId) || availableArtists[0];
  const duration = previous?.duration || serviceMinutes(service);
  const scheduledService = service&&{...service,duration};
  const times = beautySlots(artist,scheduledService,date,appointments,previous?.id);
  const next = nextBeautyDate(artist,scheduledService,appointments,previous?.id);
  const selected = times.includes(time)?time:times[0] || '';
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = previous?.name || String(fields.get('name') || '').trim();
    if(!name || !selected || !artist){setError('Choose a service, artist and available time.');return;}
    if(previous?.date===date&&previous.time===selected&&previous.artistId===artist.id){setError('Choose a different date, time or artist.');return;}
    const details = {id:previous?.id,serviceId,artistId:artist.id,date,time:selected,name,
      email:previous?.email || String(fields.get('email') || '').trim(),
      phone:previous?.phone || String(fields.get('phone') || '').trim(),
      notes:previous?.notes || String(fields.get('notes') || '').trim()};
    if(!onBook(details)) setError('That time is no longer available. Choose another slot.');
  };
  const clearTime = ()=>{setTime('');setError('');};
  return <Modal title={previous?'Reschedule appointment':'Book your visit'} onClose={onClose} footer={<button className="by-button" type="submit" form={formId}>{previous?'Save new time':'Confirm booking'}</button>}>
    <form className="by-form" id={formId} onSubmit={submit}>
      <div className="by-form-grid"><label>Service<select value={serviceId} disabled={Boolean(previous)} required onChange={event=>{setServiceId(event.target.value);clearTime();}}><option value="">Select a service</option>{services.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Artist<select value={artist?.id || ''} required onChange={event=>{setArtistId(event.target.value);clearTime();}}><option value="">Select an artist</option>{availableArtists.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
      <div className="by-form-grid"><label>Date<input type="date" min={beautyDate()} required value={date} onChange={event=>{setDate(event.target.value);clearTime();}}/></label>
        {next&&<button type="button" className="by-link by-next" onClick={()=>{setDate(next);clearTime();}}>Next opening · {beautyDateLabel(next)}</button>}</div>
      {date&&<fieldset className="by-slots"><legend>Available times</legend>{times.length?times.map(value=><button type="button" key={value} aria-pressed={value===selected} onClick={()=>{setTime(value);setError('');}}>{value}</button>):<p>No times for this visit. Try another date or artist.</p>}</fieldset>}
      {!previous&&<><div className="by-form-grid"><label className="by-wide">Your name<input name="name" autoComplete="name" placeholder="Full name" required/></label><label>Email (optional)<input name="email" type="email" autoComplete="email"/></label><label>Phone (optional)<input name="phone" type="tel" autoComplete="tel"/></label></div><label>Visit notes (optional)<textarea name="notes" rows={2} placeholder="Anything you would like your artist to know"/></label></>}
      {service&&<div className="by-total"><span><Clock3 size={16}/> {duration} min</span><strong>{beautyMoney(previous?.price ?? service.price)}</strong></div>}
      <small>Use sample details. This demo saves the appointment in your browser.</small>{error&&<p className="by-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

function AppointmentDetails({record}){
  return <dl className="by-facts by-visit-facts"><div><dt>Service</dt><dd>{record.item}</dd></div><div><dt>Artist</dt><dd>{record.staff || 'To be assigned'}</dd></div><div><dt>Visit</dt><dd>{beautyDateLabel(record.date)}{record.time?` · ${record.time}`:''}</dd></div>
    {record.duration&&<div><dt>Duration</dt><dd>{record.duration} min</dd></div>}{record.price!=null&&<div><dt>Service price</dt><dd>{beautyMoney(record.price)}</dd></div>}
  </dl>;
}

export function BeautyReceipt({record,onManage,onClose}){
  const [copied,setCopied] = useState(false);
  const reference = beautyReference(record);
  const copy = async event=>{
    const input = event.currentTarget.parentElement.querySelector('input');
    try {await navigator.clipboard.writeText(reference);setCopied(true);} catch {input?.select();}
  };
  return <Modal title="Visit confirmed" onClose={onClose} footer={<button className="by-button" onClick={()=>onManage(reference)}>Manage this visit</button>}>
    <div className="by-form"><div className="by-receipt-intro"><Check size={20}/><p>Keep your reference to check or change your visit.</p></div><div className="by-reference"><label>Booking reference<input value={reference} readOnly/></label><button className="by-button by-secondary" onClick={copy}><Clipboard size={15}/>{copied?'Copied':'Copy'}</button></div><AppointmentDetails record={record}/></div>
  </Modal>;
}

export function BeautyTracker({appointments,initialReference='',onReschedule,onCancel,onClose}){
  const [input,setInput] = useState(initialReference);
  const [search,setSearch] = useState(initialReference);
  const [cancel,setCancel] = useState(false);
  const record = search&&appointments.find(item=>beautyReference(item)?.toUpperCase()===search.toUpperCase());
  const changeable = beautyCanChange(record)&&record.date>=beautyDate();
  return <Modal title="Manage appointment" onClose={onClose}>
    <form className="by-reference" onSubmit={event=>{event.preventDefault();setSearch(input.trim());setCancel(false);}}><label>Booking reference<input value={input} onChange={event=>setInput(event.target.value)} placeholder="Enter your reference" required/></label><button className="by-button" type="submit">Find visit</button></form>
    {search&&!record&&<p className="by-error" role="alert">No appointment matches this reference in this browser.</p>}
    {record&&<div className="by-tracked"><div><strong>{beautyReference(record)}</strong><BeautyStatus record={record}/></div><AppointmentDetails record={record}/>
      {changeable&&<div className="by-actions">{cancel?<button className="by-button by-secondary" onClick={()=>setCancel(false)}>Keep visit</button>:<button className="by-button by-secondary" onClick={()=>onReschedule(record)}>Reschedule</button>}
        <button className="by-button by-secondary" onClick={()=>{if(!cancel){setCancel(true);return;}onCancel(record);setCancel(false);}}>{cancel?'Confirm cancellation':'Cancel visit'}</button></div>}
    </div>}
  </Modal>;
}
