import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { assistantFields, assistantPromptLimit, normalizeAssistantValue, validateAssistantChanges } from '../../supabase/functions/_shared/assistantEdits.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { supabase } from '../supabase.js';
import { applyAssistantChanges, assistantSnapshot, quickEdits } from './assistantSettings.js';

const targets = {admin:'Admin dashboard',public:'Public website'};
const examples = {
  admin:['Use a light theme, a navy accent and compact spacing.','Set dashboard title to "Team dashboard".','Rename operations to "Bookings and requests".'],
  public:['Set hero headline to "Welcome to our website".','Set hero description to "Discover our services and plan your next visit".','Set hero button label to "Explore our services".']
};

function displayValue(value){
  return value || '—';
}

export default function AdminAssistant({project,niche,config,sample,updateConfig,onApplied}){
  const auth = useAuth();
  const modelEnabled = import.meta.env.VITE_ADMIN_AI_ENABLED==='true' && auth.enabled && Boolean(auth.session);
  const [mode,setMode] = useState(modelEnabled?'model':'quick');
  const [target,setTarget] = useState('admin');
  const [prompt,setPrompt] = useState('');
  const [preview,setPreview] = useState(null);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const requestRef = useRef(null);
  useEffect(()=>()=>requestRef.current?.abort(),[]);

  const useModel = modelEnabled && mode==='model';
  const fields = assistantFields[target];

  function clearPreview(){ setPreview(null);setError(''); }

  async function generate(event){
    event.preventDefault();
    if(busy || !prompt.trim()) return;
    clearPreview();
    const before = assistantSnapshot(target,config,niche,project.name);
    const controller = new AbortController();
    requestRef.current = controller;
    setBusy(true);

    try {
      let changes;
      if(useModel){
        const current = Object.fromEntries(Object.entries(before).map(([key,value])=>[key,normalizeAssistantValue(fields[key],value)]));
        const result = await supabase.client().functions.invoke('admin-assistant',{
          signal:controller.signal,body:{target,nicheId:niche.id,projectId:sample?null:project.id,prompt:prompt.trim(),current}
        });
        if(result.error) throw new Error('The AI model is unavailable. Try again or switch to Quick edits.');
        changes = validateAssistantChanges(target,result.data?.changes);
      } else {
        changes = quickEdits(target,prompt.trim());
      }
      if(controller.signal.aborted) return;

      const different = Object.fromEntries(Object.entries(changes).filter(([key,value])=>before[key]!==value));
      if(!Object.keys(different).length){
        setError('No changes to preview. Try one of the examples or ask for a different value.');
        return;
      }
      setPreview({before,changes:different});
    } catch(reason){
      if(!controller.signal.aborted) setError(reason.message || 'The edit could not be previewed.');
    } finally {
      if(requestRef.current===controller){
        requestRef.current = null;
        if(!controller.signal.aborted) setBusy(false);
      }
    }
  }

  function apply(){
    if(!preview) return;
    try {
      const result = updateConfig(current=>applyAssistantChanges(current,niche,project.name,target,preview.changes,preview.before),`${targets[target]} edited with assistant`);
      if(result===null) throw new Error('This website is no longer available to edit.');
      setPreview(null);
      onApplied(target);
    } catch(reason){
      setError(reason.message || 'The changes could not be saved.');
      setPreview(null);
    }
  }

  return <div className="na-assistant">
    <section className="na-panel" aria-labelledby="assistant-title">
      <div className="na-panel-heading"><h2 id="assistant-title"><Sparkles size={17}/> AI editor</h2></div>
      <form className="na-form" onSubmit={generate}>
        <div className="na-assistant-options">
          <label>Edit target<select value={target} disabled={busy} onChange={event=>{setTarget(event.target.value);setPrompt('');clearPreview()}}>
            {Object.entries(targets).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select></label>
          {modelEnabled&&<label>Editor mode<select value={mode} disabled={busy} onChange={event=>{setMode(event.target.value);clearPreview()}}><option value="model">AI model</option><option value="quick">Quick edits</option></select></label>}
        </div>
        <label>What should change?<textarea required rows={4} maxLength={assistantPromptLimit} value={prompt} disabled={busy} onChange={event=>{setPrompt(event.target.value);clearPreview()}} placeholder={examples[target][0]}/></label>
        <div className="na-assistant-examples" aria-label="Example edits">{examples[target].map(example=><button type="button" key={example} className="btn btn-light" disabled={busy} onClick={()=>{setPrompt(example);clearPreview()}}>{example}</button>)}</div>
        <p className="na-assistant-hint">{useModel ? 'The AI model uses your instruction and the current editable labels.' : 'Quick edits run in this browser. Use an example for the supported wording.'}</p>
        <button className="btn btn-primary" type="submit" disabled={busy || !prompt.trim()}><Sparkles size={15}/>{busy?'Generating preview…':'Preview changes'}</button>
      </form>
      {error&&<p className="na-notice" role="alert">{error}</p>}
    </section>
    <section className="na-panel" aria-labelledby="assistant-review" aria-busy={busy}>
      <h2 id="assistant-review">Review changes</h2>
      {preview ? <>
        <ul className="na-assistant-diff">{Object.entries(preview.changes).map(([key,value])=><li key={key}>
          <strong>{fields[key].label}</strong><div><del>{displayValue(preview.before[key])}</del><ArrowRight size={13} aria-hidden="true"/><span>{key==='accent'&&<i aria-hidden="true" style={{backgroundColor:value}}/>}{value}</span></div>
        </li>)}</ul>
        <div className="na-assistant-actions"><button className="btn btn-light" onClick={()=>setPreview(null)}>Discard</button><button className="btn btn-primary" onClick={apply}><Check size={15}/> Apply changes</button></div>
      </> : <p>{busy?'Preparing your suggestions…':`Edits for ${targets[target].toLowerCase()} appear here before you apply them.`}</p>}
    </section>
  </div>;
}
