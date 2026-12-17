function drawPig(p,size,moving){
 const m=movement(p),now=performance.now(),d=m.dir;
 const side=Math.sin(d*Math.PI/4),depth=Math.cos(d*Math.PI/4);
 const dt=Math.min(72,now-(m.time||now));m.time=now;
 if(moving)m.step+=dt*(p.yard?.mode==="follow"?.024:.013);
 const bob=moving?1.6*Math.cos(m.step*2):.65*Math.sin(now*.003);
 const k=size/100*[.78,.89,1,1][age(p,6)];
 g.save();g.scale(k,k);
 function leg(end,near){
   const phase=m.step+(end<0?3.56:0)+(near<0?Math.PI:0);
   const x=end*20*side+near*13*depth+(moving?Math.sin(phase)*side*6:0);
   const y=-8+end*depth*6+near*side*4-(moving?Math.max(0,Math.cos(phase))*5:0);
   ball(x,y-14,7,17,"#ffbfa2","#b85d59");oval(x,y,6.5,4,"#633433");
   oval(x-2,y-1,2.8,2,"#995c50");
 }
 function tail(){
   g.save();g.translate(-side*32,-43-depth*8+bob);
   g.rotate(.19*Math.sin(now*.009));
   g.lineCap="round";g.strokeStyle="#bd5856";g.lineWidth=4;
   const curl=new Path2D("M0 0 C-18 4 -16 -16 -9 -12 C-2 -7 -16 -3 -17 -14");
   g.stroke(curl);g.strokeStyle="#ffb19b";g.lineWidth=2;g.stroke(curl);g.restore();
 }
 function head(){
   g.save();g.translate(24*side,-47+depth*8+bob);
   for(const sign of [-1,1]){
    g.save();g.scale(sign,1);
    shape("M8 -16 Q29 -36 26 -9 L17 -4Z","#ffac98","#b75852");
    shape("M15 -15 Q24 -25 23 -12 L18 -9Z","#dc6869",null);
    g.restore();
   }
   ball(0,0,26,23,"#ffe2c3","#e68174");
   if(depth>=0){
    for(const n of [-1,1]){
      if(side>.9&&n>0)continue;
      const x=side*9+n*12;
      oval(x,-3,3.1,4.3,"#46282b");oval(x-1,-5,1.2,1.4,"#fff");
      oval(x-3,5,4,2,"#f78882");
    }
    const snout=side*18;
    ball(snout,7,12,9,"#ffb094","#b6414b");
    oval(snout,5,11,7,"#ff9187");
    for(const n of [-1,1])oval(snout+n*4,5,1.9,3,"#80363a");
   }
   g.restore();
 }
 if(depth<0)head();else tail();
 leg(-1,-1);leg(1,-1);
 leg(-1,1);leg(1,1);
 ball(0,-36+bob,27+side*12,24,"#ffe1c0","#d87365");
 oval(-10,-49+bob,9,6,"#d97b6266");oval(-20,-41+bob,4,3,"#d97b6266");
 if(depth<0)tail();else head();
 if(happy(p)){g.fillStyle="#e54756";g.font="bold 19px system-ui";g.textAlign="center";g.fillText("♥",0,-76+bob)}
 m.clipPoint=[side*14*k,-39*k];
 g.restore();
}
