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
 a.goto(url+'projects')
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
 expect(a.locator('#workspacePage h1')).to_have_text('Projects')
 a.screenshot(path=f'local/projects{w}.png',full_page=True)
 for i,name in enumerate(['Korvio','Zipora','SubmitFarm','CareerRadar','InkLayer','Jobs']):
  if i==0:button(a,'Open Korvio').click()
  else:a.select_option('[aria-label="Switch project"]',str(i))
  if name=='InkLayer':
   expect(a.locator('#workspacePage .ink')).to_contain_text('Undecided')
   expect(a.locator('#workspacePage')).not_to_contain_text('Linked finances')
   button(a,'Note').click();button(a,'Close').click()
  else:
   for tab in ['Tasks','Milestones','Notes','Activity','Finances']:
    button(a,tab).click()
    expect(a.locator('#workspacePage .records').first).to_be_visible()
   expect(a.get_by_role('link',name='Open Money')).to_be_visible()
   button(a,'Overview').click()
   button(a,'Add').click();button(a,'Close').click()
  assert a.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
  a.screenshot(path=f'local/project{w}-{name}.png',full_page=True)
 assert not errors
 print(w,'all project workspaces, empty states, navigation, financial links PASS')
def add(a,kind,values):
 button(a,'Add').click()
 a.locator('dialog').get_by_role('button',name=kind,exact=True).click()
 for key,value in values.items():a.locator('dialog [name="'+key+'"]').fill(value)
 save(a);settled(a)
def flow(a,b):
 settled(a)
 button(a,'Open Korvio').click()
 add(a,'Task',{'name':'Shared project task','due':today})
 add(a,'Milestone',{'name':'Shared milestone','due':today})
 add(a,'Note',{'name':'Note','body':'Shared project note'})
 for kind in ['Client','Creator','Campaign','Approval','Creator reply','Deliverable']:
  add(a,kind,{'name':kind+' fixture'})
 button(a,'Overview').click()
 expect(a.locator('.ops')).to_contain_text('Clients')
 button(a,'Tasks').click()
 a.locator('.details').filter(has_text='Shared project task').click()
 a.locator('dialog [name=urgent]').check()
 save(a);settled(a)
 nav(a,'Today')
 expect(a.locator('.needs')).to_contain_text('Shared project task')
 nav(a,'Planner');button(a,'Tasks').click();button(a,'Today').click()
 expect(a.locator('#workspacePage .panel')).to_contain_text('Shared milestone')
 nav(a,'Projects');button(a,'Open Zipora').click()
 add(a,'Feature',{'name':'Test feature','e0':'Commit reference','e1':'Local test reference','e2':'Live reference'})
 button(a,'Features').click()
 expect(a.locator('.pending')).to_have_count(3)
 a.get_by_role('button',name='Record check',exact=True).nth(1).click()
 a.select_option('dialog [name=result]','Passed')
 a.fill('dialog textarea','Ran fixture test locally')
 save(a);settled(a)
 expect(a.locator('.passed')).to_have_count(1)
 expect(a.locator('.pending')).to_have_count(2)
 a.reload();settled(a)
 expect(a.locator('.passed')).to_have_count(1)
 a.locator('.details').filter(has_text='Test feature').click()
 a.fill('dialog [name=e1]','Changed local reference')
 save(a);settled(a)
 expect(a.locator('.passed')).to_have_count(0)
 expect(a.locator('.pending')).to_have_count(3)
 for w in [390,320]:
  a.set_viewport_size({'width':w,'height':844});a.wait_for_timeout(120)
  assert a.evaluate('document.documentElement.scrollWidth-innerWidth')<=1
  a.screenshot(path=f'local/evidence{w}.png',full_page=True)
 a.set_viewport_size({'width':1440,'height':900})
 print('independent evidence and invalidation PASS')
 m=profile(b,390,'phone');settled(m)
 a.select_option('[aria-label="Switch project"]','0')
 button(m,'Open Korvio').click()
 button(m,'Tasks').click()
 expect(m.locator('.records')).to_contain_text('Shared project task')
 m.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 m.context.set_offline(True)
 add_note=lambda:None
 button(m,'Notes').click();button(m,'Note').click()
 m.fill('dialog [name=name]','Offline note')
 m.fill('dialog [name=body]','Offline project note')
 save(m)
 m.reload()
 expect(m.locator('.records')).to_contain_text('Offline project note')
 m.context.set_offline(False);settled(m)
 a.reload();settled(a);button(a,'Notes').click()
 expect(a.locator('.records')).to_contain_text('Offline project note')
 button(a,'Activity').click()
 expect(a.locator('.log').first).to_be_visible()
 nav(a,'Today')
 expect(a.locator('.journal-items')).to_contain_text('Offline project note')
 assert not errors
 print('shared tasks, milestones, notes, operations, offline replay, activity and cross-browser PASS')
