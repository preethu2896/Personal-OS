from playwright.sync_api import sync_playwright,expect
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 a=b.new_page()
 def serve(route):
  path=route.request.url.split('life.test',1)[1]
  if path.startswith('/device.js'):route.fulfill(path='web/device.js',content_type='application/javascript')
  elif path.startswith('/today.js'):route.fulfill(body='// authorized',content_type='application/javascript')
  else:route.fulfill(path='web/private.html',content_type='text/html')
 a.route('https://life.test/**',serve)
 a.goto('https://life.test/')
 expect(a.locator('#private-status')).to_contain_text('browser is approved',timeout=9000)
 url=a.url
 a.wait_for_timeout(500)
 assert a.url==url and 'owner-open=' in url
 a.get_by_role('button',name='Try opening again').click()
 expect(a.locator('#private-status')).to_contain_text('browser is approved')
 assert a.url!=url
 print('PASS cached bootstrap cannot reload forever; retry requests a fresh URL')
 b.close()
