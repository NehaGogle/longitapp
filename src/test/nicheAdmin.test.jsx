import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import App from '../App.jsx';
import { createProject } from '../data.js';
import { DINING_DEMO_KEY } from '../dining/diningData.js';

it('lists project admins once and uses demo admins for niches without a project',async()=>{
  window.location.hash = '#/';
  render(<App/>);
  const navigation = screen.getByRole('complementary');
  await userEvent.click(within(navigation).getByRole('button',{name:'Website administration'}));
  expect(window.location.hash).toBe('#/');
  expect(await screen.findByRole('heading',{name:'Website administration'})).toBeInTheDocument();
  expect(within(navigation).getByRole('button',{name:/Client projects/})).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:/^(Client|Sample) websites$/})).not.toBeInTheDocument();
  const directory = within(screen.getByRole('region',{name:'Website dashboards'}));
  expect(directory.getAllByRole('link',{name:/^Open admin for /})).toHaveLength(9);
  expect(directory.getByRole('link',{name:'Open admin for City Care Health'}).getAttribute('href')).toMatch(/^#\/admin\/clinic\/.+/);
  expect(directory.queryByRole('link',{name:'Open admin for Clinic demo'})).not.toBeInTheDocument();
  await userEvent.click(directory.getByRole('link',{name:'Open admin for Hospital demo'}));
  expect(await screen.findByRole('heading',{name:'Meridian Hospital admin'})).toBeInTheDocument();
  const sidebar = within(screen.getByRole('complementary',{name:'Administration sidebar'}));
  expect(sidebar.getByRole('img',{name:'Meridian Hospital logo'})).toBeInTheDocument();
  expect(sidebar.queryByRole('link')).not.toBeInTheDocument();
  expect(screen.getByRole('link',{name:'View website'})).toHaveAttribute('href','#/demo/hospital');
});

it('receives a public enquiry and reflects admin status updates on the open visitor page',async()=>{
  const user = userEvent.setup();
  window.location.hash = '#/demo/restaurant';
  const visitor = render(<App/>);
  await user.click(screen.getByRole('button',{name:'Dining help'}));
  let dialog = within(screen.getByRole('dialog',{name:'Dining help'}));
  await user.type(dialog.getByLabelText('Your name'),'Sample Guest');
  await user.type(dialog.getByLabelText('Email'),'guest@example.com');
  await user.click(dialog.getByRole('button',{name:'Send enquiry'}));
  const enquiry = JSON.parse(localStorage.getItem(DINING_DEMO_KEY)).customerRequests[0];
  expect(dialog.getByText(enquiry.reference)).toBeInTheDocument();
  visitor.unmount();

  window.location.hash = '#/admin/restaurant';
  const admin = render(<App/>);
  await user.click(await screen.findByRole('button',{name:/Enquiry inbox/}));
  await user.selectOptions(screen.getByLabelText(`Status for ${enquiry.reference}`),'In progress');
  expect(screen.getByText('Sample Guest · guest@example.com')).toBeInTheDocument();
  admin.unmount();

  window.location.hash = '#/demo/restaurant';
  render(<App/>);
  await user.click(screen.getByRole('button',{name:'Dining help'}));
  dialog = within(screen.getByRole('dialog',{name:'Dining help'}));
  await user.click(dialog.getByRole('button',{name:'Track an enquiry'}));
  await user.type(dialog.getByLabelText('Enquiry reference'),enquiry.reference);
  await user.type(dialog.getByLabelText('Email used for the enquiry'),enquiry.email);
  await user.click(dialog.getByRole('button',{name:'Check status'}));
  expect(dialog.getByRole('status')).toHaveTextContent('In progress');
  expect(dialog.getByRole('status')).not.toHaveTextContent(enquiry.email);

  const latest = JSON.parse(localStorage.getItem(DINING_DEMO_KEY));
  latest.customerRequests[0].status = 'Resolved';
  act(()=>{
    localStorage.setItem(DINING_DEMO_KEY,JSON.stringify(latest));
    window.dispatchEvent(new StorageEvent('storage',{key:DINING_DEMO_KEY}));
  });
  expect(dialog.getByRole('status')).toHaveTextContent('Resolved');
});

