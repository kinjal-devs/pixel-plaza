(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = 960, H = 540, TILE = 32;
  const world = { w: 48, h: 32 };
  const player = { x: 14.5, y: 10.6, dir: "down", moving: false, speed: 3.1 };
  const pet = { x: 13.5, y: 11.2, moving: false, name: 'Mochi' };
  const keys = new Set();
  const assets = {};
  function loadAsset(name,src){const img=new Image();img.onload=()=>{assets[name]=img};img.onerror=()=>console.warn('Asset failed:',src);img.src=src;}
  loadAsset('ground','assets/ground.png');loadAsset('props','assets/props.png');loadAsset('house','assets/house.png');loadAsset('player','assets/player.png');loadAsset('npcs','assets/npcs.png');loadAsset('pet','assets/pet-cat.svg');
  const inventory = [{name:"Apples",icon:"🍎",qty:8},{name:"Bread",icon:"🍞",qty:5},{name:"Flowers",icon:"🌼",qty:4}];
  let cash = 250, customersWelcomed = 0, itemsSold = 0, paused = false, last = 0, nearby = null;
  let toastTimer = 0, anim = 0;
  let cameraX = player.x, cameraY = player.y;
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
    const ground=assets.ground, props=assets.props;
    for(let y=0;y<world.h;y++)for(let x=0;x<world.w;x++){
      if(ground)ctx.drawImage(ground,0,0,16,16,x*TILE,y*TILE,TILE,TILE);
      else tile(x,y,((x+y)%2)?"#80bd82":"#78b77a");
    }
    for(let x=0;x<world.w;x++)for(let y=8;y<=10;y++){
      if(ground)ctx.drawImage(ground,16,0,16,16,x*TILE,y*TILE,TILE,TILE);else tile(x,y,"#d8c49d");
    }
    for(let y=0;y<world.h;y++)for(let x=13;x<=16;x++){
      if(ground)ctx.drawImage(ground,16,0,16,16,x*TILE,y*TILE,TILE,TILE);else tile(x,y,"#d8c49d");
    }
    for(let x=10;x<20;x++)for(let y=6;y<13;y++){
      if(ground)ctx.drawImage(ground,0,16,16,16,x*TILE,y*TILE,TILE,TILE);else tile(x,y,"#e2d0a9");
    }
    if(props){
      drawProp(6,14.5,8.2,1.5);
      [[10,8],[18,11],[11,12],[17,7]].forEach(([x,y])=>drawProp(3,x,y,1));
      [[2,4,0],[11,3,1],[18,3,0],[27,4,1],[2,14,0],[10,15,0],[19,14,1],[27,15,0],[5,6,1],[25,12,0]].forEach(([x,y,i])=>drawProp(i,x,y,1.45));
      [[2,7],[27,11],[11,14],[17,5],[20,10],[8,8]].forEach(([x,y])=>drawProp(4,x,y,1));
      [[9,6],[19,6],[9,12],[19,12],[6,5],[23,13],[7,15],[24,4]].forEach(([x,y])=>drawProp(5,x,y,1));
      drawProp(7,7,8,1);
    }
    obstacles.forEach(drawBuilding);
  }
  function drawProp(index,x,y,scale=1){
    const img=assets.props;if(!img)return;
    ctx.drawImage(img,(index%4)*32,Math.floor(index/4)*32,32,32,x*TILE-16*scale,y*TILE-16*scale,32*scale,32*scale);
  }
  function drawBuilding(b){
    const x=b.x*TILE,y=b.y*TILE,w=b.w*TILE,h=b.h*TILE;
    if(assets.house){
      ctx.drawImage(assets.house,x-4,y-8,w+8,h+12);
      if(b.type==="shop"){rect(x+w/2-25,y+h-46,50,13,"#fff0ca");pixelText("YOUR SHOP",x+w/2,y+h-36,8,"#36554b");}
    }else{rect(x+5,y+12,w,h,"#46645a");rect(x,y+8,w,h-8,b.wall);rect(x-5,y,w+10,18,b.roof);}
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
  function drawPet(){
    if(!assets.pet)return;
    const px=pet.x*TILE,py=pet.y*TILE;
    const frame=pet.moving?Math.floor(anim*7)%2:0;
    ctx.drawImage(assets.pet,frame*16,0,16,24,px-13,py-28,26,39);
    pixelText(pet.name,px,py-31,8,"#fff5d9");
  }
  function updatePet(dt){
    const dx=player.x-pet.x,dy=player.y-pet.y,d=Math.hypot(dx,dy);
    pet.moving=d>0.8;
    if(d>1.1){const speed=Math.min(4.4,player.speed+0.9);pet.x+=dx/d*speed*dt;pet.y+=dy/d*speed*dt;}
    else if(d<0.6){pet.x+=(player.x-pet.x)*0.02;pet.y+=(player.y-pet.y)*0.02;}
  }
  function drawPlayerSprite(){
    const px=Math.round(player.x*TILE),py=Math.round(player.y*TILE),frame=player.moving&&Math.floor(anim*8)%2;
    // Customized avatar is drawn from palette-based pixel shapes, so every creator choice is visible.
    rect(px-10,py+9,20,5,"#34583b55");
    rect(px-5+(frame?1:0),py+3,4,9,"#574850");rect(px+1-(frame?1:0),py+3,4,9,"#574850");
    rect(px-8,py-8,16,13,customization.outfit);rect(px-6,py-5,12,3,"#ffffff55");
    rect(px-7,py-19,14,13,customization.skin);
    const hair=customization.hair;
    if(customization.style==="short"){rect(px-8,py-21,16,6,hair);rect(px-8,py-17,3,4,hair);}
    else if(customization.style==="curly"){rect(px-8,py-22,5,5,hair);rect(px-3,py-23,6,5,hair);rect(px+3,py-21,5,5,hair);rect(px-8,py-17,3,6,hair);rect(px+5,py-17,3,6,hair);}
    else {rect(px-8,py-22,16,6,hair);rect(px-8,py-17,3,9,hair);rect(px+5,py-17,3,9,hair);}
    if(player.dir!=="up"){if(player.dir==="left")rect(px-5,py-13,2,2,"#453a38");else if(player.dir==="right")rect(px+3,py-13,2,2,"#453a38");else{rect(px-4,py-13,2,2,"#453a38");rect(px+3,py-13,2,2,"#453a38");}}
    if(customization.accessory==="cap"){rect(px-9,py-24,18,4,"#ffd36b");rect(px+2,py-20,8,2,"#ffd36b");}
    if(customization.accessory==="glasses"&&player.dir==="down"){rect(px-6,py-14,5,4,"#5a6e83");rect(px+2,py-14,5,4,"#5a6e83");rect(px-1,py-13,3,1,"#5a6e83");}
    if(customization.accessory==="bow"){rect(px+6,py-22,4,3,"#ff92bd");rect(px+6,py-19,4,3,"#ff92bd");}
    if(frame){rect(px-7,py+11,5,2,"#fff0ce");rect(px+2,py+11,5,2,"#fff0ce");}
    pixelText(customization.name,px,py-44,9,"#fff5d9");
  }
  function drawActors(){
    npcs.forEach((n,i)=>{
      if(assets.npcs)ctx.drawImage(assets.npcs,i*16,0,16,24,n.x*TILE-16,n.y*TILE-39,32,48);
      else drawCharacter(n.x,n.y,n.color,n.hair,false,Math.floor(anim*5));
      pixelText(n.name,n.x*TILE,n.y*TILE-42,9,"#fff5d9");
    });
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
    if(Math.hypot(pet.x-player.x,pet.y-player.y)<1.15){showToast('Mochi is happy! ♥');return}
    const dist=Math.hypot(player.x-22.5,player.y-6.5);
    if(dist<3){openDialog("Your little shop","Your shop is ready! Stock shelves, welcome customers and grow your business.","SHOP");return}
    showToast("Walk closer to someone to interact!");
  }
  function openCharacterCreator(){
    paused=true;
    const palettes={skin:[["Light","#f2c79f"],["Peach","#e9ad85"],["Warm","#c9875e"],["Deep","#8f5b42"]],hair:[["Brown","#553b35"],["Black","#29252b"],["Blonde","#e5bd69"],["Pink","#d875a5"],["Blue","#6c8bc7"]],outfit:[["Coral","#e98278"],["Mint","#6cae91"],["Lavender","#9b83c6"],["Sky","#76a8d5"],["Sunny","#e6b858"]]};
    function group(label,key,items){return '<div class="creator-group"><label>'+label+'</label><div class="swatches">'+items.map(v=>'<button type="button" class="swatch '+(customization[key]===v[1]?'selected':'')+'" style="--swatch:'+v[1]+'" title="'+v[0]+'" aria-label="'+v[0]+'" data-avatar-key="'+key+'" data-avatar-value="'+v[1]+'"></button>').join("")+'</div></div>';}
    const content=el("avatar-options");
    content.innerHTML='<div class="creator-preview"><div class="avatar-preview"><span class="mini-hair" style="background:'+customization.hair+'"></span><span class="mini-face" style="background:'+customization.skin+'"></span><span class="mini-body" style="background:'+customization.outfit+'"></span></div><input id="avatar-name" maxlength="14" value="'+customization.name.replace(/"/g,'&quot;')+'" placeholder="Character name"></div>'+
      group("SKIN TONE","skin",palettes.skin)+group("HAIR COLOUR","hair",palettes.hair)+group("OUTFIT","outfit",palettes.outfit)+
      '<div class="creator-group"><label>HAIRSTYLE</label><div class="choice-row"><button data-avatar-key="style" data-avatar-value="short">Short</button><button data-avatar-key="style" data-avatar-value="long">Long</button><button data-avatar-key="style" data-avatar-value="curly">Curly</button></div></div>'+
      '<div class="creator-group"><label>ACCESSORY</label><div class="choice-row"><button data-avatar-key="accessory" data-avatar-value="none">None</button><button data-avatar-key="accessory" data-avatar-value="cap">Cap</button><button data-avatar-key="accessory" data-avatar-value="glasses">Glasses</button><button data-avatar-key="accessory" data-avatar-value="bow">Bow</button></div></div>';
    content.querySelectorAll("[data-avatar-key]").forEach(btn=>btn.addEventListener("click",()=>{customization[btn.dataset.avatarKey]=btn.dataset.avatarValue;saveAvatar();openCharacterCreator();}));
    el("avatar-name").addEventListener("input",e=>{customization.name=e.target.value.trim()||"Sunny";saveAvatar();});
    el("character-modal").classList.remove("hidden");
  }
  function saveAvatar(){try{localStorage.setItem("pixelPlazaAvatar",JSON.stringify(customization));}catch{}}
  function closeCharacterCreator(){el("character-modal").classList.add("hidden");paused=false;}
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
  function loop(time){const dt=Math.min((time-last)/1000||0,0.04);last=time;if(!paused){anim+=dt;move(dt);updatePet(dt)}nearby=nearestNpc();el("interaction").classList.toggle("hidden",!nearby);if(nearby)el("interaction-text").textContent="TALK TO "+nearby.name.toUpperCase();draw();requestAnimationFrame(loop)}
  document.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();if(e.key==="e"||e.key==="E"){if(el("dialog").classList.contains("hidden"))interact();else closeDialog()}else if(e.key==="Escape"){closeDialog();paused=false}else keys.add(e.key)});
  document.addEventListener("keyup",e=>keys.delete(e.key));
  document.querySelectorAll("[data-dir]").forEach(btn=>{const dir=btn.dataset.dir;btn.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(dir);btn.setPointerCapture(e.pointerId)});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>btn.addEventListener(ev,()=>keys.delete(dir)))});
  el("action").addEventListener("click",interact);el("bag").addEventListener("click",showBag);
  el("style-character").addEventListener("click",openCharacterCreator);el("avatar-save").addEventListener("click",closeCharacterCreator);el("avatar-close").addEventListener("click",closeCharacterCreator);
  el("pause").addEventListener("click",()=>{paused=!paused;if(paused)openDialog("Taking a break?","Your plaza is paused. Come back when you're ready!","PAUSED");else closeDialog()});
  el("fullscreen").addEventListener("click",async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{showToast("Fullscreen isn't available in this browser.")}});
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",closeDialog));
  el("dialog-primary").addEventListener("click",closeDialog);
  canvas.addEventListener("pointerdown",e=>{if(!el("dialog").classList.contains("hidden"))return;const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;const worldX=(x-W/2)/TILE+cameraX,worldY=(y-H/2)/TILE+cameraY;const dx=worldX-player.x,dy=worldY-player.y;if(Math.hypot(dx,dy)>1.5){keys.clear();player.x=clamp(player.x+Math.sign(dx)*Math.min(Math.abs(dx),1.4),1,world.w-1);player.y=clamp(player.y+Math.sign(dy)*Math.min(Math.abs(dy),1.4),1,world.h-1)}});
  updateHud();showToast("Welcome to Pixel Plaza! Explore your neighbourhood.");requestAnimationFrame(loop);
})();