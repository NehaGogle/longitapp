import React, { useId, useState } from 'react';
import { CalendarDays, Check, Clipboard, Dumbbell, UserRound } from 'lucide-react';
import { Modal } from '../ui.jsx';
import { trainingDateLabel, trainingDays, trainingDuration, trainingMoney, trainingRef, trainingSessions, trainingTransitions } from './trainingData.js';
import { TRAINING_PLANS } from './trainingSeed.js';

const sessionKey = session=>`${session.date}|${session.time}`;

export function TrainingPhoto({item,coach=false}){
  const url = item.image || (Number.isInteger(item.photo)?`${import.meta.env.BASE_URL}training/forge-${item.photo}.jpg`:'');
  return <div className={coach?'gf-coach-photo':'gf-class-photo'}>{url?<img src={url} alt={item.name} loading="lazy"/>:coach?<UserRound size={26}/>:<Dumbbell size={30}/>}</div>;
}

export function TrainingStatus({record}){
  return <span className="gf-status" data-status={record.status}>{record.status}</span>;
}

export function ClassDetails({item,onBook,onClose}){
  return <Modal title={item.name} subtitle={`${item.category || 'Training'} · ${trainingDuration(item)} min`} onClose={onClose} footer={<button className="gf-button" onClick={onBook}><CalendarDays size={17}/> Book now</button>}>
    <div className="gf-modal-content"><TrainingPhoto item={item}/><p>{item.description}</p><dl className="gf-facts"><div><dt>Coach</dt><dd>{item.coach || 'Gym team'}</dd></div><div><dt>Weekly schedule</dt><dd>{item.schedule || 'No sessions scheduled'}</dd></div></dl></div>
  </Modal>;
}

