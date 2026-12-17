import React, { useId, useState } from 'react';
import { BedDouble, CalendarDays, Check, Clipboard, Maximize2, Users } from 'lucide-react';
import { Modal } from '../ui.jsx';
import { addStayDays, availableStayUnits, nightCount, stayCapacity, stayDateLabel, stayList, stayMoney, stayRate, stayRef, stayToday } from './stayData.js';

export function StayRoomPhoto({room}){
  const image = room.image || (Number.isInteger(room.photo)?`${import.meta.env.BASE_URL}stays/room-${room.photo+1}.jpg`:'');
  return <div className="sr-room-photo">{image?<img src={image} alt={room.name} loading="lazy"/>:<BedDouble size={33} aria-hidden="true"/>}</div>;
}

export function StayStatus({booking}){
  return <span className="sr-status" data-status={booking.status}>{booking.status}</span>;
}

export function StayDateFields({values,onChange,maxGuests=12}){
  return <>
    <label><span><CalendarDays size={16}/> Check-in</span><input type="date" aria-label="Check-in" min={stayToday()} required value={values.date} onChange={event=>onChange('date',event.target.value)}/></label>
    <label><span><CalendarDays size={16}/> Check-out</span><input type="date" aria-label="Check-out" min={addStayDays(values.date,1) || addStayDays(stayToday(),1)} required value={values.endDate} onChange={event=>onChange('endDate',event.target.value)}/></label>
    <label><span><Users size={16}/> Guests</span><select aria-label="Guests" value={values.guests} onChange={event=>onChange('guests',event.target.value)}>{Array.from({length:maxGuests},(_,index)=><option value={index+1} key={index}>{index+1} {index?'guests':'guest'}</option>)}</select></label>
  </>;
}

export function StayRoomDetails({room,selected,onBook,onCompare,onClose}){
  return <Modal title={room.name} subtitle={`${room.view || room.type || 'Stay'} · ${stayMoney(stayRate(room))} per night`} onClose={onClose} footer={<>
    <button className="sr-button sr-secondary" aria-pressed={selected} onClick={onCompare}>{selected?'Remove from comparison':'Compare room'}</button><button className="sr-button" onClick={onBook}>Book now</button>
  </>}>
    <div className="sr-room-detail"><StayRoomPhoto room={room}/><div className="sr-room-specs"><span><Users size={16}/> Up to {stayCapacity(room)} guests</span>{room.size>0&&<span><Maximize2 size={16}/> {room.size} m²</span>}{room.beds&&<span><BedDouble size={16}/> {room.beds}</span>}</div><p>{room.description}</p>
      <ul className="sr-amenity-list">{stayList(room.amenities).map(amenity=><li key={amenity}>{amenity}</li>)}</ul>
    </div>
  </Modal>;
}

export function StayComparison({rooms,onBook,onClose}){
  return <Modal title="Compare rooms" width={790} onClose={onClose}>
    <div className="sr-comparison">{rooms.map(room=><article key={room.id}><StayRoomPhoto room={room}/><div><h4>{room.name}</h4><dl className="sr-facts"><div><dt>Nightly rate</dt><dd>{stayMoney(stayRate(room))}</dd></div><div><dt>Capacity</dt><dd>{stayCapacity(room)} guests</dd></div>{room.beds&&<div><dt>Beds</dt><dd>{room.beds}</dd></div>}{room.view&&<div><dt>View</dt><dd>{room.view}</dd></div>}{room.size>0&&<div><dt>Room size</dt><dd>{room.size} m²</dd></div>}<div><dt>Amenities</dt><dd>{stayList(room.amenities).join(' · ')}</dd></div></dl><button className="sr-button" onClick={()=>onBook(room.id)}>Select {room.name}</button></div></article>)}</div>
  </Modal>;
}

