import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

function sessionFor(email = 'owner@example.com'){
  return {
    access_token:'access-token',
    refresh_token:'refresh-token',
    user:{id:'user-1',email}
  };
}

function createMockAuthClient({initialSession = null,memberships = [],globalRole = 'user'} = {}){
  let session = initialSession;
  const listeners = new Set();
  const notify = (event,next)=>listeners.forEach(listener=>listener(event,next));

  const tableQuery = table => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => table === 'profiles'
        ? { single: vi.fn(async () => ({ data: { global_role: globalRole, full_name: 'Test User' }, error: null })) }
        : Promise.resolve({ data: memberships, error: null })
      )
    }))
  });

  return {
    auth:{
      getSession: vi.fn(async () => ({ data: { session }, error: null })),
      onAuthStateChange: vi.fn(listener => {
        listeners.add(listener);
        return { data: { subscription: { unsubscribe: vi.fn(() => listeners.delete(listener)) } } };
      }),
      signInWithPassword: vi.fn(async ({email,password}) => {
        if(password !== 'correct-password') return { data: null, error: { message: 'Invalid login credentials' } };
        session = sessionFor(email);
        notify('SIGNED_IN',session);
        return { data: { session, user: session.user }, error: null };
      }),
      signUp: vi.fn(async ({email}) => ({ data: { user: { id:'user-1',email }, session: null }, error: null })),
      signOut: vi.fn(async () => {
        session = null;
        notify('SIGNED_OUT',null);
        return { error: null };
      }),
      resetPasswordForEmail: vi.fn(async () => ({ data: {}, error: null })),
      updateUser: vi.fn(async ({password}) => ({ data: { user: { id:'user-1',email:'owner@example.com' }, password }, error: null }))
    },
    from: vi.fn(table => tableQuery(table))
  };
}

async function signIn(user,email = 'owner@example.com'){
  await user.type(screen.getByLabelText('Email'),email);
  await user.type(screen.getByLabelText('Password'),'correct-password');
  await user.click(screen.getByRole('button',{name:'Sign in'}));
}

