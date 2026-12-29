// The garden's fictional rules. Calls use one letter per note internally.
const ClockworkStory = (() => {
  const notes = {R:'Rise', H:'Hold', T:'Trill'};
  const names = Object.values(notes);
  const sing = s => [...s].map(n=>notes[n]).join(' · ');
  const reverse = s => [...s].reverse().join('');
  const birds = {
    Blackbird:reverse,
    Thrush:s=>s,
    'Great tit':s=>s.at(-1).repeat(2)
  };
  const perches = {...birds, Dunnock:s=>s.slice(1)};
  const cases = [
    ['Answer the robin','robin','The birds trade places on the sill. The blackbird sings the robin’s notes backwards.',
      'Watch the last note of each reply.','Reverse the robin’s call.','Play Trill, then Hold.'],
    ['Behind the Hedge','greattit','Two steady notes. A great tit hops out of the hedge. A good question can tell three birds apart.',
      'Try two different notes.','Compare the reply with your last note.','Play Rise then Hold. Choose Great tit.'],
    ['The Echoing Well','blackbird','The bucket rises with a brass feather inside. Two reversals undo each other.',
      'Work backwards from the lock.','Each reversal swaps the ends.','First Trill, Hold, Rise. Then Rise, Hold, Trill.'],
    ['The Stolen Note','magpie','The magpie takes a pair of notes in exchange. The flower unfolds, revealing a tiny brass ear.',
      'Look at what the magpie took before.','Offer two matching notes before fixing the flower.','Play Hold twice. Then choose Trill.'],
    ['Three Perches','dunnock','The music runs along the wire. Three little claws release a spring. Order changes what each bird hears.',
      'The great tit must hear a Trill at the end.','Keep the middle Trill when the dunnock takes a note.','Choose Dunnock, Blackbird, Great tit.'],
    ['The Messenger','jackdaw','The jackdaw drops a key in your palm. The robin described two places with a single call.',
      'Read the robin’s report in order.','The first note marks the cat. Avoid that bed.','Distract at the left bed, then fetch from the right.'],
    ['The Impostor','starling','The starling steps out of its borrowed song. A familiar tune fooled you, but a new one gave it away.',
      'Try a call that changes when reversed.','Use different ends and compare the three replies.','Test Rise, Hold, Trill. Pick Middle.'],
    ['The Ninth Bird','nightingale','The brass bird opens its beak. It waits. From the hedge, a wild nightingale answers.',
      'Compare the first notes in each row.','Rows give the opening note. Columns give the ending.','Play Trill, then Hold.']
  ];
  function scene(i,s) {
    const step=s.step||0;
    const done = ()=>({done:true,feedback:cases[i][2]});
    const ask = (prompt,choices,act)=>({prompt,choices,act});
    const choose = (prompt,choices,correct,why)=>ask(prompt,choices,x=>x===correct?done():{feedback:why(x)});
    function play(prompt,n,resolve){
      const input=s.input||'';
      return ask(prompt+'\nYour call · '+(sing(input)||'Choose '+n+' notes'),
        input.length===n?['Play call']:names,x=>x==='Play call'?
          {input:'',...resolve(input)}:{input:input+x[0],feedback:''});
    }
    function match(prompt,target,transform=birds.Thrush,advance=done){
      return play(prompt,target.length,a=>{
        const heard=transform(a);
        if(heard===target)return advance();
        const k=[...heard].findIndex((n,j)=>target[j]!==n);
        return {feedback:'Heard '+sing(heard)+'. Note '+(k+1)+' needs '+notes[target[k]]+'.'};
      });
    }
    if(s.done)return {prompt:cases[i][2],choices:[]};
    switch(i){
      case 0:return play('The robin sings Hold, then Trill. Reply like the blackbird.',2,a=>a==='TH'?done():{
        feedback:a==='HT'?'You copied the robin. The blackbird swaps the order.':'Use the robin’s two notes. Start with the one you heard last.'
      });
      case 1:
        if(!step)return play('Who is behind the hedge? Blackbird reverses. Thrush copies. Great tit repeats the last note twice. Test a call.',2,a=>{
          const reply=birds['Great tit'](a);
          const possible=Object.keys(birds).filter(b=>birds[b](a)===reply);
          return {step:possible.length===1?1:0,trial:a,feedback:sing(a)+' → '+sing(reply)+'. '+(possible.length===1?'Only one rule fits.':'All three fit. Try a different call.')};
        });
        return choose('Who answered? '+sing(s.trial)+' → '+sing(birds['Great tit'](s.trial)),Object.keys(birds),'Great tit',x=>x+' would sing '+sing(birds[x](s.trial))+'.');
      case 2:return match((step?'A blackbird now reverses your call before it enters the well. ':'')+'The well reverses every call. The lock must hear Rise · Hold · Trill.','RHT',step?a=>reverse(reverse(a)):reverse,step?done:()=>({step:1,feedback:'The first bolt slides free.'}));
      case 3:
        if(step)return choose('The flower needs one of each note. Rise · ? · Hold. Which note goes in the gap?',names,'Trill',x=>x+' is already there.');
        return play('The magpie stole a note. It traded a cog for two red buttons and a pin for two blue beads. What call might tempt it?',2,a=>a[0]===a[1]?{step:1,feedback:'A matching pair! The magpie releases the note.'}:{feedback:'It taps the two different notes, then points to its matching buttons.'});
      case 4:{
        const used=s.used||[];
        const song=used.reduce((a,b)=>perches[b](a),'RTH');
        const available=['Blackbird','Dunnock','Great tit'].filter(x=>!used.includes(x));
        return ask('Use all three to finish on Trill · Trill. Blackbird reverses. Dunnock drops the first. Great tit doubles the last, discarding the rest.\nNow · '+sing(song),available,x=>{
          const out=perches[x](song);
          const feedback=x+' sings '+sing(out)+'.';
          if(available.length>1)return {used:[...used,x],feedback};
          return out==='TT'?done():{used:[],feedback:feedback+' Try a new order from the start.'};
        });
      }
      case 5:{
        const beds=['Left','Centre','Right'];
        const report='RT';
        const target=beds['RHT'.indexOf(report[step])];
        return ask('Robin reports cat first, key second. Rise = left, Hold = centre, Trill = right.\nRise · Trill. '+(step?'Where should the jackdaw fetch the key?':'Where should you distract the cat?'),beds,x=>{
          if(x!==target)return {feedback:x+' means '+notes['RHT'[beds.indexOf(x)]]+'. Check the '+(step?'second':'first')+' note.'};
          return step?done():{step:1,feedback:'The cat chases a clockwork mouse.'};
        });
      }
      case 6:{
        const answers=a=>[reverse(a),a,reverse(a)];
        if(!step)return play('Two blackbirds reverse calls. A starling copies them unchanged. All three answered Rise Hold Rise alike. Expose the mimic.',3,a=>{
          if(new Set(answers(a)).size===1)return {feedback:sing(a)+' reads the same backwards. All three still agree.'};
          return {step:1,trial:a,feedback:''};
        });
        const positions=['Left','Middle','Right'];
        return choose('You sang '+sing(s.trial)+'. Find the starling.\n'+answers(s.trial).map((a,j)=>positions[j]+' · '+sing(a)).join('\n'),positions,'Middle',x=>x+' reversed your call. Which one copied it?');
      }
      case 7:return match('Eight calls are engraved on a drum. Fill the gap. R = Rise, H = Hold, T = Trill.\nRR   RH   RT\nHR   HH   HT\nTR   ?   TT','TH');
    }
  }
  // Only store valid player choices. Replay reconstructs the evidence and all intermediate states.
  function replay(i,actions){
    let state={},log=[];
    for(const a of actions){
      const p=scene(i,state);
      if(!p.choices.includes(a))break;
      const change=p.act(a);
      if(change.feedback)log.push((a==='Play call'?sing(state.input):a)+' — '+change.feedback);
      if(change.trial&&!change.feedback)log.push(sing(change.trial)+' — '+scene(i,change).prompt);
      state={...state,...change};
    }
    return {...state,...scene(i,state),log};
  }
  return {cases,replay};
})();
if(typeof module!=='undefined')module.exports=ClockworkStory;

