// The Birdsong Wire. The robin sings on the left, each bird on the wire changes
// the song in its own way, and the brass nightingale hears whatever comes out.
// Songs are strings with one letter per note: R(ise), H(old), T(rill).
const ClockworkStory = (() => {
  const notes = {R:'Rise', H:'Hold', T:'Trill'};
  const birds = {
    blackbird:{name:'Blackbird', rule:'Sings it backwards', sing:s=>[...s].reverse().join(''),
      fact:'Real blackbirds sing at dusk from rooftops and treetops.'},
    greattit:{name:'Great tit', rule:'Last note twice', sing:s=>s+s.slice(-1),
      fact:'A real great tit rings out two notes that sound like “teacher, teacher”.'},
    dunnock:{name:'Dunnock', rule:'Skips the first note', sing:s=>s.slice(1),
      fact:'A real dunnock sings a short, hurried warble, often from the top of a hedge.'},
    wren:{name:'Wren', rule:'Turns Hold into Trill', sing:s=>s.replaceAll('H','T'),
      fact:'A real wren is tiny and very loud, with a fast trill in its song.'},
    thrush:{name:'Song thrush', rule:'Whole song twice', sing:s=>s+s,
      fact:'A real song thrush repeats each phrase a few times before trying a new one.'},
    magpie:{name:'Magpie', rule:'Steals every Trill', sing:s=>s.replaceAll('T',''),
      fact:'Real magpies are not thieves. In tests, they kept away from shiny things.'}
  };
  // wire: a bird's id is already perched there, null is an empty perch.
  // robin: the opening song, or a number when the player writes that many notes.
  const L = (robin,wire,tray,goal)=>({robin,wire:wire.split(' ').filter(Boolean).map(b=>b==='_'?null:b),
    tray:tray.split(' ').filter(Boolean),goal});
  const places = [
    {name:'The orchard', note:'“It has heard every bird in the orchard. It has never sung a note.”', songs:[
      L('RH','_','blackbird','HR'),
      L('RT','_','blackbird greattit','RTT'),
      L('RH','_ _','blackbird greattit','HRR'),
      L(3,'blackbird','','THR'),
      L('RHR','_ _','blackbird greattit','RRHR'),
      L(2,'greattit blackbird','','TTR')]},
    {name:'The water garden', note:'“I gave it a better spring, then a better throat. Still nothing.”', songs:[
      L('RHT','_','blackbird greattit dunnock','HT'),
      L('RHR','_ _','blackbird greattit dunnock','RH'),
      L('RH','_','blackbird dunnock wren','RT'),
      L(3,'wren dunnock','','TR'),
      L('RHR','_ wren _','blackbird greattit dunnock','RRTR'),
      L('RHT','_ _ _','blackbird greattit dunnock','THH')]},
    {name:'The aviary', note:'“The wild one came to the window tonight. My bird turned its head.”', songs:[
      L('RH','_','greattit wren thrush','RHRH'),
      L('RHT','_ _','blackbird dunnock thrush','HTRHT'),
      L('RTH','_','blackbird dunnock magpie','RH'),
      L('HRHT','_ _','dunnock wren magpie','TRT'),
      L(2,'thrush dunnock','','HRH'),
      L('RH','_ _ _','blackbird greattit thrush magpie','HHRHR')]},
    {name:'The observatory', note:'“I spent thirty years teaching it to sing. I should have taught it to listen.”', songs:[
      L('RHH','_ magpie _','blackbird greattit wren','TTR'),
      L(3,'dunnock greattit blackbird','','HHT'),
      L('TRHT','_ _ _','blackbird greattit dunnock wren magpie','HHR'),
      L('TRHR','_ _ _ _','blackbird greattit dunnock magpie','RHH'),
      L('RTR','_ _ _ _','blackbird greattit dunnock thrush magpie','RRTRT'),
      L(2,'','','TH')]}
  ];
  const songs = places.flatMap((p,place)=>p.songs.map((s,n)=>({...s,place,n})));
  const writes = s=>typeof s.robin==='number';
  const slots = s=>writes(s)?s.robin:s.wire.filter(b=>!b).length;
  const options = (s,picks)=>picks.length>=slots(s)?[]:
    writes(s)?Object.keys(notes):s.tray.filter(b=>!picks.includes(b));

  // Everything visible follows from the picks: who is perched, and each song so far.
  function state(s,picks){
    const complete=picks.length===slots(s);
    const start=writes(s)?picks.join(''):s.robin;
    let song=writes(s)&&!complete?null:start, k=0;
    const wire=s.wire.map(fixed=>{
      const bird=fixed||(writes(s)?null:picks[k++])||null;
      song=bird&&song!==null?birds[bird].sing(song):null;
      return {bird,fixed:!!fixed,song};
    });
    const heard=complete?song:null;
    return {start,wire,complete,heard,solved:complete&&heard===s.goal};
  }
  // A pick that keeps the puzzle solvable, or null when the picks so far cannot work.
  function next(s,picks){
    if(state(s,picks).complete)return state(s,picks).solved?'':null;
    return options(s,picks).find(o=>next(s,[...picks,o])!==null)??null;
  }
  return {notes,birds,places,songs,writes,slots,options,state,next};
})();
if(typeof module!=='undefined')module.exports=ClockworkStory;

