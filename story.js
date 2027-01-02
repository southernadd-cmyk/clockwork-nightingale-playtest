// Dawn Chorus. Every bird has a rhythm of song and silence. Decide when each one
// comes in, so that they fill each other's silences and never sing at once.
const DawnChorus = (() => {
  const birds = { // x = singing, . = listening
    greattit:{name:'Great tit',song:'x.x',colour:'#e9e35a',fact:'A real great tit rings out two notes that sound like “teacher, teacher”.'},
    dunnock:{name:'Dunnock',song:'xx',colour:'#a9c7e8',fact:'A real dunnock sings a short, hurried warble, often from the top of a hedge.'},
    chaffinch:{name:'Chaffinch',song:'xx.x',colour:'#ff9d8a',fact:'A real chaffinch’s song speeds up and ends with a flourish.'},
    wren:{name:'Wren',song:'xxx',colour:'#ffb066',fact:'A real wren is tiny and very loud, with a fast trill in its song.'},
    thrush:{name:'Song thrush',song:'xx.xx',colour:'#e8c9a0',fact:'A real song thrush repeats each phrase a few times before trying a new one.'},
    magpie:{name:'Magpie',song:'x..x',colour:'#63d6c4',fact:'A real magpie does not steal shiny things. In tests, magpies kept away from them.'},
    bluetit:{name:'Blue tit',song:'x.xx',colour:'#7fb8ff',fact:'A real blue tit starts with a few high notes and often ends in a trill.'},
    woodpecker:{name:'Woodpecker',song:'xxxx',colour:'#ff7f8f',fact:'A real great spotted woodpecker drums on wood where other birds would sing.'},
    starling:{name:'Starling',song:'x.x.x',colour:'#9be08a',fact:'A real starling copies other birds, and sometimes phones and car alarms.'},
    jay:{name:'Jay',song:'x...x',colour:'#f0b8d8',fact:'A real jay screeches, and buries acorns to eat in winter.'},
    woodpigeon:{name:'Woodpigeon',song:'x',colour:'#c9b6ee',fact:'A real woodpigeon coos the same slow phrase over and over.'}
  };
  // [beats, beats the woodpigeon has already taken, birds]. The notes give the
  // chance that random legal moves solve it.
  const places = [
    {name:'The flower garden', scenes:['garden-1','garden-2','garden-3'], idea:'Birds take turns at dawn. Fill every beat with song, and let nobody sing over anybody.',
     note:'“It sings perfectly. When it starts, every bird in the garden stops.”', songs:[
      [7,'','greattit dunnock chaffinch'],                      // 26%
      [8,'','greattit chaffinch wren'],                         // 20%
      [10,'','greattit dunnock chaffinch wren'],                // 13%
      [9,'3','greattit chaffinch wren'],                        // 17%
      [12,'4','greattit dunnock chaffinch thrush'],             // 4%
      [14,'5 12','dunnock chaffinch wren thrush']]},            // 3%
    {name:'The woodland path', scenes:['path-1','path-2','path-3'], idea:'More voices and longer songs. Look for the empty beat that only one bird can fill.',
     note:'“I made it louder. The birds have moved to the far side of the pond.”', songs:[
      [12,'3 7','greattit chaffinch wren magpie'],              // 8%
      [12,'9','greattit chaffinch thrush magpie'],              // 3%
      [12,'4 7','greattit dunnock wren bluetit'],               // 5%
      [15,'2 7','greattit dunnock thrush magpie bluetit'],      // 1%
      [16,'10','chaffinch wren thrush magpie bluetit'],         // 0.6%
      [16,'2 7','greattit chaffinch thrush magpie bluetit']]},  // 0.7%
    {name:'The glasshouse', scenes:['glass-1','glass-2','glass-3','glass-4','glass-5'], spare:1, idea:'There is one bird too many. Fill every beat, and leave out the bird you do not need.',
     note:'“The wild one came to the window tonight. For once, my bird was quiet.”', songs:[
      [10,'2','greattit dunnock chaffinch thrush'],             // 5%
      [10,'0 2','greattit magpie bluetit woodpecker'],          // 6%
      [12,'0 5','greattit dunnock chaffinch wren bluetit'],     // 2%
      [15,'1 3 10','greattit dunnock chaffinch bluetit woodpecker'], // 1%
      [13,'7','dunnock chaffinch magpie bluetit woodpecker'],   // 0.6%
      [16,'5','greattit chaffinch wren thrush magpie bluetit']]}, // 0.1%
    {name:'The window', scenes:['window-1','window-2','window-3','window-4'],
     // Where each painted sill is: how far down the picture, and its left and right ends.
     sills:[[.9,.1,.9],[.89,.05,.95],[.925,.3,.87],[.937,.16,.95]], round:true, idea:'Here the beats go round in a loop. A bird can start near the end, and finish its song back on beat 1.',
     note:'“I spent thirty years teaching it to sing. I should have taught it to listen.”', songs:[
      [11,'0 9','chaffinch magpie woodpecker'],                 // 7%
      [14,'4','chaffinch thrush bluetit starling'],             // 2%
      [14,'4 7','chaffinch wren thrush jay'],                   // 2%
      [16,'1 11','greattit dunnock chaffinch thrush starling'], // 0.6%
      [14,'2 4','dunnock thrush bluetit starling jay',1],       // 0.8%
      [18,'6 10 17','dunnock wren thrush bluetit starling jay',1]]} // 0.2%
  ];
  const puzzles = places.flatMap((g,place)=>g.songs.map(([beats,pigeon,list,spare=g.spare||0],n)=>({
    beats,pigeon:pigeon?pigeon.split(' ').map(Number):[],birds:list.split(' '),spare,round:!!g.round,place,n})));
  // Optional expert window scores. Every solution needs the loop, fixed
  // woodpigeon beats and a different spare bird. Never append these to the story.
  const experts = [
    {name:'First light',pigeon:[0,8,13,16],birds:'chaffinch starling bluetit wren greattit magpie'}, // 0.247%
    {name:'After the rain',pigeon:[3,5,16],birds:'starling wren thrush bluetit dunnock chaffinch'}, // 0.215%
    {name:'Tangled refrain',pigeon:[11,13,16],birds:'bluetit thrush magpie chaffinch starling dunnock'}, // 0.110%
    {name:'Before sunrise',pigeon:[8,14],birds:'thrush dunnock bluetit starling woodpecker jay'} // 0.088%
  ].map((q,n)=>({...q,beats:18,birds:q.birds.split(' '),spare:1,round:true,place:3,n}));
  const sung=(p,b,at)=>[...birds[b].song].flatMap((c,i)=>c==='x'?[(at+i)%p.beats]:[]);
  function strip(p,at){
    const cells=Array(p.beats).fill(null);
    for(const i of p.pigeon)cells[i]='woodpigeon';
    for(const b of p.birds)if(at[b]!==undefined)for(const i of sung(p,b,at[b]))cells[i]=b;
    return cells;
  }
  function spots(p,at,b){
    const cells=strip(p,{...at,[b]:undefined}), out=[];
    const last=p.round?p.beats-1:p.beats-birds[b].song.length;
    for(let o=0;o<=last;o++)if(sung(p,b,o).every(i=>!cells[i]))out.push(o);
    return out;
  }
  const full=(p,at)=>!strip(p,at).includes(null);
  function solve(p,at={},limit=1){
    const found=[];
    (function go(at){
      if(found.length>=limit)return;
      const first=strip(p,at).indexOf(null);
      if(first<0){found.push(at);return;}
      for(const b of p.birds)if(at[b]===undefined)for(const o of spots(p,at,b))
        if(sung(p,b,o).includes(first))go({...at,[b]:o});
    })(at);
    return found;
  }
  // The hint: a bird that has to move, or the birds that could fill the first empty beat.
  function advice(p,at){
    if(solve(p,at).length){
      const beat=strip(p,at).indexOf(null);
      return {beat,able:p.birds.filter(b=>at[b]===undefined&&spots(p,at,b).some(o=>sung(p,b,o).includes(beat)))};
    }
    const placed=p.birds.filter(b=>at[b]!==undefined), without=b=>{const a={...at};delete a[b];return a;};
    const answer=solve(p)[0];
    return {move:placed.find(b=>solve(p,without(b)).length)||placed.find(b=>at[b]!==answer[b])};
  }
  // The stronger hint only tests continuations of the first empty beat.
  // Keep every legal start available on the board; never return or place a
  // solution. A failed start can leave a particular beat with no available
  // song, or the remaining songs may simply not fit together.
  function reasoning(p,at){
    const beat=strip(p,at).indexOf(null);
    if(beat<0)return {beat,options:[]};
    if(!solve(p,at).length){
      const {move}=advice(p,at),remaining={...at};delete remaining[move];
      return {move,recoverable:!!move&&solve(p,remaining).length>0};
    }
    const uncovered=partial=>{
      const cells=strip(p,partial),cover=new Set();
      for(const b of p.birds)if(partial[b]===undefined)
        for(const o of spots(p,partial,b))for(const i of sung(p,b,o))cover.add(i);
      return cells.flatMap((b,i)=>!b&&!cover.has(i)?[i]:[]);
    };
    const options=[];
    for(const b of p.birds)if(at[b]===undefined){
      const fits=spots(p,at,b).filter(o=>sung(p,b,o).includes(beat));
      if(!fits.length)continue;
      let viable=0,gap=null;
      for(const o of fits){
        const next={...at,[b]:o};
        if(solve(p,next).length){viable++;continue;}
        const missing=uncovered(next);
        gap=gap===null?missing:gap.filter(i=>missing.includes(i));
      }
      options.push({bird:b,fits:fits.length,viable,gap:gap?.[0]??null});
    }
    return {beat,options};
  }
  // Restore legal moves, including dead ends that the player may want to undo.
  function validate(p,raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const at={};
    for(const [b,o] of Object.entries(raw)){
      if(!p.birds.includes(b)||!spots(p,at,b).includes(o))return null;
      at[b]=o;
    }
    return at;
  }
  const restore=(p,raw)=>{const at=validate(p,raw);return at&&!full(p,at)?at:null;};
  // An archive is not a hint: it must be the complete, legal score the player saved.
  const restoreComplete=(p,raw)=>{
    const at=validate(p,raw);
    return at&&full(p,at)&&p.birds.length-Object.keys(at).length===p.spare?at:null;
  };
  return {birds,places,puzzles,experts,sung,strip,spots,full,solve,advice,reasoning,restore,restoreComplete};
})();
if(typeof module!=='undefined')module.exports=DawnChorus;

