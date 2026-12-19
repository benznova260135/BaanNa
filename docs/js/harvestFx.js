// Keep the debris in world space through camera movement and tool changes.
const bursts=[];
function startBurst(a){
 const delay=a.t<=2?.26:a.t===3?.32:.58;
 a.hit=a.start+delay*a.ms;
 a.life=a.t===8?720:a.t===2?790:a.t===11?580:640;
 bursts.push(a);
 if(bursts.length>8)bursts.shift();
}
function effects(){
 const now=performance.now();
 if(action && now>=action.start+action.ms)action=null;
 for(let j=bursts.length-1;j>=0;j--){
   const a=bursts[j],p=(now-a.hit)/a.life;
   if(p>=1){bursts.splice(j,1);continue}
   if(p<0)continue;
   const u=(a.x-a.y-camX+camY)*24,v=(a.x+a.y-camX-camY)*12;
   g.save();g.translate(W/2+u,H/2+v);
   if((a.material>=0||a.t===8&&a.crop===undefined)&&!s.hits[K(a.x,a.y)]&&!s.tiles[K(a.x,a.y)]&&resourceAt(a.x,a.y)!==a.material){
     g.save();g.globalAlpha=1-p*p;
     drawSeasonNode(a.x,a.y,a.material,wildLevel(a.x,a.y,a.material),0,true);
     g.restore();
   }
   if(a.t<=3)transferFx(a,p,u,v);
   else strikeFx(a,p);
   g.restore();
 }
}
function transferFx(a,p,u,v){
 const water=a.t===2,pick=a.t===3;
 const ox=a.source?a.source[0]-(a.x-a.y)*24:(a.origin?.[0]??18*facing)-u;
 const oy=a.source?a.source[1]-(a.x+a.y)*12:(a.origin?.[1]??-18)-v;
 const count=water?25:pick?4:9;
 for(let i=0;i<count;i++){
   const t=(p-i*.53/count)/.47;
   if(t<0||t>=1)continue;
   const f=pick?1-t:t;
   const x=ox*(1-f)+Math.sin(i*7.7)*f*11;
   const y=oy*(1-f)+Math.cos(i*5)*f*4-(water?4:13)*4*f*(1-f);
   g.save();g.translate(x,y);
   g.globalAlpha=Math.min(1,(1-t)*6);
   if(water){
     if(t>.8){
       g.strokeStyle="#c0faff";g.lineWidth=.85;
       g.beginPath();g.ellipse(0,0,20*(t-.8)+1,8*(t-.8)+.4,0,0,7);g.stroke();
     }else{
       g.rotate(-Math.atan2(-ox,16-oy));
       oval(0,0,1.2,2.4,"#50badd");oval(-.3,-.5,.58,1.4,"#ecffff");
     }
   }else{
     g.rotate(i+4*t);
     if(pick){
       oval(0,0,2,4,["#68a735","#e94e28","#85c53e","#41913d","#ffcd49"][a.crop]||"#fabb50");
       oval(-1,-3,1.3,2,"#aee568");
     }else oval(0,0,1,1.9,"#ffc667");
     oval(-.4,-.4,.44,1.1,"#fff1b9");
   }
   g.restore();
 }
}
function strikeFx(a,p){
 const grass=a.t===8,rock=a.t===11,wood=a.t===10,bamboo=a.material===5;
 const mix=a.x*1.31+a.y*.75;
 const dust=rock?"#d5d9dc":grass?"#c8d84c":wood?"#ffd082":"#e2ae72";
 const amp=a.t===4?1.25:grass?.68:1;
 for(let i=0;i<6;i++){
   const q=p*1.28-i*.035;
   if(q<0||q>=1)continue;
   g.globalAlpha=(1-q)*.48;
   const x=Math.sin(i*11+mix)*(6+q*18),y=-q*(6+i*2)+Math.cos(i)*4;
   oval(x,y,(3+q*9)*amp,(2+q*7)*amp,dust);
 }
 g.globalAlpha=1;
 if(grass && p<.3){
   g.save();g.globalAlpha=1-p/.3;g.strokeStyle="#fff9bf";g.lineWidth=1.6;
   g.beginPath();g.ellipse(0,-5,20,7,-.2,.1,1+p*12);g.stroke();g.restore();
 }
 if(rock&&p<.35){
   g.save();g.globalAlpha=1-p/.35;
   for(let i=0;i<6;i++){
     g.rotate(1.047);poly("#fff1a0",-1,4+p*30,0,13+p*30,1,4+p*30);
   }
   g.restore();
 }
 for(let i=0;i<(grass?16:11);i++){
   const q=p*(1.07+.15*Math.sin(i+1)*.45)-i*.006;
   if(q<0||q>=1)continue;
   const angle=i*2.4+mix,dist=9+13*(.5+.5*Math.cos(i*9));
   const dx=Math.cos(angle)*dist*(1-(1-q)**2);
   const dy=Math.sin(angle)*dist*.46*q;
   const arc=grass?Math.sin(Math.PI*q):q<.74?4*q*(.74-q)/.5476:.16*Math.sin(Math.PI*(q-.74)/.26);
   const h=arc*(9+(i*7%15))*amp;
   g.save();g.globalAlpha=Math.min(1,(1-q)*4);
   oval(dx,dy,2,.9,"#45331455");
   g.translate(dx+(grass?q*12+3*Math.sin(q*9+i):0),dy-h);
   g.rotate(angle+q*(i%2?5:-4));
   if(grass || (wood&&i>7&&(bamboo||a.material===0))){
     g.scale(.6+.4*Math.cos(i+q*8),1);
     poly(i%2?"#639e26":"#96c936",-1,5,-2,-1,2,-8,1,1);
     poly("#d8ee6a",-1,4,0,-2,2,-7);
   }else if(wood){
     const big=i<2;
     if(!big)g.scale(.48,.5);
     poly(bamboo?"#638633":"#80401f",-7,-2,6,-2,4,0,7,2,-7,2);
     poly(bamboo?"#bed753":"#cd843e",-7,-2,6,-2,4,-.5,-7,0);
     oval(-7,0,1.2,2,"#ffe19b");
     if(bamboo)box(1,-2,1,4,"#ebec96");
     if(big&&i===0)poly("#95592c",-1,0,3,-6,3,-4,1,1);
   }else{
     const gold=rock&&a.material===3&&i%3===0;
     const size=.45+.55*(i%4)/3;g.scale(size,size);
     poly(gold?"#b47026":rock?"#525c6d":"#724226",-4,0,-2,-3,2,-3,4,1,1,4,-3,2);
     poly(gold?"#ffe477":rock?"#c3d1d9":"#cb8548",-4,0,-2,-3,2,-3,1,0);
     poly(gold?"#f6a835":rock?"#8999a5":"#9d5c32",1,0,2,-3,4,1,1,4);
   }
   g.restore();
 }
}