function mountStory({showBird,settings,quit,key,say,focus,leave,hear,stop,tone}) {
  const {notes,birds,places,songs,writes,options,state,next}=ClockworkStory;
  const collection=document.querySelector('main.wrap');
  const stage=document.createElement('main');
  stage.id='story';stage.hidden=true;stage.tabIndex=-1;
  stage.setAttribute('aria-labelledby','story-title');
  stage.innerHTML='<article><header></header><h2 id="story-title"></h2><p class="line" aria-live="polite"></p><div class="wire"></div><footer></footer></article>';
  document.body.append(stage);
  const get=selector=>stage.querySelector(selector);

  let solved=songs.map(()=>false), met=[], last=0, index=0, picks=[], saved=false, run=0;
  try{
    const data=key&&JSON.parse(localStorage.getItem(key));
    if(data){
      solved=solved.map((_,i)=>data.solved?.[i]===true);
      met=Object.keys(birds).filter(b=>data.met?.includes?.(b));
      if(songs[data.last])last=data.last;
    }
    saved=!!key;
  }catch{}
  function save(){
    try{if(key)localStorage.setItem(key,JSON.stringify({solved,met,last}));}catch{saved=false;}
  }

  const words=s=>s?[...s].map(n=>notes[n]).join(', '):'nothing at all';
  const el=(tag,className,text)=>{
    const e=document.createElement(tag);
    if(className)e.className=className;
    if(text)e.textContent=text;
    return e;
  };
  const image=src=>{
    const i=el('img');i.decoding='sync';i.src=src;i.alt='';i.draggable=false;return i;
  };
  const picture=id=>image('art/perch/'+id+'.webp');
  // The wire is redrawn after every note. Its pictures are kept, so no bird blinks.
  const perched={nightingale:image('art/clockwork-bird.webp')};
  for(const id of ['robin',...Object.keys(birds)])perched[id]=picture(id);
  function phrase(song,className=''){
    const row=el('span','phrase '+className);
    row.dataset.length=song.length>5?'long':'short';
    for(const n of song)row.append(Object.assign(el('i'),{className:n==='?'?'blank':'chirp '+notes[n]}));
    row.setAttribute('role','img');
    row.setAttribute('aria-label',song.includes('?')?'Not written yet':words(song));
    return row;
  }
  const waiter=()=>{const own=run;return ms=>new Promise(go=>setTimeout(()=>{if(own===run)go();},ms));};

  function show(kind,header,title,line,buttons,bird=null,sing=false){
    stop();run++;
    stage.className=kind;
    showBird(get('article'),bird,sing);
    get('header').textContent=header+(saved||kind==='title-screen'?'':(header?' · ':'')+'Not saved on this device');
    get('h2').textContent=title;
    get('.line').textContent=line;
    get('.wire').replaceChildren();
    controls(buttons,[title,line].filter(Boolean).join('. '));
  }
  function controls(buttons,spoken){
    stage.classList.remove('busy');
    const footer=get('footer');footer.replaceChildren();
    for(const {label,run:act,bird,note,rule,small,id} of buttons){
      const b=el('button',small?'utility':bird?'bird':note?'tone':'');
      b.type='button';if(id)b.id=id;
      if(bird)b.append(picture(bird));
      if(note)b.append(el('i','chirp '+label));
      b.append(el('span','',label));
      if(rule){b.append(el('small','',rule));b.dataset.note=label+'. '+rule;}
      b.onclick=act;footer.append(b);
    }
    focus(footer.firstChild);
    if(footer.firstChild.classList.contains('scanned'))stage.focus({preventScroll:true});
    // The scanner names each choice as it lights up, so only the scene is read here.
    say(spoken+'. '+(footer.firstChild.dataset.note||buttons[0].label));
  }
  const small=(label,act,id)=>({label,run:act,small:true,id});

  // ---- The wire ----
  function draw(hideFrom=Infinity){
    const s=songs[index], now=state(s,picks), wire=get('.wire');
    wire.replaceChildren();
    wire.style.setProperty('--stations',s.wire.length+2);
    wire.dataset.stations=s.wire.length+2;
    const station=(className,song,body,name,rule)=>{
      const e=el('div','station '+className);
      const plate=el('div','plate');
      if(song)plate.append(song);
      const perch=el('div','perch');perch.append(body);
      const label=el('div','label');label.append(el('b','',name));
      if(rule)label.append(el('small','',rule));
      e.append(plate,perch,label);wire.append(e);return e;
    };
    const opening=writes(s)?now.start.padEnd(s.robin,'?'):s.robin;
    station('robin',phrase(opening),perched.robin,'Robin',writes(s)?'You write the song':'');
    const empty=now.wire.findIndex(w=>!w.bird);
    now.wire.forEach((w,i)=>{
      const song=w.song!==null&&i<hideFrom?(w.song?phrase(w.song):el('span','silence','Silence')):null;
      station(w.bird?(w.fixed?'fixed':'placed'):i===empty?'empty here':'empty',song,
        w.bird?perched[w.bird]:el('span','gap',i===empty?'?':''),
        w.bird?birds[w.bird].name:i===empty?'Who sings here?':'Empty perch',
        w.bird?birds[w.bird].rule:'');
    });
    const goal=station('nightingale',phrase(s.goal,'goal'),perched.nightingale,'Nightingale',now.solved&&hideFrom===Infinity?'Has its song':'Needs this song');
    if(now.complete&&!now.solved&&hideFrom===Infinity){
      const heard=phrase(now.heard,'heard');
      [...heard.children].forEach((n,i)=>{if(now.heard[i]!==s.goal[i])n.classList.add('wrong');});
      goal.querySelector('.plate').append(now.heard?heard:el('span','silence','Silence'));
      goal.classList.add('missed');
      goal.querySelector('.label small').textContent='Heard the lower song';
    }
    if(now.solved&&hideFrom===Infinity)goal.classList.add('sings');
  }
  async function perform(station,wait,pace=430){
    const chips=[...station.querySelectorAll('.phrase:not(.heard) .chirp')];
    station.classList.add('singing');
    for(const chip of chips){
      const name=Object.values(notes).find(n=>chip.classList.contains(n));
      chip.classList.add('on');tone(name);
      await wait(pace);
      chip.classList.remove('on');
    }
    if(!chips.length)await wait(pace);
    station.classList.remove('singing');
    await wait(140);
  }
  const heading=i=>places[songs[i].place].name;
  const tally=i=>'Song '+(i+1)+' of '+songs.length;
  function board(line){
    get('header').textContent=tally(index)+(saved?'':' · Not saved on this device');
    get('h2').textContent=heading(index);
    get('.line').textContent=line;
  }
  // Controls stay hidden while birds sing, so a switch press cannot act on a moving scene.
  function busy(){
    stop();run++;stage.classList.add('busy');
    get('footer').replaceChildren(el('span','listening','Listen'));
    return waiter();
  }
  const task=s=>writes(s)
    ?(s.wire.length?'Write a song for the robin. The birds will change it on the way.':'The wire is empty. A wild nightingale sings from the hedge. Answer it.')
    :'The robin sings '+words(s.robin)+'. The nightingale needs '+words(s.goal)+'.';

  async function open(i){
    index=last=i;picks=[];save();
    showBird(get('article'),null);
    stage.className='playing';stage.dataset.place=songs[i].place;
    await listen();
  }
  async function listen(){
    const wait=busy(), s=songs[index];
    draw();
    board(writes(s)?'The nightingale needs this song.':'The robin sings.');
    await wait(350);
    const all=stage.querySelectorAll('.station');
    if(!writes(s))await perform(all[0],wait);
    board('The nightingale needs this song.');
    await perform(all[all.length-1],wait);
    ready();
  }
  function ready(line){
    stop();run++;
    stage.className='playing';stage.dataset.place=songs[index].place;
    const s=songs[index], now=state(s,picks);
    draw();
    const buttons=[];
    if(now.complete){
      buttons.push({label:writes(s)?'Change the last note':'Take back the '+birds[picks.at(-1)].name.toLowerCase(),run:undo});
      if(picks.length>1)buttons.push({label:'Start again',run:()=>{picks=[];ready();}});
      line??='Not yet. The nightingale heard '+words(now.heard)+'. It needs '+words(s.goal)+'.';
    }else{
      for(const o of options(s,picks))buttons.push(writes(s)
        ?{label:notes[o],note:true,run:()=>pick(o)}
        :{label:birds[o].name,bird:o,rule:met.includes(o)?birds[o].rule:'New bird',run:()=>pick(o)});
      if(picks.length)buttons.push(small('Undo',undo));
      if(!line){
        const before=now.wire.filter(w=>w.song!==null).at(-1);
        line=writes(s)&&picks.length?'You have written '+words(now.start)+'.'
          :picks.length&&before?birds[before.bird].name+' sings '+words(before.song)+'. The nightingale needs '+words(s.goal)+'.':task(s);
      }
    }
    buttons.push(small('Listen',listen),small('Hint',hint),small('Menu',pause));
    board(line);controls(buttons,line);
  }
  function undo(){picks.pop();ready();}
  function hint(){
    const s=songs[index], o=next(s,picks);
    if(o===null)ready(state(s,picks).complete||picks.length===1
      ?'Take back your last choice and try another.':'This start will not work. Use Undo to go back.');
    else ready(writes(s)?'Next, write '+notes[o]+'.':'Next, choose the '+birds[o].name.toLowerCase()+'.');
  }
  async function pick(o){
    const s=songs[index], before=state(s,picks);
    picks.push(o);
    const now=state(s,picks), wait=busy();
    if(writes(s)){
      draw(0);tone(notes[o]);
      board('You have written '+words(now.start)+'.');
      const mark=stage.querySelectorAll('.robin .chirp')[picks.length-1];
      mark.classList.add('on');
      await wait(now.complete?650:430);
      if(!now.complete)return ready();
      if(s.wire.length){board('The robin sings your song.');await perform(stage.querySelector('.robin'),wait);}
    }
    // Every bird that can now sing takes its turn, left to right.
    for(let i=0;i<now.wire.length;i++){
      const w=now.wire[i];
      if(w.song===null||before.wire[i].song!==null)continue;
      draw(i+1);
      board(birds[w.bird].name+'. '+birds[w.bird].rule+'.');
      if(!met.includes(w.bird)){met.push(w.bird);save();}
      const station=stage.querySelectorAll('.station')[i+1];
      station.classList.add('arrives');
      await wait(260);
      await perform(station,wait);
    }
    if(now.solved)return win(wait);
    ready();
  }
  async function win(wait){
    const s=songs[index], first=!solved[index];
    solved[index]=true;save();draw();
    board('The brass nightingale sings it back.');
    await perform(stage.querySelector('.nightingale'),wait);
    if(index===songs.length-1)return ending();
    // A bird that has just been learned gets its real voice and a true fact.
    const tested=s.wire.length===1&&picks.length===1&&!writes(s)&&picks[0];
    const line=tested?birds[tested].fact:'That is the song. The brass nightingale sings it back.';
    const finished=first&&places[s.place].songs.every((_,n)=>solved[songs.findIndex(x=>x.place===s.place&&x.n===n)]);
    const buttons=[{label:finished?'Read the clockmaker’s note':'Next song',run:finished?()=>letter(s.place):forward}];
    if(tested)buttons.push({label:'Hear a real '+birds[tested].name.toLowerCase(),run:()=>hear(tested,board)});
    buttons.push(small('Menu',pause));
    board(line);controls(buttons,line);
  }
  function forward(){
    const i=songs.findIndex((_,j)=>j>index&&!solved[j]);
    const any=i<0?solved.indexOf(false):i;
    if(any<0)ending();else open(any);
  }
  function letter(place){
    stage.dataset.place=place;
    show('page',places[place].name,'Tucked behind the perch',places[place].note,
      [{label:'Go on',run:forward},small('Main menu',menu)]);
  }
  function ending(){
    stage.dataset.place=3;
    show('page live','The observatory','It listens',
      'A wild nightingale lands on the sill. The brass bird waits until it finishes. Then it answers. '+places[3].note,
      [{label:'Choose a song',run:()=>shelf(3)},small('Main menu',menu)],'nightingale',true);
  }

  // ---- Menus ----
  function pause(){
    show('page',tally(index),heading(index),'Your place is kept.',[
      {label:'Back to the song',run:()=>solved[index]&&state(songs[index],picks).solved?forward():ready()},
      {label:'Choose a song',run:()=>shelf(songs[index].place)},
      {label:'Main menu',run:menu}]);
  }
  function shelf(place){
    stage.dataset.place=place;
    const own=songs.map((s,i)=>[s,i]).filter(([s])=>s.place===place);
    show('page shelf',solved.filter(Boolean).length+' of '+songs.length+' songs learned',places[place].name,'',[
      ...own.map(([,i])=>({label:'Song '+(i+1)+(solved[i]?' ✓':''),run:()=>open(i)})),
      small('Next garden',()=>shelf((place+1)%places.length)),small('Main menu',menu)]);
  }
  function setup(){
    show('page','','Settings','',[
      ...settings().map(b=>({label:b.textContent,run:()=>{b.click();setup();}})),
      {label:'Main menu',run:menu}]);
  }
  function exit(){stop();run++;stage.hidden=true;collection.inert=false;leave();}
  function menu(){
    const count=solved.filter(Boolean).length, started=count>0||met.length>0;
    stage.dataset.place=0;
    const go=()=>{
      if(!solved[last])return open(last);
      const i=solved.indexOf(false);
      if(i<0)shelf(0);else open(i);
    };
    show('title-screen','','The Clockwork Nightingale',
      started?count+' of '+songs.length+' songs learned.':'The clockmaker left you a bird that cannot sing. Teach it, with a little help from the garden.',[
      {label:started?'Continue Story':'Start Story',run:go},
      {label:'Choose a song',run:()=>shelf(songs[last].place)},
      {label:'Free play',run:exit,id:'free-play'},
      {label:'Settings',run:setup},
      ...(quit?[{label:'Exit to Hub',run:quit}]:[])],'robin');
    get('h2').innerHTML='<small>The</small> Clockwork<br><em>Nightingale</em>';
  }
  document.addEventListener('keydown',event=>{
    if(!stage.hidden&&event.key==='Escape'){event.preventDefault();menu();}
  });
  return ()=>{collection.inert=true;stage.hidden=false;menu();};
}
