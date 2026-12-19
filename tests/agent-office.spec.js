const { test, expect } = require('@playwright/test');

const departments = [
  ['executive-office','Executive Office'],['technology','Technology Department'],
  ['quality-assurance','Quality Assurance Department'],['publishing','Publishing Department'],
  ['creative-studio','Creative Studio'],['marketing','Marketing Department'],
  ['finance','Finance Department'],['legal-compliance','Legal & Compliance Department']
].map(([code,name],i)=>({id:'dept-'+i,code,name,description:'Synthetic test department'}));
const agent = {
  id:'agent-synthetic-1',agent_key:'ORV-TEST-001',display_name:'Synthetic Test Agent',
  profile_path:'.github/agents/test-agent.agent.md',department_id:'dept-1',
  designation:'QA Specialist',role_description:'Synthetic profile',responsibilities:[],
  description:'A synthetic test profile.',status:'idle',verification_status:'unverified',
  runtime_status:'not_connected',permission_level:0,last_activity_at:null
};

async function openAgentOffice(page,{owner=true}={}) {
  await page.addInitScript(value=>{window.__ORVANIA_OWNER__=value;},owner);
  await page.route('**/supabase-config.js',route=>route.fulfill({
    status:200,contentType:'application/javascript',
    body:'window.ORVANIA_SUPABASE_CONFIG={url:"https://agent-office.test",anonKey:"synthetic-public-anon-key"};'
  }));
  await page.route('**/agent-office-config.js',route=>route.fulfill({
    status:200,contentType:'application/javascript',
    body:'window.ORVANIA_AGENT_OFFICE_CONFIG={enabled:true};'
  }));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',route=>route.fulfill({
    status:200,contentType:'application/javascript',
    body:`window.supabase={createClient(){return {
      auth:{
        getSession:async()=>({data:{session:null},error:null}),
        signInWithPassword:async({email})=>({data:{session:{access_token:'synthetic-user-jwt',user:{id:'synthetic-owner-id',email}}},error:null}),
        onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}}},
        signOut:async()=>({error:null})
      },
      rpc:async(name,args)=>{
        if(name==='agent_office_is_owner')return {data:window.__ORVANIA_OWNER__===true,error:null};
        if(name==='agent_office_decide_action_approval'){
          const response=await fetch('https://agent-office.test/mock-action-decision',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,args})});
          return await response.json();
        }
        return {data:false,error:null};
      },
      from(table){
        return {select(){return this;},order(){return this;},limit:async()=>({data:[{"approval_request_id":"approval-action-1","schema_version":1,"catalog_version":1,"action_key":"test.action","agent_id":"agent-synthetic-1","department_id":"dept-1","task_id":"task-action-1","tool_grant_id":"grant-1","tool_key":"github.read","resource_type":"repository","resource_id":"synthetic/repo","grant_scope":"repository:synthetic/repo","required_permission_level":1,"payload_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","envelope_sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","canonical_payload":"{\"operation\":\"read\"}","canonical_envelope":"{\"agent_id\":\"agent-synthetic-1\",\"catalog_version\":1,\"department_id\":\"dept-1\",\"grant_scope\":\"repository:synthetic/repo\",\"payload_sha256\":\"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"required_permission_level\":1,\"requested_action\":\"test.action\",\"resource_id\":\"synthetic/repo\",\"resource_type\":\"repository\",\"schema_version\":1,\"task_id\":\"task-action-1\",\"tool_key\":\"github.read\"}"}],error:null})};
      }
    };}};`
  }));
  let current = {
    userId:'synthetic-owner-id',departments,agents:[agent],skills:[],
    tasks:[],executions:[],runtimeEvents:[],runtimeCredentials:[],toolGrants:[{id:'grant-1',agent_id:agent.id,tool_key:'github.read',resource_scope:'repository:synthetic/repo',permission_level:1,expires_at:null,revoked_at:null}],
    approvals:[
      {id:'approval-1',request_kind:'workflow',agent_id:agent.id,department_id:'dept-1',requested_action:'external_publish',
       resource_type:'publishing_asset',request_summary:'Synthetic workflow approval request',status:'pending'},
      {id:'approval-action-1',request_kind:'action',agent_id:agent.id,department_id:'dept-1',task_id:'task-action-1',
       requested_action:'test.action',resource_type:'repository',resource_id:'synthetic/repo',
       request_summary:'Synthetic immutable action approval',payload_sha256:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',status:'pending'}
    ],actionEnvelopes:[{"approval_request_id":"approval-action-1","schema_version":1,"catalog_version":1,"action_key":"test.action","agent_id":"agent-synthetic-1","department_id":"dept-1","task_id":"task-action-1","tool_grant_id":"grant-1","tool_key":"github.read","resource_type":"repository","resource_id":"synthetic/repo","grant_scope":"repository:synthetic/repo","required_permission_level":1,"payload_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","envelope_sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","canonical_payload":"{\"operation\":\"read\"}","canonical_envelope":"{\"agent_id\":\"agent-synthetic-1\",\"catalog_version\":1,\"department_id\":\"dept-1\",\"grant_scope\":\"repository:synthetic/repo\",\"payload_sha256\":\"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\"required_permission_level\":1,\"requested_action\":\"test.action\",\"resource_id\":\"synthetic/repo\",\"resource_type\":\"repository\",\"schema_version\":1,\"task_id\":\"task-action-1\",\"tool_key\":\"github.read\"}"}],auditEvents:[]
  };
  const actions=[];
  let apiGets=0;
  await page.route('https://agent-office.test/functions/v1/agent-office',async route=>{
    if(route.request().method()==='GET'){
      apiGets++;
      await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(current)});
      return;
    }
    const payload=route.request().postDataJSON();
    const responseBody={ok:true};
    actions.push(payload);
    if(payload.action==='create_task') current.tasks.push({id:'task-1',department_id:payload.departmentId,agent_id:payload.agentId,title:payload.title,description:payload.description,status:'queued',priority:payload.priority});
    if(payload.action==='decide_approval') current.approvals=current.approvals.map(a=>a.id===payload.approvalId?{...a,status:payload.decision}:a);
    if(payload.action==='suspend_agent') current.agents=current.agents.map(a=>a.id===payload.agentId?{...a,status:'suspended'}:a);
    if(payload.action==='assign_skill') current.skills.push({agent_id:payload.agentId,skill_id:payload.skillId});
    if(payload.action==='remove_skill') current.skills=current.skills.filter(s=>!(s.agent_id===payload.agentId&&s.skill_id===payload.skillId));
    if(payload.action==='revoke_tool') current.toolGrants=current.toolGrants.map(g=>g.id===payload.grantId?{...g,revoked_at:'2026-12-19T12:00:00Z'}:g);
    if(payload.action==='issue_runtime_credential') { current.runtimeCredentials.push({credential_id:'runtime-credential-1',agent_id:payload.agentId,agent_name:agent.display_name,token_prefix:'orv_rt_ab12cd34',created_at:'2026-12-19T12:00:00Z',expires_at:payload.expiresAt,revoked_at:null,last_used_at:null}); responseBody.credential={credential_id:'runtime-credential-1',token:'orv_rt_'+'a'.repeat(64),token_prefix:'orv_rt_ab12cd34',expires_at:payload.expiresAt}; }
    if(payload.action==='revoke_runtime_credential') current.runtimeCredentials=current.runtimeCredentials.map(g=>g.credential_id===payload.credentialId?{...g,revoked_at:'2026-12-19T12:05:00Z'}:g);
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(responseBody)});
  });
  await page.route('https://agent-office.test/mock-action-decision',async route=>{
    const body=route.request().postDataJSON();
    actions.push({action:'decide_action_approval',...body.args});
    current.approvals=current.approvals.map(a=>a.id===body.args.p_approval_id?{...a,status:body.args.p_decision}:a);
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:true,error:null})});
  });
  await page.goto('agent-office.html');
  return {actions,current,get apiGets(){return apiGets;}};
}

