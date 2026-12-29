"""Story checks. Run from the repository root with Playwright Chromium.

python tests/story.py layout 320x568   every song, right and wrong, at one size
python tests/story.py switches         one and two switches inside a Hub frame
python tests/story.py birds            the live 3D robin and nightingale
"""
import json, os, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path.cwd()
SONGS = json.loads(subprocess.check_output(['node', '-e', """
const {songs,birds,notes,writes,slots,options,state,next}=require('./story.js');
const label=(s,o)=>writes(s)?notes[o]:birds[o].name;
console.log(JSON.stringify(songs.map(s=>{
  const right=[];while(right.length<slots(s))right.push(next(s,right));
  const all=p=>options(s,p).length?options(s,p).flatMap(o=>all([...p,o])):[p];
  // The wrong answer with the longest result is the hardest one to fit.
  const wrong=all([]).filter(p=>!state(s,p).solved).sort((a,b)=>state(s,b).heard.length-state(s,a).heard.length)[0];
  return {place:s.place,right:right.map(o=>label(s,o)),wrong:wrong?.map(o=>label(s,o))};
})))"""], cwd=ROOT, text=True, encoding='utf8'))

CHECK = """()=>{
  const d=document.querySelector('#story'),bad=[];
  const box=e=>e.getBoundingClientRect(),seen=e=>box(e).height&&getComputedStyle(e).visibility==='visible';
  const parts=[...d.querySelectorAll('button,h2,header,.line,.label,.phrase,.silence,.perch img')].filter(seen);
  for(const e of parts){const r=box(e);
    if(r.bottom>innerHeight+1||r.top<-1||r.right>innerWidth+1||r.left<-1)bad.push('clipped '+(e.textContent||e.className||e.src));}
  const solid=parts.filter(e=>!e.closest('button')||e.matches('button')).filter(e=>!e.matches('img')&&e.textContent+e.className);
  for(const [i,a] of solid.entries())for(const b of solid.slice(i+1)){
    const p=box(a),q=box(b);
    if(Math.min(p.bottom,q.bottom)>Math.max(p.top,q.top)+2&&Math.min(p.right,q.right)>Math.max(p.left,q.left)+2)
      bad.push('overlap '+(a.textContent||a.className)+' / '+(b.textContent||b.className));}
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


# Plays every song inside the page, with the pauses between notes shortened.
WALK = """async songs=>{
  const check=%s, d=document.querySelector('#story'), bad=new Set();
  const look=where=>{for(const x of check())bad.add(where+': '+x);};
  const line=()=>d.querySelector('.line').textContent;
  const press=label=>{
    const b=[...d.querySelectorAll('button')].find(b=>b.textContent.startsWith(label));
    if(!b)throw Error('No '+label+' in '+d.innerText);b.click();
  };
  const settle=async()=>{
    for(let i=0;d.classList.contains('busy');i++){
      if(i>2000)throw Error('The birds never finished singing');
      await new Promise(r=>setTimeout(r,200));
    }
  };
  const need=(ok,why)=>{if(!ok)throw Error(why+': '+d.innerText);};
  look('title');press('Settings');look('settings');press('Main menu');press('Start Story');
  for(const [i,song] of songs.entries()){
    const n=i+1;look(n+' listening');await settle();look(n+' ready');
    need(d.querySelector('header').textContent.startsWith('Song '+n+' of 24'),'Wrong song');
    if(song.wrong){
      for(const x of song.wrong){press(x);await settle();look(n+' wrong '+x);}
      need(line().startsWith('Not yet'),'A wrong answer was accepted');
      press('Hint');look(n+' hint');
      press(song.wrong.length>1?'Start again':'Take back');
    }
    for(const x of song.right){
      press('Hint');need(line().toLowerCase().includes(x.toLowerCase()),'Bad hint for '+x);
      press(x);look(n+' singing');await settle();look(n+' '+x);
    }
    if(n===24)break;
    if(n%%6===0){press('Read the clockmaker');look(n+' note');press('Go on');}
    else press('Next song');
  }
  need(d.querySelector('h2').textContent==='It listens','No ending');look('ending');
  press('Choose a song');look('shelf');
  return [...bad];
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
    page.locator('#free-play').click()
    assert '0 / 18' in page.locator('#log').text_content(), 'Story must not fill the bird collection'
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
        page.wait_for_timeout(120); page.keyboard.press(k)

    def choose(label):
        for _ in range(12):
            lit = game.locator('#story .scanned')
            if lit.count() and label in lit.inner_text():
                return key('Enter')
            key('Space')
        raise AssertionError('Could not reach ' + label)
    ready = lambda: game.locator('#story:not(.busy) button').first.wait_for()
    choose('Start Story')
    key('Enter'); key('Enter')          # presses while birds sing must do nothing
    ready(); choose('Blackbird'); ready()
    assert 'Real blackbirds' in game.locator('#story .line').inner_text()
    choose('Next song'); ready(); choose('Great tit'); ready()
    assert 'great tit' in game.locator('#story .line').inner_text()
    page.evaluate("""localStorage.setItem('narbe-scan-settings',JSON.stringify({autoScan:true,scanInterval:1000}))""")
    page.reload()
    game = page.frames[-1]
    game.locator('#story .scanned').filter(has_text='Choose a song').wait_for()
    key('Enter')
    game.locator('#story.shelf').wait_for()
    assert 'Song 1 ✓' in game.locator('#story footer').inner_text()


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
    page.locator('#story button', has_text='Choose a song').click()
    for _ in range(3):
        page.locator('#story button', has_text='Next garden').click()
    page.locator('#story button', has_text='Song 24').click()
    for note in ['Trill', 'Hold']:
        page.locator('#story:not(.busy) button', has_text=note).click()
    page.locator('#view[data-story-bird=nightingale]').wait_for(state='attached')
    assert page.locator('#story h2').inner_text() == 'It listens'
    page.locator('#view[data-visit=song], #view[data-visit=landed]').wait_for(state='attached')
    page.wait_for_function('window.recording>1')
    assert not errors, errors


with sync_playwright() as p:
    mode = sys.argv[1]
    gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if mode == 'birds' else ['--disable-webgl']
    b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--mute-audio', *gl])
    {'layout': lambda: layout(b, sys.argv[2]), 'switches': lambda: switches(b), 'birds': lambda: birds(b)}[mode]()
    b.close()
    print('PASS', *sys.argv[1:])
