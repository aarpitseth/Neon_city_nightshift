"use strict";
const by=id=>document.getElementById(id), canvas=by("view"), ctx=canvas.getContext("2d"), panel=by("panel");
const W=2400,H=1540, KEY="neon-frontier-v1", clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const zones=[
 {name:"Harbor Outpost",x:340,y:770,color:"#6fe9ad"},{name:"Glasswood",x:1080,y:370,color:"#a0e982"},{name:"Echo Dunes",x:1840,y:470,color:"#f4ba71"},{name:"Flooded Relay",x:1610,y:1150,color:"#79dbff"}];
const beacons=[{x:1130,y:290,name:"Glasswood beacon",color:"#a0e982"},{x:1900,y:420,name:"Echo Dunes beacon",color:"#f4ba71"},{x:1610,y:1180,name:"Flooded Relay beacon",color:"#79dbff"}];
const people=[{x:330,y:706,name:"Mira",role:"Signal engineer",color:"#9af2aa"},{x:835,y:810,name:"Ivo",role:"Salvage runner",color:"#ffcf89"},{x:1360,y:930,name:"LYRA",role:"Survey unit",color:"#7ae9ff"}];
const paths=[[[320,770],[835,770],[1040,555],[1130,290]],[[835,770],[1280,630],[1640,540],[1900,420]],[[835,770],[1360,900],[1605,935],[1610,1180]],[[1900,420],[1950,790],[1610,1180]]];
const sites=[{x:330,y:850,name:"Harbor camp"},{x:1300,y:580,name:"The Old Causeway"},{x:2070,y:900,name:"Sunbreak Tower"},{x:1060,y:1180,name:"Moonwater Basin"}];
let phase="title", noticeUntil=0, tm=0, last=0, cooldown=0, shift=0, frame=0, vw=800,vh=600,cam={x:0,y:0};
const fresh=()=>({x:330,y:775,hp:100,energy:100,scrap:0,cells:1,active:[false,false,false],found:[],seen:[],helped:false,job:false,win:false,clock:0});
function load(){
 try{const o=JSON.parse(localStorage.getItem(KEY)); if(!o||!Number.isFinite(o.x)||!Number.isFinite(o.y)||!Array.isArray(o.active)||o.active.length!==3||!Array.isArray(o.found)||!Array.isArray(o.seen))return null; return {...fresh(),...o,x:clamp(o.x,15,W-15),y:clamp(o.y,15,H-15)};}catch{return null;}
}
let previous=load(), p=previous||fresh();
function save(){try{localStorage.setItem(KEY,JSON.stringify(p));return true;}catch{return false;}}
let seed=648435;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function pathDist(x,y){let best=Infinity;for(const path of paths)for(let i=1;i<path.length;i++){const [ax,ay]=path[i-1],[bx,by]=path[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);best=Math.min(best,Math.hypot(x-ax-t*dx,y-ay-t*dy));}return best;}
function zoneAt(o){return zones.reduce((a,b)=>distance(a,o)<distance(b,o)?a:b);}
const props=[],debris=[],caches=[];
for(let i=0;i<650;i++){
 const x=35+rnd()*(W-70),y=35+rnd()*(H-70),o={x,y};const z=zoneAt(o);
 if(pathDist(x,y)<48||[...people,...beacons,...sites].some(k=>distance(k,o)<85)||distance(o,{x:330,y:775})<125)continue;
 props.push({x,y,r:10+rnd()*18,k:z===zones[1]?"tree":z===zones[2]?"rock":z===zones[3]?"reed":"tree",n:rnd()});
}
for(let i=0;i<1100;i++)debris.push({x:rnd()*W,y:rnd()*H,r:rnd()*3+.8,k:rnd()});
[[493,725],[710,875],[930,660],[1020,350],[1260,415],[1480,580],[1780,440],[2000,510],[1990,850],[1770,980],[1530,1100],[1480,1210],[1160,1125],[670,1050],[930,1060],[470,420],[1320,210],[2120,1140],[2300,680],[660,220]].forEach(([x,y],id)=>caches.push({x,y,id,name:"Salvage cache"}));
const droneStarts=[[1130,410],[1185,245],[1770,550],[1970,375],[1650,1100],[1510,1265],[2115,900],[1250,1050]];
const drones=droneStarts.map(([x,y],i)=>({x,y,bx:x,by:y,hp:2,mode:"patrol",sleep:0,j:i,hit:0}));
const keys=new Set(), touches=new Set();
function toast(msg){by("toast").textContent=msg;noticeUntil=tm+3.1;}
function setPanel(title,body,actions,mode="menu",eyebrow="NEON FRONTIER"){
 phase=mode; keys.clear();touches.clear();panel.hidden=false;panel.innerHTML='<div class="label"></div><h2></h2><div class="body"></div><div class="choices"></div>';
 panel.querySelector(".label").textContent=eyebrow;
 let h=panel.querySelector("h2"); if(mode==="title"){const n=document.createElement("h1"); h.replaceWith(n);h=n;}h.textContent=title;
 panel.querySelector(".body").innerHTML=body;
 for(const [i,[label,fn]] of actions.entries()){const b=document.createElement("button");b.textContent=label;if(!i)b.className="primary";b.addEventListener("click",fn);panel.querySelector(".choices").append(b);}
 panel.querySelector("button")?.focus({preventScroll:true});
}
function play(){phase="play";panel.hidden=true;canvas.focus({preventScroll:true});}
function title(){setPanel("Neon Frontier","<p>The relay network is silent. Cross the frontier, deal with its residents, and bring three beacons back online.</p><p class=muted>Free-roam adventure · Keyboard and touch · Local saves</p>",[
 [previous?"Continue":"Start expedition",()=>{play();toast("Talk to Mira at Harbor Outpost");}],
 ...(previous?[["New expedition",()=>setPanel("Start a fresh expedition?","<p>This replaces the save in this browser.</p>",[["Keep my save",title],["Start fresh",()=>{p=fresh();drones.forEach(d=>Object.assign(d,{x:d.bx,y:d.by,hp:2,sleep:0,hit:0,mode:"patrol"}));save();play();}]])]]:[])
 ],"title","A FRONTIER ADVENTURE");}
