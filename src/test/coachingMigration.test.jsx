import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App.jsx';
import { DEFAULT_CONFIG, clone, createProject } from '../data.js';
import { useStore } from '../store.js';
import { COACHING_LATEST_SECTIONS, ensureCoachingConfig, migrateCoachingProject, migrateCoachingProjects } from '../coaching/coachingData.js';

const storedProjects = () => JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]');

// Simulates a project saved before the premium coaching redesign: an old
// section list, an accidental duplicate, and client customizations.
function legacyCoachingProject(){
  const project = createProject({name:'Old Academy',clientBrand:'Old Academy',nicheId:'coaching',status:'published'});
  project.id = 'old-coach';
  project.config.brand = 'Old Academy';
  project.config.headline = 'Custom old headline';
  project.config.sections = ['hero','hero','trust','featured','story','newsletter'];
  project.config.navLinks = clone(DEFAULT_CONFIG.navLinks);
  project.config.sectionSettings = {
    ...project.config.sectionSettings,
    featured:{...project.config.sectionSettings.featured,title:'MY CUSTOM TITLE'},
    testimonials:{quote:'MY CUSTOM QUOTE',author:'Custom Author'}
  };
  project.data.notes = [{id:'note-keep',courseId:'c1',lessonId:'l1',text:'Keep me',createdAt:new Date().toISOString()}];
  return project;
}

function seedLegacy(project){
  localStorage.setItem('longitapp.initialized.v1','true');
  localStorage.setItem('longitapp.projects.v1',JSON.stringify([project]));
  localStorage.setItem('longitapp.settings.v1',JSON.stringify({
    workspaceTheme:'light',clientTheme:'light',lastNiche:'coaching',
    lastProjectId:project.id,imageQuality:0.82,compactPreview:false,workspaceName:'Longitapp'
  }));
}

describe('Coaching persisted section migration', () => {
  it('adds every latest coaching section and removes duplicates', () => {
    const old = legacyCoachingProject();
    const {project,changed} = migrateCoachingProject(old);

    expect(changed).toBe(true);
    COACHING_LATEST_SECTIONS.forEach(id => expect(project.config.sections).toContain(id));
    expect(new Set(project.config.sections).size).toBe(project.config.sections.length);
    expect(project.config.sections.filter(id => id === 'hero')).toHaveLength(1);
    // A client-added section is not discarded.
    expect(project.config.sections).toContain('story');
  });

  it('preserves project content and client customizations', () => {
    const old = legacyCoachingProject();
    const {project} = migrateCoachingProject(old);

    expect(project.config.brand).toBe('Old Academy');
    expect(project.config.headline).toBe('Custom old headline');
    expect(project.config.sectionSettings.featured.title).toBe('MY CUSTOM TITLE');
    expect(project.config.sectionSettings.testimonials).toEqual({quote:'MY CUSTOM QUOTE',author:'Custom Author'});
    expect(project.data.notes).toEqual(old.data.notes);
    expect(project.data.courses).toEqual(old.data.courses);
    expect(project.config.navLinks.some(link => String(link.href).includes('/coaching/student'))).toBe(true);
    expect(project.config.sectionSettings.admissions).toBeTruthy();
  });

  it('leaves new coaching projects and non-coaching projects unchanged', () => {
    const freshCoaching = createProject({name:'Fresh',nicheId:'coaching'});
    expect(migrateCoachingProject(freshCoaching).changed).toBe(false);

    const commerce = createProject({name:'Shop',nicheId:'commerce'});
    const result = migrateCoachingProject(commerce);
    expect(result.changed).toBe(false);
    expect(result.project).toBe(commerce);
  });

  it('migrates a project list once and reports no further changes', () => {
    const old = legacyCoachingProject();
    const first = migrateCoachingProjects([old]);
    expect(first.changed).toBe(true);
    const second = migrateCoachingProjects(first.projects);
    expect(second.changed).toBe(false);
    expect(second.projects[0].config.sections).toEqual(first.projects[0].config.sections);
  });

  it('persists the migration on load so refresh and reopen keep all sections', async () => {
    const old = legacyCoachingProject();
    seedLegacy(old);

    render(<App/>);
    await waitFor(() => {
      const stored = storedProjects().find(p => p.id === 'old-coach');
      expect(stored).toBeTruthy();
      COACHING_LATEST_SECTIONS.forEach(id => expect(stored.config.sections).toContain(id));
    });
    expect(storedProjects()[0].config.sectionSettings.featured.title).toBe('MY CUSTOM TITLE');

    // Simulate a browser restart: render again from the persisted storage.
    render(<App/>);
    await waitFor(() => {
      const stored = storedProjects().find(p => p.id === 'old-coach');
      expect(new Set(stored.config.sections).size).toBe(stored.config.sections.length);
      expect(stored.config.sections).toContain('admissions');
      expect(stored.config.sections).toContain('testimonials');
    });
  });

  it('persists migration for imported projects', async () => {
    let store;
    function Harness(){ store = useStore(); return null; }
    render(<Harness/>);

    const imported = legacyCoachingProject();
    act(() => { store.importData(JSON.stringify({projects:[imported]})); });

    await waitFor(() => {
      const sections = storedProjects()[0].config.sections;
      COACHING_LATEST_SECTIONS.forEach(id => expect(sections).toContain(id));
    });
  });

  it('renders the public coaching site from a migrated old project', async () => {
    seedLegacy(legacyCoachingProject());
    window.location.hash = '#/p/old-coach';
    render(<App/>);

    await waitFor(() => expect(document.querySelector('.coach-site')).toBeTruthy());
    expect(document.querySelector('.ca-hero h1')?.textContent).toContain('Custom old headline');
    expect(document.querySelector('.ca-admissions')).toBeTruthy();
    expect(document.querySelector('.ca-stories')).toBeTruthy();
  });

  it('ensureCoachingConfig is idempotent for safety-net callers', () => {
    const once = ensureCoachingConfig(legacyCoachingProject().config);
    const twice = ensureCoachingConfig(once);
    expect(twice).toEqual(once);
  });
});
