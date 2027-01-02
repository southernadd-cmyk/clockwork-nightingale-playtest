"""Story checks. Run from the repository root with Playwright Chromium.

python tests/story.py layout 320x568   every chorus, right and wrong, at one size
python tests/story.py switches         one and two switches inside a Hub frame
python tests/story.py birds            the live 3D flock and nightingale
python tests/story.py sound            every recording plays at the same loudness
"""
import json, os, re, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path.cwd()
SONGS = json.loads(subprocess.check_output(['node', '-e', """
const {puzzles,birds,solve,spots}=require('./story.js');
console.log(JSON.stringify(puzzles.map(p=>{
  const right=solve(p)[0], order=Object.keys(right);
  // A first move that spoils the puzzle, to check the hint and moving a bird.
  let wrong=null;
  for(const b of p.birds)for(const o of spots(p,{},b))if(!wrong&&!solve(p,{[b]:o}).length)wrong=[birds[b].name,o+1];
  return {birds:p.birds.length,wrong,right:order.map(b=>[birds[b].name,right[b]+1])};
})))"""], cwd=ROOT, text=True, encoding='utf8'))

EXPERTS = json.loads(subprocess.check_output(['node', '-e', """
const {experts,birds,solve,spots}=require('./story.js');
console.log(JSON.stringify(experts.map(p=>{
 const right=solve(p)[0];let wrong=null;
 for(const b of p.birds)for(const o of spots(p,{},b))if(!wrong&&!solve(p,{[b]:o}).length)wrong=[birds[b].name,o+1];
 return {name:p.name,wrong,right:Object.entries(right).map(([b,o])=>[birds[b].name,o+1])};
})))"""], cwd=ROOT, text=True, encoding='utf8'))

CHECK = """()=>{
  const d=document.querySelector('#story'),bad=[];
  const box=e=>e.getBoundingClientRect(),seen=e=>box(e).height&&getComputedStyle(e).visibility==='visible';
  const parts=[...d.querySelectorAll('button:not(.spot),h2,header,.line,.sky,.score,.beat,.ask')].filter(seen);
  for(const e of parts){const r=box(e);
    if(r.bottom>innerHeight+1||r.top<-1||!e.matches('.sky')&&(r.right>innerWidth+1||r.left<-1))bad.push('clipped '+(e.textContent||e.className||e.src));}
  const solid=parts.filter(e=>!e.closest('button')||e.matches('button')).filter(e=>!e.matches('.beat')&&e.textContent+e.className);
  for(const [i,a] of solid.entries())for(const b of solid.slice(i+1)){
    const p=box(a),q=box(b);
    if(Math.min(p.bottom,q.bottom)>Math.max(p.top,q.top)+2&&Math.min(p.right,q.right)>Math.max(p.left,q.left)+2)
      bad.push('overlap '+(a.textContent||a.className)+' / '+(b.textContent||b.className));}
  for(const e of d.querySelectorAll('.spot'))if(box(e).width<24)bad.push('small beat '+box(e).width);
  // The score rail labels must reflect the actual occupied beats, not a decorative meter.
  const score=d.querySelector('.score'), beats=[...score.querySelectorAll('.beat')];
  if(beats.length&&seen(score)){
    if(score.dataset.progress!==beats.filter(b=>b.classList.contains('full')).length+' / '+beats.length+' beats filled')bad.push('score progress disagrees with board');
    for(const [i,beat] of beats.entries()){
      if(beat.dataset.number!==String(i+1))bad.push('wrong beat label');
      if(beat.classList.contains('fixed')&&(!beat.title.includes('woodpigeon')&&!beat.title.includes('Woodpigeon')||!beat.title.includes('(fixed)')))bad.push('fixed beat not labelled');
    }
  }
  // Every beat of a preview has to sit exactly on a silent beat.
  const silent=[...d.querySelectorAll('.beat:not(.full)')].map(box);
  for(const spot of d.querySelectorAll('.spot')){
    const lit=spot.classList.contains('scanned');spot.classList.add('scanned');
    for(const g of spot.querySelectorAll('.ghost')){const r=box(g);
      if(!r.width||!silent.some(c=>Math.abs(c.left-r.left)<2&&Math.abs(c.top-r.top)<2))bad.push('preview off the beat, '+spot.dataset.note);}
    spot.classList.toggle('scanned',lit);
  }
  return bad;
}"""


