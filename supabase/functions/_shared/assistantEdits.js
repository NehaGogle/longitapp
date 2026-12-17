export const assistantFields = {
  admin:{
    title:{label:'Dashboard title',max:90},
    intro:{label:'Dashboard description',max:180},
    theme:{label:'Theme',values:['workspace','light','dark']},
    accent:{label:'Accent colour',hex:true},
    density:{label:'Layout spacing',values:['comfortable','compact']},
    operationsLabel:{label:'Operations menu label',max:38},
    inboxLabel:{label:'Inbox menu label',max:38},
    contentLabel:{label:'Website content menu label',max:38}
  },
  public:{
    headline:{label:'Hero headline',max:100},
    subhead:{label:'Hero description',max:240},
    cta:{label:'Hero button label',max:38}
  }
};

export const assistantPromptLimit = 1000;

export function normalizeAssistantValue(field,value){
  if(typeof value!=='string') return null;
  const text = value.replace(/\s+/g,' ').trim();
  if(!text || /[\u0000-\u001f\u007f]/.test(text)) return null;
  if(field.values) return field.values.includes(text) ? text : null;
  if(field.hex) return /^#[0-9a-f]{6}$/i.test(text) ? text.toLowerCase() : null;
  return text.length<=field.max ? text : null;
}

export function validateAssistantChanges(target,changes){
  const fields = Object.hasOwn(assistantFields,target) && assistantFields[target];
  if(!fields || !changes || typeof changes!=='object' || Array.isArray(changes)) {
    throw new Error('The editor returned an invalid change set.');
  }
  const result = {};
  for(const [key,value] of Object.entries(changes)){
    if(!Object.hasOwn(fields,key)) throw new Error('The suggestion includes an unsupported edit.');
    if(value===null) continue;
    const normalized = normalizeAssistantValue(fields[key],value);
    if(normalized===null) throw new Error(`${fields[key].label} has an unsupported value.`);
    result[key] = normalized;
  }
  return result;
}
