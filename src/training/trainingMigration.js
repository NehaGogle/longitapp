import { DEFAULT_CONFIG, clone, defaultSlideContent, getNiche, img } from '../data.js';
import { TRAINING_BRAND, TRAINING_CONTACT, TRAINING_DEFAULTS, sampleTrainingClasses } from './trainingSeed.js';

const niche = getNiche('fitness');
const slides = defaultSlideContent(niche);
const stockPhotos = [niche.photo,'photo-1600210492486-724fe5c67fb0','photo-1600607687920-4e2a09cf159d'];

function upgradeClasses(data){
  const previous = data?.classes;
  if(!Array.isArray(previous)||previous.length!==niche.products.length) return data;
  const untouched = niche.products.every((name,index)=>{
    const item = previous[index];
    const expected = {name,price:niche.prices[index],image:img(stockPhotos[index],700),category:niche.tag,description:niche.desc,stock:12,active:true,
      schedule:['Mon 07:00','Wed 18:30','Sat 09:00'][index],coach:['Arjun','Neha','Vikram'][index]};
    return item?.id&&Object.keys(item).length===Object.keys(expected).length+1&&Object.entries(expected).every(([key,value])=>item[key]===value);
  });
  if(!untouched) return data;
  const ids = new Map(previous.map(item=>[item.name,item.id]));
  return {...data,classes:sampleTrainingClasses().map(item=>ids.has(item.name)?{...item,id:ids.get(item.name)}:item)};
}

export function migrateTrainingProjects(projects){
  let changed = false;
  const updated = projects.map(project=>{
    if(project?.nicheId!=='fitness' || project.name!==`${niche.name} website` || project.clientBrand!==niche.name ||
      (project.config?.brand&&project.config.brand!==niche.name)) return project;
    changed = true;
    const config = {...project.config,brand:TRAINING_BRAND};
    const defaults = clone(TRAINING_DEFAULTS);
    if(!config.heroSlides || (config.heroSlides.length===slides.length&&slides.every((slide,index)=>{
      const current = config.heroSlides[index];
      return current?.image===slide.image&&current.headline===slide.headline&&current.subhead===slide.subhead&&
        Object.entries(slide.position).every(([key,value])=>current.position?.[key]===value);
    }))) config.heroSlides = defaults.heroSlides;
    if(!config.sections || JSON.stringify(config.sections)===JSON.stringify(DEFAULT_CONFIG.sections)) config.sections = defaults.sections;
    if(config.headline==null || config.headline===niche.hero) config.headline = defaults.headline;
    if(config.subhead==null || config.subhead===niche.sub) config.subhead = defaults.subhead;
    if(config.cta==null || config.cta===niche.cta) config.cta = defaults.cta;
    if(config.headerNote==null || config.headerNote===DEFAULT_CONFIG.headerNote) config.headerNote = defaults.headerNote;
    if(config.footerNote==null || config.footerNote===DEFAULT_CONFIG.footerNote) config.footerNote = defaults.footerNote;
    if(config.footerEmail==null || config.footerEmail===DEFAULT_CONFIG.footerEmail) config.footerEmail = TRAINING_CONTACT;
    return {...project,name:TRAINING_BRAND,clientBrand:TRAINING_BRAND,config,data:upgradeClasses(project.data)};
  });
  return {projects:updated,changed};
}
