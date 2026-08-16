
(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("startOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const hephaestusOverlay = document.getElementById("hephaestusOverlay");
  const finalStats = document.getElementById("finalStats");

  const startBtn = document.getElementById("startBtn");
  const restartBtn = document.getElementById("restartBtn");
  const hephaestusBtn = document.getElementById("hephaestusBtn");

  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  addEventListener("resize", resize);
  resize();

  const lanes = [-1,0,1];
  const state = {
    running:false, time:0, distance:0, coins:0, prayers:0, arete:1, areteTimer:0,
    hull:3, heat:0, greekFireLocked:0, shipLane:0, shipX:0, targetX:0,
    speed:310, objects:[], particles:[], spawnTimer:0, fireCooldown:0,
    poseidon:0, firstOverheatCinematic:false, rewinding:false, gameOver:false
  };

  function reset() {
    Object.assign(state, {
      running:true, time:0, distance:0, coins:0, prayers:0, arete:1, areteTimer:0,
      hull:3, heat:0, greekFireLocked:0, shipLane:0, shipX:0, targetX:0,
      speed:310, objects:[], particles:[], spawnTimer:0, fireCooldown:0,
      poseidon:0, firstOverheatCinematic:false, rewinding:false, gameOver:false
    });
    state.shipX = laneX(0);
    state.targetX = state.shipX;
  }

  function laneX(lane){
    const center = W/2;
    const spread = Math.min(W*.22, 170);
    return center + lane * spread;
  }

  function startGame(){
    reset();
    startOverlay.classList.remove("visible");
    gameOverOverlay.classList.remove("visible");
    hephaestusOverlay.classList.remove("visible");
  }

  function gameOver(){
    if(state.gameOver) return;
    state.gameOver = true;
    state.running = false;
    finalStats.innerHTML = `Distancia: <b>${Math.floor(state.distance)} m</b><br>Dracmas: <b>${state.coins}</b><br>Oraciones: <b>${state.prayers}</b><br>Areté máxima: <b>x${state.arete}</b>`;
    gameOverOverlay.classList.add("visible");
  }

  function move(dir){
    if(!state.running || state.rewinding) return;
    state.shipLane = Math.max(-1, Math.min(1, state.shipLane + dir));
    state.targetX = laneX(state.shipLane);
  }

  function fireGreek(){
    if(!state.running || state.rewinding || state.greekFireLocked > 0 || state.fireCooldown > 0) return;
    state.fireCooldown = .085;
    state.heat = Math.min(100, state.heat + 4.2);

    const y = H * .76;
    state.particles.push({x:state.shipX, y:y-24, vx:(Math.random()-.5)*18, vy:-520, life:.72, kind:"fire", size:10+Math.random()*8});

    // Hit first enemy roughly in front of the ship.
    const target = state.objects
      .filter(o => o.kind === "enemy" && Math.abs(o.x - state.shipX) < 95 && o.y < y && o.y > H*.12)
      .sort((a,b)=>b.y-a.y)[0];

    if(target){
      target.hp -= state.heat >= 90 ? 2 : 1;
      burst(target.x, target.y, "fire");
      if(target.hp <= 0){
        target.dead = true;
        state.coins += 10;
        addArete(1);
      }
    }

    if(state.heat >= 100) triggerOverheat();
  }

  function triggerOverheat(){
    state.heat = 100;
    state.hull -= 1;
    state.greekFireLocked = 18;
    burst(state.shipX, H*.73, "explosion");
    state.speed *= .85;

    const alreadySeen = localStorage.getItem("odisea_hefesto_seen") === "1";
    if(!alreadySeen){
      state.rewinding = true;
      state.running = false;
      state.firstOverheatCinematic = true;
      setTimeout(() => hephaestusOverlay.classList.add("visible"), 700);
      return;
    }
    if(state.hull <= 0) setTimeout(gameOver, 350);
  }

  function concludeHephaestus(){
    localStorage.setItem("odisea_hefesto_seen","1");
    hephaestusOverlay.classList.remove("visible");
    state.hull = 3;
    state.heat = 70;
    state.greekFireLocked = 0;
    state.speed = Math.max(310, state.speed / .85);
    state.rewinding = false;
    state.running = true;
    burst(state.shipX, H*.73, "forge");
  }

  function addArete(n){
    state.arete = Math.min(12, state.arete + n);
    state.areteTimer = 3.2;
  }

  function burst(x,y,kind){
    const count = kind==="explosion" ? 45 : kind==="forge" ? 55 : 18;
    for(let i=0;i<count;i++){
      const a = Math.random()*Math.PI*2;
      const sp = 80+Math.random()*260;
      state.particles.push({
        x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,
        life:.35+Math.random()*.75,
        kind: kind==="forge" ? "spark" : (kind==="fire"||kind==="explosion" ? "fire":"foam"),
        size:2+Math.random()*8
      });
    }
  }

  function spawn(){
    const kindRoll = Math.random();
    const lane = lanes[(Math.random()*lanes.length)|0];
    const x = laneX(lane);
    if(kindRoll < .48){
      state.objects.push({kind:"coin",x,y:-30,r:13,dead:false});
      if(Math.random()<.45){
        state.objects.push({kind:"coin",x,y:-95,r:13,dead:false});
      }
    } else if(kindRoll < .78){
      state.objects.push({kind:"rock",x,y:-45,r:30+Math.random()*13,dead:false});
    } else {
      state.objects.push({kind:"enemy",x,y:-60,r:34,hp:3,dead:false});
    }
  }

  function update(dt){
    state.time += dt;
    if(!state.running) {
      updateParticles(dt);
      return;
    }

    state.distance += state.speed * dt / 10;
    state.speed = Math.min(620, state.speed + dt*2.6);
    state.shipX += (state.targetX-state.shipX) * Math.min(1, dt*11);

    state.spawnTimer -= dt;
    if(state.spawnTimer <= 0){
      spawn();
      state.spawnTimer = Math.max(.34, .78 - state.speed/1300);
    }

    state.fireCooldown = Math.max(0, state.fireCooldown-dt);
    state.greekFireLocked = Math.max(0, state.greekFireLocked-dt);

    if(state.greekFireLocked <= 0) state.heat = Math.max(0, state.heat - 14*dt);
    else state.heat = Math.max(35, state.heat - 5*dt);

    if(state.areteTimer > 0){
      state.areteTimer -= dt;
    } else {
      state.arete = Math.max(1, state.arete - dt*.35);
    }

    const shipY = H*.76;
    for(const o of state.objects){
      o.y += state.speed * dt;
      if(o.dead) continue;
      const dx = o.x-state.shipX, dy = o.y-shipY;
      if(Math.hypot(dx,dy) < (o.r+34)){
        if(o.kind==="coin"){
          o.dead=true; state.coins += Math.ceil(state.arete);
          if(Math.random()<.08) state.prayers += 1;
          addArete(.18);
          burst(o.x,o.y,"coin");
        } else {
          o.dead=true;
          state.hull -= 1;
          state.arete = 1;
          state.areteTimer = 0;
          burst(o.x,o.y,"explosion");
          if(state.hull <= 0) gameOver();
        }
      }
    }
    state.objects = state.objects.filter(o=>!o.dead && o.y < H+90);

    updateParticles(dt);
  }

  function updateParticles(dt){
    for(const p of state.particles){
      p.x += p.vx*dt;
      p.y += p.vy*dt;
      p.vy += (p.kind==="fire" ? -35 : 120)*dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter(p=>p.life>0);
  }

  function draw(){
    drawSea();
    drawTrack();
    drawObjects();
    drawShip();
    drawParticles();
    drawHUD();
  }

  function drawSea(){
    const g = ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"#143b50");
    g.addColorStop(.5,"#0b4861");
    g.addColorStop(1,"#062a3a");
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);

    // horizon glow
    const hg=ctx.createLinearGradient(0,0,W,0);
    hg.addColorStop(0,"rgba(244,173,88,0)");
    hg.addColorStop(.5,"rgba(244,173,88,.22)");
    hg.addColorStop(1,"rgba(244,173,88,0)");
    ctx.fillStyle=hg; ctx.fillRect(0,H*.11,W,H*.17);

    ctx.strokeStyle="rgba(255,255,255,.16)";
    ctx.lineWidth=1;
    const t=state.time*2.1;
    for(let y=H*.23;y<H;y+=28){
      ctx.beginPath();
      for(let x=0;x<=W;x+=22){
        const yy=y+Math.sin(x*.035+t+y*.01)*4;
        x===0?ctx.moveTo(x,yy):ctx.lineTo(x,yy);
      }
      ctx.stroke();
    }

    // cliffs
    ctx.fillStyle="#15272b";
    ctx.beginPath(); ctx.moveTo(0,H*.27); ctx.lineTo(W*.12,H*.19); ctx.lineTo(W*.24,H*.3); ctx.lineTo(W*.31,H*.38); ctx.lineTo(0,H*.45); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W,H*.24); ctx.lineTo(W*.88,H*.18); ctx.lineTo(W*.78,H*.29); ctx.lineTo(W*.71,H*.39); ctx.lineTo(W,H*.46); ctx.closePath(); ctx.fill();

    // distant temple
    const tx=W*.79, ty=H*.22;
    ctx.fillStyle="#c8b78c";
    ctx.fillRect(tx,ty,80,7);
    ctx.fillRect(tx+8,ty-8,64,8);
    for(let i=0;i<6;i++) ctx.fillRect(tx+12+i*10,ty+7,4,25);
  }

  function drawTrack(){
    const horizonY=H*.28;
    const shipY=H*.76;
    const spreadBottom=Math.min(W*.32,230);
    const spreadTop=Math.min(W*.08,55);
    ctx.strokeStyle="rgba(213,173,93,.14)";
    ctx.setLineDash([10,18]);
    for(const lane of [-.5,.5]){
      ctx.beginPath();
      ctx.moveTo(W/2+lane*spreadTop,horizonY);
      ctx.lineTo(W/2+lane*spreadBottom,shipY+60);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function drawObjects(){
    for(const o of state.objects){
      if(o.kind==="coin"){
        ctx.save();
        ctx.translate(o.x,o.y);
        ctx.fillStyle="#e7bd4e"; ctx.beginPath(); ctx.arc(0,0,o.r,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle="#fff0a8"; ctx.lineWidth=2; ctx.stroke();
        ctx.fillStyle="#8b6415"; ctx.font="bold 16px Georgia"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("Ω",0,1);
        ctx.restore();
      } else if(o.kind==="rock"){
        ctx.fillStyle="#4c5756";
        ctx.beginPath(); ctx.moveTo(o.x-o.r,o.y+o.r*.6); ctx.lineTo(o.x-o.r*.35,o.y-o.r); ctx.lineTo(o.x+o.r*.6,o.y-o.r*.45); ctx.lineTo(o.x+o.r,o.y+o.r*.65); ctx.closePath(); ctx.fill();
        ctx.fillStyle="#73817b"; ctx.beginPath(); ctx.arc(o.x-o.r*.15,o.y-o.r*.18,o.r*.24,0,Math.PI*2); ctx.fill();
      } else if(o.kind==="enemy"){
        ctx.save(); ctx.translate(o.x,o.y);
        ctx.fillStyle="#5b231d";
        ctx.beginPath(); ctx.moveTo(-36,18);ctx.lineTo(36,18);ctx.lineTo(22,34);ctx.lineTo(-24,34);ctx.closePath();ctx.fill();
        ctx.fillStyle="#b84d34";ctx.fillRect(-4,-36,8,52);
        ctx.beginPath();ctx.moveTo(4,-34);ctx.lineTo(35,-7);ctx.lineTo(4,-7);ctx.closePath();ctx.fill();
        ctx.strokeStyle="#2b1712";ctx.lineWidth=3;
        for(let i=-25;i<=25;i+=10){ctx.beginPath();ctx.moveTo(i,25);ctx.lineTo(i+(i<0?-18:18),37);ctx.stroke();}
        ctx.restore();
      }
    }
  }

  function drawShip(){
    const y=H*.76;
    ctx.save(); ctx.translate(state.shipX,y);
    // wake
    ctx.fillStyle="rgba(255,255,255,.18)";
    ctx.beginPath();ctx.moveTo(-55,24);ctx.lineTo(-115,100);ctx.lineTo(-20,45);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(55,24);ctx.lineTo(115,100);ctx.lineTo(20,45);ctx.closePath();ctx.fill();

    ctx.fillStyle="#6f3e22";
    ctx.beginPath();ctx.moveTo(-43,10);ctx.lineTo(0,-22);ctx.lineTo(43,10);ctx.lineTo(28,72);ctx.lineTo(-28,72);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#c48c4c";ctx.lineWidth=3;ctx.stroke();

    // mast/sail
    ctx.strokeStyle="#2b1c12";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,20);ctx.lineTo(0,-75);ctx.stroke();
    ctx.fillStyle="#d6c9a3";ctx.beginPath();ctx.moveTo(-50,-67);ctx.lineTo(48,-58);ctx.lineTo(42,-15);ctx.lineTo(-42,-20);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#3f3428";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#1d5f87";ctx.font="bold 38px Georgia";ctx.textAlign="center";ctx.fillText("Ψ",0,-34);

    // greek fire nozzle
    ctx.fillStyle="#8d6d43";ctx.fillRect(-9,-5,18,28);
    ctx.fillStyle="#c6a05e";ctx.beginPath();ctx.arc(0,-8,12,0,Math.PI*2);ctx.fill();

    ctx.restore();
  }

  function drawParticles(){
    for(const p of state.particles){
      ctx.globalAlpha=Math.max(0,p.life);
      if(p.kind==="fire"){ctx.fillStyle="#ff8a24";}
      else if(p.kind==="spark"){ctx.fillStyle="#ffd56a";}
      else {ctx.fillStyle="#cfefff";}
      ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  function meter(x,y,w,h,value,color){
    ctx.fillStyle="rgba(0,0,0,.48)";ctx.fillRect(x,y,w,h);
    ctx.fillStyle=color;ctx.fillRect(x+2,y+2,(w-4)*Math.max(0,Math.min(1,value)),h-4);
    ctx.strokeStyle="rgba(255,255,255,.22)";ctx.strokeRect(x,y,w,h);
  }

  function drawHUD(){
    ctx.textBaseline="top";
    ctx.fillStyle="rgba(3,9,14,.68)";
    ctx.fillRect(14,14,175,118);
    ctx.fillStyle="#f2dfb6";ctx.font="700 28px Georgia";ctx.fillText(`${Math.floor(state.distance)} m`,26,24);
    ctx.font="20px Georgia";ctx.fillText(`🪙 ${state.coins}`,26,60);
    ctx.fillText(`🙏 ${state.prayers}`,26,90);

    ctx.fillStyle="rgba(3,9,14,.68)";
    ctx.fillRect(W/2-82,16,164,64);
    ctx.fillStyle="#d5ad5d";ctx.font="700 22px Georgia";ctx.textAlign="center";ctx.fillText(`ARETÉ x${Math.max(1,Math.floor(state.arete))}`,W/2,27);
    meter(W/2-58,57,116,10,Math.min(1,state.areteTimer/3.2),"#d5ad5d");

    // Hull
    ctx.textAlign="left";ctx.fillStyle="rgba(3,9,14,.68)";ctx.fillRect(14,H-92,205,68);
    ctx.fillStyle="#f2dfb6";ctx.font="17px Georgia";ctx.fillText("CASCO",26,H-81);
    ctx.font="25px Georgia";ctx.fillText("🛡️".repeat(Math.max(0,state.hull))+"◻️".repeat(Math.max(0,3-state.hull)),26,H-57);

    // Greek fire
    const fw=Math.min(290,W*.43), fx=W-fw-14, fy=H-104;
    ctx.fillStyle="rgba(3,9,14,.74)";ctx.fillRect(fx,fy,fw,80);
    ctx.fillStyle="#f2dfb6";ctx.font="16px Georgia";ctx.fillText("🔥 FUEGO GRIEGO",fx+14,fy+10);
    const heatColor = state.heat >= 90 ? "#ff3c1f" : state.heat >= 70 ? "#ff8a2a" : "#e8b657";
    meter(fx+14,fy+37,fw-28,15,state.heat/100,heatColor);
    ctx.font="14px system-ui";ctx.fillStyle=state.heat>=90?"#ff8b79":"#d9e1e6";
    const lock = state.greekFireLocked>0 ? `BLOQUEADO ${state.greekFireLocked.toFixed(1)}s` : `CALOR ${Math.round(state.heat)}%`;
    ctx.fillText(lock,fx+14,fy+58);

    if(state.heat>=90 && state.greekFireLocked<=0){
      ctx.textAlign="center";ctx.fillStyle="#ffded7";ctx.font="700 18px Georgia";
      ctx.fillText("⚠ ZONA CRÍTICA · DAÑO +",W/2,H*.17);
    }

    // Poseidon initial favor indicator (placeholder for next phase)
    ctx.textAlign="right";ctx.fillStyle="rgba(3,9,14,.60)";ctx.font="17px Georgia";
    ctx.fillText("🔱 POSEIDÓN · conocido",W-20,20);
    ctx.textAlign="left";
  }

  const keys = new Set();
  addEventListener("keydown",(e)=>{
    if(["ArrowLeft","ArrowRight"," ","Spacebar"].includes(e.key)) e.preventDefault();
    if(e.key==="ArrowLeft" || e.key.toLowerCase()==="a") move(-1);
    if(e.key==="ArrowRight" || e.key.toLowerCase()==="d") move(1);
    if(e.code==="Space") fireGreek();
  });

  // Touch: horizontal swipe = lane, tap = fire
  let touchStart=null;
  canvas.addEventListener("pointerdown",(e)=>{ touchStart={x:e.clientX,y:e.clientY,t:performance.now()}; });
  canvas.addEventListener("pointerup",(e)=>{
    if(!touchStart) return;
    const dx=e.clientX-touchStart.x, dy=e.clientY-touchStart.y, dt=performance.now()-touchStart.t;
    if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)) move(dx>0?1:-1);
    else if(dt<450) fireGreek();
    touchStart=null;
  });

  startBtn.onclick=startGame;
  restartBtn.onclick=startGame;
  hephaestusBtn.onclick=concludeHephaestus;

  let last=performance.now();
  function loop(now){
    const dt=Math.min(.033,(now-last)/1000);last=now;
    update(dt);draw();requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