// Each pair of discoveries powers one optional mechanism. These records
// are derived from story saves so older players keep their repairs.
const gardenBeds = [
  ['The orchard','The robin nests in the apple tree.','The hedge bursts into bloom.',
   'The blackbird reverses your call. The great tit then doubles the last note it hears. Make it sing Hold twice. Use two different notes.',
   ['Rise Hold','Hold Trill','Trill Hold'],1,'The great tit hears your opening note last.','A silver egg cracks. A tiny brass beak appears.'],
  ['The water garden','The well feeds the pond.','The brass lilies open.',
   'The well reverses your call. The magpie takes the first note it hears. Leave Rise then Hold in the pool.',
   ['Hold Rise Trill','Trill Rise Hold','Rise Hold Trill'],0,'Reverse your call before crossing out the first note.','A paper boat floats out of the well. It carries a winding key.'],
  ['The aviary','The perch wheel turns.','The gate opens.',
   'Dunnock drops the first note. Blackbird reverses the rest. Send the robin a report of cat on the left, key in the centre. Left is Rise. Centre is Hold.',
   ['Trill Rise Hold','Hold Rise Trill','Trill Hold Rise'],2,'After dropping the first note you need Hold then Rise.','A drawer slides out beneath the perch. Inside is a glass eye.'],
  ['The observatory','The lanterns light up.','The brass bird takes its perch.',
   'A starling copies your call. A blackbird reverses it. Which call makes their replies different AND makes the blackbird sing the ninth bird’s Trill Hold?',
   ['Trill Hold','Hold Trill','Hold Hold'],1,'Work backwards from what the blackbird must sing.','The lanterns spell out a message. “Leave the window open.”']
];