def serve(page, host):
    def route(r):
        name = r.request.url.removeprefix(host).split('?')[0]
        if name == 'switch/':
            r.fulfill(content_type='text/html', body='<style>*{margin:0;border:0}</style><iframe width="1100" height="680" src="/index.html?hubProfile=' + 'a' * 32 + '"></iframe>')
        elif (ROOT / name).is_file():
            r.fulfill(path=ROOT / name)
        else:
            r.abort()
    page.route('**/*', route)


# Plays every chorus inside the page, with the pauses shortened.
WALK = """async songs=>{
  const check=%s, d=document.querySelector('#story'), bad=new Set();
  const look=where=>{for(const x of check())bad.add(where+': '+x);};
  const line=()=>d.querySelector('.line').textContent;
  const stronger=where=>{
    const before=JSON.stringify(localStorage),board=d.querySelector('.score').getAttribute('aria-label'),choices=d.querySelectorAll('button').length;
    need(d.querySelector('button.utility.scanned')?.textContent==='Stronger hint'||[...d.querySelectorAll('button')].some(b=>b.textContent==='Stronger hint'),'No optional stronger hint');
    press('Stronger hint');look(where+' reasoning');
    need(JSON.stringify(localStorage)===before,'Hint changed saves');
    need(d.querySelector('.score').getAttribute('aria-label')===board,'Hint changed score');
    need(d.querySelectorAll('button').length===choices,'Hint changed routine scan stops');
    need(line().includes('complete chorus')||line().includes('No chorus can finish'),'Wrong stronger hint text');
  };
  const press=label=>{
    const b=[...d.querySelectorAll('button')].find(b=>(b.dataset.note||b.textContent).startsWith(label));
    if(!b)throw Error('No '+label+' in '+d.innerText);b.click();
  };
  const beat=n=>{const b=d.querySelector('.spot[data-note="Beat '+n+'"]');if(!b)throw Error('No beat '+n+' in '+d.innerText);b.click();};
  const settle=async()=>{
    for(let i=0;d.querySelector('.listening');i++){
      if(i>2000)throw Error('The birds never finished singing');
      await new Promise(r=>setTimeout(r,200));
    }
  };
  const need=(ok,why)=>{if(!ok)throw Error(why+': '+d.innerText);};
  look('title');press('Settings');look('settings');
  press('Recording credits');for(let i=0;i<4;i++){look('credits '+i);press('More credits');}
  look('credits end');need(line().includes('CREDITS.txt'),'No credits link');press('Main menu');
  need(!/free play/i.test(d.innerText),'Free play is back');press('Start Story');
  for(const [i,song] of songs.entries()){
    const n=i+1;look(n+' start');
    need(d.querySelector('header').textContent.startsWith('Chorus '+n+' of 24'),'Wrong chorus');
    need(d.querySelectorAll('button.bird').length===song.birds,'Wrong birds');
    need(!/silen|stay quiet/i.test(d.innerText),'An empty beat must not sound like the aim');
    if(n>19)need(line().endsWith('comes beat 1.'),'No reminder that songs go round');
    if(n===23){ // a full-looking branch with the wrong bird left out
      const placed=[['Dunnock',1],['Song thrush',10],['Blue tit',4],['Jay',8]];
      for(const [bird,at] of placed){press(bird);beat(at);}
      look('23 stuck');need(line()==='1 empty beat still to fill, but the starling does not fit. The bird you do not need is already singing.','Bad message');
      for(const [bird] of placed){press(bird);press('Send it away');}
    }
    if(song.wrong){
      const [bird,at]=song.wrong;press(bird);look(n+' placing');beat(at);
      press('Hint');look(n+' hint');need(line()==='The '+bird.toLowerCase()+' cannot stay where it is. Something else needs that room.','Bad hint');stronger(n+' wrong');
      press(bird);press('Send it away');
      need(![...d.querySelectorAll('button.out')].length,'The bird did not leave');
    }
    for(const [bird,at] of song.right){
      press('Hint');look(n+' hint');need(line().startsWith('Look at beat'),'Bad hint');stronger(n+' '+bird);
      press(bird);look(n+' placing '+bird);need(n<19||line().endsWith('carries on from beat 1.'),'The loop is not explained');beat(at);look(n+' '+bird);
    }
    need(line()==='Every beat is filled.','Not solved');
    await settle();look(n+' solved');
    if(n===24)break;
    if(n%%6===0){press('Read the clockmaker');look(n+' note');press('Go on');}
    else press('Next chorus');
  }
  press('Listen at the window');
  need(d.querySelector('h2').textContent==='It listens','No ending');look('ending');
  press('Choose a chorus');look('shelf');
  press('Chorus 24');look('saved review');
  const key=Object.keys(localStorage).find(k=>k.endsWith(':story-v3')),saved=localStorage.getItem(key);
  need(d.querySelectorAll('.beat.full').length===d.querySelectorAll('.beat').length,'Saved score is not complete');
  press('Listen to saved chorus');look('saved listening');await settle();look('saved review after playback');
  need(localStorage.getItem(key)===saved,'Replay changed the story save');
  press('Solve again');press('Menu');look('pause');
  return [...bad];
}""" % CHECK


