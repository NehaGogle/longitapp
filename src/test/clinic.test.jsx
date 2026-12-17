import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import App from '../App.jsx';
import { availableClinicSlots, clinicDate, CLINIC_DEMO_KEY, HOSPITAL_DEMO_KEY } from '../clinic/clinicData.js';
import { createProject, DEFAULT_CONFIG, defaultSlideContent, getNiche, img } from '../data.js';

it('lists only available future slots for the selected doctor and day',()=>{
  const date = '2026-11-26';
  const now = new Date(2026,10,26,9,15);
  const doctor = {id:'test',name:'Dr. Test',days:[4],slots:['09:00','09:30','10:00','10:30']};
  const appointments = [
    {id:'legacy',doctor:doctor.name,date,time:'09:30',status:'Confirmed'},
    {id:'released',doctorId:doctor.id,date,time:'10:00',status:'Cancelled'},
    {id:'completed',doctorId:doctor.id,date,time:'10:30',status:'Completed'}
  ];
  expect(availableClinicSlots(doctor,date,appointments,undefined,now)).toEqual(['10:00']);
  expect(availableClinicSlots(doctor,date,appointments,'legacy',now)).toEqual(['09:30','10:00']);
  expect(availableClinicSlots(doctor,'2026-11-27',appointments,undefined,now)).toEqual([]);
});

it('upgrades the saved City Care project in Studio and its client preview while retaining appointments',async()=>{
  const user = userEvent.setup();
  const niche = getNiche('clinic');
  const project = createProject({name:'City Care Clinic',clientBrand:'City Care Clinic',nicheId:'clinic'});
  project.config = {...project.config,
    heroSlides:defaultSlideContent(niche).map((slide,index)=>({...slide,id:`old-slide-${index}`})),
    sections:[...DEFAULT_CONFIG.sections],headerNote:DEFAULT_CONFIG.headerNote,subhead:niche.sub,
    footerNote:DEFAULT_CONFIG.footerNote,footerEmail:DEFAULT_CONFIG.footerEmail
  };
  const photos = [niche.photo,'photo-1600210492486-724fe5c67fb0','photo-1600607687920-4e2a09cf159d'];
  project.data.doctors = niche.products.map((name,index)=>({id:`old-doctor-${index}`,name,department:name,category:niche.tag,
    price:niche.prices[index],image:img(photos[index],700),description:niche.desc,stock:12,active:true,
    experience:[8,14,11][index],available:['Mon–Fri','Tue–Sat','Daily'][index]}));
  const appointment = {id:'saved-appointment',doctor:'Cardiology',patient:'Sample Patient',status:'Confirmed',date:'2026-12-10',time:'10:00'};
  project.data.appointments = [appointment];
  const customized = createProject({name:'Lakeside Clinic',nicheId:'clinic'});
  customized.config.heroImage = '/lakeside.jpg';
  const editedCityCare = createProject({name:'City Care Clinic',clientBrand:'City Care Clinic',nicheId:'clinic'});
  editedCityCare.config.heroImage = '/custom-city-care.jpg';
  editedCityCare.config.footerEmail = '';
  editedCityCare.config.sections = ['hero','featured'];
  localStorage.setItem('longitapp.initialized.v1','1');
  localStorage.setItem('longitapp.projects.v1',JSON.stringify([project,customized,editedCityCare]));
  window.location.hash = `#/studio/${project.id}`;

  render(<App/>);
  const preview = document.querySelector('.preview-frame');
  expect(await within(preview).findByRole('button',{name:'City Care Health home'})).toBeInTheDocument();
  expect(within(preview).getByRole('img',{name:/A doctor speaking with a patient/})).toHaveAttribute('src','/clinic/consultation.jpg');
  expect(within(preview).getAllByRole('button',{name:/^View Dr/})).toHaveLength(6);
  expect(within(preview).getByRole('heading',{name:'Appointment FAQs'})).toBeInTheDocument();
  const [saved,other,edited] = JSON.parse(localStorage.getItem('longitapp.projects.v1'));
  expect(saved).toMatchObject({id:project.id,name:'City Care Health'});
  expect(saved.data.appointments).toEqual([{...appointment,doctorId:'old-doctor-1'}]);
  expect(other).toEqual(customized);
  expect(edited.config).toEqual({...editedCityCare.config,brand:'City Care Health'});

  await user.click(screen.getByRole('button',{name:'Preview site'}));
  expect(await screen.findByRole('button',{name:'City Care Health home'})).toBeInTheDocument();
  expect(document.querySelector('.preview-frame')).toBeNull();
  expect(window.location.hash).toBe(`#/p/${project.id}?from=workspace`);
});

