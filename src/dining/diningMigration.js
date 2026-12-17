import { DEFAULT_CONFIG, clone, defaultSlideContent, getNiche, img } from '../data.js';
import { DINING_BRAND, DINING_CONFIG_DEFAULTS, DINING_CONTACT, sampleDiningMenu } from './diningMenu.js';

const niche = getNiche('restaurant');
const stockSlides = defaultSlideContent(niche);
const stockPhotos = [niche.photo,'photo-1600210492486-724fe5c67fb0','photo-1600607687920-4e2a09cf159d'];

function upgradeMenu(data){
  const old = data?.menu;
  if(!Array.isArray(old) || old.length!==niche.products.length) return data;
  const stock = niche.products.every((name,index)=>{
    const dish = old[index];
    const defaults = {name,price:niche.prices[index],image:img(stockPhotos[index],700),category:['Small plates','Mains','Desserts'][index],
      description:niche.desc,stock:12,active:true,spicy:index===1};
    return dish?.id && Object.keys(dish).length===Object.keys(defaults).length+1 && Object.entries(defaults).every(([key,value])=>dish[key]===value);
  });
  if(!stock) return data;
  const olderIds = {'mushroom-toast':old[0].id,'tomato-rigatoni':old[1].id,'pistachio-tiramisu':old[2].id};
  return {...data,menu:sampleDiningMenu().map(dish=>olderIds[dish.id]?{...dish,id:olderIds[dish.id]}:dish)};
}

export function migrateDiningProjects(projects){
  let changed = false;
  const updated = projects.map(project=>{
    if(project?.nicheId!=='restaurant' || project.name!==`${niche.name} website` || project.clientBrand!==niche.name ||
      (project.config?.brand && project.config.brand!==niche.name)) return project;
    changed = true;
    const config = {...project.config,brand:DINING_BRAND};
    const defaults = clone(DINING_CONFIG_DEFAULTS);
    if(!config.heroSlides || (config.heroSlides.length===stockSlides.length&&stockSlides.every((slide,index)=>{
      const current = config.heroSlides[index];
      return current?.image===slide.image && current.headline===slide.headline && current.subhead===slide.subhead &&
        Object.entries(slide.position).every(([key,value])=>current.position?.[key]===value);
    }))) config.heroSlides = defaults.heroSlides;
    if(!config.sections || JSON.stringify(config.sections)===JSON.stringify(DEFAULT_CONFIG.sections)) config.sections = defaults.sections;
    if(config.subhead==null || config.subhead===niche.sub) config.subhead = defaults.subhead;
    if(config.headerNote==null || config.headerNote===DEFAULT_CONFIG.headerNote) config.headerNote = defaults.headerNote;
    if(config.footerNote==null || config.footerNote===DEFAULT_CONFIG.footerNote) config.footerNote = defaults.footerNote;
    if(config.footerEmail==null || config.footerEmail===DEFAULT_CONFIG.footerEmail) config.footerEmail = DINING_CONTACT;
    return {...project,name:DINING_BRAND,clientBrand:DINING_BRAND,config,data:upgradeMenu(project.data)};
  });
  return {projects:updated,changed};
}
