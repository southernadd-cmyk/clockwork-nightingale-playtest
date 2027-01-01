const {puzzles,places,birds,spots,full,solve,advice,strip}=require('./story.js');
const assert=require('node:assert/strict');
const fs=require('node:fs');

assert.equal(puzzles.length,24);
// The exact chance that random legal moves win. This has to stay low, or it is not a puzzle.
function guess(p,at={},known=new Map()){
  if(full(p,at))return 1;
  const key=p.birds.map(b=>at[b]??'-').join();
  if(known.has(key))return known.get(key);
  const able=p.birds.filter(b=>at[b]===undefined).map(b=>[b,spots(p,at,b)]).filter(([,s])=>s.length);
  let chance=0;
  for(const [b,s] of able)for(const o of s)chance+=guess(p,{...at,[b]:o},known)/able.length/s.length;
  known.set(key,chance);
  return chance;
}
const met=new Set(), rates=[];
for(const [i,p] of puzzles.entries()){
  const name='Chorus '+(i+1), answers=solve(p,{},20);
  assert(answers.length,name+' has no answer');
  if(i>2)assert.equal(answers.length,1,name+' has '+answers.length+' answers');
  for(const a of answers)assert.equal(p.birds.length-Object.keys(a).length,p.spare,name+' leaves out the wrong number of birds');
  // Following the hint always wins, even after a wrong start.
  for(const b of p.birds)for(const o of spots(p,{},b)){
    const at={[b]:o};
    if(solve(p,at).length)continue;
    const {move}=advice(p,at);
    assert.equal(move,b,name+' gives a bad hint');
  }
  const at={};
  while(!full(p,at)){
    const {beat,able}=advice(p,at);
    assert.equal(strip(p,at)[beat],null);
    const b=able.find(b=>answers.some(a=>a[b]!==undefined&&solve(p,{...at,[b]:a[b]}).length));
    assert(b,name+' has a hint without an answer');
    at[b]=answers.find(a=>a[b]!==undefined&&solve(p,{...at,[b]:a[b]}).length)[b];
  }
  rates.push(guess(p));
  assert(rates[i]<(i<4?.3:.1),name+' can be guessed '+rates[i]);
  p.birds.forEach(b=>met.add(b));if(p.pigeon.length)met.add('woodpigeon');
  console.log(String(i+1).padStart(2),places[p.place].name.padEnd(16),(rates[i]*100).toFixed(1).padStart(5)+'% by guessing ',
    Object.entries(answers[0]).sort((a,b)=>a[1]-b[1]).map(([b,o])=>b+' '+(o+1)).join(', '));
}
assert.equal(met.size,Object.keys(birds).length,'A bird is never used');
for(const b of Object.keys(birds))assert(fs.existsSync(__dirname+'/art/perch/'+b+'.webp'),b+' has no picture');
// The Hub leaves out a game whose title or description is too long.
const hub=require('./hub.config.json');
assert(hub.title.length<=80&&hub.description.length<=200,'Hub description has '+hub.description.length+' characters');
console.log('All 24 choruses can be solved');

const {restore,restoreComplete}=require('./story.js');
for(const p of puzzles){
  const answer=solve(p)[0], partial={};
  for(const [b,o] of Object.entries(answer)){
    assert.deepEqual(restore(p,JSON.parse(JSON.stringify(partial))),partial);
    partial[b]=o;
  }
  assert.equal(restore(p,answer),null);
  for(const actual of solve(p,{},20))assert.deepEqual(restoreComplete(p,actual),actual);
  assert.equal(restoreComplete(p,{}),null);
  for(const invalid of [null,[],{woodpigeon:0},{unknown:1},{[p.birds[0]]:p.beats},{[p.birds[0]]:'0'}])
    {assert.equal(restore(p,invalid),null);assert.equal(restoreComplete(p,invalid),null);}
  const [a,b]=p.birds;
  assert.equal(restore(p,{[a]:0,[b]:0}),null);
}

// Expert scores are separate from the story; every solution needs a wrapped song.
const {experts,sung}=require('./story.js');
assert.equal(experts.length,4);
assert.equal(puzzles.length,24,'Story length stays unchanged');
const omitted=new Set();
for(const p of experts){
  const answers=solve(p,{},2);
  assert.equal(answers.length,1,p.name+' must have exactly one solution');
  assert.deepEqual(restoreComplete(p,answers[0]),answers[0]);
  const ans=answers[0],spare=p.birds.filter(b=>ans[b]===undefined);
  assert.equal(spare.length,1);omitted.add(spare[0]);
  assert.ok(p.pigeon.length&&p.round);
  assert.ok(Object.entries(ans).some(([b,o])=>sung(p,b,o).some(i=>i<o)),p.name+' must require a wrapped song');
  const rate=guess(p);
  assert.ok(rate<.0025,p.name+' is too easy by random legal moves');
  for(const b of p.birds)for(const o of spots(p,{},b)){
    if(!solve(p,{[b]:o}).length)assert.equal(advice(p,{[b]:o}).move,b,p.name+' bad hint');
  }
  console.log(p.name+': unique solution; '+(rate*100).toFixed(3)+'% random success');
}
assert.equal(omitted.size,experts.length,'Every expert chorus has a different spare bird');
require('./story.session.test.cjs');
