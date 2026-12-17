import { assistantFields, normalizeAssistantValue, validateAssistantChanges } from '../../supabase/functions/_shared/assistantEdits.js';
import { withNicheHero } from '../data.js';
import { nicheOperations } from '../nicheOperations.js';

export function adminAppearance(config,niche,brand){
  const defaults = {
    title:`${brand} admin`,intro:'',theme:'workspace',accent:niche.color,density:'comfortable',
    operationsLabel:nicheOperations[niche.id].operations,inboxLabel:'Enquiry inbox',contentLabel:'Website content'
  };
  return Object.fromEntries(Object.entries(assistantFields.admin).map(([key,field])=>[
    key,normalizeAssistantValue(field,config.adminAppearance?.[key]) ?? defaults[key]
  ]));
}

export function assistantSnapshot(target,config,niche,projectName){
  const current = withNicheHero(config,niche.id);
  if(target==='admin') return adminAppearance(current,niche,current.brand || projectName);
  const first = current.heroSlides?.[0];
  return {
    headline:(first?.headline!==niche.hero && first?.headline) || current.headline || niche.hero,
    subhead:(first?.subhead!==niche.sub && first?.subhead) || current.subhead || niche.sub,
    cta:current.cta || niche.cta
  };
}

export function applyAssistantChanges(config,niche,projectName,target,changes,before){
  const patch = validateAssistantChanges(target,changes);
  const current = assistantSnapshot(target,config,niche,projectName);
  if(Object.keys(patch).some(key=>current[key]!==before[key])) {
    throw new Error('These settings changed after your preview. Preview the edit again.');
  }
  if(target==='admin') return {...config,adminAppearance:{...config.adminAppearance,...patch}};

  const next = {...withNicheHero(config,niche.id),...patch};
  const firstSlidePatch = {};
  if(patch.headline) firstSlidePatch.headline = patch.headline;
  if(patch.subhead) firstSlidePatch.subhead = patch.subhead;
  if(next.heroSlides?.length && Object.keys(firstSlidePatch).length){
    const [first,...other] = next.heroSlides;
    next.heroSlides = [{...first,...firstSlidePatch},...other];
  }
  return next;
}

const accents = {purple:'#7657f6',violet:'#7657f6',navy:'#25446e',blue:'#2e65b4',teal:'#157c7a',green:'#2a7850',amber:'#a86521',pink:'#a44e82'};
const editNames = {
  admin:{title:'(?:dashboard |admin )?title|heading',intro:'(?:dashboard )?(?:description|intro|subtitle)',operationsLabel:'(?:operations|operations menu)',inboxLabel:'(?:inbox|inbox menu)',contentLabel:'(?:website content|content menu)'},
  public:{headline:'(?:hero )?(?:headline|heading|title)',subhead:'(?:hero )?(?:description|subhead|subtitle)',cta:'(?:hero )?(?:button(?: label)?|cta)'}
};

export function quickEdits(target,prompt){
  const changes = {};
  const instruction = prompt.replace(/["“][^"”]*["”]/g,'').toLowerCase();
  if(/\b(?:do not|don['’]t|never|nahi|mat)\b/.test(instruction)) return changes;
  for(const [key,aliases] of Object.entries(editNames[target])){
    const pattern = new RegExp(`(?:^|[\\s,;])(?:${aliases})\\s*(?::|=|to\\b|as\\b|ko\\b)\\s*["“]([^"”]+)["”]`,'i');
    const match = prompt.match(pattern);
    if(match) changes[key] = match[1];
  }
  if(target==='admin'){
    const theme = instruction.match(/\b(light|dark|workspace)\s+(?:theme|mode|kar\s*do|banao|lagao)\b|\btheme\s*(?:to\b|ko\b|[:=])\s*(light|dark|workspace)\b/);
    const density = instruction.match(/\b(compact|comfortable)\s+(?:layout|spacing|density|kar\s*do|banao)\b|\bdensity\s*(?:to\b|ko\b|[:=])\s*(compact|comfortable)\b/);
    const colour = instruction.match(/\baccent(?:\s+colou?r)?\s*(?:to\b|ko\b|[:=])\s*(#[\da-f]{6}|[a-z]+)\b|(?:^|\s)(#[\da-f]{6}|[a-z]+)\s+accent\b/);
    if(theme) changes.theme = theme[1] || theme[2];
    if(density) changes.density = density[1] || density[2];
    if(colour){
      const value = colour[1] || colour[2];
      if(value.startsWith('#') || Object.hasOwn(accents,value)) changes.accent = accents[value] || value;
    }
  }
  return validateAssistantChanges(target,changes);
}