export function StayBooking({room,filters,bookings,onBook,onClose}){
  const formId = useId();
  const [values,setValues] = useState({date:filters.date,endDate:filters.endDate,guests:String(Math.min(Number(filters.guests) || 1,stayCapacity(room)))});
  const [error,setError] = useState('');
  const nights = nightCount(values.date,values.endDate);
  const available = availableStayUnits(room,values.date,values.endDate,bookings)>0;
  const rate = stayRate(room);
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') || '').trim();
    if(!name || !nights || !available){setError('Enter a guest name and choose available dates.');return;}
    const details = {...values,roomId:room.id,name,email:String(fields.get('email') || '').trim(),notes:String(fields.get('notes') || '').trim()};
    if(!onBook(details)) setError('This room is no longer available for the selected stay.');
  };
  return <Modal title="Reserve your stay" subtitle={room.name} onClose={onClose} footer={<button className="sr-button" type="submit" form={formId} disabled={!available}>Confirm booking</button>}>
    <form className="sr-form" id={formId} onSubmit={submit}>
      <div className="sr-form-dates"><StayDateFields values={values} maxGuests={stayCapacity(room)} onChange={(key,value)=>{setValues({...values,[key]:value});setError('');}}/></div>
      {nights>0&&!available&&<p className="sr-error" role="alert">This room is sold out for your selected dates.</p>}
      <div className="sr-form-grid"><label>Primary guest<input name="name" autoComplete="name" required placeholder="Full name"/></label><label>Email (optional)<input name="email" type="email" autoComplete="email" placeholder="name@example.com"/></label></div>
      <label>Stay requests (optional)<textarea name="notes" rows={2} placeholder="Share an arrival time or special request"/></label>
      <div className="sr-price-summary"><span>{stayMoney(rate)} × {nights || '–'} {nights===1?'night':'nights'}</span><strong>{nights?stayMoney(rate*nights):'Select dates for total'}</strong></div>
      <small>Use sample details. This demo saves the booking in your browser.</small>
      {error&&<p className="sr-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

function StayFacts({booking}){
  return <dl className="sr-facts sr-booking-facts">
    <div><dt>Room</dt><dd>{booking.item}</dd></div><div><dt>Guests</dt><dd>{booking.guests || 1}</dd></div>
    <div><dt>Check-in</dt><dd>{stayDateLabel(booking.date)}</dd></div><div><dt>Check-out</dt><dd>{stayDateLabel(booking.endDate)}</dd></div>
    {booking.total!=null&&<div><dt>Stay total</dt><dd>{stayMoney(booking.total)}</dd></div>}
  </dl>;
}

export function StayReceipt({booking,onTrack,onClose}){
  const [copied,setCopied] = useState(false);
  const reference = stayRef(booking);
  const copy = async event=>{
    const input = event.currentTarget.parentElement.querySelector('input');
    try {await navigator.clipboard.writeText(reference);setCopied(true);} catch {input?.select();}
  };
  return <Modal title="Stay confirmed" onClose={onClose} footer={<button className="sr-button" onClick={()=>onTrack(reference)}>Manage this stay</button>}>
    <div className="sr-form"><div className="sr-receipt-intro"><Check size={22}/><p>Keep your reference to check the details of your stay.</p></div>
      <div className="sr-reference"><label>Booking reference<input value={reference} readOnly/></label><button className="sr-button sr-secondary" onClick={copy}><Clipboard size={16}/>{copied?'Copied':'Copy'}</button></div><StayFacts booking={booking}/></div>
  </Modal>;
}

export function StayTracker({bookings,initialReference='',onCancel,onClose}){
  const [reference,setReference] = useState(initialReference);
  const [search,setSearch] = useState(initialReference);
  const [confirm,setConfirm] = useState(false);
  const booking = search&&stayList(bookings).find(item=>stayRef(item)?.toUpperCase()===search.toUpperCase());
  const cancellable = booking&&['Requested','Confirmed'].includes(booking.status)&&booking.date>=stayToday();
  return <Modal title="Manage your stay" onClose={onClose}>
    <form className="sr-reference" onSubmit={event=>{event.preventDefault();setSearch(reference.trim());setConfirm(false);}}>
      <label>Booking reference<input value={reference} onChange={event=>setReference(event.target.value)} placeholder="Enter your reference" required/></label><button className="sr-button" type="submit">Find booking</button>
    </form>
    {search&&!booking&&<p className="sr-error" role="alert">No stay matches this reference in this browser.</p>}
    {booking&&<div className="sr-stay-result"><div><strong>{stayRef(booking)}</strong><StayStatus booking={booking}/></div><StayFacts booking={booking}/>
      {cancellable&&<div className="sr-actions">{confirm&&<button className="sr-button sr-secondary" onClick={()=>setConfirm(false)}>Keep stay</button>}
        <button className="sr-button sr-secondary" onClick={()=>{if(!confirm){setConfirm(true);return;}onCancel(booking.id);setConfirm(false);}}>{confirm?'Confirm cancellation':'Cancel stay'}</button></div>}
    </div>}
  </Modal>;
}
