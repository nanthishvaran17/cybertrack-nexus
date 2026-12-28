import os
from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
p=b.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
p.set_default_timeout(6500)
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.goto('http://localhost:8099/index.html')
def btn(t):p.get_by_role('button',name=t,exact=True).first.click()
def sel(label,v):p.get_by_label(label,exact=True).first.select_option(label=v)
def field(n,v):p.locator('[name='+n+']').fill(v)
def shot(n):
 p.wait_for_timeout(250)
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.screenshot(path='/tmp/'+n+'.png')
btn('Import CSV')
p.locator('#csv').set_input_files(dict(name='sample.csv',mimeType='text/csv',buffer=b'register_number,full_name,institutional_email,academic_year,section\nCS01,Test One,,2,A\nCS02,Test Two,,3,B'))
btn('Confirm import')
btn('Platforms')
shot('platform')
names=['TryHackMe','Hack The Box','PortSwigger','Cisco NetAcad']
for i,name in enumerate(names):
 p.locator('.platform').nth(i).click()
 p.get_by_text('Add account',exact=True).first.click()
 field('title','demo'+str(i))
 field('progress',str(i+3))
 btn('Save record')
 btn('Platforms')
 p.locator('.platform').nth(i).click()
 assert p.locator('.panel strong').inner_text().startswith('0 ')
 p.locator('.limits button').nth(2).click()
 btn('Review')
 p.locator('[name=status]').select_option(label='Verified')
 btn('Save record')
 assert p.locator('.panel strong').inner_text().startswith(str(i+3)+' ')
 p.locator('.limits button').nth(3).click()
 with p.expect_download() as dl:btn('Export CSV')
 contents=dl.value.path().read_text()
 assert name in contents and 'CS01' in contents and 'CS02' not in contents
 print('PASS',name)
shot('tracked')
btn('Students')
p.locator('summary').click()
sel('Section','A')
sel('Platform','TryHackMe')
sel('Platform account','Verified')
assert p.locator('.row').count()==1
shot('filterbox')
sel('Platform account','Missing')
assert p.locator('.row').count()==0
btn('Reset filters')
assert p.locator('.row').count()==2
btn('Records')
p.locator('summary').click()
sel('Platform','Hack The Box')
sel('Updated','Last 7 days')
assert p.locator('.row').count()==1
sel('Year','3')
assert p.locator('.row').count()==0
btn('Clear filters')
assert p.locator('.row').count()==4
for width,height in [(320,568),(360,740),(375,667),(390,844),(412,915),(430,932),(768,1024),(844,390)]:
 p.set_viewport_size(dict(width=width,height=height))
 for tab in ['Platforms','Records','Students','Home','More']:
  btn(tab)
  if tab in ['Platforms','Records','Students']:p.locator('summary').click()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,tab)
  assert p.evaluate('Array.from(document.querySelectorAll("nav button")).every(el=>el.scrollWidth<=el.clientWidth+1)'),(width,tab)
assert not errors,errors
print('PASS responsive layout and combined filters')
b.close()
