import React from 'react';
import { Columns3, House, MapPin, Search, X } from 'lucide-react';
import { Modal } from '../ui.jsx';
import { asList, PROPERTY_HERO_IMAGE, propertyLocation, propertyMode, propertyPriceLabel } from './propertyData.js';

const numberLabel = (value,suffix)=>Number(value)>0?`${Number(value).toLocaleString('en-IN')}${suffix}`:'—';

export function CompareControl({property,selected,onToggle}){
  const label = selected?'Added to compare':'Compare';
  return <button className="re-compare-control" aria-label={selected?`Remove ${property.name} from comparison`:`Compare ${property.name}`} aria-pressed={selected} onClick={()=>onToggle(property)}>
    <Columns3 size={16}/>{label}
  </button>;
}

export function PropertyComparison({properties,showPrices,onRemove,onOpen,onClose}){
  const rows = [
    ...(showPrices?[['Price',propertyPriceLabel]]:[]),
    ['Listing',property=>propertyMode(property)==='rent'?'For rent':'For sale'],
    ['Location',property=>propertyLocation(property) || '—'],
    ['Property type',property=>property.type || '—'],
    ['Bedrooms',property=>numberLabel(property.beds,'')],
    ['Bathrooms',property=>numberLabel(property.baths,'')],
    ['Area',property=>numberLabel(property.area,' sq ft')],
    ['Availability',property=>property.availability || '—'],
    ['Furnishing',property=>property.furnishing || '—'],
    ['Features',property=>asList(property.amenities).join(', ') || '—']
  ];
  return <Modal title="Compare properties" width={980} onClose={onClose}>
    {properties.length<2 ? <div className="re-empty"><Columns3 size={24}/><h3>Select another property to compare</h3><button className="re-button re-outline" onClick={onClose}>Back to properties</button></div> : <>
      <div className="re-compare-scroll" tabIndex={0} role="region" aria-label="Side-by-side property comparison">
        <table className="re-compare-table" aria-label="Property comparison">
          <thead><tr><th scope="col">Property</th>{properties.map(property=><th scope="col" key={property.id}>
            <div className="re-compare-photo"><House size={24} aria-hidden="true"/><img src={property.image || PROPERTY_HERO_IMAGE} alt="" onError={event=>{event.currentTarget.hidden=true}}/></div>
            <b>{property.name}</b>
            <div><button className="re-text-action" onClick={()=>onOpen(property)}>View details</button><button className="re-remove" aria-label={`Remove ${property.name} from comparison`} onClick={()=>onRemove(property)}><X size={16}/></button></div>
          </th>)}</tr></thead>
          <tbody>{rows.map(([label,getValue])=><tr key={label}><th scope="row">{label}</th>{properties.map(property=><td key={property.id}>{getValue(property)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="re-compare-mobile-hint">Swipe the table sideways to see all properties.</p>
    </>}
  </Modal>;
}

export function PropertyNeighbourhoods({areas,onBrowse}){
  return <section className="re-neighbourhoods" id="neighbourhoods" aria-label="Browse by neighbourhood">
    <h2>Browse by neighbourhood</h2>
    <div className="re-neighbourhood-grid">{areas.map(area=><article key={area.id}>
      <MapPin size={20}/><h3>{area.location}</h3>{area.city&&<p>{area.city}</p>}
      <div>{[['sale','for sale'],['rent','for rent']].filter(([mode])=>area[mode]>0).map(([mode,label])=><button key={mode} className="re-text-action" aria-label={`Browse ${area.location} ${label}`} onClick={()=>onBrowse(area,mode)}>{area[mode]} {label}</button>)}</div>
    </article>)}</div>
  </section>;
}

export function SavedPropertySearches({searches,onApply,onRemove,onClose}){
  return <Modal title="Saved searches" width={560} onClose={onClose}>
    {searches.length ? <ul className="re-saved-searches">{searches.map(search=><li key={search.id}>
      <button className="re-search-restore" onClick={()=>onApply(search.filters)}><Search size={17}/><span><b>{search.filters.mode==='rent'?'Rent':'Buy'}</b><small>{search.label || 'All properties'}</small></span></button>
      <button className="re-remove" aria-label={`Remove saved search ${search.label || 'All properties'}`} onClick={()=>onRemove(search.id)}><X size={17}/></button>
    </li>)}</ul> : <div className="re-empty"><Search size={23}/><h3>No saved searches yet</h3><p>Apply a filter, then choose Save this search above the results.</p></div>}
  </Modal>;
}
