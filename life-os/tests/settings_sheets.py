"""Settings design review only. No external network or account data."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[2]/'Today'
url='https://preview.test/'
def route(r):
    path=r.request.url.removeprefix(url)
    file=root/(path if not path.endswith('/') else path+'index.html')
    if file.is_file(): r.fulfill(path=file)
    else: r.abort()

with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(1440,900),(390,844),(320,720)]:
        a=b.new_page(viewport={'width':w,'height':h},is_mobile=w<760,has_touch=w<760,service_workers='block')
        a.route('**/*',route)
        errors=[]
        a.on('pageerror',lambda e:errors.append(str(e)))
        a.goto(url+'settings/')
        d=a.locator('dialog')
        close=d.locator('.sheet-close')
        cases=['chooseSection()','scenarios()',*[f'configure({i})' for i in range(5)],
               'keyInfo(0)','keyInfo(1)','historyInfo()','water()','security()','sessions()',
               'exportInfo()','pins()','pin(0)','guide(0)','guide(1)',"toggle('access')",
               'draft.read0=true;save()']
        for case in cases:
            a.evaluate(case)
            expect(d).to_be_visible()
            d.locator('.inside').evaluate("e=>e.scrollTop=e.scrollHeight")
            assert close.evaluate("e=>{let r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+22,r.y+22))}"),(w,case)
            (close.click if w==1440 else close.tap)()
            expect(d).not_to_be_visible()
            a.evaluate(case)
            expect(d).to_be_visible()
            a.go_back()
            expect(d).not_to_be_visible()
            a.evaluate(case)
            a.reload()
            expect(d).not_to_be_visible()
            assert not errors,errors
        print(w,len(cases),'settings preview cases passed',flush=True)
        a.context.close()
    b.close()
