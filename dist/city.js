"use strict";
const $=id=>document.getElementById(id), screen=$("world");
const realGL=screen.getContext("webgl",{antialias:true,alpha:false})||screen.getContext("experimental-webgl");
const soft=!realGL, paint=soft?screen.getContext("2d",{alpha:false}):null;
const noop=()=>{}, gl=realGL||new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true},{get:(o,key)=>o[key]??noop});
if(soft&&!paint){$("panel").innerHTML='<h2>Graphics unavailable</h2><p><a href="/frontier/">Open the 2D version</a>.</p>';throw Error("No supported canvas");}
const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
const prog=gl.createProgram();
gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec3 pos; attribute vec3 rgb; uniform mat4 vp; varying mediump vec3 tint; varying mediump float depth; void main(){gl_Position=vp*vec4(pos,1.);tint=rgb;depth=gl_Position.w;}'));
gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 tint; varying float depth; void main(){gl_FragColor=vec4(mix(tint,vec3(.34,.48,.60),smoothstep(35.,148.,depth)),1.);}'));
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const ap=gl.getAttribLocation(prog,"pos"), ac=gl.getAttribLocation(prog,"rgb"), uvp=gl.getUniformLocation(prog,"vp"), buffers=[gl.createBuffer(),gl.createBuffer()];
const basis=(v)=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);}, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)), gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), ahead=a=>[Math.sin(a),Math.cos(a)];
function camera(eye,target,aspect){const z=basis(eye.map((v,i)=>v-target[i])),x=basis(cross([0,1,0],z)),y=cross(z,x);
 const v=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
 const a=1/Math.tan(.55), b=-1.0024,c=-.241;const m=new Float32Array(16);
 for(let i=0;i<16;i+=4){m[i]=v[i]*a/aspect;m[i+1]=v[i+1]*a;m[i+2]=b*v[i+2]+c*v[i+3];m[i+3]=-v[i+2];}return m;}
const C=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const scale=(c,s)=>c.map(v=>clamp(v*s,0,1));
const sides=[[0,3,2,1,.62],[4,5,6,7,1.08],[0,1,5,4,.83],[1,2,6,5,.67],[2,3,7,6,.96],[3,0,4,7,.76]];
function face(a,p0,p1,p2,p3,c){if(soft){const d=(a,b)=>a.map((v,i)=>v-b[i]);a.push({p:[p0,p1,p2,p3],n:cross(d(p1,p0),d(p2,p0)),c,x:(p0[0]+p2[0])*.5,z:(p0[2]+p2[2])*.5,g:p0[1]<.03&&p2[1]<.03&&p0[1]===p2[1]});return;}for(const p of [p0,p1,p2,p0,p2,p3])a.push(p[0],p[1],p[2],c[0],c[1],c[2]);}
function box(a,x,y,z,w,h,d,c,yaw=0){
 const u=w/2,v=d/2,f=Math.sin(yaw),g=Math.cos(yaw);
 const pts=[[-u,0,-v],[u,0,-v],[u,0,v],[-u,0,v],[-u,h,-v],[u,h,-v],[u,h,v],[-u,h,v]].map(([i,j,k])=>[x+i*g+k*f,y+j,z-i*f+k*g]);
 for(const [i,j,k,l,b] of sides)face(a,pts[i],pts[j],pts[k],pts[l],scale(c,b));}
