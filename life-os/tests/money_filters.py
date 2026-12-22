from playwright.sync_api import sync_playwright,expect
import subprocess,sys,datetime
host=subprocess.Popen(['node','tests/browser-host.ts','--devices','--filter-fixtures'],stdout=subprocess.PIPE,text=True)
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
def tap(a,el):
 if a.viewport_size['width']<500:el.tap()
 else:el.click()
def header(a,name):tap(a,a.locator('#workspacePage header').get_by_role('button',name=name,exact=True))
def scope(a,name):
 el=a.locator('.toolbar').get_by_role('button',name=name,exact=True)
 tap(a,el);expect(el).to_have_attribute('aria-pressed','true')
def confirm(a):
 a.locator('dialog [name=confirm]').check();save(a)
def sync_classification(a,b):
 settled(a);button(a,'Show amounts').click();header(a,'Transactions');scope(a,'Personal')
 a.locator('.tx .entry').filter(has_text='Personal expense fixture').click();button(a,'Edit transaction').click()
 a.select_option('dialog [name=scope]','Business');a.select_option('dialog [name=project]','Korvio');confirm(a);settled(a)
 expect(a.locator('.toolbar [aria-pressed=true]')).to_have_text('Personal')
 expect(a.locator('.tx')).not_to_contain_text('Personal expense fixture')
 m=profile(b,320,'phone');settled(m);button(m,'Show amounts').click();header(m,'Overview');scope(m,'Business')
 expect(m.locator('.summary .coast .amount')).to_have_text('₹3,100')
 header(a,'Loans');scope(a,'Business')
 a.evaluate('navigator.serviceWorker.ready.then(()=>true)');a.context.set_offline(True)
 button(a,'Edit Business lender fixture').click();a.select_option('dialog [name=scope]','Personal');confirm(a)
 expect(a.locator('.loan')).to_have_count(0)
 a.reload();expect(a.locator('.toolbar [aria-pressed=true]')).to_have_text('Business');expect(a.locator('.loan')).to_have_count(0)
 a.context.set_offline(False);settled(a)
 m.reload();settled(m);header(m,'Loans')
 expect(m.locator('.loan')).to_have_count(0)
 scope(m,'Personal');expect(m.locator('.loan')).to_have_count(2)
 response=m.request.get(url+'api/today').json();record=next(r for r in response['items'] if r['id']=='finance-loan-second')
 assert record['entry']['scope']=='Personal' and record['entry']['amount']==5000000
 assert not errors
 print('classification edits, selected-filter retention, offline reload/replay, unchanged loan values and two-browser synchronization PASS')
def checks(a,w):
 settled(a);button(a,'Show amounts').click()
 for chosen,net,inc,expense,monthly,annual in [('All','₹3,900','₹4,900','₹1,000','₹30','₹360'),('Personal','₹700','₹1,000','₹300','₹10','₹120'),('Business','₹3,200','₹3,900','₹700','₹20','₹240')]:
  header(a,'Overview');scope(a,chosen)
  expect(a.locator('.summary .coast .amount')).to_have_text(net)
  expect(a.locator('.totals .in .amount')).to_have_text(inc)
  expect(a.locator('.totals .out .amount')).to_have_text(expense)
  if chosen=='Business':expect(a.locator('.loans')).to_contain_text('Business lender fixture');expect(a.locator('.loans')).not_to_contain_text('Canara Bank')
  if chosen=='Personal':expect(a.locator('.linked')).to_have_count(0)
  a.screenshot(path=f'local/filter{w}-{chosen}.png',full_page=True)
  for tab in ['Payments','Transactions','Subscriptions','Loans','Projects']:
   header(a,tab)
   expect(a.locator('.toolbar [aria-pressed=true]')).to_have_text(chosen)
   text=a.locator('#workspacePage main').inner_text()
   assert a.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
   if tab=='Payments':
    assert a.locator('.pending .record').count()==(2 if chosen=='All' else 1)
    assert a.locator('.settled .record').count()==(2 if chosen=='All' else 1)
   if tab=='Transactions':
    assert a.locator('.tx .record').count()==(8 if chosen=='All' else 3 if chosen=='Personal' else 5)
    assert '99,99,999' not in text
   if tab=='Subscriptions':
    expect(a.locator('.recurring .split')).to_contain_text(monthly)
    expect(a.locator('.recurring .split')).to_contain_text(annual)
   if tab=='Loans':
    if chosen=='Business':assert 'Canara Bank' not in text and 'Personal repayment fixture' not in text and 'Business lender fixture' in text
    if chosen=='Personal':assert 'Business lender fixture' not in text and 'Business repayment fixture' not in text and 'Canara Bank' in text
   if tab=='Projects':
    if chosen=='Personal':expect(a.locator('.linked .project')).to_have_count(0);assert 'Dodo Payments' not in a.locator('.linked').inner_text()
    else:expect(a.locator('.linked .project')).to_contain_text('₹900');assert '₹1,000' not in a.locator('.linked .project').inner_text()
  header(a,'Overview');a.reload();settled(a)
  expect(a.locator('.toolbar [aria-pressed=true]')).to_have_text(chosen)
  expect(a.locator('.summary .coast .amount')).to_have_text(net)
  nav(a,'Today');a.go_back();expect(a.locator('.toolbar [aria-pressed=true]')).to_have_text(chosen)
 header(a,'Transactions');button(a,'Previous month').click()
 expect(a.locator('.tx')).to_contain_text('Business historic expense')
 expect(a.locator('.tx')).not_to_contain_text('Personal historic expense')
 button(a,'Add').click();button(a,'Pending payment').click()
 expect(a.locator('dialog [name=scope]')).to_have_value('Business')
 expect(a.locator('dialog [name=project]')).to_be_visible();button(a,'Close').click()
 assert not errors
 print(w,'scope calculations, record isolation, loans, recurring costs, verified-only Dodo, refunds, month navigation and filter persistence PASS')
try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  a=profile(b,int(sys.argv[1]),'desktop')
  if 'sync' in sys.argv:sync_classification(a,b)
  else:checks(a,int(sys.argv[1]))
  b.close()
finally:
 host.terminate();host.wait(timeout=8)
