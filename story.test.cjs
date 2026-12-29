const {songs,birds,notes,writes,slots,options,state,next}=require('./story.js');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const all=(s,picks=[])=>options(s,picks).length?options(s,picks).flatMap(o=>all(s,[...picks,o])):[picks];

assert.equal(birds.greattit.sing(''),'');
assert.equal(songs.length,24);
const met=new Set();
for(const [i,s] of songs.entries()){
  const lines=all(s), wins=lines.filter(p=>state(s,p).solved);
  assert(wins.length,'Song '+(i+1)+' has no answer');
  // Bird puzzles have exactly one answer. Written songs may have several.
  if(!writes(s))assert.equal(wins.length,1,'Song '+(i+1)+' has '+wins.length+' answers');
  if(i&&lines.length>1)assert(wins.length<lines.length/3+.01||lines.length===2,'Song '+(i+1)+' is a giveaway');
  // The hint always leads to an answer, and says so when a start cannot work.
  const picks=[];
  while(picks.length<slots(s))picks.push(next(s,picks));
  assert(state(s,picks).solved);
  for(const p of lines)if(!state(s,p).solved)assert.equal(next(s,p),null);
  // At most one bird is new in any song.
  const fresh=[...s.tray,...s.wire.filter(Boolean)].filter(b=>!met.has(b));
  assert(new Set(fresh).size<=1,'Song '+(i+1)+' introduces '+fresh);
  fresh.forEach(b=>met.add(b));
  // The wire has room for eight notes.
  for(const p of lines)for(const w of state(s,p).wire)assert((w.song||'').length<=8);
  console.log(String(i+1).padStart(2),String(s.robin).padEnd(5),'->',s.goal.padEnd(6),wins.length+'/'+lines.length,wins[0].join(' '));
}
assert.equal(met.size,Object.keys(birds).length);
for(const b of ['robin',...Object.keys(birds)])assert(fs.existsSync(__dirname+'/art/perch/'+b+'.webp'));
console.log('All 24 songs can be solved');
