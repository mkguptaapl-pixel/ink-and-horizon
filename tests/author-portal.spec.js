const { test, expect } = require('@playwright/test');

const MOCK_SUPABASE = `(function(){
 let authListener=null;
 const mockUser={id:'author-user-1',email:'author@example.test'};
 const account=window.__ORVANIA_AUTHOR_ACCOUNT__===undefined
  ? {author_id:'author-1',account_status:'active'}
  : window.__ORVANIA_AUTHOR_ACCOUNT__;
 window.supabase={createClient(){
  return {
   from(table){
    const query={filters:{},select(){return this;},eq(column,value){this.filters[column]=value;return this;},
     order:async()=>{
      if(table==='books'){
       const rows=window.__ORVANIA_BOOKS__||[];
       return {data:rows.filter(row=>row.author_id===query.filters.author_id),error:null};
      }
      return {data:null,error:{message:'unexpected order'}};
     },
     maybeSingle(){
      if(table==='author_accounts'){
       if(window.__ORVANIA_DELAY_LOOKUP__)return new Promise(resolve=>{window.__ORVANIA_RESOLVE_LOOKUP__=()=>resolve({data:account,error:null});});
       return Promise.resolve({data:account,error:window.__ORVANIA_AUTHOR_LOOKUP_ERROR__?{message:'missing table'}:null});
      }
      return Promise.resolve({data:null,error:{message:'unexpected table'}});
     }
    };return query;
   },
   auth:{
    getSession:async()=>({data:{session:null},error:null}),
    onAuthStateChange(callback){authListener=callback;return {data:{subscription:{unsubscribe(){}}}};},
    signInWithPassword:async()=>{if(authListener)authListener('SIGNED_IN',{user:mockUser});return {data:{user:mockUser},error:null};},
    signOut:async()=>{if(authListener)authListener('SIGNED_OUT',null);return {error:null};}
   }
  };
 }};
 window.__ORVANIA_FORCE_SIGN_OUT__=()=>{if(authListener)authListener('SIGNED_OUT',null);};
 window.__ORVANIA_EMIT_AUTH_EVENT__=(event,user)=>{if(authListener)authListener(event,{user:user||mockUser});};
})();`;

async function openAuthorPortal(page, account, lookupError = false, delayLookup = false, books = []) {
 await page.addInitScript(({accountValue, hasLookupError, shouldDelayLookup, bookRows})=>{
  window.__ORVANIA_AUTHOR_ACCOUNT__=accountValue;
  window.__ORVANIA_AUTHOR_LOOKUP_ERROR__=hasLookupError;
  window.__ORVANIA_DELAY_LOOKUP__=shouldDelayLookup;
  window.__ORVANIA_BOOKS__=bookRows;
 },{accountValue:account,hasLookupError:lookupError,shouldDelayLookup:delayLookup,bookRows:books});
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',route=>route.fulfill({
  status:200,contentType:'application/javascript',body:MOCK_SUPABASE
 }));
 await page.goto('author-portal.html');
}

