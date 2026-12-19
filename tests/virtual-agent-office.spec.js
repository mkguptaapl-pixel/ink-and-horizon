const { test, expect } = require('@playwright/test');

const departments = [
  { id: 'dept-tech', code: 'technology', name: 'Technology Department', manager_agent_id: null },
  { id: 'dept-qa', code: 'quality-assurance', name: 'Quality Assurance Department', manager_agent_id: null }
];
const agents = [
  { id: 'agent-dev', agent_key: 'ORV-DEV-01', display_name: 'Development Agent', designation: 'Frontend Engineer', department_id: 'dept-tech', status: 'busy', verification_status: 'verified', runtime_status: 'healthy', permission_level: 2, description: 'Builds and maintains the publishing website.' },
  { id: 'agent-qa', agent_key: 'ORV-QA-01', display_name: 'QA Agent', designation: 'QA Specialist', department_id: 'dept-qa', status: 'idle', verification_status: 'unverified', runtime_status: 'not_connected', permission_level: 1, description: 'Checks quality and regression evidence.' }
];
const snapshot = {
  departments, agents,
  tasks: [
    { id: 'task-1', agent_id: 'agent-dev', department_id: 'dept-tech', title: 'Fix author dashboard validation', status: 'running', priority: 'high', description: 'Verify the author dashboard form and error handling.', updated_at: '2026-12-19T12:00:00Z' },
    { id: 'task-2', agent_id: null, department_id: 'dept-qa', title: 'Review mobile regression suite', status: 'queued', priority: 'normal', description: 'Review responsive test coverage.' }
  ],
  runtimeHealth: [
    { agent_id: 'agent-dev', health_state: 'healthy', heartbeat_age_seconds: 18, last_heartbeat_at: '2026-12-19T12:00:00Z' }
  ],
  runtimeEvents: [
    { agent_id: 'agent-dev', event_type: 'task_started', summary: 'Started author dashboard validation.', received_at: '2026-12-19T12:00:00Z' }
  ],
  performance: [],
  executions: []
};

async function openVirtualOffice(page, { enabled = true, owner = true, officeSnapshot = snapshot, deferApi = false, fakeClock = false } = {}) {
  await page.addInitScript(({ ownerValue }) => { window.__OFFICE_OWNER__ = ownerValue; }, { ownerValue: owner });
  await page.route('**/supabase-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: 'window.ORVANIA_SUPABASE_CONFIG={url:"https://office.test",anonKey:"synthetic-public-key"};'
  }));
  await page.route('**/agent-office-config.js', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: 'window.ORVANIA_AGENT_OFFICE_CONFIG={enabled:' + enabled + '};'
  }));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: `window.supabase={createClient(){return {
      auth:{
        getSession:async()=>({data:{session:null},error:null}),
        signInWithPassword:async({email})=>({data:{session:{access_token:'synthetic-jwt',user:{id:'owner-id',email}}},error:null}),
        onAuthStateChange(callback){window.__AUTH_CHANGE__=callback;return {data:{subscription:{unsubscribe(){}}}}},
        signOut:async()=>({error:null})
      },
      rpc:async(name)=>name==='agent_office_is_owner'?({data:window.__OFFICE_OWNER__===true,error:null}):({data:null,error:null})
    };}};`
  }));
  let apiCalls = 0, releaseApi;
  const apiGate = new Promise(resolve => { releaseApi = resolve; });
  await page.route('https://office.test/functions/v1/agent-office', async route => {
    apiCalls += 1;
    if (deferApi) await apiGate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(officeSnapshot) });
  });
  const authorizationHeaders = [];
  await page.unroute('https://office.test/functions/v1/agent-office');
  await page.route('https://office.test/functions/v1/agent-office', async route => {
    apiCalls += 1;
    authorizationHeaders.push(route.request().headers()['authorization'] || '');
    if (deferApi) await apiGate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(officeSnapshot) });
  });
  if (fakeClock) await page.clock.install();
  await page.goto('/virtual-agent-office.html');
  return { getApiCalls: () => apiCalls, getAuthorizationHeaders: () => authorizationHeaders, releaseApi: () => releaseApi?.() };
}