function plane(a,x,y,z,w,d,c){face(a,[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],c);}
function upload(b,a,mode){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),mode);}
function render(b,n){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(ac,3,gl.FLOAT,false,24,12);gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(ac);gl.drawArrays(gl.TRIANGLES,0,n);}
const palette={road:C("293440"),walk:C("697d87"),white:C("bec9bf"),yellow:C("f5bb66"),glass:C("79b0c9"),dark:C("13222c"),red:C("ff667f"),mint:C("7fffe4"),park:C("396859")};
const st=[], solids=[], buildings=[], limit=77, street=[-52,0,52];
let seed=5087;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function obstacle(x,z,w,d){solids.push({x,z,w,d});}
function building(x,z,w,d,h,c){
 const y=.28;obstacle(x,z,w,d);buildings.push({x,z,w,d});box(st,x,y,z,w,h,d,c);
 box(st,x,y+h,z,w+.4,.48,d+.4,scale(c,1.13));box(st,x+w*.16,y+h+.48,z-d*.15,w*.31,.85,d*.28,palette.dark);
 for(let f=1.8;f<h-.6;f+=2.55){
  for(let j=-w*.42;j<=w*.43;j+=2.3){const c=random()<.36?palette.yellow:palette.glass;for(const s of [-1,1])box(st,x+j,y+f,z+s*(d/2+.04),1.05,.8,.08,c);}
  for(let j=-d*.42;j<=d*.43;j+=2.5){const c=random()<.29?palette.yellow:palette.glass;for(const s of [-1,1])box(st,x+s*(w/2+.04),y+f,z+j,.08,.8,1.05,c);}
 }
}
function tree(x,z){box(st,x,.12,z,.40,2.5,.40,C("685343"));box(st,x,1.65,z,2.7,1.65,2.7,C("386b5a"),.3);box(st,x,2.75,z,1.95,1.85,1.95,C("4d9175"),.8);obstacle(x,z,.53,.53);}
function lamp(x,z){box(st,x,.1,z,.18,4.0,.18,C("a2a6a6"));box(st,x,3.77,z,.85,.22,.85,C("ffdc9f"));}
plane(st,0,-.03,0,172,172,palette.road);
for(const x of street){for(let z=-75;z<76;z+=5)if(!street.some(t=>Math.abs(z-t)<8))plane(st,x,.005,z,.23,2.0,palette.yellow);}
for(const z of street){for(let x=-75;x<76;x+=5)if(!street.some(t=>Math.abs(x-t)<8))plane(st,x,.006,z,2.0,.23,palette.yellow);}
for(const x of [-26,26])for(const z of [-26,26]){
 box(st,x,0,z,39.2,.22,39.2,palette.walk);
 if(x===-26&&z===26){plane(st,x,.24,z,35,35,palette.park);plane(st,x,.25,z,4.5,35,C("86908e"));plane(st,x,.25,z,35,4.5,C("86908e"));for(const a of [-14,-8,8,14])for(const b of [-13,13])tree(x+a,z+b);box(st,x,.26,z,4.7,.44,4.7,C("b2ccd0"),.78);box(st,x,.7,z,3.3,.1,3.3,C("4aa5ce"),.78);obstacle(x,z,3.4,3.4);}
 else for(const dx of [-10,10])for(const dz of [-9,9]){
  const c=C(["46586f","6e6571","6b7c83","566879","596879","6e7371"][Math.floor(random()*6)]);
  building(x+dx,z+dz,11+random()*5,10+random()*5,5+random()*12,c);
 }
 for(const i of [-18,18])for(const j of [-18,18])lamp(x+i,z+j);
}
for(const x of [-52,0,52])for(const z of [-52,0,52])for(let i=-2;i<=2;i++){plane(st,x+i*.74,.013,z-5.3,.46,1.5,palette.white);plane(st,x+i*.74,.013,z+5.3,.46,1.5,palette.white);}
for(const [x,z] of [[-65,-20],[-68,20],[65,-25],[66,28],[-25,66],[29,65],[-25,-65],[26,-64]])for(let j=-1;j<=1;j++)tree(x+j*3,z);
for(const i of [-1,1]){box(st,i*79,0,0,.65,1.4,158,C("637d89"));box(st,0,0,i*79,158,1.4,.65,C("637d89"));}
if(!soft)upload(buffers[0],st,gl.STATIC_DRAW);
const variants=[{name:"Rook",color:C("67e8d7")},{name:"Nova",color:C("e6a879")},{name:"Juno",color:C("adacff")}];
const arsenal=[
 {name:"Sidearm",cap:8,reserve:32,hit:37,reach:36,spread:.042,wait:.25,load:1.0,color:C("b9eaff")},
 {name:"Burst Carbine",cap:18,reserve:72,hit:26,reach:45,spread:.059,wait:.115,load:1.4,color:C("93ffd6")},
 {name:"Scatter Blaster",cap:4,reserve:20,hit:77,reach:18,spread:.142,wait:.58,load:1.6,color:C("ffcf8e")}
];
const spawn=()=>({x:0,z:-9,yaw:0,hp:100,skin:0,gun:0,clip:arsenal.map(x=>x.cap),reserve:arsenal.map(x=>x.reserve),kos:0,job:false,done:false,driven:false});
const carsBase=[{x:3.8,z:-5.5,yaw:0,speed:0,color:C("dc5668"),name:"Comet"},{x:-15,z:3.8,yaw:Math.PI/2,speed:0,color:C("54bbc8"),name:"Harbor GT"}];
const botsBase=[[-1,16],[3,33],[-19,2],[1,52],[53,1],[39,-51],[-52,-20],[-49,53],[52,49],[17,53],[0,-47],[52,-24]];
let p=spawn(), cars=[],bots=[], mode="title",driving=-1, look=0,pitch=0,current=0,timer=0,last=0,shot=.0, reload=0, flash=0, hurt=0, recoil=0, muted=false,noteUntil=0;
let trace=[], pickups=[], eye=[0,5,-17],targetCam=[0,1,5], saved=null;
const keys=new Set(), held=new Set();
const mobile=matchMedia("(pointer:coarse)").matches;let frame=0, mapOn=true;
try{saved=JSON.parse(localStorage.getItem("nc-local-v2")||"null");}catch{}
function save(){try{localStorage.setItem("nc-local-v2",JSON.stringify({skin:p.skin,best:Math.max(saved?.best||0,p.kos),muted}));}catch{}}
function round(reset=true){const skin=p.skin;p=spawn();p.skin=skin;driving=-1;look=0;pitch=0;shot=reload=hurt=flash=0;keys.clear();held.clear();trace=[];pickups=[];
 cars=carsBase.map(o=>({...o}));bots=botsBase.map(([x,z],i)=>({x,z,bx:x,bz:z,yaw:0,hp:100,id:i,alert:false,move:0,resp:0,next:.6+random(),color:C(i%3===0?"e17390":i%3===1?"e5a364":"b185e0")}));
 if(reset){note("Explore the city, or take a car for a spin.");}}
