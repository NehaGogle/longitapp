import { uid } from '../data.js';

export const DINING_HERO = `${import.meta.env.BASE_URL}dining/juniper-table.jpg`;
export const DINING_DEMO_KEY = 'longitapp.dining-demo.v1';
export const DELIVERY_FEE = 49;
export const diningList = value=>Array.isArray(value)?value:[];
export const diningPrice = price=>Math.max(0,Number(String(price ?? 0).replace(/[^\d.-]/g,'')) || 0);
export const diningCurrency = price=>`₹${diningPrice(price).toLocaleString('en-IN')}`;
export const diningStock = dish=>dish?.active===false?0:dish?.stock==null?Infinity:Math.max(0,Math.floor(Number(dish.stock)) || 0);
export const diningRef = record=>record?.reference || record?.id;
const dateFormat = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'});
const readableDate = new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const tableTimes = ['11:30','12:30','13:30','17:30','18:30','19:30','20:30'];
const seatsPerSlot = 24;

export const diningDate = (date=new Date())=>dateFormat.format(date);
export function displayDiningDate(value){
  const date = new Date(value?.length===10?`${value}T12:00:00`:value);
  return Number.isFinite(date.getTime())?readableDate.format(date):'Date unavailable';
}

export function tableAvailability(date,guests,reservations,now=new Date()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || guests<1 || guests>8) return [];
  const day = new Date(`${date}T12:00:00`);
  if(!Number.isFinite(day.getTime()) || diningDate(day)!==date) return [];
  return tableTimes.filter(time=>{
    if(new Date(`${date}T${time}:00`)<=now) return false;
    const reserved = diningList(reservations).filter(record=>record.date===date&&record.time===time&&record.status!=='Cancelled');
    return reserved.reduce((seats,record)=>seats+(Number(record.guests) || 2),0)+guests<=seatsPerSlot;
  });
}

export function diningLineItems(data){
  return diningList(data.cart).map(line=>{
    const dish = diningList(data.menu).find(item=>item.id===line.id);
    return {...line,name:dish?.name || line.name,price:diningPrice(dish?.price ?? line.price),dish};
  });
}

export function changeDiningCart(data,id,delta){
  const cart = diningList(data.cart);
  const row = cart.find(item=>item.id===id);
  const dish = diningList(data.menu).find(item=>item.id===id);
  const quantity = (Number(row?.qty) || 0)+delta;
  if(delta>0 && (!dish || quantity>Math.min(20,diningStock(dish)))) return data;
  if(row) return {...data,cart:quantity>0?cart.map(item=>item.id===id?{...item,qty:quantity}:item):cart.filter(item=>item.id!==id)};
  return quantity>0?{...data,cart:[...cart,{id,name:dish.name,price:diningPrice(dish.price),qty:quantity}]}:data;
}

export function placeDiningOrder(data,details,reference){
  const lines = diningLineItems(data);
  if(!details.name || !details.email || !['Pickup','Delivery'].includes(details.method) || (details.method==='Delivery'&&!details.address)) return data;
  if(!lines.length || lines.some(line=>!line.dish || !Number.isInteger(line.qty) || line.qty<1 || line.qty>diningStock(line.dish))) return data;
  const items = lines.map(({id,name,price,qty})=>({id,name,price,qty}));
  const quantities = new Map(lines.filter(line=>line.dish.stock!=null).map(line=>[line.id,line.qty]));
  const subtotal = items.reduce((sum,line)=>sum+line.price*line.qty,0);
  const delivery = details.method==='Delivery'?DELIVERY_FEE:0;
  const order = {...details,id:uid('order'),reference,items,subtotal,delivery,total:subtotal+delivery,inventoryItems:[...quantities.keys()],date:new Date().toISOString(),status:'Placed'};
  const menu = diningList(data.menu).map(dish=>quantities.has(dish.id)?{...dish,stock:diningStock(dish)-quantities.get(dish.id)}:dish);
  return {...data,menu,cart:[],orders:[order,...diningList(data.orders)]};
}

export function requestDiningTable(data,details,reference){
  const {name,guests,date,time} = details;
  if(!name || !Number.isInteger(Number(guests)) || !tableAvailability(date,Number(guests),data.reservations).includes(time)) return data;
  const reservation = {...details,id:uid('res'),reference,status:'Requested'};
  return {...data,reservations:[reservation,...diningList(data.reservations)]};
}

const orderSteps = {Placed:['Preparing','Cancelled'],Preparing:['Ready','Cancelled'],Ready:['Completed']};
const tableSteps = {Requested:['Confirmed','Cancelled'],Confirmed:['Seated','Cancelled'],Seated:['Completed']};
export const diningTransitions = (type,status)=>(type==='orders'?orderSteps:tableSteps)[status] || [];

export function changeDiningStatus(data,type,id,status){
  const records = diningList(data[type]);
  const record = records.find(item=>item.id===id);
  if(!diningTransitions(type,record?.status).includes(status)) return data;
  const next = {...data,[type]:records.map(item=>item.id===id?{...item,status}:item)};
  if(type==='orders' && status==='Cancelled' && record.inventoryItems?.length){
    const quantities = new Map(diningList(record.items).map(item=>[item.id,item.qty]));
    next.menu = diningList(data.menu).map(dish=>record.inventoryItems.includes(dish.id)&&dish.stock!=null
      ?{...dish,stock:Math.max(0,Number(dish.stock) || 0)+quantities.get(dish.id)}:dish);
  }
  return next;
}

export function makeDiningRef(prefix){
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return `${prefix}-${Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('').toUpperCase()}`;
}

export function getDiningDemoData(initial){
  try {
    const stored = JSON.parse(localStorage.getItem(DINING_DEMO_KEY) || 'null');
    if(stored){
      const stock = new Map(diningList(stored.menu).filter(dish=>Number.isInteger(dish.stock)).map(dish=>[dish.id,dish.stock]));
      return {...initial,menu:initial.menu.map(dish=>stock.has(dish.id)?{...dish,stock:stock.get(dish.id)}:dish),
        cart:diningList(stored.cart),orders:diningList(stored.orders),reservations:diningList(stored.reservations),newsletter:diningList(stored.newsletter)};
    }
  } catch { /* The demo can still run in memory. */ }
  return initial;
}

export function saveDiningDemoData(data){
  const {menu,cart,orders,reservations,newsletter} = data;
  try {localStorage.setItem(DINING_DEMO_KEY,JSON.stringify({menu,cart,orders,reservations,newsletter}));} catch { /* The current preview still works in memory. */ }
}
