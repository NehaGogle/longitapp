import { createProject } from '../data.js';

export const COACHING_DEMO_ID = 'demo';
let project;

export function getCoachingDemoProject(){
  if(!project){
    project = createProject({name:'Coaching demo',clientBrand:'Northstar Academy',nicheId:'coaching',status:'preview'});
    project.id = COACHING_DEMO_ID;
    project.config.headline = 'Build skills you can put to work.';
    project.config.subhead = 'Hands-on courses in design, technology and communication, with mentors to help you practise and improve.';
    project.config.cta = 'Browse courses';
    const sections = project.config.sections;
    const path = sections.splice(sections.indexOf('learning-path'),1)[0];
    sections.splice(sections.indexOf('featured')+1,0,path);
  }
  return project;
}
