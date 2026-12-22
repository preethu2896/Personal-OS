from playwright.sync_api import sync_playwright,expect
import subprocess,sys,datetime
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
url='http://localhost:4567/'
today=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=5,minutes=30)).date().isoformat()
errors=[]
def profile(b,w,key):
 c=b.new_context(viewport={'width':w,'height':900 if w==1440 else 844},is_mobile=w<500,has_touch=w<500)
 c.add_cookies([dict(name='__Host-life',value=key,url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')])
 a=c.new_page()
 a.set_default_timeout(14000)
 a.on('pageerror',lambda e: (print('ERROR',e),errors.append(e)))
 a.on('response',lambda r: print('missing',r.url) if r.status==404 else None)
 a.on('console',lambda e:print(e.text[:160]) if e.type=='error' else None)
 a.goto(url+'money')
 return a
def button(a,n):return a.get_by_role("button",name=n,exact=True).first
def nav(a,n):
 el=a.locator('nav a[aria-label="'+n+'"]')
 if a.viewport_size['width']<500:el.tap()
 else:el.click()
 expect(el).to_have_attribute('aria-current','page')
def settled(a):expect(a.locator('#state')).to_contain_text("Synced",timeout=11000)
def save(a):
 a.locator('button[type=submit]').click()
 expect(a.locator('dialog')).not_to_be_visible()
def inspect(a,w):
 settled(a)
 expect(a.locator('#workspacePage h1').first).to_have_text('Money')
 expect(a.locator('#workspacePage')).not_to_contain_text('₹1,00,000')
 button(a,'Show amounts').click()
 expect(a.locator('#workspacePage')).to_contain_text('₹1,00,000')
 expect(a.locator('#workspacePage')).to_contain_text('₹2,500')
 expect(a.locator('#workspacePage')).to_contain_text('15 January 2030')
 for tab in ['Overview','Payments','Transactions','Subscriptions','Loans','Projects']:
  a.locator('#workspacePage header').get_by_role('button',name=tab,exact=True).click()
  a.wait_for_timeout(150)
  assert a.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
  a.screenshot(path=f'local/money{w}-{tab}.png',full_page=True)
  if tab=='Loans':expect(a.locator('.unknown')).to_contain_text('Details not provided')
 button(a,'Add').click();button(a,'Pending payment').click()
 expect(a.locator('dialog [name=confirm]')).not_to_be_checked()
 button(a,'Close').click();button(a,'Add').click()
 if w<500:a.touchscreen.tap(4,4)
 else:a.mouse.click(4,4)
 expect(a.locator('dialog')).not_to_be_visible()
 button(a,'Hide amounts').click();a.reload();settled(a)
 expect(a.locator('#workspacePage')).not_to_contain_text('₹1,00,000')
 assert not errors
 print(w,'Money views, confirmed loan facts, privacy refresh, overflow and dismissal PASS')
def confirm(a):
 a.locator('dialog [name=confirm]').check()
 save(a)
def form(a,fields):
 for n,v in fields.items():
  el=a.locator('dialog [name="'+n+'"]')
  if el.evaluate('e=>e.tagName')=='SELECT':el.select_option(str(v))
  else:el.fill(str(v))
def add(a,kind,fields,project='Unassigned',scope='Personal'):
 button(a,'Add').click();a.locator('dialog').get_by_role('button',name=kind,exact=True).click()
 form(a,fields)
 if a.locator('dialog [name=project]').count():
  a.select_option('dialog [name=project]',project);a.select_option('dialog [name=scope]',scope)
 confirm(a);settled(a)
def header(a,name):a.locator('#workspacePage header').get_by_role('button',name=name,exact=True).click()
def flow(a,b):
 settled(a);button(a,'Show amounts').click()
 add(a,'Pending payment',{'name':'Client fixture','amount':'2000','due':today},'Korvio','Business')
 expect(a.locator('.pending')).to_contain_text('₹2,000')
 header(a,'Overview');expect(a.locator('.summary .amount').first).to_have_text('—')
 nav(a,'Today');expect(a.locator('.needs')).to_contain_text('₹2,000')
 nav(a,'Projects');button(a,'Open Korvio').click();button(a,'Finances').click()
 expect(a.locator('.records.Finances')).to_contain_text('Client fixture')
 nav(a,'Money')
 m=profile(b,390,'phone');settled(m);button(m,'Show amounts').click()
 m.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 m.context.set_offline(True)
 header(m,'Payments');button(m,'Mark received').click();confirm(m)
 expect(m.locator('.settled .record')).to_have_count(1)
 m.reload();expect(m.locator('.settled .record')).to_have_count(1)
 header(a,'Payments');button(a,'Mark received').click();confirm(a);settled(a)
 m.context.set_offline(False)
 expect(m.locator('#state')).to_contain_text('Conflicting edit',timeout=12000)
 m.locator('#workspacePage #sync').click()
 expect(m.get_by_role('button',name='Use this device')).to_have_count(0)
 button(m,'Use latest financial records').click();settled(m)
 payload=a.request.get(url+'api/today').json()
 assert len([r for r in payload['items'] if r['kind']=='finance' and r['entry']['type']=='transaction'])==1
 print('concurrent offline settlement and orphan-free recovery PASS')
 header(a,'Overview');expect(a.locator('.coast .amount')).to_have_text('₹2,000')
 add(a,'Transaction',{'name':'Vendor fixture','amount':'500','date':today,'flow':'Outgoing'},'Zipora','Business')
 add(a,'Pending payment',{'name':'Vendor fixture','amount':'500','due':today,'flow':'Outgoing'},'Zipora','Business')
 a.locator('.out').get_by_role('button',name='Mark paid',exact=True).click()
 expect(a.locator('dialog [name=existing]')).to_be_visible()
 confirm(a);settled(a)
 payload=a.request.get(url+'api/today').json()
 assert len([r for r in payload['items'] if r['kind']=='finance' and r['entry']['type']=='transaction'])==2
 header(a,'Overview');expect(a.locator('.coast .amount')).to_have_text('₹1,500')
 add(a,'Subscription',{'name':'Subscription fixture','amount':'199','due':today})
 expect(a.locator('.recurring .split')).to_contain_text('₹2,388')
 header(a,'Loans');button(a,'Edit Canara Bank education loan').click()
 form(a,{'amount':'99000'});confirm(a);settled(a)
 button(a,'Repayment').click()
 form(a,{'amount':'1000','date':today,'amountAfter':'98000'});confirm(a);settled(a)
 expect(a.locator('.loan .outstanding').first).to_contain_text('₹98,000')
 expect(a.locator('.loan .inst').first).to_contain_text('₹2,500')
 m.reload();settled(m);header(m,'Loans')
 expect(m.locator('.loan .outstanding').first).to_contain_text('₹98,000')
 print('existing-transaction linking, totals, subscriptions and atomic loan update PASS')
 header(a,'Overview');button(a,'Hide amounts').click()
 expect(a.locator('#workspacePage')).not_to_contain_text('₹98,000')
 a.reload();settled(a);nav(a,'Projects');button(a,'Open Zipora').click();button(a,'Finances').click()
 expect(a.locator('.records.Finances')).not_to_contain_text('₹500')
 nav(a,'Today');expect(a.locator('.needs')).not_to_contain_text('₹199')
 nav(a,'Money');button(a,'Show amounts').click()
 a.context.set_offline(True)
 header(a,'Transactions');button(a,'Transaction').click()
 form(a,{'name':'Offline expense fixture','amount':'125','date':today,'flow':'Outgoing'})
 confirm(a);a.reload()
 expect(a.locator('.tx')).to_contain_text('Offline expense fixture')
 a.context.set_offline(False);settled(a)
 m.reload();settled(m);header(m,'Transactions')
 expect(m.locator('.tx')).to_contain_text('Offline expense fixture')
 assert not errors
 print('privacy across pages, refresh, offline transaction replay and two-browser sync PASS')

def conflicts(a,b):
 settled(a);button(a,'Show amounts').click()
 add(a,'Pending payment',{'name':'Stale payment fixture','amount':'100','due':today,'flow':'Outgoing'})
 m=profile(b,390,'phone');settled(m);button(m,'Show amounts').click()
 m.evaluate('navigator.serviceWorker.ready.then(()=>true)');m.context.set_offline(True)
 header(m,'Payments');button(m,'Mark paid').click();confirm(m)
 header(a,'Payments');button(a,'Mark paid').click();button(a,'Edit pending payment').click()
 form(a,{'amount':'150'});confirm(a);settled(a)
 m.context.set_offline(False)
 expect(m.locator('#state')).to_contain_text('Conflicting edit',timeout=12000)
 m.locator('#workspacePage #sync').click()
 expect(m.locator('dialog')).to_contain_text('₹150')
 button(m,'Use latest financial records').click();settled(m)
 expect(m.locator('.pending')).to_contain_text('₹150')
 expect(m.locator('.settled .record')).to_have_count(0)
 payload=m.request.get(url+'api/today').json()
 assert not [r for r in payload['items'] if r['kind']=='finance' and r['entry']['type']=='transaction']
 dropped=0
 def lose(route):
  nonlocal dropped
  if route.request.method=='POST' and dropped==0:
   dropped+=1;result=route.fetch();assert result.status==201;route.fulfill(status=503,json={'error':'lost_reply'})
  else:route.continue_()
 m.route('**/api/today',lose)
 button(m,'Mark paid').click();confirm(m)
 expect(m.locator('#state')).to_contain_text('Sync failed',timeout=12000)
 m.reload();settled(m)
 payload=m.request.get(url+'api/today').json()
 tx=[r for r in payload['items'] if r['kind']=='finance' and r['entry']['type']=='transaction']
 assert len(tx)==1 and tx[0]['entry']['amount']==15000
 expect(m.locator('.settled .record')).to_have_count(1)
 m.set_viewport_size({'width':320,'height':844})
 assert m.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
 m.screenshot(path='local/money320-populated.png',full_page=True)
 assert not errors
 print('changed-payment offline conflict, orphan cleanup, lost settlement response and 320px amounts PASS')

try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  w=int(sys.argv[1]);a=profile(b,w,'desktop')
  if "conflicts" in sys.argv:conflicts(a,b)
  elif len(sys.argv)>2:flow(a,b)
  else:inspect(a,w)
  b.close()
finally:
 host.terminate();host.wait(timeout=8)
