"""UI-only tests. Browser storage is disposable, no database or external requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import uuid, datetime, sys, re, os

web = Path(__file__).resolve().parents[1] / 'web'
project = web.parents[1] / 'Today/projects'
url = 'https://life.test/'
widths = [(1440,900),(390,844),(320,720)]
errors = []
day = (datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=5,minutes=30)).date().isoformat()
def record(kind,**data):
    return dict(kind=kind,id=str(uuid.uuid4()),revision=1,day=day,created=1,**data)
task = record('task',title='Task fixture',urgent=True,completed=False,project='')
items = [task,record('note',body='Note fixture',type='Thoughts & ideas',project=''),
         record('block',start=540,finish=575,name='Schedule fixture')]

def serve(route):
    path=route.request.url[len(url):].split('?')[0]
    if path=='api/today':
        if route.request.method=='GET':
            route.fulfill(json=dict(items=items,cursor=3,more=False))
        else:
            route.fulfill(status=409,json=dict(error='conflict',current=[dict(task,revision=2,title='Concurrent edit')]))
        return
    if path.startswith('projects/'):file=project/(path[9:] or 'index.html')
    elif path.startswith('planner/') or path=='dodo-preview.js':file=project.parent/path
    else:file=web/(path.removeprefix('local/') or 'index.html')
    if file.is_file():route.fulfill(path=file)
    else:route.fulfill(status=404)

def run(browser,w,h):
    mobile=w<760
    page=browser.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile,service_workers='block')
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',serve)
    page.goto(url)
    def ready():
        if page.url==url:expect(page.locator('#state')).to_contain_text(re.compile('Synced|Conflicting edit'))
        page.evaluate("document.fonts.ready")
    def hit(loc):
        if mobile:loc.tap()
        else:loc.click()
    def button(text):return page.get_by_role('button',name=text,exact=True).first
    def trigger(s):
        if s.startswith('!'):return button(s[1:])
        return page.locator(s).first
    ready()
    panel=page.locator('dialog')
    close=panel.locator('.sheet-close')
    grip=panel.locator('.sheet-grip')
    def show(steps):
        first=trigger(steps[0])
        first.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        y=page.evaluate('scrollY')
        for idx,step in enumerate(steps):
            hit(panel.get_by_role("button",name=step[1:],exact=True).first if idx and step.startswith("!") else trigger(step))
            expect(panel).to_be_visible()
        box=close.bounding_box()
        assert box and box['width']>=44 and box['height']>=44 and box['y']>=0 and box['y']+box['height']<=page.viewport_size['height']+.5,box
        assert close.evaluate('e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+22,r.y+22))}')
        return y
    def gone(y=None):
        expect(panel).not_to_be_visible()
        expect(page.locator('html.sheet-open')).to_have_count(0)
        for i in range(40):
            if not page.evaluate("!!history.state?.lifeSheet"):break
            page.wait_for_timeout(10)
        assert page.evaluate("!history.state?.lifeSheet && !document.querySelector('dialog[open]')"),page.url
        if y is not None:assert page.evaluate('scrollY')==y,(y,page.evaluate('scrollY'))
        assert not errors,errors
    def outside(x,y):
        page.evaluate("window.underClicks=0;document.querySelector('main').addEventListener('click',()=>window.underClicks++,{once:true,capture:true})")
        (page.touchscreen.tap if mobile else page.mouse.click)(x,y)
        assert page.evaluate('window.underClicks')==0
    def check(name,steps):
        print(w,name,flush=True)
        before=page.url
        y=show(steps)
        hit(close)
        gone(y)
        y=show(steps)
        outside(4,4)
        gone(y)
        y=show(steps)
        close.focus()
        page.keyboard.press('Enter')
        gone(y)
        y=show(steps)
        page.keyboard.press('Escape')
        gone(y)
        if mobile:
            y=show(steps)
            hit(grip)
            gone(y)
        y=show(steps)
        page.go_back()
        gone(y)
        assert page.url==before
        show(steps)
        page.reload()
        ready()
        gone()
        page.go_back()
        gone()
        assert page.url==before
        y=show(steps)
        hit(close)
        gone(y)

    quick='.fab' if mobile else 'nav .primary'
    cases={
      'Sleep':['.card:has-text("Sleep")'],'Water':['.glasses'],'Steps':['.card:has-text("Steps")'],
      'Nutrition':['.card:has-text("Nutrition")'],'Skincare':['.card:has-text("Skincare")'],
      'Quick Add':[quick],'Tasks':['!Tasks'],'New task':[quick,'!Task'],
      'Unfinished tasks':['.notes>.row:has-text("Unfinished")'],'Edit task':['.needs button'],
      'Priority picker':['!Choose priority 1'],'Priority editor':['!Choose priority 1','!Task fixture'],
      'Day notes':['!Day notes'],'Quick note':['.paper'],'Edit note':['.journal-items button'],
      'Thoughts':['.notes>.row:has-text("Thoughts")'],'Reflection':['.notes>.row:has-text("Daily reflection")'],
      'Reflection editor':['.notes>.row:has-text("Daily reflection")','!Quick note'],
      'Schedule':['!Add block'],
    }
    for name,steps in cases.items():
        if not os.getenv('EXTRAS'):check(name,steps)
    if os.getenv('PRIMARY'):
        print(w,'primary PASS',flush=True);page.context.close();return
    for edit in [False,True]:
        page.locator('.controlbar').evaluate("e=>e.scrollIntoView({block:'center'})")
        hit(button('Full day'))
        steps=['!Inspect 09:00']+(['dialog form button'] if edit else [])
        for action in ['x','back','reload']:
            y=show(steps)
            if action=='x':hit(close)
            elif action=='back':page.go_back()
            else:page.reload();ready();y=None
            gone(y)
    print(w,'Schedule inspector and editor',flush=True)
    if mobile:
        y=show([quick])
        r=grip.bounding_box()
        c=page.context.new_cdp_session(page)
        for kind,dy in [('touchStart',0),('touchMove',50),('touchEnd',None)]:
            c.send("Input.dispatchTouchEvent",dict(type=kind,touchPoints=[] if dy is None else [dict(x=r['x']+40,y=r['y']+18+dy)]))
        gone(y)
        page.wait_for_timeout(150)
        gone(y)
    else:
        for x,y in [(2,h//2),(w-4,h//2),(w//2,h-2)]:
            pos=show([quick]);outside(x,y);gone(pos)
    page.reload();ready()
    show(['!Tasks','!New task'])
    page.locator('input[name=title]').focus()
    page.set_viewport_size(dict(width=w,height=350))
    page.wait_for_timeout(100)
    panel.locator('form').evaluate('f=>f.scrollTop=f.scrollHeight')
    assert close.bounding_box()['y']>=0
    hit(close);gone()
    page.set_viewport_size(dict(width=w,height=h))
    # Simulate another device's edit, without touching live data.
    show(['.needs button'])
    page.fill('input[name=title]','Local edit')
    hit(panel.locator('button[type=submit]'))
    gone()
    expect(page.locator('.sync-hint')).to_contain_text('Conflicting edit')
    check('Conflict review',['.sync-hint'])
    page.goto(url+'projects/')
    ready()
    check('Project details',['.base .next'])
    if not mobile:check('Project search',['!Search projects'])
    check('Project picker',['!Add entry'])
    check('Project actions',['!Add entry','!Korvio'])
    check('Project entry',['!Add entry','!Korvio','!Task'])
    page.context.close()
    print(w,'PASS',flush=True)

with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in widths:
        if not sys.argv[1:] or str(w) in sys.argv[1:]:run(b,w,h)
    b.close()
