// Reserve the smiling sheet for conversation portraits. The map uses a
// closed, relaxed mouth, including both three-quarter and profile views.
const expressive=document.createElement("canvas");
function prepareFaces(ctx){
 expressive.width=sheet.width;expressive.height=sheet.height;
 expressive.getContext('2d').drawImage(sheet,0,0);
 const mouths=[
 [169,133,16,9],[459,132,15,10],[741,131,5,7],
 [165,684,15,8],[452,681,13,8],[735,682,5,7]
 ];
 for(const [x,y,w,h] of mouths){
   ctx.save();
   const shade=ctx.createLinearGradient(x,y-h,x,y+h);
   shade.addColorStop(0,'#ffbe80');shade.addColorStop(.52,'#ffb272');shade.addColorStop(1,'#ef9050');
   ctx.globalCompositeOperation="source-atop";
   ctx.fillStyle=shade;
   ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#81422e';ctx.lineWidth=2.1;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x-w*.38,y);ctx.lineTo(x+w*.38,y);ctx.stroke();ctx.restore();
 }
}
let speechTimer;
function speakPet(p,text,smile=true){
 const box=$('speech'),portrait=$('expression'),ctx=portrait.getContext('2d');
 const art=smile?expressive:sheet;
 ctx.clearRect(0,0,160,160);
 if(art.width)ctx.drawImage(art,340,s.outfit*560,188,172,0,6,160,147);
 $('speechText').textContent=text;
 box.hidden=false;
 clearTimeout(speechTimer);speechTimer=setTimeout(()=>box.hidden=true,3200);
}
function carried(){return room<0?heldPet():carry&&room<5?currentPet():null}
let pickup=null;
function liftPet(p){
 pickup={pet:p,start:performance.now()};
 dir=1;walking=0;action=null;
}
function liftFraction(p){
 if(pickup?.pet!==p)return 1;
 const t=Math.min(1,(performance.now()-pickup.start)/480);
 return t*t*(3-2*t);
}
function tethered(){return outsidePets().filter(p=>p.yard.mode==="follow")}
const clips=new Map();
function collar(p,i,size){
 const d=happy(p)?1:movement(p).dir;
 const x=[0,.135,.21,.125,0][d]*size;
 const y=-[.45,.42,.43,.41,.425,0,.4][i]*size*(age(p,i)===0?.72:1);
 const at=g.getTransform().transformPoint(new DOMPoint(...(movement(p).clipPoint||[x,y])));
 clips.set(p,at);
}
let leashHand=null;
function leashes(){
 if(!clips.size||!leashHand)return;
 const tr=leashHand,hand=tr.transformPoint(new DOMPoint(0,44));
 const k=Math.hypot(tr.a,tr.b)*3.65;
 g.save();g.resetTransform();g.lineCap="round";
 for(const end of clips.values()){
   const length=Math.hypot(hand.x-end.x,hand.y-end.y)/k;
   const sag=Math.max(1.5,Math.min(16,22-length*.32));
   const curve=new Path2D();
   curve.moveTo(hand.x,hand.y);
   curve.quadraticCurveTo((hand.x+end.x)/2+k*Math.sin(last/250)*.8,(hand.y+end.y)/2+k*sag*1.8,end.x,end.y);
   for(const [color,width] of [['#452514',2.05],['#ce8535',1.25],['#ffe498',.46]]){
     g.strokeStyle=color;g.lineWidth=k*width;g.stroke(curve);
   }
   g.strokeStyle='#683610';g.lineWidth=k*1.9;g.beginPath();g.arc(end.x,end.y,1.65*k,0,2*Math.PI);g.stroke();
   g.strokeStyle='#ffdb72';g.lineWidth=k;g.stroke();
 }
 g.restore();
}
