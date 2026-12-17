import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSupabaseClient, hasEnvSupabaseConfig } from '../supabase.js';

const AuthContext = createContext(null);

function authErrorMessage(error,fallback){
  return error?.message || (typeof error === 'string' ? error : fallback);
}

export function AuthProvider({children,client,enabled = hasEnvSupabaseConfig()}){
  const supabase = useMemo(()=> client || (enabled ? getSupabaseClient() : null),[client,enabled]);
  const [session,setSession] = useState(null);
  const [user,setUser] = useState(null);
  const [profile,setProfile] = useState(null);
  const [memberships,setMemberships] = useState([]);
  const [loading,setLoading] = useState(Boolean(enabled));
  const [identityLoading,setIdentityLoading] = useState(false);
  const [error,setError] = useState('');

  const clearIdentity = useCallback(()=>{
    setSession(null);
    setUser(null);
    setProfile(null);
    setMemberships([]);
    setIdentityLoading(false);
  },[]);

  const loadIdentity = useCallback(async currentUser=>{
    if(!supabase?.from || !currentUser) return;
    setIdentityLoading(true);
    try {
      const profileRes = await supabase.from('profiles')
        .select('global_role, full_name, avatar_url')
        .eq('id',currentUser.id)
        .single();
      if(!profileRes.error) setProfile(profileRes.data || null);

      const memberRes = await supabase.from('project_members')
        .select('project_id, role')
        .eq('user_id',currentUser.id);
      if(!memberRes.error) setMemberships(memberRes.data || []);
    } catch(err){
      setError(authErrorMessage(err,'Unable to load account permissions.'));
    } finally {
      setIdentityLoading(false);
    }
  },[supabase]);

  const applySession = useCallback(next=>{
    setSession(next || null);
    setUser(next?.user || null);
    if(next?.user) loadIdentity(next.user); else clearIdentity();
  },[loadIdentity,clearIdentity]);

  useEffect(()=>{
    if(!enabled || !supabase?.auth){
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);

    supabase.auth.getSession()
      .then(({data,error:sessionError})=>{
        if(!active) return;
        if(sessionError) setError(authErrorMessage(sessionError,'Unable to restore your session.'));
        applySession(data?.session || null);
      })
      .catch(err=>{ if(active) setError(authErrorMessage(err,'Unable to restore your session.')); })
      .finally(()=>{ if(active) setLoading(false); });

    const subscription = supabase.auth.onAuthStateChange((_event,next)=>{
      if(!active) return;
      applySession(next);
      setLoading(false);
    });

    return ()=>{
      active = false;
      subscription?.data?.subscription?.unsubscribe?.();
    };
  },[enabled,supabase,applySession]);

  const signIn = useCallback(async ({email,password})=>{
    if(!supabase?.auth) throw new Error('Supabase authentication is not configured.');
    const result = await supabase.auth.signInWithPassword({email,password});
    if(result.error) throw result.error;
    return result.data;
  },[supabase]);

  const signUp = useCallback(async ({email,password,fullName})=>{
    if(!supabase?.auth) throw new Error('Supabase authentication is not configured.');
    const result = await supabase.auth.signUp({
      email,
      password,
      options:{
        data:{full_name:fullName || ''},
        emailRedirectTo:`${window.location.origin}${window.location.pathname}#/login`
      }
    });
    if(result.error) throw result.error;
    return result.data;
  },[supabase]);

  const signOut = useCallback(async ()=>{
    if(supabase?.auth) await supabase.auth.signOut();
    clearIdentity();
  },[supabase,clearIdentity]);

  const resetPassword = useCallback(async email=>{
    if(!supabase?.auth) throw new Error('Supabase authentication is not configured.');
    const result = await supabase.auth.resetPasswordForEmail(email,{
      redirectTo:`${window.location.origin}${window.location.pathname}#/reset-password`
    });
    if(result.error) throw result.error;
    return result.data;
  },[supabase]);

  const updatePassword = useCallback(async password=>{
    if(!supabase?.auth) throw new Error('Supabase authentication is not configured.');
    const result = await supabase.auth.updateUser({password});
    if(result.error) throw result.error;
    return result.data;
  },[supabase]);

  const hasRole = useCallback((projectId,roles)=>{
    const allowed = Array.isArray(roles) ? roles : [roles];
    if(profile?.global_role === 'platform_admin') return true;
    if(!projectId) return false;
    return memberships.some(member => member.project_id === projectId && allowed.includes(member.role));
  },[profile,memberships]);

  const effectiveLoading = loading || identityLoading;

  const value = useMemo(()=>({
    enabled,
    mode:enabled ? 'supabase' : 'local-demo',
    loading:effectiveLoading,
    error,
    session,
    user,
    profile,
    memberships,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    hasRole
  }),[enabled,effectiveLoading,error,session,user,profile,memberships,signIn,signUp,signOut,resetPassword,updatePassword,hasRole]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(){
  const value = useContext(AuthContext);
  if(!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
