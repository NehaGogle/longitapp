import { describe, expect, it, vi } from 'vitest';
import { createProject, getNiche } from '../data.js';
import { applyAssistantChanges, assistantSnapshot, quickEdits } from '../admin/assistantSettings.js';
import { handleAdminAssistant } from '../../supabase/functions/admin-assistant/handler.js';

const niche = getNiche('hotel');

it('does not overwrite a change made after the preview or touch other settings',()=>{
  const project = createProject({name:'Hotel fixture',nicheId:niche.id});
  const before = assistantSnapshot('admin',project.config,niche,project.name);
  const changed = {...project.config,adminAppearance:{title:'Updated elsewhere'}};
  expect(()=>applyAssistantChanges(changed,niche,project.name,'admin',{title:'New title'},before)).toThrow('changed after your preview');
  const result = applyAssistantChanges(changed,niche,project.name,'admin',{theme:'light'},before);
  expect(result.adminAppearance).toEqual({title:'Updated elsewhere',theme:'light'});
  expect(result.heroSlides).toEqual(project.config.heroSlides);
});

it('limits local prompts to the selected surface and preserves quoted wording',()=>{
  expect(quickEdits('admin','Set title to "Dark theme onboarding". Use compact spacing.')).toEqual({title:'Dark theme onboarding',density:'compact'});
  expect(quickEdits('public','Use a dark theme. Set button to "See rooms".')).toEqual({cta:'See rooms'});
  expect(quickEdits('admin','Do not use a dark theme.')).toEqual({});
  expect(quickEdits('admin','Dashboard ko dark kar do, accent ko purple aur title ko "Mera dashboard".')).toEqual({theme:'dark',accent:'#7657f6',title:'Mera dashboard'});
});

const serverEnv = name=>({SUPABASE_URL:'https://project.example',SUPABASE_ANON_KEY:'public-token',OPENAI_API_KEY:'server-token'})[name];
const editBody = {target:'admin',nicheId:'hotel',projectId:'2df313b6-b764-4f5e-b1f8-49aa7f0cd1e0',prompt:'Make it compact',current:{density:'comfortable'}};
function request(body=editBody,authorization='Bearer session-token'){
  return new Request('https://project.example/functions/v1/admin-assistant',{method:'POST',headers:{Authorization:authorization},body:JSON.stringify(body)});
}

describe('model-backed suggestions',()=>{
  it('checks project access before calling the model',async()=>{
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({id:'user'})).mockResolvedValueOnce(Response.json(false));
    const response = await handleAdminAssistant(request(),serverEnv,fetcher);
    expect(response.status).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[1][0]).toContain('/rpc/has_project_role');
  });

  it('returns only the validated patch without forwarding project or customer records',async()=>{
    const modelOutput = {status:'completed',output:[{type:'message',content:[{type:'output_text',text:'{"density":"compact"}'}]}]};
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({id:'user'})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(modelOutput));
    const response = await handleAdminAssistant(request({...editBody,bookings:[{email:'fixture@example.com'}]}),serverEnv,fetcher);
    expect(await response.json()).toEqual({changes:{density:'compact'}});
    const modelBody = JSON.parse(fetcher.mock.calls[2][1].body);
    expect(JSON.parse(modelBody.input)).toEqual({target:'admin',niche:'hotel',current:{density:'comfortable'},request:'Make it compact'});
    expect(modelBody.text.format.strict).toBe(true);
  });

  it('rejects unexpected fields in model output',async()=>{
    const modelOutput = {status:'completed',output:[{type:'message',content:[{type:'output_text',text:'{"projectId":"other","density":"compact"}'}]}]};
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({id:'user'})).mockResolvedValueOnce(Response.json(true)).mockResolvedValueOnce(Response.json(modelOutput));
    expect((await handleAdminAssistant(request(),serverEnv,fetcher)).status).toBe(502);
  });
});
