"""Run from repository root with Playwright Chromium and the bundled bird packs."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
        '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(reduced_motion='no-preference')
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    def serve(route):
        path = Path(route.request.url.removeprefix('https://garden.test/')).resolve()
        if path.is_relative_to(Path.cwd()) and path.is_file():
            route.fulfill(path=path)
        else:
            route.abort()
    page.route('**/*', serve)
    page.add_init_script("""window.visits=[];
      window.pitches=[];
      const toneStart=OscillatorNode.prototype.start;
      OscillatorNode.prototype.start=function(...args){
        pitches.push(this.frequency.value);
        return toneStart.apply(this,args);
      };
      const observe=new MutationObserver(records=>{
        for(const r of records)if(r.oldValue)visits.push(r.oldValue);
      });
      observe.observe(document,{attributes:true,attributeOldValue:true,subtree:true,attributeFilter:['data-visit']});
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        window.playedDuration=this.buffer?.duration;
        return start.apply(this,args);
      };""")
    page.goto('https://garden.test/index.html')
    def arrival(bird):
        page.wait_for_selector(f'#story [data-story-bird="{bird}"][data-visit="song"] canvas:visible')
        assert page.evaluate('visits.includes("flight") && visits.includes("landing")')
        page.evaluate('visits.length=0')
    def choose(label):
        page.locator('#story').get_by_role('button',name=label,exact=True).click()
    arrival('robin')
    choose('Start Story')
    page.wait_for_function('pitches.length===4')
    assert page.evaluate('pitches.splice(0)')==[680,930,1230,934]
    choose('Hear the blackbird')
    arrival('blackbird')
    page.wait_for_function('pitches.length===4')
    assert page.evaluate('pitches.splice(0)')==[934,680,930,1230]
    choose('Try it yourself')
    arrival('robin')
    for label in ['Trill','Hold','Play call']:
        choose(label)
    arrival('blackbird')
    page.wait_for_function('window.playedDuration>0')
    choose('Visit garden')
    page.wait_for_selector('.painted')
    choose('Main menu')
    choose('Free play')
    assert page.locator('.window #view').count()==1
    assert '0 / 18' in page.locator('#log').text_content()
    assert not errors, errors
    browser.close()
    print('Robin and blackbird flights, recording start and collection isolation passed')
