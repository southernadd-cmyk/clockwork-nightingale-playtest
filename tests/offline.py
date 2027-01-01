"""Verify the exact published root archive through the scoped worker and a
same-origin Hub protocol fixture. The actual Hub UI is acceptance-tested
separately. Browser switch events, not physical hardware or audible testing."""
import hashlib, json, os, mimetypes, subprocess, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright

ROOT=Path.cwd()
GAME='clockwork-nightingale-playtest'
MANIFEST=json.loads((ROOT/'offline-manifest.json').read_text())
SHA=lambda b:hashlib.sha256(b).hexdigest()
assert MANIFEST['version']==SHA(json.dumps(MANIFEST['files'],separators=(',',':')).encode())
assert MANIFEST['totalBytes']==sum(f['bytes'] for f in MANIFEST['files'])
paths={f['path'] for f in MANIFEST['files']}
assert {'nightingale-lite-v2.glb','nightingale-quick.v1.glb','nightingale-song.flac','nightingale-song.wav','cover.webp','CREDITS.txt'}<=paths
assert not {'nightingale.glb','cover.png'}&paths
for f in MANIFEST['files']:
    data=(ROOT/f['path']).read_bytes()
    assert len(data)==f['bytes'] and SHA(data)==f['sha256'],f['path']
solution=json.loads(subprocess.check_output(['node','-e',"""const D=require('./story.js');console.log(JSON.stringify(Object.entries(D.solve(D.puzzles[0])[0]).map(([id,o])=>[id,D.birds[id].name,o])))"""],cwd=ROOT,text=True))
profile='a'*32
key='switch-hub-save-v1:'+profile+':clockwork-nightingale:seen:story-v3'
hits=[]
FIXTURE='''<!doctype html><html><body style="margin:0">
<script>
const auto=JSON.parse(localStorage.getItem('test-auto')||'false');
localStorage.setItem('narbe-scan-settings',JSON.stringify({autoScan:auto,scanInterval:1000,parking:'off',spaceBrake:false,waitForSpeech:true,inputSensitivity:50}));
localStorage.setItem('narbe-voice-settings',JSON.stringify({ttsEnabled:true,voiceName:'Remote test'}));
window.SwitchHubSpeech={speak(){window.badHubSpeech=true;return false;}};
window.launch=(version,profile,offline=true)=>{
  const f=document.createElement('iframe');f.id='game';f.style='width:100vw;height:95vh;border:0';f.src='/clockwork-nightingale-playtest/index.html?hubProfile='+profile+(offline?'&hubOffline=1&hubOfflineVersion='+version:'');document.body.append(f)
};
addEventListener('message',e=>{const f=document.querySelector('#game');if(e.origin!==location.origin||e.source!==f?.contentWindow)return;
const reply=(type,settings)=>f.contentWindow.postMessage({type,settings},location.origin);
switch(e.data?.type){
case 'narbe-scan-settings-request':reply('narbe-scan-settings-changed',JSON.parse(localStorage.getItem('narbe-scan-settings')));break;
case 'narbe-voice-settings-request':reply('narbe-voice-settings-changed',JSON.parse(localStorage.getItem('narbe-voice-settings')));break;
case 'switch-hub-display-settings-request':reply('switch-hub-display-settings-changed',{reducedMotion:auto});break;
}
if(e.data?.action==='closeApp')f.remove()
});
</script></body></html>'''
SHELL='''self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open('test-dawn-shell');await c.add('/switch/');await self.skipWaiting()})()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(caches.match('/switch/'))})'''
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        p=urlparse(self.path).path
        def send(data,kind,status=200):
            self.send_response(status);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
        if p=='/switch/':return send(FIXTURE.encode(),'text/html')
        if p=='/switch/worker.js':return send(SHELL.encode(),'text/javascript')
        if not p.startswith('/'+GAME+'/'):return send(b'Not found','text/plain',404)
        if not p.endswith('/offline-worker.js'):hits.append(p)
        file=(ROOT/unquote(p[len(GAME)+2:] or 'index.html')).resolve()
        if ROOT not in file.parents or not file.is_file():return send(b'Not found','text/plain',404)
        return send(file.read_bytes(),mimetypes.guess_type(file.name)[0] or 'application/octet-stream')
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)

