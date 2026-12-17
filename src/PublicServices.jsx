import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronRight, CircleHelp, Mail, Newspaper, Search } from 'lucide-react';
import { isHealthcareNiche } from './data.js';
import { nicheOperations, recordList } from './nicheOperations.js';
import { Modal } from './ui.jsx';
import './publicServices.css';

const sections = [
  ['enquiry','Send an enquiry',Mail],['tracking','Track an enquiry',Search],
  ['shortlist','Shortlist',Bookmark],['updates','Website updates',Newspaper]
];
const existingShortlists = {commerce:'wishlist',property:'savedProperties'};

function readShortlist(key){
  try { return recordList(JSON.parse(localStorage.getItem(key))); } catch { return []; }
}

function makeReference(){
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `REQ-${Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('').toUpperCase()}`;
}

export default function PublicServices({niche,data,cfg,onUpdate,previewRoute,dark}){
  const profile = nicheOperations[niche.id];
  const [catalog,catalogLabel] = profile.catalog;
  const items = recordList(data?.[catalog]).filter(item=>item?.active!==false && item?.published!==false && item?.name);
  const key = `longitapp.shortlist.${previewRoute}`;
  const savedField = existingShortlists[niche.id];
  const [localSaved,setSaved] = useState(()=>readShortlist(key));
  const saved = savedField ? recordList(data?.[savedField]) : localSaved;
  const [showSaved,setShowSaved] = useState(false);
  const [search,setSearch] = useState('');
  const [panel,setPanel] = useState(null);
  const [reference,setReference] = useState('');
  const [lookup,setLookup] = useState(null);
  const [related,setRelated] = useState('');
  const launcher = useRef(null);
  const firstTab = useRef(null);
  const updates = recordList(cfg.siteUpdates);
  const requests = recordList(data?.customerRequests);
  const found = lookup && requests.find(record=>record.reference===lookup.reference && record.email===lookup.email);
  const shortlist = items.filter(item=>(!showSaved || saved.includes(item.id)) && item.name.toLowerCase().includes(search.toLowerCase().trim()));
  const isOpen = Boolean(panel);

  useEffect(()=>{ if(isOpen) firstTab.current?.focus(); },[isOpen]);
  useEffect(()=>{
    if(savedField) return;
    const sync = event=>{
      if(event.key===key || event.key===null) setSaved(readShortlist(key));
    };
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[key,savedField]);

  function toggleSaved(id){
    const toggle = list=>list.includes(id) ? list.filter(item=>item!==id) : [...list,id];
    if(savedField){
      onUpdate(current=>({...current,[savedField]:toggle(recordList(current[savedField]))}),'Shortlist updated');
      return;
    }
    const next = toggle(saved);
    setSaved(next);
    try { localStorage.setItem(key,JSON.stringify(next)); } catch { /* Keep the shortlist for this visit. */ }
  }

  function submit(event){
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name')).trim();
    if(!name) return;
    const request = {
      reference:makeReference(),name,email:String(form.get('email')).trim().toLowerCase(),topic:String(form.get('topic')),
      related:items.find(item=>item.id===related)?.name || '',message:String(form.get('message') || '').trim(),
      status:'New',createdAt:new Date().toISOString()
    };
    const result = onUpdate(current=>({...current,customerRequests:[request,...recordList(current.customerRequests)]}),'Website enquiry received');
    if(result===null) return;
    setReference(request.reference);
  }

  function track(event){
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLookup({reference:String(form.get('reference')).trim().toUpperCase(),email:String(form.get('email')).trim().toLowerCase()});
  }

  function close(){ setPanel(null); launcher.current?.focus(); }

  return <div className={`public-services${dark?' ps-dark':''}`}>
    <button ref={launcher} className="ps-launch" onClick={()=>setPanel(updates.length?'updates':'enquiry')}>
      <CircleHelp size={18}/> {profile.label}{updates.length>0&&<span aria-label="Website updates available" className="ps-dot"/>}
    </button>
    {panel&&<Modal title={profile.label} subtitle={cfg.brand} width={620} onClose={close}>
      <nav aria-label="Website tools" className="ps-tabs">{sections.map(([id,label,Icon],index)=><button key={id} ref={index===0?firstTab:undefined} aria-pressed={panel===id} onClick={()=>setPanel(id)}><Icon size={15}/>{label}</button>)}</nav>
      {panel==='enquiry'&&(reference ? <div className="ps-summary" role="status">
        <strong>Enquiry sent</strong><p>Keep this reference and the email you used to check its status.</p><code>{reference}</code>
        <div className="ps-actions"><button onClick={()=>{setRelated('');setReference('')}}>New enquiry</button><button onClick={()=>setPanel('tracking')}>Track enquiry <ChevronRight size={16}/></button></div>
      </div> : <form className="ps-form" onSubmit={submit}>
        <label>Your name<input name="name" autoComplete="name" required maxLength={100}/></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={160}/></label>
        <label>Topic<select name="topic">{profile.topics.map(topic=><option key={topic}>{topic}</option>)}</select></label>
        <label>{catalogLabel} (optional)<select value={related} onChange={event=>setRelated(event.target.value)}><option value="">No preference</option>{items.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        {!isHealthcareNiche(niche.id)&&<label className="ps-wide">Message (optional)<textarea name="message" maxLength={800} rows={3}/></label>}
        <p className="ps-wide ps-help">Use sample details. This demo keeps enquiries in this browser.</p>
        <button className="ps-primary" type="submit">Send enquiry <ChevronRight size={16}/></button>
      </form>)}
      {panel==='tracking'&&<>
        <form className="ps-form" onSubmit={track}>
          <label>Enquiry reference<input name="reference" defaultValue={lookup?.reference || reference} required maxLength={24}/></label>
          <label>Email used for the enquiry<input name="email" type="email" defaultValue={lookup?.email || ''} required maxLength={160}/></label>
          <button className="ps-primary" type="submit">Check status <ChevronRight size={16}/></button>
        </form>
        {lookup&&<div className="ps-summary" role="status">{found ? <><strong>{found.status}</strong><p>{found.topic} · {found.reference}</p></> : 'No enquiry matches that reference and email.'}</div>}
      </>}
      {panel==='shortlist'&&<>
        <div className="ps-filter"><label>Search {catalogLabel.toLowerCase()}<input type="search" value={search} onChange={event=>setSearch(event.target.value)}/></label><label className="ps-check"><input type="checkbox" checked={showSaved} onChange={event=>setShowSaved(event.target.checked)}/> Saved only</label></div>
        <ul className="ps-list">{shortlist.map(item=><li key={item.id}><strong>{item.name}</strong><div>
          <button aria-pressed={saved.includes(item.id)} aria-label={`Save ${item.name}`} onClick={()=>toggleSaved(item.id)}><Bookmark size={16} fill={saved.includes(item.id)?'currentColor':'none'}/></button>
          <button onClick={()=>{setReference('');setRelated(item.id);setPanel('enquiry')}} aria-label={`Ask about ${item.name}`}>Ask <ChevronRight size={14}/></button>
        </div></li>)}</ul>
        {!shortlist.length&&<p className="ps-summary">{showSaved?'No saved items match.':'No items match your search.'}</p>}
      </>}
      {panel==='updates'&&(updates.length ? <div className="ps-updates">{updates.map(update=><article key={update.id}><h4>{update.title}</h4><p>{update.message}</p></article>)}</div> : <p className="ps-summary">There are no website updates yet.</p>)}
    </Modal>}
  </div>;
}
