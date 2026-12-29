import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--disable-webgl'])
 t=b.new_page()
 t.on('pageerror',lambda e:print('ERR',e))
 def route(r):
  f=r.request.url.split('/')[-1].split('?')[0]
  if f in ['woodland.js','story.js','story.css','index.html']:r.fulfill(path=f)
  elif f=='':r.fulfill(content_type='text/html',body='<iframe width="1100" height="680" src="/index.html?hubProfile='+'a'*32+'"></iframe>')
  else:r.abort()
 t.route('**/*',route)
 t.goto('https://local.test/index.html')
 t.set_default_timeout(9000)
 def click(s):t.locator(s).click()
 for w,h in [(320,568),(360,640),(390,844),(568,320),(667,375),(1024,768),(844,390),(1280,720),(768,600),(768,1024)]:
  t.set_viewport_size(dict(width=w,height=h))
  t.evaluate('localStorage.clear()');t.reload()
  errors=t.evaluate("""()=>{
    const d=document.querySelector('#story'),errors=new Set();
    function check(){
      if(d.closest('dialog') || d.clientWidth!==innerWidth || d.clientHeight!==innerHeight)
        errors.add('Story must occupy the viewport');
      const r=[...d.querySelectorAll('button,h2,section')].filter(b=>b.offsetHeight).map(b=>b.getBoundingClientRect());
      if(r.some(b=>b.bottom>innerHeight+1||b.top<0||b.right>innerWidth+1||b.left<0))errors.add(d.querySelector('h2').innerText+' clip');
      if(r.some((a,i)=>r.slice(i+1).some(b=>Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1&&Math.min(a.right,b.right)>Math.max(a.left,b.left)+1)))errors.add(d.querySelector('h2').innerText+' overlap')
    }
    function click(x){[...d.querySelectorAll('button')].find(b=>b.textContent===x).click();check()}
    check();click('Start Story');click('Hear the blackbird');click('Try it yourself');click('Field notes');click('Main menu');click('Settings');click('Main menu');click('Visit garden');click('Next location');click('Next location');click('Next location');click('Next location');click('Mysteries');
    for(let i=0;i<8;i++){
      if(i===4)click('Cases 5–8');
      d.querySelectorAll('button')[i%4].click();check();
      click('Hint');click('Bigger hint');click('Show solution');click('Return');click('Field notes');
      click('Mysteries');
    }
    click('Main menu');click('Visit garden');click('Next location');click('Mysteries');
    const solutions=['TH','RH Great tit','THR RHT','HH Trill','Dunnock Blackbird Great tit','Left Right','RHT Middle','TH'];
    for(const [i,path] of solutions.entries()){
      if(i===4)click('Cases 5–8');
      d.querySelectorAll('button')[i%4].click();
      for(const action of path.replace('Great tit','Great_tit').split(' ')){
        if(/^[RHT]+$/.test(action)){
          for(const letter of action)click({R:'Rise',H:'Hold',T:'Trill'}[letter]);
          click('Play call');
        }else click(action.replace('_',' '));
      }
      click('Visit garden');
      if(i%2){click('Hidden mechanism');click('Hint');click('Back to garden');}
      click('Mysteries');
    }
    click('Main menu');return [...errors];
  }""")
  assert not errors,(w,h,errors)
  print("PASS",w,h)
 t.close()