describe('Supabase authentication', () => {
  it('signs up, signs in, restores the session and logs out', async () => {
    const user = userEvent.setup();
    const client = createMockAuthClient();
    window.location.hash = '#/';
    const first = render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading',{name:'Welcome back'})).toBeInTheDocument();

    await user.click(screen.getByRole('link',{name:'Create an account'}));
    await user.type(screen.getByLabelText('Full name'),'Owner User');
    await user.type(screen.getByLabelText('Email'),'owner@example.com');
    await user.type(screen.getByLabelText('Password'),'correct-password');
    await user.click(screen.getByRole('button',{name:'Create account'}));

    await waitFor(() => expect(client.auth.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email:'owner@example.com',
      password:'correct-password'
    })));
    expect(screen.getByText(/Account created/)).toBeInTheDocument();
    expect(localStorage.getItem('longitapp.supabase.password')).toBeNull();

    await user.click(screen.getByRole('link',{name:'Sign in'}));
    await signIn(user);

    await waitFor(() => expect(screen.getByRole('button',{name:/Client projects/})).toBeInTheDocument());
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({email:'owner@example.com',password:'correct-password'});
    expect(localStorage.getItem('longitapp.supabase.password')).toBeNull();

    first.unmount();
    render(<App authEnabled authClient={client}/>);
    await waitFor(() => expect(screen.getByRole('button',{name:/Client projects/})).toBeInTheDocument());

    await user.click(screen.getByRole('button',{name:/Your workspace/}));
    await user.click(screen.getByRole('button',{name:'Log out'}));
    await waitFor(() => expect(screen.getByRole('heading',{name:'Welcome back'})).toBeInTheDocument());
    expect(client.auth.signOut).toHaveBeenCalled();
  });

  it('redirects an unauthenticated protected route to login', async () => {
    const client = createMockAuthClient();
    window.location.hash = '#/studio/project-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading',{name:'Welcome back'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/Client projects/})).toBeNull();
  });

  it.each(['#/studio/project-1','#/admin/clinic/project-1'])('blocks a viewer from %s', async route => {
    const client = createMockAuthClient({
      initialSession:sessionFor(),
      memberships:[{project_id:'project-1',role:'viewer'}]
    });
    window.location.hash = route;
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading',{name:'Access restricted'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/Client projects/})).toBeNull();
    expect(client.from).toHaveBeenCalledWith('project_members');
  });

  it('allows an assigned editor into the studio route', async () => {
    const client = createMockAuthClient({
      initialSession:sessionFor(),
      memberships:[{project_id:'project-1',role:'editor'}]
    });
    window.location.hash = '#/studio/project-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('button',{name:/Client projects/})).toBeInTheDocument();
    expect(screen.queryByRole('heading',{name:'Access restricted'})).toBeNull();
  });

  it('allows a platform admin across project roles', async () => {
    const client = createMockAuthClient({
      initialSession:sessionFor(),
      globalRole:'platform_admin',
      memberships:[]
    });
    window.location.hash = '#/studio/project-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('button',{name:/Client projects/})).toBeInTheDocument();
  });

  it('sends password reset links and accepts a new password', async () => {
    const user = userEvent.setup();
    const client = createMockAuthClient();
    window.location.hash = '#/login';
    render(<App authEnabled authClient={client}/>);

    await user.click(screen.getByRole('link',{name:'Forgot password?'}));
    await user.type(screen.getByLabelText('Email'),'owner@example.com');
    await user.click(screen.getByRole('button',{name:'Send reset link'}));

    await waitFor(() => expect(client.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'owner@example.com',
      expect.objectContaining({redirectTo:expect.stringContaining('#/reset-password')})
    ));
    expect(screen.getByText(/If that email is registered/)).toBeInTheDocument();

    window.location.hash = '#/reset-password';
    expect(await screen.findByRole('heading',{name:'Choose a new password'})).toBeInTheDocument();
    await user.type(screen.getByLabelText('New password'),'new-password');
    await user.click(screen.getByRole('button',{name:'Update password'}));

    await waitFor(() => expect(client.auth.updateUser).toHaveBeenCalledWith({password:'new-password'}));
  });

  it('keeps protected routes closed when browser storage is tampered with', async () => {
    localStorage.setItem('longitapp.supabase.session', JSON.stringify({access_token:'forged'}));
    localStorage.setItem('longitapp.supabase.profile', JSON.stringify({global_role:'platform_admin'}));
    localStorage.setItem('longitapp.auth.role', 'platform_admin');

    const client = createMockAuthClient();
    window.location.hash = '#/studio/project-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading',{name:'Welcome back'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/Client projects/})).toBeNull();
    expect(client.from).not.toHaveBeenCalled();
  });

  it('does not grant a viewer access through role keys in localStorage', async () => {
    localStorage.setItem('longitapp.auth.role', 'platform_admin');
    localStorage.setItem('longitapp.project.role.project-1', 'owner');

    const client = createMockAuthClient({
      initialSession:sessionFor(),
      memberships:[{project_id:'project-1',role:'viewer'}]
    });
    window.location.hash = '#/studio/project-1';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading',{name:'Access restricted'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/Client projects/})).toBeNull();
    expect(client.from).toHaveBeenCalledWith('profiles');
    expect(client.from).toHaveBeenCalledWith('project_members');
  });

  it('blocks URL enumeration of another project even for an editor', async () => {
    const client = createMockAuthClient({
      initialSession:sessionFor(),
      memberships:[{project_id:'project-1',role:'editor'}]
    });
    window.location.hash = '#/studio/project-2';
    render(<App authEnabled authClient={client}/>);

    expect(await screen.findByRole('heading',{name:'Access restricted'})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:/Client projects/})).toBeNull();
  });

  it('stays in local demo mode without Supabase credentials', async () => {
    window.location.hash = '#/login';
    render(<App/>);

    expect(await screen.findByRole('heading',{name:'Welcome back'})).toBeInTheDocument();
    expect(screen.getByText(/Local demo mode/)).toBeInTheDocument();
    expect(screen.getByRole('link',{name:/Continue in local demo/})).toBeInTheDocument();
  });
});
