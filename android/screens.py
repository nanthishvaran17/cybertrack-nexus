"""Responsive smoke checks against the extracted production assets."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':320,'height':568},is_mobile=True,has_touch=True)
 p.set_default_timeout(6000)
 p.on('pageerror',lambda e:print('ERROR',e))
 p.goto('http://localhost:8099/index.html')
 def button(t):p.get_by_role('button',name=t,exact=True).first.click()
 def check():
  p.wait_for_timeout(230)
  assert p.evaluate('''document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll("input:not([hidden]),select,button,textarea")].every(x=>x.getBoundingClientRect().right<=innerWidth+1)'''),p.locator('main').inner_text()[:100]
 for w,h in [(320,568),(360,740),(390,844),(430,932),(844,390)]:
  p.set_viewport_size({'width':w,'height':h})
  for title in ['Access','Mentors','History','Reports','Import & backup']:
   button('More')
   p.locator('main .row').filter(has_text=title).first.click()
   check()
   if title=='Mentors':
    button('Add');check();button('Close')
  button('Students');button('Add');check();button('Close')
  print('PASS forms and administration',w,h)
 b.close()
