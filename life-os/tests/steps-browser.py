# Real Chromium + disposable local D1. Clipboard stub stays in test memory, never logged/exported.
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import subprocess,json
host=subprocess.Popen(['node','tests/muse-permanent-host.ts'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4571'
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  for width,height in [(1440,900),(390,844),(320,720)]:
   c=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
   c.add_cookies([dict(name='__Host-life',value='disposable-generator-owner',url='https://localhost:4571',secure=True,httpOnly=True,sameSite='Strict')])
   p=c.new_page()
   p.goto(base+'/today')
   expect(p.locator('.card').nth(2)).to_contain_text('Apple Health pending')
   for label in ['Health','Today']:
    p.locator('nav a[aria-label="'+label+'"]').click()
    card=p.locator('.steps .big') if label=='Health' else p.locator('.card').nth(2)
    expect(card).to_contain_text('Unavailable')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   c.close()
   print('PASS Today/Health',width)
finally:host.terminate();host.wait(timeout=10)
