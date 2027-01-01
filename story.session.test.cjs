// Exercise mountStory without WebGL or audio. Only the elements used by these actions are stubbed.
const vm=require('node:vm'),assert=require('node:assert/strict');
const store=new Map(),noop=()=>{};
class Element{
  children=[]; dataset={}; style={setProperty:noop};classList={toggle:noop,contains:()=>false};
  append(...args){this.children.push(...args)}
  replaceChildren(...args){this.children=args}
  get firstChild(){return this.children[0]}
  setAttribute(k,v){this[k]=v}
  getAttribute(k){return this[k]??null}
  getBoundingClientRect(){return {height:0,top:0}}
  querySelectorAll(q){return q==='.beat'?dom['.score'].children.filter(c=>c.className?.startsWith('beat')):[]}
  querySelector(q){return q==='.spot'?dom['.score'].children.find(c=>c.className==='spot'):dom[q]??=new Element()}
}
let dom,esc,spoken;
function load(key){
 dom={};
 const env={document:{body:new Element(),baseURI:'http://localhost/',createElement:()=>new Element(),querySelector:()=>new Element(),addEventListener:(t,f)=>esc=f},Image:Element,URL,ResizeObserver:class{observe(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},setTimeout:noop};
 vm.runInNewContext(require('fs').readFileSync('story.js','utf8'),env);
 env.mountStory({key,record:noop,showBird:noop,stop:noop,release:noop,say:s=>spoken=s,focus:noop,still:()=>true})();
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

// Expert drafts, undo, completion and profile isolation never change the story save.
const {puzzles,experts,birds,solve}=require('./story.js');
const storyBefore=store.get('A'),q=experts[0],answer=solve(q)[0],[[first,offset],...rest]=Object.entries(answer);
function beat(n){const b=dom['.score'].children.find(c=>c.dataset?.note==='Beat '+(n+1));assert(b,'beat '+n);b.onclick()}
load('A');hit('Expert choruses');hit(q.name);const expertEmpty=board();
hit(birds[first].name);beat(offset);const expertPlaced=board();assert.notEqual(expertPlaced,expertEmpty);assert.equal(store.get('A'),storyBefore);
hit(birds[first].name);hit('Cancel move');assert.equal(board(),expertPlaced);
load('B');hit('Expert choruses');hit(q.name);assert.equal(board(),expertEmpty);
load('A');hit('Expert choruses');hit(q.name+' · Resume');assert.equal(board(),expertPlaced);
hit('Menu');hit('Undo last move');assert.equal(board(),expertEmpty);
hit(birds[first].name);beat(offset);
for(const [b,o] of rest){hit(birds[b].name);beat(o);}
const expertSave=JSON.parse(store.get('A:expert-v1'));
assert.equal(expertSave.solved[0],true,'Completing the score saves before the performance');assert.equal(expertSave.drafts[0],undefined);
assert.equal(store.get('A'),storyBefore);
assert.deepEqual(expertSave.archive[0],answer);
const expertBefore=store.get('A:expert-v1'),expertFull=board();
load('A');hit('Expert choruses');hit(q.name+' ✓ · Saved');assert.equal(board(),expertFull);
hit('Listen to saved chorus');hit('Stop listening');assert.equal(board(),expertFull);
assert.equal(store.get('A:expert-v1'),expertBefore);
hit('Solve again');assert.equal(board(),expertEmpty);hit(birds[first].name);beat(offset);
hit('Menu');hit('Main menu');hit('Expert choruses');hit(q.name+' ✓ · Saved');
assert.equal(board(),expertFull);hit('Resume puzzle');assert.equal(board(),expertPlaced);
assert.equal(store.get('A'),storyBefore);
console.log('Expert session OK');

// A different real solution, not a solver-generated replacement, is remembered.
const alternatives=solve(puzzles[0],{},20);assert(alternatives.length>1);
const actual=alternatives[1];load('C');hit('Start Story');
for(const [b,o] of Object.entries(actual)){hit(birds[b].name);beat(o);}
const fullBoard=board(),raw=store.get('C'),story=JSON.parse(raw);
assert.deepEqual(story.archive[0],actual);assert.equal(story.solved[0],true);
assert.equal(story.drafts[0],undefined);
load('C');hit('Choose a chorus');hit('Chorus 1 ✓ · Saved');assert.equal(board(),fullBoard);
hit('Listen to saved chorus');hit('Stop listening');hit('Back');hit('Main menu');
assert.equal(store.get('C'),raw);hit('Continue Story');assert.equal(dom.header.textContent,'Chorus 2 of 24');
const old={solved:[true],met:[],last:0,drafts:{}};
for(const [key,data,label] of [['legacy',old,'Chorus 1 ✓'],['invalid',{...old,archive:{0:{unknown:0}}},'Chorus 1 ✓'],['unsolved',{...old,solved:[false],archive:{0:actual}},'Chorus 1']]){
  store.set(key,JSON.stringify(data));load(key);hit('Choose a chorus');hit(label);assert.equal(board(),empty);
}
load('D');hit('Choose a chorus');hit('Chorus 1');assert.equal(board(),empty);
console.log('Story archive, profile isolation and legacy saves OK');
