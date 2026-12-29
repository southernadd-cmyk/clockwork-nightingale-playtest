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
