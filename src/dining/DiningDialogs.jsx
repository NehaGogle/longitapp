import React, { useId, useState } from 'react';
import { Check, Clipboard, Minus, Plus, ShoppingBag, Utensils } from 'lucide-react';
import { Modal } from '../ui.jsx';
import {
  DELIVERY_FEE, diningCurrency, diningDate, diningLineItems, diningList, diningRef, diningStock, diningTransitions,
  displayDiningDate, tableAvailability
} from './diningData.js';

export function DishPhoto({dish}){
  const source = dish.image || (Number.isInteger(dish.photo)?`${import.meta.env.BASE_URL}dining/dish-${dish.photo+1}.jpg`:'');
  return <div className="di-food-photo">{source?<img src={source} alt={dish.name} loading="lazy"/>:<Utensils size={30} aria-hidden="true"/>}</div>;
}

export function DiningStatus({record}){
  return <span className="di-status" data-state={record.status}>{record.status}</span>;
}

export function DiningDishDetails({dish,onAdd,onClose}){
  const available = diningStock(dish)>0;
  return <Modal title={dish.name} subtitle={`${dish.category || 'Menu'} · ${diningCurrency(dish.price)}`} width={460} onClose={onClose} footer={onAdd&&<button className="di-button" disabled={!available} onClick={onAdd}><Plus size={16}/>{available?'Add to bag':'Sold out'}</button>}>
    <div className="di-dish-details"><DishPhoto dish={dish}/>{dish.diet&&<span className="di-diet">{dish.diet}</span>}<p>{dish.description}</p><small>Ask the team about ingredients and dietary requirements.</small></div>
  </Modal>;
}

export function DiningOrder({data,onQuantity,onSubmit,onClose}){
  const formId = useId();
  const [method,setMethod] = useState('Pickup');
  const [error,setError] = useState('');
  const lines = diningLineItems(data);
  const invalid = lines.some(line=>!line.dish || diningStock(line.dish)<line.qty);
  const fee = method==='Delivery'?DELIVERY_FEE:0;
  const subtotal = lines.reduce((sum,line)=>sum+line.price*line.qty,0);
  const submit = event=>{
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const details = {method,name:String(values.get('name') || '').trim(),email:String(values.get('email') || '').trim(),
      address:String(values.get('address') || '').trim(),notes:String(values.get('notes') || '').trim()};
    if(!details.name || (method==='Delivery' && !details.address)){setError('Enter your name and any required delivery details.');return;}
    if(!onSubmit(details)) setError('Some items changed. Check quantities and try again.');
  };
  return <Modal title="Your order" subtitle="Demo checkout" onClose={onClose} footer={lines.length>0&&<button className="di-button" type="submit" form={formId} disabled={invalid}>Place demo order · {diningCurrency(subtotal+fee)}</button>}>
    {lines.length===0 ? <div className="di-empty"><ShoppingBag size={25}/><p>Your bag is empty.</p><button className="di-button di-secondary" onClick={onClose}>Back to the menu</button></div> :
      <form className="di-form" id={formId} onSubmit={submit}>
        <div className="di-order-lines">{lines.map(line=><div key={line.id}><div><strong>{line.name}</strong><small>{!line.dish||diningStock(line.dish)<line.qty?'Quantity unavailable':diningCurrency(line.price)}</small></div><div className="di-qty"><button type="button" aria-label={`Remove one ${line.name}`} onClick={()=>onQuantity(line.id,-1)}><Minus size={15}/></button><span>{line.qty}</span><button type="button" aria-label={`Add one ${line.name}`} disabled={!line.dish||line.qty>=Math.min(20,diningStock(line.dish))} onClick={()=>onQuantity(line.id,1)}><Plus size={15}/></button></div></div>)}</div>
        <label>Order type<select value={method} onChange={event=>{setMethod(event.target.value);setError('');}}><option>Pickup</option><option>Delivery</option></select></label>
        <div className="di-form-grid"><label>Your name<input name="name" autoComplete="name" required/></label><label>Email<input type="email" name="email" autoComplete="email" required/></label></div>
        {method==='Delivery'&&<label>Delivery address<textarea name="address" rows={2} required/></label>}
        <label>Order notes (optional)<textarea name="notes" rows={2}/></label>
        <dl className="di-totals"><div><dt>Subtotal</dt><dd>{diningCurrency(subtotal)}</dd></div><div><dt>{method==='Delivery'?'Delivery fee':'Pickup'}</dt><dd>{fee?diningCurrency(fee):'Free'}</dd></div></dl>
        <small>Use sample details. This demo saves the order in your browser and takes no payment.</small>
        {error&&<p className="di-error" role="alert">{error}</p>}
      </form>}
  </Modal>;
}

