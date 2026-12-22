from playwright.sync_api import sync_playwright,expect
import subprocess
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
url='http://localhost:4567/'
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  def synced(a):
   expect(a.locator('#state')).to_contain_text('Synced',timeout=9000)
   assert a.url.split("?")[0]==url
   assert a.request.get(url+'api/today').status==200
  def profile(name,w):
   c=b.new_context(viewport={'width':w,'height':844},is_mobile=w<500,has_touch=w<500)
   c.add_cookies([dict(name='__Host-life',value=name,url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')])
   a=c.new_page()
   a.on('pageerror',lambda e:print('error',e))
   a.goto(url)
   synced(a)
   assert c.cookies()[0]['value']!=name
   old=b.new_context()
   old.add_cookies([dict(name='__Host-life',value=name,url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')])
   assert old.request.get(url+'api/today').status==401
   old.close()
   a.evaluate('navigator.serviceWorker.ready.then(()=>true)')
   a.reload();synced(a)
   a.get_by_role('button',name='Add block').click()
   a.go_back();expect(a.locator('dialog')).not_to_be_visible();synced(a)
   c.clear_cookies()
   a.close()
   a=c.new_page();a.goto(url);synced(a)
   c.set_offline(True);a.reload();expect(a.locator('body>main')).to_be_visible()
   c.set_offline(False);a.reload();synced(a)
   print(name,'direct, refresh, Back, silent renewal and offline reopen passed')
   return a
  stranger=b.new_page()
  stranger.goto(url)
  expect(stranger.locator('output')).to_contain_text('Device reference')
  assert stranger.request.get(url+'api/today').status==401
  assert stranger.request.get(url+'today.js').status==401
  assert stranger.request.get(url+'passkeys.js').status==401
  assert stranger.request.post(url+'auth/device',data={},headers={'Origin':'https://other.invalid'}).status==403
  assert stranger.request.post(url+'auth/start/login',data={},headers={'Origin':url[:-1]}).status==403
  a=profile('desktop',1440)
  m=profile('phone',390)
  a.locator('.task-title').first.click()
  a.fill('input[name=title]','Local test')
  a.locator('button[type=submit]').click()
  expect(a.locator('dialog')).not_to_be_visible()
  synced(a)
  m.reload();synced(m)
  expect(m.locator('.task-title').first).to_have_text('Local test')
  a.context.clear_cookies()
  a.evaluate("import('/device.js').then(m=>m.recognize())")
  synced(a)
  assert a.evaluate("fetch('/auth/revoke',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).then(r=>r.status)")==200
  a.reload();expect(a.locator('output')).to_contain_text('Device reference')
  assert a.request.get(url+'api/today').status==401
  synced(m)
  print('PASS unauthorized rejection, cross-profile sync and isolated revocation')
  b.close()
finally:
 host.terminate()
 host.wait(timeout=8)
