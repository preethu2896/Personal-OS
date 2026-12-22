"""Read-only production UI verification. Never imports or creates financial fixtures.
Temporary browser approval uses the existing owner operator flow and is revoked
in finally. Output excludes financial values, counterparties, cookies and keys.
"""
from playwright.sync_api import sync_playwright,expect
import subprocess,os,re,math,sys,datetime
base=os.environ['LIFE_OS_URL'].rstrip('/')
env=dict(os.environ,XDG_CONFIG_HOME=os.getcwd()+'/.wrangler/private',WRANGLER_SEND_METRICS='false',WRANGLER_LOG='error')
reference=None;stage='startup';w=1440;writes=[]
def operator(action):
 r=subprocess.run(['node','local/approve-device.mjs',action,reference],env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=70)
 if r.returncode:raise RuntimeError('Temporary browser '+action+' failed')
def check(condition):
 if not condition:raise AssertionError('Live invariant failed')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':1440,'height':900},has_touch=True)
 def restrict(route):
  if route.request.method!='GET':writes.append(True);route.abort()
  else:route.continue_()
 context.route('**/api/today**',restrict)
 page=context.new_page();page.set_default_timeout(15000)
 def button(name):return page.get_by_role('button',name=name,exact=True).first
 def touch(el):
  if w<500:el.tap()
  else:el.click()
 def header(name):touch(page.locator('#workspacePage header').get_by_role('button',name=name,exact=True))
 def fmt(value):return page.evaluate('n=>import("/money.js").then(m=>m.inr(n))',value)
 try:
  page.goto(base+'/money?scope-check=1',timeout=45000)
  expect(page.locator('output')).to_contain_text('Device reference',timeout=30000)
  reference=page.locator('output').inner_text().split('·')[-1].strip()
  check(bool(re.fullmatch('[A-Za-z0-9_-]{43}',reference)))
  operator('approve');button('Try opening again').click()
  expect(page.locator('#state')).to_contain_text('Synced',timeout=45000)
  stage='authenticated read';rows={};cursor=0
  while True:
   r=page.evaluate('path=>fetch(path,{cache:"no-store"}).then(async r=>({status:r.status,body:await r.json()}))','/api/today?after='+str(cursor));check(r['status']==200);data=r['body']
   for row in data['items']:rows[row['id']]=row
   cursor=data['cursor']
   if not data['more']:break
  records=list(rows.values());fin=[r for r in records if r['kind']=='finance'];loans=[r for r in fin if r['entry']['type']=='loan'];settlements=[r['entry']['payment'] for r in fin if r['entry']['type']=='settlement']
  transactions=[r for r in fin if r['entry']['type']=='transaction']+[r for r in records if r['kind']=='dodo' and r['entry']['currency']=='INR']
  month=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=5,minutes=30)).strftime('%Y-%m')
  button('Show amounts').click()
  for w,height in [(1440,900),(390,844),(320,844)]:
   page.set_viewport_size({'width':w,'height':height})
   for scope in ['All','Personal','Business']:
    stage=scope+' overview';header('Overview');touch(page.locator('.toolbar').get_by_role('button',name=scope,exact=True))
    def included(r):return scope=='All' or r['entry'].get('scope','Personal')==scope
    tx=[r for r in transactions if included(r) and r['entry']['date'].startswith(month)]
    income=[r['entry']['amount'] for r in tx if r['entry']['flow']=='Incoming'];expenses=[r['entry']['amount'] for r in tx if r['entry']['flow']=='Outgoing']
    check(page.locator('.coast .amount').inner_text()==fmt(sum(income)-sum(expenses) if tx else None))
    check(page.locator('.totals .in .amount').inner_text()==fmt(sum(income) if income else None))
    check(page.locator('.totals .out .amount').inner_text()==fmt(sum(expenses) if expenses else None))
    for section in ['Payments','Transactions','Subscriptions','Loans','Projects']:
     stage=scope+' '+section;header(section)
     check(page.locator('.toolbar [aria-pressed=true]').inner_text()==scope)
     check(page.evaluate('document.documentElement.scrollWidth-innerWidth')<=1)
     if section=='Payments':
      selected=[r for r in fin if r['entry']['type']=='payment' and included(r)]
      check(page.locator('.pending .record').count()==len([r for r in selected if r['id'] not in settlements]))
      check(page.locator('.settled .record').count()==len([r for r in selected if r['id'] in settlements]))
     if section=='Transactions':check(page.locator('.tx .record').count()==len(tx))
     if section=='Loans':check(page.locator('.loan').count()==len([r for r in loans if included(r) and r['entry'].get('name')]))
     if section=='Subscriptions':
      subs=[r for r in fin if r['entry']['type']=='subscription' and included(r)];active=[r for r in subs if r['entry']['active']=='Active']
      annual=sum(r['entry']['amount']*{'Monthly':12,'Quarterly':4,'Yearly':1}[r['entry']['cycle']] for r in active)
      check(page.locator('.recurring .record').count()==len(subs))
      check(page.locator('.recurring .split .amount').nth(0).inner_text()==fmt(math.floor(annual/12+0.5) if active else None))
      check(page.locator('.recurring .split .amount').nth(1).inner_text()==fmt(annual if active else None))
     if section=='Projects' and scope=='Personal':check(page.locator('.linked .project').count()==0)
   stage='refresh';page.reload();expect(page.locator('#state')).to_contain_text('Synced',timeout=45000);check(page.locator('.toolbar [aria-pressed=true]').inner_text()=='Business')
   print(w,'PASS live read-only filtering, actual totals, histories, refresh and overflow',flush=True)
  check(not writes)
 except Exception as error:
  print('FAIL live',w,stage,type(error).__name__,flush=True);sys.exitcode=1
 finally:
  if reference:
   operator('revoke');check(page.evaluate('fetch("/api/today",{cache:"no-store"}).then(r=>r.status)')==401)
   print('PASS temporary test browser revoked',flush=True)
  browser.close()
if getattr(sys,'exitcode',0):sys.exit(1)