it('filters doctors and keeps the reference across reload, rescheduling and cancellation',async()=>{
  const user = userEvent.setup();
  window.location.hash = '#/demo/clinic';
  localStorage.removeItem(CLINIC_DEMO_KEY);
  const first = render(<App/>);
  await user.selectOptions(await screen.findByLabelText('Department'),'Cardiology');
  await user.selectOptions(screen.getByLabelText('Appointment type'),'Video consultation');
  expect(screen.getAllByRole('button',{name:/^View Dr/})).toHaveLength(1);
  await user.click(screen.getByRole('button',{name:'Book with Dr. Rohan Mehta'}));
  const booking = screen.getByRole('dialog',{name:'Book an appointment'});
  expect(within(booking).getByLabelText('Appointment type')).toHaveValue('Video consultation');
  await user.click(within(booking).getByRole('button',{name:/Next opening/}));
  const initialDate = within(booking).getByLabelText('Date').value;
  await user.type(within(booking).getByLabelText('Patient name'),'Sample Patient');
  await user.click(within(booking).getByRole('button',{name:'Confirm appointment'}));
  const reference = screen.getByLabelText('Booking reference').value;
  expect(reference).toMatch(/^CC-/);
  first.unmount();

  render(<App/>);
  await user.click(await screen.findByRole('button',{name:/Manage a booking/}));
  const tracking = screen.getByRole('dialog',{name:'Manage appointment'});
  await user.type(within(tracking).getByLabelText('Booking reference'),reference.toLowerCase());
  await user.click(within(tracking).getByRole('button',{name:'Find appointment'}));
  expect(within(tracking).getByText('Requested')).toBeInTheDocument();
  expect(within(tracking).queryByText('Sample Patient')).not.toBeInTheDocument();
  await user.click(within(tracking).getByRole('button',{name:'Reschedule'}));
  const reschedule = screen.getByRole('dialog',{name:'Reschedule appointment'});
  const nextWeek = new Date(`${initialDate}T12:00:00`);
  nextWeek.setDate(nextWeek.getDate()+7);
  fireEvent.change(within(reschedule).getByLabelText('Date'),{target:{value:clinicDate(nextWeek)}});
  await user.click(within(reschedule).getByRole('button',{name:'Request new time'}));
  expect(screen.getByLabelText('Booking reference')).toHaveValue(reference);
  await user.click(screen.getByRole('button',{name:'Manage this appointment'}));
  await user.click(screen.getByRole('button',{name:'Cancel appointment'}));
  await user.click(screen.getByRole('button',{name:'Confirm cancellation'}));
  expect(screen.getByText('Cancelled')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem(CLINIC_DEMO_KEY)).appointments).toEqual([
    expect.objectContaining({reference,status:'Cancelled',date:clinicDate(nextWeek)})
  ]);
});

it('gives Hospital and Clinic distinct previews and keeps their demo appointments separate',async()=>{
  const user = userEvent.setup();
  const existing = {appointments:[{id:'existing-clinic-visit',doctor:'Dr. Ananya Rao',status:'Requested'}],newsletter:[]};
  localStorage.setItem(CLINIC_DEMO_KEY,JSON.stringify(existing));
  const first = render(<App/>);
  const sidebar = within(document.querySelector('.niche-nav'));
  expect(sidebar.getByRole('button',{name:'Clinic',exact:true})).toBeInTheDocument();
  await user.click(sidebar.getByRole('button',{name:'Hospital',exact:true}));
  expect(await screen.findByRole('button',{name:'Meridian Hospital home'})).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Reception',exact:true})).toBeInTheDocument();
  expect(screen.queryByRole('link',{name:'Hospital sample'})).not.toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'Website administration'}));
  expect((await screen.findByRole('link',{name:'Open admin for Meridian Hospital'})).getAttribute('href')).toMatch(/^#\/admin\/hospital\/.+/);
  expect(screen.queryByRole('link',{name:'Open admin for Hospital demo'})).not.toBeInTheDocument();
  window.location.hash = '#/demo/hospital';
  expect(await screen.findByRole('img',{name:'Main entrance of a modern hospital'})).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:/Planned admissions/}));
  const admission = screen.getByRole('dialog',{name:'Planned admissions'});
  expect(within(admission).getByRole('button',{name:'Contact reception'})).toBeInTheDocument();
  await user.click(within(admission).getByRole('button',{name:'Close dialog'}));
  await user.click(screen.getByRole('button',{name:'Book with Dr. Vikram Kulkarni'}));
  const booking = screen.getByRole('dialog',{name:'Book an appointment'});
  await user.click(within(booking).getByRole('button',{name:/Next opening/}));
  await user.type(within(booking).getByLabelText('Patient name'),'Sample Hospital Patient');
  await user.click(within(booking).getByRole('button',{name:'Confirm appointment'}));
  const reference = screen.getByLabelText('Booking reference').value;
  expect(reference).toMatch(/^MH-/);
  expect(JSON.parse(localStorage.getItem(HOSPITAL_DEMO_KEY)).appointments[0]).toMatchObject({reference,doctorId:'vikram-kulkarni'});
  expect(JSON.parse(localStorage.getItem(CLINIC_DEMO_KEY))).toEqual(existing);

  first.unmount();
  window.location.hash = '#/demo/clinic';
  render(<App/>);
  expect(await screen.findByRole('button',{name:'City Care Health home'})).toBeInTheDocument();
  expect(screen.queryByRole('heading',{name:'Hospital services'})).not.toBeInTheDocument();
  expect(screen.getByRole('img',{name:/A doctor speaking with a patient/})).toBeInTheDocument();
});
