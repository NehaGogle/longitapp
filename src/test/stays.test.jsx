import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import App from '../App.jsx';
import { addStayDays, availableStayUnits, STAY_DEMO_KEY, stayToday } from '../stays/stayData.js';

it('counts peak occupancy across nights and allows same-day turnover',()=>{
  const room = {id:'suite',name:'Suite',inventory:2};
  const bookings = [
    {id:'legacy-one',item:'Suite',date:'2026-12-05',endDate:'2026-12-06',status:'Confirmed'},
    {id:'next-night',roomId:'suite',date:'2026-12-06',endDate:'2026-12-07',status:'Confirmed'},
    {id:'cancelled',roomId:'suite',date:'2026-12-05',endDate:'2026-12-07',status:'Cancelled'}
  ];
  expect(availableStayUnits(room,'2026-12-05','2026-12-07',bookings)).toBe(1);
  expect(availableStayUnits(room,'2026-12-07','2026-12-08',bookings)).toBe(2);
  expect(availableStayUnits({...room,inventory:1},'2026-12-05','2026-12-07',bookings)).toBe(0);
});

it('searches availability, compares rooms and books the selected stay by reference',async()=>{
  const user = userEvent.setup();
  window.location.hash = '#/demo/hotel';
  const first = render(<App/>);
  const form = within(await screen.findByRole('form',{name:'Search stay availability'}));
  const date = addStayDays(stayToday(),3);
  const endDate = addStayDays(date,2);
  await user.type(form.getByLabelText('Check-in'),date);
  await user.type(form.getByLabelText('Check-out'),endDate);
  await user.selectOptions(form.getByLabelText('Guests'),'4');
  await user.click(form.getByRole('button',{name:'Search stays'}));
  expect(screen.queryByRole('button',{name:'View Garden Suite'})).not.toBeInTheDocument();
  await user.click(screen.getByRole('checkbox',{name:'Compare Signature Pool Villa'}));
  await user.click(screen.getByRole('checkbox',{name:'Compare Family Residence'}));
  await user.click(screen.getByRole('button',{name:'Compare rooms (2)'}));
  await user.click(within(screen.getByRole('dialog',{name:'Compare rooms'})).getByRole('button',{name:'Select Family Residence'}));
  const booking = within(screen.getByRole('dialog',{name:'Reserve your stay'}));
  expect(booking.getByLabelText('Check-in')).toHaveValue(date);
  expect(booking.getByLabelText('Check-out')).toHaveValue(endDate);
  await user.type(booking.getByLabelText('Primary guest'),'Sample Guest');
  await user.click(booking.getByRole('button',{name:'Confirm booking'}));
  const reference = screen.getByLabelText('Booking reference').value;
  expect(reference).toMatch(/^TT-/);
  expect(JSON.parse(localStorage.getItem(STAY_DEMO_KEY)).bookings[0]).toMatchObject({reference,total:33400,guests:'4',item:'Family Residence'});
  first.unmount();
  render(<App/>);
  const navigation = within(await screen.findByRole('navigation',{name:'Resort navigation'}));
  await user.click(navigation.getByRole('button',{name:'Manage booking'}));
  const tracker = within(screen.getByRole('dialog',{name:'Manage your stay'}));
  await user.type(tracker.getByLabelText('Booking reference'),reference.toLowerCase());
  await user.click(tracker.getByRole('button',{name:'Find booking'}));
  expect(tracker.getByText('Confirmed')).toBeInTheDocument();
  expect(tracker.queryByText('Sample Guest')).not.toBeInTheDocument();
  await user.click(tracker.getByRole('button',{name:'Cancel stay'}));
  await user.click(tracker.getByRole('button',{name:'Confirm cancellation'}));
  expect(tracker.getByText('Cancelled')).toBeInTheDocument();
});
