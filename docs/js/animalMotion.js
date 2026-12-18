const views=new Image(), grooming=new Image();
function sheetLoaded(image){return image.complete && image.naturalWidth>0 && image.naturalHeight>0}
function animalReady(){return atlasReady || sheetLoaded(views)}
views.src="assets/views.webp";
grooming.src="assets/scratch.webp";
const motionStates=new WeakMap(), rigs=new Map();
function movement(p){
 if(!motionStates.has(p))motionStates.set(p,{dir:1,face:1,since:0,step:0,rest:0,next:performance.now()+4200+Math.random()*5000});
 return motionStates.get(p);
}
function aimPet(p,dx,dy){
 const m=movement(p);
 if(dx||dy){
   m.dir=Math.round(Math.atan2(Math.abs(dx),dy)*4/Math.PI);
   if(dx)m.face=Math.sign(dx);
 }
 return m;
}
function restPet(p,i,canRest){
 const m=movement(p),now=performance.now();
 if(i===6||i<3||!canRest||happy(p)||visiting?.pet===p){
   m.rest=0;m.next=now+4500+i*700;return false;
 }
 if(m.rest && now-m.rest<2190)return true;
 m.rest=0;
 if(now<m.next)return false;
 m.rest=now;m.dir=1;m.next=now+11500+Math.random()*5300;return true;
}
// Per-view marks in source pixels: ground, top of paw, then boundaries
// between adjacent legs. Never split the coat above the shoulder/hip line.
const stance=[
 [[1094,1072,152],[1097,1046,420],[1097,1046,705],[1097,1046,974],[1097,1049,1258]],
 [[812,798,184],[812,754,373,395,440],[812,758,637,667,716],[812,752,912,951,996],[812,785,1225,1266]],
 [[261,243,152],[261,216,362,405,456],[261,217,638,678,728],[261,215,927,971,1024],[261,222,1253]],
 [[528,505,151],[536,487,373,416,439],[536,489,640,681,712],[536,488,925,969,1002],[536,499,1222,1283]],
 [[806,783,152],[814,767,423],[814,768,696],[814,766,974],[814,766,1255]]
];
const columns=[0,280,568,848,1130,1402], rows=[828,552,0,280,552];
const originalX=[0,284,567,830,1100,1402], originalY=[0,264,540,836,1122];
const floorByAge=[[222,222,222,222,222],[501,502,502,503,503],[812,812,812,812,812],[1095,1096,1096,1096,1096]];
function layer(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function rigFor(i,j,d){
 // The original front three-quarter view holds the individual age details.
 if(!animalReady())return null;
 if(!Number.isInteger(d)||d<0||d>4)d=1;
 const original=atlasReady && (d===1||!sheetLoaded(views));
 if(!original && d===1)d=0;
 const key=i+':'+(original?'a'+j:'v'+d);
 if(rigs.has(key))return rigs.get(key);
 const src=original?atlas:views;
 const X=original?originalX:columns;
 const x=X[i],y=original?originalY[j]:rows[d],w=X[i+1]-x;
 const h=original?originalY[j+1]-y:[294,284,280,272,276][d];
 const [ground,split,...gaps]=stance[original?1:d][i];
 const base=original?floorByAge[j][i]-y:ground-y;
 const depth=(ground-split)*(original?[.5,.73,1,1][j]:1);
 const seam=Math.round(base-depth);
 const full=layer(w,h);full.getContext('2d').drawImage(src,x,y,w,h,0,0,w,h);
 const legs=[],edges=[0,...gaps.map(v=>v-x),w];
 const body=layer(w,h),ctx=body.getContext('2d');
 ctx.drawImage(full,0,0);
 const feather=i===0?10:i===4?19:15;
 // Paint an uninterrupted torso over buried leg roots, feathering the fur
 // instead of rotating rectangular pieces across the belly.
 const fade=ctx.createLinearGradient(0,seam-4,0,seam+feather);
 fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');
 ctx.globalCompositeOperation='destination-in';ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
 const root=seam-(i===0?10:17);
 for(let n=0;n<edges.length-1;n++){
   const overlap=i===4||i===0?5:2;
   const lo=Math.max(0,edges[n]-overlap),hi=Math.min(w,edges[n+1]+overlap);
   const leg=layer(hi-lo,h-root),lc=leg.getContext('2d');
   lc.drawImage(full,-lo,-root);
   const mask=lc.createLinearGradient(0,0,0,seam-root);
   mask.addColorStop(0,'transparent');mask.addColorStop(1,'black');
   lc.globalCompositeOperation='destination-in';lc.fillStyle=mask;lc.fillRect(0,0,hi-lo,h-root);
   // Round the buried edges so that a neighbouring hoof never enters this layer.
   const pad=Math.min(overlap*2,(hi-lo)*.42);
   const rim=lc.createLinearGradient(0,0,hi-lo,0);
   rim.addColorStop(0,'transparent');rim.addColorStop(pad/(hi-lo),'black');
   rim.addColorStop(1-pad/(hi-lo),'black');rim.addColorStop(1,'transparent');
   lc.fillStyle=rim;lc.fillRect(0,0,hi-lo,h-root);
   const joint=Math.min(w*.78,Math.max(w*.22,(lo+hi)/2));
   legs.push({leg,lo,joint});
 }
 const rig={full,body,legs,root,base,w,h};
 // Tail outlines are local to each silhouette, with the root inside the coat.
 const tails={
  "1:1":[318,712,"M306 705 Q319 695 319 718 L318 736 Q342 785 293 786 L286 707Z"],
  "1:2":[596,714,"M577 709 L597 709 L598 728 Q610 765 576 777Z"],
  "1:3":[883,708,"M887 718 Q898 696 923 690 L923 676 L928 663 L923 648 L900 636 L840 627 L838 731Z"],
  "1:4":[1185,793,"M1190 804 Q1163 775 1193 737 L1190 708 L1121 705 L1118 815Z"],
  "2:3":[903,188,"M899 191 Q907 161 951 156 L951 100 L850 100 L852 185Z"],
  "2:4":[1193,207,"M1196 212 L1195 174 L1216 144 L1208 104 L1135 104 L1135 232Z"],
  "3:4":[1216,458,"M1219 477 L1210 445 L1236 410 L1220 362 L1145 359 L1146 480Z"]
 };
 const tail=tails[(original?1:d)+":"+i];
 if(tail && (!original||j===2)){
   const [ax,ay,path]=tail;
   const piece=layer(w,h),pc=piece.getContext('2d');
   const shape=new Path2D(path);
   pc.translate(-x,-y);pc.clip(shape);pc.drawImage(src,0,0);
   for(const part of [body,full]){
     const c=part.getContext('2d');c.save();c.globalCompositeOperation='destination-out';
     c.translate(-x,-y);c.fillStyle='black';c.fill(shape);c.restore();
   }
   rig.tail={piece,x:ax-x,y:ay-y};
 }
 rigs.set(key,rig);return rig;
}
function scratchPose(i,size,elapsed){
 const sequence=[0,0,1,1,2,3,2,3,2,3,2,3,2,1,1,0,0];
 const frame=sequence[Math.min(sequence.length-1,Math.floor(elapsed/128))];
 const sx=[0,440,885,1320][frame],sy=i===3?0:444;
 const footX=(i===3?[269,270,268,269]:[271,270,267,268])[frame];
 const k=size*(i===3?.81:.78)/374;
 g.drawImage(grooming,sx,sy,439,440,-(footX-45)*k,-415*k,439*k,440*k);
}
// Build a rear silhouette from the chick's own down and crest. The face
// must not be visible when walking away from the camera.
const rearBirds=new Map();
function rearBird(chick){
 if(rearBirds.has(chick))return rearBirds.get(chick);
 const back=layer(152,160),ctx=back.getContext("2d");
 ctx.translate(76,160);
 const h=chick?108:160;
 const belly=chick?210:488;
 const cx=chick?155:157;
 ctx.drawImage(atlas,cx-76,belly-h,152,h,-76,-h,152,h);
 // Keep the outline and tuft, replace only the interior of the head.
 ctx.globalCompositeOperation="source-atop";
 const x=chick?12:27,y=chick?-57:-86;
 const down=ctx.createRadialGradient(x-12,y-23,2,x,y,chick?52:62);
 down.addColorStop(0,chick?"#fff0ac":"#ffd887");
 down.addColorStop(.55,chick?"#ffda72":"#ed9e46");
 down.addColorStop(1,chick?"#e89832":"#b35421");
 ctx.beginPath();ctx.ellipse(x,y,chick?49:51,chick?40:50,0,0,Math.PI*2);ctx.fillStyle=down;ctx.fill();
 ctx.save();ctx.clip();ctx.globalAlpha=.39;
 const patch=chick?[137,174,48,20]:[174,440,23,25];
 ctx.drawImage(atlas,...patch,x-52,y-50,104,100);
 ctx.restore();
 ctx.globalCompositeOperation="source-over";
 if(chick){
   ctx.save();ctx.translate(2,-24);ctx.rotate(1.15);
   ctx.beginPath();ctx.moveTo(-18,-3);ctx.bezierCurveTo(-16,-15,12,-16,16,0);
   ctx.bezierCurveTo(8,16,-14,15,-18,-3);ctx.clip();
   ctx.drawImage(atlas,99,162,36,31,-18,-15,36,31);
   ctx.restore();
 }
 rearBirds.set(chick,back);
 return back;
}
// The directional atlas only contains full-grown hens. Keep each young
// bird on its own age row, with two independently planted feet.
function youngBird(p,j,d,size,phase,amount,now,pleased,tame){
 const chick=j===0;
 const [cx,top,belly,base,left,right]=chick?[155,102,210,221,140,177]:[157,328,488,503,147,184];
 const k=size/(chick?205:248);
 const side=Math.sin(d*Math.PI/4),depth=Math.cos(d*Math.PI/4);
 const beat=Math.sin(phase),lift=amount*beat*beat*(chick?5:7);
 const peck=!tame&&!pleased?(1-amount)*Math.max(0,Math.sin(now*.003))**12:0;
 const sway=amount*.055*beat+peck*.18;
 const bob=lift+Math.sin(now*.004)*1.4+(pleased?4:0);
 g.save();g.scale(k,k);
 for(const sign of [-1,1]){
   const x=sign<0?left:right;
   const stride=sign*amount*beat;
   const y=depth*stride*5-Math.max(0,sign*Math.cos(phase))*amount*7;
   const dx=side*stride*(chick?11:15);
   g.strokeStyle="#c76614";g.lineWidth=5;g.lineCap="round";
   g.beginPath();g.moveTo(x-cx,belly-base-bob-3);g.lineTo(x-cx+dx,y-6);g.stroke();
   g.drawImage(atlas,x-14,belly+1,28,base-belly,x-cx-14+dx,belly-base+1+y,28,base-belly);
 }
 g.translate(0,belly-base-bob+peck*4);g.rotate(sway);
 if(d>=3)g.drawImage(rearBird(chick),-76,-160);
 else g.drawImage(atlas,cx-76,top,152,belly-top,-76,top-belly,152,belly-top);
 if(pleased){
   g.fillStyle="#ff5460";g.font="bold 30px system-ui";g.textAlign="center";
   g.fillText("♥",0,top-belly-4);
 }
 g.restore();
 movement(p).clipPoint=[0,(belly-base-(belly-top)*.52)*k];
}
function animalSprite(p,i,size,f,held=false){
 if(studioArt.pet(p,i,size,f,held))return;
 if(i===6)return drawPig(p,size,f);
 if(!animalReady())return;
 const now=performance.now(),m=movement(p),j=age(p,i);
 m.clipPoint=null;
 const pleased=happy(p),tame=held||p.yard?.mode==="held";
 const go=!pleased&&!tame&&f>0;
 if(!go&&!tame&&!pleased&&m.rest&&sheetLoaded(grooming)&&now-m.rest<2190){
   scratchPose(i,size,now-m.rest);return;
 }
 const d=pleased||tame||!Number.isInteger(m.dir)||m.dir<0||m.dir>4?1:m.dir;
 const dt=Math.min(75,now-(m.time||now));m.time=now;
 if(go){
   let cadence=(i===0?.023:.0125)*(p.yard?.mode==="follow"?1.37:1);
   if(i>=3){
     // A farm tile projects to (24,12). Indoor speed is in room pixels/ms.
     const speed=p.yard?Math.hypot(24,12)/(p.yard.delay||480):.13;
     cadence=Math.min(.029,speed*Math.PI/(size*.28));
   }
   m.step+=dt*cadence;
   m.lastWalk=now;
 }
 const amount=go?1:Math.max(0,1-(now-(m.lastWalk||-1000))/140);
 if(i===0&&j<2){
   if(atlasReady)youngBird(p,j,d,size,m.step,tame?0:amount,now,pleased,tame);
   return;
 }
 if(i===4 && d>0 && d<4 && !pleased && !tame && sheetLoaded(views) && atlasReady){
   strideCat(p,j,d,size,m.step,amount,now*.001);return;
 }
 // The four paw boundaries in the three-quarter view fit the adult pose.
 const standingDog=i===3 && d===1 && !pleased && !tame;
 const rig=rigFor(i,standingDog?2:j,d);
 const {full,body,legs,root,base,w,h}=rig;
 const k=size/w*(d===1&&!standingDog?1:[.6,.78,1,1][j]);
 const beat=Math.sin(m.step),side=Math.sin(d*Math.PI/4);
 const rise=amount*(i===0?5:3.8)*beat*beat;
 const clock=now*.001+i*1.7;
 const idle=!tame&&!go&&!pleased;
 const sway=idle?Math.max(0,Math.cos(clock*.88))**12*Math.sin(clock*10):0;
 const nod=idle&&i===0?.18*Math.max(0,Math.sin(clock*2.6))**7:0;
 const tilt=pleased?-.055+.035*Math.sin(clock*9):.022*beat*amount+.026*sway+nod;
 const bounce=pleased?3+Math.sin(clock*9)*2:0;
 g.save();g.scale(k,k);g.translate(-w/2,-base-rise-bounce);
 g.imageSmoothingQuality="high";
 const center=w/2;
 function rock(){g.translate(center,root);g.rotate(tilt);g.translate(-center,-root)}
 if(rig.tail){
   const tail=rig.tail;
   const wag=(i===3?.18:i===4?.105:.14)*(pleased?1.5:1)*Math.sin(clock*(i===3?10:4));
   g.save();rock();g.translate(tail.x,tail.y);g.rotate(wag);
   g.drawImage(tail.piece,-tail.x+2,-tail.y);g.restore();
 }
 if(amount>.001){
   // The near foreleg and far hind leg swing together. Support feet
   // compensate for body lift; swing feet flex before they advance.
   for(const n of (legs.length===4?[1,3,0,2]:legs.map((_,n)=>n))){
     const {leg,lo,joint}=legs[n];
     const sign=(n===0||(legs.length===4&&n===3))?1:-1;
     const phase=m.step+(i>=3&&legs.length===4&&n>=2?.48:0);
     const reach=Math.sin(phase)*sign*amount;
     const lift=Math.max(0,sign*Math.cos(phase))*amount;
     const len=base-root;
     const dx=reach*side*len*(i===0?.32:i>=3?.31:.23);
     const dy=rise-lift*len*.24+reach*Math.cos(d*Math.PI/4)*len*.13;
     const angle=-Math.atan2(dx,len+dy);
     g.save();g.translate(joint,root);g.rotate(angle);
     g.scale(1,Math.hypot(dx,len+dy)/len);
     g.drawImage(leg,lo-joint,0);g.restore();
   }
   rock();g.drawImage(body,0,0);
 }else{
   rock();g.drawImage(full,0,0);
 }
 if(pleased){
   const sec=(now-smiles.get(p))/1000;
   g.translate(w*.16,8-sec*22);g.scale(2,2);
   g.globalAlpha=Math.min(1,Math.max(0,(1.9-sec)*3));
   const heart=new Path2D("M0 9 C-27 -9 -6 -16 0 -7 C6 -16 27 -9 0 9");
   g.strokeStyle="#fff8db";g.lineWidth=3;g.stroke(heart);g.fillStyle="#ff4668";g.fill(heart);
 }
 g.restore();
}
