const {replay}=require('./story.js');
const assert=require('node:assert/strict');
const note={R:'Rise',H:'Hold',T:'Trill'};
const play=s=>[...[...s].map(x=>note[x]),'Play call'];
const paths=[
  play('TH'), [...play('RH'),'Great tit'], [...play('THR'),...play('RHT')],
  [...play('HH'),'Trill'], ['Dunnock','Blackbird','Great tit'],['Left','Right'],
  [...play('RHT'),'Middle'], play('TH')
];
for(const [i,path] of paths.entries()){
  for(let k=0;k<path.length;k++){
    const p=replay(i,path.slice(0,k));
    assert(!p.done);
    assert(p.choices.includes(path[k]));
  }
  assert(replay(i,path).done);
  assert(replay(i,path).log.length);
}
const keys=Object.keys(note);
for(const a of keys)for(const b of keys){
  assert.equal(replay(1,play(a+b)).step||0,Number(a!==b));
  assert.equal(replay(3,play(a+b)).step||0,Number(a===b));
  for(const c of keys){
    assert.equal(replay(6,play(a+b+c)).step||0,Number(a!==c));
    assert.equal(!!replay(2,play(a+b+c)).step,a+b+c==='THR');
  }
}
const perms=xs=>xs.length?xs.flatMap(x=>perms(xs.filter(y=>y!==x)).map(ys=>[x,...ys])):[[]];
assert.deepEqual(perms(paths[4]).filter(p=>replay(4,p).done),[paths[4]]);
assert(replay(1,[...play('HH'),...play('TH'),'Thrush','Great tit']).done);
assert(replay(6,[...play('RHR'),...paths[6]]).done);
assert(replay(4,['Blackbird','Dunnock','Great tit',...paths[4]]).done);
console.log('Eight solutions, ambiguous calls, perch permutations and retries passed');
const {gardenBeds,tryMechanism,gardenScene}=require('./story.js');
gardenBeds.forEach((bed,i)=>{
  assert.deepEqual(bed[4].filter(c=>tryMechanism(i,c).success),[bed[4][bed[5]]]);
});
for(let bits=0;bits<256;bits++){
  const active=paths.map((_,i)=>!!(bits&(1<<i)));
  const svg=gardenScene(active,0,[]);
  active.forEach((on,i)=>assert.equal(svg.includes('data-repair="'+i+'"'),on));
}
console.log('All garden states and hidden mechanisms passed');
