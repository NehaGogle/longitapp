// Supabase client configuration.
// VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are public values. Never put a
// service-role key or a password in frontend code or localStorage.

import { createClient } from '@supabase/supabase-js';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

const CONFIG_KEYS = {
  url: 'longitapp.supabase.url',
  anonKey: 'longitapp.supabase.anonKey'
};

let cachedClient = null;

function cleanUrl(value = ''){
  return String(value).trim().replace(/\/$/,'');
}

export function hasEnvSupabaseConfig(){
  return Boolean(cleanUrl(env.VITE_SUPABASE_URL) && (env.VITE_SUPABASE_ANON_KEY || '').trim());
}

export function getSupabaseConfig(){
  const url = cleanUrl(env.VITE_SUPABASE_URL || localStorage.getItem(CONFIG_KEYS.url) || '');
  const key = String(env.VITE_SUPABASE_ANON_KEY || localStorage.getItem(CONFIG_KEYS.anonKey) || '').trim();
  return {url,key};
}

export function isSupabaseConfigured(){
  const {url,key} = getSupabaseConfig();
  return Boolean(url && key);
}

export function saveSupabaseConfig({url,anonKey}){
  if(url) localStorage.setItem(CONFIG_KEYS.url,cleanUrl(url));
  if(anonKey) localStorage.setItem(CONFIG_KEYS.anonKey,String(anonKey).trim());
  cachedClient = null;
}

export function clearSupabaseConfig(){
  localStorage.removeItem(CONFIG_KEYS.url);
  localStorage.removeItem(CONFIG_KEYS.anonKey);
  cachedClient = null;
}

export function createSupabaseClient(config = getSupabaseConfig()){
  const {url,key} = config;
  if(!url || !key) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.');
  return createClient(url,key,{
    auth:{
      persistSession:true,
      autoRefreshToken:true,
      detectSessionInUrl:true,
      storageKey:'longitapp.supabase.session'
    }
  });
}

export function getSupabaseClient(){
  if(!cachedClient || !isSupabaseConfigured()) cachedClient = createSupabaseClient();
  return cachedClient;
}

function requireClient(){
  if(!isSupabaseConfigured()) throw new Error('Supabase is not configured in this browser.');
  return getSupabaseClient();
}

function unwrap({data,error}){
  if(error) throw error;
  return data;
}

export const supabase = {
  config:getSupabaseConfig,
  configured:isSupabaseConfigured,
  envConfigured:hasEnvSupabaseConfig,
  saveConfig:saveSupabaseConfig,
  clearConfig:clearSupabaseConfig,
  client:getSupabaseClient,

  async testConnection(){
    const client = requireClient();
    unwrap(await client.from('projects').select('id').limit(1));
    return true;
  },

  async listProjects(){
    const client = requireClient();
    return unwrap(await client.from('projects').select('*').order('updated_at',{ascending:false}));
  },

  async saveProject(project){
    const client = requireClient();
    const {data:{user},error:userError} = await client.auth.getUser();
    if(userError) throw userError;
    if(!user) throw new Error('Sign in before saving projects to Supabase.');
    return unwrap(await client.from('projects').upsert({
      id:project.id,
      owner_id:user.id,
      name:project.name,
      niche_id:project.nicheId,
      client_brand:project.clientBrand,
      client_email:project.clientEmail || null,
      status:project.status,
      config:project.config,
      data:project.data,
      updated_at:project.updatedAt || new Date().toISOString()
    },{onConflict:'id'}).select().single());
  },

  async deleteProject(id){
    const client = requireClient();
    return unwrap(await client.from('projects').delete().eq('id',id));
  },

  async uploadImage(path,dataUrl){
    const client = requireClient();
    const blob = await (await fetch(dataUrl)).blob();
    const safePath = String(path).replace(/[^a-zA-Z0-9/._-]/g,'-');
    unwrap(await client.storage.from('project-assets').upload(safePath,blob,{upsert:true,contentType:blob.type || 'image/jpeg'}));
    const signed = unwrap(await client.storage.from('project-assets').createSignedUrl(safePath,3600));
    return signed.signedUrl;
  }
};
