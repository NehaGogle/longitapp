import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { createProject } from '../data.js';

function seedCoaching(){
  const project = createProject({name:'Northstar Academy',clientBrand:'Northstar',nicheId:'coaching',status:'published'});
  project.id = 'coach-1';
  project.data.enrollments[0].completedLessons = [project.data.courses[0].lessons[0].id];
  project.data.assignments[0].status = 'Submitted';
  project.data.assignments[0].grade = null;
  project.data.courses[1].published = false;
  localStorage.setItem('longitapp.initialized.v1','true');
  localStorage.setItem('longitapp.projects.v1',JSON.stringify([project]));
  localStorage.setItem('longitapp.settings.v1',JSON.stringify({
    workspaceTheme:'light',clientTheme:'light',lastNiche:'coaching',
    lastProjectId:project.id,imageQuality:0.82,compactPreview:false,workspaceName:'Longitapp'
  }));
  return project;
}

const storedProject = () => JSON.parse(localStorage.getItem('longitapp.projects.v1') || '[]').find(p => p.id === 'coach-1');

function sessionFor(){
  return {access_token:'access',refresh_token:'refresh',user:{id:'user-1',email:'teacher@example.com'}};
}

function createMockAuthClient({memberships = [],globalRole = 'user'} = {}){
  const listeners = new Set();
  let session = sessionFor();
  const tableQuery = table => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => table === 'profiles'
        ? {single: vi.fn(async () => ({data:{global_role:globalRole,full_name:'Test User'},error:null}))}
        : Promise.resolve({data:memberships,error:null}))
    }))
  });
  return {
    auth:{
      getSession: vi.fn(async () => ({data:{session},error:null})),
      onAuthStateChange: vi.fn(listener => {
        listeners.add(listener);
        return {data:{subscription:{unsubscribe:vi.fn(()=>listeners.delete(listener))}}};
      }),
      signInWithPassword: vi.fn(async () => ({data:{session,user:session.user},error:null})),
      signUp: vi.fn(async () => ({data:{user:session.user,session:null},error:null})),
      signOut: vi.fn(async () => { session = null; return {error:null}; }),
      resetPasswordForEmail: vi.fn(async () => ({data:{},error:null})),
      updateUser: vi.fn(async () => ({data:{user:session.user},error:null}))
    },
    from: vi.fn(table => tableQuery(table))
  };
}

describe('Coaching dedicated experience', () => {
  it('shares demo enrolment and progress between the site and student portal', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/demo/coaching';
    render(<App/>);

    await user.click(await screen.findByRole('button',{name:'Open Full-Stack Launchpad'}));
    const course = screen.getByRole('dialog',{name:'Full-Stack Launchpad'});
    await user.click(within(course).getByRole('button',{name:'Enrol in this course'}));
    await user.click(within(course).getByRole('button',{name:'Mark lesson complete'}));
    expect(within(course).getByText('33% complete')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(within(screen.getByRole('banner')).getByRole('link',{name:'Student portal'}));
    expect(await screen.findByRole('button',{name:/Full-Stack Launchpad.*33%/})).toBeInTheDocument();
    await user.click(screen.getByRole('link',{name:'Back to public site'}));
    expect(await screen.findByRole('button',{name:'Continue Full-Stack Launchpad'})).toBeInTheDocument();
  });

  it('tracks student lesson completion in the existing project store', async () => {
    const user = userEvent.setup();
    const project = seedCoaching();
    window.location.hash = '#/coaching/student/coach-1';
    render(<App/>);

    await user.click(await screen.findByRole('button', { name: 'My courses' }));
    const secondLesson = project.data.courses[0].lessons[1];
    await user.click(screen.getByRole('button', { name: `Open lesson ${secondLesson.title}` }));
    await user.click(screen.getByRole('button', { name: /Mark lesson complete/i }));

    await waitFor(() => {
      const enrollment = storedProject().data.enrollments.find(e => e.courseId === project.data.courses[0].id);
      expect(enrollment.completedLessons).toContain(secondLesson.id);
    });
    expect(document.querySelector('.dash-student')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Course builder' })).toBeNull();
  });

  it('lets a teacher publish a course and grade a submission', async () => {
    const user = userEvent.setup();
    const project = seedCoaching();
    window.location.hash = '#/coaching/teacher/coach-1';
    render(<App/>);

    await user.click(await screen.findByRole('button', { name: 'Course builder' }));
    await user.click(screen.getByRole('button', { name: 'Unpublish course' }));
    await waitFor(() => expect(storedProject().data.courses[0].published).toBe(false));

    await user.click(screen.getByRole('button', { name: 'Submissions' }));
    const submission = storedProject().data.assignments[0];
    const grade = screen.getByLabelText(`Grade for ${submission.id}`);
    await user.clear(grade);
    await user.type(grade, '92');
    await user.tab();

    await waitFor(() => {
      const updated = storedProject().data.assignments.find(a => a.id === submission.id);
      expect(updated.grade).toBe(92);
      expect(updated.status).toBe('Graded');
    });
  });

  it('lets an admin manage the catalogue and publish announcements', async () => {
    const user = userEvent.setup();
    seedCoaching();
    window.location.hash = '#/coaching/admin/coach-1';
    render(<App/>);

    await user.click(await screen.findByRole('button', { name: 'Catalogue' }));
    await user.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(storedProject().data.courses[1].published).toBe(true));

    await user.click(screen.getByRole('button', { name: 'Announcements' }));
    await user.type(screen.getByPlaceholderText('e.g. New cohort opens Friday'), 'New cohort opens Friday');
    await user.type(screen.getByPlaceholderText('Share what learners should know'), 'Applications are now live.');
    await user.click(screen.getByRole('button', { name: /Publish announcement/i }));

    await waitFor(() => expect(storedProject().data.announcements).toEqual(expect.arrayContaining([
      expect.objectContaining({title:'New cohort opens Friday',body:'Applications are now live.'})
    ])));
  });

  it('exposes coaching-only sections and learning controls in the studio', async () => {
    const user = userEvent.setup();
    seedCoaching();
    window.location.hash = '#/';
    render(<App/>);

    await user.click(await screen.findByTitle('Coaching & E-learning'));
    await user.click(screen.getByRole('button', { name: 'Sections' }));
    expect(screen.getAllByText('Learning path').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Instructor spotlight').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Progress showcase').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Learning' }));
    expect(screen.getByText('Learning portal')).toBeInTheDocument();
    expect(screen.getByText('Coaching sections')).toBeInTheDocument();
    expect(screen.getByText('Course categories')).toBeInTheDocument();
  });

  it('blocks a viewer from the teacher dashboard in Supabase mode', async () => {
    seedCoaching();
    const client = createMockAuthClient({memberships:[{project_id:'coach-1',role:'viewer'}]});
    window.location.hash = '#/coaching/teacher/coach-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
    expect(document.querySelector('.dash-teacher')).toBeNull();
    expect(client.from).toHaveBeenCalledWith('project_members');
  });

  it('allows an assigned editor into the teacher dashboard in Supabase mode', async () => {
    seedCoaching();
    const client = createMockAuthClient({memberships:[{project_id:'coach-1',role:'editor'}]});
    window.location.hash = '#/coaching/teacher/coach-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('button', { name: 'Course builder' })).toBeInTheDocument();
    expect(document.querySelector('.dash-teacher')).toBeTruthy();
  });
});
