import { handleAdminAssistant } from './handler.js';

Deno.serve(request=>handleAdminAssistant(request,(name:string)=>Deno.env.get(name)));
