import os
"""UI tests with a test double of the WebView bridge. AccessTest.java exercises the real policy."""
from playwright.sync_api import sync_playwright
import json
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
for role in ['','HOD','Admin','Staff','Student']:
 p=b.new_page(viewport={'width':320,'height':640},is_mobile=True,has_touch=True)
 p.set_default_timeout(6500)
 err=[]
 p.on('pageerror',lambda e:err.append(str(e)))
 p.add_init_script("""const role="""+json.dumps(role)+""";let db={version:1,students:[{id:'s1',mentor:'',full_name:'Demo Student',section:'B',register_number:'CS03',academic_year:'3'}],mentors:[],records:[],log:[]};
 window.Phone={role:()=>role,users:()=>'[]',read:()=>JSON.stringify(db),submit:s=>{db.records.push(JSON.parse(s));return true},save:s=>{db=JSON.parse(s);return true},login:()=>'Check username and password.'};""")
 p.goto('http://localhost:8099/index.html')
 def btn(t):return p.get_by_role('button',name=t,exact=True).first
 if not role:
  btn('HOD · Unlock with phone').wait_for()
  p.locator('[name=username]').fill('demo')
  p.locator('[name=password]').fill('example')
  btn('Sign in').click()
  p.locator('.error').wait_for()
 else:
  btn('More').click()
  assert ('Access' in p.locator('main').inner_text())==(role=='HOD')
  assert ('Import & backup' in p.locator('main').inner_text())==(role in ['HOD','Admin'])
  btn('Students').click()
  assert (btn('Add').count()>0)==(role in ['HOD','Admin'])
  btn('Platforms').click()
  btn('Add account').click()
  assert (p.locator('[name=status]').count()==0)==(role=='Student')
  p.locator('[name=title]').fill('demo')
  p.locator('[name=progress]').fill('8')
  btn('Save record').click()
  p.locator('.row').first.click()
  if role=='Student':
   btn('Submit new progress').wait_for()
   assert not btn('Save record').count()
  assert (btn('Delete record').count()>0)==(role in ['HOD','Admin'])
 assert not err,err
 print('PASS',role or 'Login')
 p.close()
b.close()