INSTALL='''async()=>{
 const root='/clockwork-nightingale-playtest/', m=await(await fetch(root+'offline-manifest.json')).json();
 const reg=await navigator.serviceWorker.register(root+'offline-worker.js',{scope:root});
 await new Promise((resolve,reject)=>{const check=()=>reg.active?.state==='activated'?resolve():setTimeout(check,50);check();setTimeout(()=>reject(Error('worker activation timed out')),10000)});
 await navigator.serviceWorker.register('/switch/worker.js',{scope:'/switch/'});
 const cacheName='switch-hub-offline-v1:'+m.gameId+':'+m.version,cache=await caches.open(cacheName);
 for(const f of m.files){const url=new URL(root+f.path,location.origin),r=await fetch(url),b=await r.clone().arrayBuffer(),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(!r.ok||h!==f.sha256||b.byteLength!==f.bytes)throw Error('bad asset '+f.path);await cache.put(url,r)}
 await(await caches.open('switch-hub-offline-meta-v1')).put(root+'offline-installed.json',new Response(JSON.stringify({...m,cacheName,game:{id:m.gameId}})));
 await navigator.serviceWorker.ready;return cacheName;
}'''
INIT='''()=>{
 if(location.pathname==='/switch/')localStorage.setItem('test-auto',JSON.stringify(AUTO));
 if(location.pathname.startsWith('/clockwork-nightingale-playtest/')){
 const remote={name:'Remote test',lang:'en-GB',localService:false},local={name:'Local test',lang:'en-GB',localService:true};window.calls=[];window.recordings=[];
 Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}}});
 Object.defineProperty(speechSynthesis,'getVoices',{value:()=>AUTO?[remote]:[remote,local]});
 Object.defineProperty(speechSynthesis,'speak',{value:u=>{window.calls.push({text:u.text,local:u.voice?.localService});setTimeout(()=>u.onend?.(),5)}});
 Object.defineProperty(speechSynthesis,'cancel',{value:()=>{}});
 const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){window.recordings.push(this.buffer?.duration||0);return start.apply(this,a)};
 }
}'''
try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    for auto in [False,True]:
        ctx=browser.new_context(viewport={'width':390,'height':844} if auto else {'width':1366,'height':768},reduced_motion='reduce' if auto else 'no-preference')
        ctx.add_init_script('('+INIT.replace('AUTO','true' if auto else 'false')+')()')
        page=ctx.new_page();page.goto(origin+'/switch/')
        cache=page.evaluate(INSTALL);count=len(hits)
        ctx.set_offline(True);page.close();page=ctx.new_page();page.goto(origin+'/switch/')
        def launch(version=MANIFEST['version']):
            page.evaluate('([version,profile])=>window.launch(version,profile)',[version,profile])
            return page.frame_locator('#game')
        game=launch();game.locator('#story.title-screen').wait_for(timeout=45000)
        fr=next(f for f in page.frames if '/'+GAME+'/' in f.url)
        assert fr.evaluate('navigator.serviceWorker.controller.scriptURL')==origin+'/'+GAME+'/offline-worker.js'
        assert fr.evaluate('navigator.onLine') is False
        assert page.evaluate('(k)=>localStorage.getItem(k)',key) is None
        assert ('Offline speech unavailable' if auto else 'Offline device voice') in game.locator('#story .line').inner_text()
        game.locator('#story').click(position={'x':5,'y':5})
        def choose(label):
            for _ in range(180):
                current=game.locator('#story .scanned')
                if current.count() and (current.get_attribute('data-note') or current.inner_text()).strip().startswith(label):
                    page.keyboard.press('Enter');page.wait_for_timeout(160);return
                if not auto:page.keyboard.press('Space')
                page.wait_for_timeout(100 if not auto else 140)
            raise AssertionError('Cannot select '+label+' in '+game.locator('#story').inner_text())
        choose('Start Story');choose(solution[0][1]);choose('Beat '+str(solution[0][2]+1))
        draft=page.evaluate('(k)=>localStorage.getItem(k)',key);assert json.loads(draft)['drafts']['0']['at']=={solution[0][0]:solution[0][2]}
        choose('Menu');choose('Main menu');choose('Exit to Hub');page.locator('#game').wait_for(state='detached')
        assert page.evaluate('(k)=>localStorage.getItem(k)',key)==draft
        page.close();page=ctx.new_page();page.goto(origin+'/switch/');game=launch();game.locator('#story.title-screen').wait_for()
        fr=next(f for f in page.frames if '/'+GAME+'/' in f.url);assert page.evaluate('(k)=>localStorage.getItem(k)',key)==draft
        game.locator('#story').click(position={'x':5,'y':5});choose('Continue Story')
        for _,name,o in solution[1:]:choose(name);choose('Beat '+str(o+1))
        game.get_by_role('button',name='Next chorus').wait_for(timeout=45000)
        saved=json.loads(page.evaluate('(k)=>localStorage.getItem(k)',key))
        assert saved['solved'][0] and saved['archive']['0']=={b:o for b,_,o in solution}
        assert fr.evaluate('window.recordings.some(n=>n>0)')
        calls=fr.evaluate('window.calls');assert not calls if auto else calls and all(v.get('local') is True for v in calls)
        assert not page.evaluate('window.badHubSpeech===true')
        assert page.evaluate("JSON.parse(localStorage.getItem('narbe-voice-settings')).voiceName")=='Remote test'
        assert fr.evaluate("async()=> (await fetch('nightingale-lite-v2.glb')).status")==200
        assert fr.evaluate("async()=> (await fetch('nightingale.glb')).status")==503
        page.evaluate('async name=>await(await caches.open(name)).delete("/clockwork-nightingale-playtest/art/scenes/glass-5.webp")',cache)
        assert fr.evaluate("async()=> (await fetch('art/scenes/glass-5.webp')).status")==503
        choose('Next chorus');choose('Menu');choose('Main menu');choose('Exit to Hub');page.locator('#game').wait_for(state='detached')
        game=launch('f'*64);game.get_by_text('The downloaded game is incomplete',exact=False).wait_for()
        assert len(hits)==count,hits[count:]
        ctx.set_offline(False)
        online=ctx.new_page();online.goto(origin+'/'+GAME+'/');online.locator('#story.title-screen').wait_for()
        assert len(hits)>count
        print('PASS', 'one switch no local voice' if auto else 'two switch local voice', 'first story puzzle, draft/archive, cold resume, real decoded audio, missing/stale rejected, no runtime HTTP, ordinary online play')
        ctx.close()
    browser.close()
finally:
 server.shutdown()