// Several of the game's own 3D birds on one branch, each with its own flight.
function makeRoost({Scene,Camera,Sky,Sun,Geometry,Attribute,Mesh,Material,renderer,loadBird,path,ease}){
  const world=new Scene(), camera=new Camera(30,2,.002,20), flock=new Map();
  world.add(new Sky(16514000,5666195,2.35));
  for(const [d,at,k] of [[16768164,[-1.3,1.55,1.6],3.6],[11198438,[.8,.9,-.85],4],[15649684,[-.8,.5,.9],1.3]]){
    const l=new Sun(d,k);l.position.set(...at);world.add(l);
  }
  const branch=new Mesh(new Geometry(),new Material({vertexColors:true,side:2}));world.add(branch);
  { // a mossy branch, lit from above
    const p=[],c=[],ix=[],n=90,m=12;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const x=(i/n-.5)*2.4,a=j/m*Math.PI*2,bark=Math.sin(i*2.3+j*4.1)*.5+Math.sin(i*.7-j*2.2)*.5;
      const r=.0125+.0016*Math.sin(x*17)+.0011*bark, top=Math.max(0,Math.sin(a));
      const l=.16+.62*top+.10*bark, moss=top>.55&&Math.sin(x*31+j)>-.2?1:0;
      p.push(x,-.0125+r*Math.sin(a)+.002*Math.sin(x*6)-.002,r*Math.cos(a));
      c.push(l*(moss?.30:.36),l*(moss?.40:.24),l*(moss?.13:.15));
      if(i<n&&j<m){const q=i*(m+1)+j;ix.push(q,q+m+1,q+1,q+1,q+m+1,q+m+2);}
    }
    const g=new Geometry();g.setAttribute('position',new Attribute(p,3));g.setAttribute('color',new Attribute(c,3));g.setIndex(ix);
    branch.geometry=g;
  }
  // On a painted sill there is no branch, and each bird has a soft shadow at its feet.
  const shade=new Geometry();
  {
    const p=[0,0,0],c=[0,0,0,.6],ix=[],m=24;
    for(let j=0;j<m;j++){
      const a=j/m*Math.PI*2;p.push(Math.cos(a)*.036,Math.sin(a)*.0055,0);c.push(0,0,0,0);ix.push(0,j+1,(j+1)%m+1);
    }
    shade.setAttribute('position',new Attribute(p,3));shade.setAttribute('color',new Attribute(c,4));shade.setIndex(ix);
    shade.computeVertexNormals();
  }
  let sill=null;
  let seats=1, frame=0, view=null;
  // The big birds are drawn a little smaller so that everybody fits on the branch.
  const gap=.128, size={woodpigeon:.64,magpie:.74,jay:.74,woodpecker:.84,starling:.88,thrush:.9};
  async function arrive(id,seat,still){
    leaveNow(id);
    const bird={seat,state:'waiting',since:0,singing:false};flock.set(id,bird);
    const v=await loadBird(id);
    if(flock.get(id)!==bird)return;
    Object.assign(bird,{root:v.sculpt.root,pose:v.sculpt.pose,profile:v.recipe.profile||[1.32,2.2,.103,.03,1,.5,0,0,0],state:still?'perched':'flight',since:performance.now()});
    bird.root.scale.setScalar(size[id]||1);world.add(bird.root);
    bird.shade=new Mesh(shade,new Material({vertexColors:true,transparent:true,depthWrite:false,side:2}));
    bird.shade.scale.setScalar(size[id]||1);bird.shade.visible=false;world.add(bird.shade);
  }
  function leaveNow(id){const b=flock.get(id);if(b?.root)world.remove(b.root,b.shade);flock.delete(id);}
  function depart(id,still){
    const b=flock.get(id);if(!b)return;
    if(!b.root||still)return leaveNow(id);
    b.state='away';b.since=performance.now();b.singing=false;
  }
  function frameUp(){
    // The canvas reaches above the birds' own strip, so nobody is cut off flying in.
    const canvas=renderer.domElement, sky=canvas.closest('.sky');if(!canvas.clientWidth||!sky?.clientHeight)return false;
    const across=canvas.clientWidth, tall=sky.clientHeight;
    camera.aspect=across/tall;
    const width=Math.max(.42,seats*gap+.11)/(sill?.share||1);
    const high=Math.max(.17,width/camera.aspect), d=high/2/Math.tan(Math.PI/12);
    camera.position.set(0,high*.40+.012,d);camera.lookAt(0,high*.40-.012,0);
    camera.setViewOffset(across,tall,0,tall-canvas.clientHeight,across,canvas.clientHeight);
    view={wide:high*camera.aspect,high,d,room:high*(canvas.clientHeight/tall-.1)};return true;
  }
  // How far down the picture the birds' feet are, from 0 to 1.
  function feet(){
    if(!frameUp())return null;
    const {high,d}=view,up=high*.40+.012,tilt=Math.atan(.024/d);
    return .5-(-up*Math.cos(tilt)+d*Math.sin(tilt))/(up*Math.sin(tilt)+d*Math.cos(tilt))/Math.tan(Math.PI/12)/2;
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(!frameUp())return;
    branch.visible=!sill;
    for(const [id,b] of flock){
      if(!b.root)continue;
      const x=(b.seat-(seats-1)/2)*gap-.026+(sill?sill.shift*view.wide:0);
      let t=(now-b.since)/1000;const [A,L]=b.profile;
      // Flights that would leave the top of the screen are flown a little lower.
      b.peak??=Math.max(...Array.from({length:21},(_,i)=>path(b.profile,A*i/20,true)[1]));
      const lift=Math.min(1,Math.max(.1,view.room-.15*(size[id]||1))/b.peak);
      if(b.state==='flight'&&t>=A){b.state='landing';b.since=now;t=0;}
      if(b.state==='landing'&&t>=L){b.state='perched';b.since=now;t=0;}
      if(b.state==='away'){
        if(t>=A){leaveNow(id);continue;}
        const [px,py,pz]=path(b.profile,A-t,true), k=ease(0,.45,t/A);
        b.root.position.set(x+px*k,py*k*lift,pz*k);b.pose('flight',t);
      }else if(b.state==='perched'){
        b.root.position.set(x,0,0);
        if(b.singing)b.pose('song',(now-b.sang)/1000+.25);else b.pose('landed',3.9+t);
      }else{
        const [px,py,pz]=path(b.profile,t,b.state==='flight');
        b.root.position.set(x+px,py*lift,pz);b.pose(b.state,t);
      }
      b.shade.visible=!!sill&&(b.state==='perched'||b.state==='landing'&&b.root.position.y<.004);
      b.shade.position.set(x+.012,-.001,-.02);
    }
    renderer.render(world,camera);
  }
  return {arrive,depart,lost:act=>renderer.domElement.addEventListener('webglcontextlost',act,{once:true}),
    sing(id,on){const b=flock.get(id);if(b&&b.singing!==on){b.singing=on;b.sang=performance.now();}},
    start(count){for(const id of [...flock.keys()])leaveNow(id);seats=count;if(!frame)frame=requestAnimationFrame(draw);},
    stop(){cancelAnimationFrame(frame);frame=0;for(const id of [...flock.keys()])leaveNow(id);},
    feet,rest(on){sill=on;},
    settled:()=>[...flock.values()].every(b=>b.state==='perched'),flock};
}

