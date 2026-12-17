import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

const seeded = async () => {
  await waitFor(() => expect(localStorage.getItem('longitapp.projects.v1')).toBeTruthy());
  return JSON.parse(localStorage.getItem('longitapp.projects.v1'));
};

const previewFrame = () => document.querySelector('.preview-frame');

const openStudio = async user => {
  const quick = screen.queryByRole('button', { name: /Open studio/ });
  if(quick) await user.click(quick);
  else if(!document.querySelector('.studio-page')) await user.click(screen.getByTitle('E-commerce'));
  await waitFor(() => expect(document.querySelector('.studio-page')).not.toBeNull());
  await user.click(screen.getByRole('button', { name: 'Content' }));
  return previewFrame();
};

const openProjects = async user => {
  await user.click(screen.getByRole('button', { name: /Client projects/ }));
  return document.querySelector('.lt-projects');
};

describe('Workspace management', () => {
  it('keeps overview and design studio on separate pages', async () => {
    const user = userEvent.setup();
    render(<App/>);

    expect(document.querySelector('.welcome-row')).not.toBeNull();
    expect(document.querySelector('.studio-page')).toBeNull();
    expect(document.querySelector('.editor-panel')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Design studio' })).toBeNull();

    await user.click(screen.getByTitle('E-commerce'));
    await waitFor(() => expect(document.querySelector('.studio-page')).not.toBeNull());
    expect(document.querySelector('.welcome-row')).toBeNull();
    expect(window.location.hash).toMatch(/^#\/studio\//);

    await user.click(screen.getByRole('button', { name: 'Overview' }));
    await waitFor(() => expect(document.querySelector('.welcome-row')).not.toBeNull());
    expect(document.querySelector('.studio-page')).toBeNull();
    expect(window.location.hash).toBe('#/overview');
  });

  it('imports legacy studio-configs on first run', async () => {
    localStorage.setItem('studio-configs', JSON.stringify({
      commerce:{ brand:'Legacy Studio', accent:'#123456' }
    }));

    render(<App/>);
    await waitFor(() => {
      const projects = JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
      expect(projects).toHaveLength(1);
      expect(projects[0].id).toBe('legacy-commerce');
      expect(projects[0].config.brand).toBe('Legacy Studio');
      expect(projects[0].config.accent).toBe('#123456');
    });
  });

  it('searches, filters and sorts client projects', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const projects = await openProjects(user);

    expect(projects.querySelectorAll('.lt-project-row')).toHaveLength(4);

    const search = within(projects).getByPlaceholderText('Search by name, brand or niche');
    await user.type(search, 'Palm');
    expect(projects.querySelectorAll('.lt-project-row')).toHaveLength(2);
    expect(within(projects).getByText('Palm Estates showcase')).toBeInTheDocument();

    await user.clear(search);
    const [statusSelect, nicheSelect, sortSelect] = within(projects).getAllByRole('combobox');
    await user.selectOptions(statusSelect, 'published');
    expect(projects.querySelectorAll('.lt-project-row')).toHaveLength(2);
    expect(within(projects).getByText('Atelier & Co. storefront')).toBeInTheDocument();

    await user.selectOptions(statusSelect, 'all');
    await user.selectOptions(nicheSelect, 'clinic');
    expect(projects.querySelectorAll('.lt-project-row')).toHaveLength(2);
    expect(within(projects).getAllByText('City Care Health').length).toBeGreaterThan(0);

    await user.selectOptions(nicheSelect, 'all');
    await user.selectOptions(sortSelect, 'name');
    const names = [...projects.querySelectorAll('.lt-project-name b')].map(node => node.textContent);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('duplicates, changes status for and deletes a project with confirmation', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const projects = await openProjects(user);

    const sourceRow = screen.getByText('Atelier & Co. storefront').closest('.lt-project-row');
    await user.click(within(sourceRow).getByRole('button', { name: 'Duplicate' }));
    const copyName = 'Atelier & Co. storefront (copy)';
    const copyRow = await waitFor(() => screen.getByText(copyName).closest('.lt-project-row'));

    await user.selectOptions(within(copyRow).getByLabelText(`Status for ${copyName}`), 'published');
    await waitFor(async () => {
      const stored = await seeded();
      expect(stored.find(p => p.name === copyName)?.status).toBe('published');
    });

    await user.click(within(copyRow).getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete project?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.queryByText(copyName)).not.toBeInTheDocument());
    expect(projects.querySelectorAll('.lt-project-row')).toHaveLength(4);
  });

  it('undoes, redoes and restores a named version', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await openStudio(user);

    const brand = screen.getByDisplayValue('Atelier & Co.');
    await user.clear(brand);
    await user.type(brand, 'Undo test');
    expect(within(preview).getAllByText('Undo test').length).toBeGreaterThan(0);

    await user.click(screen.getByTitle('Undo'));
    await waitFor(() => expect(screen.getByDisplayValue('Atelier & Co.')).toBeInTheDocument());

    await user.click(screen.getByTitle('Redo'));
    await waitFor(() => expect(screen.getByDisplayValue('Undo test')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'History' }));
    const labelInput = screen.getByPlaceholderText('e.g. Before autumn edits');
    await user.type(labelInput, 'Golden version');
    await user.click(within(labelInput.closest('.editor-fields')).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('Golden version')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Content' }));
    const changed = screen.getByDisplayValue('Undo test');
    await user.clear(changed);
    await user.type(changed, 'After saving');

    await user.click(screen.getByRole('button', { name: 'History' }));
    const version = screen.getByText('Golden version').closest('.lt-version');
    await user.click(within(version).getByRole('button', { name: 'Restore' }));

    await user.click(screen.getByRole('button', { name: 'Content' }));
    expect(screen.getByDisplayValue('Undo test')).toBeInTheDocument();
  });

  it('applies design, section and site settings to the live preview', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await openStudio(user);

    await user.click(screen.getByRole('button', { name: 'Design' }));
    const design = document.querySelector('.editor-fields');
    const [, , featuredColumns] = within(design).getAllByRole('combobox');
    await user.selectOptions(featuredColumns, '2');
    expect(preview.querySelector('.product-grid.cols-2')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Sections' }));
    const featuredRow = [...document.querySelectorAll('.section-row')].find(row => row.textContent.includes('Featured collection'));
    await user.click(within(featuredRow).getByTitle('Settings'));
    const dialog = screen.getByRole('dialog', { name: 'Featured collection' });
    await user.click(within(dialog).getByRole('checkbox', { name: 'Show prices' }));
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));
    expect(within(preview).queryByText('₹1,299')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Site' }));
    const email = screen.getByDisplayValue('hello@example.com');
    await user.clear(email);
    await user.type(email, 'hello@northwind.example');
    expect(preview.querySelector('a[href="mailto:hello@northwind.example"]')).not.toBeNull();
  });

  it('uploads and crops a client logo', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await openStudio(user);
    const logoInput = document.querySelector('.editor-fields input[type="file"]');

    await user.upload(logoInput, new File(['fake image bytes'], 'northwind-logo.png', { type: 'image/png' }));
    await waitFor(() => {
      const logo = preview.querySelector('img[alt="Atelier & Co. logo"]');
      expect(logo?.getAttribute('src')).toContain('data:image/jpeg;base64,test-');
    });

    await user.click(screen.getAllByRole('button', { name: 'Crop' })[0]);
    const editor = screen.getByRole('dialog', { name: 'Adjust image' });
    await user.click(within(editor).getByRole('button', { name: 'Apply crop' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Adjust image' })).not.toBeInTheDocument());
    expect(screen.getByText('Image applied to preview')).toBeInTheDocument();
  });

  it('exports and imports workspace data', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const stored = await seeded();

    const createObjectURL = vi.fn(() => 'blob:longitapp-export');
    const revokeObjectURL = vi.fn();
    const anchorClick = HTMLAnchorElement.prototype.click;
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true, writable: true });
    HTMLAnchorElement.prototype.click = function () {};

    try {
      await user.click(screen.getByRole('button', { name: /Your workspace/ }));
      await user.click(screen.getByRole('button', { name: 'Export / import data' }));
      await user.click(screen.getByRole('button', { name: 'Download JSON' }));
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:longitapp-export');
      expect(screen.getByText('Data exported')).toBeInTheDocument();

      const imported = JSON.parse(JSON.stringify(stored));
      imported[0].name = 'Imported Northwind project';
      const textarea = screen.getByPlaceholderText('Paste exported JSON here');
      fireEvent.change(textarea, { target: { value: JSON.stringify({ projects: imported, settings: {}, history: [] }) } });
      await user.click(screen.getByRole('button', { name: 'Import' }));

      expect(screen.getAllByText('Imported Northwind project').length).toBeGreaterThan(0);
      expect(screen.getByText('Data imported')).toBeInTheDocument();
    } finally {
      HTMLAnchorElement.prototype.click = anchorClick;
    }
  });

  it('keeps connection settings local and never stores a password', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await openStudio(user);
    await user.click(screen.getByTitle('Settings'));

    await user.type(screen.getByPlaceholderText('https://your-project.supabase.co'), 'https://demo.supabase.co');
    await user.type(screen.getByPlaceholderText('Public anon key'), 'public-anon-key');
    await user.click(screen.getByRole('button', { name: 'Save connection' }));
    expect(screen.getByText(/Connection details saved/)).toBeInTheDocument();

    await waitFor(() => {
      expect(localStorage.getItem('longitapp.supabase.url')).toBe('https://demo.supabase.co');
      expect(localStorage.getItem('longitapp.supabase.anonKey')).toBe('public-anon-key');
    });

    expect(screen.queryByLabelText('Password (not stored)')).toBeNull();
    expect(screen.getByText(/Local demo mode/)).toBeInTheDocument();
    expect(localStorage.getItem('longitapp.supabase.password')).toBeNull();
    expect(localStorage.getItem('longitapp.supabase.email')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await waitFor(() => expect(localStorage.getItem('longitapp.supabase.url')).toBeNull());
  });

  it('marks notifications read and clears them', async () => {
    const user = userEvent.setup();
    render(<App/>);

    await user.click(screen.getByRole('button', { name: 'Add a niche', exact: true }));
    await user.type(screen.getByLabelText('Project name'), 'Notification test project');
    await user.type(screen.getByLabelText('Client business name'), 'Notification Test');
    await user.click(screen.getByRole('button', { name: 'Create project' }));

    await user.click(screen.getByTitle('Notifications'));
    expect(screen.getByText('Created Notification test project')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(document.querySelector('.lt-note-list button.read')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText('You are all caught up')).toBeInTheDocument();
  });

  it('switches preview devices, client theme, help and share fallback', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await openStudio(user);

    await user.click(screen.getByTitle('Tablet'));
    expect(previewFrame().classList.contains('device-tablet')).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Toggle website theme' }));
    expect(previewFrame().querySelector('.site.site-dark')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Open help centre' }));
    expect(screen.getByRole('dialog', { name: 'Longitapp guide' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Got it' }));

    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    await user.click(screen.getAllByRole('button', { name: /Share demo/ })[0]);
    await waitFor(() => expect(screen.getByText(/Preview link/)).toBeInTheDocument());
  });

  it('uses mobile navigation, top search, save version and preview', async () => {
    const user = userEvent.setup();
    const originalWidth = window.innerWidth;
    window.innerWidth = 390;
    render(<App/>);

    await user.click(screen.getByRole('button', { name: 'Toggle navigation' }));
    expect(document.querySelector('.sidebar.open')).not.toBeNull();
    await user.click(document.querySelector('.scrim'));
    expect(document.querySelector('.sidebar.open')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Toggle navigation' }));
    await user.keyboard('{Escape}');
    expect(document.querySelector('.sidebar.open')).toBeNull();
    window.innerWidth = originalWidth;

    await user.click(screen.getByTitle('E-commerce'));
    expect(document.querySelector('.editor-tabs button.on')).toHaveTextContent('Design');

    await user.type(screen.getByPlaceholderText('Search projects'), 'Palm');
    const results = document.querySelector('.lt-search-results');
    expect(results).not.toBeNull();
    await user.click(within(results).getByRole('button', { name: /Palm Estates showcase/ }));
    expect(screen.getByText('Project opened')).toBeInTheDocument();

    await user.click(screen.getByTitle('Save version'));
    expect(screen.getByText('Version saved')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /Preview/ })[0]);
    expect(window.location.hash).toMatch(/^#\/p\//);
    expect(screen.getByRole('button', { name: /Back to Longitapp/ })).toBeInTheDocument();
  });

  it('opens the profile menu beside the L avatar with account actions', async () => {
    const user = userEvent.setup();
    render(<App/>);

    expect(document.querySelector('.hamburger')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Your workspace/ }));
    const menu = document.querySelector('.lt-profile-menu');
    expect(menu).not.toBeNull();
    expect(menu.closest('.sidebar')).not.toBeNull();
    expect(within(menu).getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(within(menu).getByRole('button', { name: 'Create account' })).toBeInTheDocument();

    await user.click(document.querySelector('.lt-profile-scrim'));
    expect(document.querySelector('.lt-profile-menu')).toBeNull();
  });

  it('adds, edits and removes a managed listing with confirmation', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await openStudio(user);
    await user.click(screen.getByRole('button', { name: 'Site' }));
    await user.click(screen.getByRole('checkbox', { name: /Show management tools/ }));

    await user.click(within(preview).getByRole('button', { name: 'Seller products' }));
    const dialog = screen.getByRole('dialog', { name: 'E-commerce management' });

    await user.type(within(dialog).getByLabelText('Name'), 'Test Product');
    await user.type(within(dialog).getByLabelText('Price / detail'), '₹999');
    await user.type(within(dialog).getByLabelText('Category'), 'Essentials');
    await user.type(within(dialog).getByLabelText('Description'), 'A managed test listing');
    await user.click(within(dialog).getByRole('button', { name: 'Add item' }));

    await waitFor(() => {
      const products = JSON.parse(localStorage.getItem('longitapp.projects.v1'))[0].data.products;
      expect(products).toHaveLength(4);
      expect(products.some(p => p.name === 'Test Product')).toBe(true);
    });

    let row = [...dialog.querySelectorAll('.lt-record')].find(r => r.textContent.includes('Test Product'));
    await user.click(within(row).getByRole('button', { name: 'Edit' }));
    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Edited Product');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      const products = JSON.parse(localStorage.getItem('longitapp.projects.v1'))[0].data.products;
      expect(products.some(p => p.name === 'Edited Product')).toBe(true);
    });

    row = [...dialog.querySelectorAll('.lt-record')].find(r => r.textContent.includes('Edited Product'));
    await user.click(within(row).getByRole('button', { name: 'Remove' }));
    const confirm = screen.getByRole('dialog', { name: 'Remove item?' });
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      const products = JSON.parse(localStorage.getItem('longitapp.projects.v1'))[0].data.products;
      expect(products.some(p => p.name === 'Edited Product')).toBe(false);
    });
  });

  it('resets template changes and toggles client feature controls', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const preview = await openStudio(user);

    const brand = screen.getByDisplayValue('Atelier & Co.');
    await user.clear(brand);
    await user.type(brand, 'Temporary brand');
    expect(within(preview).getAllByText('Temporary brand').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Reset changes' }));
    await waitFor(() => expect(screen.getByDisplayValue('Atelier & Co.')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Site' }));
    await user.click(screen.getByRole('checkbox', { name: /Show developed-by credit/ }));
    expect(within(preview).getByText('Developed by Longitapp')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Show cart\/order tools/ }));
    expect(within(preview).queryByRole('button', { name: 'Cart (0)' })).toBeNull();
    expect(within(preview).queryByRole('button', { name: 'Order history' })).toBeNull();
  });

  it('validates project details and refreshes template data when the niche changes', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await openProjects(user);

    const row = screen.getByText('Atelier & Co. storefront').closest('.lt-project-row');
    await user.click(within(row).getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit project' });

    const name = within(dialog).getByLabelText('Project name');
    await user.clear(name);
    await user.click(within(dialog).getByRole('button', { name: 'Save project' }));
    expect(within(dialog).getByText('Give the project a name.')).toBeInTheDocument();

    await user.type(name, 'Atelier & Co. storefront');
    await user.selectOptions(within(dialog).getByLabelText('Niche'), 'hotel');
    await user.click(within(dialog).getByRole('button', { name: 'Save project' }));

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');
      const updated = stored.find(p => p.name === 'Atelier & Co. storefront');
      expect(updated.nicheId).toBe('hotel');
      expect(updated.data.rooms).toHaveLength(4);
      expect(updated.data.products).toBeUndefined();
    });
  });

  it('completes a navigation smoke pass without console errors', async () => {
    const errors = [];
    const errorSpy = vi.spyOn(console, 'error').mockImplementation((...args) => errors.push(args.map(String).join(' ')));
    try {
      const user = userEvent.setup();
      render(<App/>);
      await openStudio(user);

      for (const tab of ['Design', 'Sections', 'Site', 'History', 'Content']) {
        await user.click(screen.getByRole('button', { name: tab }));
      }
      await user.click(screen.getByRole('button', { name: /Client projects/ }));
      await user.click(screen.getByRole('button', { name: /Your workspace/ }));
      await user.click(screen.getByRole('button', { name: 'Export / import data' }));
      await user.click(screen.getByRole('button', { name: 'Close dialog' }));
      await user.click(screen.getByRole('button', { name: /Open help centre/ }));
      await user.click(screen.getByRole('button', { name: 'Got it' }));

      expect(errors).toEqual([]);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
