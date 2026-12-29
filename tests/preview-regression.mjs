// Exercise the actual Hub bridge, replacing only game files in an isolated browser.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const hub=process.env.HUB_URL||'https://southernadd-cmyk.github.io/switch/?preview=clockwork-nightingale';
const gamePath='/clockwork-nightingale-playtest/';
const target='[data-game="clockwork-nightingale"]';
const browserType=process.env.BROWSER==='webkit'?webkit:chromium;
const screenshots=process.env.SCREENSHOTS;
const roster=JSON.parse(readFileSync(resolve(root,'index.html'),'utf8').match(/const roster=(\[.*?\]);/s)[1]);
for(const {id} of [{id:'empty'},...roster]){
  const picture=readFileSync(resolve(root,'stills',id+'.webp'));
  assert.equal(picture.toString('ascii',8,12),'WEBP','missing or invalid still for '+id);
}
if(screenshots)mkdirSync(screenshots,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const note=n=>`[data-note="${n}"]`;
const night=[note('Trill'),note('Hold')], robin=[note('Rise'),note('Hold')];
const shot=async(page,n)=>{if(screenshots)await page.screenshot({path:resolve(screenshots,n+'.png')});};
const browser=await browserType.launch(browserType===chromium?{
  executablePath:process.env.CHROME_BIN||undefined,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
}:{});
async function session({reduced=false,noWebgl=false,auto=false,systemMotion=false}={}){
  const context=await browser.newContext({viewport:{width:390,height:700},ignoreHTTPSErrors:true,serviceWorkers:'block',reducedMotion:systemMotion?'reduce':'no-preference'});
  const errors=[], loaded=[], failed=[];
  await context.addInitScript(({reduced,noWebgl,auto,gamePath})=>{
    if(location.pathname.startsWith('/switch/')&&!sessionStorage.getItem('night-test-initialized')){
      localStorage.setItem('switch-hub-v1',JSON.stringify({autoScan:auto,reducedMotion:reduced,ttsEnabled:false,waitForSpeech:false,scanInterval:1000,nextKey:'KeyN',selectKey:'KeyS'}));
      sessionStorage.setItem('night-test-initialized','1');
    }
    if(!location.pathname.startsWith(gamePath))return;
    if(noWebgl){
      const ctx=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl|^experimental-webgl/.test(type)?null:ctx.call(this,type,...args);};
    }
    window.testStates=new Set();window.testPlayback=[];
    new MutationObserver(()=>{if(document.documentElement?.dataset.state)window.testStates.add(document.documentElement.dataset.state);}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-state']});
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){const result=start.apply(this,args);if(this.buffer?.duration>0&&this.context.state==='running')window.testPlayback.push(this.buffer.duration);return result;};
  },{reduced,noWebgl,auto,gamePath});
  await context.route('**'+gamePath+'**',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==new URL(hub).origin||!url.pathname.startsWith(gamePath))return route.continue();
    const rel=url.pathname.slice(gamePath.length)||'index.html';
    const path=resolve(root,rel);
    if(!path.startsWith(root+sep))return route.abort();
    try{
      const mime={html:'text/html; charset=utf-8',json:'application/json',webp:'image/webp',mp3:'audio/mpeg',wav:'audio/wav',flac:'audio/flac'}[rel.split('.').at(-1)]||'application/octet-stream';
      const body=readFileSync(path);loaded.push(rel);
      await route.fulfill({status:200,contentType:mime,body});
    }catch{failed.push(rel);await route.fulfill({status:404,body:'Not found in candidate'});}
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(hub,{waitUntil:'domcontentloaded'});
  return {context,page,errors,loaded,failed};
}
async function openGame(page){
  for(let i=0;i<5;i++){
    await page.locator('button[data-game]').first().waitFor({state:'visible',timeout:15000});
    if(await page.locator(target).isVisible())break;
    await page.getByRole('button',{name:'More games',exact:true}).click();
  }
  await page.locator(target).click();
  await page.getByRole('button',{name:'Play The Clockwork Nightingale',exact:true}).click();
  const frame=page.frameLocator('iframe#game');
  await frame.locator('html[data-state="ready"][data-hub-scan]').waitFor({state:'attached',timeout:15000});
  assert.match(await page.locator('iframe#game').getAttribute('src'),/hubProfile=[a-f0-9]{32}/);
  return frame;
}
async function selected(frame,sel){return frame.locator(sel+'.scanned').isVisible();}
async function controlVisible(frame){
  const scanned=frame.locator('button.scanned');assert.equal(await scanned.count(),1);assert.ok(await scanned.isVisible(),'a scanned item was not visible');
  const visible=await scanned.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;});
  assert.ok(visible,'the highlight was outside the game viewport');
}
async function press(page,key){await page.keyboard.press(key);await sleep(75);}
async function select(page,frame,sel,auto=false){
  if(auto)await frame.locator(sel+'.scanned').waitFor({state:'visible',timeout:10000});
  else for(let i=0;i<12&&!(await selected(frame,sel));i++)await press(page,'n');
  assert.ok(await selected(frame,sel),'did not reach '+sel);await controlVisible(frame);
  await press(page,'s');
}
async function waitState(frame,name,timeout=15000){await frame.locator(`html[data-state="${name}"]`).waitFor({state:'attached',timeout});}
async function stableManual(frame,sel){
  assert.ok(await selected(frame,sel),'incorrect reset highlight: '+sel);
  await sleep(2200);
  assert.ok(await selected(frame,sel),'manual highlight advanced on its own: '+sel);
  assert.match(await frame.locator('#scan').textContent(),/scanning: off/);
}
async function assertStill(frame,id){
  await frame.locator(`#still-scene[src="./stills/${id}.webp"]`).waitFor();
  await frame.locator('#still-scene').evaluate(img=>img.decode());
  assert.equal(await frame.locator('#view canvas:visible').count(),0);
  const seen=await frame.locator('html').evaluate(()=>[...window.testStates]);
  assert.ok(!seen.includes('flight')&&!seen.includes('landing'),`unexpected movement states: ${seen}`);
}
async function assertClockworkArt(frame){
  const art=frame.locator('.clockwork-portrait');
  await art.evaluate(img=>img.decode());
  assert.ok(await art.isVisible(),'the clockwork bird portrait is missing');
  assert.equal(await art.evaluate(img=>img.naturalWidth),388);
  assert.equal(await frame.locator('#wind .wind-key[aria-hidden="true"][focusable="false"]').count(),1);
  assert.equal(await frame.getByRole('button',{name:'Wind the key',exact:true}).count(),1);
}
async function assertCallCleared(frame){
  assert.deepEqual(await frame.locator('.slot-value').allTextContents(),['Empty','Empty','Empty']);
  assert.equal(await frame.locator('.slot.filled').count(),0);
  assert.ok(await frame.locator('#species').isVisible(),'clearing the call removed the bird');
}
async function call(page,frame,notes,{auto=false,still,recordings,arrivalShot,journalOnArrival=false}={}){
  for(let i=0;i<notes.length;i++){
    await select(page,frame,notes[i],auto);
    if(i===0){
      assert.equal(await frame.locator('#wind').textContent(),'Wind the key');
      assert.equal(await frame.locator('#wind').isEnabled(),false,'one note should not replay or place a call');
    }
  }
  const filled=await frame.locator('.slot.filled .slot-value').allTextContents();
  assert.equal(filled.length,notes.length);
  await select(page,frame,'#wind',auto);
  await waitState(frame,'lure');
  assert.notEqual(await frame.locator('.clockwork-portrait').evaluate(el=>getComputedStyle(el).boxShadow),'none','clockwork bird did not highlight during its call');
  if(!still){
    await waitState(frame,'flight');
    assert.deepEqual(await frame.locator('.slot.filled .slot-value').allTextContents(),filled,'notes cleared before the landing');
  }
  await waitState(frame,'song');
  await assertCallCleared(frame);
  if(journalOnArrival){
    await select(page,frame,'#more');await select(page,frame,'#journal-toggle');
  }
  if(still)await assertStill(frame,still);
  if(arrivalShot){await frame.locator('.slots').scrollIntoViewIfNeeded();await shot(page,arrivalShot);}
  await waitState(frame,'landed');
  await assertCallCleared(frame);
  assert.equal(await frame.locator('.clockwork-portrait').evaluate(el=>getComputedStyle(el).boxShadow),'none');
  await assertClockworkArt(frame);
  assert.equal(await frame.locator('#wind').textContent(),'Wind the key');
  assert.equal(await frame.locator('#wind').isEnabled(),false,'an empty call must not start another recording');
  assert.doesNotMatch(await frame.locator('#status-text').textContent(),/replay|wind again/i);
  if(journalOnArrival){
    assert.ok(await selected(frame,'#journal-filter'),'landing pulled the scan out of the journal');
    await select(page,frame,'#journal-close');await select(page,frame,'#back-call');
  }
  if(arrivalShot)await shot(page,arrivalShot+'-ready');
  if(recordings)assert.equal(await frame.locator('html').evaluate(()=>window.testPlayback.length),recordings,'field recording did not start');
}
async function journal(page,frame,auto=false){
  await select(page,frame,'#more',auto);
  await select(page,frame,'#journal-toggle',auto);
  assert.ok(await selected(frame,'#journal-filter'));
  await controlVisible(frame);
  if(!auto){
    const selection=['#journal-close'];
    if(await frame.locator('#journal-next').isVisible())selection.push('#journal-next','#journal-prev');
    selection.push('#journal-repeat','#journal-filter');
    for(const sel of selection){
      await press(page,'n');assert.ok(await selected(frame,sel));await controlVisible(frame);
    }
  }
  await select(page,frame,'#journal-filter',auto);
  assert.equal(await frame.locator('#journal-filter').getAttribute('aria-pressed'),'true');
  await select(page,frame,'#journal-close',auto);
  assert.equal(await frame.locator('#journal-panel').isVisible(),false);
  if(!auto)assert.ok(await selected(frame,'#journal-toggle'));
}
async function exit(page,frame,auto=false){
  if(!(await frame.locator('#exit-hub').isVisible()))await select(page,frame,'#more',auto);
  await select(page,frame,'#exit-hub',auto);
  await page.locator(target+'.scanned, '+target+'.scanning').waitFor({state:'visible',timeout:7500}).catch(async()=>{
    const card=page.locator(target);await card.waitFor({state:'visible'});assert.match(await card.getAttribute('class'),/scan|focus|active/);
  });
}
function valid({errors,failed}){assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);}
try{
  const a=await session({reduced:true});let {page}=a;let frame=await openGame(page);
  await assertStill(frame,'empty');
  await assertClockworkArt(frame);
  if(screenshots){
    await frame.locator('.controls-head').evaluate(el=>el.scrollIntoView({block:'start'}));
    await shot(page,'nightingale-clockwork-bird-ready');
  }
  assert.match(await frame.locator('#scanhelp').textContent(),/next switch.*select switch/);
  assert.doesNotMatch(await frame.locator('#scanhelp').textContent(),/\b(?:Space|Enter|Tab|wait)\b/i);
  await select(page,frame,note('Rise'));await select(page,frame,'#clear');
  await stableManual(frame,note('Rise'));await shot(page,'nightingale-manual-clear');
  await select(page,frame,note('Rise'));await select(page,frame,note('Rise'));await select(page,frame,note('Rise'));await select(page,frame,'#wind');
  await waitState(frame,'miss');await stableManual(frame,note('Rise'));
  await select(page,frame,'#more');await select(page,frame,'#settings-open');await select(page,frame,'#memory-mode');await select(page,frame,'#back-more');await select(page,frame,'#back-call');
  const clue=await frame.locator('#hint-current').textContent();
  await select(page,frame,note('Trill'));assert.match(await frame.locator('#hint-current').textContent(),/Recall the next note/);
  await select(page,frame,'#more');await select(page,frame,'#repeat');
  assert.ok((await frame.locator('html').getAttribute('data-last-repeat')).includes(clue));
  await select(page,frame,'#back-call');assert.equal(await frame.locator('#hint-current').textContent(),clue);
  await select(page,frame,'#clear');assert.equal(await frame.locator('#hint-current').textContent(),clue);
  await call(page,frame,night,{still:'nightingale',recordings:1,arrivalShot:'nightingale-next-call-ready'});
  await stableManual(frame,note('Rise'));
  // A new call should work while the previous bird is still perched.
  assert.match(await frame.locator('#species').textContent(),/Common nightingale/);
  await call(page,frame,robin,{still:'robin',recordings:2,journalOnArrival:true});
  assert.match(await frame.locator('#log').textContent(),/2 \/ 18 seen · 18 callable/);
  const jay=await frame.locator('#entry-jay .entry-clue').textContent();assert.doesNotMatch(jay,/Locked/);
  assert.equal(await frame.locator('#clear').textContent(),'Clear bird');
  await select(page,frame,'#clear');
  await assertStill(frame,'empty');
  await select(page,frame,'#more');await select(page,frame,'#journal-toggle');
  await press(page,'n');assert.ok(await selected(frame,'#journal-close'));await shot(page,'nightingale-visible-journal-close');
  await select(page,frame,'#journal-close');
  await select(page,frame,'#journal-toggle');await select(page,frame,'#journal-close');
  await exit(page,frame);await page.reload({waitUntil:'domcontentloaded'});
  frame=await openGame(page);assert.match(await frame.locator('#log').textContent(),/2 \/ 18 seen/);
  assert.equal(await frame.locator('#memory-mode').getAttribute('aria-pressed'),'true');
  await exit(page,frame);await page.getByRole('button',{name:'Select profile',exact:true}).click();
  await page.getByRole('button',{name:/^Player 2\b/}).click();
  await page.getByRole('button',{name:'Back to games',exact:true}).click();
  frame=await openGame(page);assert.match(await frame.locator('#log').textContent(),/0 \/ 18 seen/);
  assert.equal(await frame.locator('#memory-mode').getAttribute('aria-pressed'),'false');
  assert.ok(!a.loaded.some(path=>path.endsWith('.glb')),'reduced motion loaded a 3D asset');valid(a);await a.context.close();
  console.log('PASS Hub reduced motion: manual clear/miss/landed, journal, real recordings, new calls, unlock, saves and isolation');

  const b=await session({noWebgl:true,auto:true});page=b.page;frame=await openGame(page);
  await assertStill(frame,'empty');assert.match(await frame.locator('#scan').textContent(),/scanning: on/);
  await call(page,frame,night,{auto:true,still:'nightingale',recordings:1});
  await call(page,frame,robin,{auto:true,still:'robin',recordings:2});
  await frame.locator('#view').scrollIntoViewIfNeeded();await shot(page,'nightingale-no-webgl-robin');
  const jayNotes=roster.find(bird=>bird.id==='jay').notes.map(note);
  await call(page,frame,jayNotes,{auto:true,still:'jay',recordings:3});
  assert.match(await frame.locator('#log').textContent(),/3 \/ 18 seen/);
  await journal(page,frame,true);await exit(page,frame,true);
  assert.ok(!b.loaded.some(path=>path.endsWith('.glb')),'fallback loaded a 3D asset');valid(b);await b.context.close();
  console.log('PASS no WebGL: one-switch play, three real recordings including unlocked pack, filter/close and exit');

  const c=await session();page=c.page;frame=await openGame(page);
  await frame.locator('#view canvas').waitFor();
  await call(page,frame,night,{recordings:1});
  const seen=await frame.locator('html').evaluate(()=>[...window.testStates]);assert.ok(seen.includes('flight')&&seen.includes('landing'));
  await journal(page,frame);await exit(page,frame);valid(c);await c.context.close();
  console.log('PASS ordinary motion: manual 3D flight, notes cleared at landing, recording and journal');

  const d=await session({systemMotion:true});page=d.page;frame=await openGame(page);
  await assertStill(frame,'empty');valid(d);await d.context.close();
  console.log('PASS operating-system reduced motion');
}finally{await browser.close();}
