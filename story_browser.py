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
 assert t.locator('#story.title-screen').is_visible()
 assert t.locator('#story footer button').first.inner_text()=='Start Story'
 assert t.locator('#story #view[data-story-bird="robin"]').count()==1
 def btn(s):t.locator('#story').get_by_role('button',name=s,exact=True).click()
 btn('Start Story')
 assert t.locator('[data-repair]').count()==0
 btn('Hear the blackbird');btn('Try it yourself')
 assert t.locator('.exchange .empty').count()==2
 paths=['TH','RH Great_tit','THR RHT','HH Trill','Dunnock Blackbird Great_tit','Left Right','RHT Middle','TH']
 for i,path in enumerate(paths):
  for x in path.split():
   if x[0] in 'RHT' and x.isupper():
    for n in x:btn(dict(R='Rise',H='Hold',T='Trill')[n])
    btn('Play call')
   else:btn(x.replace('_',' '))
  assert 'Discovery recorded' in t.locator('#story strong').inner_text()
  if i<7:btn('Next mystery')
 btn('The last page');btn('Visit garden')
 assert t.locator('[data-repair]').count()==8
 for answer in ['Hold Trill','Hold Trill','Hold Rise Trill','Trill Hold Rise']:
  btn('Hidden mechanism')
  btn('Hint')
  btn(answer)
  btn('Back to garden')
  btn('Next location')
 btn('Main menu');btn('Free play')
 assert t.locator('.window #view').count()==1
 assert '0 / 18' in t.locator('#log').text_content()
 t.reload();assert t.locator('#story.title-screen').is_visible();btn('Continue Story')
 assert '8 / 8' in t.locator('#story header').inner_text()
 btn('Visit garden');btn('View keepsake')
 assert '4 / 4' in t.locator('#story strong').inner_text()
 t.evaluate("""localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false}))""")
 t.goto('https://local.test/switch/')
 f=t.frames[-1]
 f.locator('#story.title-screen').wait_for()
 f.locator('#story').press('Enter')
 print(f.locator('#story h2').inner_text(),f.locator('#story .scanned').all_inner_texts())
 def press(k):
  t.wait_for_timeout(100)
  t.keyboard.press(k)
 press('Enter');press('Enter')
 for k in ['Space','Space','Enter','Space','Enter','Enter']:press(k)
 print(f.locator('#story').inner_text())
 assert 'Discovery recorded' in f.locator('#story').inner_text()
 press('Space');press('Enter')
 assert f.locator('#story .clearing').is_visible()
 assert f.locator('[data-repair]').count()==1
 t.evaluate("""localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:true,scanInterval:1000}))""")
 t.reload()
 f=t.frames[-1]
 f.locator('#story.title-screen').wait_for()
 f.locator('#story .scanned').filter(has_text='Visit garden').wait_for()
 press('Enter')
 assert f.locator('#story h2').inner_text()=='The orchard'
 print('One-switch selection passed')
