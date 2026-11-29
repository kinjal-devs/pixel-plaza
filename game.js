(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = 960, H = 540, TILE = 32;
  const world = { w: 30, h: 18 };
  const player = { x: 14.5, y: 10.6, dir: "down", moving: false, speed: 3.1 };
  const keys = new Set();
  const inventory = [{name:"Apples",icon:"🍎",qty:8},{name:"Bread",icon:"🍞",qty:5},{name:"Flowers",icon:"🌼",qty:4}];
  let cash = 250, customersWelcomed = 0, itemsSold = 0, paused = false, last = 0, nearby = null;
  let toastTimer = 0, anim = 0;
  const npcs = [
    {x:9.4,y:7.1,color:"#e78c70",hair:"#503b38",name:"Mia",kind:"customer",greeted:false},
    {x:20.2,y:9.3,color:"#82a9d4",hair:"#4b3832",name:"Noah",kind:"customer",greeted:false},
    {x:25.4,y:5.6,color:"#d4a2cf",hair:"#654b3e",name:"Ava",kind:"customer",greeted:false}
  ];
  const obstacles = [
    {x:4,y:3,w:6,h:3,type:"house",roof:"#e98c78",wall:"#f5d7a3"},
    {x:19,y:2,w:7,h:4,type:"shop",roof:"#6ba98c",wall:"#f3dcae"},
    {x:3,y:12,w:5,h:3,type:"treehouse",roof:"#d8a85f",wall:"#e7c88f"}
  ];
  const el = id => document.getElementById(id);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
  function pixelText(text,x,y,size=10,color="#fff4d9",align="center"){ctx.font=`bold ${size}px Nunito, sans-serif`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(text,x,y)}
  function tile(x,y,color){rect(x*TILE,y*TILE,TILE,TILE,color);rect(x*TILE+3,y*TILE+5,2,2,"#ffffff18");rect(x*TILE+21,y*TILE+20,2,2,"#294f3a18")}
  function drawWorld(){
    for(let y=0;y<world.h;y++)for(let x=0;x<world.w;x++){
      const road=(y>=8&&y<=10)||(x>=13&&x<=15);
      tile(x,y,road?((x+y)%2?"#d7bd8e":"#cfb487"):((x+y)%2?"#78b77f":"#73b178"));
      if(!road&&((x*13+y*7)%19===0)){rect(x*TILE+8,y*TILE+11,3,3,"#b7d58a");rect(x*TILE+12,y*TILE+14,2,2,"#f1d78d")}
    }
    // Plaza path edging
    for(let x=0;x<world.w;x++){if(x%2===0){rect(x*TILE,8*TILE, TILE,2,"#f1d6a6");rect(x*TILE,11*TILE-2,TILE,2,"#b59c78")}}
    // central fountain
    rect(14*TILE-21,8*TILE-18,42,42,"#a8d8d0");rect(14*TILE-16,8*TILE-13,32,32,"#5fabb0");rect(14*TILE-7,8*TILE-7,14,14,"#d4f1e3");rect(14*TILE-2,8*TILE-13,4,10,"#f4fbdf");
    obstacles.forEach(drawBuilding);
    // lamp posts and flower beds
    [[2,7],[27,11],[11,14],[17,5]].forEach(([x,y])=>{rect(x*TILE+14,y*TILE+9,4,18,"#795b48");rect(x*TILE+9,y*TILE+5,14,7,"#ffe28a");rect(x*TILE+11,y*TILE+7,10,3,"#fff5c6")});
    [[11,4],[17,13],[8,15],[27,15]].forEach(([x,y])=>{rect(x*TILE+4,y*TILE+7,22,17,"#57966c");rect(x*TILE+8,y*TILE+3,14,20,"#6eaf78");rect(x*TILE+13,y*TILE+13,3,3,"#ffdb8b")});
  }
  function drawBuilding(b){
    const x=b.x*TILE,y=b.y*TILE,w=b.w*TILE,h=b.h*TILE;
    rect(x+5,y+12,w,h,"#46645a");rect(x,y+8,w,h-8,b.wall);
    rect(x-5,y,w+10,18,b.roof);rect(x+8,y+18,w-16,5,"#fff0ca");
    if(b.type==="shop"){
      rect(x+w/2-24,y+h-43,48,43,"#76594a");rect(x+w/2-18,y+h-38,36,32,"#b7e0d4");
      rect(x+w/2-25,y-14,50,18,"#fff0ca");pixelText("YOUR SHOP",x+w/2,y-2,8,"#36554b");
      rect(x+22,y+29,29,24,"#d8f0d8");rect(x+w-51,y+29,29,24,"#d8f0d8");
    } else {
      rect(x+w/2-17,y+h-42,34,42,"#8c6250");rect(x+15,y+27,25,22,"#c5e8dd");rect(x+w-40,y+27,25,22,"#c5e8dd");
      rect(x+w/2-5,y+h-25,3,3,"#f8d878");
    }
  }
  function drawCharacter(x,y,color,hair,isPlayer=false,frame=0){
    const px=x*TILE, py=y*TILE;
    // soft shadow
    rect(px-8,py+9,17,5,"#34583b55");
    // legs
    rect(px-5,py+4,4,8,"#574b50");rect(px+2,py+4,4,8,"#574b50");
    // body
    rect(px-8,py-7,16,13,color);rect(px-6,py-5,12,3,"#ffffff55");
    // head and hair
    rect(px-7,py-18,14,13,"#f2c79f");rect(px-8,py-20,16,6,hair);rect(px-8,py-15,3,5,hair);
    rect(px-4,py-13,2,2,"#453a38");rect(px+3,py-13,2,2,"#453a38");
    if(isPlayer){rect(px-9,py-23,18,4,"#f5d36e");rect(px-5,py-25,10,3,"#f5d36e")}
    if(frame%2===0){rect(px-6,py+10,5,2,"#fff0ce");rect(px+2,py+10,5,2,"#fff0ce")}
  }
  function drawActors(){
    npcs.forEach(n=>{drawCharacter(n.x,n.y,n.color,n.hair,false,Math.floor(anim*5));pixelText(n.name,n.x*TILE,n.y*TILE-25,9,"#fff5d9")});
    drawCharacter(player.x,player.y,"#e58b72","#5a4038",true,Math.floor(anim*7));
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    ctx.save();
    const scale=Math.max(W/(world.w*TILE),H/(world.h*TILE));
    const ox=(W-world.w*TILE*scale)/2, oy=(H-world.h*TILE*scale)/2;
    ctx.translate(ox,oy);ctx.scale(scale,scale);
    drawWorld();drawActors();
    ctx.restore();
  }
  function showToast(message){const t=el("toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),1900)}
  function updateHud(){el("cash").textContent="$"+cash;el("level").textContent="LV 1";const goals=el("quest-panel").querySelectorAll(".goal-check");goals[0].textContent=customersWelcomed?"✓":"○";goals[1].textContent=itemsSold>=3?"✓":"○";goals[2].textContent=cash>=300?"✓":"○"}
  function openDialog(title,copy,eyebrow="PIXEL PLAZA",content=""){
    el("dialog-title").textContent=title;el("dialog-copy").textContent=copy;el("dialog-eyebrow").textContent=eyebrow;el("dialog-content").innerHTML=content;el("dialog").classList.remove("hidden");
  }
  function closeDialog(){el("dialog").classList.add("hidden")}
  function nearestNpc(){let best=null,d=1.45;npcs.forEach(n=>{const dist=Math.hypot(n.x-player.x,n.y-player.y);if(dist<d){d=dist;best=n}});return best}
  function interact(){
    const n=nearby||nearestNpc();
    if(n){
      if(!n.greeted){n.greeted=true;customersWelcomed++;openDialog(`Hi, I'm ${n.name}!`,"Welcome to the neighbourhood! I’d love to shop at your store.","NEW CUSTOMER",'<div class="inventory-slot">🛍️<br>Customer added</div>');}
      else {openDialog(`${n.name} is browsing`,"Your shop is just getting started. Open the shop and stock some lovely items!","CUSTOMER");}
      updateHud();return;
    }
    const dist=Math.hypot(player.x-22.5,player.y-6.5);
    if(dist<3){openDialog("Your little shop","Your shop is ready! Stock shelves, welcome customers and grow your business.","SHOP");return}
    showToast("Walk closer to someone to interact!");
  }
  function showBag(){
    const content='<div class="inventory-grid">'+inventory.map(i=>`<div class="inventory-slot"><b>${i.icon}</b>${i.name}<br>x${i.qty}</div>`).join("")+'</div>';
    openDialog("Backpack","Everything you are carrying right now.", "INVENTORY",content);
  }
  function move(dt){
    let dx=0,dy=0;
    if(keys.has("ArrowUp")||keys.has("w")||keys.has("up"))dy--;
    if(keys.has("ArrowDown")||keys.has("s")||keys.has("down"))dy++;
    if(keys.has("ArrowLeft")||keys.has("a")||keys.has("left"))dx--;
    if(keys.has("ArrowRight")||keys.has("d")||keys.has("right"))dx++;
    player.moving=!!(dx||dy);if(!player.moving)return;
    if(Math.abs(dx)>Math.abs(dy))player.dir=dx>0?"right":"left";else player.dir=dy>0?"down":"up";
    const len=Math.hypot(dx,dy)||1;const nx=clamp(player.x+dx/len*player.speed*dt,1,29),ny=clamp(player.y+dy/len*player.speed*dt,1,17);
    const blocked=obstacles.some(b=>nx>b.x-0.4&&nx<b.x+b.w+0.4&&ny>b.y-0.3&&ny<b.y+b.h+0.2);
    if(!blocked){player.x=nx;player.y=ny}
  }
  function loop(time){const dt=Math.min((time-last)/1000||0,0.04);last=time;if(!paused){anim+=dt;move(dt)}nearby=nearestNpc();el("interaction").classList.toggle("hidden",!nearby);if(nearby)el("interaction-text").textContent="TALK TO "+nearby.name.toUpperCase();draw();requestAnimationFrame(loop)}
  document.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();if(e.key==="e"||e.key==="E"){if(el("dialog").classList.contains("hidden"))interact();else closeDialog()}else if(e.key==="Escape"){closeDialog();paused=false}else keys.add(e.key)});
  document.addEventListener("keyup",e=>keys.delete(e.key));
  document.querySelectorAll("[data-dir]").forEach(btn=>{const dir=btn.dataset.dir;btn.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(dir);btn.setPointerCapture(e.pointerId)});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>btn.addEventListener(ev,()=>keys.delete(dir)))});
  el("action").addEventListener("click",interact);el("bag").addEventListener("click",showBag);
  el("pause").addEventListener("click",()=>{paused=!paused;if(paused)openDialog("Taking a break?","Your plaza is paused. Come back when you're ready!","PAUSED");else closeDialog()});
  el("fullscreen").addEventListener("click",async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{showToast("Fullscreen isn't available in this browser.")}});
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeDialog));
  el("dialog-primary").addEventListener("click",closeDialog);
  canvas.addEventListener("pointerdown",e=>{if(!el("dialog").classList.contains("hidden"))return;const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;const worldX=x/ W*world.w,worldY=y/H*world.h;const dx=worldX-player.x,dy=worldY-player.y;if(Math.hypot(dx,dy)>1.5){keys.clear();player.x=clamp(player.x+Math.sign(dx)*Math.min(Math.abs(dx),1.4),1,29);player.y=clamp(player.y+Math.sign(dy)*Math.min(Math.abs(dy),1.4),1,17)}});
  updateHud();showToast("Welcome to Pixel Plaza! Explore your neighbourhood.");requestAnimationFrame(loop);
})();