test.describe('ORVANIA Virtual Agent Office', () => {
  test('stays disabled by default and makes no auth or API request', async ({ page }) => {
    const { getApiCalls } = await openVirtualOffice(page, { enabled: false });
    await expect(page.locator('#disabledNotice')).toBeVisible();
    await expect(page.locator('#loginPanel')).toBeHidden();
    expect(getApiCalls()).toBe(0);
  });

  test('requires an authenticated Owner before loading workforce data', async ({ page }) => {
    await openVirtualOffice(page, { owner: false });
    await page.getByLabel('Email address').fill('staff@example.test');
    await page.getByLabel('Password').fill('synthetic-password');
    await page.getByRole('button', { name: 'Sign in securely' }).click();
    await expect(page.locator('#accessDenied')).toBeVisible();
    await expect(page.locator('#officeDashboard')).toBeHidden();
  });

  test('renders real directory state on an isometric floor and opens task details', async ({ page }) => {
    await openVirtualOffice(page);
    await page.getByLabel('Email address').fill('owner@example.test');
    await page.getByLabel('Password').fill('synthetic-password');
    await page.getByRole('button', { name: 'Sign in securely' }).click();

    await expect(page.locator('#officeDashboard')).toBeVisible();
    await expect(page.locator('#floorPlan')).toBeVisible();
    await expect(page.locator('[data-agent-id="agent-dev"]')).toContainText('Development Agent');
    await expect(page.locator('[data-agent-id="agent-dev"]')).toContainText('Fix author dashboard validation');
    await expect(page.locator('[data-agent-id="agent-qa"]')).toContainText('QA Agent');
    await expect(page.locator('[data-agent-id="agent-qa"]')).toContainText('Not connected');
    await expect(page.locator('#liveTruthNotice')).toContainText('recorded runtime events');

    await page.locator('[data-agent-id="agent-dev"]').click();
    await expect(page.locator('#agentDetail')).toBeVisible();
    await expect(page.locator('#agentDetail')).toContainText('Fix author dashboard validation');
    await expect(page.locator('#agentDetail')).toContainText('Started author dashboard validation.');

    await page.locator('#departmentFilter').selectOption('dept-qa');
    await expect(page.locator('#floorPlan')).toContainText('QA Agent');
    await expect(page.locator('#floorPlan')).not.toContainText('Development Agent');
  });

  test('renders all 32 canonical Agent profiles across the eight departments', async ({ page }) => {
    const officeSnapshot = {
      departments: Array.from({ length: 8 }, (_, index) => ({
        id: 'dept-' + index,
        code: 'department-' + index,
        name: 'Department ' + (index + 1),
        manager_agent_id: null
      })),
      agents: Array.from({ length: 32 }, (_, index) => ({
        id: 'agent-' + index,
        agent_key: 'ORV-TEST-' + String(index + 1).padStart(3, '0'),
        display_name: 'Canonical Agent ' + (index + 1),
        designation: 'Specialist',
        department_id: 'dept-' + (index % 8),
        status: 'idle',
        verification_status: 'unverified',
        runtime_status: 'not_connected',
        permission_level: 0,
        description: 'Synthetic registry profile for directory rendering.'
      })),
      tasks: [],
      runtimeHealth: [],
      runtimeEvents: []
    };
    await openVirtualOffice(page, { officeSnapshot });
    await page.getByLabel('Email address').fill('owner@example.test');
    await page.getByLabel('Password').fill('synthetic-password');
    await page.getByRole('button', { name: 'Sign in securely' }).click();

    await expect(page.locator('#metricAgents')).toHaveText('32');
    await expect(page.locator('#floorCount')).toHaveText('32 of 32 Agents visible');
    await expect(page.locator('#floorPlan .desk')).toHaveCount(32);
    await expect(page.locator('#floorPlan .department-zone')).toHaveCount(8);
    await expect(page.locator('#floorPlan .desk-state')).toHaveCount(32);
    await expect(page.locator('#floorPlan')).toContainText('Not connected');
  });

  test('shows task assignments as unassigned when no Agent is linked', async ({ page }) => {
    await openVirtualOffice(page);
    await page.getByLabel('Email address').fill('owner@example.test');
    await page.getByLabel('Password').fill('synthetic-password');
    await page.getByRole('button', { name: 'Sign in securely' }).click();
    await page.locator('#departmentFilter').selectOption('dept-qa');
    await expect(page.locator('#taskBoard')).toContainText('Review mobile regression suite');
    await expect(page.locator('#taskBoard')).toContainText('Unassigned');
  });
  test('restarts Owner polling with the refreshed access token', async ({ page }) => {
    const office = await openVirtualOffice(page, { fakeClock: true });
    await page.getByLabel('Email address').fill('owner@example.test');
    await page.getByLabel('Password').fill('synthetic-password');
    await page.getByRole('button', { name: 'Sign in securely' }).click();

    await expect.poll(() => office.getApiCalls()).toBe(1);
    expect(office.getAuthorizationHeaders()).toEqual(['Bearer synthetic-jwt']);

    await page.evaluate(() => window.__AUTH_CHANGE__('TOKEN_REFRESHED', {
      access_token: 'refreshed-jwt', user: { id: 'owner-id', email: 'owner@example.test' }
    }));
    await expect.poll(() => office.getApiCalls()).toBe(2);
    expect(office.getAuthorizationHeaders()).toEqual(['Bearer synthetic-jwt', 'Bearer refreshed-jwt']);

    await page.clock.fastForward(30000);
    await expect.poll(() => office.getApiCalls()).toBe(3);
    expect(office.getAuthorizationHeaders()).toEqual([
      'Bearer synthetic-jwt', 'Bearer refreshed-jwt', 'Bearer refreshed-jwt'
    ]);
  });

  test('clears workforce data when the Owner session is revoked in another tab', async ({ page }) => {
    await openVirtualOffice(page);
    await page.getByLabel('Email address').fill('owner@example.test');
    await page.getByLabel('Password').fill('synthetic-password');
    await page.getByRole('button', { name: 'Sign in securely' }).click();

    await expect(page.locator('#officeDashboard')).toBeVisible();
    await expect(page.locator('#floorPlan')).toContainText('Development Agent');

    await page.evaluate(() => window.__AUTH_CHANGE__('SIGNED_OUT', null));

    await expect(page.locator('#officeDashboard')).toBeHidden();
    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#floorPlan')).not.toContainText('Development Agent');
    await expect(page.locator('#taskBoard')).not.toContainText('Review mobile regression suite');
  });

  test('does not restore workforce data when an in-flight API response arrives after sign-out', async ({ page }) => {
    const office = await openVirtualOffice(page, { deferApi: true });
    await page.getByLabel('Email address').fill('owner@example.test');
    await page.getByLabel('Password').fill('synthetic-password');
    await page.getByRole('button', { name: 'Sign in securely' }).click();

    await expect.poll(() => office.getApiCalls()).toBe(1);
    await page.evaluate(() => window.__AUTH_CHANGE__('SIGNED_OUT', null));
    await expect(page.locator('#officeDashboard')).toBeHidden();
    await expect(page.locator('#floorPlan')).not.toContainText('Development Agent');

    office.releaseApi();
    await expect(page.locator('#floorPlan')).not.toContainText('Development Agent');
    await expect(page.locator('#taskBoard')).not.toContainText('Review mobile regression suite');
    await expect(page.locator('#metricAgents')).toHaveText('—');
  });

});
