import React from 'react';
import { ChevronRight, Link2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider.jsx';
import NicheGlyph from '../brand/NicheGlyph.jsx';
import { formatDate, getNiche, niches, STATUS_COLOR, STATUS_LABEL } from '../data.js';
import { StatusPill } from '../ui.jsx';
import './nicheAdmin.css';

export default function WebsiteAdministration({projects,onCopy}){
  const auth = useAuth();
  const samplesAllowed = !auth.enabled || auth.hasRole(undefined,['owner','editor']);
  const accessible = projects.filter(project=>!auth.enabled || auth.hasRole(project.id,['owner','editor']));
  const configuredNiches = new Set(accessible.map(project=>project.nicheId));
  const entries = accessible.map(project=>({project,niche:getNiche(project.nicheId)}));
  if(samplesAllowed){
    entries.push(...niches.filter(niche=>!configuredNiches.has(niche.id)).map(niche=>({niche})));
  }

  return <div className="lt-projects na-directory">
    <div className="section-head"><div><h1>Website administration</h1><p>Open a dashboard or copy its admin link.</p></div></div>
    <section aria-label="Website dashboards">
      {entries.length ? <div className="lt-project-table">
        <div className="lt-project-row head"><span>Website</span><span>Niche</span><span>Status</span><span>Updated</span><span>Actions</span></div>
        {entries.map(({project,niche})=>{
          const name = project?.name || `${niche.name} demo`;
          const path = project ? `/admin/${niche.id}/${encodeURIComponent(project.id)}` : `/admin/${niche.id}`;
          return <div className="lt-project-row na-directory-row" key={path}>
            <div className="lt-project-name"><span className="lt-recent-icon" style={{background:`${niche.color}18`,color:niche.color}}><NicheGlyph name={niche.icon} size={16}/></span><span><b>{name}</b><small>{project?.clientBrand || niche.tag}</small></span></div>
            <span>{niche.name}</span><div><StatusPill color={project ? STATUS_COLOR(project.status) : niche.color}>{project ? STATUS_LABEL(project.status) : 'Demo'}</StatusPill></div><span>{project ? formatDate(project.updatedAt) : '—'}</span>
            <div className="na-card-links"><Link className="btn btn-light" to={path} aria-label={`Open admin for ${name}`}>Open admin <ChevronRight size={15}/></Link><button className="icon-btn" aria-label={`Copy admin link for ${name}`} title="Copy admin link" onClick={()=>onCopy(path)}><Link2 size={15}/></button></div>
          </div>;
        })}
      </div> : <p>No websites available to manage.</p>}
    </section>
  </div>;
}