def conflicts(a,b):
 settled(a);button(a,'Open Zipora').click()
 button(a,'Edit').click()
 a.fill('dialog [name=objective]','Original objective')
 save(a);settled(a)
 m=profile(b,390,'phone');settled(m);button(m,'Open Zipora').click()
 m.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 m.context.set_offline(True)
 button(m,'Edit').click();m.fill('dialog [name=objective]','Offline objective');save(m)
 button(a,'Edit').click();a.fill('dialog [name=objective]','Laptop objective');save(a);settled(a)
 m.context.set_offline(False)
 expect(m.locator('#state')).to_contain_text('Conflicting edit',timeout=12000)
 m.locator('#workspacePage #sync').click()
 expect(m.locator('dialog')).to_contain_text('Offline objective')
 expect(m.locator('dialog')).to_contain_text('Laptop objective')
 button(m,'Use other device').click();settled(m)
 expect(m.locator('.objective h3')).to_have_text('Laptop objective')
 button(a,'Notes').click()
 count=0
 def drop(route):
  nonlocal count
  request=route.request
  if request.method=='POST' and count==0 and request.post_data_json['items'][0]['kind']=='note':
   count+=1;response=route.fetch();assert response.status==201
   route.fulfill(status=503,json={'error':'simulated_lost_reply'})
  else:route.continue_()
 a.route('**/api/today',drop)
 button(a,'Note').click();a.fill('dialog [name=name]','Retry fixture');a.fill('dialog textarea','Reply lost note');save(a)
 expect(a.locator('#state')).to_contain_text('Sync failed',timeout=12000)
 a.locator('#workspacePage #sync').click();settled(a)
 expect(a.locator('.records .record')).to_have_count(1)
 a.reload();settled(a)
 expect(a.locator('.records .record')).to_have_count(1)
 button(a,'Finances').click();a.get_by_role('link',name='Open Money').click()
 expect(a.locator('#workspacePage h1').first).to_have_text('Money')
 a.go_back();expect(a.locator('.records.Finances')).to_be_visible()
 nav(a,'Today');a.locator('.journal-items button').first.click();button(a,'Open Zipora').click()
 expect(a.locator('.switch')).to_have_value('1')
 assert not errors
 print('project status conflicts, duplicate lost-reply recovery, finance navigation and shared project links PASS')

def related(a,b):
 settled(a);button(a,'Open Korvio').click()
 add(a,'Approval',{'name':'Pending approval fixture'})
 add(a,'Campaign',{'name':'Campaign deadline fixture','due':today})
 nav(a,'Today')
 expect(a.locator('.needs')).to_contain_text('Needs review · Pending approval fixture')
 expect(a.locator('.needs')).to_contain_text('Campaign deadline fixture')
 a.locator('.needs button').filter(has_text='Campaign deadline fixture').click()
 expect(a.locator('dialog [name=name]')).to_have_value('Campaign deadline fixture')
 button(a,'Close').click()
 nav(a,'Planner')
 button(a,'Deadline · Campaign deadline fixture').click()
 expect(a.locator('dialog [name=name]')).to_have_value('Campaign deadline fixture')
 button(a,'Close').click()
 a.select_option('[aria-label="Switch project"]','5')
 add(a,'Application',{'name':'Application fixture','due':today})
 a.locator('.opgrid button').filter(has_text='Applications').click()
 a.locator('.details').filter(has_text='Application fixture').click()
 a.select_option('dialog [name=state]','Interviewing');save(a);settled(a)
 expect(a.locator('.records')).to_contain_text('Interviewing')
 a.select_option('[aria-label="Switch project"]','4')
 button(a,'Note').click();a.fill('dialog [name=name]','InkLayer note');a.fill('dialog textarea','Undecided project note');save(a);settled(a)
 a.reload();settled(a)
 expect(a.locator('.ink')).to_contain_text('Undecided project note')
 assert not errors
 print('Needs You approvals, shared campaign deadlines, Jobs status and minimal InkLayer persistence PASS')

try:
 assert host.stdout.readline().strip()=='Ready'
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  w=int(sys.argv[1]);a=profile(b,w,'desktop')
  if "related" in sys.argv:related(a,b)
  elif "conflicts" in sys.argv:conflicts(a,b)
  elif len(sys.argv)>2:flow(a,b)
  else:inspect(a,w)
  b.close()
finally:
 host.terminate();host.wait(timeout=8)