export function TrainingClassForm({item,bookings,initialSession,onSubmit,onClose}){
  const id = useId();
  const sessions = trainingSessions(item,trainingDays(21),bookings);
  const [session,setSession] = useState(initialSession?sessionKey(initialSession):'');
  const [error,setError] = useState('');
  const available = sessions.filter(slot=>slot.remaining>0);
  const selected = available.find(slot=>sessionKey(slot)===session) || available[0];
  const submit = event=>{
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') || '').trim();
    if(!selected||!name){setError('Choose a session and enter your name.');return;}
    if(!onSubmit({classId:item.id,date:selected.date,time:selected.time,name,email:String(form.get('email') || '').trim()})) setError('That session just filled up. Pick another time.');
  };
  return <Modal title="Book your class" subtitle={`${item.name} · ${trainingDuration(item)} min`} onClose={onClose} footer={<button className="gf-button" type="submit" form={id} disabled={!selected}>Confirm booking</button>}>
    <form id={id} className="gf-form" onSubmit={submit}>
      <label>Session<select value={selected?sessionKey(selected):''} onChange={event=>{setSession(event.target.value);setError('');}} required>
        {!selected&&<option value="">No available sessions</option>}{sessions.map(slot=><option key={sessionKey(slot)} value={sessionKey(slot)} disabled={!slot.remaining}>{trainingDateLabel(slot.date)} · {slot.time} · {slot.remaining?`${slot.remaining} left`:'Full'}</option>)}
      </select></label>
      <div className="gf-form-grid"><label>Your name<input name="name" autoComplete="name" required/></label><label>Email (optional)<input type="email" name="email" autoComplete="email"/></label></div>
      <small>Use sample details. Bookings are saved in this browser.</small>{error&&<p className="gf-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

export function TrainingJoinForm({initialPlan,onSubmit,onClose}){
  const id = useId();
  const [planName,setPlanName] = useState(initialPlan?.name || TRAINING_PLANS[0].name);
  const [error,setError] = useState('');
  const plan = TRAINING_PLANS.find(item=>item.name===planName);
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') || '').trim();
    if(!name){setError('Enter a member name.');return;}
    if(!onSubmit({name,plan:planName,email:String(fields.get('email') || '').trim()})) setError('There is already a current membership for this email.');
  };
  return <Modal title="Gym memberships" onClose={onClose} footer={<button className="gf-button" type="submit" form={id}>Add membership</button>}>
    <form className="gf-form" id={id} onSubmit={submit}><label>Plan<select value={planName} onChange={event=>{setPlanName(event.target.value);setError('');}}>{TRAINING_PLANS.map(item=><option key={item.name}>{item.name}</option>)}</select></label>
      <div className="gf-form-grid"><label>Member name<input name="name" autoComplete="name" required/></label><label>Email (optional)<input type="email" name="email" autoComplete="email"/></label></div>
      <div className="gf-total"><span>{plan.period}</span><strong>{trainingMoney(plan.price)}</strong></div><small>Demo signup. This records a membership in your browser and takes no payment.</small>{error&&<p className="gf-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}

function TrainingFacts({record,type}){
  return <dl className="gf-facts gf-record-facts">{type==='memberships'?<><div><dt>Membership</dt><dd>{record.plan}</dd></div>{record.period&&<div><dt>Term</dt><dd>{record.period}</dd></div>}{record.price!=null&&<div><dt>Plan price</dt><dd>{trainingMoney(record.price)}</dd></div>}</>:<><div><dt>Class</dt><dd>{record.item}</dd></div><div><dt>Coach</dt><dd>{record.coach || 'Gym team'}</dd></div><div><dt>Session</dt><dd>{trainingDateLabel(record.date)}{record.time?` · ${record.time}`:''}</dd></div></>}</dl>;
}

export function TrainingReceipt({record,type,onManage,onClose}){
  const [copied,setCopied] = useState(false);
  const reference = trainingRef(record);
  const copy = async event=>{
    const input = event.currentTarget.parentElement.querySelector('input');
    try {await navigator.clipboard.writeText(reference);setCopied(true);} catch {input?.select();}
  };
  return <Modal title={type==='memberships'?'Membership active':'Class booked'} onClose={onClose} footer={<button className="gf-button" onClick={()=>onManage(reference)}>View in My training</button>}>
    <div className="gf-form"><div className="gf-receipt-intro"><Check size={21}/><p>Save this reference to look up your {type==='memberships'?'membership':'booking'}.</p></div><div className="gf-reference"><label>Reference<input value={reference} readOnly/></label><button className="gf-button gf-secondary" onClick={copy}><Clipboard size={16}/>{copied?'Copied':'Copy'}</button></div><TrainingFacts record={record} type={type}/></div>
  </Modal>;
}

export function TrainingTracker({bookings,memberships,initialReference='',onCancel,onClose}){
  const [input,setInput] = useState(initialReference);
  const [search,setSearch] = useState(initialReference);
  const [cancel,setCancel] = useState(false);
  const find = list=>list.find(record=>trainingRef(record)?.toUpperCase()===search.toUpperCase());
  const booking = search&&find(bookings);
  const membership = search&&!booking&&find(memberships);
  const record = booking || membership;
  const type = booking?'bookings':'memberships';
  const changeable = record&&trainingTransitions(type,record.status).includes('Cancelled')&&(!booking || new Date(`${record.date}T${record.time || '23:59'}:00`)>new Date());
  return <Modal title="My training" onClose={onClose}>
    <form className="gf-reference" onSubmit={event=>{event.preventDefault();setSearch(input.trim());setCancel(false);}}><label>Reference<input placeholder="Enter booking or member reference" required value={input} onChange={event=>setInput(event.target.value)}/></label><button className="gf-button" type="submit">Find</button></form>
    {search&&!record&&<p className="gf-error" role="alert">No booking or membership matches that reference in this browser.</p>}
    {record&&<div className="gf-result"><div><strong>{trainingRef(record)}</strong><TrainingStatus record={record}/></div><TrainingFacts record={record} type={type}/>
      {changeable&&<div className="gf-actions">{cancel&&<button className="gf-button gf-secondary" onClick={()=>setCancel(false)}>Keep {booking?'class':'membership'}</button>}<button className="gf-button gf-secondary" onClick={()=>{if(!cancel){setCancel(true);return;}onCancel(type,record);setCancel(false);}}>{cancel?'Confirm cancellation':booking?'Cancel class':'Cancel membership'}</button></div>}
    </div>}
  </Modal>;
}
