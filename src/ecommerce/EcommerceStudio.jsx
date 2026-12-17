import React, { useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, Copy, Store as StoreIcon, Sparkles, Save, Tag, LayoutGrid, WandSparkles } from 'lucide-react';
import { Field, Toggle } from '../ui.jsx';
import { clone, img, uid } from '../data.js';
import { ensureCommerceConfig, money } from './ecommerceData.js';

function Row({title,note,children}){
  return <div className="ec-studio-row"><div><b>{title}</b>{note&&<small>{note}</small>}</div>{children}</div>;
}

export default function CommerceTab({cfg,data,editConfig,editField,endField,setImageTarget,updateData,notify}){
  const config = ensureCommerceConfig(cfg);
  const [expanded,setExpanded] = useState(null);
  const [newSeller,setNewSeller] = useState('');
  const commerce = config.commerce||{};
  const products = Array.isArray(data?.products)?data.products:[];
  const sellers = Array.isArray(data?.sellers)?commerce.sellers:commerce.sellers;

  const setCommerce = (key,value,label)=>editConfig(c=>({...c,commerce:{...ensureCommerceConfig(c).commerce,[key]:value}}),label||'Marketplace settings updated');

  const patchProduct = (id,patch,label='Product updated')=>updateData(d=>({...d,products:(d.products||[]).map(p=>p.id===id?{...p,...patch}:p)}),{history:true,label,notification:label});

  const addProduct = ()=>{
    const product = {
      id:uid('product'),name:'New marketplace piece',price:999,compareAt:null,category:'Essentials',brand:config.brand,
      rating:4.6,reviews:0,stock:10,active:true,seller:config.brand,badge:'NEW',
      description:'Describe this piece for your customers.',image:img('photo-1441986300917-64674bd600d8',900),
      gallery:[],colors:['Sand'],sizes:[],specs:[['Material','Thoughtfully selected'],['Delivery','Ships in 2–4 working days']]
    };
    updateData(d=>({...d,products:[product,...(d.products||[])]}),{history:true,label:'Product added',notification:'Product added'});
    setExpanded(product.id);notify('Product added to your store');
  };

  const duplicateProduct = product=>{
    const copy={...clone(product),id:uid('product'),name:`${product.name} (copy)`};
    updateData(d=>({...d,products:[copy,...(d.products||[])]}),{history:true,label:'Product duplicated',notification:'Product duplicated'});
  };

  const removeProduct = product=>{
    updateData(d=>({...d,products:(d.products||[]).filter(p=>p.id!==product.id),cart:(d.cart||[]).filter(i=>i.id!==product.id),wishlist:(d.wishlist||[]).filter(id=>id!==product.id)}),{history:true,label:'Product removed',notification:'Product removed'});
    if(expanded===product.id)setExpanded(null);
  };

  const patchSeller = (id,patch)=>setCommerce('sellers',sellers.map(s=>s.id===id?{...s,...patch}:s),'Seller updated');

  return <div className="editor-fields ec-studio">
    <div className="lt-divider"><b><LayoutGrid size={13}/> Marketplace layout</b></div>
    <Field label="Homepage hero layout" hint="Editorial uses a split composition, campaign overlays the image and gallery uses a framed layout.">
      <select value={commerce.heroLayout||'editorial'} onChange={e=>setCommerce('heroLayout',e.target.value,'Hero layout changed')}>
        <option value="editorial">Editorial split</option><option value="campaign">Full-bleed campaign</option><option value="gallery">Framed gallery</option>
      </select>
    </Field>
    <Field label="Product card style">
      <select value={commerce.productCardStyle||'boutique'} onChange={e=>setCommerce('productCardStyle',e.target.value,'Product card style changed')}>
        <option value="boutique">Boutique</option><option value="minimal">Minimal</option><option value="editorial">Editorial</option>
      </select>
    </Field>
    <Toggle checked={commerce.sectionAnimations!==false} onChange={v=>setCommerce('sectionAnimations',v,'Section animations updated')} label="Section animations" description="Subtle transitions only; reduced-motion preferences always win."/>
    <Toggle checked={commerce.showSuggestions!==false} onChange={v=>setCommerce('showSuggestions',v,'Search suggestions updated')} label="Search suggestions" description="Show matching products as customers type in the header."/>

    <div className="lt-divider"><b><Tag size={13}/> Promotional banners</b></div>
    <p className="lt-hint">Banner copy is editable here; images can be changed from the Content tab’s hero uploader or by pasting an Unsplash photo id.</p>
    {(commerce.promos||[]).map((promo,index)=><div key={promo.id} className="ec-studio-card">
      <b>Banner {index+1}</b>
      <Field label="Tag"><input value={promo.tag||''} onChange={e=>setCommerce('promos',commerce.promos.map(p=>p.id===promo.id?{...p,tag:e.target.value}:p),'Banner updated')}/></Field>
      <Field label="Title"><input value={promo.title||''} onChange={e=>setCommerce('promos',commerce.promos.map(p=>p.id===promo.id?{...p,title:e.target.value}:p),'Banner updated')}/></Field>
      <Field label="Body"><input value={promo.body||''} onChange={e=>setCommerce('promos',commerce.promos.map(p=>p.id===promo.id?{...p,body:e.target.value}:p),'Banner updated')}/></Field>
      <Field label="Photo id"><input value={promo.image||''} onChange={e=>setCommerce('promos',commerce.promos.map(p=>p.id===promo.id?{...p,image:e.target.value}:p),'Banner updated')}/></Field>
      <button className="btn btn-light" onClick={()=>setCommerce('promos',commerce.promos.filter(p=>p.id!==promo.id),'Banner removed')}><Trash2 size={13}/> Remove banner</button>
    </div>)}
    <button className="btn btn-outline full" onClick={()=>setCommerce('promos',[...(commerce.promos||[]),{id:uid('promo'),tag:'NEW',title:'New promotion',body:'Add a short, considered message.',image:'photo-1483985988355-763728e1935b',cta:'Shop the edit'}],'Banner added')}><Plus size={14}/> Add banner</button>
    <Field label="Free shipping threshold (₹)"><input type="number" value={commerce.freeShippingThreshold||0} onChange={e=>setCommerce('freeShippingThreshold',money(e.target.value),'Shipping threshold updated')}/></Field>
    <Field label="Demo coupon code"><input value={commerce.coupon||''} onChange={e=>setCommerce('coupon',e.target.value.toUpperCase(),'Coupon updated')} onBlur={()=>{}}/></Field>

    <div className="lt-divider"><b><StoreIcon size={13}/> Featured sellers</b></div>
    {sellers.map(seller=><div key={seller.id} className="ec-studio-card">
      <Field label="Store name"><input value={seller.name} onChange={e=>patchSeller(seller.id,{name:e.target.value})}/></Field>
      <Field label="Category"><input value={seller.tag} onChange={e=>patchSeller(seller.id,{tag:e.target.value})}/></Field>
      <Field label="Description"><input value={seller.description} onChange={e=>patchSeller(seller.id,{description:e.target.value})}/></Field>
      <button className="btn btn-light" onClick={()=>setCommerce('sellers',sellers.filter(s=>s.id!==seller.id),'Seller removed')}><Trash2 size={13}/> Remove seller</button>
    </div>)}
    <div className="ec-inline-add"><input placeholder="New store name" value={newSeller} onChange={e=>setNewSeller(e.target.value)}/><button onClick={()=>{if(!newSeller.trim())return;setCommerce('sellers',[...sellers,{id:uid('seller'),name:newSeller.trim(),tag:'Independent',rating:4.8,image:'photo-1441986300917-64674bd600d8',description:'A considered independent store.'}],'Seller added');setNewSeller('')}}><Plus size={13}/> Add</button></div>

    <div className="lt-divider"><b><Sparkles size={13}/> Products</b></div>
    <p className="lt-hint">Upload a product image with the image button. Cropping reuses the studio’s image editor.</p>
    <button className="btn btn-outline full" onClick={addProduct}><Plus size={14}/> Add product</button>
    {products.map(product=><div key={product.id} className="ec-studio-card">
      <Row title={product.name} note={`${product.category} · ${money(product.price)}`}>
        <div className="ec-studio-actions">
          <button title="Edit product" onClick={()=>setExpanded(expanded===product.id?null:product.id)}>{expanded===product.id?'Close':'Edit'}</button>
          <button title="Duplicate product" onClick={()=>duplicateProduct(product)}><Copy size={12}/></button>
          <button title="Remove product" onClick={()=>removeProduct(product)}><Trash2 size={12}/></button>
        </div>
      </Row>
      {expanded===product.id&&<div className="ec-product-editor">
        <Field label="Name"><input value={product.name} onChange={e=>patchProduct(product.id,{name:e.target.value},'Product name updated')}/></Field>
        <div className="ec-editor-pair">
          <Field label="Price (₹)"><input type="number" value={product.price} onChange={e=>patchProduct(product.id,{price:money(e.target.value)},'Product price updated')}/></Field>
          <Field label="Stock"><input type="number" value={product.stock} onChange={e=>patchProduct(product.id,{stock:Number(e.target.value)},'Stock updated')}/></Field>
        </div>
        <div className="ec-editor-pair">
          <Field label="Category"><input value={product.category} onChange={e=>patchProduct(product.id,{category:e.target.value},'Category updated')}/></Field>
          <Field label="Brand"><input value={product.brand} onChange={e=>patchProduct(product.id,{brand:e.target.value},'Brand updated')}/></Field>
        </div>
        <Field label="Description"><textarea rows="3" value={product.description||''} onChange={e=>patchProduct(product.id,{description:e.target.value},'Description updated')}/></Field>
        <Field label="Colours (comma separated)"><input value={(product.colors||[]).join(', ')} onChange={e=>patchProduct(product.id,{colors:e.target.value.split(',').map(s=>s.trim()).filter(Boolean)},'Variants updated')}/></Field>
        <button className="btn btn-light" onClick={()=>setImageTarget({type:'product',productId:product.id})}><ImageIcon size={13}/> Upload product image</button>
      </div>}
    </div>)}

    <div className="lt-divider"><b><WandSparkles size={13}/> Colours & typography</b></div>
    <Field label="Accent colour"><input type="color" value={config.accent||'#7657f6'} onChange={e=>editField('accent',e.target.value,'Accent colour changed')} onBlur={()=>endField?.('accent')}/></Field>
    <p className="lt-hint">Body and heading fonts, sizes and surface colours are in the Design tab. Header, navigation and footer copy are in the Site tab.</p>

    <div className="lt-divider"><b><Save size={13}/> Save & restore</b></div>
    <div className="info-note">Every edit is auto-saved to this browser. Use the History tab (or the clock button above) to save a named version and restore it later. Undo and redo work across all marketplace edits.</div>
  </div>;
}
