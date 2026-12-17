import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';

const seeded = async () => {
  await waitFor(() => expect(localStorage.getItem('longitapp.projects.v1')).toBeTruthy());
  return JSON.parse(localStorage.getItem('longitapp.projects.v1'));
};

const openStudio = async user => {
  const quick = screen.queryByRole('button', { name: /Open studio/ });
  if(quick) await user.click(quick);
  else if(!document.querySelector('.studio-page')) await user.click(screen.getByTitle('E-commerce'));
  await waitFor(() => expect(document.querySelector('.studio-page')).not.toBeNull());
  await user.click(screen.getByRole('button', { name: 'Content' }));
  return document.querySelector('.preview-frame');
};

describe('Longitapp workspace', () => {
  it('renders seeded dashboard statistics and creates a project', async () => {
    const user = userEvent.setup();
    render(<App/>);

    const stat = screen.getByText('Client-ready demos').closest('.stat-card');
    expect(within(stat).getByText('03')).toBeInTheDocument();

    await user.click(screen.getByRole('button',{name:'Add a niche',exact:true}));
    expect(screen.getByText('Create client project')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Project name'),'Northwind Goods site');
    await user.type(screen.getByLabelText('Client business name'),'Northwind Goods');
    await user.click(screen.getByRole('button',{name:'Create project'}));

    const updated = screen.getByText('Client-ready demos').closest('.stat-card');
    expect(within(updated).getByText('04')).toBeInTheDocument();
    expect(screen.getByText('Project created')).toBeInTheDocument();
  });

  it('keeps the workspace theme after a refresh', async () => {
    const user = userEvent.setup();
    const first = render(<App/>);
    await user.click(screen.getByTitle('Toggle theme'));

    expect(document.documentElement.style.colorScheme).toBe('light');
    await waitFor(() => {
      const settings = JSON.parse(localStorage.getItem('longitapp.settings.v1') || '{}');
      expect(settings.workspaceTheme).toBe('light');
    });

    first.unmount();
    render(<App/>);
    expect(document.querySelector('.app:not(.dark)')).toBeInTheDocument();
  });

  it('remembers the client theme and selected project after a refresh', async () => {
    const user = userEvent.setup();
    const first = render(<App/>);
    const preview = await openStudio(user);
    const clinic = (await seeded()).find(p => p.nicheId === 'clinic');

    await user.click(within(preview).getByRole('button', { name: 'Toggle website theme' }));
    await user.click(screen.getByRole('button', { name: 'Clinic', exact: true }));

    await waitFor(() => {
      const settings = JSON.parse(localStorage.getItem('longitapp.settings.v1') || '{}');
      expect(settings.clientTheme).toBe('dark');
      expect(settings.lastProjectId).toBe(clinic.id);
    });
    const selectedId = JSON.parse(localStorage.getItem('longitapp.settings.v1')).lastProjectId;
    const selectedBrand = JSON.parse(localStorage.getItem('longitapp.projects.v1')).find(p => p.id === selectedId).clientBrand;

    first.unmount();
    render(<App/>);
    await openStudio(user);
    expect(document.querySelector('.preview-frame .site.site-dark')).not.toBeNull();
    expect(screen.getByDisplayValue(selectedBrand)).toBeInTheDocument();
  });

  it('updates the live preview when branding is edited', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await openStudio(user);
    const input = screen.getByDisplayValue('Atelier & Co.');
    await user.clear(input);
    await user.type(input,'Northwind Goods');

    const preview = document.querySelector('.preview-frame');
    expect(preview).not.toBeNull();
    expect(within(preview).getAllByText('Northwind Goods').length).toBeGreaterThan(0);
  });

  it('duplicates and reorders sections', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await openStudio(user);
    await user.click(screen.getByRole('button',{name:'Sections'}));
    expect(document.querySelectorAll('.section-row')).toHaveLength(5);

    await user.click(document.querySelector('.section-row [title="Duplicate"]'));
    expect(document.querySelectorAll('.section-row')).toHaveLength(6);

    const namesBefore = [...document.querySelectorAll('.lt-section-name')].map(n=>n.textContent);
    await user.click(document.querySelector('.section-row [title="Move down"]'));
    const namesAfter = [...document.querySelectorAll('.lt-section-name')].map(n=>n.textContent);
    expect(namesAfter[0]).toBe(namesBefore[1]);

    await user.click(screen.getByRole('button', { name: 'Add section' }));
    const options = document.querySelector('.add-options');
    await user.click(within(options).getByRole('button', { name: /Client testimonials/ }));
    expect(document.querySelectorAll('.section-row')).toHaveLength(7);

    await user.click([...document.querySelectorAll('.section-row [title="Remove"]')].at(-1));
    expect(document.querySelectorAll('.section-row')).toHaveLength(6);
  });

  it('creates notifications and exposes them in the notification centre', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await user.click(screen.getByRole('button',{name:'Add a niche',exact:true}));
    await user.type(screen.getByLabelText('Project name'),'Aster Interiors site');
    await user.type(screen.getByLabelText('Client business name'),'Aster Interiors');
    await user.click(screen.getByRole('button',{name:'Create project'}));

    await user.click(screen.getByTitle('Notifications'));
    expect(screen.getByText('Created Aster Interiors site')).toBeInTheDocument();
  });
});

