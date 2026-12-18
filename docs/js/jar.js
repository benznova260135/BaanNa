// Water is unlimited. A purchase is charged only after valid placement.
let jarPlacement=false, sip=null;
const jarPrice=500, homeJar=[316,170];
function jarMenu(){
  jarPlacement=false;
  panel.replaceChildren();
  const title=document.createElement("strong");
  title.textContent="ตุ่มน้ำลายรวงข้าว • ฿500 • ⚡+15 ทุกครั้ง • ไม่ต้องเติมน้ำ";
  panel.append(title);
  if(!s.homeJar)choice("ซื้อวางในบ้าน",()=>purchaseJar(null));
  choice("ซื้อวางในสวน",()=>{
    panel.close();
    if(s.money<jarPrice)return say("เงินไม่พอ • ต้องมี ฿500");
    jarPlacement=true;
    say("แตะช่องว่างเพื่อวางตุ่ม ฿500 • เปิดเมนูเพื่อยกเลิก");
  });
  choice("ปิด",()=>panel.close());
  panel.showModal();
}
function purchaseJar(pos){
  panel.close();
  jarPlacement=false;
  if(s.money<jarPrice)return say("เงินไม่พอ • ต้องมี ฿500");
  if(pos){
    const [x,y]=pos,k=K(x,y);
    if(!walkable(x,y)||fixed(x,y)||s.tiles[k]||weed(x,y)||k==="8,8"||
       (s.x===x&&s.y===y)||outsidePets().some(p=>p.yard.x===x&&p.yard.y===y))
      return say("วางไม่ได้ • เลือกซื้อใหม่บนช่องว่าง ไม่หักเงิน");
    s.tiles[k]={kind:"jar"};
  }else{
    if(s.homeJar)return;
    s.homeJar=true;
  }
  s.money-=jarPrice;
  save();say("วางตุ่มแล้ว • เดินไปใกล้แล้วแตะเพื่อดื่มน้ำ");
}
function jarMessage(msg){
  if(room===5)$("info").textContent=msg;else say(msg);
}
function drinkWater(x,y){
  if(sip)return;
  const inside=room===5;
  if(ride||heldPet()||action||tethered().length)return jarMessage("ลงจากรถหรือทำกิจกรรมให้เสร็จก่อนดื่มน้ำ");
  if(inside?Math.hypot(rx-x,ry-y)>155:Math.max(Math.abs(s.x-x),Math.abs(s.y-y))>1)
    return jarMessage("เดินมาใกล้ตุ่มแล้วแตะอีกครั้ง");
  const cap=[0,100,120,150][s.buildLv[5]];
  if(s.energy>=cap)return jarMessage("พลังงานเต็มแล้ว ⚡"+s.energy);
  queue=[];keys={};walking=0;stroking=visiting=null;
  const dx=inside?floorPoint(x-rx,y-ry)[0]:x-s.x-y+s.y;
  facing=dx<0?-1:1;dir=1;
  sip={x,y,start:performance.now(),cap,room};
  tone(680,.12,"sine",.75);tone(540,.15,"sine",1.12);
}
function updateDrink(t){
  if(!sip)return;
  if(room!==sip.room){sip=null;return}
  if(t-sip.start>=2500){
    const gain=Math.max(0,Math.min(15,sip.cap-s.energy));
    sip=null;s.energy+=gain;save();tone(940,.14);
    jarMessage("สดชื่น! ⚡+"+gain+" • พลังงาน "+s.energy);
  }
}
function sipTime(){return sip?Math.max(0,Math.min(1,(performance.now()-sip.start)/2500)):0}
function jarTap(e){
  const px=e.clientX*W/innerWidth,py=e.clientY*H/innerHeight;
  const [a,b]=target(e);
  for(let d=0;d<=4;d++)for(let x=a;x<=a+2;x++){
    const y=b+d-(x-a);
    if(s.tiles[K(x,y)]?.kind!=="jar")continue;
    const u=W/2+(x-y-camX+camY)*24,v=H/2+(x+y-camX-camY)*12;
    if(Math.abs(px-u)<21&&py>v-45&&py<v+7){drinkWater(x,y);return true}
  }
  return false;
}
function silverBowl(ctx){
  const grad=ctx.createLinearGradient(-6,0,6,0);
  ["#627189","#fff","#9db0bc","#f9ffff","#6a7080"].forEach((c,i)=>grad.addColorStop(i/4,c));
  ctx.fillStyle=grad;ctx.strokeStyle="#51473a";ctx.lineWidth=.55;
  ctx.beginPath();ctx.moveTo(-6,0);ctx.bezierCurveTo(-5,9,5,9,6,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.ellipse(0,0,6,2,0,0,7);ctx.fillStyle="#6acde9";ctx.fill();ctx.strokeStyle="#fff";ctx.stroke();
}
function drawJar(x,y){
  const t=sip?.x===x&&sip.y===y?sipTime():0;
  g.save();
  function oval(x,y,a,b,c){g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fillStyle=c;g.fill()}
  oval(0,1,22,6,"#361f1960");
  g.fillStyle="#693618";g.fillRect(-16,-6,32,6);g.fillRect(15,-39,2.4,37);g.fillRect(15,-39,9,2);
  oval(0,-6,18,5,"#ba7032");
  const clay=g.createRadialGradient(-7,-28,1,0,-19,20);
  clay.addColorStop(0,"#ffad67");clay.addColorStop(.55,"#c65430");clay.addColorStop(1,"#612421");
  oval(0,-21,16,17,clay);
  for(let i=0;i<96;i++){
    const a=i*2.4,r=Math.sqrt(i)*1.52;
    oval(Math.cos(a)*r,-21+Math.sin(a)*r,.35,.22,i%2?"#ffe2b345":"#79281344");
  }
  oval(-8,-28,2,1,"#ffdda276");
  oval(0,-35,12,4,"#7c351d");oval(0,-35,10,3,"#54b8c3");
  g.strokeStyle="#ffd178";g.lineWidth=.75;
  for(let j=-1;j<=1;j++){
    g.beginPath();g.moveTo(-4,-10);g.quadraticCurveTo(-4,-21+j*4,8,-22+j*4);g.stroke();
    for(let i=0;i<5;i++)oval(i*2,-20-i*.55+j*4,1,.65,"#ffd178");
  }
  g.save();g.translate(-13*Math.min(1,t*9,(1-t)*9),-36-6*Math.sin(Math.PI*t));
  oval(0,0,13,4,"#85471d");oval(0,-1,13,4,"#ecae4a");oval(0,-3,9,2.4,"#c38736");oval(0,-5,3,2,"#ffda85");for(let i=-11;i<=11;i+=2){
    g.strokeStyle="#7b421a";g.lineWidth=.4;g.beginPath();g.moveTo(i,1.6-i*i*.014);g.lineTo(i*.86,-1.3);g.stroke();
  }
  g.restore();
  if(t<.1||t>.92){g.translate(21,-28);g.scale(.75,.75);silverBowl(g)}
  g.restore();
}
function drinkPose(ctx,outfit,limb){
  const t=sipTime(),up=Math.max(0,Math.min(1,(t-.15)*4,(.88-t)*4));
  const reach=Math.max(0,1-Math.abs(t-.18)*8);
  const x=78-33*up+14*reach,y=189-60*up-45*reach;
  for(const sign of [-1,1]){
    const a=sign*22,b=sign*34+15;
    limb(a,153,b,180-15*up,29,"#4c2a25");
    limb(a,153,b,180-15*up,26,outfit?"#a63f25":"#30345a");
    limb(b,180-15*up,x+sign*14,y+11,20,"#854329");
    limb(b,180-15*up,x+sign*14,y+11,17,"#eea566");
  }
  if(t<.1||t>.92)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(-.38*up);ctx.scale(3.3,3.3);silverBowl(ctx);ctx.restore();
  limb(x-14,y+9,x-9,y+15,15,"#ffc17f");
  if(t>.68){
    ctx.fillStyle="#aaffff";ctx.font="bold 34px sans-serif";
    ctx.fillText("✦",65,130-150*(t-.68));
  }
}