round(false);p.skin=clamp(Number(saved?.skin)||0,0,2);muted=!!saved?.muted;
const block=(x,z,r)=>Math.abs(x)>limit-r||Math.abs(z)>limit-r||solids.some(v=>Math.abs(v.x-x)<v.w/2+r&&Math.abs(v.z-z)<v.d/2+r);
function step(o,dx,dz,r){let move=false;if(!block(o.x+dx,o.z,r)){o.x+=dx;move=true;}if(!block(o.x,o.z+dz,r)){o.z+=dz;move=true;}return move;}
const freeLine=(a,b)=>{const g=gap(a,b),n=Math.max(1,Math.ceil(g/.6));for(let i=1;i<n;i++){const t=i/n;if(block(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.01))return false;}return true;};
function note(s){$("toast").textContent=s;noteUntil=current+3;}
function panel(title,body,list,kind){
 mode=kind;keys.clear();held.clear();if(document.pointerLockElement===screen)document.exitPointerLock();
 $("panel").hidden=false;$("panel").innerHTML='<div class=eyebrow>NEON CITY / NIGHTSHIFT</div>'+title+body+'<div id=options></div>';
 list.forEach(([s,fn],i)=>{const b=document.createElement("button");b.textContent=s;if(!i)b.classList.add("primary");b.onclick=fn;$("options").append(b);});
}
function start(){mode="play";$("panel").hidden=true;screen.focus();}
function intro(){panel("<h1>Neon City</h1>","<p>Drive two cars across four city blocks, switch between three arcade weapons, and face rival bots in third person.</p><label>Pick your character</label>",[["Start free roam",()=>{round();start();save();}],...variants.map((v,i)=>[v.name+(p.skin===i?" ✓":""),()=>{p.skin=i;intro();}]),["Controls",()=>menuHelp(true)]],"title");$("panel").insertAdjacentHTML("beforeend",'<p class="gate chrome-note">Single-player. No account or API key. <a href="/frontier/">Original 2D adventure</a></p>');}
function menuHelp(fromTitle=false){panel("<h2>Controls</h2>","<p><b>WASD / arrows:</b> move or drive. <b>Mouse:</b> drag to look, or press <b>L</b> to lock the cursor. <b>Q / E:</b> turn the camera on foot. <b>F:</b> enter or exit car. <b>Space / left click:</b> fire. <b>1 / 2 / 3:</b> equip. <b>R:</b> reload. <b>Shift:</b> sprint. <b>M:</b> minimap.</p><p><b>Phone:</b> use the buttons and drag the city view to look. Tap a weapon slot to change guns.</p>",[[fromTitle?"Back to title":"Resume",fromTitle?intro:start],["Sound: "+(muted?"off":"on"),()=>{muted=!muted;save();menuHelp(fromTitle);}]],"pause");}
function nearbyCar(){let best=-1,gd=3.9;cars.forEach((c,i)=>{const k=gap(p,c);if(k<gd){best=i;gd=k;}});return best;}
function useCar(){if(mode!=="play")return;
 if(driving>=0){const a=cars[driving], [sx,sz]=ahead(a.yaw+Math.PI/2);let found=false;for(const s of [1,-1]){const x=a.x+sx*2.65*s,z=a.z+sz*2.65*s;if(!block(x,z,.45)){p.x=x;p.z=z;p.yaw=a.yaw;look=a.yaw;found=true;break;}}if(!found){note("No room to get out here.");return;}a.speed=0;driving=-1;note("On foot");return;}
 const i=nearbyCar();if(i<0){note("Move closer to a car and try again.");return;}
 driving=i;p.driven=true;look=cars[i].yaw;pitch=0;reload=0;note(cars[i].name+" · Drive with WASD");}
