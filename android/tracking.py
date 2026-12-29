from playwright.sync_api import sync_playwright
import json,os
from datetime import datetime,timezone,timedelta
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.set_default_timeout(11000)
p.goto('http://localhost:8099/index.html')
def btn(t):p.get_by_role('button',name=t,exact=True).first.click()
def snap(n):
 p.wait_for_timeout(380)
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.screenshot(path='/tmp/v2-'+n+'.png')
now=datetime.now(timezone.utc)
sites=['TryHackMe','Hack The Box','PortSwigger','Cisco NetAcad']
S=[dict(id=str(i),full_name='Demo Student '+str(i),register_number=f'CS{i:03d}',academic_year=str(i%4+1),section='A',mentor='') for i in range(1,121)]
R=[]
def add(i,j,n,days,status='Verified'):
 R.append(dict(student=str(i),platform=sites[j],id='r'+str(len(R)),updated=(now-timedelta(days=days,minutes=10)).isoformat(),kind='Platform account',progress=str(n),status=status,title='demo_'+str(i)))
for j,count in enumerate([99,88,70,54]):
 for i in range(1,count+1):add(i,j,10+i,i%6)
add(1,0,5,12)
for i in range(113,118):add(i,0,6,2,'Pending')
p.evaluate('(d)=>localStorage.nexus=JSON.stringify(d)',dict(version=1,students=S,mentors=[],records=R,log=[]))
p.reload();snap('overview')
btn('Reports');btn('Set goals')
for j in range(4):p.locator('[name=goal'+str(j)+']').fill(str(12+j))
btn('Save goals')
p.wait_for_timeout(1800)
snap('reports')
assert '98 / 120' in p.locator('.goal').first.inner_text()
with p.expect_download() as event:btn('Export four-platform CSV')
report=event.value.path().read_text()
assert len(report.splitlines())==121 and 'TryHackMe rooms' in report and 'Cisco NetAcad status' in report
p.get_by_label('Report year').select_option('2')
p.locator('.attention').first.click()
assert p.locator('.limits button.selected').inner_text().startswith('No account')
p.locator('.limits button').first.click()
assert p.locator('.studentName').count()==30
btn('Students');p.locator('.row').first.click()
snap('profile')
assert 'Verified change +6' in p.locator('.progressBlock').first.inner_text()
btn('Log TryHackMe');p.locator('[name=progress]').fill('15')
p.locator('[name=status]').select_option('Verified')
btn('Save record')
assert 'Verified change +4' in p.locator('.progressBlock').first.inner_text()
btn('Records')
p.locator('.filters select').first.select_option(label='Pending')
p.locator('.row').first.click()
p.locator('[name=status]').select_option(label='Verified')
btn('Save & review next')
p.get_by_text('Demo Student 114 · CS114',exact=False).first.wait_for()
btn('Close')
assert p.locator('.row').count()==4
p.reload()
assert p.evaluate('JSON.parse(localStorage.nexus).targets')==[12,13,14,15]
assert not errors,errors
print('PASS overview, goals, year drilldown, changes, CSV, consecutive reviews')
login=b.new_page(viewport={'width':360,'height':760},is_mobile=True,has_touch=True)
login.add_init_script("window.Phone={role:()=>''}")
login.goto('http://localhost:8099/index.html')
login.wait_for_timeout(650)
login.screenshot(path='/tmp/v2-intro.png')
login.wait_for_timeout(1100)
login.screenshot(path='/tmp/v2-login.png')
assert login.locator('#intro').count()==0
print('PASS intro dismiss')
b.close()
