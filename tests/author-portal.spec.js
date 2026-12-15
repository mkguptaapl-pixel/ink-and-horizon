const { test, expect } = require('@playwright/test');

const MOCK_SUPABASE = `(function(){
 let authListener=null;
 const mockUser={id:'author-user-1',email:'author@example.test'};
 const account=window.__ORVANIA_AUTHOR_ACCOUNT__===undefined
  ? {author_id:'author-1',account_status:'active'}
  : window.__ORVANIA_AUTHOR_ACCOUNT__;
 window.supabase={createClient(){
  return {
   from(table){return {select(){return this;},eq(){return this;},maybeSingle(){
    if(table==='author_accounts'){
     if(window.__ORVANIA_DELAY_LOOKUP__)return new Promise(resolve=>{window.__ORVANIA_RESOLVE_LOOKUP__=()=>resolve({data:account,error:null});});
     return Promise.resolve({data:account,error:window.__ORVANIA_AUTHOR_LOOKUP_ERROR__?{message:'missing table'}:null});
    }
    return Promise.resolve({data:null,error:{message:'unexpected table'}});
   }};},
   auth:{
    getSession:async()=>({data:{session:null},error:null}),
    onAuthStateChange(callback){authListener=callback;return {data:{subscription:{unsubscribe(){}}}};},
    signInWithPassword:async()=>{if(authListener)authListener('SIGNED_IN',{user:mockUser});return {data:{user:mockUser},error:null};},
    signOut:async()=>{if(authListener)authListener('SIGNED_OUT',null);return {error:null};}
   }
  };
 }};
 window.__ORVANIA_FORCE_SIGN_OUT__=()=>{if(authListener)authListener('SIGNED_OUT',null);};
})();`;

async function openAuthorPortal(page, account, lookupError = false, delayLookup = false) {
 await page.addInitScript(({accountValue, hasLookupError, shouldDelayLookup})=>{
  window.__ORVANIA_AUTHOR_ACCOUNT__=accountValue;
  window.__ORVANIA_AUTHOR_LOOKUP_ERROR__=hasLookupError;
  window.__ORVANIA_DELAY_LOOKUP__=shouldDelayLookup;
 },{accountValue:account,hasLookupError:lookupError,shouldDelayLookup:delayLookup});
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
});