export function DiningReservation({reservations,onSubmit,onClose}){
  const formId = useId();
  const [date,setDate] = useState('');
  const [time,setTime] = useState('');
  const [guests,setGuests] = useState('2');
  const [error,setError] = useState('');
  const slots = tableAvailability(date,Number(guests),reservations);
  const selected = slots.includes(time)?time:slots[0] || '';
  const submit = event=>{
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get('name') || '').trim();
    if(!name || !date){setError('Enter your name and choose a reservation date.');return;}
    if(!selected){setError('Choose a date with an available time.');return;}
    const details = {name,date,time:selected,guests,phone:String(values.get('phone') || '').trim(),notes:String(values.get('notes') || '').trim()};
    if(!onSubmit(details)) setError('That time has just filled up. Choose another seating.');
  };
  return <Modal title="Table reservation" subtitle="Request a table for up to 8 guests" onClose={onClose} footer={<button className="di-button" type="submit" form={formId}>Request table</button>}>
    <form className="di-form" id={formId} onSubmit={submit}>
      <div className="di-form-grid"><label>Date<input type="date" min={diningDate()} value={date} onChange={event=>{setDate(event.target.value);setTime('');setError('');}}/></label><label>Guests<select value={guests} onChange={event=>{setGuests(event.target.value);setError('');}}>{Array.from({length:8},(_,index)=><option key={index}>{index+1}</option>)}</select></label></div>
      {date&&<fieldset className="di-times"><legend>Available seatings</legend>{slots.length ? slots.map(slot=><button type="button" key={slot} aria-pressed={slot===selected} onClick={()=>{setTime(slot);setError('');}}>{slot}</button>):<p>No seatings available. Try another date or party size.</p>}</fieldset>}
      <div className="di-form-grid"><label>Name<input name="name" autoComplete="name"/></label><label>Phone (optional)<input type="tel" name="phone" autoComplete="tel"/></label></div>
      <label>Seating request (optional)<textarea name="notes" rows={2} placeholder="Patio, high chair or special occasion"/></label>
      <small>Your booking is a request until confirmed. Save your reference to check its status.</small>
      {error&&<p className="di-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

function DiningFacts({type,record}){
  return <dl className="di-totals">{type==='orders'?<><div><dt>Order type</dt><dd>{record.method || 'Pickup'}</dd></div><div><dt>Items</dt><dd>{diningList(record.items).map(item=>`${item.qty} × ${item.name}`).join(', ')}</dd></div><div><dt>Total</dt><dd>{diningCurrency(record.total)}</dd></div></>:<><div><dt>Table for</dt><dd>{record.guests} guests</dd></div><div><dt>Requested seating</dt><dd>{displayDiningDate(record.date)} · {record.time}</dd></div></>}</dl>;
}

export function DiningReceipt({type,record,onTrack,onClose}){
  const [copied,setCopied] = useState(false);
  const reference = diningRef(record);
  const copy = async event=>{
    const input = event.currentTarget.parentElement.querySelector('input');
    try {await navigator.clipboard.writeText(reference);setCopied(true);} catch {input?.select();}
  };
  return <Modal title={type==='orders'?'Order placed':'Table requested'} onClose={onClose} footer={<button className="di-button" onClick={()=>onTrack(reference)}>Track this {type==='orders'?'order':'reservation'}</button>}>
    <div className="di-form"><div className="di-receipt-intro"><Check size={20}/><p>Keep your reference to check the status.</p></div><div className="di-reference"><label>Reference<input value={reference} readOnly/></label><button className="di-button di-secondary" onClick={copy}><Clipboard size={15}/>{copied?'Copied':'Copy'}</button></div><DiningFacts type={type} record={record}/></div>
  </Modal>;
}

export function DiningTracker({data,initialReference='',onCancel,onClose}){
  const [input,setInput] = useState(initialReference);
  const [searched,setSearched] = useState(initialReference);
  const [confirm,setConfirm] = useState(false);
  const find = records=>diningList(records).find(record=>diningRef(record)?.toUpperCase()===searched.toUpperCase());
  const order = searched&&find(data.orders);
  const reservation = searched&&!order&&find(data.reservations);
  const type = order?'orders':'reservations';
  const record = order || reservation;
  const canCancel = record && (order?record.status==='Placed':diningTransitions(type,record.status).includes('Cancelled'));
  return <Modal title="Track order or reservation" onClose={onClose}>
    <form className="di-reference" onSubmit={event=>{event.preventDefault();setSearched(input.trim());setConfirm(false);}}><label>Reference<input required placeholder="Enter your reference" value={input} onChange={event=>setInput(event.target.value)}/></label><button className="di-button" type="submit">Find</button></form>
    {searched&&!record&&<p className="di-error" role="alert">No order or reservation matches that reference in this browser.</p>}
    {record&&<div className="di-tracked"><div><strong>{diningRef(record)}</strong><DiningStatus record={record}/></div><DiningFacts type={type} record={record}/>
      {canCancel&&<div className="di-actions">{confirm&&<button className="di-button di-secondary" onClick={()=>setConfirm(false)}>Keep {order?'order':'reservation'}</button>}
        <button className="di-button di-secondary" onClick={()=>{if(!confirm){setConfirm(true);return;}onCancel(type,record.id);setConfirm(false);}}>{confirm?'Confirm cancellation':order?'Cancel order':'Cancel reservation'}</button></div>}
    </div>}
  </Modal>;
}
