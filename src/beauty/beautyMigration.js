import { DEFAULT_CONFIG, clone, defaultSlideContent, getNiche, img } from '../data.js';
import { BEAUTY_BRAND, BEAUTY_CONTACT, BEAUTY_DEFAULTS, sampleBeautyArtists, sampleBeautyServices } from './beautyServices.js';

const niche = getNiche('salon');
const stockSlides = defaultSlideContent(niche);
const oldPhotos = [niche.photo,'photo-1600210492486-724fe5c67fb0','photo-1600607687920-4e2a09cf159d'];

function upgradeSalonData(data){
  if(!data) return data;
  const previous = data.services;
  const stock = Array.isArray(previous)&&previous.length===niche.products.length&&niche.products.every((name,index)=>{
    const service = previous[index];
    const defaults = {name,price:niche.prices[index],image:img(oldPhotos[index],700),category:niche.tag,description:niche.desc,stock:12,active:true};
    return service?.id&&Object.keys(service).length===Object.keys(defaults).length+1&&Object.entries(defaults).every(([key,value])=>service[key]===value);
  });
  if(!stock) return data;
  const staff = JSON.stringify(data.staff)===JSON.stringify(['Aanya','Riya','Meera'])?sampleBeautyArtists():data.staff;
  const ids = new Map(previous.map(service=>[service.name,service.id]));
  return {...data,staff,services:sampleBeautyServices().map(service=>ids.has(service.name)?{...service,id:ids.get(service.name)}:service)};
}

export function migrateBeautyProjects(projects){
  let changed = false;
  const upgraded = projects.map(project=>{
    if(project?.nicheId!=='salon' || project.name!==`${niche.name} website` || project.clientBrand!==niche.name ||
      (project.config?.brand&&project.config.brand!==niche.name)) return project;
    changed = true;
    const config = {...project.config,brand:BEAUTY_BRAND};
    const defaults = clone(BEAUTY_DEFAULTS);
    if(!config.heroSlides || (config.heroSlides.length===stockSlides.length&&stockSlides.every((slide,index)=>{
      const current = config.heroSlides[index];
      return current?.image===slide.image&&current.headline===slide.headline&&current.subhead===slide.subhead&&
        Object.entries(slide.position).every(([key,value])=>current.position?.[key]===value);
    }))) config.heroSlides = defaults.heroSlides;
    if(!config.sections || JSON.stringify(config.sections)===JSON.stringify(DEFAULT_CONFIG.sections)) config.sections = defaults.sections;
    if(config.headline==null || config.headline===niche.hero) config.headline = defaults.headline;
    if(config.subhead==null || config.subhead===niche.sub) config.subhead = defaults.subhead;
    if(config.headerNote==null || config.headerNote===DEFAULT_CONFIG.headerNote) config.headerNote = defaults.headerNote;
    if(config.footerNote==null || config.footerNote===DEFAULT_CONFIG.footerNote) config.footerNote = defaults.footerNote;
    if(config.footerEmail==null || config.footerEmail===DEFAULT_CONFIG.footerEmail) config.footerEmail = BEAUTY_CONTACT;
    return {...project,name:BEAUTY_BRAND,clientBrand:BEAUTY_BRAND,config,data:upgradeSalonData(project.data)};
  });
  return {projects:upgraded,changed};
}
