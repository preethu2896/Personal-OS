"""All selected source motions through the real WebGL renderer, isolated/local."""
from playwright.sync_api import sync_playwright,expect
import subprocess,json,time
host=subprocess.Popen(['node','tests/browser-host.ts','--devices'],stdout=subprocess.PIPE,text=True)
base='http://localhost:4567/'
try:
 assert host.stdout.readline().strip()=='Ready'
 subprocess.run(['node_modules/.bin/esbuild','exercise-player/index.ts','--bundle','--format=esm','--minify','--outfile=/tmp/life-exercise-test-player.js'],check=True,capture_output=True)
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':390,'height':844});c.add_cookies([dict(name='__Host-life',value='desktop',url='https://localhost/',secure=True,httpOnly=True,sameSite='Strict')]);a=c.new_page();a.set_default_timeout(30000);a.route('**/__isolated-player.js',lambda r:r.fulfill(path='/tmp/life-exercise-test-player.js',content_type='application/javascript'));a.goto(base+'health');expect(a.locator('#state')).to_contain_text('Synced',timeout=30000)
  a.evaluate('''async()=>{const {ExercisePlayer}=await import('/__isolated-player.js');const canvas=document.createElement('canvas');canvas.style='position:fixed;top:10px;left:10px;width:360px;height:400px;z-index:10000';document.body.append(canvas);window.draws=0;window.demoPlayer=new ExercisePlayer(canvas,{data:'/demos/talktofit-af19398',onFrame:()=>window.draws++});window.demoRefs=Object.values((await import('/exercise-demo-map.js')).exerciseDemos)}''')
  count=a.evaluate('window.demoRefs.length');checks=[];start=time.monotonic()
  for i in range(count):
   result=a.evaluate('''async i=>{const d=window.demoRefs[i],p=window.demoPlayer;await p.load(d.id,'male',d.muscles.map(m=>m.share));p.pause();p.seek(Math.floor(p.frames/3));await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return {id:d.id,frames:p.frames,error:p.renderer.getContext().getError(),triangles:p.renderer.info.render.triangles}}''',i);assert result['error']==0 and result['frames']>1 and result['triangles']>0,result;checks.append(result)
   if (i+1)%20==0:print(i+1,'rendered',flush=True)
  rendered=time.monotonic()-start
  # Animation updates, not physical-device presentation FPS.
  fps=a.evaluate('''async()=>{const p=window.demoPlayer;await p.load('barbell-bench-press','male',[1,.4,.4]);const start=performance.now(),before=window.draws;p.play();await new Promise(r=>setTimeout(r,3000));p.pause();return {updates:window.draws-before,elapsedMs:performance.now()-start,heap:performance.memory?.usedJSHeapSize??null}}''');fps['updatesPerSecond']=fps['updates']*1000/fps['elapsedMs'];a.evaluate('window.demoPlayer.dispose()')
  report={'renderer':'Chromium SwiftShader (software), not physical GPU verification','count':count,'elapsedSeconds':rendered,'animations':checks,'sample':fps};open('local/exercise-render-all.json','w').write(json.dumps(report,indent=2));print('PASS',count,'actual WebGL motions; sample updates/sec',round(fps['updatesPerSecond'],1),flush=True);b.close()
finally:host.terminate();host.wait(timeout=10)