describe('Client website interactions', () => {
  it('adds to cart, updates quantity and places a demo order', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await openStudio(user);
    await user.click(within(preview).getByRole('button',{name:'View Everyday Carry Tote'}));
    await user.click(screen.getByRole('button',{name:/Add to cart/i}));

    const cartButton = within(preview).getByRole('button',{name:/Open cart/});
    expect(cartButton).toHaveTextContent('1');
    await user.click(cartButton);

    const cartDialog = screen.getByText('Your cart').closest('.lt-modal');
    await user.type(within(cartDialog).getByPlaceholderText('Full name'),'Asha Rao');
    await user.type(within(cartDialog).getByPlaceholderText('you@example.com'),'asha@example.com');
    await user.click(within(cartDialog).getByRole('button',{name:/Place demo order/}));

    expect(screen.getByRole('heading',{name:'Order history'})).toBeInTheDocument();
    expect(screen.getAllByText(/Demo order placed successfully/).length).toBeGreaterThan(0);
  });

  it('books a clinic appointment with patient details', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await openStudio(user);

    // Switch the workspace to the clinic project created in the seed data.
    await user.click(screen.getByRole('button',{name:'Clinic',exact:true}));
    const preview = document.querySelector('.preview-frame');
    await user.click(await within(preview).findByRole('button',{name:'View Dr. Ananya Rao'}));

    const detailDialog = document.querySelector('.lt-modal');
    await user.click(within(detailDialog).getByRole('button',{name:/Book appointment/i}));

    const dialog = screen.getByRole('heading',{name:'Book an appointment'}).closest('.lt-modal');
    await user.type(within(dialog).getByLabelText('Patient name'),'Ravi Kumar');
    await user.click(within(dialog).getByRole('button',{name:/Next opening/}));
    const date = within(dialog).getByLabelText('Date').value;
    await user.click(within(dialog).getByRole('button',{name:'Confirm appointment'}));

    expect(screen.getAllByText(/Appointment saved/).length).toBeGreaterThan(0);
    await waitFor(() => {
      const projects = JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
      expect(projects.some(p => (p.data?.appointments || []).some(a => a.patient === 'Ravi Kumar' && a.date === date))).toBe(true);
    });

    const receipt = within(preview).getByRole('dialog',{name:'Appointment requested'});
    expect(within(receipt).getByLabelText('Booking reference').value).toMatch(/^CC-/);
    await user.click(within(receipt).getByRole('button',{name:'Close dialog'}));
    expect(within(preview).queryByText('Ravi Kumar')).not.toBeInTheDocument();
    const records = document.querySelector('.editor-panel');
    await user.click(within(records).getByRole('button',{name:'Clinic',exact:true}));
    expect(within(records).getByText('Ravi Kumar')).toBeInTheDocument();
    await user.click(within(records).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => {
      const projects = JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
      const clinic = projects.find(p => p.nicheId === 'clinic');
      expect(clinic.data.appointments[0].status).toBe('Confirmed');
    });
  });

  it('uses client search, slider, newsletter and contact controls', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await openStudio(user);

    await user.click(within(preview).getByRole('button', { name: 'Next slide' }));
    const slides = within(preview).getByRole('group', { name: 'Collection slides' });
    expect(within(slides).getByText('2 / 3')).toBeInTheDocument();
    expect(within(preview).getByRole('heading', { name: 'Make the everyday yours.' })).toBeInTheDocument();

    const search = within(preview).getByPlaceholderText('Search e-commerce…');
    await user.type(search, 'Lamp');
    expect(preview.querySelectorAll('.product-card')).toHaveLength(1);
    await user.clear(search);
    expect(preview.querySelectorAll('.product-card')).toHaveLength(3);

    const email = within(preview).getByLabelText('Email address');
    await user.type(email, 'invalid-email');
    fireEvent.submit(email.closest('form'));
    expect(screen.getAllByText('Enter a valid email address.').length).toBeGreaterThan(0);

    await user.clear(email);
    await user.type(email, 'subscriber@example.com');
    await user.click(within(preview).getByRole('button', { name: /Sign me up/ }));
    await waitFor(() => {
      const projects = JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
      expect(projects[0].data.newsletter).toEqual(expect.arrayContaining([
        expect.objectContaining({ email: 'subscriber@example.com' })
      ]));
    });

    await user.click(within(preview).getByRole('button', { name: 'Contact', exact: true }));
    const dialog = screen.getByRole('dialog', { name: 'Contact this business' });
    await user.type(within(dialog).getByLabelText('Name'), 'Rohan Verma');
    await user.type(within(dialog).getByLabelText('Email'), 'rohan@example.com');
    await user.type(within(dialog).getByLabelText('Message'), 'Please send more details.');
    await user.click(within(dialog).getByRole('button', { name: 'Send message' }));
    await waitFor(() => {
      const projects = JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
      expect(projects[0].data.messages).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'Rohan Verma', email: 'rohan@example.com', message: 'Please send more details.' })
      ]));
    });
  });

  it('renders a niche demo route without workspace controls', async () => {
    window.location.hash = '#/demo/hotel';
    render(<App/>);

    expect(await screen.findByRole('heading',{name:'Stay close to the coast.'})).toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Tide & Timber home'})).toBeInTheDocument();
    expect(screen.queryByText('Client projects')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Back to Longitapp/ })).not.toBeInTheDocument();
  });

  it('renders only the client site on a project preview route', async () => {
    const first = render(<App/>);
    const projects = await seeded();
    const id = projects[0].id;
    window.location.hash = `#/p/${id}?from=workspace`;
    first.unmount();

    render(<App/>);
    expect(screen.queryByText('Client projects')).not.toBeInTheDocument();
    expect(screen.getByRole('button',{name:/Back to Longitapp/})).toBeInTheDocument();
  });

  it('keeps preview edits scoped to the project in the route', async () => {
    const user = userEvent.setup();
    const first = render(<App/>);
    const projects = await seeded();
    const id = projects[0].id;
    window.location.hash = `#/p/${id}?from=workspace`;
    first.unmount();

    render(<App/>);

    const clientShell = document.querySelector('.client-shell');
    await user.click(within(clientShell).getByRole('button', { name: 'View Everyday Carry Tote' }));
    const dialog = within(clientShell).getByRole('dialog', { name: 'Everyday Carry Tote' });
    await user.click(within(dialog).getByRole('button', { name: /Add to cart/i }));

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
      expect(stored.find(p => p.id === id).data.cart).toHaveLength(1);
      expect(stored.filter(p => p.id !== id).every(p => !(p.data?.cart || []).length)).toBe(true);
    });
  });
});
