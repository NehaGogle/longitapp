import React, { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { uid } from '../data.js';
import { Modal } from '../ui.jsx';
import { DiningStatus } from './DiningDialogs.jsx';
import { changeDiningStatus, diningCurrency, diningList, diningPrice, diningRef, diningStock, diningTransitions, displayDiningDate } from './diningData.js';
import { DINING_DIETS, DINING_MENUS } from './diningMenu.js';

const labels = {menu:'Menu items',orders:'Orders',reservations:'Reservations'};

export default function DiningStudio({data,onUpdate,notify}){
  const [tab,setTab] = useState('menu');
  const [editing,setEditing] = useState(null);
  const items = diningList(data.menu);
  const save = draft=>{
    const dish = {...editing,...draft,id:editing.id || uid('dish')};
    const label = editing.id?'Dish updated':'Dish added';
    onUpdate(current=>({...current,menu:editing.id?diningList(current.menu).map(item=>item.id===dish.id?dish:item):[...diningList(current.menu),dish]}),label);
    setEditing(null);
    notify(label);
  };

  return <div className="di-studio">
    <div className="di-studio-tabs" aria-label="Dining management">{Object.entries(labels).map(([type,label])=><button key={type} aria-pressed={tab===type} onClick={()=>setTab(type)}>{label}</button>)}</div>
    {tab==='menu'?<section className="di-studio-section">
      <div className="di-studio-heading"><h4>Menu items</h4><button className="btn btn-primary" onClick={()=>setEditing({})}><Plus size={15}/> Add dish</button></div>
      {!items.length&&<p>Add a dish to publish the menu.</p>}
      {items.map(dish=><article className="di-studio-record di-studio-menu-item" key={dish.id}><div><strong>{dish.name}</strong><p>{diningCurrency(dish.price)} · {dish.category || 'Menu'}</p><p>{dish.active===false?'Hidden':dish.stock==null?'Available':`${diningStock(dish)} in stock`}</p></div><button className="btn btn-light" aria-label={`Edit ${dish.name}`} onClick={()=>setEditing(dish)}>Edit</button></article>)}
    </section>:<DiningQueue key={tab} type={tab} records={diningList(data[tab])} onStatus={(id,status)=>{
      const label = `${tab==='orders'?'Order':'Reservation'} ${status.toLowerCase()}`;
      onUpdate(current=>changeDiningStatus(current,tab,id,status),label);
      notify(label);
    }}/>}
    {editing&&<DishEditor dish={editing} onSave={save} onClose={()=>setEditing(null)}/>}
  </div>;
}

function DiningQueue({type,records,onStatus}){
  const [status,setStatus] = useState('');
  const orders = type==='orders';
  const statuses = orders?['Placed','Preparing','Ready','Completed','Cancelled']:['Requested','Confirmed','Seated','Completed','Cancelled'];
  const filtered = records.filter(record=>!status || record.status===status);
  return <section className="di-studio-section">
    <div className="di-studio-heading"><h4>{orders?'Order queue':'Table requests'}</h4></div>
    <label className="di-studio-filter">Status<select value={status} onChange={event=>setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map(value=><option key={value}>{value}</option>)}</select></label>
    {!filtered.length&&<p>{records.length?'No requests match this status.':'Requests from the website preview will appear here.'}</p>}
    {filtered.map(record=><article className="di-studio-record" key={record.id}>
      <div className="di-studio-heading"><strong>{record.name || 'Guest'}</strong><DiningStatus record={record}/></div>
      <p>{diningRef(record)}</p>
      {orders?<><p>{record.method || 'Pickup'} · {diningCurrency(record.total)}</p><p>{diningList(record.items).map(item=>`${item.qty} × ${item.name}`).join(', ')}</p></>:<p>{record.guests} guests · {displayDiningDate(record.date)} · {record.time}</p>}
      {(record.email||record.phone)&&<p>{record.email || record.phone}</p>}
      {orders&&record.address&&<p>{record.address}</p>}{record.notes&&<p>{record.notes}</p>}
      {diningTransitions(type,record.status).length>0&&<label className="di-studio-filter">Update {orders?'order':'table'}<select value="" onChange={event=>onStatus(record.id,event.target.value)}><option value="" disabled>Choose status</option>{diningTransitions(type,record.status).map(value=><option key={value}>{value}</option>)}</select></label>}
    </article>)}
  </section>;
}

function DishEditor({dish,onSave,onClose}){
  const formId = useId();
  const [error,setError] = useState('');
  const submit = event=>{
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = name=>String(fields.get(name) || '').trim();
    if(!value('name') || !value('category')){setError('Add a dish name and category.');return;}
    onSave({name:value('name'),category:value('category'),service:value('service'),diet:value('diet'),image:value('image'),description:value('description'),
      price:Number(value('price')),stock:value('stock')?Number(value('stock')):null,active:fields.has('active'),spicy:fields.has('spicy')});
  };
  return <Modal title={dish.id?'Edit dish':'Add dish'} onClose={onClose} footer={<button className="btn btn-primary" type="submit" form={formId}>Save dish</button>}>
    <form className="di-form" id={formId} onSubmit={submit}>
      <div className="di-form-grid"><label>Dish name<input name="name" defaultValue={dish.name} required/></label><label>Category<input name="category" placeholder="Small plates" defaultValue={dish.category} required/></label>
        <label>Menu<select name="service" defaultValue={dish.service || 'All day'}>{['All day',...DINING_MENUS].map(service=><option key={service}>{service}</option>)}</select></label>
        <label>Dietary label<select name="diet" defaultValue={dish.diet || ''}><option value="">No label</option>{DINING_DIETS.map(diet=><option key={diet}>{diet}</option>)}</select></label>
        <label>Price in rupees<input name="price" type="number" min="0" step="0.01" defaultValue={diningPrice(dish.price)} required/></label><label>Stock<input name="stock" type="number" min="0" step="1" placeholder="Unlimited" defaultValue={dish.stock ?? ''}/></label>
      </div>
      <label>Photo URL<input name="image" defaultValue={dish.image}/></label><label>Description<textarea name="description" rows={3} defaultValue={dish.description}/></label>
      <label className="di-check"><input name="spicy" type="checkbox" defaultChecked={Boolean(dish.spicy)}/> Label as spicy</label>
      <label className="di-check"><input name="active" type="checkbox" defaultChecked={dish.active!==false}/> Show on the public menu</label>
      {error&&<p className="di-error" role="alert">{error}</p>}
    </form>
  </Modal>;
}
