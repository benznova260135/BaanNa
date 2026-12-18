// Art reviewed in Asset Studio. Keep source-space coordinates independent of WebP resolution.
const studioArt=(()=>{
 const images={};
 function load(key,file,w,h){
   const image=new Image();
   image.onload=()=>{
     if(!w){images[key]=image;return}
     const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
     canvas.getContext('2d').drawImage(image,0,0,w,h);images[key]=canvas;
   };
   image.src='assets/'+file+'.webp';
 }
 load('farmer','hero-c',1122,1402);
 load('jar','rice-jar');
 for(const key of ['young','teen','pets','elder'])load(key,'life-'+key,1536,1024);
 function hero(ctx,d,phase,opts){
   if(!images.farmer||typeof ctx.roundRect!=='function')return false;
   pose(ctx,images.farmer,d,performance.now()/1000,phase!==null,{...opts,phase});
   return true;
 }
 function jar(t){
   if(!images.jar)return false;
   g.save();g.scale((sip&&t?-facing:-1)*46/320,46/320);g.translate(-138,-295);
   g.fillStyle='#33190150';g.beginPath();g.ellipse(138,295,163,42,0,0,7);g.fill();
   function draw(){g.drawImage(images.jar,0,0,320,324)}
   if(!t){draw();g.restore();return true}
   const lid=new Path2D('M32 76 Q118 117 225 76 L225 0 H32Z');
   const mask=new Path2D(lid);mask.rect(0,0,320,324);
   if(t>=.12&&t<.90)mask.rect(250,76,68,105);
   g.save();g.clip(mask,'evenodd');draw();g.restore();
   g.fillStyle='#713419';g.beginPath();g.ellipse(128,82,79,19,0,0,7);g.fill();
   g.fillStyle='#79c9c8';g.beginPath();g.ellipse(128,82,69,13,0,0,7);g.fill();
   const opening=drinkEase(t,.03,.19)-drinkEase(t,.78,.96);
   g.translate(-65*opening,-38*opening);g.clip(lid);draw();g.restore();return true;
 }
 const byKind=[2,4,3,0,1,-1,5];
 function pet(p,kind,size,moving,held){
   const i=byKind[kind],m=movement(p),a=age(p,kind);
   // The reviewed sprites are profile views. Preserve existing front, rear and special clips.
   if(!images[keys[a]]||held||happy(p)||m.rest||p.yard?.mode==='held'||![1,2,3].includes(m.dir))return false;
   const now=performance.now(),dt=Math.max(0,Math.min(75,now-(m.time||now)));m.time=now;
   const cadence=[.79,.9,.59,1.18,1.29,.93][i];
   if(moving)m.profilePhase=(m.profilePhase||0)+dt*.001*pace[a]/cadence*(p.yard?.mode==='follow'?1.45:1);
   if(!moving)m.profilePhase=(m.profilePhase||0)+dt*.001*pace[a]/1.55;
   const phase=m.profilePhase;
   const floor=a===2?rigs[i][6]:legs[a][i][1],k=size*factor[a]/512;
   m.clipPoint=[104*k,-(floor-260)*k];
   g.save();g.scale(k,k);g.translate(-256,-floor);
   life(g,images,i,a,phase,!!moving,false);g.restore();return true;
 }
function pose(g,img,index,t,walk,opts){
 const d=Math.min(index,8-index),a=d*Math.PI/4,side=Math.sin(a),depth=Math.cos(a),back=d>=3;
 const cycle=walk?opts.phase-Math.PI/2:0,step=walk?Math.cos(cycle):0;
 const bob=walk?-5*Math.pow(Math.sin(cycle),2):1.65*Math.sin(t*2.6);
 const drinking=opts.drinking?sipTime():0;
 const tip=drinkEase(drinking,.39,.54)-drinkEase(drinking,.66,.78);
 const blink=opts.drinking?tip>.72:t%3.4>3.21&&t%3.4<3.36&&d<3;
 const y=[8,281,555,829,1105][d];
 function piece(path,x,Y,w,h){g.save();g.clip(new Path2D(path));g.drawImage(img,30,8,260,275,0,0,260,275);g.restore()}
 function line(x,y,u,v,w,c){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineCap='round';g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 g.save();if(index>4)g.scale(-1,1);
 function leg(s){
   const q=s*step, swing=walk?Math.max(0,-s*Math.sin(cycle)):0;
   const hip=-s*depth*17-3*side;
   const ankle=hip+side*(q*30+(walk?-13*swing:s*6));
   const floor=265+depth*q*6+side*s*3-16*swing;
   const knee=(hip+ankle)/2+side*(4+11*swing);
   const ky=239+bob*.5-6*swing+depth*q*2;
   const far=s<0;
   g.save();
   const tilt=side*(.32*swing-.11*q);
   const toe=side*27, rise=depth*8;
   // Bind both edges of the shin to the sandal in its own local frame.
   function shoeFrame(){
     g.translate(ankle,floor);
     g.rotate(tilt);
     if(d>0&&d<4){
       g.translate(0,-Math.max(0,rise));
       g.transform(1,rise/(toe+11),0,1,0,0);
       g.scale((toe+12)/39,1);
     }
   }
   g.save();
   shoeFrame();
   // Convert the knee from body coordinates to the shoe plane.
   const dx=knee-ankle,dy=ky-floor;
   const u=dx*Math.cos(tilt)+dy*Math.sin(tilt);
   const oblique=d>0&&d<4;
   const v=dy*Math.cos(tilt)-dx*Math.sin(tilt)+(oblique?Math.max(0,rise)-u*rise/(toe+11):0);
   const center=oblique?u*39/(toe+12):u;
   const top=Math.min(-15,v);
   g.beginPath();g.moveTo(center-10,top);g.lineTo(-8,-10);
   g.lineTo(7,-10);g.lineTo(center+10,top);g.closePath();
   g.lineJoin='round';g.lineWidth=2;g.strokeStyle='#502819';g.stroke();
   g.fillStyle=far?'#c37d47':'#ffbe76';g.fill();
   g.restore();
   line(hip,216+bob,knee,ky,34,'#341b14');
   line(hip,216+bob,knee,ky,31,far?'#513021':'#784630');
   line(hip-6,219+bob,knee-7,ky-5,6,far?'#65402a':'#915737');
   g.save();g.translate(knee,ky);g.rotate(Math.atan2(knee-ankle,floor-ky)*.55);
   line(-13,3,13,3,8,'#381a12');line(-13,2,13,2,6,far?'#693724':'#965331');g.restore();
   shoeFrame();
   if(d===0){g.scale(-s,1);g.translate(-112,-268);piece('M98 247 L123 247 L127 266 Q112 272 94 266Z')}
   else if(d===4){g.drawImage(img,128,1354,32,25,-16,-24,32,25)}
   else {
     // The toe extends along the facing vector, even on the returning leg.

     const shape=(p,color)=>{g.fillStyle=color;g.fill(new Path2D(p))};

     shape('M-12 -10 Q-5 -15 25 -10 Q32 -3 23 0 Q5 2 -12 -3Z','#381c12');
     shape('M-10 -8 L26 -7 Q27 0 -10 -5Z','#b06a34');
     shape('M-10 -6 L-8 -13 L7 -13 Q9 -13 21 -13 Q27 -12 25 -7 Q20 -4 -10 -6Z',far?'#c98349':'#ffbf74');
     shape('M-3 -5 Q-1 -21 15 -16 L22 -13 Q10 -14 8 -5Z','#442017');
     shape('M0 -6 Q3 -17 15 -15 Q6 -13 6 -6Z','#8b4925');
     if(back)line(-9,-10,4,-8,5,'#502818');
   }
   g.restore()
 }
 function arm(s){
   const x=-s*depth*30+(back?6:-6)*side,sw=s*step;
   
   if(opts.drinking)return;
   if(opts.hold){opts.carryArm(s);return}
   const using=s===1&&opts.pose;
   const grip=opts.lead&&s===(opts.pose||opts.pat?-1:1);
   g.save();g.translate(x,181+bob);
   if(using&&d===0)g.scale(-1,1);
   g.rotate(grip?-.4:using?opts.pose.arm:opts.pat&&s===1?-1.47+opts.pulse*.17:sw*side*.88+s*depth*.12);
   if(grip)leashHand=g.getTransform();
   if(using)drawImplement(g,opts.item,opts.pose,40,opts.preview);
   g.scale(1,1-sw*depth*.19);
   line(0,8,0,39,21,'#652f1c');line(0,8,0,39,18,'#f5ae63');line(-4,12,-4,34,6,'#ffca88');
   line(0,1,0,15,27,'#211833');line(0,1,0,15,24,'#433469');line(-11,17,11,17,3,'#655590');
   g.translate(-90,-180);piece('M82 207 L97 207 L99 222 Q93 235 81 220Z');g.restore()
 }
 leg(-1);leg(1);
 if(opts.hold&&back)opts.cradle();
 if(d!==0)arm(-1);
 g.save();g.translate(0,bob);
 g.scale(d===2?.65:1-.22*side,1);
 g.fillStyle='#37285a';g.beginPath();g.roundRect(-33,162,66,63,13);g.fill();
 g.translate(-130,0);
 if(d===2){g.drawImage(img,168,727,32,57,121,170,40,57)}else if(back){g.drawImage(img,137,1278,45,48,104,170,52,57)}
 else piece('M111 165H149L158 192L153 202L166 232L136 233L128 218L99 218L106 190Z');
 g.restore();
 g.save();g.translate(0,155);g.rotate(-.102*tip);g.translate(0,-155);
 g.drawImage(img,blink?296:30,y,260,169,-130,bob,260,169);g.restore();
 if(opts.hold&&!back)opts.cradle();
 if(d===0)arm(-1);
 arm(1);
 if(opts.drinking){g.save();g.translate(0,22);drinkPose(g,0,opts.limb);g.restore()}
 g.restore()
}

// body contour, rear and front limbs, shoulder pivots, tail
const rigs=[
['M85 295L93 247L207 239L225 0H512V380H382Q325 411 174 374L83 365L85 298Z','M83 310L194 319L184 368L133 401L115 435L136 475H40Z','M258 318L355 320L328 429L355 447L350 476H279L262 392Z',116,300,331,472,'M0 305V90H220V242L139 264L81 322Z',99,271],
['M89 297L103 257L182 237L260 234V0H510V360L376 367Q340 410 175 375L84 384Z','M92 310H193L177 380L136 405L119 434L140 475H52Z','M270 313H357L335 432L357 448V476H289L272 390Z',121,301,332,472,'M0 303V70H176L166 225L155 274L103 326Z',100,265],
['M0 0H512V397L340 410Q299 433 247 414L221 426L165 422L0 375Z','M182 414H215V449L258 459V480H158V444H182Z','M182 414H215V449L258 459V480H158V444H182Z',200,200,418,476,'M22 125H146L201 200L138 241L115 325L0 338Z',154,243],
['M76 0H512V313L345 333L246 344L218 341Q190 382 140 362L114 335L79 332Z','M78 229H178L160 327L127 358L115 400L134 452H52Z','M254 254H338L308 386L325 452H254Z',118,292,288,449,'M0 345V100H136L107 174L64 195L54 280L48 351Z',98,179],
['M57 0H512V320L336 337Q248 368 151 340L72 339Z','M78 245H172L147 344L112 378L120 452H45Z','M267 234H357L328 389L349 452H276Z',105,305,285,449,'M0 370V113H133L74 186L51 262L49 365Z',84,180],
['M76 0H512V303L351 343Q219 391 68 346Z','M66 263H179L157 346L121 377L126 418L145 451H51Z','M248 255H341L317 386L338 451H270Z',110,289,296,449,'M14 242V138H128L106 199L76 239Z',82,204]
];
const cache=[];
function parts(img,i){
 if(cache[i])return cache[i];
 return cache[i]=[0,1,2,7].map(k=>{
 const c=document.createElement('canvas');c.width=c.height=512;const p=c.getContext('2d');
 p.clip(new Path2D(rigs[i][k]));p.drawImage(img,i%3*512,Math.floor(i/3)*512,512,512,0,0,512,512);return c})
}
function animal(g,img,i,t,walking,left){
 const [body,hind,front,tail]=parts(img,i),r=rigs[i],hen=i===2;
 const ph=t*Math.PI*2,move=walking?1:0;
 const dy=walking?-6*Math.sin(ph)**2:3*Math.sin(ph*.52);
 g.save();g.translate(256,0);g.scale(left?-1:1,1);g.translate(-256,0);

 function limb(f,far){
   const p=ph+(far?Math.PI:0)+(f?0:Math.PI+.48);
   const x=r[3+f],y=r[5],stride=move*Math.cos(p)*(hen?20:i>=3?27:32);
   const lift=move*Math.max(0,-Math.sin(p))*(hen?15:20);
   const offset=far?(hen?84:i>=3?31:47):0;
   const foot=r[6],knee=y+(foot-y)*.54;
   const start=x+offset,mid=start+stride*.49+(f?1:-1)*lift*.55;
   const end=start+stride;
   const z=foot-lift-(far?6:0),joint=(z+y+dy)/2;
   const part=f?front:hind;
   if(far)g.globalAlpha=.9;
   // Join the two segments along a shared knee line; keep paw and toes on the lower segment.
   function segment(a,b,u,v,top,bottom){
     g.save();g.translate(a,top);g.transform(1,0,(b-a)/(v-u),(bottom-top)/(v-u),0,0);
     g.drawImage(part,0,u,512,v-u,-x,0,512,v-u);g.restore()
   }
   segment(start,mid,y,knee,y+dy,joint);
   segment(mid,end,knee,foot+4,joint-.7,z+4);
   g.globalAlpha=1;
 }
 if(!hen)limb(0,true);limb(1,true);
 g.save();g.translate(r[8],r[9]+dy);g.rotate(Math.sin(ph*[1.6,.65,.9,.65,.55,1][i])*[.16,.12,.05,.12,.1,.18][i]);if(!hen)g.drawImage(tail,-r[8],-r[9]);g.restore();
 g.drawImage(body,0,dy);
 if(!hen)limb(0,false);limb(1,false);
 g.restore()
}
const keys=['young','teen','pets','elder'],factor=[.57,.81,1,.98],pace=[1.19,1.11,1,.69];
// support height, feet baseline, hind mask, fore mask, separation
const legs=[
[[413,488,[44,130,128,150],[226,314,314,335],68],[418,488,[57,149,146,159],[246,330,331,350],64],[427,488,[164,216,224,263],null,105],[381,479,[45,145,130,141],[217,305,305,321],68],[387,476,[62,143,136,149],[235,317,315,327],68],[399,475,[59,145,137,149],[232,314,311,330],65]],
[[321,475,[54,162,96,110],[247,317,303,331],73],[320,474,[64,180,101,120],[268,335,319,340],81],[368,476,[154,209,207,234],null,105],[266,475,[52,139,91,104],[230,308,284,303],75],[280,474,[43,170,95,107],[234,312,286,311],76],[283,475,[42,144,91,102],[241,308,295,304],70]],
[],
[[386,477,[65,145,123,144],[238,311,308,337],55],[386,477,[66,156,127,137],[254,321,324,347],59],[422,478,[166,215,220,255],null,100],[361,463,[56,125,116,126],[230,296,295,310],55],[368,462,[53,134,105,119],[244,310,305,329],50],[382,462,[48,123,111,126],[238,310,310,325],58]]
];
const cells=[];
function cell(img,a,i){
 const id=a*6+i;if(cells[id])return cells[id];
 const c=document.createElement('canvas');c.width=c.height=512;const p=c.getContext('2d');
 const dx=a===3&&i===1?32:0;
 p.drawImage(img,dx-i%3*512,-Math.floor(i/3)*512);
 const data=p.getImageData(0,0,512,512),v=data.data;
 for(let k=0;k<v.length;k+=4){
 const x=k/4%512,y=Math.floor(k/2048);
 v[k+3]=Math.min(255,Math.max(0,(v[k+3]-(a===0?196:65))*(a===0?4.35:1.5)));
 if((a===3&&i===5&&x<20)||(a===3&&!i&&x>468&&y>350)||(a===3&&i===1&&x<43&&y<320)||(a===1&&i===0&&y>490))v[k+3]=0;
 }
 p.putImageData(data,0,0);return cells[id]=c
}
function life(g,imgs,i,a,t,walk,left){
 if(a===2)return animal(g,imgs.pets,i,t,walk,left);
 const c=cell(imgs[keys[a]],a,i),[y,z,rear,fore,sep]=legs[a][i];
 const ph=t*2*Math.PI,sway=a===3?.58:a===0?.74:1,bob=walk?-5*sway*Math.sin(ph)**2:2.6*Math.sin(ph*.6);
 g.save();if(left){g.translate(512,0);g.scale(-1,1)}

 if(a===1){juvenile(g,c,i,ph,walk,bob);g.restore();return}
 function foot(b,front,far){
 let [l,r,m,n]=b;
 const p=ph+(far?Math.PI:0)+(front?Math.PI+.47:0);
 const span=walk?sway*(z-y)*.205:0;
 const x=span*Math.cos(p),lift=Math.max(0,-Math.sin(p))*span*.58;
 const off=far?sep:0;
 g.save();g.translate(off,y+bob);if(far)g.globalAlpha=.9;
 const h=z-y, bend=x*.46+(front?1:-1)*lift*.43,half=(h-lift-bob-(far?6:0))*.5;
 function slice(s,u,dx,end,dy){
 g.save();g.translate(dx,dy);g.transform(1,0,(end-dx)/(u-s),half/(u-s),0,0);
 g.beginPath();g.moveTo(l,0);g.lineTo(s?m:r,0);g.lineTo(s?n:m,u-s);g.lineTo(l,u-s);g.closePath();g.clip();
 g.drawImage(c,0,y+s,512,u-s,0,0,512,u-s);g.restore()}
 slice(0,h/2,0,bend,0);slice(h/2,h,bend,x,half-.5);g.restore()
 }
 if(a===3&&i<2){g.save();g.beginPath();g.rect(0,y-2,i?89:67,81);g.clip();g.drawImage(c,0,bob);g.restore()}
 if(i===3||i===4){g.save();g.beginPath();g.rect(0,y-2,52,58);g.clip();g.drawImage(c,0,bob);g.restore()}
 foot(rear,false,true);if(fore)foot(fore,true,true);
 g.drawImage(c,0,0,512,y+1,0,bob,512,y+1);
 foot(rear,false,false);if(fore)foot(fore,true,false);
 g.restore()
}
// Each leg keeps its own source pixels. The upper seam follows the hip,
// with zero horizontal displacement at the root and overlap at the knee.
const teenCuts=[
 [310,475,[[42,34,28],[164,117,120],[230,226,224],[317,303,317],[362,395,401]]],
 [315,475,[[24,22,21],[167,111,101],[234,229,222],[339,323,341],[385,408,419]]],
 [364,475,[[119,106,103],[214,219,236],[305,346,360]]],
 [263,475,[[76,44,19],[142,93,101],[211,202,211],[305,293,300],[350,367,390]]],
 [277,475,[[73,39,14],[134,94,96],[205,201,207],[309,300,309],[364,379,390]]],
 [280,475,[[34,20,20],[142,99,95],[214,217,217],[309,301,310],[361,391,397]]]
];
const teenLayers=[];
function juvenile(g,c,i,ph,walk,bob){
 const [y,z,edges]=teenCuts[i],h=z-y,hen=i===2;
 const layers=teenLayers[i]??=edges.slice(1).map((right,j)=>{
   const left=edges[j],p=document.createElement('canvas');p.width=512;p.height=h+2;
   const ctx=p.getContext("2d");ctx.drawImage(c,0,-y);
   const raw=ctx.getImageData(0,0,512,h+2),v=raw.data;
   for(let row=0;row<h+2;row++){
     function split(e){
       const q=row/h,guess=Math.round(q<.46?e[0]+(e[1]-e[0])*q/.46:e[1]+(e[2]-e[1])*(q-.46)/.54);
       if(j===0&&e===left&&i===3)return row<35?Math.round(75-row*.69):8;
       if(j===0&&e===left&&i===4)return row<54?Math.round(71-row*.48):8;
       if(j===2&&e===right&&i===0&&row>115)return Math.min(327,310+Math.round((row-115)*.55));
       if(j===3&&e===left&&i===0&&row>115)return Math.min(327,310+Math.round((row-115)*.55));
       for(let k=0;k<=18;k++)for(const a of [guess-k,guess+k])if(v[(row*512+a)*4+3]<10)return a;
       return guess;
     }
     const lo=split(left),hi=split(right);v.fill(0,row*2048,row*2048+4*lo);v.fill(0,row*2048+4*hi,(row+1)*2048);
   }
   ctx.putImageData(raw,0,0);return p
 });
 function leg(j){
   const p=ph+(j%2?Math.PI:0)+(j>=2?Math.PI+.45:0);
   const stride=walk?(hen?15:32):0,dx=stride*Math.cos(p),lift=Math.max(0,-Math.sin(p))*stride*.56;
   const bend=dx*.48+(j<2&&!hen?-1:1)*lift*.38;
   const end=h-bob-lift,joint=end*.51;
   function bone(a,b,x,u,v,w){
     const ratio=(w-v)/(b-a),pad=a?1.6:0;
     g.save();g.translate(x,y+bob+v);g.transform(1,0,(u-x)/(b-a),ratio,0,0);
     g.drawImage(layers[j],0,a-pad,512,b-a+pad,0,-pad,512,b-a+pad);g.restore()
   }
   bone(0,h*.51,0,bend,0,joint);bone(h*.51,h,bend,dx,joint,end);
 }
 if(i===3||i===4){g.save();g.beginPath();g.moveTo(0,y-2);g.lineTo(i===3?75:71,y-2);g.lineTo(i===3?51:45,y+(i===3?35:54));g.lineTo(0,y+(i===3?35:54));g.clip();g.drawImage(c,0,bob);g.restore()}
 leg(1);if(!hen)leg(3);
 leg(0);if(!hen)leg(2);
 g.drawImage(c,0,0,512,y+1.5,0,bob,512,y+1.5);
}

return {jar,hero,pet};
})();
