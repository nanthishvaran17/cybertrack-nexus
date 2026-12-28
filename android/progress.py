import os
from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
p=b.new_page(viewport={'width':375,'height':667},is_mobile=True,has_touch=True)
p.set_default_timeout(6500)
p.goto('http://localhost:8099/index.html')
def click(t):p.get_by_role('button',name=t,exact=True).first.click()
def upload(name,data):p.locator('#'+name).set_input_files(dict(name='test.csv',mimeType='text/csv',buffer=data.encode()))
click('Import CSV')
upload('csv','register_number,full_name,institutional_email,academic_year,section\nCS1,One,,3,B')
click('Confirm import')
click('Home');click('Import CSV')
header='register_number,platform,account,progress\n'
for bad in ('CS2,TryHackMe,abc,4','CS1,Invalid,abc,0','CS1,PortSwigger,abc,-2','CS1,TryHackMe,abc,4\nCS1,TryHackMe,abc,5'):
 upload('progressCSV',header+bad)
 p.locator('.error').wait_for()
 click('Cancel')
 assert p.evaluate('JSON.parse(localStorage.nexus).records.length')==0
upload('progressCSV',header+'\n'.join('CS1,'+s+',abc,4' for s in ('TryHackMe','Hack The Box','PortSwigger','Cisco NetAcad')))
click('Confirm progress import')
p.locator('.platform').first.wait_for()
assert p.evaluate("JSON.parse(localStorage.nexus).records.filter(r=>r.status==='Pending').length")==4
print('PASS four-platform import and atomic rejection')
b.close()
