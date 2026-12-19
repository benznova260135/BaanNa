const toolHits=[];
function draw() {
  toolHits.length=0;
  clips.clear();leashHand=null;
  if (room >= 0) return indoor();
  let remain = Math.min(
    1,
    Math.max(0, (walking - performance.now()) / duration),
  );
  camX = s.x + (fromX - s.x) * remain;
  camY = s.y + (fromY - s.y) * remain;
  if(planning){camX=planning.cx;camY=planning.cy}else labelDoors();
  const aim=tool && tool!==6 && !digging && !ride && !heldPet()?frontTile():focusTile;
  place(0, 0);
  landBase();
  const frameTime=performance.now();
  const pending=bursts.filter(a=>frameTime<a.hit && (a.material>=0||a.t===8));
  carpenterAt=null;
  let list = [],
    r = Math.ceil(W / 96 + H / 48) + 6;
  for (let j = -2 * r; j <= 2 * r; j++)
    for (let a = -r; a <= r; a++) {
      let b = j - a,
        x = Math.round(camX) + a,
        y = Math.round(camY) + b,
        u = (W / 2 + (x - y - camX + camY) * 24),
        v = (H / 2 + (x + y - camX - camY) * 12);
      if (u < -105 || u > W + 105 || v < -30 || v > H + 155) continue;
      const key=K(x,y);
      let p = s.tiles[key],
        n = Math.abs(x * 31 + y * 79 + x * y * 7);
      if (!owned(x, y)) {
        place(u,v);tile("#19392368", 25);
        continue;
      }
      const targeted=!planning&&aim&&x===aim[0]&&y===aim[1];
      if(p||x===2||targeted)place(u,v);
      if(p||x===2)ground(x,y,n,p);
      if(p?.kind==="jar")list.push([u,v,()=>drawJar(x,y)]);
      if(p?.kind==="orchard")drawOrchard(p,x,y,u,v,list);
      if(p?.kind==="path")paving(n);
      if(p?.kind==="pipe")drawPipe(x,y,p);
      if(p?.kind==="sprinkler")list.push([u,v,()=>drawSprinkler(x,y,p)]);
      if (p?.kind === "soil") {
        tile("#754523", 22);
        tile("#ae7139", 19);
        for (let i = -2; i <= 2; i++)
          poly(
            "#844923",
            -9 + i * 4,
            4 + i * 2,
            8 + i * 4,
            -5 + i * 2,
            10 + i * 4,
            -4 + i * 2,
            -7 + i * 4,
            5 + i * 2,
          );
      }
      if (p?.kind === "plant") {
        tile((p.id===4||p.id===13)&&!p.wilted?"#648789":p.wet||rain()?"#50301899":"#82542348",22);
        list.push([u, v, () => {if(tool===2||tool===3||tool===8&&p.wilted)toolHits.push({tool,x,y,u,v,r:12,h:23});if(p.wilted)plant(p);else cropArt(p,x,y)}]);
      }
      if (targeted) {
        g.lineWidth = 1.7;
        tile("#fff29260");
        g.strokeStyle =
          Math.hypot(x - s.x, y - s.y) <= 4 || !tool ? "#fffad1" : "#f67a4b";
        g.stroke();
      }

      const site=yards.get(key)??(x===10&&y===4?5:null);
      if(site!==null&&(site===5||(s.sites[site][0]===x&&s.sites[site][1]===y)))list.push([u,v,()=>{shelter(site);if(!planning&&s.job?.i===site)carpenter(site)}]);
      if(p||site!==null||u < -55||u>W+55||v < -12||v>H+104)continue;
      const waiting=pending.length ? pending.find(a=>a.x===x&&a.y===y) : null;
      let node = waiting?.material ?? resourceAt(x,y);
      if (node >= 0) list.push([u, v, () => drawWild(x,y,node)]);
      else if (waiting?.t===8 || weed(x, y)) list.push([u, v, () => drawWild(x,y,-1)]);
      else if (s.forage?.[key] !== undefined) list.push([u, v, () => drawForage(x,y)]);
    }
  if(!planning)petsOutside(list);
  else s.pets.forEach((p,slot)=>{
    const i=petKind(slot);
    if(!p?.yard||p.yard.mode==="held")return;
    const x=p.yard.x-camX,y=p.yard.y-camY;
    list.push([W/2+(x-y)*24,H/2+(x+y)*12,()=>animalSprite(p,i,petScale(p,i),0)]);
  });
  const playerX=W/2+(planning?(s.x-s.y-camX+camY)*24:0);
  const playerY=H/2+(planning?(s.x+s.y-camX-camY)*12:0);
  if(!sip)list.push([playerX,playerY,farmer]);
  list.sort((a, b) => a[1] - b[1]);
  for (let [u, v, f] of list) {
    place(u, v);
    f();
  }
  if(sip){place(playerX,playerY);farmer()}
  leashes();

  place(0, 0);
  if(planning){movePreview();return}
  effects();
  seasonAir();
  if (rain()) {
    box(0, 0, W, H, "#28468044");
    for (let i = 0; i < 125; i++) {
      let y = (i * 37 + last / 5) % H;
      box(
        Math.floor((i * 317 + W - y / 5) % W),
        Math.floor(y),
        1,
        5,
        "#c4ebff99",
      );
    }
  }
  if (s.t > 570 && s.t < 870)
    box(
      0,
      0,
      W,
      H,
      "rgba(252,112,24," + 0.24 * Math.sin(((s.t - 570) * Math.PI) / 300) + ")",
    );
  if (s.t > 720)
    box(0, 0, W, H, "rgba(32,24,90," + Math.min(0.5, (s.t - 720) / 500) + ")");
  let m = Math.floor(s.t) + 360;
  $("stats").textContent =
    (rain() ? "🌧" : "☀️") +
    " " +calendarText(true)+
    "  " +
    Math.floor(m / 60) +
    ":" +
    String(m % 60).padStart(2, "0") +
    "\n⚡" +
    s.energy +
    "  ฿" +
    s.money;
}
// Full frame rate while the player acts; ambient scenes (wind, water, idle pets) run at ~30 fps.
let lastInput=0;
for(const type of ["pointerdown","pointermove","keydown","wheel","touchstart"])
  addEventListener(type,()=>{lastInput=performance.now()},{passive:true,capture:true});