EXPERT_WALK = """async songs=>{
 const check=%s,d=document.querySelector('#story'),bad=[];
 const look=where=>{for(const x of check())bad.push(where+': '+x);};
 const press=label=>{const b=[...d.querySelectorAll('button')].find(b=>(b.dataset.note||b.textContent).startsWith(label));if(!b)throw Error('No '+label+' in '+d.innerText);b.click();};
 const beat=n=>{const b=d.querySelector('.spot[data-note="Beat '+n+'"]');if(!b)throw Error('No beat '+n);b.click();};
 const need=(ok,why)=>{if(!ok)throw Error(why);};
 const key=Object.keys(localStorage).find(k=>k.endsWith(':story-v3')),before=localStorage.getItem(key);
 press('Expert choruses');look('expert menu');
 for(const [i,song] of songs.entries()){
  press(song.name);look(song.name+' start');
  need(d.querySelector('header').textContent.startsWith('Expert '+(i+1)+' of 4'),'Wrong expert');
  need(d.querySelectorAll('.beat').length===18,'Wrong score');
  const [bird,at]=song.wrong;press(bird);beat(at);press('Hint');look(song.name+' wrong hint');
  need(d.querySelector('.line').textContent.includes('cannot stay where it is'),'Bad expert hint');
  const draft=JSON.stringify(localStorage);press('Stronger hint');look(song.name+' wrong reasoning');need(JSON.stringify(localStorage)===draft,'Hint changed expert draft');
  press(bird);press('Send it away');
  for(const [bird,at] of song.right){const before=JSON.stringify(localStorage),rail=d.querySelector('.score').getAttribute('aria-label'),stops=d.querySelectorAll('button').length;press('Hint');press('Stronger hint');look(song.name+' reasoning '+bird);need(JSON.stringify(localStorage)===before&&d.querySelector('.score').getAttribute('aria-label')===rail&&d.querySelectorAll('button').length===stops,'Hint changed expert progress or stops');press(bird);look(song.name+' '+bird);beat(at);}
  const save=JSON.parse(localStorage.getItem(key+':expert-v1'));
  need(save.solved[i]===true,'Expert not saved before performance');
  for(let t=0;d.querySelector('.listening');t++){if(t>1000)throw Error('Performance stuck');await new Promise(r=>setTimeout(r,200));}
  look(song.name+' win');need(d.querySelector('.line').textContent.includes('Expert chorus complete'),'No expert result');
  press('Expert choruses');look(song.name+' shelf');
 }
 need(d.querySelector('header').textContent==='4 of 4 expert choruses sung','Wrong expert tally');
 need(localStorage.getItem(key)===before,'Expert play changed completed story save');
 const saved=localStorage.getItem(key+':expert-v1');
 press(songs[0].name);look('saved expert review');
 press('Listen to saved chorus');look('saved expert listening');
 press('Stop listening');look('saved expert stopped');
 need(localStorage.getItem(key+':expert-v1')===saved,'Replay changed the expert save');
 press('Back');press('Main menu');look('title after expert');need(d.querySelector('.line').textContent.includes('24 of 24'),'Story tally changed');
 return bad;
}""" % CHECK


