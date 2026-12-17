import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import App from '../App.jsx';
import { TRAINING_DEMO_KEY, trainingRemaining, trainingSessions } from '../training/trainingData.js';

it('counts seats per dated session and excludes cancelled bookings and elapsed times',()=>{
  const item = {id:'strength',name:'Strength',capacity:3,schedule:'Mon 07:00, Mon 18:30'};
  const date = '2026-11-23';
  const records = [
    {id:'occupied',classId:item.id,date,time:'18:30',guests:2,status:'Confirmed'},
    {id:'cancelled',classId:item.id,date,time:'18:30',guests:1,status:'Cancelled'},
    {id:'morning',item:'Strength',date,time:'07:00',guests:1,status:'Confirmed'}
  ];
  expect(trainingRemaining(item,date,'18:30',records)).toBe(1);
  expect(trainingRemaining(item,date,'07:00',records)).toBe(2);
  expect(trainingSessions(item,[{date,day:1}],records,new Date(2026,10,23,8))).toEqual([{date,time:'18:30',remaining:1}]);
});

it('removes a sold-out personal training session until its reference is cancelled',async()=>{
  window.location.hash = '#/demo/fitness';
  const user = userEvent.setup();
  const first = render(<App/>);
  const openClass = async()=>user.click(await screen.findByRole('button',{name:'Book Personal Training',exact:true}));
  await openClass();
  const dialog = within(screen.getByRole('dialog',{name:'Book your class'}));
  const slot = dialog.getByLabelText('Session').value;
  await user.type(dialog.getByLabelText('Your name'),'Sample Member');
  await user.click(dialog.getByRole('button',{name:'Confirm booking'}));
  const reference = screen.getByLabelText('Reference').value;
  expect(reference).toMatch(/^FF-C-/);
  first.unmount();
  render(<App/>);
  await openClass();
  const next = within(screen.getByRole('dialog',{name:'Book your class'}));
  expect([...next.getByLabelText('Session').options].find(option=>option.value===slot)).toBeDisabled();
  await user.click(next.getByRole('button',{name:'Close dialog'}));
  const nav = within(screen.getByRole('navigation',{name:'Gym navigation'}));
  await user.click(nav.getByRole('button',{name:'My training'}));
  const tracker = within(screen.getByRole('dialog',{name:'My training'}));
  await user.type(tracker.getByLabelText('Reference'),reference.toLowerCase());
  await user.click(tracker.getByRole('button',{name:'Find'}));
  expect(tracker.getByText('Confirmed')).toBeInTheDocument();
  expect(tracker.queryByText('Sample Member')).not.toBeInTheDocument();
  await user.click(tracker.getByRole('button',{name:'Cancel class'}));
  await user.click(tracker.getByRole('button',{name:'Confirm cancellation'}));
  expect(JSON.parse(localStorage.getItem(TRAINING_DEMO_KEY)).bookings[0].status).toBe('Cancelled');
  await user.click(tracker.getByRole('button',{name:'Close dialog'}));
  await openClass();
  expect(within(screen.getByRole('dialog',{name:'Book your class'})).getByLabelText('Session')).toHaveValue(slot);
});