test.describe('ORVANIA Author Portal - isolated mock authentication',()=>{
 test('shows secure author sign-in and does not offer public registration',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'});
  await expect(page).toHaveTitle(/Author Portal/);
  await expect(page.getByRole('heading',{name:'Author sign in'})).toBeVisible();
  await expect(page.getByLabel('Email address')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByRole('button',{name:'Sign up'})).toHaveCount(0);
 });

 test('verified author can enter the private workspace',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'});
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#accountLabel')).toContainText('author@example.test');
  await expect(page.locator('#workspaceMessage')).toContainText('Your author identity is verified');
 });

 test('author sees only books linked to the verified author mapping',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'},false,false,[
   {id:'book-1',author_id:'author-1',title:'My ORVANIA Book',genre:'Fiction',status:'draft',created_at:'2026-01-01T00:00:00Z'},
   {id:'book-2',author_id:'author-2',title:'Another Author Book',genre:'Poetry',status:'published',created_at:'2026-01-02T00:00:00Z'}
  ]);
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#booksList')).toContainText('My ORVANIA Book');
  await expect(page.locator('#booksList')).not.toContainText('Another Author Book');
  await expect(page.locator('#booksStatus')).toContainText('1 title linked');
 });

 test('unlinked author account is denied workspace access',async({page})=>{
  await openAuthorPortal(page,null);
  await page.getByLabel('Email address').fill('unknown@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginMessage')).toContainText('not linked to an active ORVANIA author account');
 });

 test('inactive author account is denied workspace access',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'suspended'});
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginMessage')).toContainText('not linked to an active ORVANIA author account');
 });
 test('author mapping lookup failure fails closed',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'},true);
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginMessage')).toContainText('verification is not available yet');
 });

 test('late author verification cannot reopen workspace after sign-out',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'},false,true);
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await page.waitForFunction(()=>typeof window.__ORVANIA_RESOLVE_LOOKUP__==='function');
  await page.evaluate(()=>window.__ORVANIA_FORCE_SIGN_OUT__());
  await page.evaluate(()=>window.__ORVANIA_RESOLVE_LOOKUP__());
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginPanel')).toBeVisible();
 });

 test('identity change during token refresh clears the previous author workspace before re-verification',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'});
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await page.evaluate(()=>{
   window.__ORVANIA_DELAY_LOOKUP__=true;
   window.__ORVANIA_EMIT_AUTH_EVENT__('TOKEN_REFRESHED',{id:'author-user-2',email:'second@example.test'});
  });
  await page.waitForFunction(()=>typeof window.__ORVANIA_RESOLVE_LOOKUP__==='function');
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginPanel')).toBeVisible();
  await expect(page.locator('#booksList')).toBeEmpty();
  await page.evaluate(()=>{window.__ORVANIA_FORCE_SIGN_OUT__();window.__ORVANIA_RESOLVE_LOOKUP__();});
  await expect(page.locator('#workspace')).toBeHidden();
 });

 test('suspended account re-verification clears the previously loaded author workspace',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'},false,false,[
   {id:'book-1',author_id:'author-1',title:'Previously visible book',genre:'Fiction',status:'draft',created_at:'2026-01-01T00:00:00Z'}
  ]);
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#booksList')).toContainText('Previously visible book');
  await page.evaluate(()=>{
   window.__ORVANIA_AUTHOR_ACCOUNT__.account_status='suspended';
   window.__ORVANIA_EMIT_AUTH_EVENT__('TOKEN_REFRESHED',{id:'author-user-1',email:'author@example.test'});
  });
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginPanel')).toBeVisible();
  await expect(page.locator('#booksList')).toBeEmpty();
  await expect(page.locator('#loginMessage')).toContainText('not linked to an active ORVANIA author account');
 });

 test('author mapping lookup failure during token refresh clears the previously loaded workspace',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'},false,false,[
   {id:'book-1',author_id:'author-1',title:'Previously visible book',genre:'Fiction',status:'draft',created_at:'2026-01-01T00:00:00Z'}
  ]);
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#booksList')).toContainText('Previously visible book');
  await page.evaluate(()=>{
   window.__ORVANIA_AUTHOR_LOOKUP_ERROR__=true;
   window.__ORVANIA_EMIT_AUTH_EVENT__('TOKEN_REFRESHED',{id:'author-user-1',email:'author@example.test'});
  });
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginPanel')).toBeVisible();
  await expect(page.locator('#booksList')).toBeEmpty();
  await expect(page.locator('#loginMessage')).toContainText('verification is not available yet');
 });

 test('author can sign out of the workspace',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'});
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#loginPanel')).toBeVisible();
 });

 test('book metadata is rendered as text rather than executable markup',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'},false,false,[
   {id:'book-xss',author_id:'author-1',title:'<img src=x onerror=alert(1)>',genre:'Fiction',status:'draft',created_at:'2026-01-01T00:00:00Z'}
  ]);
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#booksList')).toContainText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#booksList img')).toHaveCount(0);
  await expect(page.locator('#booksList script')).toHaveCount(0);
 });

 test('verified author sees manuscript management but uploads remain disabled',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'});
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.getByRole('heading',{name:'Manuscript Management'})).toBeVisible();
  await expect(page.locator('#manuscriptSecurityNotice')).toContainText('malware scanning');
  await expect(page.locator('#manuscriptUploadBtn')).toBeDisabled();
  await expect(page.locator('#manuscriptWorkspace input[type="file"]')).toHaveCount(0);
 });

 test('project creation, project listing and version history remain safely gated',async({page})=>{
  await openAuthorPortal(page,{author_id:'author-1',account_status:'active'});
  await page.getByLabel('Email address').fill('author@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.getByRole('heading',{name:'Create a manuscript project'})).toBeVisible();
  await expect(page.getByLabel('Project title')).toBeDisabled();
  await expect(page.getByLabel('Language')).toBeDisabled();
  await expect(page.getByLabel('Genre')).toBeDisabled();
  await expect(page.getByRole('button',{name:'Create project — coming soon'})).toBeDisabled();
  await expect(page.locator('#manuscriptProjectsEmpty')).toContainText('No manuscript projects are loaded');
  await expect(page.getByRole('heading',{name:'Version history'})).toBeVisible();
  await expect(page.locator('#manuscriptVersionsEmpty')).toContainText('Select a manuscript project');
  await expect(page.locator('#manuscriptProjectList')).toBeEmpty();
 });

 test('manuscript management stays hidden for an unlinked account',async({page})=>{
  await openAuthorPortal(page,null);
  await page.getByLabel('Email address').fill('unknown@example.test');
  await page.getByLabel('Password').fill('not-a-real-password');
  await page.getByRole('button',{name:'Sign in securely'}).click();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#manuscriptWorkspace')).toBeHidden();
 });

});