import React, { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { uid } from '../data.js';
import { Modal } from '../ui.jsx';
import { TrainingStatus } from './TrainingDialogs.jsx';
import { parseTrainingSchedule, trainingCapacity, trainingDateLabel, trainingDuration, trainingList, trainingRef, trainingTransitions, updateTrainingStatus } from './trainingData.js';
import { TRAINING_CATEGORIES, TRAINING_COACHES } from './trainingSeed.js';

const tabs = {classes:'Classes',bookings:'Bookings',memberships:'Members'};

export default function TrainingStudio({data,onUpdate,notify}){
  const [tab,setTab] = useState('classes');
  const [editing,setEditing] = useState(null);
  const classes = trainingList(data.classes);
  const categories = [...new Set([...TRAINING_CATEGORIES,...classes.map(item=>item.category).filter(Boolean)])];
  const save = draft=>{
    const item = {...editing,...draft,id:editing.id || uid('training')};
    const label = editing.id?'Class updated':'Class added';
    onUpdate(current=>({...current,
      classes:editing.id?trainingList(current.classes).map(entry=>entry.id===item.id?item:entry):[...trainingList(current.classes),item],
      bookings:editing.id?trainingList(current.bookings).map(record=>!record.classId&&record.item===editing.name?{...record,classId:editing.id}:record):current.bookings
    }),label);
    setEditing(null);notify(label);
  };
  return <div className="gf-studio">
    <div className="gf-studio-tabs" aria-label="Gym management">{Object.entries(tabs).map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</div>
    {tab==='classes'?<section className="gf-studio-content"><div className="gf-studio-heading"><h4>Weekly class schedule</h4><button className="btn btn-primary" onClick={()=>setEditing({})}><Plus size={15}/> Add class</button></div>
      {!classes.length&&<p>Add a class to start filling the timetable.</p>}
      {classes.map(item=><article key={item.id} className="gf-studio-record gf-class-entry"><div><strong>{item.name}</strong><p>{item.coach || 'Gym team'} · {trainingCapacity(item)} spaces</p><p>{item.active===false?'Hidden':item.schedule || 'No times set'}</p></div><button className="btn btn-light" aria-label={`Edit ${item.name}`} onClick={()=>setEditing(item)}>Edit</button></article>)}
    </section>:<TrainingQueue key={tab} type={tab} records={trainingList(data[tab])} onStatus={(id,status)=>{
      const label = `${tab==='memberships'?'Membership':'Class booking'} ${status.toLowerCase()}`;
      onUpdate(current=>updateTrainingStatus(current,tab,id,status),label);notify(label);
    }}/>}
    {editing&&<TrainingEditor item={editing} categories={categories} onSave={save} onClose={()=>setEditing(null)}/>}
  </div>;
}

function TrainingQueue({type,records,onStatus}){
  const [search,setSearch] = useState('');
  const [status,setStatus] = useState('');
  const members = type==='memberships';
  const statuses = members?['Active','Paused','Cancelled']:['Requested','Confirmed','Attended','Cancelled'];
  const matches = records.filter(record=>(!status||record.status===status)&&[record.name,trainingRef(record),record.plan,record.item].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="gf-studio-content"><div className="gf-studio-heading"><h4>{members?'Membership list':'Class bookings'}</h4><span>{matches.length}</span></div><label>Search<input placeholder="Name, reference or program" value={search} onChange={event=>setSearch(event.target.value)}/></label>
    <label>Status<select value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map(value=><option key={value}>{value}</option>)}</select></label>
    {!matches.length&&<p>{records.length?'No records match these filters.':'New signups from your preview will appear here.'}</p>}
    {matches.map(record=><article className="gf-studio-record" key={record.id}><div className="gf-studio-heading"><strong>{record.name || 'Member'}</strong><TrainingStatus record={record}/></div>
      <p>{members?record.plan:record.item}{record.coach?` · ${record.coach}`:''}</p>{record.date&&<p>{trainingDateLabel(record.date)}{record.time?` · ${record.time}`:''}</p>}<p>{trainingRef(record)}</p>{record.email&&<p>{record.email}</p>}
      {trainingTransitions(type,record.status).length>0&&<label>Update {members?'membership':'booking'}<select value="" onChange={event=>onStatus(record.id,event.target.value)}><option value="" disabled>Choose status</option>{trainingTransitions(type,record.status).map(value=><option key={value}>{value}</option>)}</select></label>}
    </article>)}
  </section>;
}

function TrainingEditor({item,categories,onSave,onClose}){
  const formId = useId();
  const [error,setError] = useState('');
  const submit = event=>{
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = key=>String(data.get(key) || '').trim();
    const name = value('name');
    const schedule = value('schedule');
    const entries = schedule.split(/[,\n]/).map(part=>part.trim()).filter(Boolean);
    const active = data.has('active');
    if(!name){setError('Enter a class name.');return;}
    if((active&&!entries.length)||entries.some(part=>!parseTrainingSchedule(part).length)){setError('Enter a weekday and time for each session, for example Mon 07:00, Thu 18:30.');return;}
    onSave({name,schedule:entries.join(', '),active,category:value('category'),coach:value('coach'),duration:Number(value('duration')),
      capacity:Number(value('capacity')),image:value('image'),description:value('description')});
  };
  return <Modal title={item.id?'Edit training class':'Add training class'} onClose={onClose} footer={<button className="btn btn-primary" type="submit" form={formId}>Save class</button>}>
    <form id={formId} className="gf-form" onSubmit={submit}><div className="gf-form-grid"><label>Class name<input name="name" required defaultValue={item.name}/></label><label>Category<select name="category" defaultValue={item.category || categories[0]}>{categories.map(category=><option key={category}>{category}</option>)}</select></label>
      <label>Coach<input name="coach" defaultValue={item.coach} list={`${formId}-coaches`}/><datalist id={`${formId}-coaches`}>{TRAINING_COACHES.map(coach=><option key={coach.name} value={coach.name}/>)}</datalist></label>
      <label>Capacity<input name="capacity" type="number" min="1" max="150" required defaultValue={trainingCapacity(item) || 1}/></label><label>Duration (min)<input name="duration" type="number" min="15" max="180" required defaultValue={trainingDuration(item)}/></label><label>Photo URL<input name="image" defaultValue={item.image}/></label></div>
      <label>Weekly sessions<textarea name="schedule" rows={2} placeholder="Mon 07:00, Thu 18:30" defaultValue={item.schedule}/></label><label>Description<textarea name="description" rows={2} defaultValue={item.description}/></label>
      <label className="gf-check"><input name="active" type="checkbox" defaultChecked={item.active!==false}/> Show class on website</label>{error&&<p className="gf-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}
