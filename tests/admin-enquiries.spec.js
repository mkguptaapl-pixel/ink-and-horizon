const { test, expect } = require('@playwright/test');

const MOCK_SUPABASE = `(function(){
  const rows=[{
    id:'enquiry-1',created_at:'2026-12-16T01:00:00Z',
    author_name:'<img src=x onerror=alert(1)>',author_email:'author@example.test',
    book_title:'A Mock Book',publishing_type:'Print book',message:'Please share publishing details.',
    status:'new'
  }];
  function query(table){
    let action='select',payload=null,filterId=null;
    const q={
      select(){return this;},order(){return this;},limit(){return this;},
      eq(key,value){if(key==='user_id')filterId=value;if(key==='id')filterId=value;return this;},
      maybeSingle(){return Promise.resolve({data:{role:window.__ORVANIA_TEST_ROLE__||'admin'},error:null});},
      update(value){action='update';payload=value;return this;},
      then(resolve,reject){
        try{
          if(window.__ORVANIA_TEST_QUERY_ERROR__)return Promise.resolve(resolve({data:null,error:{message:'simulated query failure'}}));
          if(table==='admin_users')return Promise.resolve(resolve({data:{role:window.__ORVANIA_TEST_ROLE__||'admin'},error:null}));
          if(action==='update'){
            const row=rows.find(item=>item.id===filterId);
            if(row)Object.assign(row,payload);
            return Promise.resolve(resolve({data:row?[row]:[],error:null}));
          }
          return Promise.resolve(resolve({data:rows.map(row=>({...row})),error:null}));
        }catch(error){return reject(error);}
      }
    };
    return q;
  }
  window.supabase={createClient(){
    return {from:query,auth:{
      getSession:async()=>({data:{session:{user:{id:'mock-user',email:'admin@example.test'}}},error:null}),
      onAuthStateChange(){},
      signOut:async()=>({error:null}),
      signInWithPassword:async()=>({data:{session:{user:{id:'mock-user',email:'admin@example.test'}}},error:null})
    }};
  }};
})();`;

async function openInbox(page,role='admin',queryError=false){
  await page.addInitScript(({role,error})=>{window.__ORVANIA_TEST_ROLE__=role;window.__ORVANIA_TEST_QUERY_ERROR__=error;},{role,error:queryError});
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',route=>route.fulfill({
    status:200,contentType:'application/javascript',body:MOCK_SUPABASE
  }));
  await page.goto('admin-enquiries.html');
}

test.describe('ORVANIA Admin Enquiry Inbox - isolated mock data only',()=>{
  test('Admin can view enquiry and update workflow status',async({page})=>{
    await openInbox(page,'admin');
    await expect(page.locator('#inboxPanel')).toBeVisible();
    await expect(page.locator('#enquiryRows')).toContainText('A Mock Book');
    await page.locator('#enquiryRows select').selectOption('in_review');
    await expect(page.locator('#inboxMessage')).toContainText('updated');
    await expect(page.locator('#enquiryRows select')).toHaveValue('in_review');
  });

  test('database load errors render a valid six-column table row',async({page})=>{
    await openInbox(page,'admin',true);
    await expect(page.locator('#inboxPanel')).toBeVisible();
    await expect(page.locator('#inboxMessage')).toContainText('Unable to load enquiries');
    const row=page.locator('#enquiryRows > tr');
    await expect(row).toHaveCount(1);
    await expect(row.locator('td')).toHaveAttribute('colspan','6');
    await expect(row.locator('td')).toContainText('No enquiry data available');
  });

  test('Editor is denied access to enquiry personal information',async({page})=>{
    await openInbox(page,'editor');
    await expect(page.locator('#inboxPanel')).toBeHidden();
    await expect(page.locator('#loginPanel')).toBeVisible();
    await expect(page.locator('#loginMessage')).toContainText('Admin accounts only');
  });

  test('enquiry content is rendered as text, not executable HTML',async({page})=>{
    await openInbox(page,'admin');
    await expect(page.locator('#inboxPanel')).toBeVisible();
    await expect(page.locator('#enquiryRows img')).toHaveCount(0);
    await expect(page.locator('#enquiryRows')).toContainText('<img src=x onerror=alert(1)>');
  });

  test('status filter and search narrow the displayed enquiries',async({page})=>{
    await openInbox(page,'admin');
    await page.locator('#statusFilter').selectOption('closed');
    await expect(page.locator('#resultCount')).toContainText('0 of 1');
    await page.locator('#statusFilter').selectOption('all');
    await page.locator('#searchInput').fill('A Mock Book');
    await expect(page.locator('#resultCount')).toContainText('1 of 1');
  });
});