test.describe('ORVANIA Agent Office — isolated synthetic UI tests',()=>{
  test('feature is disabled by default and makes no API request',async({page})=>{
    let apiCalls=0;
    await page.route('**/functions/v1/agent-office',async route=>{apiCalls++;await route.fulfill({status:500,body:'{}'});});
    await page.goto('agent-office.html');
    await expect(page.locator('#disabledNotice')).toBeVisible();
    await expect(page.locator('#loginPanel')).toBeHidden();
    expect(apiCalls).toBe(0);
  });

  test('non-owner Auth user is denied before directory or envelope data is loaded',async({page})=>{
    const {apiGets}=await openAgentOffice(page,{owner:false});
    await page.locator('#email').fill('staff@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#accessDenied')).toBeVisible();
    await expect(page.locator('#dashboard')).toBeHidden();
    expect(apiGets).toBe(0);
  });

  test('Owner reviews exact action envelope and uses the dedicated decision RPC',async({page})=>{
    const {actions,current}=await openAgentOffice(page,{owner:true});
    await page.locator('#email').fill('owner@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#approvalList')).toContainText('Synthetic immutable action approval');
    await expect(page.locator('#approvalList')).toContainText('Exact grant ID: grant-1');
    await expect(page.locator('#approvalList')).toContainText('Payload SHA-256:');
    await expect(page.locator('#approvalList')).toContainText('{"operation":"read"}');
    await expect(page.locator('#approvalList')).toContainText('repository:synthetic/repo');
    page.on('dialog',dialog=>dialog.accept('Reviewed exact action envelope'));
    await page.locator('[data-action-approval="approval-action-1"][data-decision="approved"]').click();
    expect(actions.some(a=>a.action==='decide_action_approval'&&a.p_approval_id==='approval-action-1'&&a.p_decision==='approved')).toBe(true);
    expect(actions.some(a=>a.action==='decide_approval'&&a.approvalId==='approval-action-1')).toBe(false);
    expect(current.approvals.find(a=>a.id==='approval-action-1').status).toBe('approved');
  });

  test('Owner can view directory, create tasks and decide approvals through the API',async({page})=>{
    const {actions}=await openAgentOffice(page,{owner:true});
    await page.locator('#email').fill('owner@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#dashboard')).toBeVisible();
    await expect(page.locator('#metricAgents')).toHaveText('1');
    await expect(page.locator('#agentGrid')).toContainText('Synthetic Test Agent');
    await expect(page.locator('#departmentGrid')).toContainText('Technology Department');

    page.on('dialog',dialog=>dialog.accept('Synthetic runtime credential approval'));
    await page.locator('#runtimeAgent').selectOption('agent-synthetic-1');
    await page.getByRole('button',{name:'Issue one-time runtime credential'}).click();
    await expect(page.locator('#runtimeTokenPanel')).toBeVisible();
    await expect(page.locator('#runtimeToken')).toHaveValue(/^orv_rt_[a-f0-9]{64}$/);
    await expect(page.locator('#runtimeCredentialList')).toContainText('orv_rt_ab12cd34');
    await page.locator('[data-revoke-runtime="runtime-credential-1"]').click();
    expect(actions.some(a=>a.action==='issue_runtime_credential'&&a.agentId==='agent-synthetic-1')).toBe(true);
    expect(actions.some(a=>a.action==='revoke_runtime_credential'&&a.credentialId==='runtime-credential-1')).toBe(true);

    await page.locator('#taskDepartment').selectOption('dept-1');
    await page.locator('#taskTitle').fill('Synthetic QA task');
    await page.getByRole('button',{name:'Create task'}).click();
    await expect(page.locator('#taskList')).toContainText('Synthetic QA task');
    expect(actions.some(a=>a.action==='create_task'&&a.title==='Synthetic QA task')).toBe(true);

    await page.locator('#skillAgent').selectOption('agent-synthetic-1');
    await page.locator('#skillId').fill('quality-assurance');
    await page.getByRole('button',{name:'Assign skill'}).click();
    await expect(page.locator('#agentGrid')).toContainText('quality-assurance');
    expect(actions.some(a=>a.action==='assign_skill'&&a.skillId==='quality-assurance')).toBe(true);

    await page.getByRole('button',{name:'Remove skill quality-assurance from Synthetic Test Agent'}).click();
    expect(actions.some(a=>a.action==='remove_skill'&&a.skillId==='quality-assurance')).toBe(true);
    await page.getByRole('button',{name:'Revoke'}).click();
    expect(actions.some(a=>a.action==='revoke_tool'&&a.grantId==='grant-1')).toBe(true);

    await page.locator('#memberUser').fill('12121212-1212-4121-8121-121212121212');
    await page.locator('#memberDepartment').selectOption('dept-1');
    await page.locator('#memberLevel').selectOption('5');
    await page.getByRole('button',{name:'Save membership'}).click();
    expect(actions.some(a=>a.action==='set_membership'&&a.permissionLevel===5)).toBe(true);

    await page.locator('[data-approval="approval-1"][data-decision="approved"]').click();
    expect(actions.some(a=>a.action==='decide_approval'&&a.decision==='approved')).toBe(true);

    await page.getByRole('button',{name:'Suspend'}).click();
    expect(actions.some(a=>a.action==='suspend_agent'&&a.agentId==='agent-synthetic-1')).toBe(true);
    await expect(page.locator('#agentGrid')).toContainText('suspended');
  });
});