function gardenScene(active,area,medals){
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const repair=(i,shape)=>active[i]?'<g data-repair="'+i+'">'+shape+'</g>':'';
  const tree=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r})">
    <path d="M-7 20L-3 -68L-30 -98M0 -40L29 -89M0 -34L-37 -58" fill="none" stroke="#493428" stroke-width="10"/>
    <path fill="#42634b" d="M-48 -50Q-86 -67 -52 -97Q-54 -140 -14 -137Q16 -170 40 -123Q80 -116 55 -78Q53 -29 0 -56Q-29 -37 -48 -50"/>
    <path fill="#78905b" d="M-55 -88Q-62 -138 -14 -137Q16 -170 40 -123Q65 -119 60 -98Q32 -120 15 -97Q-12 -118 -55 -88"/>
    ${repeat(27,i=>`<ellipse cx="${Math.sin(i*17)*46}" cy="${-97+Math.cos(i*7)*28}" rx="6" ry="3" fill="${i%2?'#aac274':'#315543'}"/>`)}
  </g>`;
  const bird=(x,y,color)=>`<g transform="translate(${x} ${y})"><path fill="${color}" d="M-25 2L-8 5Q-6 -6 4 -5A8 8 0 1 1 19 -9L27 -5L18 -4Q12 18 -7 9Z"/><circle cx="14" cy="-9" r="2" fill="#161920"/><path fill="#8d522f" d="M-8 6Q0 -6 10 2Q6 10 -8 6"/></g>`;
  return `<svg class="garden" viewBox="0 0 800 240" aria-hidden="true">
    <defs>
      <linearGradient id="cnSky" x2="0" y2="1"><stop stop-color="#243557"/><stop offset=".72" stop-color="#e79f75"/><stop offset="1" stop-color="#ffdc90"/></linearGradient>
      <linearGradient id="cnBrass" x2="1" y2=".4"><stop stop-color="#975027"/><stop offset=".55" stop-color="#ffe594"/><stop offset="1" stop-color="#bc702a"/></linearGradient>
    </defs>
    <path fill="url(#cnSky)" d="M0 0H800V240H0Z"/>
    <circle cx="347" cy="74" r="45" fill="#ffdbab" opacity=".15"/><circle cx="347" cy="74" r="33" fill="#fff5cb"/>
    ${repeat(35,i=>`<circle cx="${i*113%800}" cy="${i*71%78}" r="1.2" fill="#fff7ce"/>`)}
    <path fill="#3b5059" d="M0 120Q110 60 240 127Q350 84 450 130Q566 43 800 113V240H0Z"/>
    ${repeat(23,i=>tree(i*38,164,.27+(i%3)*.06))}
    <path fill="#294837" d="M0 145Q340 127 800 151V240H0Z"/>
    <path fill="#ae895a" d="M555 148Q611 184 514 240H675Q690 184 571 148Z"/>
    ${tree(13,182,1.25)}${tree(121,179,1.08)}${tree(796,167,1.2)}
    <path d="M72 104H166" stroke="#603f2c" stroke-width="8"/>
    ${repair(0,bird(118,91,'#ff9459')+'<path d="M92 96H148Q120 120 92 96" fill="#d19a55"/>')}
    ${repeat(8,i=>`<circle cx="${i*27}" cy="${179+i%2*9}" r="32" fill="#173c32"/>`)}
    ${repair(1,repeat(22,i=>`<circle cx="${i*9}" cy="${167+Math.sin(i*23)*11+i%3*10}" r="5" fill="${i%2?'#ffbca8':'#e57670'}"/>`))}
    <ellipse cx="295" cy="193" rx="105" ry="28" fill="${active[2]?'#549797':'#192f2e'}"/>
    <path d="M228 145V95H288V145" fill="none" stroke="#54382a" stroke-width="7"/>
    <path fill="#7a372f" d="M207 99L258 64L308 99Z"/><path fill="#a28568" d="M218 127H298V166H218Z"/>
    <path d="M213 128H303M218 148H298" stroke="#584038" stroke-width="6"/>
    ${repair(2,'<path class="cascade" stroke="#aff9ed" stroke-width="6" fill="none" d="M270 144Q290 140 290 189"/><ellipse cx="290" cy="192" rx="32" ry="5" fill="none" stroke="#b3e8cb" stroke-width="3"/>')}
    ${repair(3,repeat(3,i=>`<g transform="translate(${230+i*54} ${200-10*(i%2)})"><ellipse rx="20" ry="6" fill="#779446"/>${repeat(5,j=>`<ellipse transform="rotate(${j*35-70})" cy="-10" rx="4" ry="11" fill="url(#cnBrass)"/>`)}</g>`))}
    <g stroke="url(#cnBrass)" stroke-width="6" fill="none"><path d="M406 186V65H481V186M394 115H493"/><circle cx="443" cy="115" r="30"/></g>
    ${repair(4,`<g class="wheel" stroke="#ffd378" stroke-width="6">${repeat(8,i=>`<path transform="rotate(${i*45} 443 115)" d="M443 79V115"/>`)}</g>`)}
    <path d="M516 163V96A47 47 0 0 1 610 96V163" stroke="#15282b" fill="none" stroke-width="9"/>
    ${active[5]?repair(5,'<path d="M513 100L484 114V176L513 160M614 100L643 114V176L614 160" fill="#905839" stroke="#dfa957" stroke-width="4"/>'):repeat(9,i=>`<path d="M${523+i*10} 94v63" stroke="#182d2a" stroke-width="6"/>`)}
    <path d="M644 178V96Q701 20 758 96V178Z" fill="#1a3541" stroke="#b58b54" stroke-width="5"/>
    <path d="M638 98H764M701 58V28M672 99V178M730 99V178" stroke="#c69755" stroke-width="5"/>
    ${repair(6,repeat(4,i=>`<circle cx="${658+i*29}" cy="126" r="9" fill="#ffdf89" class="lamplight"/>`))}
    ${repair(7,bird(701,27,'#ffdd85'))}
    ${repeat(4,i=>`<path d="M${[114,294,500,701][i]-57} 229h114" stroke="${area===i?'#fff3bd':'#526e54'}" stroke-width="5"/>${medals[i]?`<circle cx="${[114,294,500,701][i]}" cy="229" r="9" fill="#ffbf44"/>`:''}`)}
  </svg>`;
}
function tryMechanism(area,call){
  const input=call.split(' ');
  const reversed=[...input].reverse();
  const result=[
    [input[0],input[0]],
    reversed.slice(1),
    reversed.slice(0,-1),
    reversed
  ][area].join(' ');
  return {result,success:result===['Hold Hold','Rise Hold','Rise Hold','Trill Hold'][area]};
}
if(typeof module!=='undefined')Object.assign(module.exports,{gardenBeds,tryMechanism,gardenScene});

function mountStory({showGarden,clearGarden,showBird,settings,quit,key,say,focus,leave,hear,stop}) {
  const {cases,replay}=ClockworkStory;
  let modelView=false;
  try{modelView=!!key&&localStorage.getItem(key+':model')==='on';}catch{}
  const collection=document.querySelector('main.wrap');
  const stage=document.createElement('main');
  stage.hidden=true;
  stage.id='story';
  stage.tabIndex=-1;
  stage.setAttribute('aria-labelledby','story-title');
  stage.innerHTML='<article><header></header><h2 id="story-title"></h2><section aria-live="polite"><p></p><strong></strong></section><footer></footer></article>';
  document.body.append(stage);
  const get=selector=>stage.querySelector(selector);
  let paths=cases.map(()=>[]), index=0, last=0;
  let saved=false,medals=gardenBeds.map(()=>false);
  try{
    const data=key&&JSON.parse(localStorage.getItem(key));
    if(data&&Array.isArray(data.paths)&&paths.every((_,i)=>Array.isArray(data.paths[i]))){
      paths=data.paths;
      medals=medals.map((_,i)=>data.medals?.[i]===true);
      if(Number.isInteger(data.last)&&cases[data.last])last=data.last;
    }
    saved=!!key;
  }catch{}
  function save(){
    try{if(key)localStorage.setItem(key,JSON.stringify({paths,last,medals}));}
    catch{saved=false;}
  }
  const puzzle=i=>replay(i,paths[i]);
  const total=()=>cases.filter((_,i)=>puzzle(i).done).length;
  const exit=()=>{stop();stage.hidden=true;collection.inert=false;leave();};
  document.addEventListener('keydown',event=>{
    if(!stage.hidden&&event.key==='Escape'){
      event.preventDefault();
      menu();
    }
  });
  function page(title,body,feedback,buttons,bird=null,sing=false){
    stop();
    stage.classList.remove('lesson','demo','playing');
    stage.dataset.place=Math.floor(index/2);
    stage.classList.toggle('live',!!bird);
    stage.classList.toggle('title-screen',title==='The Clockwork Nightingale');
    showBird(get('article'),bird,sing);
    stage.classList.remove("tour");
    if(stage.classList.contains('title-screen'))stage.dataset.place=0;
    get('header').textContent=(stage.classList.contains('title-screen')?'':'Mysteries solved   ·   '+total()+' / 8')+(saved?'':' · Session only');
    get('h2').textContent=title;
    clearGarden();get('.garden')?.remove();
    get('p').textContent=body;
    get('.exchange')?.remove();
    const melody=body.split('\nYour call · ');
    if(melody.length===2){
      get('p').textContent=melody[0];
      const phrase=document.createElement('span');
      phrase.className='phrase';
      phrase.textContent=melody[1];
      get('p').append(phrase);
    }
    get('strong').textContent=feedback;
    const chosen=title===cases[0][0]&&!puzzle(0).done&&puzzle(0).input;
    const response=chosen?'Your reply: '+[...chosen].map(n=>({R:'Rise',H:'Hold',T:'Trill'})[n]).join(', '):'';
    const spoken=[title,body,response,feedback].filter(Boolean).join('. ').replaceAll('→','answers with').replace('TR   ?   TT','TR, blank, TT').replace(/\b[RHT]{2}\b/g,p=>[...p].map(n=>({R:'Rise',H:'Hold',T:'Trill'})[n]).join(' '));
    const footer=get('footer');
    footer.replaceChildren();
    if(stage.classList.contains('title-screen')){
      get('h2').innerHTML='<small>The</small> Clockwork<br><em>Nightingale</em>';
    }else{
      for(const b of buttons)if(b[1]===exit){b[0]='Main menu';b[1]=menu;}
    }
    buttons.push(['Read again',()=>say(spoken)]);
    const tools=['Field notes','Read again','Main menu','Evidence','Hint','Mysteries','Undo','Exit to Hub','Back to garden'];
    if(!buttons.some(([label])=>label==='Hear the bird'))tools.push('Visit garden');
    for(const [label,run] of buttons){
      const b=document.createElement('button');
      b.type='button';b.textContent=label;
      if(tools.includes(label))b.className='utility';
      if(['Rise','Trill','Hold'].includes(label))b.dataset.tone=label;
      if(run===exit)b.id='free-play';b.onclick=run;footer.append(b);
    }
    focus(footer.firstChild);
    if(footer.firstChild.classList.contains("scanned"))stage.focus({preventScroll:true});
    say(spoken+'. '+buttons[0][0]);
  }
  const open=i=>{index=last=i;save();render();};
  function shelf(start=0){
    const buttons=cases.slice(start,start+4).map(([title],j)=>{
      const i=start+j;
      return [(puzzle(i).done?'Solved · ':'')+title,()=>open(i)];
    });
    page('Garden mysteries','Choose any mystery. You can leave one unfinished and come back.','',
      [...buttons,[start?'Cases 1–4':'Cases 5–8',()=>shelf(start?0:4)],['Open Window',exit]]);
  }
  function garden(area=Math.floor(index/2)){
    const bed=gardenBeds[area], first=2*area;
    const active=cases.map((_,i)=>!!puzzle(i).done);
    const available=active[first]&&active[first+1];
    const actions=[first,first+1].map(i=>[(active[i]?'Solved · ':'')+cases[i][0],()=>open(i)]);
    if(available)actions.unshift([medals[area]?'View keepsake':'Hidden mechanism',()=>mechanism(area)]);
    actions.push(['Next location',()=>garden((area+1)%4)],['Mysteries',()=>shelf(first<4?0:4)],['Open Window',exit]);
    const changes=[0,1].filter(j=>active[first+j]).map(j=>bed[1+j]).join(' ');
    page(bed[0],changes||['A robin calls from the apple tree. A blackbird answers.','A broken lock lies at the bottom of the well.','Three empty perches face a locked gate.','The stars move. The brass globe stands still.'][area],
      available?(medals[area]?'Keepsake found.':'A hidden mechanism clicks open.'):'Choose a mystery. Solve both to uncover a mechanism.',actions);
    get('article').insertAdjacentHTML('afterbegin','<div class="garden clearing">'+gardenScene(active,area,medals)+'</div>');
    stage.classList.add('tour');
    const controls=get('footer').children;
    if(available)controls[0].className='mechanism';
    controls[Number(available)].className='landmark west';
    controls[1+Number(available)].className='landmark east';
    controls[2+Number(available)].className='travel';
    stage.dataset.place=area;
    get('header').textContent='Garden   ·   '+(area+1)+' of 4';
    if(modelView)showGarden(get('.clearing'),area,active,medals);
    get('.clearing').classList.toggle('painted',!get('.clearing').classList.contains('woodland'));
  }
  function mechanism(area,message=''){
    const [title,,,question,calls,,hint,reward]=gardenBeds[area];
    const back=['Back to garden',()=>garden(area)];
    if(medals[area]){
      page(title,reward,'Keepsakes · '+medals.filter(Boolean).length+' / 4',[back]);stage.dataset.place=area;
      return;
    }
    const choices=calls.map(call=>[call,()=>{
      const {result,success}=tryMechanism(area,call);
      if(success){medals[area]=true;save();}
      mechanism(area,'You sent '+call+'. Out came '+result+'.');
    }]);
    page(title,question,message,[...choices,['Hint',()=>mechanism(area,hint)],back]);stage.dataset.place=area;
  }
  function hint(n=0){
    const choices=[['Return',render]];
    if(n<2)choices.push([n?'Show solution':'Bigger hint',()=>hint(n+1)]);
    page(cases[index][0],cases[index][3+n],n===2?'Solution':'Hint '+(n+1),choices);
  }
  function evidence(){
    const entries=[...puzzle(index).log];
    for(const [i,c] of cases.entries())if(i!==index&&puzzle(i).done)entries.unshift(c[0]+' · '+c[2]);
    function show(n){
      const buttons=[['Return',render]];
      if(n>0)buttons.push(['Earlier',()=>show(n-1)]);
      if(n<entries.length-1)buttons.push(['Later',()=>show(n+1)]);
      page('Evidence',entries[n]||'Try an experiment. The journal will record what happened.',entries.length?(n+1)+' of '+entries.length:'',buttons);
    }
    show(entries.length-1);
  }
  function example(){
    page('Listen to the robin','The brass nightingale has forgotten how to sing. Help it learn by answering the birds.','The robin sings Rise, then Hold.',
      [['Hear the blackbird',reply],['Main menu',menu]],'robin',['Rise','Hold']);
    stage.classList.add('demo');
  }
  function reply(){
    page('The blackbird answers','Listen to the same two notes in the other order.','Robin: Rise, Hold. Blackbird: Hold, Rise.',
      [['Try it yourself',()=>open(0)],['Watch again',example],['Main menu',menu]],'blackbird',['Hold','Rise']);
    stage.classList.add('demo');
  }
  function journal(){
    const options=[['Back to puzzle',()=>render()],['Evidence',evidence],['Visit garden',()=>garden()],
      ['Mysteries',()=>shelf(index<4?0:4)],['Main menu',menu]];
    if(index===0)options.splice(1,0,['Watch again',example]);
    page('Field notes',cases[index][0],'',options);
  }
  function render(celebrate=false){
    const p=puzzle(index),path=paths[index];
    const buttons=p.choices.map(x=>[x,()=>{path.push(x);save();render(!!puzzle(index).done);}]);
    if(p.done){
      const next=cases.map((_,j)=>(index+j+1)%cases.length).find(i=>!puzzle(i).done);
      if(next!==undefined)buttons.push(['Next mystery',()=>open(next)]);
      else buttons.push(['The last page',ending]);
      buttons.push(['Visit garden',()=>garden()]);
      buttons.push(['Hear the bird',()=>hear(index===0?'blackbird':cases[index][1],message=>{
        get('strong').textContent=message;
        say(message);
      })]);
    }else{
      if(path.length)buttons.push(['Undo',()=>{path.pop();save();render();}]);
      buttons.push(['Hint',()=>hint()]);
    }
    buttons.push(['Field notes',journal]);
    const visitor=p.done?(index===0?'blackbird':cases[index][1]):['robin',null,'blackbird','magpie','dunnock','robin',null,null][index];
    const feedback=p.done?'Discovery recorded · '+gardenBeds[Math.floor(index/2)][1+index%2]:p.feedback||'';
    const lesson=index===0&&!p.done;
    const input=p.input||'';
    const prompt=lesson?'Robin sings Hold, then Trill. '+(input.length===2?'Play your reply.':'Answer in reverse order. Choose '+(input?'the last':'the first')+' note.'):p.prompt;
    const words=[...input].map(n=>({R:'Rise',H:'Hold',T:'Trill'})[n]);
    page(cases[index][0],prompt,feedback,buttons,visitor,celebrate);
    stage.classList.add('playing');
    if(lesson){
      stage.classList.add('lesson');
      const exchange=document.createElement('div');
      exchange.className='exchange';
      for(const [who,left,right] of [['Robin','Hold','Trill'],['You',words[0],words[1]]]){
        const line=document.createElement('div');
        for(const name of [who,left,right]){
          const item=document.createElement('span');
          item.textContent=name||'?';
          if(!name)item.className='empty';
          line.append(item);
        }
        exchange.append(line);
      }
      get('p').after(exchange);
    }
  }
  function ending(){
    page('The empty heart','The last spring clicks into place. The brass bird listens until the garden falls quiet. Only then does it answer.','“I spent thirty years teaching it to sing. I should have taught it to listen.”',
      [['Mysteries',()=>shelf()],['Visit garden',()=>garden()],['Open Window',exit]],'nightingale',true);
  }
  function options(){
    const buttons=settings().map(el=>[el.textContent,()=>{
      el.click();
      options();
    }]);
    buttons.push([modelView?'Garden art: 3D':'Garden art: illustrated',()=>{
      modelView=!modelView;
      try{if(key)localStorage.setItem(key+':model',modelView?'on':'off');}catch{}
      options();
    }]);
    page('Settings','Choose your sound, controls and garden artwork.','',[...buttons,['Main menu',menu]]);
  }
  function menu(){
    index=last;
    const started=paths.some(p=>p.length);
    if(started&&puzzle(index).done&&total()<cases.length)
      index=cases.findIndex((_,i)=>!puzzle(i).done);
    const actions=[[started?'Continue Story':'Start Story',()=>started?open(index):example()],
      ['Visit garden',()=>garden()],['Free play',exit],['Settings',options]];
    if(quit)actions.push(['Exit to Hub',quit]);
    page('The Clockwork Nightingale',
      started?cases[index][0]:'The clockmaker left you a bird that cannot sing.',
      started?total()+' of 8 mysteries solved.':'Teach it by answering the birds outside.',
      actions,'robin');
  }
  return ()=>{
    collection.inert=true;stage.hidden=false;
    menu();
  };
}