function equip(i){if(mode!=="play"||i<0||i>2)return;p.gun=i;reload=0;shot=Math.max(shot,.16);note("Equipped: "+arsenal[i].name);}
function requestReload(){if(mode!=="play"||driving!==-1||reload>0)return;const w=arsenal[p.gun];if(p.clip[p.gun]===w.cap)return;if(!p.reserve[p.gun]){note("Out of ammo. Collect a supply crate.");return;}reload=w.load;note("Reloading…");}
let aud;
function sound(freq,volume,time){if(muted)return;try{aud??=new AudioContext();if(aud.state==="suspended")aud.resume().catch(()=>{});const a=aud.createOscillator(), gain=aud.createGain();a.type="triangle";a.frequency.setValueAtTime(freq,aud.currentTime);a.frequency.exponentialRampToValueAtTime(Math.max(35,freq*.48),aud.currentTime+time);gain.gain.setValueAtTime(volume,aud.currentTime);gain.gain.exponentialRampToValueAtTime(.001,aud.currentTime+time);a.connect(gain).connect(aud.destination);a.start();a.stop(aud.currentTime+time);}catch{}}
function fire(){
 if(mode!=="play"||driving!==-1||shot>0||reload>0)return;
 const w=arsenal[p.gun];if(!p.clip[p.gun]){requestReload();shot=.28;return;}
 p.clip[p.gun]--;shot=w.wait;flash=.11;recoil=.1;sound([139,183,95][p.gun],.05,.12);
 const [sx,sz]=ahead(look);let hit=null,best=1e9;
 for(const b of bots){if(b.hp<=0)continue;const dx=b.x-p.x,dz=b.z-p.z,dist=Math.hypot(dx,dz),along=dx*sx+dz*sz,lateral=Math.abs(dx*sz-dz*sx-.53);
  if(along>0&&dist<w.reach&&lateral<(.66+dist*w.spread*(mobile?1.42:1))&&Math.abs(pitch)<.12+1.1/(dist+1)&&dist<best&&freeLine(p,b)){hit=b;best=dist;}}
 trace.push({x:p.x,z:p.z,tx:hit?hit.x:p.x+sx*24,tz:hit?hit.z:p.z+sz*24,life:.13,c:w.color});
 if(hit){hit.hp-=w.hit;hit.alert=true;hit.pain=.18;if(hit.hp<=0){p.kos++;hit.resp=14;pickups.push({x:hit.x,z:hit.z,life:25});sound(460,.04,.14);note("Rival down · "+p.kos+" total");save();}}
}
function progress(){if(!p.job&&Math.hypot(p.x+3,p.z-4)<3.6){p.job=true;note("Nightshift started · defeat 5 rivals.");}if(p.job&&!p.done&&p.kos>=5){p.done=true;p.hp=100;p.reserve=arsenal.map(a=>a.reserve);note("Nightshift cleared · supplies restored. Keep exploring.");sound(580,.06,.26);save();}}
function update(dt){
 for(const t of trace)t.life-=dt;trace=trace.filter(t=>t.life>0);
 shot=Math.max(0,shot-dt);flash=Math.max(0,flash-dt);hurt=Math.max(0,hurt-dt);recoil=Math.max(0,recoil-dt);
 if(reload>0){reload-=dt;if(reload<=0){const w=arsenal[p.gun],n=Math.min(w.cap-p.clip[p.gun],p.reserve[p.gun]);p.clip[p.gun]+=n;p.reserve[p.gun]-=n;sound(360,.025,.09);}}
 const active=(...a)=>a.some(k=>keys.has(k)||held.has(k)), f=+active("w","arrowup")-+active("s","arrowdown"), s=+active("d","arrowright")-+active("a","arrowleft");
 if(driving!==-1){const c=cars[driving];c.speed=clamp(c.speed+(f?f*13:-c.speed*2.8)*dt,-7,21);
  c.yaw-=s*dt*1.77*clamp(Math.abs(c.speed)/3,.3,1)*Math.sign(c.speed||1);const [x,z]=ahead(c.yaw);
  if(!step(c,x*c.speed*dt,z*c.speed*dt,1.08))c.speed*=-.28;
  look=c.yaw;p.yaw=c.yaw;p.x=c.x;p.z=c.z;
 }else{
  if(active("q"))look+=dt*1.8;if(active("e"))look-=dt*1.8;
  if(f||s){const [x,z]=ahead(look),speed=(active("shift")?11.5:7.4)*dt/Math.hypot(f,s);step(p,(x*f-z*s)*speed,(z*f+x*s)*speed,.38);}
  p.yaw=look;if(active(" ","fire"))fire();
 }
 for(const b of bots){
  b.pain=Math.max(0,(b.pain||0)-dt);if(b.hp<=0){b.resp-=dt;if(b.resp<=0&&gap(p,b)>12&&Math.hypot(p.x-b.bx,p.z-b.bz)>18)Object.assign(b,{x:b.bx,z:b.bz,hp:100,next:1,alert:false});continue;}
  const dist=gap(p,b), visible=dist<25&&freeLine(p,b);if(visible)b.alert=true;if(dist>36)b.alert=false;
  let tx=b.bx+Math.sin(current*.38+b.id)*4.8,tz=b.bz+Math.cos(current*.38+b.id)*4.8,speed=1.9;
  if(b.alert){const low=b.hp<34&&dist<7;const lateral=Math.sin(current*1.05+b.id)*3;tx=low?b.x+(b.x-p.x):p.x+lateral;tz=low?b.z+(b.z-p.z):p.z-lateral;speed=low?4.7:3.35;b.next-=dt;
   if(visible&&dist<15&&b.next<=0){p.hp-=driving>=0?3:6;hurt=.28;b.next=1.05+random()*.85;trace.push({x:b.x,z:b.z,tx:p.x,tz:p.z,life:.13,c:palette.red});}
   if(dist<=5&&!low)speed=.66;
  }
  const a=Math.atan2(tx-b.x,tz-b.z);b.yaw=(b.alert&&dist<15)?Math.atan2(p.x-b.x,p.z-b.z):a;
  const [dx,dz]=ahead(a);step(b,dx*speed*dt,dz*speed*dt,.34);
 }
 pickups=pickups.filter(o=>{o.life-=dt;if(gap(o,p)<1.65){p.hp=Math.min(100,p.hp+14);p.reserve=p.reserve.map((v,i)=>Math.min(arsenal[i].reserve*2,v+arsenal[i].cap));sound(390,.025,.095);note("Supply crate · health and ammo");return false;}return o.life>0;});
 if(p.hp<=0){const kos=p.kos,job=p.job,done=p.done;round(false);p.kos=kos;p.job=job;p.done=done;note("Respawned at the garage");}
 progress();
}

