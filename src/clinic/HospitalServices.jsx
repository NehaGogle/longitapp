import React from 'react';
import { ArrowRight, BedDouble, ClipboardList, FlaskConical, Stethoscope, Users } from 'lucide-react';
import { Modal } from '../ui.jsx';

const services = [
  {id:'outpatient',title:'Outpatient departments',icon:Stethoscope,summary:'Find a specialist and book an OPD appointment.',details:'Choose your department and doctor, select an available appointment and keep your booking reference for check-in.'},
  {id:'admission',title:'Planned admissions',icon:BedDouble,summary:'Know what to bring and where to check in.',details:'Ask the admissions desk to confirm your arrival time, check-in location and paperwork. Keep any admission referral and your insurance details available for the desk.'},
  {id:'diagnostics',title:'Diagnostics & imaging',icon:FlaskConical,summary:'Find information on lab visits, imaging and reports.',details:'Contact the diagnostics desk through reception to check appointment requirements, document collection and how to receive a report.'},
  {id:'visitors',title:'Ward visits',icon:Users,summary:'Check visitor access before travelling.',details:'Reception can confirm visiting hours, ward access and any visitor limits for the hospital unit you are visiting.'}
];

export const hospitalGuides = [
  {title:'Admission checklist',icon:BedDouble,body:'Before a planned stay, confirm your admission documents, arrival time and check-in desk.',action:'View admission details',key:'admission'},
  {title:'Visitor access',icon:Users,body:'Check visiting hours and access arrangements with reception before going to the ward.',action:'View ward visit details',key:'visitors'},
  {title:'Billing & insurance',icon:ClipboardList,body:'Ask reception for the billing desk, accepted payment methods and insurance paperwork for your planned visit.',action:'Contact reception',key:'contact'},
  {title:'Diagnostics & lab reports',icon:FlaskConical,body:'Find out where to go for sample collection, imaging appointments and report collection.',action:'View diagnostics details',key:'diagnostics'}
];

export function HospitalServices({id,onChoose}){
  return <section className="cl-section cl-content hospital-services" id={id}>
    <div className="cl-section-head"><div><h2>Hospital services</h2><p>Find the right department, desk or visitor information.</p></div></div>
    <div className="hospital-service-grid">{services.map(({id,title,icon:Icon,summary})=><button key={id} onClick={()=>onChoose(id)}>
      <span className="cl-quick-icon"><Icon size={23}/></span><strong>{title}</strong><small>{summary}</small><ArrowRight className="hospital-service-arrow" size={18}/>
    </button>)}</div>
  </section>;
}

export function HospitalServiceDetails({id,onDoctors,onContact,onClose}){
  const service = services.find(item=>item.id===id);
  if(!service) return null;
  const canFindDoctor = id==='outpatient' && onDoctors;
  return <Modal title={service.title} onClose={onClose} footer={<button className="cl-button" onClick={canFindDoctor?onDoctors:onContact}>{canFindDoctor?'Find an outpatient doctor':'Contact reception'}</button>}>
    <p>{service.details}</p>
  </Modal>;
}
