// The same bundled Three.js constructors as the garden window. One draw
// batch per clearing, with vertex lighting baked when a location changes.
function createWoodland({Renderer,Scene,Camera,Geometry,Attribute,Mesh,Material,Colour,reduce}){
  const renderer=new Renderer({alpha:true,antialias:false});
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  const gl=renderer.getContext();
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const software=!info||/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const world=new Scene(),camera=new Camera(36,2,.04,70);
  const material=new Material({vertexColors:true,side:2});
  let mesh,frame,host,area=0;
  const {sin,cos,PI,exp}=Math,tau=2*PI;
  function build(place,done,medal){
    let seed=1628+place*767;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const range=(a,b)=>a+(b-a)*rand();
    const positions=[],colours=[],indices=[],palette=new Map();
    function point(x,y,z,hex,k=1){
      if(!palette.has(hex))palette.set(hex,new Colour(hex));
      const c=palette.get(hex);
      const fog=Math.min(.94,Math.max(0,-z-2)*.042);
      const haze=fog*(.27+.42*exp(-.034*(x-2+z*.27)**2));
      positions.push(x,y,z);
      colours.push(c.r*k*(1-fog)+haze*.81,c.g*k*(1-fog)+haze*.94,c.b*k*(1-fog)+haze);
    }
    function patch(w,h,emit){
      const start=positions.length/3;
      for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
        emit(i/w,j/h);
        if(i<w&&j<h){
          const a=start+j*(w+1)+i,b=a+w+1;
          indices.push(a,a+1,b,b,a+1,b+1);
        }
      }
    }
    function oval(x,y,z,a,b,c,col,k=1,n=12){
      patch(n,Math.ceil(n/2),(u,v)=>{
        const t=tau*u,p=PI*v,s=sin(p);
        point(x+a*s*cos(t),y+b*cos(p),z+c*s*sin(t),col,k*(.64+.37*cos(p)+.23*s*cos(t)));
      });
    }
    function post(x,y,z,r,h,col,top=r,n=12){
      patch(n,1,(u,v)=>{
        const t=tau*u,a=r+(top-r)*v;
        point(x+cos(t)*a,y+h*v,z+sin(t)*a,col,(.6+.38*cos(t))*(.72+.4*v));
      });
    }
    function ring(x,y,z,r,t,col,vertical=false){
      patch(40,7,(u,v)=>{
        const a=tau*u,b=tau*v,d=r+cos(b)*t;
        point(x+cos(a)*d,y+(vertical?sin(a)*d:sin(b)*t),z+(vertical?sin(b)*t:sin(a)*d),col,.73+.5*sin(b)+.18*cos(a));
      });
    }
    const ground=(x,z)=>.08*sin(x*2+z)*sin(z*1.4)+.07*cos(x*3)+.014*x*x+Math.max(0,-z-2)*.08;
    const sun=(x,z)=>.32+1.7*exp(-.47*(x-1.3+.6*z)**2)*(.6+.24*sin(z*5+x*2)+.15*cos(x*11-z));
    patch(85,70,(u,v)=>{
      const x=u*25-12.5,z=v*23-18;
      point(x,ground(x,z),z,0x647239,sun(x,z)*range(.58,1.25));
    });
    // Layered forest. Bark ridges and branches vary with distance.
    for(let i=0;i<135;i++){
      const x=range(-18,18),z=range(-24,-3.3),r=range(.065,.36);
      const bend=range(-.65,.65),base=ground(x,z)-.42;
      if(Math.abs(x-1.45+.29*z)<.9)continue;
      patch(13,6,(u,v)=>{
        const a=tau*u,d=r*(1-.32*v+.5*exp(-24*v)+.058*sin(39*u+v));
        point(x+bend*v+cos(a)*d,base-7+v*21,z+d*sin(a),0x624d3a,
          (.13+.48*(1+cos(a)*Math.sign(2-x)))*range(.52,1.36));
      });
      for(let j=0;j<5;j++){
        const h=base+range(.75,6),w=range(.3,1.55);
        const direction=rand()<.5?-1:1;
        const light=range(.24,.94);
        for(let b=0;b<25;b++){
          const t=b/25;
          const bx=x+direction*w*t, by=h-.25*w*sin(t*2.7);
          const v=positions.length/3;
          const l=(1-t*.74)*range(.19,.57);
          point(bx,by,z,0x142f27,light);
          point(bx+direction*w*.13,by+.08,z,0x214329,light);
          point(bx+direction*l,by-l*range(.3,1.25),z+range(-.26,.26),0x6f963a,light*range(.45,1.5));
          indices.push(v,v+1,v+2);
        }
      }
    }
    // Cut grass and the twisting gravel walk.
    const path=z=>.73*sin(1.3*z)-.3;
    for(let i=0;i<13600;i++){
      const x=range(-6,6),z=range(-5,4.6),y=ground(x,z);
      if(place===1&&((x-.2)/2)**2+((z-.4)/1.8)**2<1)continue;
      const k=sun(x,z)*range(.45,1.24);
      if(Math.abs(x-path(z))<.56+range(-.11,.1)){
        if(place!==1){
          const v=positions.length/3;
          point(x-.09,y+.012,z-.07,0xb99c6c,k);
          point(x+.09,y+.012,z-.06,0xa3845a,k);
          point(x,y+.014,z+.085,0xc9aa7a,k);
          indices.push(v,v+1,v+2);
        }
        continue;
      }
      const h=range(.055,.29),lean=range(-.12,.12);
      const a=positions.length/3;
      point(x-.014,y-.02,z,0x253922,k);point(x+.014,y-.02,z,0x304220,k);
      point(x+lean,y+h,z+.04,0xb4ce51,k*1.8);indices.push(a,a+1,a+2);
    }
    function fern(x,z,size){
      const y=ground(x,z);
      for(let f=0;f<9;f++){
        const a=f*2.4,l=size*range(.58,1.16);
        for(let j=0;j<14;j++){
          const t=j/14,w=.022+.11*sin(PI*t);
          for(const side of [-1,1]){
            const base=positions.length/3;
            for(const [advance,span] of [[0,0],[.05,0],[.12,w*side]]){
              const u=t+advance;
              point(x+l*(u*cos(a)-span*sin(a)),y+l*(1.22*u-.9*u*u+.2*Math.abs(span)),z+l*(u*sin(a)+span*cos(a)),0x79ac45,(.24+t)*sun(x,z));
            }
            indices.push(base,base+1,base+2);
          }
        }
      }
    }
    for(let i=0;i<19;i++)fern((i%2?1:-1)*range(1.55,5),range(-3,3.6),range(.35,1.12));
    fern(-1.15,2.2,.89);fern(1.25,2.18,.93);
    function spire(x,z,h){
      const y=ground(x,z);
      post(x,y,z,.017,h,0x91a643,.008,6);
      for(let i=0;i<16;i++){
        const a=i*2.4,r=h*(.032-i*.0012),b=y+h*(.45+.034*i);
        const dx=cos(a),dz=sin(a);
        patch(8,4,(u,v)=>{
          const t=tau*u,w=r*(.35+.8*sin(v*2.2));
          point(x+dx*r*2*v-dz*w*cos(t),b-r*1.8*v*v+w*sin(t),z+dz*r*2*v+dx*w*cos(t),
            i>12?0xffcbea:0xc15ab9,.78+.64*sin(t)+.32*dx);
        });
        if(i%3===0)oval(x+dx*.077,b-.12,z+dz*.077,.087,.032,.091,0x609335,1.2,6);
      }
    }
    for(let i=0;i<9;i++)spire((i%2?1:-1)*range(1.62,4),range(-2,2),range(.53,1.48));
    spire(-1.67,2.26,2.08);spire(1.96,2.05,1.37);
    const gold=0xe4ad51,wood=0x81442a,iron=0x385458;
    const first=done[place*2],second=done[place*2+1];
    if(place===0){
      patch(32,19,(u,v)=>{
        const a=u*tau,r=.21+.15*exp(-13*v)+.032*sin(83*u+v*3);
        point(-.78+r*cos(a)+.1*sin(v*10),-.2+v*5,-.7+r*sin(a),0x634128,(.65+.46*cos(a))*range(.45,1.1));
      });
      for(let j=0;j<7;j++){
        const dir=j%2?1:-1;
        patch(9,8,(u,v)=>point(-.78+dir*(1.4+j*.13)*v,1.06+j*.28+v*v+cos(u*tau)*.09,-.7+sin(tau*u)*.09+sin(j)*v,wood,.8+.45*cos(u*tau)));
      }
      for(let i=0;i<2900;i++){
        const x=range(-3.4,1.63),z=range(-1.85,.3),y=range(2.15,3.75)-.27*Math.abs(x);
        const v=positions.length/3;
        const angle=range(-1.45,1.45),length=range(.05,.15),width=length*.43;
        const dx=cos(angle),dy=sin(angle),k=range(.38,1.35);
        point(x-dx*length,y-dy*length,z,0x24421c,k);
        point(x-dy*width,y+dx*width,z+.06,0x718f33,k);
        point(x+dx*length,y+dy*length,z,0xa4c43f,k);
        point(x+dy*width,y-dx*width,z+.05,0x3d6916,k);indices.push(v,v+1,v+2,v+2,v+3,v);
        if(i%95===0)oval(x,y-.15,z,.087,.107,.087,0xde4030,1.3,9);
      }
      patch(10,12,(u,v)=>point(-.78+1.35*v,1.11+.35*v+cos(u*tau)*.072,-.68+sin(u*tau)*.072,wood,.7+.5*cos(u*tau)));
      for(let i=0;i<6;i++)ring(.03,1.35+i*.03,-.68,.17+i*.034,.036,i%2?0xb07d45:0x674122);
      if(first){oval(0,1.72,-.64,.18,.19,.15,0xe06b29);oval(.085,1.87,-.6,.12,.12,.12,wood);oval(.14,1.9,-.5,.021,.021,.021,0x171320);}
      if(second)for(let i=0;i<70;i++)oval(range(.9,2.2),range(.24,.7),range(-1.1,.7),.054,.06,.054,0xff9ca1);
    }
    if(place===1){
      oval(.2,.15,.4,2.1,.09,1.8,first?0x498e91:0x384942);
      for(let i=0;i<70;i++){
        const a=i*2.4;
        oval(.2+2.05*cos(a),.19,.4+1.86*sin(a),.21,range(.13,.25),.18,0x777965,range(.55,1.2),8);
      }
      for(let j=0;j<4;j++)for(let i=0;i<16;i++){
        const a=(i+j*.5)*tau/16;
        oval(.62*cos(a),.37+j*.18,-.67+.62*sin(a),.164,.126,.159,0xa59c82,range(.66,1.18),8);
      }
      for(const x of [-.68,.68])post(x,.65,-.67,.083,1.55,wood);
      post(0,2,-.67,1.15,.59,0x914830,.02,8);ring(0,2,-.67,1.12,.046,gold);
      post(0,1.1,-.67,.018,.95,gold);post(0,.96,-.67,.15,.28,wood,.2);
      ring(0,1.24,-.67,.2,.026,gold);
      if(first)for(let i=0;i<5;i++)ring(.1,.247,1,.12+i*.083,.008,0x9bdbd6);
      if(second)for(let i=0;i<6;i++)oval(sin(i*2)*1.2,.26,.9+cos(i)*.6,.21,.064,.21,gold);
    }
    if(place===2){
      for(let i=0;i<17;i++){
        const a=PI*i/16,x=1.39*cos(a),z=-1.37*sin(a);
        post(x,0,z,.029,2,iron);oval(x,2,z,.06,.12,.06,gold);
      }
      for(let i=0;i<3;i++)ring(0,.32+i*.8,0,1.39,.036,gold);
      for(let j=0;j<3;j++){
        const x=(j-1)*.73,h=1.14+(j%2)*.48;
        post(x,0,0,.056,h,wood);ring(x,h,0,.26,.038,gold,true);
        oval(x,h+.28,0,.062,.085,.062,gold);
      }
      if(!second)for(let i=0;i<12;i++){
        const a=i*PI/11;
        post(1.37*cos(a),0,1.37*sin(a),.031,1.74,iron);
      }
      if(first){
        ring(0,.84,.45,.38,.036,gold,true);
        for(let i=0;i<12;i++)oval(.38*cos(i*PI/6),.84+.38*sin(i*PI/6),.45,.07,.07,.07,gold);
      }
    }
    if(place===3){
      post(0,0,0,.8,.25,iron);post(0,.25,0,.4,.81,wood,.16);
      for(let i=0;i<5;i++)ring(0,.28+i*.15,0,.4-i*.044,.025,gold);
      for(let i=0;i<4;i++){
        const a=i*PI/4;
        patch(56,8,(u,v)=>{
          const t=tau*u,r=.89+.037*cos(tau*v);
          point(cos(t)*r*cos(a)+sin(a)*.037*sin(tau*v),1.77+r*sin(t),cos(t)*r*sin(a)-cos(a)*.037*sin(tau*v),gold,.85+.59*cos(tau*v));
        });
      }
      oval(0,1.77,0,.32,.32,.32,second?gold:0x28798a);
      if(second){
        oval(0,2.78,0,.17,.12,.11,gold);
        oval(.12,2.9,0,.088,.09,.086,gold);
        oval(.15,2.92,.075,.018,.018,.018,iron);
        oval(-.16,2.79,0,.14,.045,.04,wood);
      }
      for(let i=-2;i<=2;i++)if(i){
        post(i,.04,-1,.05,1.2,iron);oval(i,1.36,-1,.13,.25,.13,first?0xffdd7c:iron);
        post(i,1.54,-1,.2,.19,gold,.01);
      }
    }
    if(medal)ring(0,.59,.87,.15,.035,gold,true);
    const geometry=new Geometry();
    geometry.setAttribute('position',new Attribute(positions,3));
    geometry.setAttribute('color',new Attribute(colours,3));
    geometry.setIndex(indices);
    return new Mesh(geometry,material);
  }
  let width,height;
  function draw(offset=0){
    if(!host?.isConnected)return;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const scale=Math.min(1.5,devicePixelRatio,1250/w,620/h);
    if(width!==w||height!==h){
      width=w;height=h;renderer.setSize(w*scale,h*scale,false);
    }
    camera.aspect=w/h;
    camera.fov=Math.max(31,Math.min(55,69/camera.aspect));
    camera.updateProjectionMatrix();
    camera.position.set([.18,-.8,.4,-.47][area]+offset,area===1?2.13:1.12,5.9);
    camera.lookAt(0,area===1?1:1.32,0);
    renderer.render(world,camera);
  }
  const observer=new ResizeObserver(()=>{if(host&&(host.clientWidth!==width||host.clientHeight!==height))draw();});
  function clear(){
    cancelAnimationFrame(frame);observer.disconnect();canvas.remove();host=null;
    if(mesh){world.remove(mesh);mesh.geometry.dispose();mesh=null;}
  }
  return {clear,show(element,location,done,medal){
    clear();host=element;area=location;
    mesh=build(area,done,medal);world.add(mesh);
    host.append(canvas);observer.observe(host);
    const start=performance.now();
    function move(){
      const t=software||reduce()?1:Math.min(1,(performance.now()-start)/850);
      draw(.38*(1-t)**3);
      if(t<1)frame=requestAnimationFrame(move);
    }
    move();
  }};
}