function actor(a,o,c,player=false){
 const yaw=o.yaw, [fx,fz]=ahead(yaw), [rx,rz]=ahead(yaw+Math.PI/2), locomotion=player?(keys.size+held.size>0):true;
 const t=locomotion?Math.sin(current*9+(o.id||0))*.13:0;
 for(const [i,j] of [[-.17,-1],[.17,1]])box(a,o.x+rx*i+fx*t*j,.025,o.z+rz*i+fz*t*j,.20,.72,.24,palette.dark,yaw);
 box(a,o.x,.72,o.z,.62,.63,.36,c,yaw);
 box(a,o.x,.7,o.z,.67,.1,.4,player?palette.mint:palette.dark,yaw);
 box(a,o.x,1.36,o.z,.34,.34,.34,player?C("e9b99b"):C("b2aeb5"),yaw);
 box(a,o.x+fx*.16,1.47,o.z+fz*.16,.31,.09,.11,player?palette.dark:palette.red,yaw);
 if(player||o.alert){
 const g=player?arsenal[p.gun]:arsenal[0], length=player?[.55,.9,.77][p.gun]:.45;
 const x=o.x+fx*.34+rx*.21,z=o.z+fz*.34+rz*.21;
 box(a,x,1.045,z,.16,.20,length,g.color,yaw);
 if(player&&flash>0){box(a,x+fx*.64,1.08,z+fz*.64,.24,.22,.32,g.color,yaw);}
 }
}
function vehicle(a,c,selected){
 const [fx,fz]=ahead(c.yaw),[rx,rz]=ahead(c.yaw+Math.PI/2);
 const pt=(i,j)=>[c.x+rx*i+fx*j,c.z+rz*i+fz*j];
 for(const x of [-1.01,1.01])for(const z of [-1.17,1.17]){const [a0,a1]=pt(x,z);box(a,a0,.1,a1,.46,.54,.69,palette.dark,c.yaw);box(a,a0+x*.17,.22,a1,.16,.27,.39,C("95b4bb"),c.yaw);}
 box(a,c.x,.37,c.z,2.08,.50,3.95,c.color,c.yaw);
 const [x,z]=pt(0,-.29);box(a,x,.84,z,1.56,.51,1.88,C("163247"),c.yaw);
 box(a,x,1.35,z,1.53,.12,1.59,scale(c.color,1.15),c.yaw);
 for(const i of [-.63,.63]){let [x,z]=pt(i,1.96);box(a,x,.49,z,.44,.19,.13,C("ffeabd"),c.yaw);[x,z]=pt(i,-1.96);box(a,x,.49,z,.45,.16,.13,C("ff627a"),c.yaw);}
 if(selected)box(a,c.x,1.46,c.z,.28,.12,.3,palette.mint,c.yaw);
}
function drawSoft(staticFaces,dynamicFaces){
 const w=screen.width,h=screen.height,f=h/(2*Math.tan(.55)),zz=basis(eye.map((v,i)=>v-targetCam[i])),xx=basis(cross([0,1,0],zz)),yy=cross(zz,xx);
 const output=[];
 const transform=([qx,qy,qz])=>{const a=qx-eye[0],b=qy-eye[1],c=qz-eye[2];return [a*xx[0]+b*xx[1]+c*xx[2],a*yy[0]+b*yy[1]+c*yy[2],-(a*zz[0]+b*zz[1]+c*zz[2])];};
 const near=.22;
 for(const faces of [staticFaces,dynamicFaces])for(const o of faces){
  const [ax,ay,az]=o.p[0],[nx,ny,nz]=o.n;
  if(nx*(eye[0]-ax)+ny*(eye[1]-ay)+nz*(eye[2]-az)>=0)continue;
  const dx=o.x-eye[0], dz=o.z-eye[2];
  if(dx*dx+dz*dz>21000)continue;
  const poly=o.p.map(transform);if(poly.every(v=>v[2]<near))continue;
  let clipped=poly;if(poly.some(v=>v[2]<near)){
   clipped=[];for(let i=0;i<4;i++){const a=poly[i],b=poly[(i+1)%4],inside=a[2]>=near;if(inside)clipped.push(a);
    if(inside!==(b[2]>=near)){const t=(near-a[2])/(b[2]-a[2]);clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);}}
  }
  if(clipped.length<3)continue;
  const pts=clipped.map(([x,y,z])=>[w*.5+x*f/z,h*.5-y*f/z]);
  if(pts.every(p=>p[0]<-2)||pts.every(p=>p[0]>w+2)||pts.every(p=>p[1]<-2)||pts.every(p=>p[1]>h+2))continue;
  const dep=poly.reduce((d,v)=>d+v[2],0)*.25;
  output.push({pts,dep,c:o.c,ground:o.g,base:o.p[0][1]===-.03});
 }
 output.sort((a,b)=>a.base!==b.base?(a.base?-1:1):a.ground===b.ground?b.dep-a.dep:a.ground?-1:1);
 paint.fillStyle="#577a99";paint.fillRect(0,0,w,h);
 for(const o of output){const fog=clamp((o.dep-40)/135,0,.62),c=o.c.map((v,i)=>Math.round(255*(v*(1-fog)+[.34,.48,.6][i]*fog)));
  paint.fillStyle="rgb("+c.join(",")+")";paint.beginPath();o.pts.forEach((p,i)=>i?paint.lineTo(...p):paint.moveTo(...p));paint.closePath();paint.fill();}
}
function scene(){
 const a=[];for(const c of cars)vehicle(a,c,gap(p,c)<4&&driving<0);
 if(driving<0)actor(a,p,variants[p.skin].color,true);
 for(const b of bots)if(b.hp>0){actor(a,b,b.pain?palette.white:b.color);if(b.alert){box(a,b.x,1.97,b.z,.70,.055,.06,palette.dark,look);box(a,b.x,1.98,b.z,.68*b.hp/100,.055,.061,palette.red,look);}}
 for(const o of pickups){box(a,o.x,.08,o.z,.62,.47,.62,C("286f66"),current);box(a,o.x,.52,o.z,.55,.07,.55,palette.mint,current);}
 if(!p.job){box(a,-3,.08,4,1.30,.07,1.30,palette.mint,current);box(a,-3,1.0+Math.sin(current*3)*.19,4,.25,.45,.25,palette.mint,current);}
 for(const o of trace){
  const x=(o.x+o.tx)/2,z=(o.z+o.tz)/2,len=Math.hypot(o.tx-o.x,o.tz-o.z);
  box(a,x,1.1,z,.045,.038,len,o.c,Math.atan2(o.tx-o.x,o.tz-o.z));
 }
 const [dx,dz]=ahead(look),back=driving===-1?5.6:8.2,height=driving===-1?2.7:4.05;
 const [sx,sz]=ahead(look+Math.PI/2), shoulder=driving<0?.78:0;
 let ex=p.x-dx*back+sx*shoulder,ez=p.z-dz*back+sz*shoulder;
 for(let k=.2;k<1;k+=.2)if(block(p.x+(ex-p.x)*k,p.z+(ez-p.z)*k,.2)){ex=p.x+(ex-p.x)*(k-.1);ez=p.z+(ez-p.z)*(k-.1);break;}
 eye=[ex,height,ez];targetCam=[p.x+dx*14+sx*shoulder,1.22+pitch*13+recoil*1.4,p.z+dz*14+sz*shoulder];
 if(soft){drawSoft(st,a);return;}
 gl.clearColor(.34,.48,.60,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniformMatrix4fv(uvp,false,camera(eye,targetCam,screen.width/screen.height));render(buffers[0],st.length/6);upload(buffers[1],a,gl.DYNAMIC_DRAW);render(buffers[1],a.length/6);
}
function mapdraw(){const c=$("minimap"),g=c.getContext("2d"),n=c.width,f=n/160,h=n/2;
 g.fillStyle="#10212b";g.fillRect(0,0,n,n);g.fillStyle="#354956";
 for(const a of street){g.fillRect(h+a*f-4,0,8,n);g.fillRect(0,h+a*f-4,n,8);}
 g.fillStyle="#738693";for(const b of buildings)g.fillRect(h+(b.x-b.w/2)*f,h+(b.z-b.d/2)*f,b.w*f,b.d*f);
 g.fillStyle="#2d7766";g.fillRect(h-43*f,h+8*f,34*f,35*f);
 for(const b of bots)if(b.hp>0&&gap(p,b)<44){g.fillStyle="#ff8d9e";g.fillRect(h+b.x*f-1.5,h+b.z*f-1.5,3,3);}
 for(const a of cars){g.fillStyle="#ffd090";g.fillRect(h+a.x*f-2,h+a.z*f-2,4,4);}
 if(!p.job){g.fillStyle="#6effb8";g.fillRect(h-3*f-2,h+4*f-2,5,5);}
 const x=h+p.x*f,z=h+p.z*f,[fx,fz]=ahead(look),[rx,rz]=ahead(look+Math.PI/2);g.fillStyle="#ddfff5";g.beginPath();g.moveTo(x+fx*8,z+fz*8);g.lineTo(x-fx*4+rx*4,z-fz*4+rz*4);g.lineTo(x-fx*4-rx*4,z-fz*4-rz*4);g.fill();}
const belt=document.createElement("div");belt.style.cssText="position:fixed;bottom:14px;left:10px;display:flex;gap:4px;z-index:1";belt.setAttribute("aria-label","Equip a weapon");document.body.append(belt);
const slots=arsenal.map((a,i)=>{const b=document.createElement("button");b.textContent=(i+1)+" "+a.name;b.onclick=()=>equip(i);belt.append(b);return b;});
const sheet=document.createElement("style");sheet.textContent='@media(pointer:coarse),(max-width:700px){[aria-label="Equip a weapon"]{bottom:auto!important;top:101px!important;left:7px!important}[aria-label="Equip a weapon"] button{font-size:12px;padding:5px 6px}}@media(min-width:701px){.hint{bottom:67px}}';document.head.append(sheet);
function hud(){
 $("health").textContent="HP "+Math.ceil(p.hp);$("ammo").textContent=driving>=0?Math.round(Math.abs(cars[driving].speed)*5)+" km/h":arsenal[p.gun].name+" "+p.clip[p.gun]+"/"+p.reserve[p.gun];
 $("score").textContent="Rivals "+p.kos;$("district").textContent=driving>=0?cars[driving].name:p.x<-6&&p.z>6?"Harbor Park":p.z<-19?"South Garage":p.x>10?"Market Blocks":"Neon City / Nightshift";
 $("goal").textContent=p.done?"Nightshift cleared • free roam":p.job?"Nightshift • "+Math.min(p.kos,5)+"/5 rivals":"Free roam • green marker starts Nightshift";
 $("aim").hidden=mode!=="play"||driving>=0;$("touch").hidden=mode!=="play";
 belt.hidden=mode!=="play"||driving>=0;
 slots.forEach((b,i)=>{b.setAttribute("aria-pressed",String(p.gun===i));b.style.borderColor=p.gun===i?"#8ff3db":"#5e7a90";});
 $("hint").textContent=mode!=="play"?"":driving>=0?"F / Car: get out":nearbyCar()>=0?"F / Car: drive the "+cars[nearbyCar()].name:!p.job&&gap(p,{x:-3,z:4})<10?"Step onto the green marker to start Nightshift.":"";
 $("minimap").hidden=!mapOn||mode==="title";if(mapOn)mapdraw();if(current>=noteUntil)$("toast").textContent="";
}
function resize(){const ratio=Math.min(window.devicePixelRatio||1,soft?1:1.6);screen.width=Math.max(1,Math.round(innerWidth*ratio));screen.height=Math.max(1,Math.round(innerHeight*ratio));gl.viewport(0,0,screen.width,screen.height);}
function loop(ms){const dt=last?Math.min(.045,(ms-last)/1000):0;last=ms;current+=dt;
 if(mode==="play")update(dt);
 if(!soft||frame%2===0)scene();if(++frame%4===0)hud();$("damage").style.opacity=String(hurt*2.8);requestAnimationFrame(loop);}
window.addEventListener("resize",resize);
window.addEventListener("blur",()=>{held.clear();keys.clear();save();});
window.addEventListener("pagehide",save);
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();
 if(mode==="pause"&&k==="escape"){start();return;}if(mode!=="play"||e.altKey||e.metaKey||e.ctrlKey)return;
 if(k===" "||k.startsWith("arrow"))e.preventDefault();
 keys.add(k);if(e.repeat)return;
 if(k==="f")useCar();if(["1","2","3"].includes(k))equip(Number(k)-1);if(k==="r")requestReload();if(k==="m")mapOn=!mapOn;
 if(k==="escape"&&!document.pointerLockElement)menuHelp();
 if(k==="l"&&screen.requestPointerLock){try{screen.requestPointerLock()?.catch?.(()=>note("Use drag to look around."));}catch{note("Use drag to look around.");}}
});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
let pointer=null;
screen.addEventListener("pointerdown",e=>{if(mode!=="play")return;screen.focus();pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};if(!document.pointerLockElement)screen.setPointerCapture(e.pointerId);});
function turn(dx,dy){if(driving>=0)return;look-=dx*.005;pitch=clamp(pitch-dy*.003,-.24,.31);}
window.addEventListener("pointermove",e=>{if(mode!=="play")return;
 if(document.pointerLockElement===screen){turn(e.movementX,e.movementY);return;}
 if(pointer?.id!==e.pointerId)return;
 const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
 if(Math.abs(dx)+Math.abs(dy)>1)pointer.moved=true;turn(dx,dy);pointer.x=e.clientX;pointer.y=e.clientY;
});
screen.addEventListener("pointerup",e=>{if(pointer?.id===e.pointerId&&!pointer.moved&&e.pointerType==="mouse")fire();pointer=null;});
screen.addEventListener("pointercancel",()=>pointer=null);
screen.addEventListener("contextmenu",e=>e.preventDefault());
$("help").onclick=()=>{if(mode==="play")menuHelp();};$("mapbtn").onclick=()=>{if(mode==="play")mapOn=!mapOn;};
$("use").onclick=useCar;$("reload").onclick=requestReload;
function bindHold(b,k,initial){b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(mode==="play"){held.add(k);initial?.();}});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>held.delete(k));}
document.querySelectorAll("[data-k]").forEach(b=>bindHold(b,b.dataset.k));bindHold($("run"),"shift");bindHold($("fire"),"fire",fire);
screen.tabIndex=-1;resize();intro();requestAnimationFrame(loop);