function quest(){const n=p.active.filter(Boolean).length;return p.win?"The frontier is online. Keep exploring.":n===3?"Return to Mira to bring the network online.":p.job?"Restore the beacons ("+n+"/3). Each needs 2 scrap.":"Talk to Mira at Harbor Outpost.";}
function repair(){if(!p.cells){toast("No repair kits left.");return;}if(p.hp>=100){toast("Your health is already full.");return;}p.cells--;p.hp=Math.min(100,p.hp+45);save();toast("Repair kit used · +45 HP");bag();}
function bag(){setPanel("Inventory","<p><strong>"+p.scrap+" scrap</strong> · <strong>"+p.cells+" repair kits</strong><br>Activated beacons: "+p.active.filter(Boolean).length+"/3<br>Landmarks discovered: "+p.seen.length+"/"+sites.length+"</p><p>"+quest()+"</p>",[["Back to game",play],["Use repair kit",repair],["Save now",()=>toast(save()?"Progress saved on this device.":"This browser is blocking saved progress.")]]);}
function help(){setPanel("Field guide","<p><strong>Move:</strong> WASD / arrow keys<br><strong>Use or talk:</strong> E<br><strong>Pulse:</strong> Space<br><strong>Dash:</strong> Shift<br><strong>Map / Inventory:</strong> M / I</p><p>On your phone, use the on-screen controls. Open caches for scrap, use two scrap at each beacon, and come back to Mira. Drones investigate nearby movement, chase, and retreat when damaged. Pulse uses energy, which recharges over time.</p><p class=muted>Progress is stored in this browser, not shared across devices.</p>",[["Back to game",play]]);}
function map(){setPanel("Frontier map",'<canvas class="mapimg" id="mapcanvas" width="600" height="350" aria-label="Map with beacon and player markers"></canvas><p>'+quest()+'<br><span class=muted>Diamonds: beacons · White dot: you</span></p>',[["Back to game",play]]);const c=by("mapcanvas"), g=c.getContext("2d"), sx=c.width/W,sy=c.height/H;
 g.fillStyle="#1b3433";g.fillRect(0,0,c.width,c.height);
 for(const z of zones){g.fillStyle=z.color;g.globalAlpha=.12;g.beginPath();g.ellipse(z.x*sx,z.y*sy,97,70,0,0,7);g.fill();g.globalAlpha=1;}
 g.strokeStyle="#82a08b";g.lineWidth=2;for(const path of paths){g.beginPath();path.forEach(([x,y],i)=>i?g.lineTo(x*sx,y*sy):g.moveTo(x*sx,y*sy));g.stroke();}
 g.font="bold 16px system-ui";g.textAlign="center";for(const z of zones){g.fillStyle="#e5efe3";g.fillText(z.name,z.x*sx, (z.y+100)*sy);}
 beacons.forEach((b,i)=>{g.fillStyle=p.active[i]?"#b2eda9":b.color;const x=b.x*sx,y=b.y*sy;g.beginPath();g.moveTo(x,y-8);g.lineTo(x+8,y);g.lineTo(x,y+8);g.lineTo(x-8,y);g.fill();});
 g.fillStyle="#fff";g.beginPath();g.arc(p.x*sx,p.y*sy,7,0,7);g.fill();}
