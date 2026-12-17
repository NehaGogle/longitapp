import React, { useState } from 'react';
import { Image as ImageIcon, Plus } from 'lucide-react';
import { formatDate, uid } from '../data.js';
import { ConfirmDialog } from '../ui.jsx';
import { asList, PROPERTY_AVAILABILITY, PROPERTY_FURNISHING, propertyMode, propertyPriceLabel } from './propertyData.js';

const NEW_LISTING = {name:'',type:'Apartment',mode:'sale',price:'',location:'',city:'',beds:'',baths:'',area:'',availability:'',furnishing:'',image:'',description:'',amenities:[],active:true};

export default function PropertyStudio({data,onUpdate,onEditImage,notify}){
  const [tab,setTab] = useState('properties');
  const [draft,setDraft] = useState(null);
  const [deleteId,setDeleteId] = useState(null);
  const properties = asList(data.properties);
  const record = properties.find(item=>item.id===deleteId);
  const tabs = [['properties','Properties'],['inquiries','Inquiries'],['visits','Site visits']];
  const begin = item=>setDraft(item?{...NEW_LISTING,...item,mode:propertyMode(item),active:item.active!==false}:{...NEW_LISTING});
  const change = (key,value)=>setDraft(current=>({...current,[key]:value}));

  const save = event=>{
    event.preventDefault();
    const name = draft.name.trim();
    if(!name) return notify?.('Enter a property name.','error');
    const item = {...draft,id:draft.id || uid('property'),name,type:draft.type.trim(),location:draft.location.trim(),city:draft.city.trim(),price:String(draft.price).trim(),image:draft.image.trim(),beds:Number(draft.beds)||0,baths:Number(draft.baths)||0,area:Number(draft.area)||0};
    onUpdate(current=>({...current,properties:draft.id?asList(current.properties).map(property=>property.id===item.id?item:property):[...asList(current.properties),item]}),draft.id?'Property updated':'Property added');
    setDraft(null);
  };

  return <div className="editor-fields re-studio">
    <div className="re-studio-tabs" aria-label="Property management">{tabs.map(([id,label])=><button key={id} className={`btn ${tab===id?'btn-primary':'btn-light'}`} onClick={()=>setTab(id)}>{label} ({asList(data[id]).length})</button>)}</div>
    {tab==='properties'&&<>
      <button className="btn btn-light" onClick={()=>begin(null)}><Plus size={14}/> Add property</button>
      {draft&&<form key={draft.id || 'new-listing'} className="re-studio-form" onSubmit={save}>
        <h4>{draft.id?'Edit property':'New property'}</h4>
        <label>Property name<input autoFocus required value={draft.name} onChange={event=>change('name',event.target.value)}/></label>
        <div className="re-studio-pair"><label>Listing purpose<select value={draft.mode} onChange={event=>change('mode',event.target.value)}><option value="sale">For sale</option><option value="rent">For rent</option></select></label><label>Property type<input value={draft.type} onChange={event=>change('type',event.target.value)}/></label></div>
        <label>Price<input value={draft.price} onChange={event=>change('price',event.target.value)} placeholder="₹85 Lakh"/></label>
        <div className="re-studio-pair"><label>Neighbourhood<input value={draft.location} onChange={event=>change('location',event.target.value)}/></label><label>City<input value={draft.city} onChange={event=>change('city',event.target.value)}/></label></div>
        <div className="re-studio-pair re-studio-three">{[['beds','Beds'],['baths','Baths'],['area','Area (sq ft)']].map(([key,label])=><label key={key}>{label}<input type="number" min="0" value={draft[key]} onChange={event=>change(key,event.target.value)}/></label>)}</div>
        <div className="re-studio-pair">{[['availability','Availability',PROPERTY_AVAILABILITY],['furnishing','Furnishing',PROPERTY_FURNISHING]].map(([key,label,options])=><label key={key}>{label}<select value={draft[key] || ''} onChange={event=>change(key,event.target.value)}><option value="">Unspecified</option>{[...new Set([...options,draft[key]].filter(Boolean))].map(value=><option key={value}>{value}</option>)}</select></label>)}</div>
        <label>Cover image URL<input value={draft.image} onChange={event=>change('image',event.target.value)} placeholder="https://…"/></label>
        <label>Additional gallery images, one URL per line<textarea rows="2" defaultValue={asList(draft.gallery).join('\n')} onChange={event=>change('gallery',event.target.value.split('\n').map(line=>line.trim()).filter(line=>/^https?:\/\//i.test(line)))}/></label>
        <label>Description<textarea rows="4" value={draft.description} onChange={event=>change('description',event.target.value)}/></label>
        <label>Features, one per line<textarea rows="3" defaultValue={asList(draft.amenities).join('\n')} onChange={event=>change('amenities',event.target.value.split('\n').map(line=>line.trim()).filter(Boolean))}/></label>
        <label className="re-studio-check"><input type="checkbox" checked={draft.active} onChange={event=>change('active',event.target.checked)}/> Show in public listings</label>
        <div className="re-studio-actions"><button className="btn btn-light" type="button" onClick={()=>setDraft(null)}>Cancel</button><button className="btn btn-primary" type="submit">Save listing</button></div>
      </form>}
      <div className="re-studio-list">{properties.map(item=><article key={item.id}>
        <div><b>{item.name}</b><small>{item.active===false?'Hidden':'Visible'} · {propertyPriceLabel(item)}</small></div>
        <div className="re-studio-actions"><button className="btn btn-light" onClick={()=>begin(item)}>Edit</button><button className="btn btn-light" aria-label={`Edit photo of ${item.name}`} onClick={()=>onEditImage(item.id)}><ImageIcon size={15}/></button><button className="btn btn-light" onClick={()=>setDeleteId(item.id)}>Delete</button></div>
      </article>)}</div>
      {record&&<ConfirmDialog title="Delete property?" message={`Remove ${record.name} from this project's listings and shortlist?`} onClose={()=>setDeleteId(null)} onConfirm={()=>{
        onUpdate(current=>({...current,properties:asList(current.properties).filter(item=>item.id!==record.id),savedProperties:asList(current.savedProperties).filter(id=>id!==record.id)}),'Property deleted');
        if(draft?.id===record.id) setDraft(null);
      }}/>}
    </>}
    {tab!=='properties'&&<PropertyRecords kind={tab} data={data} onUpdate={onUpdate}/>}
  </div>;
}

function PropertyRecords({kind,data,onUpdate}){
  const records = asList(data[kind]);
  const visits = kind==='visits';
  const statuses = visits?['Requested','Confirmed','Completed','Cancelled']:['New','Contacted','Closed'];
  if(!records.length) return <p className="info-note">{visits?'Site visit requests':'Property inquiries'} from this preview appear here.</p>;
  return <div className="re-studio-list">{records.map(record=><article key={record.id} className="re-studio-record">
    <div><b>{record.name}</b><small>{record.property || 'General inquiry'}</small>{record.email&&<small>{record.email}</small>}
      {record.date&&<small>{formatDate(record.date)}{record.time?` · ${record.time}`:''}</small>}{record.message&&<p>{record.message}</p>}
    </div>
    <label>Status<select value={record.status || statuses[0]} onChange={event=>{
      const status = event.target.value;
      onUpdate(current=>({...current,[kind]:asList(current[kind]).map(item=>item.id===record.id?{...item,status}:item)}),visits?'Site visit status updated':'Inquiry status updated');
    }}>{[...new Set([record.status,...statuses].filter(Boolean))].map(status=><option key={status}>{status}</option>)}</select></label>
  </article>)}</div>;
}