it('publishes an edited coaching slide to the linked public site',async()=>{
  const user = userEvent.setup();
  window.location.hash = '#/admin/coaching';
  render(<App/>);
  await user.click(await screen.findByRole('button',{name:'Website content'}));
  await user.click(screen.getByRole('button',{name:'Edit slide 2'}));
  const dialog = within(screen.getByRole('dialog',{name:'Edit hero slide'}));
  const headline = dialog.getByLabelText('Slide headline');
  await user.clear(headline);
  await user.type(headline,'Build your first portfolio project.');
  await user.click(dialog.getByRole('button',{name:'Save slide'}));
  await user.click(screen.getByRole('link',{name:'View website'}));
  await user.click(await screen.findByRole('button',{name:'Next slide'}));
  expect(screen.getByRole('heading',{name:'Build your first portfolio project.'})).toBeInTheDocument();
});

it('previews and applies assistant edits only to the selected website surface',async()=>{
  const user = userEvent.setup();
  window.location.hash = '#/admin/restaurant';
  const admin = render(<App/>);
  await user.click(await screen.findByRole('button',{name:'AI editor'}));
  fireEvent.change(screen.getByLabelText('What should change?'),{target:{value:'Set dashboard title to "Juniper operations". Use a light theme, a navy accent and compact spacing.'}});
  await user.click(screen.getByRole('button',{name:'Preview changes'}));
  expect(screen.getByRole('heading',{name:'Juniper Table admin'})).toBeInTheDocument();
  expect(within(screen.getByRole('region',{name:'Review changes'})).getByText('Juniper operations')).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'Apply changes'}));
  expect(screen.getByRole('heading',{name:'Juniper operations'})).toBeInTheDocument();
  expect(document.querySelector('.na-app')).not.toHaveClass('dark');
  expect(document.querySelector('.na-app')).toHaveAttribute('data-density','compact');

  await user.selectOptions(screen.getByLabelText('Edit target'),'public');
  fireEvent.change(screen.getByLabelText('What should change?'),{target:{value:'Set hero headline to "Meet at Juniper".'}});
  await user.click(screen.getByRole('button',{name:'Preview changes'}));
  await user.click(screen.getByRole('button',{name:'Apply changes'}));
  expect(screen.getByRole('heading',{name:'Juniper operations'})).toBeInTheDocument();
  await user.click(screen.getByRole('link',{name:'View website'}));
  expect(await screen.findByRole('heading',{name:'Meet at Juniper'})).toBeInTheDocument();
  admin.unmount();

  window.location.hash = '#/admin/clinic';
  render(<App/>);
  expect(await screen.findByRole('heading',{name:'City Care Health admin'})).toBeInTheDocument();
  expect(document.querySelector('.na-app')).not.toHaveAttribute('data-density','compact');
});

it('confirms a client website appointment from its separate clinic dashboard',async()=>{
  const user = userEvent.setup();
  const project = createProject({name:'Harbour Clinic',nicheId:'clinic'});
  project.config.logo = '/harbour-logo.png';
  localStorage.setItem('longitapp.initialized.v1','1');
  localStorage.setItem('longitapp.projects.v1',JSON.stringify([project]));
  window.location.hash = `#/p/${project.id}`;
  const visitor = render(<App/>);
  await user.click(screen.getByRole('button',{name:'Book with Dr. Ananya Rao'}));
  const booking = within(screen.getByRole('dialog',{name:'Book an appointment'}));
  await user.click(booking.getByRole('button',{name:/Next opening/}));
  await user.type(booking.getByLabelText('Patient name'),'Sample Patient');
  await user.click(booking.getByRole('button',{name:'Confirm appointment'}));
  const reference = screen.getByLabelText('Booking reference').value;
  visitor.unmount();

  window.location.hash = '#/';
  render(<App/>);
  await user.click(screen.getByRole('button',{name:'Website administration'}));
  await user.click(screen.getByRole('button',{name:'Copy admin link for Harbour Clinic'}));
  expect(await navigator.clipboard.readText()).toBe(new URL(`#/admin/clinic/${project.id}`,window.location.href).href);
  await user.click(screen.getByRole('link',{name:'Open admin for Harbour Clinic'}));
  expect(await screen.findByRole('img',{name:'Harbour Clinic logo'})).toHaveAttribute('src','/harbour-logo.png');
  expect(screen.queryByRole('link',{name:/workspace|website administration/i})).not.toBeInTheDocument();
  await user.click(await screen.findByRole('button',{name:'Clinic reception'}));
  await user.click(screen.getByRole('button',{name:'Confirm',exact:true}));
  await user.click(screen.getByRole('link',{name:'View website'}));
  await user.click(await screen.findByRole('button',{name:/Manage a booking/}));
  const tracker = within(screen.getByRole('dialog',{name:'Manage appointment'}));
  await user.type(tracker.getByLabelText('Booking reference'),reference);
  await user.click(tracker.getByRole('button',{name:'Find appointment'}));
  expect(tracker.getByText('Confirmed')).toBeInTheDocument();
});
