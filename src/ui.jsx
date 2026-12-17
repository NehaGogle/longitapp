import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Crop, Image as ImageIcon, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { cropImage, imageTransform, objectPosition, prepareImage } from './image.js';

export function Modal({title,subtitle,children,onClose,footer,width=560}){
  useEffect(()=>{
    const onKey = e => { if(e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown',onKey);
    return () => window.removeEventListener('keydown',onKey);
  },[onClose]);
  return <div className="lt-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose?.()}}>
    <div className="lt-modal" style={{maxWidth:width}} role="dialog" aria-modal="true" aria-label={title}>
      <div className="lt-modal-head"><div><h3>{title}</h3>{subtitle&&<p>{subtitle}</p>}</div><button className="icon-btn" onClick={onClose} aria-label="Close dialog"><X size={17}/></button></div>
      <div className="lt-modal-body">{children}</div>
      {footer&&<div className="lt-modal-foot">{footer}</div>}
    </div>
  </div>;
}

export function ConfirmDialog({title='Are you sure?',message,confirmLabel='Delete',onConfirm,onClose,danger=true}){
  return <Modal title={title} onClose={onClose} width={420} footer={<>
    <button className="btn btn-light" onClick={onClose}>Cancel</button>
    <button className={danger?'btn btn-danger':'btn btn-primary'} onClick={()=>{onConfirm();onClose()}}>{confirmLabel}</button>
  </>}>
    <div className="lt-confirm"><span className={danger?'lt-confirm-icon danger':'lt-confirm-icon'}><AlertTriangle size={19}/></span><p>{message}</p></div>
  </Modal>;
}

export function Field({label,hint,children,className=''}){
  return <div className={`field ${className}`}><label>{label}</label>{children}{hint&&<small className="lt-hint">{hint}</small>}</div>;
}

export function TextInput({value,onChange,placeholder,type='text',min,max,step,disabled}){
  return <input type={type} value={value ?? ''} placeholder={placeholder} min={min} max={max} step={step} disabled={disabled} onChange={e=>onChange(e.target.value)}/>;
}

export function TextArea({value,onChange,rows=3,placeholder}){
  return <textarea rows={rows} value={value ?? ''} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/>;
}

export function Select({value,onChange,options,placeholder}){
  return <select value={value ?? ''} onChange={e=>onChange(e.target.value)}>
    {placeholder&&<option value="">{placeholder}</option>}
    {options.map(o=>{
      const val = typeof o === 'string' ? o : o.id;
      const label = typeof o === 'string' ? o : o.label;
      return <option key={val} value={val}>{label}</option>;
    })}
  </select>;
}

export function Toggle({checked,onChange,label,description}){
  return <label className="lt-toggle"><input type="checkbox" checked={Boolean(checked)} onChange={e=>onChange(e.target.checked)}/><span className="lt-toggle-track"><i/></span><span><b>{label}</b>{description&&<small>{description}</small>}</span></label>;
}

export function EmptyState({icon:Icon=ImageIcon,title,text,action}){
  return <div className="lt-empty"><span><Icon size={22}/></span><b>{title}</b><p>{text}</p>{action}</div>;
}

export function StatusPill({color,children}){
  return <span className="lt-status-pill"><i style={{background:color||'#8b90a0'}}/>{children}</span>;
}

export function Tabs({tabs,active,onChange}){
  return <div className="editor-tabs">{tabs.map(t=><button key={t.id} className={active===t.id?'on':''} onClick={()=>onChange(t.id)}>{t.label}</button>)}</div>;
}

export function ImageEditor({value,position,onApply,onRemove,aspect=16/9,label='image'}){
  const [draft,setDraft] = useState(value || '');
  const [pos,setPos] = useState({x:50,y:50,scale:100,...(position||{})});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const inputRef = useRef(null);
  useEffect(()=>{setDraft(value || '')},[value]);
  useEffect(()=>{setPos({x:50,y:50,scale:100,...(position||{})})},[position]);

  const pick = async file => {
    if(!file) return;
    setBusy(true); setError('');
    try { const result = await prepareImage(file); setDraft(result.dataUrl); setPos({x:50,y:50,scale:100}); }
    catch(e){ setError(e.message); }
    finally { setBusy(false); if(inputRef.current) inputRef.current.value=''; }
  };

  const applyCrop = async () => {
    setBusy(true); setError('');
    try {
      const cropped = await cropImage(draft,{...pos,aspect});
      onApply(cropped,pos);
    } catch(e){ setError(e.message); }
    finally { setBusy(false); }
  };

  return <div className="lt-image-editor">
    <div className="lt-image-stage">
      {draft ? <img src={draft} alt={`${label} preview`} style={{objectPosition:objectPosition(pos),transform:imageTransform(pos)}}/> : <span className="lt-image-placeholder"><ImageIcon size={24}/>No {label} uploaded yet</span>}
      {busy&&<span className="lt-image-busy">Processing image…</span>}
    </div>
    <input ref={inputRef} type="file" accept="image/*,.svg" hidden onChange={e=>pick(e.target.files?.[0])}/>
    <div className="lt-image-actions">
      <button className="btn btn-light" onClick={()=>inputRef.current?.click()}><Upload size={14}/>{draft?'Replace':'Upload'}</button>
      {draft&&<button className="btn btn-light" onClick={applyCrop} disabled={busy}><Crop size={14}/>Apply crop</button>}
      {draft&&<button className="btn btn-outline" onClick={()=>onApply(draft,pos)} disabled={busy}><Check size={14}/>Use as-is</button>}
      {draft&&onRemove&&<button className="btn btn-danger-ghost" onClick={onRemove}><Trash2 size={14}/>Remove</button>}
    </div>
    {draft&&<div className="lt-sliders">
      <label>Horizontal focus <span>{pos.x}%</span><input type="range" min="0" max="100" value={pos.x} onChange={e=>setPos(p=>({...p,x:+e.target.value}))}/></label>
      <label>Vertical focus <span>{pos.y}%</span><input type="range" min="0" max="100" value={pos.y} onChange={e=>setPos(p=>({...p,y:+e.target.value}))}/></label>
      <label>Zoom <span>{pos.scale}%</span><input type="range" min="100" max="220" value={pos.scale} onChange={e=>setPos(p=>({...p,scale:+e.target.value}))}/></label>
      <button className="lt-link-btn" onClick={()=>setPos({x:50,y:50,scale:100})}><RotateCcw size={12}/>Reset position</button>
    </div>}
    {error&&<p className="lt-error"><AlertTriangle size={13}/>{error}</p>}
  </div>;
}

export function Price({children}){
  return <b className="lt-price">{children}</b>;
}
