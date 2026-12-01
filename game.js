(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = 960, H = 540, TILE = 32;
  const world = { w: 48, h: 32 };
  const player = { x: 14.5, y: 10.6, dir: "down", moving: false, speed: 3.1 };
  const keys = new Set();
  const inventory = [{name:"Apples",icon:"🍎",qty:8},{name:"Bread",icon:"🍞",qty:5},{name:"Flowers",icon:"🌼",qty:4}];
  let cash = 250, customersWelcomed = 0, itemsSold = 0, paused = false, last = 0, nearby = null;
  let toastTimer = 0, anim = 0;\n  let cameraX = player.x, cameraY = player.y;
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
    // Meadow base with subtle tile texture
    for(let y=0;y<world.h;y++)for(let x=0;x<world.w;x++){
      const main=((x+y)%2?"#80bd82":"#78b77a");
      tile(x,y,main);
      if(((x*17+y*11)%13===0)){rect(x*TILE+5,y*TILE+8,3,2,"#a4d38d");rect(x*TILE+20,y*TILE+23,2,3,"#5d9d6d")}
      if(((x*7+y*19)%37===0)){rect(x*TILE+13,y*TILE+12,2,2,"#f7df9a");rect(x*TILE+15,y*TILE+10,2,2,"#f3e6b4")}
    }
    // Cross-town roads with sidewalk borders
    rect(0,7*TILE,world.w*TILE,5*TILE,"#c6b18d");
    rect(0,7*TILE+5,world.w*TILE,5*TILE-10,"#d9c59e");
    rect(12*TILE,0,6*TILE,world.h*TILE,"#c6b18d");
    rect(12*TILE+5,0,6*TILE,world.h*TILE,"#d9c59e");
    for(let x=0;x<world.w;x++)for(let y=8;y<=10;y++)tile(x,y,(x+y)%2?"#d8c49d":"#d2bd95");
    for(let y=0;y<world.h;y++)for(let x=13;x<=16;x++)tile(x,y,(x+y)%2?"#d8c49d":"#d2bd95");
    // Plaza central decorative paving
    rect(10*TILE,6*TILE,10*TILE,7*TILE,"#bca982");
    rect(10*TILE+5,6*TILE+5,10*TILE-10,7*TILE-10,"#e2d0a9");
    for(let x=10;x<20;x++)for(let y=6;y<13;y++){if((x+y)%3===0)rect(x*TILE+7,y*TILE+7,4,4,"#cbb993")}
    // Fountain basin, water and glints
    rect(14*TILE-23,8*TILE-20,46,46,"#9ccfc8");
    rect(14*TILE-18,8*TILE-15,36,36,"#5faeb4");
    rect(14*TILE-12,8*TILE-9,24,24,"#8bd0c6");
    rect(14*TILE-6,8*TILE-4,12,12,"#e0f4dc");
    rect(14*TILE-2,8*TILE-15,4,11,"#f8fff0");
    rect(14*TILE-8,8*TILE-11,3,2,"#d7fff1");rect(14*TILE+6,8*TILE+8,3,2,"#d7fff1");
    // Park benches
    [[10,8],[18,11],[11,12],[17,7]].forEach(([x,y])=>{rect(x*TILE+4,y*TILE+12,24,6,"#a96f4e");rect(x*TILE+4,y*TILE+10,24,3,"#d39a69");rect(x*TILE+7,y*TILE+18,3,5,"#77543e");rect(x*TILE+22,y*TILE+18,3,5,"#77543e")});
    // Flower beds with stone edging and varied blooms
    [[9,6],[19,6],[9,12],[19,12],[6,5],[23,13],[7,15],[24,4]].forEach(([x,y],i)=>{
      rect(x*TILE+2,y*TILE+4,28,23,"#b8a987");rect(x*TILE+4,y*TILE+6,24,19,"#5f9e6b");
      for(let j=0;j<5;j++){const fx=x*TILE+7+(j%3)*7,fy=y*TILE+9+Math.floor(j/3)*7;rect(fx,fy,3,3,["#f4c5d3","#fff0a5","#d7c4f4","#f5a58d"][((i+j)%4)]);rect(fx+1,fy+2,2,2,"#f8edc0")}
    });
    // Buildings drawn over paths
    obstacles.forEach(drawBuilding);
    // Decorative trees (layered canopy, trunk, shadow)
    [[2,4],[11,3],[18,3],[27,4],[2,14],[10,15],[19,14],[27,15],[5,6],[25,12]].forEach(([x,y],i)=>{
      rect(x*TILE+7,y*TILE+21,18,5,"#42694b55");rect(x*TILE+14,y*TILE+17,5,13,"#936747");
      rect(x*TILE+4,y*TILE+5,24,19,i%2?"#4f9363":"#579d68");rect(x*TILE+8,y*TILE+1,17,18,i%2?"#6caf76":"#72b87c");
      rect(x*TILE+10,y*TILE+6,4,4,"#a0d68c");rect(x*TILE+20,y*TILE+12,3,3,"#3f8057");
      if(i%3===0){rect(x*TILE+12,y*TILE+8,3,3,"#f4c2cf");rect(x*TILE+19,y*TILE+5,3,3,"#f6e4a0")}
    });
    // Lamp posts with warm lanterns
    [[2,7],[27,11],[11,14],[17,5],[20,10],[8,8]].forEach(([x,y])=>{
      rect(x*TILE+14,y*TILE+9,4,18,"#795b48");rect(x*TILE+9,y*TILE+5,14,7,"#ffe28a");rect(x*TILE+11,y*TILE+7,10,3,"#fff5c6");rect(x*TILE+12,y*TILE+12,8,2,"#b6a17b")
    });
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
  function drawPlayerSprite(){
    const px=Math.round(player.x*TILE), py=Math.round(player.y*TILE);
    const walk=player.moving?Math.floor(anim*10)%2:0;
    const step=walk?2:0;
    rect(px-10,py+10,20,4,"#35573e55");
    rect(px-6+(walk?step:0),py+8,5,4,"#6b4b43");
    rect(px+2-(walk?step:0),py+8,5,4,"#6b4b43");
    rect(px-5+(walk?step:0),py+3,4,7,"#59677f");
    rect(px+2-(walk?step:0),py+3,4,7,"#59677f");
    const armSwing=player.moving?(walk?2:-2):0;
    rect(px-9,py-5+armSwing,3,8,"#f1c59f");
    rect(px+6,py-5-armSwing,3,8,"#f1c59f");
    rect(px-7,py-8,14,12,"#e98278");
    rect(px-5,py-6,10,2,"#f7b0a0");
    rect(px-4,py-1,8,3,"#c96a65");
    rect(px-1,py-7,2,3,"#f4d6b2");
    rect(px-6,py-18,12,11,"#f2c79f");
    rect(px-7,py-20,14,5,"#553b35");
    rect(px-7,py-16,3,5,"#553b35");
    rect(px+4,py-16,3,5,"#553b35");
    rect(px-4,py-19,5,3,"#725044");
    if(player.dir==="up"){
      rect(px-7,py-19,14,8,"#553b35");
      rect(px-5,py-15,10,4,"#725044");
    }else if(player.dir==="left"){
      rect(px-4,py-13,2,2,"#453a38");rect(px-2,py-10,2,1,"#d88779");
    }else if(player.dir==="right"){
      rect(px+2,py-13,2,2,"#453a38");rect(px+1,py-10,2,1,"#d88779");
    }else{
      rect(px-3,py-13,2,2,"#453a38");rect(px+2,py-13,2,2,"#453a38");
      rect(px-1,py-10,3,1,"#d88779");
    }
    rect(px+5,py-19,3,3,"#f5d36e");rect(px+6,py-18,1,1,"#fff0b5");
    rect(px-8,py-7,2,4,"#f7b0a0");rect(px+6,py-7,2,4,"#f7b0a0");
  }
  function drawActors(){
    npcs.forEach(n=>{drawCharacter(n.x,n.y,n.color,n.hair,false,Math.floor(anim*5));pixelText(n.name,n.x*TILE,n.y*TILE-25,9,"#fff5d9")});
    drawPlayerSprite();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    const viewW=W/TILE, viewH=H/TILE;
    // Smooth follow with world-edge clamping
    cameraX+=(player.x-cameraX)*0.12;cameraY+=(player.y-cameraY)*0.12;
    const minX=viewW/2,maxX=world.w-viewW/2,minY=viewH/2,maxY=world.h-viewH/2;
    cameraX=clamp(cameraX,minX,maxX);cameraY=clamp(cameraY,minY,maxY);
    ctx.save();
    ctx.translate(W/2-cameraX*TILE,H/2-cameraY*TILE);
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
    const len=Math.hypot(dx,dy)||1;const nx=clamp(player.x+dx/len*player.speed*dt,1,world.w-1),ny=clamp(player.y+dy/len*player.speed*dt,1,world.h-1);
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
  canvas.addEventListener("pointerdown",e=>{if(!el("dialog").classList.contains("hidden"))return;const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;const worldX=(x-W/2)/TILE+cameraX,worldY=(y-H/2)/TILE+cameraY;const dx=worldX-player.x,dy=worldY-player.y;if(Math.hypot(dx,dy)>1.5){keys.clear();player.x=clamp(player.x+Math.sign(dx)*Math.min(Math.abs(dx),1.4),1,29);player.y=clamp(player.y+Math.sign(dy)*Math.min(Math.abs(dy),1.4),1,17)}});
  updateHud();showToast("Welcome to Pixel Plaza! Explore your neighbourhood.");requestAnimationFrame(loop);
})();