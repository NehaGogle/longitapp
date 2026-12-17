import { useSyncExternalStore } from 'react';
import { createProject, getNiche, healthcareBrand, mergeConfig, withNicheHero } from './data.js';
import { getCoachingDemoProject } from './coaching/coachingDemo.js';
import { commerceProducts } from './ecommerce/ecommerceData.js';
import { PROPERTY_DEMO_KEY, getPropertyDemoData } from './property/propertyData.js';
import { CLINIC_DEMO_KEY, HOSPITAL_DEMO_KEY } from './clinic/clinicData.js';
import { DINING_DEMO_KEY } from './dining/diningData.js';
import { STAY_DEMO_KEY } from './stays/stayData.js';
import { BEAUTY_DEMO_KEY } from './beauty/beautyData.js';
import { TRAINING_DEMO_KEY } from './training/trainingData.js';
import { DINING_BRAND } from './dining/diningMenu.js';
import { STAY_BRAND } from './stays/stayRooms.js';
import { BEAUTY_BRAND } from './beauty/beautyServices.js';
import { TRAINING_BRAND } from './training/trainingSeed.js';

const demoKeys = {
  commerce:'longitapp.commerce-demo.v1', property:PROPERTY_DEMO_KEY,
  hospital:HOSPITAL_DEMO_KEY, clinic:CLINIC_DEMO_KEY, restaurant:DINING_DEMO_KEY,
  coaching:'longitapp.coaching-demo.v1', hotel:STAY_DEMO_KEY, salon:BEAUTY_DEMO_KEY, fitness:TRAINING_DEMO_KEY
};
const demoChannels = new Map();

function demoSeed(nicheId){
  if(nicheId==='coaching') return getCoachingDemoProject();
  const brands = {
    commerce:'Atelier & Co.', property:'Palm Estates', hospital:healthcareBrand('hospital'), clinic:healthcareBrand('clinic'),
    restaurant:DINING_BRAND, hotel:STAY_BRAND, salon:BEAUTY_BRAND, fitness:TRAINING_BRAND
  };
  const brand = brands[nicheId] || getNiche(nicheId).name;
  const project = createProject({nicheId,name:brand,clientBrand:brand,status:'preview'});
  project.id = nicheId==='commerce' ? 'demo' : `demo-${nicheId}`;
  if(nicheId==='commerce') project.data.products = commerceProducts();
  if(nicheId==='property'){
    Object.assign(project.config,{
      subhead:'Explore homes for sale and rent in Bengaluru, from city apartments to quiet garden villas.',
      headerNote:'BENGALURU, INDIA', sections:['hero','featured','trust','story','faq','newsletter']
    });
    project.data = getPropertyDemoData(false);
  }
  return project;
}

function storedObject(raw){
  try {
    const value = JSON.parse(raw);
    return value && typeof value==='object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

function makeDemoChannel(nicheId){
  const seed = demoSeed(nicheId);
  const dataKey = demoKeys[nicheId];
  const configKey = `${dataKey}.config`;
  const listeners = new Set();
  let snapshot = seed;
  let lastData;
  let lastConfig;

  function getSnapshot(){
    try {
      const rawData = localStorage.getItem(dataKey);
      const rawConfig = localStorage.getItem(configKey);
      if(rawData!==lastData || rawConfig!==lastConfig){
        snapshot = {
          ...seed,
          data:{...seed.data,...storedObject(rawData)},
          config:withNicheHero(mergeConfig(seed.config,storedObject(rawConfig)),nicheId)
        };
        lastData = rawData;
        lastConfig = rawConfig;
      }
    } catch { /* Browser storage can be disabled. Keep the current session usable. */ }
    return snapshot;
  }

  function notify(){ listeners.forEach(listener=>listener()); }

  function refresh(event){
    if(event.key===dataKey || event.key===configKey || event.key===null) notify();
  }

  function subscribe(listener){
    if(!listeners.size){
      window.addEventListener('storage',refresh);
      try {
        if(localStorage.getItem(dataKey)===null) localStorage.setItem(dataKey,JSON.stringify(getSnapshot().data));
      } catch { /* New demos remain available in memory. */ }
    }
    listeners.add(listener);
    return ()=>{
      listeners.delete(listener);
      if(!listeners.size) window.removeEventListener('storage',refresh);
    };
  }

  function update(field,key,updater){
    const current = getSnapshot();
    const value = updater(current[field]);
    snapshot = {...current,[field]:value};
    try {
      const raw = JSON.stringify(value);
      localStorage.setItem(key,raw);
      if(field==='data') lastData = raw;
      else lastConfig = raw;
    } catch { /* Retain the edit in memory for this tab if storage is unavailable. */ }
    notify();
    return value;
  }

  return {subscribe,getSnapshot,updateData:updater=>update('data',dataKey,updater),updateConfig:updater=>update('config',configKey,updater)};
}

const idleChannel = {subscribe:()=>()=>{},getSnapshot:()=>null};

export function useDemoProject(nicheId){
  if(demoKeys[nicheId] && !demoChannels.has(nicheId)) demoChannels.set(nicheId,makeDemoChannel(nicheId));
  const channel = demoChannels.get(nicheId) || idleChannel;
  const project = useSyncExternalStore(channel.subscribe,channel.getSnapshot);
  return {project,updateData:channel.updateData,updateConfig:channel.updateConfig};
}
