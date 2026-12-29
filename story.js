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
    ['The Argument','robin','The birds trade places on the sill. The blackbird sings the robin’s notes backwards.',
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
      case 0:return match('Robin → Blackbird\nRise Hold → Hold Rise\nRise Trill → Trill Rise\nHold Trill → How would you reply?', 'TH');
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

function mountStory({key,say,focus,leave,hear,stop}) {
  const {cases,replay}=ClockworkStory;
  const dialog=document.createElement('dialog');
  dialog.id='story';
  dialog.setAttribute('aria-labelledby','story-title');
  dialog.innerHTML='<article><header></header><h2 id="story-title"></h2><section aria-live="polite"><p></p><strong></strong></section><footer></footer></article>';
  document.body.append(dialog);
  const get=selector=>dialog.querySelector(selector);
  let paths=cases.map(()=>[]), index=0, last=0;
  let saved=false;
  try{
    const data=key&&JSON.parse(localStorage.getItem(key));
    if(data&&Array.isArray(data.paths)&&paths.every((_,i)=>Array.isArray(data.paths[i]))){
      paths=data.paths;
      if(Number.isInteger(data.last)&&cases[data.last])last=data.last;
    }
    saved=!!key;
  }catch{}
  function save(){
    try{if(key)localStorage.setItem(key,JSON.stringify({paths,last}));}
    catch{saved=false;}
  }
  const puzzle=i=>replay(i,paths[i]);
  const total=()=>cases.filter((_,i)=>puzzle(i).done).length;
  const exit=()=>{stop();dialog.close();leave();};
  dialog.oncancel=e=>{e.preventDefault();exit();};
  function page(title,body,feedback,buttons){
    stop();
    const art=cases[index][1];
    dialog.style.setProperty('--bird',index===1&&!puzzle(index).done?'none':'url("./art/birds/'+art+'.webp")');
    get('header').textContent='The clockmaker’s journal  ·  '+total()+' / 8'+(saved?'':' · Session only');
    get('h2').textContent=title;
    get('p').textContent=body;
    get('strong').textContent=feedback;
    const spoken=[title,body,feedback].join('. ').replaceAll('→','answers with').replace('TR   ?   TT','TR, blank, TT').replace(/\b[RHT]{2}\b/g,p=>[...p].map(n=>({R:'Rise',H:'Hold',T:'Trill'})[n]).join(' '));
    const footer=get('footer');
    footer.replaceChildren();
    buttons.push(['Read again',()=>say(spoken)]);
    for(const [label,run] of buttons){
      const b=document.createElement('button');
      b.type='button';b.textContent=label;b.onclick=run;footer.append(b);
    }
    focus(footer.firstChild);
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
  function render(){
    const p=puzzle(index),path=paths[index];
    const buttons=p.choices.map(x=>[x,()=>{path.push(x);save();render();}]);
    if(p.done){
      const next=cases.map((_,j)=>(index+j+1)%cases.length).find(i=>!puzzle(i).done);
      if(next!==undefined)buttons.push(['Next mystery',()=>open(next)]);
      else buttons.push(['The last page',ending]);
      buttons.push(['Hear the bird',()=>hear(cases[index][1],message=>{
        get('strong').textContent=message;
        say(message);
      })]);
    }else{
      if(path.length)buttons.push(['Undo',()=>{path.pop();save();render();}]);
      buttons.push(['Hint',()=>hint()]);
    }
    buttons.push(['Evidence',evidence],['Mysteries',()=>shelf(index<4?0:4)],['Open Window',exit]);
    page(cases[index][0],p.prompt,p.done?'Discovery recorded':p.feedback||'',buttons);
  }
  function ending(){
    page('The empty heart','The last spring clicks into place. The brass bird listens until the garden falls quiet. Only then does it answer.','“I spent thirty years teaching it to sing. I should have taught it to listen.”',
      [['Mysteries',()=>shelf()],['Open Window',exit]]);
  }
  return ()=>{
    index=last;
    dialog.showModal();
    page('The Clockmaker’s Story','You inherit a silent brass nightingale. Inside its chest is a scrap of paper.','“Watch how the birds answer each other. Each discovery will wake another part of my machine.”',
      [[paths.some(p=>p.length)?'Continue':'Watch the robin',()=>open(last)],['Mysteries',()=>shelf()],['Open Window',exit]]);
  };
}