function dialog(n){if(n===people[0]){
 if(p.active.every(Boolean)&&!p.win){setPanel("Mira","<p>All three beacons are answering. Ready to link the network?</p>",[["Link the network",()=>{p.win=true;p.job=true;p.scrap+=5;save();setPanel("Frontier restored","<p>The relay network is online. You earned 5 scrap. The world stays open, so keep exploring fields, camps and ruins you missed.</p>",[["Keep exploring",play]],"menu","MAIN QUEST COMPLETE");}],["Not yet",play]],"menu",n.role);return;}
 const body=p.win?"The whole frontier can hear us. Thank you.":p.job?"Each beacon needs two scrap. The caches are green; check off the trails too.":"Three relay beacons went dark. If you can restore them, the outpost will be back in contact with the frontier.";
 setPanel(n.name,"<p>"+body+"</p>",p.job||p.win?[["Back to the trail",play]]:[["I’ll restore them",()=>{p.job=true;save();play();toast("New mission: restore the 3 beacons");}],["I’ll explore first",play]],"menu",n.role);return;}
 if(n===people[1]){const a=[["Back to the trail",play]];if(!p.helped&&p.scrap>=2)a.unshift(["Trade 2 scrap for a repair kit",()=>{p.scrap-=2;p.cells++;p.helped=true;save();play();toast("Trade complete · +1 repair kit");}]);setPanel(n.name,"<p>"+(p.helped?"The kit should hold you together. You can find more in salvage caches.":"I found a spare repair kit. Two scrap and it’s yours. The caches near the old trail usually have some.")+"</p>",a,"menu",n.role);return;}
 setPanel(n.name,"<p>"+(p.active[2]?"Flooded Relay link detected. Your repairs held.":"The drones use short-range sensors. If one locks onto you, break away. A pulse can damage multiple drones up close.")+"</p>",[["Back to the trail",play]],"menu",n.role);
}
function target(){return [...people.map(v=>({v,t:"talk"})),...beacons.map((v,i)=>({v,i,t:"beacon"})),...caches.filter(v=>!p.found.includes(v.id)).map(v=>({v,t:"cache"}))].filter(o=>distance(o.v,p)<=58).sort((a,b)=>distance(a.v,p)-distance(b.v,p))[0];}
function interact(){if(phase!=="play")return;const t=target();if(!t){toast("Move closer to a person, cache, or beacon.");return;}
 if(t.t==="talk"){dialog(t.v);return;}
 if(t.t==="cache"){p.found.push(t.v.id);p.scrap+=t.v.id%4===0?3:2;if(t.v.id%5===2)p.cells++;toast(t.v.id%5===2?"Cache recovered · 2 scrap and a repair kit":"Cache recovered · +"+(t.v.id%4===0?3:2)+" scrap");save();return;}
 if(p.active[t.i]){toast("This beacon is already online.");return;}if(p.scrap<2){toast("You need 2 scrap. Search nearby caches.");return;}
 p.scrap-=2;p.active[t.i]=true;p.job=true;toast(t.v.name+" online · "+p.active.filter(Boolean).length+"/3");save();
}
function pulse(){if(phase!=="play"||cooldown>0)return;if(p.energy<18){toast("Not enough energy.");return;}p.energy-=18;cooldown=.44;shift=.35;
 for(const d of drones)if(!d.sleep&&distance(d,p)<110){d.hp--;d.hit=.25;if(!d.hp){d.sleep=24;p.scrap++;toast("Drone disabled · +1 scrap");save();}}
}
function blocked(x,y){return props.some(o=>o.k!=="reed"&&Math.hypot(o.x-x,o.y-y)<o.r*.78);}
function update(dt){p.clock+=dt;cooldown=Math.max(0,cooldown-dt);shift=Math.max(0,shift-dt);
 const pressed=(k,t)=>keys.has(k)||touches.has(t), xm= +(pressed("d","right")||keys.has("arrowright"))- +(pressed("a","left")||keys.has("arrowleft")), ym= +(pressed("s","down")||keys.has("arrowdown"))- +(pressed("w","up")||keys.has("arrowup"));
 const dash=(xm||ym)&&keys.has("shift")&&p.energy>8;
 p.energy=clamp(p.energy+(dash?-29:13)*dt,0,100);
 if(xm||ym){const speed=(dash?320:184)*dt/Math.hypot(xm,ym), x=clamp(p.x+xm*speed,14,W-14), y=clamp(p.y+ym*speed,14,H-14);if(!blocked(x,p.y))p.x=x;if(!blocked(p.x,y))p.y=y;}
 for(const l of sites)if(distance(l,p)<104&&!p.seen.includes(l.name)){p.seen.push(l.name);toast("Discovered: "+l.name);save();}
 for(const d of drones){
  d.hit=Math.max(0,d.hit-dt);if(d.sleep){d.sleep=Math.max(0,d.sleep-dt);if(!d.sleep)Object.assign(d,{x:d.bx,y:d.by,hp:2,mode:"patrol"});continue;}
  const range=distance(d,p);let tx=d.bx+Math.cos(p.clock*.65+d.j)*65,ty=d.by+Math.sin(p.clock*.70+d.j)*48,speed=43;
  if(d.hp===1&&range<135){tx=d.x+(d.x-p.x);ty=d.y+(d.y-p.y);speed=111;d.mode="retreat";}
  else if(range<(d.mode==="chase"?250:155)&&distance(d,{x:d.bx,y:d.by})<340){tx=p.x;ty=p.y;speed=106;d.mode="chase";}
  else d.mode="patrol";
  const norm=Math.hypot(tx-d.x,ty-d.y);
  if(norm>2){d.x=clamp(d.x+(tx-d.x)/norm*Math.min(speed*dt,norm),15,W-15);d.y=clamp(d.y+(ty-d.y)/norm*Math.min(speed*dt,norm),15,H-15);}
  if(range<23)p.hp-=38*dt;
 }
 if(distance(p,people[0])<115)p.hp=Math.min(100,p.hp+12*dt);
 if(p.hp<=0){p.hp=100;p.energy=100;p.x=330;p.y=775;p.scrap=Math.max(0,p.scrap-1);save();toast("Rescued at Harbor Outpost · lost up to 1 scrap");}
 if(Math.floor(p.clock/9)!==Math.floor((p.clock-dt)/9))save();
}
function resize(){vw=window.innerWidth;vh=window.innerHeight;const pr=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(vw*pr);canvas.height=Math.floor(vh*pr);ctx.setTransform(pr,0,0,pr,0,0);}
function circle(x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function line(points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
function label(v,s,dy){ctx.textAlign="center";ctx.font="bold 13px system-ui";ctx.lineWidth=3;ctx.strokeStyle="#122322";ctx.strokeText(s,v.x,v.y+dy);ctx.fillStyle="#edf6de";ctx.fillText(s,v.x,v.y+dy);}
function draw(){
 cam.x=clamp(p.x-vw/2,0,Math.max(0,W-vw));cam.y=clamp(p.y-vh/2,0,Math.max(0,H-vh));
 ctx.fillStyle="#142322";ctx.fillRect(0,0,vw,vh);
 ctx.save();ctx.translate(-cam.x,-cam.y);
 const vis=o=>o.x>cam.x-90&&o.y>cam.y-90&&o.x<cam.x+vw+90&&o.y<cam.y+vh+90;
 ctx.fillStyle="#273c35";ctx.fillRect(0,0,W,H);
 for(const [x,y,r,col] of [[1090,290,460,"#456747"],[1880,480,550,"#746044"],[1610,1160,435,"#315a5c"],[370,800,365,"#4a6051"]]){const g=ctx.createRadialGradient(x,y,50,x,y,r);g.addColorStop(0,col);g.addColorStop(1,"#314d3e00");circle(x,y,r,g);}
 for(const v of debris)if(vis(v))circle(v.x,v.y,v.r,v.k<.6?"#c8deb420":"#071b1850");
 ctx.lineCap="round";ctx.lineJoin="round";
 for(const path of paths){ctx.lineWidth=37;ctx.strokeStyle="#17292870";line(path);ctx.lineWidth=29;ctx.strokeStyle="#77816d78";line(path);ctx.lineWidth=1.5;ctx.strokeStyle="#c4bea787";ctx.setLineDash([11,11]);line(path);ctx.setLineDash([]);}
 ctx.strokeStyle="#7dbb9a4d";ctx.lineWidth=4;ctx.strokeRect(5,5,W-10,H-10);
 for(const q of [[260,710],[385,690],[263,842]]){const [x,y]=q;ctx.fillStyle="#152726";ctx.fillRect(x-32,y-20,64,44);ctx.fillStyle="#607b6b";ctx.fillRect(x-29,y-23,58,33);ctx.fillStyle="#add7aa";ctx.fillRect(x-16,y+11,32,4);}
 for(const l of sites)if(vis(l)){ctx.strokeStyle="#abc9b56d";ctx.lineWidth=2;ctx.strokeRect(l.x-26,l.y-19,52,38);if(p.seen.includes(l.name))label(l,l.name,44);}
 for(const o of props)if(vis(o)){circle(o.x+3,o.y+6,o.r,"#15282575");if(o.k==="tree"){circle(o.x,o.y,o.r,o.n<.5?"#254937":"#30543c");circle(o.x-4,o.y-5,o.r*.58,"#73936070");}
 else if(o.k==="rock"){ctx.fillStyle=o.n<.5?"#ab8b63":"#5f5c4a";ctx.beginPath();ctx.moveTo(o.x-o.r,o.y);ctx.lineTo(o.x-o.r*.45,o.y-o.r*.65);ctx.lineTo(o.x+o.r*.68,o.y-o.r*.5);ctx.lineTo(o.x+o.r*.85,o.y+o.r*.6);ctx.lineTo(o.x-o.r*.5,o.y+o.r*.6);ctx.fill();}
 else{ctx.strokeStyle="#93c6a969";ctx.lineWidth=2;for(let i=-1;i<=1;i++)line([[o.x+i*4,o.y+5],[o.x+i*8,o.y-11]]);}}
 for(const v of caches)if(vis(v)&&!p.found.includes(v.id)){circle(v.x,v.y,22,"#b4ff941b");ctx.fillStyle="#173e34";ctx.fillRect(v.x-11,v.y-8,22,16);ctx.strokeStyle="#bbfbaa";ctx.lineWidth=1.6;ctx.strokeRect(v.x-11,v.y-8,22,16);ctx.fillStyle="#bbfbaa";ctx.fillRect(v.x-3,v.y-2,6,4);}
 beacons.forEach((b,i)=>{if(!vis(b))return;const color=p.active[i]?"#a9ffc3":b.color;circle(b.x,b.y,35,p.active[i]?"#9fffad39":"#f4dc7726");ctx.fillStyle="#263333";ctx.fillRect(b.x-13,b.y-9,26,22);ctx.fillStyle=color;ctx.fillRect(b.x-4,b.y-39,8,37);circle(b.x,b.y-40,6,color);label(b,p.active[i]?"ONLINE":b.name,29);});
 for(const n of people)if(vis(n)){circle(n.x,n.y+5,15,"#10211e");circle(n.x,n.y,11,n.color);circle(n.x,n.y-5,5,"#132421");label(n,n.name,-20);}
 for(const d of drones)if(!d.sleep&&vis(d)){circle(d.x,d.y,17,d.mode==="chase"?"#f9625348":"#f9ca4c24");circle(d.x,d.y,9,d.hit?"#fff":d.mode==="chase"?"#ff716b":"#e3bc6f");ctx.fillStyle="#351c20";ctx.fillRect(d.x-5,d.y-2,10,4);}
 if(shift){ctx.beginPath();ctx.arc(p.x,p.y,(1-shift/.36)*100+12,0,7);ctx.strokeStyle="rgba(146,238,255,"+(shift/.44)+")";ctx.lineWidth=3;ctx.stroke();}
 circle(p.x,p.y,18,"#06191288");circle(p.x,p.y,12,"#dcffdf");circle(p.x,p.y,7,"#54d9b1");circle(p.x+4,p.y-4,3,"#faffd1");
 ctx.restore();
 const dark=(1-Math.cos(p.clock/140*2*Math.PI))*.15;ctx.fillStyle="rgba(12,13,38,"+dark+")";ctx.fillRect(0,0,vw,vh);
 const vignette=ctx.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.26,vw/2,vh/2,Math.max(vw,vh)*.75);vignette.addColorStop(0,"#0000");vignette.addColorStop(1,"#071817b0");ctx.fillStyle=vignette;ctx.fillRect(0,0,vw,vh);
}
function loop(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;tm+=dt;
 if(phase==="play")update(dt);draw();
 if(++frame%5===0){const n=p.active.filter(Boolean).length;by("zone").textContent=zoneAt(p).name+" · "+n+"/3 beacons";by("meters").textContent="HP "+Math.ceil(p.hp)+" · EN "+Math.floor(p.energy)+" · Scrap "+p.scrap;const t=phase==="play"&&target();by("hint").textContent=t?(t.t==="talk"?"Talk to ":t.t==="cache"?"Open ":"Inspect ")+t.v.name+" · E / Use":"";if(tm>noticeUntil)by("toast").textContent="";}
 requestAnimationFrame(loop);}
window.addEventListener("keydown",e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();if(phase==="play"&&[" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();
 if(k==="escape"&&phase==="menu"){play();return;}
 if(phase!=="play")return;keys.add(k);if(e.repeat)return;if(k==="e")interact();if(k===" ")pulse();if(k==="m")map();if(k==="i")bag();});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
window.addEventListener("blur",()=>{keys.clear();touches.clear();if(phase!=="title")save();});
window.addEventListener("pagehide",()=>{if(phase!=="title")save();});
window.addEventListener("resize",resize);
document.querySelectorAll("[data-m]").forEach(b=>{b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(phase==="play")touches.add(b.dataset.m);});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>touches.delete(b.dataset.m));});
for(const [id,fn] of [["map",map],["bag",bag],["help",help],["act",interact],["pulse",pulse]])by(id).addEventListener("click",()=>{if(phase==="play")fn();});
canvas.tabIndex=-1;resize();title();requestAnimationFrame(loop);
