import { CITY_CARE_BRAND, CITY_CARE_RECEPTION, CLINIC_CONFIG_DEFAULTS, DEFAULT_CONFIG, clone, defaultSlideContent, getNiche, img } from '../data.js';
import { sampleClinicDoctors } from './clinicDoctors.js';

const niche = getNiche('clinic');
const oldSlides = defaultSlideContent(niche);
const oldDoctorImages = [niche.photo,'photo-1600210492486-724fe5c67fb0','photo-1600607687920-4e2a09cf159d'];
const oldCombinedNote = 'Hospital & outpatient clinic';

function isStockCityCare(project){
  if(project?.nicheId!=='clinic') return false;
  const {name,clientBrand,config} = project;
  if(config?.brand && config.brand!==clientBrand) return false;
  return (name==='City Care Clinic' && clientBrand==='City Care Clinic') ||
    (name==='Hospital & Clinic website' && clientBrand==='Hospital & Clinic');
}

function hasStockSlides(slides){
  return Array.isArray(slides) && slides.length===oldSlides.length && oldSlides.every((stock,index)=>{
    const slide = slides[index];
    return slide?.image===stock.image && slide.headline===stock.headline && slide.subhead===stock.subhead &&
      Object.entries(stock.position).every(([key,value])=>slide.position?.[key]===value);
  });
}

function replaceStockDoctors(data){
  const previous = data?.doctors;
  if(!Array.isArray(previous) || previous.length!==niche.products.length) return data;
  const stock = niche.products.every((department,index)=>{
    const doctor = previous[index];
    const defaults = {name:department,department,price:niche.prices[index],image:img(oldDoctorImages[index],700),
      category:niche.tag,description:niche.desc,stock:12,active:true,experience:[8,14,11][index],available:['Mon–Fri','Tue–Sat','Daily'][index]};
    return doctor?.id && Object.keys(doctor).length===Object.keys(defaults).length+1 &&
      Object.entries(defaults).every(([key,value])=>doctor[key]===value);
  });
  if(!stock) return data;

  const doctorIds = new Map(previous.map(doctor=>[doctor.department,doctor.id]));
  const doctors = sampleClinicDoctors().map(doctor=>({...doctor,id:doctorIds.get(doctor.department) || doctor.id}));
  const next = {...data,doctors};
  if(Array.isArray(data.appointments)) next.appointments = data.appointments.map(record=>{
    const doctorId = doctorIds.get(record?.doctor);
    return doctorId && !record.doctorId?{...record,doctorId}:record;
  });
  return next;
}

export function migrateClinicProjects(projects){
  let changed = false;
  const migrated = projects.map(project=>{
    if(project?.nicheId!=='clinic') return project;
    const legacyBrand = isStockCityCare(project);
    const combinedHeader = project.config?.headerNote===oldCombinedNote;
    const combinedFooter = project.config?.footerNote===oldCombinedNote;
    if(!legacyBrand && !combinedHeader && !combinedFooter) return project;
    changed = true;
    const config = {...project.config};
    if(combinedHeader) config.headerNote = CLINIC_CONFIG_DEFAULTS.headerNote;
    if(combinedFooter) config.footerNote = CLINIC_CONFIG_DEFAULTS.footerNote;
    if(!legacyBrand) return {...project,config};
    config.brand = CITY_CARE_BRAND;
    const defaults = clone(CLINIC_CONFIG_DEFAULTS);
    if(!config.heroSlides || hasStockSlides(config.heroSlides)) config.heroSlides = defaults.heroSlides;
    if(!config.sections || JSON.stringify(config.sections)===JSON.stringify(DEFAULT_CONFIG.sections)) config.sections = defaults.sections;
    if(config.subhead==null || config.subhead===niche.sub) config.subhead = defaults.subhead;
    if(config.headerNote==null || config.headerNote===DEFAULT_CONFIG.headerNote) config.headerNote = defaults.headerNote;
    if(config.footerNote==null || config.footerNote===DEFAULT_CONFIG.footerNote) config.footerNote = defaults.footerNote;
    if(config.footerEmail==null || config.footerEmail===DEFAULT_CONFIG.footerEmail) config.footerEmail = CITY_CARE_RECEPTION;
    return {...project,name:CITY_CARE_BRAND,clientBrand:CITY_CARE_BRAND,config,data:replaceStockDoctors(project.data)};
  });
  return {projects:migrated,changed};
}
