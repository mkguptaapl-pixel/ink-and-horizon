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

async function openAgentOffice(page,{owner=true,managerAccess=true,operationsFixture=false}={}) {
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
      rpc:async(name)=>name==='agent_office_is_owner'?({data:window.__ORVANIA_OWNER__===true,error:null}):({data:false,error:null})
    };}};`
  }));
  let current = {
    userId:'synthetic-owner-id',departments,agents:[agent],skills:[],
    tasks:[],executions:[],performance:[{agent_id:agent.id,agent_key:agent.agent_key,display_name:agent.display_name,execution_count_7d:3,success_count_7d:2,failure_count_7d:1,success_rate_percent:66.7,average_duration_seconds:12.4,last_execution_at:'2026-12-19T12:00:00Z'}],incidents:[{id:'incident-synthetic-1',agent_id:agent.id,incident_key:'TASK_FAILED',severity:'high',status:'open',title:'Synthetic task failure',summary:'A synthetic runtime task failed.',error_code:'TEST_FAILURE',occurrence_count:2,first_seen_at:'2026-12-19T11:00:00Z',last_seen_at:'2026-12-19T12:00:00Z'}],incidentEvents:[],runtimeEvents:[],runtimeCredentials:[],runtimeHealth:[{agent_id:agent.id,agent_key:agent.agent_key,display_name:agent.display_name,department_id:agent.department_id,agent_status:'idle',verification_status:'unverified',runtime_status:'healthy',last_activity_at:'2026-12-19T11:00:00Z',heartbeat_age_seconds:900,health_state:'stale'}],drafts:[{id:'draft-synthetic-1',agent_id:agent.id,department_id:agent.department_id,task_id:'task-synthetic-1',draft_type:'qa_report',title:'Synthetic QA draft',body:'Synthetic draft content for Owner review.',status:'draft',created_at:'2026-12-19T12:00:00Z'}],toolGrants:[{id:'grant-1',agent_id:agent.id,tool_key:'github.read',resource_scope:'repository:synthetic/repo',permission_level:1,expires_at:null,revoked_at:null}],approvals:[{
      id:'approval-1',agent_id:agent.id,department_id:'dept-1',requested_action:'external_publish',
      resource_type:'publishing_asset',request_summary:'Synthetic approval request',status:'pending'
    }],auditEvents:[],
    coordinationCapabilities:[],
    coordinationPlans:[{id:'plan-existing',title:'ORVANIA platform readiness',objective:'Prepare a safe, tested platform foundation.',priority:'high',status:'draft',created_at:'2026-12-19T10:00:00Z'}],
    workPackages:[{id:'package-existing',plan_id:'plan-existing',department_id:'dept-1',title:'Technology readiness review',scope_summary:'Review the technical foundation and identify blockers.',acceptance_criteria:'A reviewed checklist with evidence and open risks.',priority:'high',status:'proposed',response_note:'',created_at:'2026-12-19T11:00:00Z'}],
    handoffEvents:[{id:'handoff-existing',work_package_id:'package-existing',department_id:'dept-1',action:'proposed',note:'Owner issued this work package.',created_at:'2026-12-19T11:00:00Z'}],
    coordinationSnapshot:{plans_total:1,packages_total:1,departments:[{department_id:'dept-1',code:'technology',name:'Technology Department',manager_agent_id:null,work_packages_proposed:1,work_packages_accepted:0,work_packages_blocked:0}]}
  };
  if(operationsFixture) current.tasks.push(
    {id:'task-queued-unassigned',department_id:'dept-1',agent_id:null,title:'Unassigned queue item',status:'queued',priority:'high',description:'Synthetic unassigned task.'},
    {id:'task-assigned',department_id:'dept-1',agent_id:agent.id,title:'Assigned queue item',status:'assigned',priority:'normal',description:'Synthetic assigned task.'},
    {id:'task-running',department_id:'dept-1',agent_id:agent.id,title:'Running task',status:'running',priority:'normal',description:'Synthetic running task.'},
    {id:'task-failed',department_id:'dept-1',agent_id:agent.id,title:'Failed task',status:'failed',priority:'high',description:'Synthetic failed task.'}
  );
  const actions=[];
  let managerInbox={
    accessMode:'department_manager',
    departments:[departments[1]],
    workPackages:[{id:'manager-package-1',plan_title:'ORVANIA platform readiness',department_id:'dept-1',title:'Technology readiness review',scope_summary:'Review the technical foundation and identify blockers.',acceptance_criteria:'A reviewed checklist with evidence and open risks.',status:'proposed',priority:'high',response_note:'',created_at:'2026-12-19T11:00:00Z'}],
    handoffEvents:[{id:'manager-event-1',work_package_id:'manager-package-1',department_id:'dept-1',action:'proposed',note:'Owner issued this work package.',created_at:'2026-12-19T11:00:00Z'}]
  };
  await page.route('https://agent-office.test/functions/v1/agent-office',async route=>{
    if(route.request().method()==='GET'){
      if(!owner){
        if(!managerAccess){await route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({error:'Department L4 membership is required.'})});return;}
        await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(managerInbox)});return;
      }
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
    if(payload.action==='assign_department_manager') current.departments=current.departments.map(d=>d.id===payload.departmentId?{...d,manager_agent_id:payload.agentId}:d);
    if(payload.action==='set_agent_permission_level') current.agents=current.agents.map(a=>a.id===payload.agentId?{...a,permission_level:payload.permissionLevel}:a);
    if(payload.action==='review_draft') current.drafts=current.drafts.map(d=>d.id===payload.draftId?{...d,status:payload.decision}:d);
    if(payload.action==='update_incident') current.incidents=current.incidents.map(i=>i.id===payload.incidentId?{...i,status:payload.status}:i);
    if(payload.action==='scan_stale_runtimes') responseBody.created=1;
    if(payload.action==='create_coordination_plan') {
      current.coordinationPlans.push({id:'plan-created',title:payload.title,objective:payload.objective,priority:payload.priority,status:'draft',created_at:'2026-12-20T12:00:00Z'});
      current.coordinationSnapshot.plans_total=current.coordinationPlans.length;
      responseBody.planId='plan-created';
    }
    if(payload.action==='create_work_package') {
      current.workPackages.push({id:'package-created',plan_id:payload.planId,department_id:payload.departmentId,title:payload.title,scope_summary:payload.scopeSummary,acceptance_criteria:payload.acceptanceCriteria,priority:'normal',status:'proposed',response_note:'',created_at:'2026-12-20T12:05:00Z'});
      current.handoffEvents.push({id:'handoff-created',work_package_id:'package-created',department_id:payload.departmentId,action:'proposed',note:'Owner issued this work package.',created_at:'2026-12-20T12:05:00Z'});
      current.coordinationSnapshot.packages_total=current.workPackages.length;
      responseBody.workPackageId='package-created';
    }
    if(payload.action==='respond_work_package') {
      current.workPackages=current.workPackages.map(p=>p.id===payload.workPackageId?{...p,status:payload.response,response_note:payload.note}:p);
      current.handoffEvents.push({id:'handoff-response',work_package_id:payload.workPackageId,department_id:'dept-1',action:payload.response,note:payload.note,created_at:'2026-12-20T12:10:00Z'});
      responseBody.ok=true;
    }
    if(payload.action==='respond_work_package'&&!owner) {
      managerInbox.workPackages=managerInbox.workPackages.map(p=>p.id===payload.workPackageId?{...p,status:payload.response,response_note:payload.note}:p);
      managerInbox.handoffEvents.unshift({id:'manager-event-response',work_package_id:payload.workPackageId,department_id:'dept-1',action:payload.response,note:payload.note,created_at:'2026-12-20T12:15:00Z'});
      responseBody.ok=true;
      responseBody.status=payload.response;
    }
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(responseBody)});
  });
  await page.goto('agent-office.html');
  return {actions,current};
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

  test('non-owner Auth user is denied before directory data is loaded',async({page})=>{
    await openAgentOffice(page,{owner:false,managerAccess:false});
    await page.locator('#email').fill('staff@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#accessDenied')).toBeVisible();
    await expect(page.locator('#dashboard')).toBeHidden();
  });


  test('L4 department member sees only their department work packages and can respond',async({page})=>{
    const {actions}=await openAgentOffice(page,{owner:false,managerAccess:true});
    page.on('dialog',dialog=>dialog.accept('Synthetic manager confirmation'));
    await page.locator('#email').fill('technology.manager@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#managerDashboard')).toBeVisible();
    await expect(page.locator('#dashboard')).toBeHidden();
    await expect(page.locator('#managerDepartmentList')).toContainText('Technology Department');
    await expect(page.locator('#managerWorkPackageList')).toContainText('Technology readiness review');
    await expect(page.locator('#managerWorkPackageList')).not.toContainText('Finance confidential package');
    await expect(page.locator('#managerWorkPackageList')).not.toContainText('Company-wide objective');
    await expect(page.locator('#agentGrid')).toBeHidden();
    await page.locator('[data-manager-package="manager-package-1"][data-manager-response="accepted"]').click();
    await expect(page.locator('#managerWorkPackageList')).toContainText('accepted');
    expect(actions.some(a=>a.action==='respond_work_package'&&a.workPackageId==='manager-package-1'&&a.response==='accepted')).toBe(true);
  });

  test('L3 member is denied the Department Manager workspace',async({page})=>{
    await openAgentOffice(page,{owner:false,managerAccess:false});
    await page.locator('#email').fill('technology.member@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#accessDenied')).toBeVisible();
    await expect(page.locator('#managerDashboard')).toBeHidden();
    await expect(page.locator('#dashboard')).toBeHidden();
  });

  test('Owner can view directory, create tasks and decide approvals through the API',async({page})=>{
    const {actions}=await openAgentOffice(page,{owner:true,operationsFixture:true});
    await page.locator('#email').fill('owner@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#dashboard')).toBeVisible();
    await expect(page.locator('#metricAgents')).toHaveText('1');
    await expect(page.locator('#agentGrid')).toContainText('Synthetic Test Agent');
    await expect(page.locator('#agentGrid')).toContainText('Runtime: stale');
    await expect(page.locator('#runtimeHealthList')).toContainText('STALE');
    await expect(page.locator('#runtimeHealthList')).toContainText('15m ago');
    await expect(page.locator('#performanceList')).toContainText('3 executions');
    await expect(page.locator('#performanceList')).toContainText('66.7%');
    await expect(page.locator('#performanceList')).toContainText('1 failed');
    await expect(page.locator('#performanceSummary')).toContainText('3 executions');
    await expect(page.locator('#performanceSummary')).toContainText('2 successful');
    await expect(page.locator('#performanceSummary')).toContainText('1 failed');
    await expect(page.locator('#performanceSummary')).toContainText('66.7% success rate');
    page.on('dialog',dialog=>dialog.accept('Synthetic Owner confirmation'));
    await expect(page.locator('#incidentList')).toContainText('Synthetic task failure');
    await expect(page.locator('#incidentList')).toContainText('2 occurrences');
    await page.locator('[data-incident="incident-synthetic-1"][data-status="acknowledged"]').click();
    await expect(page.locator('#incidentList')).toContainText('acknowledged');
    expect(actions.some(a=>a.action==='update_incident'&&a.incidentId==='incident-synthetic-1'&&a.status==='acknowledged')).toBe(true);
    await page.getByRole('button',{name:'Scan stale runtimes'}).click();
    await expect(page.locator('#incidentScanMessage')).toContainText('1 new stale-runtime incident');
    expect(actions.some(a=>a.action==='scan_stale_runtimes')).toBe(true);
    await expect(page.locator('#operationsOverview')).toBeVisible();
    await expect(page.locator('#opsQueuedAssigned')).toHaveText('2');
    await expect(page.locator('#opsRunning')).toHaveText('1');
    await expect(page.locator('#opsFailed')).toHaveText('1');
    await expect(page.locator('#opsUnassigned')).toHaveText('1');
    await expect(page.locator('#opsOpenIncidents')).toHaveText('1');
    await expect(page.locator('#opsPendingHandoffs')).toHaveText('1');
    await expect(page.locator('#opsDepartmentGrid')).toContainText('Technology Department');
    await expect(page.locator('#opsDepartmentGrid')).toContainText('3 open tasks');
    await expect(page.locator('#opsRiskList')).toContainText('1 stale runtime');
    await expect(page.locator('#opsRiskList')).toContainText('1 unassigned task');
    await expect(page.locator('#agentWorkloadList')).toContainText('Synthetic Test Agent');
    await expect(page.locator('#agentWorkloadList')).toContainText('2 open tasks');
    await expect(page.locator('#agentWorkloadList')).toContainText('Normal priority: 2');
    await expect(page.locator('#agentWorkloadList')).toContainText('1 unassigned task');
    await expect(page.locator('#agentWorkloadList')).toContainText('No configured capacity limits');
    await expect(page.locator('#taskPriorityQueue')).toContainText('Unassigned queue item');
    await expect(page.locator('#taskPriorityQueue')).toContainText('Assigned queue item');
    await expect(page.locator('#taskPriorityQueue')).toContainText('Running task');
    await expect(page.locator('#taskPriorityQueue')).toContainText('High priority');
    await expect(page.locator('#taskPriorityQueue')).toContainText('Normal priority');
    await expect(page.locator('#taskPriorityQueue')).not.toContainText('Failed task');
    await expect(page.locator('#taskEscalationSignals')).toContainText('Failed task');
    await expect(page.locator('#taskEscalationSignals')).toContainText('Unassigned queue item');
    await expect(page.locator('#taskEscalationSignals')).toContainText('No SLA policy configured');


    await expect(page.locator('#departmentGrid')).toContainText('Technology Department');

    await page.locator('#permissionAgent').selectOption('agent-synthetic-1');
    await page.locator('#permissionLevel').selectOption('2');
    await page.getByRole('button',{name:'Save Agent Permission'}).click();
    await expect(page.locator('#agentGrid')).toContainText('L2');
    expect(actions.some(a=>a.action==='set_agent_permission_level'&&a.permissionLevel===2)).toBe(true);

    await expect(page.locator('#draftReviewList')).toContainText('Synthetic QA draft');
    await page.getByRole('button',{name:'Approve Draft'}).click();
    await expect(page.locator('#draftReviewList')).toContainText('approved');
    expect(actions.some(a=>a.action==='review_draft'&&a.draftId==='draft-synthetic-1'&&a.decision==='approved')).toBe(true);

    await page.locator('#managerDepartment').selectOption('dept-1');
    await page.locator('#managerAgent').selectOption('agent-synthetic-1');
    await page.getByRole('button',{name:'Save Department Manager'}).click();
    await expect(page.locator('#departmentGrid')).toContainText('Department Manager: Synthetic Test Agent');
    expect(actions.some(a=>a.action==='assign_department_manager'&&a.departmentId==='dept-1'&&a.agentId==='agent-synthetic-1')).toBe(true);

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

    await page.getByRole('button',{name:'Approve'}).click();
    expect(actions.some(a=>a.action==='decide_approval'&&a.decision==='approved')).toBe(true);

    await page.getByRole('button',{name:'Suspend'}).click();
    expect(actions.some(a=>a.action==='suspend_agent'&&a.agentId==='agent-synthetic-1')).toBe(true);
    await expect(page.locator('#agentGrid')).toContainText('suspended');
  });
  test('Owner can create company plans and department handoffs without creating execution tasks',async({page})=>{
    const {actions,current}=await openAgentOffice(page,{owner:true});
    page.on('dialog',dialog=>dialog.accept('Synthetic Owner confirmation'));
    await page.locator('#email').fill('owner@example.test');
    await page.locator('#password').fill('synthetic-password');
    await page.getByRole('button',{name:'Sign in securely'}).click();
    await expect(page.locator('#executiveCoordinationPanel')).toBeVisible();
    await expect(page.locator('#coordinationPlanList')).toContainText('ORVANIA platform readiness');
    await expect(page.locator('#workPackageList')).toContainText('Technology readiness review');
    await expect(page.locator('#coordinationDepartmentList')).toContainText('Technology Department');

    await page.locator('#coordinationPlanTitle').fill('Website delivery governance');
    await page.locator('#coordinationPlanObjective').fill('Complete the platform safely with reviewed evidence.');
    await page.locator('#coordinationPlanPriority').selectOption('critical');
    await page.getByRole('button',{name:'Create company plan'}).click();
    await expect(page.locator('#coordinationPlanList')).toContainText('Website delivery governance');
    expect(actions.some(a=>a.action==='create_coordination_plan'&&a.priority==='critical')).toBe(true);

    await page.locator('#workPackagePlan').selectOption('plan-created');
    await page.locator('#workPackageDepartment').selectOption('dept-1');
    await page.locator('#workPackageTitle').fill('Technology implementation checklist');
    await page.locator('#workPackageScope').fill('Review the implementation plan and identify technical dependencies.');
    await page.locator('#workPackageAcceptance').fill('Checklist approved with test evidence and unresolved risks documented.');
    await page.getByRole('button',{name:'Propose department work'}).click();
    await expect(page.locator('#workPackageList')).toContainText('Technology implementation checklist');
    expect(actions.some(a=>a.action==='create_work_package'&&a.planId==='plan-created'&&a.departmentId==='dept-1')).toBe(true);

    await page.locator('[data-work-package="package-created"][data-response="accepted"]').click();
    await expect(page.locator('#workPackageList')).toContainText('accepted');
    expect(actions.some(a=>a.action==='respond_work_package'&&a.workPackageId==='package-created'&&a.response==='accepted')).toBe(true);
    expect(current.tasks).toHaveLength(0);
    expect(current.workPackages.find(p=>p.id==='package-created').status).toBe('accepted');
  });

});
