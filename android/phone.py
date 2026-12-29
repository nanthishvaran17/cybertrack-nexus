"""Exercise the bundled UI using touch events and a recording Android bridge."""
import os,json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for role,width in [('HOD',320),('Admin',360),('Staff',390),('Student',430)]:
  p=b.new_page(viewport={'width':width,'height':700},is_mobile=True,has_touch=True)
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  students=[dict(id='s1',register_number='CS001',full_name='Test Student',academic_year='3',section='A',mentor='')]
  if role!='Student':students.append(dict(students[0],id='s2',full_name='Second student',register_number='CS002'))
  p.add_init_script("""window.calls=[];window.reads=0;
  window.Phone={read:()=>{reads++;return JSON.stringify("""+json.dumps(dict(students=students,mentors=[],records=[],version=1,log=[]))+""")},role:()=>"""+json.dumps(role)+""",menu:page=>calls.push(page),report:(id,kind)=>calls.push([id,kind])};""")
  p.goto("http://localhost:8099/index.html")
  def btn(label):return p.get_by_role('button',name=label,exact=True).first
  btn("Open navigation drawer").click()
  assert p.evaluate("calls[0]")=="Home"
  c=p.context.new_cdp_session(p)
  def swipe(x,y,dx,dy):
   for n in range(7):
    c.send('Input.dispatchTouchEvent',dict(type='touchMove' if n else 'touchStart',touchPoints=[dict(x=x+n*dx,y=y+n*dy)]))
   c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  swipe(25,220,20,1)
  p.wait_for_function('calls.length===2')
  swipe(150,140,0,22)
  p.wait_for_function('reads===2')
  p.evaluate('navigatePhone("Reports")')
  btn('Save PDF').wait_for()
  if len(students)>1:
   assert btn('Save PDF').is_disabled()
   p.get_by_label("Find student for report").fill("CS001")
   p.get_by_label('Report student',exact=True).select_option('s1')
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  for title,action in [('Save PDF','pdf'),('CSV','csv'),('Share PDF','share')]:
   btn(title).click()
   assert p.evaluate("calls.at(-1)")==['s1',action]
  btn('Students').click()
  p.locator('.row').first.click()
  btn('Save PDF').wait_for()
  assert btn('Remove student').count()==int(role in ['Admin','HOD'])
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  if role=='HOD':
   btn('Remove student').click()
   btn('Delete permanently').wait_for()
   n=p.evaluate('reads')
   swipe(140,130,1,20)
   assert p.evaluate('reads')==n
   p.evaluate('goBack()')
  p.screenshot(path='/tmp/profile-'+role+'.png')
  assert not errors,errors
  print('PASS',role,width,'drawer, pull, report selection, save/share requests, delete visibility')
  p.close()
 b.close()