function mountStory({roost,host,release,record,still,showBird,settings,quit,key,say,focus,hear,stop,recordings,offlineVoiceNotice=()=>''}) {
  const {birds,places,puzzles,experts,sung,strip,spots,full,advice,reasoning}=DawnChorus, BEAT=400;
  const collection=document.querySelector('main.wrap');
  const stage=document.createElement('main');
  stage.id='story';stage.hidden=true;stage.tabIndex=-1;
  stage.setAttribute('aria-labelledby','story-title');
  stage.innerHTML='<article><header></header><h2 id="story-title"></h2><p class="line" aria-live="polite"></p><div class="sky"></div><div class="score"></div><footer></footer></article><p id="story-scan-status" class="sr" role="status" aria-live="polite" aria-atomic="true"></p>';
  document.body.append(stage);
  const get=selector=>stage.querySelector(selector);

  let solved=puzzles.map(()=>false), met=[], last=0, index=0, p=puzzles[0], at={}, held=null, run=0, saved=false;
  const drafts={},expertDrafts={},archive={},expertArchive={},expertKey=key&&key+':expert-v1';
  let expertMode=false,expertSolved=experts.map(()=>false),expertSaved=false,before=null,completion=null;
  const activeDrafts=()=>expertMode?expertDrafts:drafts;
  const activeArchive=()=>expertMode?expertArchive:archive;
  const activePuzzles=()=>expertMode?experts:puzzles;
  const progressTitle=()=>expertMode?'Expert '+(index+1)+' of '+experts.length:'Chorus '+(index+1)+' of '+puzzles.length;
  const puzzleTitle=()=>expertMode?p.name:places[p.place].name;
  try{
    const data=key&&JSON.parse(localStorage.getItem(key));
    if(data){
      solved=solved.map((_,i)=>data.solved?.[i]===true);
      met=Object.keys(birds).filter(b=>data.met?.includes?.(b));
      if(Number.isInteger(data.last)&&puzzles[data.last])last=data.last;
      puzzles.forEach((q,i)=>{
        const d=data.drafts?.[i], current=DawnChorus.restore(q,d?.at);
        if(current)drafts[i]={at:current,undo:DawnChorus.restore(q,d.undo)};
        const finished=solved[i]&&DawnChorus.restoreComplete(q,data.archive?.[i]);
        if(finished)archive[i]=finished;
      });
    }
    saved=!!key;
  }catch{}
  try{
    const data=expertKey&&JSON.parse(localStorage.getItem(expertKey));
    if(data){
      expertSolved=expertSolved.map((_,i)=>data.solved?.[i]===true);
      experts.forEach((q,i)=>{
        const d=data.drafts?.[i],current=DawnChorus.restore(q,d?.at);
        if(current)expertDrafts[i]={at:current,undo:DawnChorus.restore(q,d.undo)};
        const finished=expertSolved[i]&&DawnChorus.restoreComplete(q,data.archive?.[i]);
        if(finished)expertArchive[i]=finished;
      });
    }
    expertSaved=!!expertKey;
  }catch{}
  function save(){
    if(expertMode){
      try{if(expertKey)localStorage.setItem(expertKey,JSON.stringify({solved:expertSolved,drafts:expertDrafts,archive:expertArchive}));}catch{expertSaved=false;}
      return;
    }
    try{if(key)localStorage.setItem(key,JSON.stringify({solved,met,last,drafts,archive}));}catch{saved=false;}
  }
  const count=()=>solved.filter(Boolean).length;
  const low=b=>birds[b].name.toLowerCase();
  // Each garden has several paintings, so the view changes from one chorus to the next.
  const painting=(place,n)=>'art/scenes/'+places[place].scenes[n%places[place].scenes.length]+'.webp';
  function scene(place,n=0){
    stage.dataset.place=place;
    stage.style.setProperty('--scene','url("'+new URL(painting(place,n),document.baseURI)+'")');
    sill=places[place].sills?.[n%places[place].scenes.length]||null;
    lineUp();
  }
  // At a window the birds stand on the painted sill, so the picture is moved to meet their feet.
  let sill=null;
  function lineUp(){
    const box=get('.sky').getBoundingClientRect(), on=!!sill&&stage.classList.contains('playing')&&box.height>0;
    stage.style.setProperty('--over',Math.max(0,box.top)+'px');
    stage.classList.toggle('sill',on);
    if(!on)return roost?.rest(null);
    const [line,left,right]=sill, W=stage.clientWidth;
    let share=1,shift=0;
    for(let i=0;i<3;i++){ // the birds' size and the picture's size settle together
      roost?.rest({share,shift});
      const y=box.top+box.height*(roost?.feet()??1), h=Math.max(W/1.5,y/line), w=h*1.5;
      const x=Math.min(0,Math.max(W-w,W/2-w*(left+right)/2)), a=Math.max(0,x+w*left), b=Math.min(W,x+w*right);
      share=Math.min(1,(b-a)/W);shift=(a+b)/2/W-.5;
      stage.style.setProperty('--paint',x+'px '+(y-h*line)+'px/'+w+'px '+h+'px');
    }
  }
  new ResizeObserver(lineUp).observe(get('.sky'));
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const portrait=id=>{const i=el('img');i.decoding='sync';i.src='art/perch/'+id+'.webp';i.alt='';i.draggable=false;return i;};
  const pictures=Object.keys(birds).map(portrait); // loaded early, so no bird blinks in
  const spoken=b=>[...birds[b].song].map(c=>c==='x'?'sing':'rest').join(', ');
  const rhythm=b=>{
    const r=el('span','rhythm');r.style.setProperty('--bird',birds[b].colour);
    r.setAttribute('role','img');r.setAttribute('aria-label','Song pattern: '+spoken(b));
    for(const c of birds[b].song)r.append(el('i',c==='x'?'sing':''));
    return r;
  };

  function button(label,act,{bird,small,rule,id}={}){
    const b=el('button',small?'utility':bird?'bird':'');b.type='button';if(id)b.id=id;
    if(bird){b.append(portrait(bird));b.classList.toggle('out',at[bird]!==undefined);}
    b.append(el('span','',label));
    if(bird){const pattern=rhythm(bird);pattern.setAttribute('aria-hidden','true');b.append(pattern);}
    if(rule){b.append(el('small','',rule));b.dataset.note=label+'. Song pattern: '+spoken(bird)+'. '+rule;b.setAttribute('aria-label',b.dataset.note);}
    b.onclick=act;get('footer').append(b);return b;
  }
  function finish(line,first){
    focus(first);
    if(first.classList.contains('scanned'))stage.focus({preventScroll:true});
    say(line+' '+(first.getAttribute('aria-label')||first.dataset.note||first.textContent));
  }
  function page(kind,header,title,line,buttons,bird=null,sing=false){
    run++;stop();roost?.stop();held=null;
    stage.className=kind;get('.sky').replaceChildren();get('.score').replaceChildren();get('footer').replaceChildren();
    if(!bird)release();
    showBird(get('article'),bird,sing);
    get('header').textContent=header;get('h2').textContent=title;get('.line').textContent=line;
    for(const [label,act,small,id] of buttons)button(label,act,{small,id});
    finish([title,line].filter(Boolean).join('. '),get('footer').firstChild);
  }

  // ---- A chorus ----
  const seats=()=>p.birds.length+(p.pigeon.length?1:0);
  const silent=()=>strip(p,at).filter(b=>!b).length;
  const loose=()=>p.birds.filter(b=>at[b]===undefined);
  function state(){
    // An empty beat is always work left to do. It must never sound like the aim.
    const n=silent(),out=loose(),w=out.length,fits=out.some(b=>spots(p,at,b).length);
    const left=(n===1?'1 empty beat':n+' empty beats')+' still to fill';
    // With one bird left over and beats still empty, the spare bird is on the branch.
    const spare=!p.spare?'':w===1?' The bird you do not need is already singing.':' You will not need one of your '+p.birds.length+' birds.';
    if(!fits)return left+', but '+(w===1?'the '+low(out[0])+' does not fit.':'none of the waiting birds fit.')+(w===1&&spare||' Move a bird that is already singing.');
    return left+'. '+(spare?spare.trim():(w===1?'1 bird is':w+' birds are')+' waiting.');
  }
  function board(line){
    stage.className='playing'+(p.round?' round':'');stage.style.setProperty('--seats',p.birds.length);scene(p.place,p.n);
    get('header').textContent=progressTitle()+((expertMode?expertSaved:saved)?'':' · Not saved on this device');
    get('h2').textContent=puzzleTitle();get('.line').textContent=line;
  }
  function score(){
    const box=get('.score'),cells=strip(p,at);
    // Long songs take two rows on a phone, so that every beat is big enough to touch.
    const half=Math.ceil(p.beats/2), row=i=>i<half?0:1, put=(e,i)=>{
      for(const [k,v] of [['--col',i+1],['--col2',i%half+1],['--row2',row(i)+1]])e.style.setProperty(k,v);
    };
    box.replaceChildren();box.style.setProperty('--beats',p.beats);box.style.setProperty('--half',half);
    box.dataset.progress=(cells.filter(Boolean).length)+' / '+p.beats+' beats filled';
    cells.forEach((b,i)=>{
      const c=el('span','beat'+(b?' full':'')+(p.pigeon.includes(i)?' fixed':''));put(c,i);
      c.dataset.number=i+1;
      c.title='Beat '+(i+1)+': '+(b?birds[b].name:'empty')+(p.pigeon.includes(i)?' (fixed)':'');
      if(b){c.style.setProperty('--bird',birds[b].colour);c.append(portrait(b));}
      box.append(c);
    });
    box.setAttribute('role',held?'group':'img');
    box.setAttribute('aria-label',held?'Beats':cells.map((b,i)=>(i+1)+' '+(b?birds[b].name:'empty')+(p.pigeon.includes(i)?' (fixed)':'')).join(', '));
    if(!held)return;
    for(const o of spots(p,at,held)){
      const b=el('button','spot');b.type='button';put(b,o);b.style.setProperty('--bird',birds[held].colour);
      b.dataset.note='Beat '+(o+1);
      const singing=sung(p,held,o).map(i=>i+1);
      b.setAttribute('aria-label',b.dataset.note+'. Sings on '+(singing.length===1?'beat ':'beats ')+singing.join(', ')+'.');
      // The preview shows every beat this bird would take, round the end if need be.
      for(const i of sung(p,held,o)){const g=el('i','ghost');g.style.setProperty('--step',i-o);g.style.setProperty('--step2',i%half-o%half);g.style.setProperty('--down',row(i)-row(o));b.append(g);}
      b.onclick=()=>place(o);box.append(b);
    }
  }
  // Without 3D, painted birds stand in a row instead.
  function painted(){
    if(roost)return;
    const sky=get('.sky');sky.replaceChildren();
    for(const b of [...p.birds,...(p.pigeon.length?['woodpigeon']:[])]){
      const i=portrait(b);i.dataset.bird=b;i.classList.toggle('gone',b!=='woodpigeon'&&at[b]===undefined);sky.append(i);
    }
  }
  function perch(){
    if(!roost)return painted();
    release();showBird(get('article'),null);host(get('.sky'));roost.start(seats());
    if(p.pigeon.length)roost.arrive('woodpigeon',p.birds.length,true);
    for(const b of p.birds)if(at[b]!==undefined)roost.arrive(b,p.birds.indexOf(b),true);
  }
  // If the graphics card gives up, carry on with the painted birds.
  roost?.lost(()=>{roost.stop();roost=null;release();if(stage.classList.contains('playing'))painted();});

  // Unbroken stretches of a bird's song, as [first beat, length].
  function runs(b,start){
    const out=[];
    [...birds[b].song].forEach((c,i)=>{
      if(c!=='x')return;
      const prev=out.at(-1);
      if(prev&&prev[0]+prev[1]===start+i)prev[1]++;else out.push([start+i,1]);
    });
    return out;
  }
  const sound=(b,length)=>record(b,length*BEAT/1000);
  function solo(b){
    const own=run;
    for(const [i,n] of runs(b,0))setTimeout(()=>{if(own===run)sound(b,n);},i*BEAT);
  }
  function open(i,mode=expertMode){
    expertMode=mode;index=i;if(!expertMode)last=i;
    const list=activePuzzles(),draft=activeDrafts()[i];p=list[i];at={...draft?.at};before=null;held=null;completion=null;save();
    if(list[i+1])new Image().src=painting(list[i+1].place,list[i+1].n); // ready for the next one
    stage.className='playing';perch();
    if(expertMode)return ready(state()+' The beats go round in a loop: after beat '+p.beats+' comes beat 1.');
    ready(draft?state():p.n===0?places[p.place].idea:i===3?'The woodpigeon has already started, and will not move. Fill every empty beat around it.'
      :state()+(p.round?' The beats go round in a loop: after beat '+p.beats+' comes beat 1.':''));
  }
  function ready(line=state(),more=false){
    run++;stop();held=null;board(line);score();get('footer').replaceChildren();
    // Waiting birds stay first so a player can keep placing birds with fewer
    // scan steps; the highlight resets to the next waiting bird after a move.
    for(const b of [...loose(),...p.birds.filter(b=>at[b]!==undefined)])
      button(birds[b].name,()=>lift(b),{bird:b,rule:at[b]===undefined?'Waiting':'Comes in on '+(at[b]+1)});
    button('Listen',()=>chorus(false),{small:true});
    const hintButton=button(more?'Stronger hint':'Hint',more?strongerHint:hint,{small:true});
    button('Menu',pause,{small:true});
    // The gentle hint offers a deliberate second choice at the same scan stop.
    finish(line,more?hintButton:get('footer').firstChild);
  }
  function remember(undo){
    activeDrafts()[index]={at:{...at},undo};
    before=null;
    save();
  }
  function cancel(){
    const b=held;
    at=before;before=null;
    if(at[b]!==undefined){roost?.arrive(b,p.birds.indexOf(b),still());painted();}
    ready();
  }
  function lift(b){
    before={...at};
    const was=at[b];delete at[b];
    if(was!==undefined){roost?.depart(b,still());painted();}
    if(!spots(p,at,b).length){ready('There is no room for the '+low(b)+'. Move another bird first.');solo(b);return;}
    run++;stop();held=b;
    const line='When does the '+low(b)+' come in?'+(p.round?' After beat '+p.beats+', its song carries on from beat 1.':'');
    board(line);score();get('footer').replaceChildren(el('p','ask',birds[b].name),rhythm(b));
    button(was===undefined?'Not yet':'Cancel move',cancel,{small:true});
    if(was!==undefined)button('Send it away',()=>{remember(before);ready();},{small:true});
    finish(line,get('.spot'));solo(b);
  }
  function place(o){
    const b=held;at[b]=o;held=null;
    roost?.arrive(b,p.birds.indexOf(b),still());painted();
    if(full(p,at)){
      // Save the player's actual arrangement and award completion before audio.
      // Reloading or leaving during the performance must not lose the score.
      complete();
      score();chorus(true);return;
    }
    if(before[b]!==o)remember(before);
    ready();solo(b);
  }
  function complete(){
    const arrangement=DawnChorus.restoreComplete(p,at);
    if(!arrangement)return;
    activeArchive()[index]=arrangement;
    delete activeDrafts()[index];before=null;
    if(expertMode)expertSolved[index]=true;
    else{
      const first=!solved[index];solved[index]=true;
      const fresh=[...p.birds,...(p.pigeon.length?['woodpigeon']:[])].filter(b=>!met.includes(b)&&(b==='woodpigeon'||at[b]!==undefined)).at(-1);
      met.push(...p.birds.filter(b=>!met.includes(b)));
      if(p.pigeon.length&&!met.includes('woodpigeon'))met.push('woodpigeon');
      completion={fresh,finished:first&&puzzles.every((q,i)=>q.place!==p.place||solved[i])};
    }
    save();
  }
  async function chorus(won,replaying=false){
    run++;stop();const own=run;
    board(won?'Every beat is filled.':'Listen for the empty beats.');score();
    get('footer').replaceChildren(el('span','listening','Listen'));
    if(replaying){const stopButton=button('Stop listening',review,{small:true});finish('Listening to your saved chorus.',stopButton);}
    else focus(stage);
    const wait=ms=>new Promise(go=>setTimeout(()=>{if(own===run)go();},ms));
    if(won)for(let i=0;roost&&i<40&&!roost.settled();i++)await wait(120);
    const starts=p.pigeon.map(i=>[i,1,'woodpigeon']);
    for(const b of p.birds)if(at[b]!==undefined)for(const [i,n] of runs(b,at[b])){
      const s=i%p.beats, room=Math.min(n,p.beats-s);
      starts.push([s,room,b]);
      if(room<n)starts.push([0,n-room,b]); // a song that goes round the end
    }
    const cells=strip(p,at), marks=[...stage.querySelectorAll('.beat')], cast=[...p.birds,'woodpigeon'];
    for(let round=0;round<(won?2:1);round++)for(let i=0;i<p.beats;i++){
      for(const [s,n,b] of starts)if(s===i)sound(b,n);
      marks.forEach((m,j)=>m.classList.toggle('now',j===i));
      for(const b of cast){roost?.sing(b,cells[i]===b);get('.sky [data-bird='+b+']')?.classList.toggle('singing',cells[i]===b);}
      await wait(BEAT);
    }
    marks.forEach(m=>m.classList.remove('now'));
    for(const b of cast){roost?.sing(b,false);get('.sky [data-bird='+b+']')?.classList.remove('singing');}
    if(replaying)review();else if(won)win();else ready();
  }
  function win(){
    if(expertMode){
      const quiet=loose(),line='Expert chorus complete. '+(quiet.length?'The '+low(quiet[0])+' was the spare bird. ':'')+'Nobody sang over anybody.';
      board(line);get('footer').replaceChildren();
      button('Expert choruses',expertShelf);
      button('Hear it again',()=>chorus(true),{small:true});
      button('Main menu',menu,{small:true});
      finish(line,get('footer').firstChild);return;
    }
    // Only a newly completed story arrangement can reveal a new fact or letter.
    const {fresh,finished}=completion||{};completion=null;
    const quiet=loose();
    const line=fresh?birds[fresh].fact:quiet.length?'You did not need the '+low(quiet[0])+'. Nobody sang over anybody.':'Nobody sang over anybody. That is a dawn chorus.';
    board(line);get('footer').replaceChildren();
    if(finished&&p.place<3)button('Read the clockmaker’s note',()=>letter(p.place));
    else if(finished)button('Listen at the window',ending);
    else button('Next chorus',forward);
    if(fresh)button('Hear a real '+low(fresh),()=>hear(fresh,board));
    button('Hear it again',()=>chorus(true),{small:true});
    button('Menu',pause,{small:true});
    finish(line,get('footer').firstChild);
  }
  function hint(){
    const {beat,able,move}=advice(p,at);
    if(move)return ready('The '+low(move)+' cannot stay where it is. Something else needs that room.',true);
    const names=able.map(b=>'the '+low(b));
    ready('Look at beat '+(beat+1)+'. '+(able.length===1?'Only '+names[0]+' can fill it.'
      :names.slice(0,-1).join(', ').replace(/^t/,'T')+' or '+names.at(-1)+' could fill it. Who leaves room for the rest?'),true);
  }
  function strongerHint(){
    const {beat,options,move,recoverable}=reasoning(p,at);
    if(move)return ready(recoverable
      ?'No chorus can finish as it stands. Taking the '+low(move)+' out leaves a possible finish.'
      :'No chorus can finish as it stands. Try moving the '+low(move)+'; more than one bird may need to move.');
    if(beat<0)return ready('Every beat is filled.');
    const viable=options.filter(o=>o.viable),rejected=options.filter(o=>!o.viable);
    const names=viable.map(o=>'the '+low(o.bird));
    let line='Beat '+(beat+1)+': '+(names.length===1?'only '+names[0]:names.slice(0,-1).join(', ')+' or '+names.at(-1))+' can lead to a complete chorus.';
    // Give one specific, sound reason when a rejected bird always leaves
    // the same gap; otherwise explain the whole-score constraint.
    const blocked=rejected.find(o=>o.gap!==null);
    if(blocked)line+=' The '+low(blocked.bird)+' leaves beat '+(blocked.gap+1)+' impossible to fill.';
    else if(rejected.length)line+=' Other fits leave beats that cannot all be filled.';
    if(viable.some(o=>o.viable<o.fits))line+=' Some starts still lead to a dead end.';
    ready(line);
  }
  function forward(){
    if(expertMode)return expertShelf();
    const ahead=puzzles.findIndex((_,j)=>j>index&&!solved[j]), any=ahead<0?solved.indexOf(false):ahead;
    if(any<0)ending();else open(any);
  }

  // ---- Pages ----
  function letter(place){
    scene(place);
    page('page',places[place].name,'Tucked behind the perch',places[place].note,[['Go on',forward],['Main menu',menu,true]]);
  }
  function ending(){
    scene(0,2); // looking out from the sill, over the flowers
    page('page live','The window','It listens',
      'A wild nightingale lands on the sill and sings. The brass bird waits until it finishes. Then it answers. '+places[3].note,
      [['Choose a chorus',()=>shelf(3)],['Main menu',menu,true]],'nightingale',true);
  }
  function pause(){
    const back=()=>{if(full(p,at))return forward();stage.className='playing';perch();ready();};
    const work=activeDrafts();
    page('page',progressTitle(),puzzleTitle(),'Your birds will wait for you.',[
      [full(p,at)?(expertMode?'Back to expert choruses':'Next chorus'):'Back to the chorus',back],
      ...(work[index]?.undo?[['Undo last move',()=>{at=work[index].undo;remember(null);back();}]]:[]),
      ...(Object.keys(at).length&&(!expertMode||!full(p,at))?[['Start again',()=>{delete work[index];open(index);}]]:[]),
      ...(expertMode?(full(p,at)?[]:[['Expert choruses',expertShelf]]):[['Choose a chorus',()=>shelf(p.place)]]),['Main menu',menu]]);
  }
  // Selecting a solved score opens a read-only performance page. The unfinished
  // draft (if any) is separate; listening neither advances nor rewrites progress.
  function selectScore(i,mode){
    expertMode=mode;
    if(!activeArchive()[i])return open(i,mode);
    index=i;p=activePuzzles()[i];at={...activeArchive()[i]};held=null;before=null;completion=null;
    stage.className='playing';perch();review();
  }
  function review(){
    run++;stop();held=null;
    for(const b of [...p.birds,'woodpigeon']){roost?.sing(b,false);get('.sky [data-bird='+b+']')?.classList.toggle('singing',false);}
    const line='Your saved chorus. Listen to the birds as you arranged them, or try the puzzle again.';
    board(line);score();get('footer').replaceChildren();
    button('Listen to saved chorus',()=>chorus(true,true));
    button(activeDrafts()[index]?'Resume puzzle':'Solve again',()=>open(index,expertMode),{small:true});
    button('Back',()=>expertMode?expertShelf():shelf(p.place),{small:true});
    finish(line,get('footer').firstChild);
  }
  function shelf(place){
    expertMode=false;scene(place);
    page('page shelf',count()+' of '+puzzles.length+' choruses sung',places[place].name,places[place].idea,[
      ...puzzles.flatMap((q,i)=>q.place===place?[['Chorus '+(i+1)+(archive[i]?' ✓ · Saved':solved[i]?' ✓':''),()=>selectScore(i,false)]]:[]),
      ['Next garden',()=>shelf((place+1)%places.length),true],['Main menu',menu,true]]);
  }
  function expertShelf(){
    expertMode=true;scene(3,1);
    page('page shelf',expertSolved.filter(Boolean).length+' of '+experts.length+' expert choruses sung',
      'Expert choruses','One spare bird, fixed woodpigeon beats and songs that loop. No time limits.',[
      ...experts.map((q,i)=>[q.name+(expertArchive[i]?' ✓ · Saved':expertSolved[i]?' ✓':expertDrafts[i]&&Object.keys(expertDrafts[i].at).length?' · Resume':''),()=>selectScore(i,true)]),
      ['Main menu',menu,true]]);
  }
  function setup(){
    page('page','','Settings',offlineVoiceNotice(),[...settings().map(b=>[b.textContent,()=>{b.click();setup();}]),['Recording credits',()=>credits(0)],['Main menu',menu]]);
  }
  // Who recorded the birds. The licences ask for this, so it must stay easy to reach.
  function credits(n){
    const each=4, last=Math.ceil(recordings.length/each);
    page('page credits','','Recording credits',n<last
      ?recordings.slice(n*each,n*each+each).map(b=>b.name+': '+b.author+' ('+b.license+').').join('\n')
      :'Every recording was shortened and cleaned up, and keeps its own licence. Sources, licences and model credits are listed in full at:\n'+new URL('CREDITS.txt',document.baseURI).href.replace(/^https?:\/\//,''),
      [[n<last?'More credits':'First page',()=>credits(n<last?n+1:0)],['Settings',setup,true],['Main menu',menu,true]]);
  }
  function menu(){
    expertMode=false;
    const started=count()>0||!!drafts[last];
    scene(1,1); // the little shelter at sunrise
    const go=()=>{
      if(drafts[last]||!solved[last])return open(last,false);
      const i=solved.indexOf(false);
      if(i<0)shelf(0);else open(i,false);
    };
    page('title-screen','','Dawn Chorus',
      [started?count()+' of '+puzzles.length+' choruses sung.':'The clockmaker’s bird sings over everybody. Learn how the garden takes turns.',offlineVoiceNotice()].filter(Boolean).join(' '),[
      [started?'Continue Story':'Start Story',go],
      ['Choose a chorus',()=>shelf(puzzles[last].place)],
      ['Expert choruses',expertShelf],
      ['Settings',setup],
      ...(quit?[['Exit to Hub',quit]]:[])],'robin',true);
    get('h2').innerHTML='Dawn <br><em>Chorus</em>';
  }
  document.addEventListener('keydown',event=>{
    if(stage.hidden||event.key!=='Escape')return;
    event.preventDefault();
    if(held)cancel();else menu();
  });
  return ()=>{collection.inert=true;collection.setAttribute('aria-hidden','true');stage.hidden=false;menu();};
}
