import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';

const previewFrame = () => document.querySelector('.preview-frame');
const storedProjects = () => JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
const projectFor = nicheId => {
  const project = storedProjects().find(p => p.nicheId === nicheId);
  expect(project).toBeTruthy();
  return project;
};

const switchNiche = async (user, label) => {
  await user.click(screen.getByRole('button', { name: label, exact: true }));
  await waitFor(() => expect(previewFrame()).toBeTruthy());
  return previewFrame();
};

describe('Niche business workflows', () => {
  it('saves property inquiries and site visits', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await switchNiche(user, 'Real Estate');

    await user.click(within(preview).getByRole('button', { name: 'Make an inquiry' }));
    let dialog = screen.getByRole('dialog', { name: 'Property inquiry' });
    await user.type(within(dialog).getByLabelText('Name'), 'Meera Sharma');
    await user.type(within(dialog).getByLabelText('Email'), 'meera@example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Send inquiry' }));

    await waitFor(() => expect(projectFor('property').data.inquiries).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Meera Sharma', email: 'meera@example.com', status: 'New' })
    ])));

    await user.click(within(preview).getByRole('button', { name: 'View The Palm Residences' }));
    dialog = screen.getByRole('dialog', { name: 'The Palm Residences' });
    await user.click(within(dialog).getByRole('button', { name: 'Book a site visit' }));

    dialog = screen.getByRole('dialog', { name: 'Book a site visit' });
    await user.type(within(dialog).getByLabelText('Your name'), 'Meera Sharma');
    const visitDate = new Intl.DateTimeFormat('sv-SE').format(new Date(Date.now()+7*24*60*60*1000));
    await user.type(within(dialog).getByLabelText('Preferred date'), visitDate);
    await user.click(within(dialog).getByRole('button', { name: 'Request visit' }));

    await waitFor(() => expect(projectFor('property').data.visits).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Meera Sharma', date: visitDate, status: 'Requested' })
    ])));

    expect(within(preview).queryByRole('button', { name: /Visits \(1\)/ })).toBeNull();
    const editor = within(document.querySelector('.editor-panel'));
    await user.click(editor.getByRole('button', { name: 'Listings' }));
    await user.click(editor.getByRole('button', { name: 'Site visits (1)' }));
    expect(editor.getByText('Meera Sharma')).toBeInTheDocument();
    await user.selectOptions(editor.getByLabelText('Status'), 'Confirmed');
    await waitFor(() => expect(projectFor('property').data.visits[0].status).toBe('Confirmed'));
  });

  it('saves restaurant reservations and rejects an empty reservation', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await switchNiche(user, 'Cafe & Restaurant');

    await user.click(within(preview).getByRole('button', { name: 'Table reservation' }));
    const dialog = screen.getByRole('dialog', { name: 'Table reservation' });
    await user.click(within(dialog).getByRole('button', { name: 'Request table' }));
    expect(screen.getAllByText('Enter your name and choose a reservation date.').length).toBeGreaterThan(0);

    await user.type(within(dialog).getByLabelText('Name'), 'Arjun Mehta');
    await user.selectOptions(within(dialog).getByLabelText('Guests'), '4');
    const diningDate = new Intl.DateTimeFormat('sv-SE').format(new Date(Date.now()+7*24*60*60*1000));
    await user.type(within(dialog).getByLabelText('Date'), diningDate);
    await user.click(within(dialog).getByRole('button', { name: 'Request table' }));

    await waitFor(() => expect(projectFor('restaurant').data.reservations).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Arjun Mehta', guests: '4', date: diningDate, status: 'Requested' })
    ])));
    const receipt = screen.getByRole('dialog',{name:'Table requested'});
    expect(within(receipt).getByLabelText('Reference').value).toMatch(/^JT-T-/);
    await user.click(within(receipt).getByRole('button',{name:'Close dialog'}));
    const studio = within(document.querySelector('.editor-panel'));
    await user.click(studio.getByRole('button',{name:'Dining',exact:true}));
    await user.click(studio.getByRole('button',{name:'Reservations',exact:true}));
    await user.selectOptions(studio.getByLabelText('Update table'),'Confirmed');
    await waitFor(()=>expect(projectFor('restaurant').data.reservations[0].status).toBe('Confirmed'));
  });

  it('enrols a learner, saves course work and opens the student portal', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await switchNiche(user, 'Coaching & E-learning');

    expect(preview.querySelector('.coach-site')).toBeTruthy();
    expect(preview.querySelector('.site')).toBeNull();

    await user.click(within(preview).getByRole('button', { name: 'Enrol in Full-Stack Launchpad' }));
    const dialog = screen.getByRole('dialog', { name: 'Full-Stack Launchpad' });

    await user.click(within(dialog).getByRole('button', { name: 'Notes' }));
    await user.type(within(dialog).getByLabelText('Learning note'), 'Review the setup steps.');
    await user.click(within(dialog).getByRole('button', { name: /Save note/i }));

    await user.click(within(dialog).getByRole('button', { name: 'Assignments' }));
    await user.type(within(dialog).getByPlaceholderText('Paste your work or a short summary'), 'Build the first page.');
    await user.click(within(dialog).getByRole('button', { name: /Submit assignment/i }));

    await user.click(within(dialog).getByRole('button', { name: 'Tests' }));
    await user.click(within(dialog).getByRole('radio', { name: /practise one concept immediately/i }));
    await user.click(within(dialog).getByRole('radio', { name: /specific and actionable/i }));
    await user.click(within(dialog).getByRole('button', { name: /Submit test/i }));

    await waitFor(() => {
      const data = projectFor('coaching').data;
      expect(data.enrollments.some(e => e.courseId && e.completedLessons)).toBeTruthy();
      expect(data.notes).toEqual(expect.arrayContaining([expect.objectContaining({ text: 'Review the setup steps.' })]));
      expect(data.assignments).toEqual(expect.arrayContaining([expect.objectContaining({ text: 'Build the first page.' })]));
      expect(data.tests).toEqual(expect.arrayContaining([expect.objectContaining({ score: 100 })]));
    });

    await user.click(within(dialog).getByTitle('Close course'));
    await user.click(within(preview).getAllByRole('link', { name: /Student portal/i })[0]);

    expect(await screen.findByText('Full-Stack Launchpad')).toBeInTheDocument();
    expect(document.querySelector('.dash-student')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Local role preview/i })).toBeNull();
  });

  it('books a hotel room and checks the guest in', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await switchNiche(user, 'Hotel & Resort');

    await user.click(await within(preview).findByRole('button', { name: 'View Garden Suite' }));
    let dialog = screen.getByRole('dialog', { name: 'Garden Suite' });
    await user.click(within(dialog).getByRole('button', { name: 'Book now' }));

    dialog = screen.getByRole('dialog', { name: 'Reserve your stay' });
    await user.type(within(dialog).getByLabelText('Primary guest'), 'Nisha Kapoor');
    const format = new Intl.DateTimeFormat('sv-SE');
    const checkIn = format.format(new Date(Date.now()+7*24*60*60*1000));
    const checkOut = format.format(new Date(Date.now()+10*24*60*60*1000));
    await user.type(within(dialog).getByLabelText('Check-in'), checkIn);
    await user.type(within(dialog).getByLabelText('Check-out'), checkOut);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    await waitFor(() => expect(projectFor('hotel').data.bookings).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Nisha Kapoor', date: checkIn, endDate: checkOut, status: 'Confirmed' })
    ])));

    const receipt = screen.getByRole('dialog',{name:'Stay confirmed'});
    expect(within(receipt).getByLabelText('Booking reference').value).toMatch(/^TT-/);
    await user.click(within(receipt).getByRole('button',{name:'Close dialog'}));
    expect(within(preview).queryByText('Nisha Kapoor')).not.toBeInTheDocument();
    const studio = within(document.querySelector('.editor-panel'));
    await user.click(studio.getByRole('button',{name:'Front desk'}));
    await user.click(await studio.findByRole('button',{name:'Check in'}));
    await waitFor(() => expect(projectFor('hotel').data.bookings[0].status).toBe('Checked in'));
    await user.click(studio.getByRole('button',{name:'Check out'}));
    await waitFor(() => expect(projectFor('hotel').data.bookings[0].status).toBe('Checked out'));
  });

  it('books a salon appointment and adds a gym membership', async () => {
    const user = userEvent.setup();
    render(<App/>);
    let preview = await switchNiche(user, 'Salon & Beauty');

    await user.click(await within(preview).findByRole('button', { name: 'View Signature Hair Ritual' }));
    let dialog = screen.getByRole('dialog', { name: 'Signature Hair Ritual' });
    await user.click(within(dialog).getByRole('button', { name: 'Book now' }));

    dialog = screen.getByRole('dialog', { name: 'Book your visit' });
    await user.type(within(dialog).getByLabelText('Your name'), 'Tara Shah');
    await user.click(within(dialog).getByRole('button',{name:/Next opening/}));
    const salonDate = within(dialog).getByLabelText('Date').value;
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));
    await waitFor(() => expect(projectFor('salon').data.appointments).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Tara Shah', date: salonDate, status: 'Confirmed', staff:'Aanya' })
    ])));
    const receipt = screen.getByRole('dialog',{name:'Visit confirmed'});
    await user.click(within(receipt).getByRole('button',{name:'Close dialog'}));
    const salon = within(document.querySelector('.editor-panel'));
    await user.click(salon.getByRole('button',{name:'Salon',exact:true}));
    await user.click(await salon.findByRole('button',{name:'Complete'}));
    await waitFor(()=>expect(projectFor('salon').data.appointments[0].status).toBe('Completed'));

    preview = await switchNiche(user, 'Gym & Fitness');
    await user.click(await within(preview).findByRole('button', { name: 'Memberships' }));
    dialog = screen.getByRole('dialog', { name: 'Gym memberships' });
    await user.type(within(dialog).getByLabelText('Member name'), 'Dev Patel');
    await user.selectOptions(within(dialog).getByLabelText('Plan'), 'Annual');
    await user.click(within(dialog).getByRole('button', { name: 'Add membership' }));

    await waitFor(() => expect(projectFor('fitness').data.memberships).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Dev Patel', plan: 'Annual', status: 'Active' })
    ])));
    await user.click(within(screen.getByRole('dialog',{name:'Membership active'})).getByRole('button',{name:'Close dialog'}));

    await user.click(within(preview).getByRole('button', { name: 'View Strength Foundations' }));
    dialog = screen.getByRole('dialog', { name: 'Strength Foundations' });
    await user.click(within(dialog).getByRole('button', { name: 'Book now' }));

    dialog = screen.getByRole('dialog', { name: 'Book your class' });
    await user.type(within(dialog).getByLabelText('Your name'), 'Dev Patel');
    const [classDate,classTime] = within(dialog).getByLabelText('Session').value.split('|');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    await waitFor(() => expect(projectFor('fitness').data.bookings).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Dev Patel', date: classDate, time:classTime, status: 'Confirmed' })
    ])));
    await user.click(within(screen.getByRole('dialog',{name:'Class booked'})).getByRole('button',{name:'Close dialog'}));
    const gym = within(document.querySelector('.editor-panel'));
    await user.click(gym.getByRole('button',{name:'Gym',exact:true}));
    await user.click(await gym.findByRole('button',{name:'Bookings',exact:true}));
    await user.selectOptions(gym.getByLabelText('Update booking'),'Attended');
    await waitFor(()=>expect(projectFor('fitness').data.bookings[0].status).toBe('Attended'));
  });
});
