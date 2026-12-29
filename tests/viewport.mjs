// Isolated same-origin Hub frame. No deployed game or real profile is touched.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../',import.meta.url);
const roster=JSON.parse(readFileSync(new URL('index.html',root),'utf8').match(/const roster=(\[.*?\]);/s)[1]);
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
const errors=[];
try{
  const page=await browser.newPage({reducedMotion:'reduce'});
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/switch/')return route.fulfill({contentType:'text/html',body:
      '<style>*{margin:0;border:0}iframe{display:block;width:100vw;height:100dvh}</style><iframe src="/index.html?hubProfile='+((url.searchParams.get('player')==='2'?'b':'a').repeat(32))+'"></iframe>'});
    const file=new URL('.'+url.pathname,root);
    if(!file.href.startsWith(root.href))return route.abort();
    return route.fulfill({path:fileURLToPath(file)});
  });
  await page.addInitScript(ids=>{
    const key='switch-hub-save-v1:'+'a'.repeat(32)+':clockwork-nightingale:seen';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(ids));
  },roster.slice(0,6).map(b=>b.id));
  await page.goto('http://localhost/switch/');
  let game=page.frames()[1];
  await game.waitForSelector('html[data-state="ready"]');
  await page.evaluate(()=>frames[0].postMessage({type:'narbe-scan-settings-changed',settings:{autoScan:false}},location.origin));
  await game.waitForSelector('html[data-hub-scan]');
  async function fit(label){
    const result=await game.evaluate(()=>{
      const doc=document.documentElement;
      const outside=[...document.querySelectorAll('button,.entry:not([hidden]),.caption,.hint')].filter(el=>{
        const r=el.getBoundingClientRect();
        return r.height&&(r.top<0||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1);
      });
      return [doc.scrollWidth-innerWidth,doc.scrollHeight-innerHeight,scrollY,...outside.map(el=>el.id||el.className)];
    });
    assert.deepEqual(result,[0,0,0],label+': '+result);
  }
  async function choose(id){return chooseSelector('#'+id);}
  async function chooseSelector(selector){
    for(let i=0;i<8&&!await game.locator(selector+'.scanned').count();i++){
      await page.keyboard.press('Space');await page.waitForTimeout(70);
    }
    assert.equal(await game.locator(selector+'.scanned').count(),1,selector);
    await page.keyboard.press('Enter');await page.waitForTimeout(75);
  }
  await game.waitForSelector('#story.title-screen');
  await choose('free-play');
  for(const [width,height] of process.env.MEMORY_ONLY?[]:[[390,844],[360,740],[844,390],[667,375],[320,568],[768,1024],[1280,720],[1366,768]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(80);
    await fit('call');
    await choose('more');await fit('menu');
    await choose('journal-toggle');await fit('journal');
    const shown=()=>game.locator('.entry:visible').evaluateAll(cards=>cards.map(c=>c.id));
    const first=await shown(), all=[...first];
    while(all.length<roster.length){
      await choose('journal-next');await fit('next page');
      const cards=await shown();assert.ok(cards.length);all.push(...cards);
    }
    assert.deepEqual(all,roster.map(b=>'entry-'+b.id));
    await choose('journal-next');assert.deepEqual(await shown(),first);
    await choose('journal-prev');assert.ok((await shown()).includes(all.at(-1)));
    await choose('journal-filter');await fit('filtered');
    assert.equal(await game.locator('.entry[data-seen=no]:visible').count(),0);
    await choose('journal-repeat');
    assert.ok((await game.locator('html').getAttribute('data-last-repeat')).includes(roster[0].name));
    await choose('journal-filter');await choose('journal-close');
    await choose('settings-open');await fit('settings');
    assert.equal(await game.locator('#memory-mode').getAttribute('aria-pressed'),'false');
    await choose('memory-mode');await fit('memory settings');
    assert.equal(await game.locator('#memory-mode').getAttribute('aria-pressed'),'true');
    await choose('back-more');await choose('back-call');await fit('memory call');
    const clue=await game.locator('#hint-current').textContent();
    assert.ok(clue&&!clue.includes('Recall the next note'));
    await chooseSelector('.note[data-note="Rise"]');await fit('hidden clue');
    assert.match(await game.locator('#hint-current').textContent(),/Recall the next note/);
    await choose('more');await choose('repeat');
    assert.match(await game.locator('html').getAttribute('data-last-repeat'),/Memory clue:/);
    assert.ok((await game.locator('html').getAttribute('data-last-repeat')).includes(clue));
    await choose('back-call');
    assert.equal(await game.locator('#hint-current').textContent(),clue);
    await chooseSelector('.note[data-note="Hold"]');
    assert.match(await game.locator('#hint-current').textContent(),/Recall the next note/);
    await choose('clear');assert.equal(await game.locator('#hint-current').textContent(),clue);
    await choose('more');await choose('settings-open');await choose('memory-mode');
    assert.equal(await game.locator('#memory-mode').getAttribute('aria-pressed'),'false');
    await choose('back-more');
    await choose('credits-open');await fit('credits');
    await choose('credits-recordings');await fit('recordings');
    // The hub's frame opens no tabs, so a link shows its address there.
    const link=game.locator('.credit-link-btn:visible').first();
    assert.doesNotMatch(await link.textContent(),/new tab/);
    await link.click();await fit('credit address');
    assert.match(await game.locator('#credit-address').textContent(),/^Web address: [a-z0-9.-]+\.[a-z]+\//);
    await choose('credits-back');await choose('credits-back');await choose('back-call');
    console.log('PASS',width,height);
  }
  // Complete a real recall call, then reopen the fixture as the two profiles.
  await choose('more');await choose('settings-open');await choose('memory-mode');
  await choose('back-more');await choose('back-call');
  const target=roster[6];
  assert.equal(await game.locator('#hint-current').textContent(),target.hint);
  for(const note of target.notes){
    await chooseSelector('.note[data-note="'+note+'"]');
    assert.match(await game.locator('#hint-current').textContent(),/Recall the next note/);
  }
  await choose('wind');
  await game.waitForSelector('html[data-state="song"],html[data-state="landed"]',{timeout:20000});
  assert.match(await game.locator('#log').textContent(),/7 \/ 18 seen/);
  assert.ok((await game.locator('#species').textContent()).includes(target.name));
  assert.doesNotMatch(await game.locator('#hint-current').textContent(),/Recall the next note/);
  await page.reload();game=page.frames()[1];await game.waitForSelector('html[data-state="ready"]');
  assert.equal(await game.locator('#memory-mode').getAttribute('aria-pressed'),'true');
  await page.goto('http://localhost/switch/?player=2');game=page.frames()[1];await game.waitForSelector('html[data-state="ready"]');
  assert.equal(await game.locator('#memory-mode').getAttribute('aria-pressed'),'false');
  assert.match(await game.locator('#log').textContent(),/0 \/ 18 seen/);
  console.log('PASS memory challenge correct call and profile isolation');
  assert.deepEqual(errors,[]);
}finally{await browser.close();}

