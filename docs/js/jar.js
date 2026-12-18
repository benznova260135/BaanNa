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
let restingJar;
function drawJar(x,y){
  const t=sip?.x===x&&sip.y===y?sipTime():0;
  if(studioArt.jar(t))return;
  if(t){paintJar(g,t);return}
  if(!restingJar){
    restingJar=document.createElement('canvas');
    restingJar.width=224;restingJar.height=240;
    const ctx=restingJar.getContext('2d');
    ctx.scale(4,4);ctx.translate(26,50);paintJar(ctx,0);
  }
  g.drawImage(restingJar,-26,-50,56,60);
}
function paintJar(g,t){
  g.save();
  const path=(d,c,w=0)=>{
    const p=new Path2D(d);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke(p)}
    else{g.fillStyle=c;g.fill(p)}
  };
  function oval(x,y,a,b,c,r=0){
    g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function gradient(grad,colors){
    colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad;
  }
  oval(1,1,23,6,'#31190958');
  // Raised teak stand, pegs and hanging rope
  for(const x of [-16,-3,12]){
    g.fillStyle='#462110';g.fillRect(x,-5,4,9);
    g.fillStyle='#9c5126';g.fillRect(x,-4,2,7);
  }
  path('M-20 -7L3 -12L19 -8V-3L-1 2L-20 -3Z','#542612');
  path('M-20 -7L-1 -3V1L-20 -4Z','#98502a');
  path('M-20 -7L1 -13L19 -8L-1 -2Z','#c77a3b');
  path('M-20 -7L-1 -2L19 -8','#ffbd76',.7);
  oval(0,-7,13,3,'#4b1e10');
  path('M14 -6V-39H18V-7Z','#5d2c17');
  path('M15 -7V-39H26','#c17a3e',1.4);
  path('M15 -38L26 -38','#643215',2.5);
  oval(26,-38,1,1.3,'#e6974e');
  if(t<.1||t>.92){
    path('M19 -27L22 -39L26 -27','#714020',1.25);
    path('M19 -27L22 -39L26 -27','#ffdf95',.65);
    g.save();g.translate(22,-27);g.scale(.8,.8);silverBowl(g);g.restore();
  }
  // Fired clay, narrow foot and rounded shoulder
  const pot='M-10 -35C-21 -31 -15 -15 -10 -8Q0 -4 10 -8C16 -17 20 -31 10 -35Z';
  path(pot,'#5a2212',1.25);
  path(pot,gradient(g.createRadialGradient(-7,-29,0,-2,-24,20),
    ['#ffab79','#df7149','#b64b2f','#85341e','#522217']));
  g.save();g.clip(new Path2D(pot));
  for(let i=0;i<360;i++){
    const a=i*2.4,r=Math.sqrt(i)*.96;
    oval(Math.cos(a)*r,-22+Math.sin(a)*r,.28,.18,i%2?'#ffeab14d':'#4c151355');
  }
  path('M-14 -12Q0 -7 14 -12L11 -6H-11Z','#65281177');
  path('M-12 -12Q0 -8 12 -12','#ee935b',.5);
  oval(-9,-29,2,1,'#fff3bf80',-.7);
  g.restore();
  // Embossed rice stalks
  for(let j=0;j<3;j++){
    const y=-30+j*5;
    path('M-6 -11Q-5 '+y+' 10 '+y,'#6a2416',1.3);
    path('M-6 -11Q-5 '+y+' 10 '+y,'#ffbf60',.65);
    for(let i=0;i<6;i++){
      const u=.56+i*.08,x=-6+2*u+14*u*u,v=y+(-11-y)*(1-u)**2;
      for(const z of [-1,1]){
        oval(x,v+z+.35,1.2,.58,'#843114',z*.53-.3);
        oval(x,v+z,1.06,.45,'#ffe18a',z*.53-.3);
      }
    }
  }
  path('M-6 -11Q-13 -18 -12 -24Q-9 -21 -6 -11','#e39648');
  oval(0,-34,12,4,'#642515');oval(0,-35,10,3,'#54b8c3');
  const open=Math.min(1,t*9,(1-t)*9);
  g.translate(-13*open,-36-6*open);
  oval(0,1,13,4,'#623012');oval(0,0,13,4,'#d18b34');
  oval(0,-1,12,4,'#f8c767');
  for(let i=-11;i<=11;i++){
    const h=Math.sqrt(1-i*i/144);
    path('M'+i+' '+(3.2*h)+'L'+i*.71+' '+(-4*h),'#985021',.46);
    oval(i,2.8*h,.36,.85,i%2?'#ffe395':'#85421c');
  }
  for(let j=0;j<3;j++)path('M-11 '+(-2+j)+'Q0 '+j*2+' 11 '+(-2+j),'#995420',.43);
  path('M-3 -3Q0 -10 3 -3','#6c3718',2.4);
  path('M-3 -3Q0 -10 3 -3','#ffce6c',1.45);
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
