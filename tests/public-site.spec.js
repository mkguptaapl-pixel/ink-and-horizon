const { test, expect } = require('@playwright/test');

test.describe('ORVANIA public website - safe read-only checks', () => {
 test('homepage loads and key sections exist', async ({ page }) => {
  const response = await page.goto('./');
  expect(response, 'Homepage navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Homepage HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('body')).toBeVisible();
  for (const id of ['#home','#books','#publishing','#authors','#contact']) {
   await expect(page.locator(id), 'Missing homepage section: ' + id).toBeAttached();
  }
 });

 test('local page links work', async ({ page, baseURL }) => {
  await page.goto('./');
  const links = await page.locator('a[href]').evaluateAll(nodes =>
   nodes.map(a => a.getAttribute('href')).filter(h =>
    h && !h.startsWith('#') && !h.startsWith('mailto:') &&
    !h.startsWith('tel:') && !h.startsWith('http')
   )
  );
  expect(links.length).toBeGreaterThan(0);
  for (const href of [...new Set(links)]) {
   // GitHub Pages project sites live below /<repository>/; a leading slash
   // in an internal link should remain inside that project path.
   const relativeHref = href.replace(/^\/+/, '');
   const response = await page.request.get(new URL(relativeHref, baseURL).toString());
   expect(response.ok(), 'Broken local link: ' + href + ' (HTTP ' + response.status() + ')').toBeTruthy();
  }
 });

 test('publishing services page loads', async ({ page }) => {
  const response = await page.goto('publishing-services.html');
  expect(response, 'Publishing services navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Publishing services HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('body')).toBeVisible();
 });

 test('signed-out visitor sees admin login, not dashboard', async ({ page }) => {
  const response = await page.goto('admin.html');
  expect(response, 'Admin page navigation returned no HTTP response').toBeTruthy();
  expect(response.status(), 'Admin page HTTP status: ' + response.status()).toBeLessThan(400);
  await expect(page.locator('#loginPanel')).toBeVisible();
  await expect(page.locator('#appPanel')).toBeHidden();
 });

 test('submission form required fields are present without submitting', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#submissionForm')).toBeAttached();
  for (const id of ['#authorName','#authorEmail','#bookTitle']) {
   await expect(page.locator(id)).toHaveAttribute('required', '');
  }
 });
});


 test('published catalogue replaces matching sample cards without duplicates', async ({ page }) => {
  await page.route('**/supabase-config.js', route => route.fulfill({
   contentType: 'application/javascript',
   body: 'window.ORVANIA_SUPABASE_CONFIG={url:"https://example.supabase.co",anonKey:"test-publishable-key"};'
  }));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({
   contentType: 'application/javascript',
   body: `
    window.supabase={createClient:function(){
     return {from:function(table){return {select:function(){
      return {eq:function(){return {order:function(){
       if(table==='books')return Promise.resolve({error:null,data:[
        {id:'book-1',title:'The Salt Pan Letters',genre:'Literary Fiction',authors:{name:'Database Author'}},
        {id:'book-2',title:'A New Published Title',genre:'Fantasy',authors:{name:'Another Author'}},
        {id:'book-3',title:'A New Published Title',genre:'Fantasy',authors:{name:'Another Author'}},
        {id:'book-4',title:'A New Published Title',genre:'Fantasy',authors:{name:'Different Author'}}
       ]});
       return Promise.resolve({error:null,data:table==='authors' ? [
        {id:'author-1',name:'Duplicate Author',bio:'First record'},
        {id:'author-2',name:'Duplicate Author',bio:'Duplicate record'}
       ] : []});
      }}}};
     }}}};
    }};
    `
  }));
  await page.goto('./');
  const matching = page.locator('#bookGrid .book-card:has(h3:text-is("The Salt Pan Letters"))');
  console.log('Catalogue duplicate diagnostic:', await page.locator('#bookGrid .book-card').evaluateAll(cards => cards.map(card => ({ title: card.querySelector('h3')?.textContent, author: card.querySelector('.by')?.textContent, live: card.hasAttribute('data-public-catalogue-record') }))));
  await expect(matching).toHaveCount(1);
  await expect(matching.locator('.by')).toHaveText('Database Author');
  const sameTitleBooks = page.locator('#bookGrid .book-card:has(h3:text-is("A New Published Title"))');
  await expect(sameTitleBooks).toHaveCount(2);
  await expect(sameTitleBooks.locator('.by')).toHaveText(['Another Author', 'Different Author']);
  const duplicateAuthors = page.locator('.author-grid .author-card:has(h3:text-is("Duplicate Author"))');
  await expect(duplicateAuthors).toHaveCount(1);
 });
