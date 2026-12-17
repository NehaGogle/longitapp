import React, { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { uid } from '../data.js';
import { Modal } from '../ui.jsx';
import { StayStatus } from './StayDialogs.jsx';
import { stayCapacity, stayDateLabel, stayInventory, stayList, stayMoney, stayRate, stayRef, stayTransitions, updateStayStatus } from './stayData.js';
import { STAY_TYPES } from './stayRooms.js';

const states = ['Requested','Confirmed','Checked in','Checked out','Cancelled'];
const actions = {Confirmed:'Confirm','Checked in':'Check in','Checked out':'Check out',Cancelled:'Cancel'};

export default function StayStudio({data,onUpdate,notify}){
  const [tab,setTab] = useState('bookings');
  const [editing,setEditing] = useState(null);
  const rooms = stayList(data.rooms);
  const saveRoom = draft=>{
    const room = {...editing,...draft,id:editing.id || uid('room')};
    const label = editing.id?'Room updated':'Room added';
    onUpdate(current=>({
      ...current,
      rooms:editing.id?stayList(current.rooms).map(item=>item.id===room.id?room:item):[...stayList(current.rooms),room],
      bookings:editing.id?stayList(current.bookings).map(booking=>!booking.roomId&&booking.item===editing.name?{...booking,roomId:room.id}:booking):current.bookings
    }),label);
    setEditing(null);
    notify(label);
  };
  return <div className="sr-studio">
    <div className="sr-studio-tabs" aria-label="Front desk management"><button aria-pressed={tab==='bookings'} onClick={()=>setTab('bookings')}>Reservations</button><button aria-pressed={tab==='rooms'} onClick={()=>setTab('rooms')}>Room inventory</button></div>
    {tab==='bookings'?<StayQueue bookings={stayList(data.bookings)} onStatus={(id,status)=>{
      const label = `Stay ${status.toLowerCase()}`;
      onUpdate(current=>updateStayStatus(current,id,status),label);notify(label);
    }}/>:<section className="sr-studio-content">
      <div className="sr-studio-heading"><h4>Room inventory</h4><button className="btn btn-primary" onClick={()=>setEditing({})}><Plus size={15}/> Add room</button></div>
      {!rooms.length&&<p>Add a room type to open the booking calendar.</p>}
      {rooms.map(room=><article className="sr-studio-record sr-studio-heading" key={room.id}><div><strong>{room.name}</strong><p>{stayMoney(stayRate(room))} / night · {stayCapacity(room)} guests</p><p>{room.active===false||room.available===false?'Hidden':`${stayInventory(room)} units`}</p></div><button className="btn btn-light" aria-label={`Edit ${room.name}`} onClick={()=>setEditing(room)}>Edit</button></article>)}
    </section>}
    {editing&&<EditStayRoom room={editing} onSave={saveRoom} onClose={()=>setEditing(null)}/>}
  </div>;
}

function StayQueue({bookings,onStatus}){
  const [status,setStatus] = useState('');
  const [query,setQuery] = useState('');
  const [arrival,setArrival] = useState('');
  const filtered = bookings.filter(booking=>(!status||booking.status===status)&&(!arrival||booking.date===arrival)&&
    [booking.name,booking.item,stayRef(booking)].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>(a.date || '').localeCompare(b.date || ''));
  return <section className="sr-studio-content"><div className="sr-studio-heading"><h4>Reservations</h4><span>{filtered.length}</span></div>
    <label>Find reservation<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Guest, room or reference"/></label>
    <div className="sr-form-grid"><label>Status<select value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option>{states.map(state=><option key={state}>{state}</option>)}</select></label><label>Arrival<input type="date" value={arrival} onChange={event=>setArrival(event.target.value)}/></label></div>
    {!filtered.length&&<p>{bookings.length?'No reservations match these filters.':'Bookings from your website preview will appear here.'}</p>}
    {filtered.map(booking=><StayQueueItem key={booking.id} booking={booking} onStatus={onStatus}/>)}
  </section>;
}

function StayQueueItem({booking,onStatus}){
  const [confirm,setConfirm] = useState(false);
  const moves = stayTransitions(booking.status);
  return <article className="sr-studio-record"><div className="sr-studio-heading"><strong>{booking.name || 'Guest'}</strong><StayStatus booking={booking}/></div>
    <p>{booking.item} · {booking.guests || 1} guests</p><p>{stayDateLabel(booking.date)} → {stayDateLabel(booking.endDate)}</p><p>{stayRef(booking)}</p>
    {booking.total!=null&&<p>{stayMoney(booking.total)}</p>}{booking.email&&<p>{booking.email}</p>}{booking.notes&&<p>{booking.notes}</p>}
    {moves.length>0&&<div className="sr-actions">{confirm?<>
      <button className="btn btn-light" onClick={()=>setConfirm(false)}>Keep stay</button><button className="btn btn-danger" onClick={()=>{onStatus(booking.id,'Cancelled');setConfirm(false);}}>Confirm cancellation</button>
    </>:moves.map(status=><button key={status} className={`btn ${status==='Cancelled'?'btn-light':'btn-primary'}`} onClick={()=>status==='Cancelled'?setConfirm(true):onStatus(booking.id,status)}>{actions[status]}</button>)}</div>}
  </article>;
}

function EditStayRoom({room,onSave,onClose}){
  const formId = useId();
  const [error,setError] = useState('');
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = name=>String(fields.get(name) || '').trim();
    if(!value('name')){setError('Enter a room name.');return;}
    const active = fields.has('active');
    onSave({name:value('name'),type:value('type'),rate:Number(value('rate')),capacity:Number(value('capacity')),inventory:Number(value('inventory')),
      beds:value('beds'),view:value('view'),size:Number(value('size')),image:value('image'),description:value('description'),amenities:value('amenities').split(',').map(item=>item.trim()).filter(Boolean),active,available:active});
  };
  return <Modal title={room.id?'Edit room':'Add room'} onClose={onClose} footer={<button className="btn btn-primary" type="submit" form={formId}>Save room</button>}>
    <form className="sr-form" id={formId} onSubmit={submit}>
      <div className="sr-form-grid"><label>Room name<input name="name" required defaultValue={room.name}/></label><label>Room category<select name="type" defaultValue={room.type || 'Rooms'}>{STAY_TYPES.map(type=><option key={type}>{type}</option>)}</select></label>
        <label>Nightly rate (₹)<input name="rate" type="number" required min="0" defaultValue={stayRate(room)}/></label><label>Available units<input name="inventory" type="number" required min="0" step="1" defaultValue={stayInventory(room)}/></label>
        <label>Guest capacity<input name="capacity" type="number" required min="1" max="12" step="1" defaultValue={stayCapacity(room)}/></label><label>Size (m²)<input name="size" type="number" min="0" defaultValue={room.size}/></label>
        <label>Bed configuration<input name="beds" defaultValue={room.beds}/></label><label>View<input name="view" defaultValue={room.view}/></label></div>
      <label>Photo URL<input name="image" defaultValue={room.image}/></label><label>Amenities<input name="amenities" defaultValue={stayList(room.amenities).join(', ')} placeholder="Breakfast, Wi-Fi, sea view"/></label>
      <label>Description<textarea name="description" rows={2} defaultValue={room.description}/></label><label className="sr-check"><input type="checkbox" name="active" defaultChecked={room.active!==false&&room.available!==false}/> List room on website</label>
      {error&&<p className="sr-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}