def layout(browser, size):
    width, height = map(int, size.split('x'))
    page = browser.new_page(viewport=dict(width=width, height=height), reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    serve(page, 'https://garden.test/')
    page.add_init_script('{const later=setTimeout;window.setTimeout=(f,ms,...a)=>later(f,ms/100,...a);}')
    page.goto('https://garden.test/index.html')
    page.locator('#story.title-screen').wait_for()
    bad = page.evaluate(WALK, SONGS)
    page.reload()
    assert '24 of 24' in page.locator('#story .line').inner_text()
    bad += page.evaluate(EXPERT_WALK, EXPERTS)
    page.reload()
    assert '24 of 24' in page.locator('#story .line').inner_text()
    page.locator('#story footer button',has_text='Expert choruses').click()
    assert '4 of 4' in page.locator('#story header').inner_text()
    assert not errors, errors
    assert not bad, '\n'.join(bad)


def switches(browser):
    page = browser.new_page(viewport=dict(width=1100, height=680))
    page.set_default_timeout(15000)
    serve(page, 'https://garden.test/')
    page.goto('https://garden.test/index.html')
    page.evaluate("""localStorage.setItem('narbe-scan-settings',JSON.stringify({autoScan:false}))""")
    page.goto('https://garden.test/switch/')
    game = page.frames[-1]
    game.locator('#story.title-screen').wait_for()
    game.locator('#story').click(position=dict(x=5, y=5))

    def key(k):
        page.wait_for_timeout(90); page.keyboard.press(k)

    def choose(label):
        for _ in range(40):
            lit = game.locator('#story .scanned')
            if lit.count() and (lit.get_attribute('data-note') or lit.inner_text()).startswith(label):
                return key('Enter')
            key('Space')
        raise AssertionError('Could not reach ' + label)
    choose('Expert choruses')
    choose(EXPERTS[0]['name'])
    choose('Hint'); choose('Stronger hint')
    assert 'complete chorus' in game.locator('#story .line').inner_text()
    first_bird, first_beat = EXPERTS[0]['right'][0]
    choose(first_bird); choose('Beat ' + str(first_beat))
    game.locator('#story button.out').wait_for()
    choose('Menu'); choose('Main menu')
    choose('Start Story')
    n = 0
    for bird, beat in SONGS[0]['right']:
        choose(bird); choose('Beat ' + str(beat))
        key('Enter') if n == 2 else None    # a press during the chorus must do nothing
        n += 1
    sung = lambda: game.locator('#story footer button', has_text='Next chorus').wait_for()
    sung(); choose('Hear a real'); choose('Next chorus')
    for bird, beat in SONGS[1]['right']:
        choose(bird); choose('Beat ' + str(beat))
    sung(); choose('Next chorus')
    assert 'Chorus 3' in game.locator('#story header').inner_text()
    choose('Menu');choose('Main menu');choose('Choose a chorus');choose('Chorus 1')
    choose('Listen to saved chorus');choose('Stop listening');choose('Back');choose('Main menu');choose('Continue Story')
    assert 'Chorus 3' in game.locator('#story header').inner_text()
    # One switch: the scan moves by itself, through birds and beats alike.
    page.evaluate("""localStorage.setItem('narbe-scan-settings',JSON.stringify({autoScan:true,scanInterval:1000}))""")
    page.reload()
    game = page.frames[-1]

    def wait_for(label):
        game.locator(f'#story .scanned[data-note^="{label}"]').or_(game.locator('#story .scanned').filter(has_text=label)).first.wait_for()
        key('Enter')                        # the game ignores a second press within 50 ms
    wait_for('Continue Story')
    wait_for('Hint');wait_for('Stronger hint')
    assert 'complete chorus' in game.locator('#story .line').inner_text()
    bird, beat = SONGS[2]['right'][0]
    wait_for(bird); wait_for('Beat ' + str(beat))
    game.locator('#story button.out').wait_for()
    wait_for('Menu'); wait_for('Main menu')
    wait_for('Choose a chorus');wait_for('Chorus 1');wait_for('Listen to saved chorus')
    wait_for('Stop listening');wait_for('Back');wait_for('Main menu')
    wait_for('Expert choruses'); wait_for(EXPERTS[0]['name'])
    game.locator('#story button.out',has_text=first_bird).wait_for()
    bird, beat = EXPERTS[0]['right'][1]
    wait_for(bird); wait_for('Beat ' + str(beat))
    assert game.locator('#story button.out').count() == 2



def accessibility(browser):
    page = browser.new_page(viewport=dict(width=1100, height=720), reduced_motion='reduce')
    page.set_default_timeout(15000)
    serve(page, 'https://garden.test/')
    # Capture calls to the actual Hub speech interface, not audible speech.
    page.add_init_script("""if(window===window.parent){
      window.spoken=[];window.closedGame=false;
      window.SwitchHubSpeech={speak(game,text,done){window.spoken.push(text);done();return true;}};
      addEventListener('message',e=>{if(e.data?.action==='closeApp')window.closedGame=true;});
    }""")
    page.goto('https://garden.test/index.html')
    page.evaluate("""localStorage.setItem('narbe-scan-settings',JSON.stringify({autoScan:false}));
       localStorage.setItem('narbe-voice-settings',JSON.stringify({ttsEnabled:false}));""")
    page.goto('https://garden.test/switch/')
    game=page.frames[-1]
    game.locator('#story.title-screen').wait_for()
    region=game.locator('#story-scan-status')
    def key(k):
        page.wait_for_timeout(90);page.keyboard.press(k)
    def choose(label):
        for _ in range(40):
            lit=game.locator('#story .scanned')
            if lit.count() and (lit.get_attribute('data-note') or lit.inner_text()).startswith(label):
                key('Enter');return
            key('Space')
        raise AssertionError('Could not reach ' + label)
    def check(label):
        assert region.text_content().startswith(label), region.text_content()
    ax=game.locator('body').aria_snapshot()
    assert 'Start Story' in ax and 'Make a call' not in ax and 'Select highlighted' not in ax, ax
    check('Start Story')
    key('Space');check('Choose a chorus · 2 of 5')
    key('Space');check('Expert choruses · 3 of 5')
    assert not page.evaluate('window.spoken'), 'Speech off must stay silent'
    assert game.locator('html').get_attribute('data-last-spoken')=='Expert choruses'
    choose('Start Story')
    check('Great tit. Song pattern: sing, rest, sing. Waiting')
    ax=game.locator('#story').aria_snapshot()
    assert 'Great tit. Song pattern: sing, rest, sing. Waiting' in ax, ax
    choose('Chaffinch')
    check('Beat 1. Sings on beats 1, 2, 4.')
    assert game.locator('#story .rhythm').get_attribute('aria-label')=='Song pattern: sing, sing, rest, sing'
    choose('Beat 1')
    check('Great tit. Song pattern: sing, rest, sing. Waiting')
    choose('Great tit');choose('Beat 3')
    # Preserve the established waiting-first behaviour, announce its new focus
    # and keep all existing beat selection and undo semantics unchanged.
    check('Dunnock. Song pattern: sing, sing. Waiting')
    assert game.locator('#story .scanned').inner_text().startswith('Dunnock')
    assert 'Great tit. Song pattern: sing, rest, sing. Comes in on 3' in game.locator('#story').aria_snapshot()
    choose('Menu');choose('Main menu')
    choose('Exit to Hub')
    page.wait_for_function('window.closedGame')    # Exit must use Hub return bridge
    page.evaluate("""localStorage.setItem('narbe-voice-settings',JSON.stringify({ttsEnabled:true}))""")
    page.reload();game=page.frames[-1];region=game.locator('#story-scan-status')
    game.locator('#story.title-screen').wait_for()
    key('Space');check('Choose a chorus')
    assert 'Choose a chorus' in page.evaluate('window.spoken'), 'Enabled Hub speech must still run'
    choose('Continue Story')
    check('Dunnock. Song pattern: sing, sing. Waiting')
    assert any('Dunnock. Song pattern: sing, sing. Waiting' in t for t in page.evaluate('window.spoken'))
    page.close()


def birds(browser):
    page = browser.new_page(reduced_motion='no-preference')
    page.set_default_timeout(40000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    serve(page, 'https://garden.test/')
    page.add_init_script("""const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...a){window.recording=this.buffer?.duration;return start.apply(this,a);};""")
    page.goto('https://garden.test/index.html')
    page.locator('#view[data-story-bird=robin]').wait_for(state='attached')
    # The robin sings when it lands on the menu, once a press has allowed sound.
    page.mouse.click(5, 5)
    page.wait_for_function('window.recording>1')
    page.locator('#story button', has_text='Settings').click()
    page.locator('#story button', has_text='Sound on').click()
    page.evaluate('window.recording=0')
    page.locator('#story button', has_text='Main menu').click()
    page.locator('#view[data-visit=song], #view[data-visit=landed]').wait_for(state='attached')
    page.wait_for_timeout(1500)
    assert not page.evaluate('window.recording'), 'The robin sings with the sound off'
    page.locator('#story button', has_text='Settings').click()
    page.locator('#story button', has_text='Sound off').click()
    page.locator('#story button', has_text='Main menu').click()
    canvas = '#story .sky #view canvas'

    def play(song):
        for bird, beat in song['right']:
            page.locator('#story button.bird', has_text=bird).first.click()
            page.locator(f'#story .spot[data-note="Beat {beat}"]').click()
    page.locator('#story button', has_text='Start Story').click()
    page.locator(canvas).wait_for()
    # Birds fly in from above their perch, so they are drawn right up to the top of the screen.
    page.wait_for_function("Math.abs(document.querySelector('#story .sky canvas').getBoundingClientRect().top)<2")
    play(SONGS[0])
    page.locator('#story button', has_text='Next chorus').wait_for()
    # Skip to the finale.
    page.evaluate("""()=>{
      const k=Object.keys(localStorage).find(k=>k.endsWith(':story-v3'));
      localStorage.setItem(k,JSON.stringify({solved:Array.from({length:24},(_,i)=>i<23),met:[],last:23}));}""")
    page.reload()
    page.locator('#story button', has_text='Continue Story').click()
    page.locator(canvas).wait_for()
    play(SONGS[23])
    page.locator('#story button', has_text='Listen at the window').click()
    page.evaluate('window.recording=0')
    page.locator('#view[data-story-bird=nightingale]').wait_for(state='attached')
    assert page.locator('#story h2').inner_text() == 'It listens'
    page.locator('#view[data-visit=song], #view[data-visit=landed]').wait_for(state='attached')
    page.wait_for_function('window.recording>1')
    # If the graphics card gives up, painted birds take over.
    page.locator('#story button', has_text='Choose a chorus').click()
    page.locator('#story button', has_text='Chorus 24').click()
    page.locator(canvas).evaluate("c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
    page.locator('#story .sky > img').first.wait_for()
    # A solved score now opens the saved-performance view, not an empty puzzle.
    page.locator('#story button', has_text='Listen to saved chorus').click()
    page.locator('#story button', has_text='Stop listening').click()
    page.locator('#story button', has_text='Solve again').click()
    play(SONGS[23])
    page.locator('#story button', has_text='Next').or_(page.locator('#story button', has_text='Hear it again')).first.wait_for()
    assert not errors, errors


# Measures with the browser's own filters, separately from the game's sums.
LEVELS = """async ids=>{
  const engine=await (await fetch('/engine.js')).text(), at=engine.indexOf('const LOUD=');
  const game=new Function(engine.slice(at,engine.indexOf('async function loadRecording',at))+';return {loudness,gainFor,evenOut}')();
  const bytes=async f=>(await fetch('/'+f)).arrayBuffer(), out={};
  for(const id of ids){
    let data;
    if(id==='nightingale')data=await bytes('nightingale-song.flac');
    else if(id==='robin'||id==='blackbird')data=await bytes('packs/'+id+'.field.v1.mp3');
    else{const b=await bytes('packs/'+id+'.v1.bird');data=b.slice(6+new DataView(b).getUint16(4,true));}
    const audio=game.evenOut(await new OfflineAudioContext(1,1,48000).decodeAudioData(data));
    const ctx=new OfflineAudioContext(1,audio.length,audio.sampleRate), src=ctx.createBufferSource();
    const shelf=ctx.createBiquadFilter(), pass=ctx.createBiquadFilter(), mono=ctx.createBuffer(1,audio.length,audio.sampleRate);
    mono.copyToChannel(audio.getChannelData(0),0);src.buffer=mono;
    shelf.type='highshelf';shelf.frequency.value=1681;shelf.gain.value=4;pass.type='highpass';pass.frequency.value=250;pass.Q.value=-3.01;
    src.connect(shelf);shelf.connect(pass);pass.connect(ctx.destination);src.start();
    const d=(await ctx.startRendering()).getChannelData(0), raw=audio.getChannelData(0), {power,hop}=game.loudness(audio);
    const level=(from,to,gain)=>{let v=0,top=0;for(let i=from;i<to;i++){v+=d[i]**2;top=Math.max(top,Math.abs(raw[i]));}return [10*Math.log10(v/(to-from))+20*Math.log10(gain),top*gain];};
    const frames=power.map((_,i)=>10**(level(i*hop,(i+1)*hop,1)[0]/10)), all=frames.reduce((a,b)=>a+b)/frames.length, sing=frames.filter(v=>v>all/10);
    const rows=[[10*Math.log10(sing.reduce((a,b)=>a+b)/sing.length),level(0,raw.length,1)[1]]];
    for(const n of [20,40]){ // one and two beats
      let best=-1,from=0;
      for(let i=0;i+n<=power.length;i++){const v=power.slice(i,i+n).reduce((a,b)=>a+b);if(v>best){best=v;from=i;}}
      rows.push(level(from*hop,(from+n)*hop,game.gainFor(audio,best/n,from*hop,(from+n)*hop)));
    }
    out[id]=rows;
  }
  return out;
}"""


def sound(browser):
    page = browser.new_page()
    serve(page, 'https://garden.test/')
    page.goto('https://garden.test/README.md')
    engine = (ROOT / 'engine.js').read_text(encoding='utf8')
    ids = [b['id'] for b in json.loads(re.search(r'const roster=(\[.*?\]);', engine, re.S)[1])]
    levels = page.evaluate(LEVELS, ids)
    assert len(levels) == 18
    for i, part in enumerate(['whole recording', 'one beat', 'two beats']):
        heard = {b: rows[i][0] for b, rows in levels.items()}
        print(part, round(min(heard.values()), 1), 'to', round(max(heard.values()), 1), 'dB')
        assert max(heard.values()) - min(heard.values()) < 1.5, (part, heard)
        assert all(rows[i][1] < 1.15 for rows in levels.values()), part + ' distorts'


with sync_playwright() as p:
    mode = sys.argv[1]
    gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if mode == 'birds' else ['--disable-webgl']
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--mute-audio', *gl])
    {'layout': lambda: layout(b, sys.argv[2]), 'switches': lambda: switches(b), 'accessibility': lambda: accessibility(b), 'birds': lambda: birds(b), 'sound': lambda: sound(b)}[mode]()
    b.close()
    print('PASS', *sys.argv[1:])
