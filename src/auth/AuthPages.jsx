import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CircleHelp, LockKeyhole, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from '../brand/BrandLogo.jsx';
import { useAuth } from './AuthProvider.jsx';

function AuthLayout({title,subtitle,children,footer}){
  const auth = useAuth();
  return <div className="lt-auth-shell">
    <div className="lt-auth-grid">
      <aside className="lt-auth-visual" aria-hidden="true">
        <BrandLogo variant="full" surface="light" className="lt-auth-full-logo" alt=""/>
        <div className="lt-auth-visual-copy">
          <div className="eyebrow">BUILDING BEYOND TODAY.</div>
          <h2>One workspace.<br/><em>Every digital experience.</em></h2>
          <p>Create client-ready websites, portals and learning spaces — each with its own identity.</p>
          <div className="lt-auth-pills"><span>Web Solutions</span><span>App Development</span><span>AI Solutions</span><span>Digital Products</span></div>
        </div>
        <div className="lt-auth-orbit"><i/><i/><i/></div>
      </aside>
      <div className="lt-auth-card">
        <div className="lt-auth-brand"><BrandLogo variant="icon" surface="light"/><b>LONGITAPP</b><small>Building Beyond Today.</small></div>
        <h1>{title}</h1>
        <p className="lt-auth-sub">{subtitle}</p>
        {!auth.enabled&&<div className="lt-auth-notice"><CircleHelp size={15}/><span>Local demo mode — configure Supabase with environment variables to enable accounts.</span></div>}
        {children}
        {footer&&<div className="lt-auth-footer">{footer}</div>}
      </div>
    </div>
  </div>;
}

function ErrorNotice({message}){
  return message ? <p className="lt-error">{message}</p> : null;
}

export function LoginPage(){
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form,setForm] = useState({email:'',password:''});
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);

  const submit = async event=>{
    event.preventDefault();
    setError('');
    if(!form.email.includes('@')) return setError('Enter a valid email address.');
    if(!form.password) return setError('Enter your password.');
    setBusy(true);
    try {
      await auth.signIn(form);
      navigate(location.state?.from || '/',{replace:true});
    } catch(err){
      setError(err.message || 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  return <AuthLayout title="Welcome back" subtitle="Sign in to your Longitapp workspace." footer={<>New here? <Link to="/signup">Create an account</Link><Link to="/forgot-password">Forgot password?</Link></>}>
    <form className="lt-auth-form" onSubmit={submit}>
      <label>Email<input type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="you@example.com" autoComplete="email"/></label>
      <label>Password<input type="password" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="Your password" autoComplete="current-password"/></label>
      <ErrorNotice message={error || auth.error}/>
      <button className="btn btn-primary" disabled={busy} type="submit"><LockKeyhole size={15}/>{busy?'Signing in…':'Sign in'}</button>
    </form>
    <Link className="lt-auth-demo" to="/"><ArrowLeft size={14}/> Continue in local demo</Link>
  </AuthLayout>;
}

export function SignupPage(){
  const auth = useAuth();
  const navigate = useNavigate();
  const [form,setForm] = useState({fullName:'',email:'',password:''});
  const [error,setError] = useState('');
  const [done,setDone] = useState('');
  const [busy,setBusy] = useState(false);

  const submit = async event=>{
    event.preventDefault();
    setError('');
    setDone('');
    if(!form.fullName.trim()) return setError('Enter your name.');
    if(!form.email.includes('@')) return setError('Enter a valid email address.');
    if(form.password.length < 6) return setError('Use at least 6 characters for your password.');
    setBusy(true);
    try {
      const result = await auth.signUp(form);
      if(result?.session) navigate('/',{replace:true});
      else setDone('Account created. Check your email to confirm your address, then sign in.');
    } catch(err){
      setError(err.message || 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  };

  return <AuthLayout title="Create your account" subtitle="Start building client-specific websites and portals." footer={<>Already have an account? <Link to="/login">Sign in</Link></>}>
    <form className="lt-auth-form" onSubmit={submit}>
      <label>Full name<input value={form.fullName} onChange={e=>setForm(f=>({...f,fullName:e.target.value}))} placeholder="Your name" autoComplete="name"/></label>
      <label>Email<input type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="you@example.com" autoComplete="email"/></label>
      <label>Password<input type="password" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="At least 6 characters" autoComplete="new-password"/></label>
      <ErrorNotice message={error || auth.error}/>
      {done&&<p className="lt-auth-success">{done}</p>}
      <button className="btn btn-primary" disabled={busy} type="submit">{busy?'Creating account…':'Create account'}</button>
    </form>
  </AuthLayout>;
}

export function ForgotPasswordPage(){
  const auth = useAuth();
  const [email,setEmail] = useState('');
  const [error,setError] = useState('');
  const [done,setDone] = useState('');
  const [busy,setBusy] = useState(false);

  const submit = async event=>{
    event.preventDefault();
    setError('');
    setDone('');
    if(!email.includes('@')) return setError('Enter a valid email address.');
    setBusy(true);
    try {
      await auth.resetPassword(email);
      setDone('If that email is registered, a reset link has been sent.');
    } catch(err){
      setError(err.message || 'Unable to send the reset link.');
    } finally {
      setBusy(false);
    }
  };

  return <AuthLayout title="Reset your password" subtitle="We’ll send a secure reset link to your email." footer={<>Remembered it? <Link to="/login">Back to sign in</Link></>}>
    <form className="lt-auth-form" onSubmit={submit}>
      <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label>
      <ErrorNotice message={error || auth.error}/>
      {done&&<p className="lt-auth-success">{done}</p>}
      <button className="btn btn-primary" disabled={busy} type="submit"><Mail size={15}/>{busy?'Sending…':'Send reset link'}</button>
    </form>
  </AuthLayout>;
}

export function ResetPasswordPage(){
  const auth = useAuth();
  const navigate = useNavigate();
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [done,setDone] = useState('');
  const [busy,setBusy] = useState(false);
  const redirectTimer = useRef(null);
  useEffect(()=>()=>clearTimeout(redirectTimer.current),[]);

  const submit = async event=>{
    event.preventDefault();
    setError('');
    setDone('');
    if(password.length < 6) return setError('Use at least 6 characters for your new password.');
    setBusy(true);
    try {
      await auth.updatePassword(password);
      setDone('Password updated. You can sign in now.');
      redirectTimer.current = setTimeout(()=>navigate('/login',{replace:true}),900);
    } catch(err){
      setError(err.message || 'Unable to update your password.');
    } finally {
      setBusy(false);
    }
  };

  return <AuthLayout title="Choose a new password" subtitle="Use a password you have not used on this account." footer={<>Need to start over? <Link to="/login">Back to sign in</Link></>}>
    <form className="lt-auth-form" onSubmit={submit}>
      <label>New password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete="new-password"/></label>
      <ErrorNotice message={error || auth.error}/>
      {done&&<p className="lt-auth-success">{done}</p>}
      <button className="btn btn-primary" disabled={busy} type="submit">{busy?'Updating…':'Update password'}</button>
    </form>
  </AuthLayout>;
}
