// Exercise mountStory without WebGL or audio. Only the elements used by these actions are stubbed.
const vm=require('node:vm'),assert=require('node:assert/strict');
const store=new Map(),noop=()=>{};
class Element{
  children=[]; dataset={}; style={setProperty:noop};classList={toggle:noop,contains:()=>false};
  append(...args){this.children.push(...args)}
  replaceChildren(...args){this.children=args}
  get firstChild(){return this.children[0]}
  setAttribute(k,v){this[k]=v}
  getBoundingClientRect(){return {height:0,top:0}}
  querySelector(q){return q==='.spot'?dom['.score'].children.find(c=>c.className==='spot'):dom[q]??=new Element()}
}
let dom,esc,spoken;
function load(key){
 dom={};
 const env={document:{body:new Element(),baseURI:'http://localhost/',createElement:()=>new Element(),querySelector:()=>new Element(),addEventListener:(t,f)=>esc=f},Image:Element,URL,ResizeObserver:class{observe(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},setTimeout:noop};
 vm.runInNewContext(require('fs').readFileSync('story.js','utf8'),env);
 env.mountStory({key,showBird:noop,stop:noop,release:noop,say:s=>spoken=s,focus:noop,still:()=>true})();
}
function hit(label){const b=dom.footer.children.find(c=>c.children.some(e=>e.textContent===label));assert(b,label);b.onclick()}
function spot(){dom['.score'].children.find(c=>c.className==='spot').onclick()}
const board=()=>dom['.score']['aria-label'];
load('A');hit('Start Story');const empty=board(),bird=dom.footer.firstChild.children[1].textContent;
hit(bird);spot();const placed=board();assert.notEqual(placed,empty);
hit(bird);hit('Cancel move');assert.equal(board(),placed);
hit(bird);esc({key:'Escape',preventDefault:noop});assert.equal(board(),placed);
hit(bird);load('B');hit('Start Story');assert.equal(board(),empty);
load('A');hit('Continue Story');assert.equal(board(),placed);assert.match(spoken,/waiting|empty/);
hit(bird);hit('Send it away');assert.equal(board(),empty);
load('A');hit('Continue Story');hit('Menu');hit('Undo last move');assert.equal(board(),placed);
hit('Menu');hit('Main menu');hit('Continue Story');assert.equal(board(),placed);
hit('Menu');hit('Start again');assert.equal(board(),empty);
console.log('Session OK')
