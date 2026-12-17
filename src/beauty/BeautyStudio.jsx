import React, { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { uid } from '../data.js';
import { Modal } from '../ui.jsx';
import { WEEKDAYS } from '../clinic/clinicData.js';
import { BeautyStatus } from './BeautyDialogs.jsx';
import { artistDays, beautyArtists, beautyDateLabel, beautyList, beautyMoney, beautyPrice, beautyReference, beautyTransitions, serviceMinutes, timeMinutes, updateBeautyStatus } from './beautyData.js';
import { BEAUTY_CATEGORIES } from './beautyServices.js';

const panels = {appointments:'Appointments',services:'Services',staff:'Team'};

export default function BeautyStudio({data,onUpdate,notify}){
  const [tab,setTab] = useState('appointments');
  const [editing,setEditing] = useState(null);
  const services = beautyList(data.services);
  const artists = beautyArtists(data);
  const categories = [...new Set([...BEAUTY_CATEGORIES,...services.map(service=>service.category).filter(Boolean)])];
  const save = details=>{
    const {kind,item} = editing;
    const entry = {...item,...details,id:item.id || uid(kind==='staff'?'artist':'service')};
    const label = `${kind==='staff'?'Artist':'Service'} ${item.id?'updated':'added'}`;
    onUpdate(current=>{
      const entries = kind==='staff'?beautyArtists(current):beautyList(current.services);
      const appointments = item.id?beautyList(current.appointments).map(record=>{
        if(kind==='staff'&&!record.artistId&&record.staff===item.name) return {...record,artistId:item.id};
        if(kind==='services'&&!record.serviceId&&record.item===item.name) return {...record,serviceId:item.id};
        return record;
      }):current.appointments;
      return {...current,appointments,[kind]:item.id?entries.map(existing=>existing.id===item.id?entry:existing):[...entries,entry]};
    },label);
    setEditing(null);notify(label);
  };

  return <div className="by-studio">
    <div className="by-studio-tabs" aria-label="Salon management">{Object.entries(panels).map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</div>
    {tab==='appointments'?<BeautyQueue records={beautyList(data.appointments)} onStatus={(id,status)=>{
      const label = `Appointment ${status.toLowerCase()}`;
      onUpdate(current=>updateBeautyStatus(current,id,status),label);notify(label);
    }}/>:
      <section className="by-studio-content"><div className="by-studio-heading"><h4>{tab==='staff'?'Artist profiles':'Service menu'}</h4><button className="btn btn-primary" onClick={()=>setEditing({kind:tab,item:{}})}><Plus size={15}/> {tab==='staff'?'Add artist':'Add service'}</button></div>
        {(tab==='staff'?artists:services).map(item=><article className="by-studio-record by-studio-entry" key={item.id}><div><strong>{item.name}</strong><p>{tab==='staff'?item.role:`${beautyMoney(item.price)} · ${serviceMinutes(item)} min`}</p><p>{item.active===false?'Hidden':tab==='staff'?`${artistDays(item).length} workdays`:item.category}</p></div><button className="btn btn-light" aria-label={`Edit ${item.name}`} onClick={()=>setEditing({kind:tab,item})}>Edit</button></article>)}
      </section>}
    {editing&&<BeautyEditor key={`${editing.kind}-${editing.item.id || 'new'}`} editing={editing} categories={categories} onSave={save} onClose={()=>setEditing(null)}/>}
  </div>;
}

function BeautyQueue({records,onStatus}){
  const [query,setQuery] = useState('');
  const [status,setStatus] = useState('');
  const [date,setDate] = useState('');
  const [cancelId,setCancelId] = useState(null);
  const matching = records.filter(item=>(!status||item.status===status)&&(!date||item.date===date)&&
    [item.name,item.staff,item.item,beautyReference(item)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>`${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`));
  return <section className="by-studio-content"><div className="by-studio-heading"><h4>Appointment queue</h4><span>{matching.length}</span></div>
    <label>Find appointment<input placeholder="Client, artist, service or reference" value={query} onChange={event=>setQuery(event.target.value)}/></label>
    <div className="by-form-grid"><label>Status<select value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option>{['Requested','Confirmed','Completed','Cancelled'].map(value=><option key={value}>{value}</option>)}</select></label><label>Visit date<input type="date" value={date} onChange={event=>setDate(event.target.value)}/></label></div>
    {!matching.length&&<p>{records.length?'No appointments match these filters.':'Appointments from your website preview will appear here.'}</p>}
    {matching.map(item=><article className="by-studio-record" key={item.id}><div className="by-studio-heading"><strong>{item.name || 'Client'}</strong><BeautyStatus record={item}/></div>
      <p>{item.item} · {item.staff || 'Artist to be assigned'}</p><p>{beautyDateLabel(item.date)} · {item.time || 'Time to arrange'}</p><p>{beautyReference(item)}</p>
      {(item.phone||item.email)&&<p>{[item.phone,item.email].filter(Boolean).join(' · ')}</p>}{item.notes&&<p>{item.notes}</p>}
      {beautyTransitions(item.status).length>0&&<div className="by-actions">{cancelId===item.id?<><button className="btn btn-light" onClick={()=>setCancelId(null)}>Keep appointment</button><button className="btn btn-danger" onClick={()=>{onStatus(item.id,'Cancelled');setCancelId(null);}}>Confirm cancellation</button></>:
        beautyTransitions(item.status).map(value=><button key={value} className={`btn ${value==='Cancelled'?'btn-light':'btn-primary'}`} onClick={()=>value==='Cancelled'?setCancelId(item.id):onStatus(item.id,value)}>{{Confirmed:'Confirm',Completed:'Complete',Cancelled:'Cancel'}[value]}</button>)}</div>}
    </article>)}
  </section>;
}

function BeautyEditor({editing,categories,onSave,onClose}){
  const {item,kind} = editing;
  const isArtist = kind==='staff';
  const formId = useId();
  const [error,setError] = useState('');
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = key=>String(fields.get(key) || '').trim();
    const common = {name:value('name'),image:value('image'),description:value('description'),active:fields.has('active')};
    if(!common.name){setError('Enter a name.');return;}
    if(isArtist){
      const opens = value('opens');
      const closes = value('closes');
      const days = fields.getAll('days').map(Number);
      if(common.active && (!days.length || !(timeMinutes(closes)>timeMinutes(opens)))){setError('Choose workdays and a closing time after opening.');return;}
      onSave({...common,role:value('role'),opens,closes,days,categories:fields.getAll('categories')});
    } else onSave({...common,category:value('category'),price:Number(value('price')),duration:Number(value('duration'))});
  };
  const type = isArtist?'artist':'service';
  return <Modal title={`${item.id?'Edit':'Add'} ${type}`} onClose={onClose} footer={<button className="btn btn-primary" type="submit" form={formId}>Save {type}</button>}>
    <form className="by-form" id={formId} onSubmit={submit}>
      <div className="by-form-grid"><label>{isArtist?'Artist name':'Service name'}<input name="name" defaultValue={item.name} required/></label>
        {isArtist?<label>Role<input name="role" defaultValue={item.role}/></label>:<label>Category<select name="category" defaultValue={item.category || categories[0]}>{categories.map(category=><option key={category}>{category}</option>)}</select></label>}
        {isArtist?<><label>Opens<input name="opens" type="time" defaultValue={item.opens || '10:00'} required/></label><label>Closes<input name="closes" type="time" defaultValue={item.closes || '19:00'} required/></label></>:
          <><label>Price in rupees<input name="price" type="number" min="0" step="0.01" defaultValue={beautyPrice(item.price)} required/></label><label>Duration (min)<input name="duration" type="number" min="15" max="480" step="15" defaultValue={serviceMinutes(item)} required/></label></>}
      </div>
      {isArtist&&<><fieldset className="by-studio-options"><legend>Workdays</legend>{WEEKDAYS.map((day,index)=><label key={day}><input name="days" value={index} type="checkbox" defaultChecked={artistDays(item).includes(index)}/>{day}</label>)}</fieldset>
        <fieldset className="by-studio-options"><legend>Service categories</legend>{categories.map(category=><label key={category}><input name="categories" value={category} type="checkbox" defaultChecked={item.categories?.includes(category)}/>{category}</label>)}<small>With no category selected, the artist can take any service.</small></fieldset></>}
      <label>Photo URL<input name="image" defaultValue={item.image}/></label><label>Description<textarea name="description" rows={2} defaultValue={item.description}/></label>
      <label className="by-check"><input name="active" type="checkbox" defaultChecked={item.active!==false}/> Show on website</label>{error&&<p className="by-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}
