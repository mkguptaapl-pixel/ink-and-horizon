const { test, expect } = require('@playwright/test');

const MOCK_SUPABASE = `(function(){
 const role=window.__ORVANIA_LOGIN_ROLE__||'author';
 const session={user:{id:'login-user-1',email:'workspace@example.test'}};
 function query(table){
  return {select(){return this;},eq(){return this;},maybeSingle(){
   if(table==='admin_users')return Promise.resolve({data:['admin','editor'].includes(role)?{user_id:session.user.id,role}:null,error:null});
   if(table==='author_accounts')return Promise.resolve({data:role==='author'?{author_id:'author-1',account_status:'active'}:role==='invited'?{author_id:'author-1',account_status:'invited'}:null,error:role==='lookup-error'?{message:'lookup unavailable'}:null});
   return Promise.resolve({data:null,error:null});
  }};
 }
 window.supabase={createClient(){return {from:query,auth:{
  getSession:async()=>({data:{session:null},error:null}),
  signInWithPassword:async()=>role==='signin-error'?({data:{session:null},error:{message:'Invalid login credentials'}}):({data:{session},error:null}),
  signOut:async()=>({error:null})
 }};}};
})();`;

async function openLogin(page,role,destination){
 await page.addInitScript(value=>{window.__ORVANIA_LOGIN_ROLE__=value;},role);
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',route=>route.fulfill({status:200,contentType:'application/javascript',body:MOCK_SUPABASE}));
 if(destination){
  await page.route('**/'+destination,route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html lang="en"><title>Mock destination</title><body><h1>Destination reached</h1></body></html>'}));
 }
 await page.goto('login.html');
 await page.locator('#email').fill('workspace@example.test');
 await page.locator('#password').fill('MockPassword123!');
 await page.locator('#loginBtn').click();
}

test.describe('ORVANIA unified workspace sign-in routing',()=>{
 test('admin accounts route to the admin dashboard',async({page})=>{
  await openLogin(page,'admin','admin.html');
  await expect(page).toHaveURL(/admin\.html$/);
  await expect(page.getByRole('heading',{name:'Destination reached'})).toBeVisible();
 });
 test('editor accounts route to the admin dashboard',async({page})=>{
  await openLogin(page,'editor','admin.html');
  await expect(page).toHaveURL(/admin\.html$/);
 });
 test('active author accounts route to the author workspace',async({page})=>{
  await openLogin(page,'author','author-portal.html');
  await expect(page).toHaveURL(/author-portal\.html$/);
  await expect(page.getByRole('heading',{name:'Destination reached'})).toBeVisible();
 });
 test('invited author accounts are not allowed into the workspace',async({page})=>{
  await openLogin(page,'invited');
  await expect(page.locator('#loginMessage')).toContainText('not authorised');
  await expect(page).toHaveURL(/login\.html$/);
 });
 test('author mapping lookup errors fail closed',async({page})=>{
  await openLogin(page,'lookup-error');
  await expect(page.locator('#loginMessage')).toContainText('temporarily unavailable');
  await expect(page).toHaveURL(/login\.html$/);
 });
});


test('invalid credentials show a safe error and allow another attempt',async({page})=>{
 await openLogin(page,'signin-error');
 await expect(page.locator('#loginMessage')).toContainText('Sign in failed. Check your details and try again.');
 await expect(page.locator('#loginBtn')).toBeEnabled();
 await expect(page).toHaveURL(/login\\.html$/);
});
