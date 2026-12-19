let camX = s.x,
  camY = s.y,
  fromX = s.x,
  fromY = s.y,
  dir = 1,
  walking = 0,
  duration = 190,
  queue = [],
  focusTile = null,
  action = null,
  fast = false,
  audioCtx;
const cotton=document.createElement("canvas");
const sheet = document.createElement("canvas"),
  actor = new Image();
sheet.width=0;
actor.onload = () => {
  sheet.width = actor.width;
  sheet.height = actor.height;
  let ct = sheet.getContext("2d");
  ct.drawImage(actor, 0, 0);
  let pixels = ct.getImageData(0, 0, sheet.width, sheet.height);
  for (let i = 3; i < pixels.data.length; i += 4)
    pixels.data[i] = Math.max(0, (pixels.data[i] - 125) * 2.6);
  ct.putImageData(pixels, 0, 0);
  prepareFaces(ct);
  // A light cotton undershirt uses the same torso and sleeve shading.
  cotton.width=sheet.width;cotton.height=280;
  const base=ct.getImageData(0,0,cotton.width,280),rgba=base.data;
  for(let k=136*cotton.width*4;k<205*cotton.width*4;k+=4){
    const r=rgba[k],b=rgba[k+2];
    if(b>r+6&&b>38){
      const v=Math.min(250,93+b*1.25);
      rgba[k]=v;rgba[k+1]=v*.94;rgba[k+2]=v*.8;
    }
  }
  cotton.getContext("2d").putImageData(base,0,0);
};
actor.src = "assets/walking.png";
function soundReady() {
  try {
    if (!s.mute) {
      audioCtx ??= new AudioContext();
      if (audioCtx.state === "suspended") audioCtx.resume();
    }
  } catch {}
}
document.addEventListener("pointerdown", soundReady);
document.addEventListener("keydown", soundReady);
function tone(freq, len, kind = "sine", delay = 0) {
  if (!audioCtx || s.mute) return;
  let t = audioCtx.currentTime + delay,
    o = audioCtx.createOscillator(),
    v = audioCtx.createGain();
  o.type = kind;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 0.55, t + len);
  v.gain.setValueAtTime(0.045, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v);
  v.connect(audioCtx.destination);
  o.start(t);
  o.stop(t + len);
}
function face(dx, dy) {
  if (dx || dy) {
    dir = Math.round((Math.atan2(Math.abs(dx), dy) * 4) / Math.PI);
    if (dx) facing = Math.sign(dx);
  }
}
function travel(x, y) {
  queue = [];
  let q = [[s.x, s.y, null]],
    seen = new Set([K(s.x, s.y)]);
  for (let n = 0; n < q.length && n < 16384; n++) {
    let node = q[n],
      [a, b] = node;
    if (a === x && b === y) {
      while (node[2]) {
        queue.unshift(node.slice(0, 2));
        node = node[2];
      }
      return;
    }
    for (let [dx, dy] of [...dirs, [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      let u = a + dx,
        v = b + dy,
        k = K(u, v);
      if(seen.has(k)||!walkable(u,v)||!openStep(a,b,u,v))continue;
      seen.add(k);
      q.push([u, v, node]);
    }
  }
  say("เดินไปช่องนี้ไม่ได้");
}
function target(e) {
  let a = ((e.clientX * W) / innerWidth - W / 2) / 24,
    b = ((e.clientY * H) / innerHeight - H / 2) / 12;
  return [Math.round(camX + (b + a) / 2), Math.round(camY + (b - a) / 2)];
}
// Defer a farm tap until release so the first finger of a pinch cannot act.
const fingers=new Map();
let pinch=null, farmTap=null;
function fingerDistance(){
  const [a,b]=fingers.values();
  return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
}
function clearFarmTap(){
  clearTimeout(farmTap?.timer);
  farmTap=null;
}
function releaseFinger(e){
  if(!fingers.delete(e.pointerId))return;
  const tap=farmTap;
  clearFarmTap();
  if(!fingers.size)pinch=null;
  if(tap && e.type==="pointerup" && room<0 && !planning && !panel.open && !help.open)
    farmPointer(tap.event,true);
}
for(const type of ["pointerup","pointercancel","lostpointercapture"])
  c.addEventListener(type,releaseFinger,true);
c.onpointermove = (e) => {
  if(fingers.has(e.pointerId)){
    fingers.set(e.pointerId,e);
    if(pinch){
      if(fingers.size===2)setZoom(pinch.zoom*fingerDistance()/pinch.distance);
      return;
    }
    if(farmTap && Math.hypot(e.clientX-farmTap.event.clientX,e.clientY-farmTap.event.clientY)>18)clearFarmTap();
  }
  if(planning){if(e.pointerType==="mouse" && !planning.locked)pointPlan(e);return}
  if(sip)return;
  focusTile = target(e);
  if(jarPlacement)return purchaseJar(focusTile);
  if(jarTap(e))return;
  if(pressTile&&Math.hypot(e.clientX-pressTile.x,e.clientY-pressTile.y)>18)cancelGround();
};
c.onpointerleave = () => (focusTile = null);
c.onpointerdown = (e) => {
  if(planning){if(e.button===2){planning.locked=false;return}planning.locked=true;pointPlan(e);return}
  if (room >= 0) return roomPointer(e);
  if(e.pointerType!=="touch")return farmPointer(e);
  c.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,e);
  clearFarmTap();
  if(fingers.size>1){
    cancelStep();cancelGround();
    pinch={distance:fingerDistance(),zoom:cameraZoom};
    return;
  }
  farmTap={event:e};
  if(tool && tool!==6 && !digging && !ride){
    farmTap.timer=setTimeout(()=>{
      clearFarmTap();
      if(room<0&&!planning&&!panel.open&&!help.open)farmPointer(e,false,true);
    },370);
  }
};
function farmPointer(e,tap=false,hold=false){
  focusTile = target(e);
  if (!digging) {
    const px=e.clientX*W/innerWidth,py=e.clientY*H/innerHeight;
    if(s.job&&carpenterAt&&Math.abs(px-carpenterAt[0])<14&&py<carpenterAt[1]+2&&py>carpenterAt[1]-48)return talkBuilder();
    const pet=outsidePets().map(p=>({p,...animalBounds.get(p)}))
      .filter(b=>Math.abs(px-b.u)<b.size*.45 && py<=b.v+3 && py>b.v-b.size*.87)
      .sort((a,b)=>b.v-a.v)[0]?.p;
    if(pet){cancelStep();return petMenu(pet)}
  }
  visiting=null;
  if(heldPet())return travel(...focusTile);
  const [x,y]=focusTile;
  if(tool && tool!==6 && !digging && !ride && !house(x,y) && !yards.has(K(x,y)) && s.tiles[K(x,y)]?.kind!=="pond")
    return hold?holdUse(focusTile,e.clientX,e.clientY):tap?tapOrUse(focusTile,e.clientX,e.clientY):touchGround(e,focusTile);
  cancelStep();use(...focusTile);
};
function use(x, y) {
  queue = [];
  let before = s.energy,
    t = tool, material=resourceAt(x,y), crop=s.tiles[K(x,y)]?.id;
  perform(x, y);
  if (before > s.energy) {
    let dx = x - s.x,
      dy = y - s.y;
    face(dx - dy, dx + dy);
    stroking=null;
    action = { t, x, y, material, crop, start: performance.now(), ms:workTiming[t]||610 };
    startBurst(action);
    if (t === 2)
      for (let i = 0; i < 5; i++) tone(650 + i * 120, 0.125, "sine", i * 0.062);
    else if (t === 3) {
      tone(660, 0.18);
      tone(990, 0.23, "sine", 0.09);
    } else tone(t === 8 ? 480 : 155, 0.19, "triangle");
  }
}
function farmer() {
  if (ride) return drawRide();
  if(sip){const f=sipTime(),m=drinkEase(f,0,.12)-drinkEase(f,.90,1);g.translate((sip.dx-34*facing)*m,sip.dy*m)}
  shade(room<0?18:15*roomActorScale/roomFarmerScale);

  if (!sheet.width && !man.naturalWidth) return;
  let now = performance.now(),
    go = now < walking,
    j = s.outfit,
    h = j?74:77,
    act=room<0 && action,
    progress=act?Math.min(1,(now-act.start)/act.ms):0;
  g.save();
  g.scale(facing, 1);
  g.imageSmoothingQuality = "high";
  if (go && (j||s.shirtOff))
    g.translate(
      0,
      -2 * Math.abs(Math.sin(((walking - now) * Math.PI) / duration)),
    );

  if (sheet.width) {
    // Keep the last heading and the same torso when the feet come to rest.
    const phase = go ? (gait + 1 - (walking - now) / duration) * Math.PI : null;
    stride(h, j, phase, progress);
  } else
    g.drawImage(
      man,
      j * 836,
      0,
      836,
      941,
      -h * 0.444 - (j ? -3 : 2),
      -h + 2,
      0.888 * h,
      h,
    );
  g.restore();
}
$("vol").textContent = s.mute ? "🔇" : "🔊";

// One tile advances half a cycle. The supporting foot travels backwards
// while the opposite knee lifts and passes through the centre.
// Silhouettes follow the shirt and basket, excluding the baked-in arms.
const torsoEdges=[
  [[-24,32],[-21,34],[-10,29],[-14,31],[-25,28]],
  [[-37,28],[-90,30],[-93,1],[-77,14],[-35,39]]
];

function stride(h,outfit,phase,progress=0,heading=dir,ctx=g,preview=false){
  const g=ctx;
  const fabric=s.shirtOff&&!outfit?cotton:sheet;
  const item=preview?tool:room<0&&!heldPet()&&(action?.t||tool);
  const pose=(!sip||preview) && item && item!==6 ? toolPose(item,progress,heading):null;
  if(pose && !action && phase!==null){
    pose.arm+=.16*Math.cos(phase);
    pose.angle+=.075*Math.sin(phase);
  }
  const dir=heading;
  const moving=phase!==null,theta=dir*Math.PI/4;
  const side=Math.sin(theta),depth=Math.cos(theta);
  const cx=[164,431,695,953,1235][dir];
  const pat=!preview&&room<0 && !moving && stroking?.yard && happy(stroking) && !heldPet();
  const hold=preview?null:carried();
  const raised=hold?liftFraction(hold):1;
  const bend=1-raised;
  const lean=hold?bend*.48-.065*side:0;
  const liftX=side*(45+12*bend);
  const liftY=211+44*bend+(moving?Math.sin(phase*2)*2:Math.sin(last/370)*1.2);
  const pulse=pat?Math.sin(last/83):0;
  const step=moving?Math.cos(phase):0;
  g.save();
  g.translate(0,2-h);
  g.scale(h/276,h/276);
  function limb(x,y,u,v,width,color){
    g.lineCap='round';
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function arm(sign){
    if(hold)return support(sign);
    const advance=-sign*step;
    const x=-sign*depth*29+(outfit?8:5)*side;
    const mirror=depth<0?-sign:sign;
    const grip=!preview&&(room<0?tethered().length:follow) && sign===((pose||pat)?-1:1);
    const angle=grip?-.4:pose && sign===1?pose.arm:pat && sign===1 ? -1.47+.17*pulse : hold ? -(side*.91+depth*sign*.56) : mirror*.16-side*advance*.87;
    g.save();
    g.translate(x,outfit?151:155);
    if(pose && sign===1 && dir===0)g.scale(-1,1);
    g.rotate(angle);
    if(grip)leashHand=g.getTransform();
    if(pose && sign===1)drawImplement(g,item,pose,outfit?45:44,preview);
    g.scale(mirror,grip || pose && sign===1?1:1+depth*advance*.14);
    // Pivot a continuous sleeve, forearm and hand around the shoulder.
    g.rotate(-.53);
    g.translate(outfit?-130:-141,outfit?-152:-156);
    g.clip(new Path2D(outfit?
      'M132 138 Q145 144 134 163 L123 176 Q126 199 108 204 Q87 199 98 182 L113 159 Q116 143 132 138Z':
      'M143 146 Q155 153 144 165 L131 186 Q134 203 118 207 Q99 201 109 185 L124 164 Q126 149 143 146Z'));
    g.drawImage(fabric,90,560*outfit+136,68,75,90,136,68,75);
    g.restore();
  }
  function leg(sign){
    const reach=sign*step, lift=moving?Math.max(0,-sign*Math.sin(phase)):0;
    const hip=-sign*17*depth;
    const ankle=hip+side*(moving?reach*38:sign*9);
    const floor=262+depth*reach*8+sign*side*4-lift*18;
    const knee=(hip+ankle)*.5+side*lift*14, ky=222-lift*9;
    const far=sign<0;
    const pants=outfit?(far?'#554519':'#726321'):(far?'#282233':'#40344b');
    limb(hip,193,knee,ky,33,'#271b22');
    limb(hip,193,knee,ky,29,pants);
    // Rolled trousers, exposed shin and a low rubber sandal with woven straps.
    const heelY=floor-13, edge=far?'#744127':'#99562f';
    const skin=g.createLinearGradient(ankle-11,0,ankle+12,0);
    skin.addColorStop(0,far?'#b96c3a':'#db8749');
    skin.addColorStop(.55,far?'#e49a5d':'#ffbf7b');
    skin.addColorStop(1,far?'#b1683b':'#e59250');
    limb(knee,ky,ankle,heelY,22,edge);
    limb(knee,ky,ankle,heelY,19,skin);
    g.save();
    g.translate(knee,ky);
    g.rotate(Math.atan2(knee-ankle,heelY-ky)*.55);
    limb(-11,-3,11,-3,11,outfit?'#453913':'#241c30');
    limb(-11,-4,11,-4,8,outfit?'#85762f':'#493e5c');
    limb(-10,-6,9,-6,1.7,outfit?'#b19c46':'#6e607f');
    g.restore();
    g.save();
    g.translate(ankle,floor);
    g.rotate(side*(lift*.29-reach*.13));
    const toe=side*8+1, width=15+side*5, front=depth>0;
    const band=outfit?'#93542e':'#35324a', light=outfit?'#d19951':'#706787';
    function shoeOval(x,y,w,h,color,outline){
      g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);
      g.fillStyle=color;g.fill();
      if(outline){g.strokeStyle=outline;g.lineWidth=1.8;g.stroke()}
    }
    shoeOval(toe,-4,width,5,'#35201b','#301b19');
    shoeOval(toe,-7,width,5,'#986039','#55311e');
    shoeOval(toe,-10,width-2,6.6,far?'#de9453':'#ffba70',edge);
    const strapX=toe+side*4;
    limb(-9,-15,8,-15,5,band);
    limb(-8,-16,7,-16,1.4,light);
    g.beginPath();
    g.moveTo(strapX-10+side*7,-8);
    g.quadraticCurveTo(strapX-3,-23,strapX+10-side*7,-8);
    g.strokeStyle=band;g.lineWidth=6;g.stroke();
    g.strokeStyle=light;g.lineWidth=1.6;g.stroke();
    if(!front && side<.9)limb(-9,-10,9,-10,5,band);
    g.restore();
  }
  function support(sign){
    const shoulder=-sign*depth*29+side*5;
    const elbow=-sign*depth*36+side*10;
    const palm=liftX-sign*depth*16+side*5;
    const y=liftY-7;
    const jointY=y-7;
    const sleeve=outfit?'#a63f25':'#282944';
    limb(shoulder,155,elbow,jointY,25,'#402222');
    limb(shoulder,155,elbow,jointY,21,sleeve);
    limb(shoulder-3,151,elbow-3,jointY-8,8,outfit?'#d46841':'#414369');
    limb(elbow,jointY,palm,y,19,'#864424');
    limb(elbow,jointY,palm,y,16,'#e89958');
    limb(elbow,jointY-3,palm,y-3,8,'#ffc27f');
    limb(palm,y,palm+sign*depth*6+side*3,y-5,17,'#f9b571');
  }
  function cradle(){
    g.save();g.translate(liftX,liftY);g.rotate(-.07*side);
    const i=kindOf(hold);
    const size=i===0?86:i===3?104:94;
    animalSprite(hold,i,room<0?size:size*roomActorScale/roomFarmerScale,0,true);
    g.restore();
  }
  const drinking=!preview&&sip;
  if(!outfit&&!s.shirtOff&&studioArt.hero(g,dir,phase,{
    pose,item,preview,pat,pulse,hold,drinking,
    lead:!preview&&(room<0?tethered().length:follow),
    carryArm:support,cradle,limb
  })){g.restore();return}
  if(!drinking&&!hold && dir!==0)arm(-1);
  leg(-1);leg(1);
  if(hold){
    g.translate(0,198);g.rotate(lean);g.translate(0,-198);
    if(dir!==0)support(-1);
    if(dir>=3)cradle();
  }
  else if(pose){g.translate(0,201);g.rotate(dir===0?-pose.bend:pose.bend);g.translate(0,-201);}
  else if(pat){g.translate(0,201);g.rotate(.29+.026*pulse);g.translate(0,-201);}
  if(outfit && (dir===2 || dir===3)){
    // Continue the vest behind the cutout for the original forward arm.
    g.fillStyle='#ab4427';
    g.fillRect(-15,148,39,42);
    g.fillStyle='#763321';
    g.fillRect(21,153,3,37);
  }
  g.save();
  const [l,r]=torsoEdges[outfit][dir];
  g.beginPath();
  g.rect(-120,0,240,141);
  // The gardener sheet includes a swinging arm in front of the basket.
  // Trace the basket rim and vest separately so only arm() draws hands.
  if(outfit && dir===1){
    g.moveTo(-90,139);
    for(const [x,y] of [[30,139],[25,157],[26,194],[-29,194],[-29,153],[-40,161],[-60,185],[-90,185]])g.lineTo(x,y);
    g.closePath();
  }else g.rect(l,139,r-l,56);
  g.ellipse(0,190,27,12,0,0,2*Math.PI);
  if(outfit && dir===0)g.rect(-86,130,57,31);

  g.clip();
  g.drawImage(fabric,cx-120,560*outfit+2,240,205,-120,0,240,205);
  g.restore();
  if(hold && dir<3)cradle();
  if(drinking)drinkPose(g,outfit,limb);
  else {if(dir===0)arm(-1);arm(1)}
  g.restore();
}