function busy(t){
  return t-lastInput<1500||walking>t||queue.length||ride||action||digging||jarPlacement||
    Object.keys(keys).length||bursts.some(a=>t<a.hit+600);
}
function loop(t) {
  requestAnimationFrame(loop);
  t=performance.now();
  if(sip){updateDrink(t);last=t;draw();return}
  if(planning){if(t-last>40){last=t;draw()}return}
  if(t-last<6)return;
  if(t-last<32&&!busy(t))return;
  if (!help.open && !panel.open && !document.hidden) {
    s.t += last ? Math.min(0.3, (t - last) / 1000) : 0;
    if (s.t >= 1080) sleepDay();
    if (t >= step && t>=walking) {
      const prior=walking;
      let a =
          (keys.d || keys.arrowright || 0) - (keys.a || keys.arrowleft || 0),
        b = (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0);
      if (a || b) {
        visiting=null;
        queue = [];
        if (room >= 0) {
          const [dx,dy]=floorPick(a*19,b*19);
          roomMove(rx+dx,ry+dy);
          step = walking;
        } else {
          walk(s.x + Math.sign(a + b), s.y + Math.sign(b - a));
          step = walking>t?walking:t+80;
        }
      } else if (room < 0 && queue.length) {
        if(!walk(...queue.shift()))queue=[];
        step = walking>t?walking:t+80;
      }
      if(walking>t && prior && t-prior<40){walking=prior+duration;step=walking}
    }
    finishVisit();
    draw();
  }
  last = t;
}
requestAnimationFrame(loop);

