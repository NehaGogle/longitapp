import { DEFAULT_CONFIG, clone, defaultSlideContent, getNiche, img } from '../data.js';
import { STAY_BRAND, STAY_CONTACT, STAY_DEFAULTS, sampleStayRooms } from './stayRooms.js';

const niche = getNiche('hotel');
const stockSlides = defaultSlideContent(niche);
const previousImages = [niche.photo,'photo-1600210492486-724fe5c67fb0','photo-1600607687920-4e2a09cf159d'];

function upgradeRooms(data){
  const old = data?.rooms;
  if(!Array.isArray(old) || old.length!==niche.products.length) return data;
  const untouched = niche.products.every((name,index)=>{
    const room = old[index];
    const defaults = {name,price:niche.prices[index],image:img(previousImages[index],700),category:niche.tag,description:niche.desc,stock:12,active:true,capacity:[2,2,4][index],available:true};
    return room?.id && Object.keys(room).length===Object.keys(defaults).length+2 && Object.entries(defaults).every(([key,value])=>room[key]===value) &&
      JSON.stringify(room.amenities)===JSON.stringify(['Wi-Fi','Breakfast','Pool access']);
  });
  if(!untouched) return data;
  const rooms = sampleStayRooms().map((room,index)=>old[index]?{...room,id:old[index].id}:room);
  const links = new Map(old.map(room=>[room.name,room.id]));
  const bookings = Array.isArray(data.bookings)?data.bookings.map(booking=>!booking?.roomId&&links.has(booking?.item)?{...booking,roomId:links.get(booking.item)}:booking):data.bookings;
  return {...data,rooms,bookings};
}

export function migrateStayProjects(projects){
  let changed = false;
  const updated = projects.map(project=>{
    if(project?.nicheId!=='hotel' || project.name!==`${niche.name} website` || project.clientBrand!==niche.name ||
      (project.config?.brand && project.config.brand!==niche.name)) return project;
    changed = true;
    const config = {...project.config,brand:STAY_BRAND};
    const defaults = clone(STAY_DEFAULTS);
    if(!config.heroSlides || (config.heroSlides.length===stockSlides.length&&stockSlides.every((slide,index)=>{
      const current = config.heroSlides[index];
      return current?.image===slide.image && current.headline===slide.headline && current.subhead===slide.subhead &&
        Object.entries(slide.position).every(([key,value])=>current.position?.[key]===value);
    }))) config.heroSlides = defaults.heroSlides;
    if(!config.sections || JSON.stringify(config.sections)===JSON.stringify(DEFAULT_CONFIG.sections)) config.sections = defaults.sections;
    if(config.headline==null || config.headline===niche.hero) config.headline = defaults.headline;
    if(config.subhead==null || config.subhead===niche.sub) config.subhead = defaults.subhead;
    if(config.headerNote==null || config.headerNote===DEFAULT_CONFIG.headerNote) config.headerNote = defaults.headerNote;
    if(config.footerNote==null || config.footerNote===DEFAULT_CONFIG.footerNote) config.footerNote = defaults.footerNote;
    if(config.footerEmail==null || config.footerEmail===DEFAULT_CONFIG.footerEmail) config.footerEmail = STAY_CONTACT;
    return {...project,name:STAY_BRAND,clientBrand:STAY_BRAND,config,data:upgradeRooms(project.data)};
  });
  return {projects:updated,changed};
}
