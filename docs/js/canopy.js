// Wind travels in world space. Cache a bounded set of articulated poses for mobile.
const cropFrames=new Map();
const stillCrops=window.matchMedia?.("(prefers-reduced-motion: reduce)");
function cropArt(p,x,y){
 const rice=p.id===4||p.id===13;
 const type=rice?"rice":p.id===1?"chili":p.id===6?"melon":p.id===25?"berry":"common";
 const stage=p.age>=harvestDays(p)?3:Math.min(2,Math.floor(3*p.age/harvestDays(p)));
 const phase=last*.0026-x*.56-y*.31;
 const gust=.7+.3*Math.sin(last*.0014-x*.36);
 const sway=stillCrops?.matches?0:Math.round(6*gust*(Math.sin(phase)*.8+Math.sin(phase*2.4+y)*.2));
 if(type==="common"){
   g.save();g.transform(1,0,-sway*.014,1,0,0);plant(p);g.restore();return;
 }
 const key=type+":"+stage+":"+sway;
 if(!cropFrames.has(key)){
   const canvas=document.createElement("canvas");canvas.width=180;canvas.height=168;
   const ctx=canvas.getContext("2d");ctx.scale(3,3);ctx.translate(30,44);
   paintCrop(ctx,type,stage,sway/6);cropFrames.set(key,canvas);
 }
 g.drawImage(cropFrames.get(key),-30,-44,60,56);
}
function paintCrop(ctx,type,stage,wind){
 const {oval,ball,shade,shape,poly}=drawingTools(ctx);
 const ripe=stage===3,melon=type==="melon",berry=type==="berry";
 const bend=wind*(melon?1.1:berry?1.6:2.6);
 function stem(x,y,u,v,color,width){
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x,(y+v)*.5,u,v);
   ctx.lineWidth=width;ctx.lineCap="round";ctx.strokeStyle=color;ctx.stroke();
 }
 if(type==="rice"){
   for(let j=-1;j<=1;j++){
     const x=j*9,y=j===0?4:-1;
     oval(x,y,5,1.3,"#cffaff9c");oval(x,y,4,.8,"#467368");
     for(let i=-2;i<=2;i++){
       const height=(9+stage*7)*(1-.12*Math.abs(i))+(j+i)%3;
       const tip=x+wind*height*.17+i*height*.18;
       const top=y-height;
       const green=ripe?"#bd8d25":"#548022";
       stem(x+i*.6,y,tip,top,green,1.6);
       stem(x+i*.6-.3,y-1,tip,top,ripe?"#ffdc52":"#bedc45",.64);
       if(stage>=2&&i%2===0){
         const sign=i<0?-1:1;
         for(let k=0;k<8;k++){
           const u=tip+sign*k*.96,v=top+k*k*.17-k*.57;
           oval(u,v,1.1,1.55,ripe?"#bd781a":"#799022");
           oval(u-.22,v-.4,.83,1.21,ripe?"#ffe374":"#e1e974");
         }
       }
     }
   }
   return;
 }
 shade([5,11,15,17][stage]);
 function leaf(x,y,a,scale,dark){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(scale,scale);
   const path=berry?"M0 0Q-5 -2 -4 -5L-5 -7L-3 -7L-4 -9L-2 -9L0 -11L2 -9L4 -9L3 -7L5 -7L4 -5Q5 -2 0 0Z":
     melon?"M0 0L-6 -4L-4 -5L-6 -8L-2 -7L0 -11L2 -7L6 -8L4 -4L6 -4Z":
     "M0 0Q-6 -5 0 -12Q5 -5 0 0Z";
   const tone=ctx.createLinearGradient(-4,-8,4,0);
   tone.addColorStop(0,dark?"#80ab31":"#c1da44");tone.addColorStop(.5,dark?"#347329":"#649e26");tone.addColorStop(1,"#154b24");
   shape(path,tone,"#244d19",.45);
   stem(0,-.5,0,-9,"#c7db6299",.44);
   for(const d of [-1,1])stem(0,-3,2*d,-6,"#d5d85b99",.33);
   ctx.restore();
 }
 function blossom(x,y){
   for(let i=0;i<5;i++)oval(x+1.6*Math.cos(i*1.257),y+1.6*Math.sin(i*1.257),1.35,1.32,melon?"#ffd42c":"#fffad9");
   ball(x,y,1.1,1.1,"#fff888","#da7500");
 }
 const h=[3,8,13,15][stage]*(melon?.52:berry?.74:1.13);
 const cx=bend*h/17;
 stem(0,2,cx,-h,"#396225",1.6);
 if(!stage){
   leaf(cx,-h,-1.1+wind*.12,.57,false);leaf(cx,-h,.83+wind*.13,.65,false);return;
 }
 for(let j=0;j<(stage===1?2:3);j++){
   const y=-h+j*h*.39,ox=-cx*y/h;
   for(const d of [-1,1]){
     const u=ox+d*(stage===1?4:melon?12:8),v=y-2+wind*d*.7;
     stem(ox,y,u,v,"#478027",1.2);
     leaf(u,v,d*(.45+j*.38)+wind*.15,.85,j===1);
     leaf(u,v,d*1.94+wind*.15,.8,true);
     leaf(ox,y,d*.78+wind*.1,.94,false);
   }
 }
 if(stage===2||berry&&ripe){
   for(const d of [-1,1])blossom(cx+d*7,-h-3+wind*d);
   blossom(cx,-h+3);
 }
 if(!ripe)return;
 if(melon){
   for(const [x,y,r] of [[8,-6,8],[-5,-2,7]]){
     ball(x,y,r,r,"#cbe754","#1b592a");
     for(const n of [-1,0,1]){
       ctx.beginPath();ctx.moveTo(x-1,y-r);ctx.quadraticCurveTo(x+n*r*1.46,y,x+1,y+r);
       ctx.strokeStyle="#245a26";ctx.lineWidth=1.35;ctx.stroke();
     }
     oval(x-3,y-4,1.8,.85,"#ffffff99");
   }
 }else if(berry){
   for(const x of [-11,0,11]){
     ctx.save();ctx.translate(x+cx*.45,x?-6:-3);
     shape("M0 7Q-9 -4 0 -4Q9 -4 0 7","#e72c19","#902114",.6);
     for(let i=-1;i<=1;i++)oval(i*2,0,.4,.7,"#ffdd7a");
     oval(0,3,.45,.7,"#ffda54");oval(-1.8,-1.5,.9,.6,"#ffac76");oval(0,-3,3,1.1,"#5d9022");ctx.restore();
   }
 }else{
   for(let i=-2;i<=2;i++){
     ctx.save();ctx.translate(i*6+cx,-9-(i%2===0?1:7));ctx.rotate(i*.19+wind*.12);
     shape("M0 0Q-4 -2 1 -11Q0 -7 2 -3Q3 0 0 0","#f53015","#952014",.55);
     oval(-.55,-4,.42,1.9,"#ffc37a");oval(0,0,1.5,.8,"#639321");ctx.restore();
   }
 }
}
