// Oblique floor plane. Upright sprites share this projection with picking.
// Enlarge the farmer around the feet without moving the floor or animals.
const roomActorScale=2;
const roomFarmerScale=2.5;
const troughDepth=51,troughFront=troughDepth+3;
const troughRadius=w=>Math.min(57,w*.45);
const floorPoint=(x,y)=>[x-.86*y,.39*x+.52*y];
function floorPick(u,v){
  return [(.52*u+.86*v)/.8554,(v-.39*u)/.8554];
}
function atFloor(x,y,draw){
  g.save();g.translate(...floorPoint(x,y));draw();g.restore();
}
function onFloor(draw){
  g.save();g.transform(1,.39,-.86,.52,0,0);draw();g.restore();
}
function timber(x,y,w,d,h,top="#e4a356",front="#ab6235",side="#784022"){
  const [u,v]=floorPoint(x,y),[r,t]=floorPoint(x+w,y);
  const [a,b]=floorPoint(x,y+d),[l,m]=floorPoint(x+w,y+d);
  poly(side,u,v,a,b,a,b-h,u,v-h);
  poly(front,a,b,l,m,l,m-h,a,b-h);
  poly(top,u,v-h,r,t-h,l,m-h,a,b-h);
  poly("#fff1bb77",a,b-h,l,m-h,l,m-h+2,a,b-h+2);
}
// Reproject the original room atlas onto two vertical walls and the floor.
// The room art has six 512px cells. The pig pen shares the straw barn.
const roomArt=new Image();
roomArt.src="assets/rooms.png";
const wallSamples=[
 [199,3,201,103],[104,4,240,143],[167,3,190,147],
 [179,6,188,108],[179,6,188,108],[54,3,96,96]
];
let roomBackdrop=null;
function paintRoom(id,w){
  const canvas=layer((w+450)*2,Math.ceil(190+w*.39+490*.52+32)*2);
  const ctx=canvas.getContext("2d");
  ctx.scale(2,2);ctx.translate(432,190);
  const {poly,box}=drawingTools(ctx);
  const art=id===6?2:id;
  const sx=art%3*512,sy=Math.floor(art/3)*512;
  const wallHeight=art===5?174:184;

  function texture(x,y,sw,sh,u,v,dw,dh){
    ctx.drawImage(roomArt,sx+x,sy+y,sw,sh,u,v,dw,dh);
  }
  // Cutaway platform with a dark wooden lip.
  for(const left of [true,false]){
    ctx.save();
    if(left)ctx.transform(-.86,.52,0,1,w,.39*w);
    else ctx.transform(1,.39,0,1,-.86*490,.52*490);
    const length=left?490:w;
    ctx.drawImage(roomArt,1082,516,76,17,0,-1,length,20);
    box(0,0,length,19,left?"#1e0a0577":"#48200855");
    box(0,0,length,2,"#f2b56588");box(0,15,length,4,"#250e08aa");
    ctx.restore();
  }
  ctx.save();ctx.transform(1,.39,-.86,.52,0,0);
  texture(36,244,440,260,0,0,w,491);
  const light=ctx.createRadialGradient(285,290,25,290,240,470);
  light.addColorStop(0,"#ffdb8c33");light.addColorStop(.6,"#e0a7530a");light.addColorStop(1,"#31100299");
  box(0,0,w,490,light);
  for(const side of [0,1]){
    const shadow=ctx.createLinearGradient(0,0,side?98:0,side?0:95);
    shadow.addColorStop(0,"#230d02bf");shadow.addColorStop(1,"#36170700");
    box(0,0,side?98:w,side?490:95,shadow);
  }
  if(art===5){
    poly("#ffe6aa26",190,0,350,0,440,379,221,379);
    texture(111,154,71,44,163,235,203,130);
    box(163,235,203,130,"#83241049");
    ctx.strokeStyle="#ffc773";ctx.lineWidth=2;ctx.strokeRect(171,242,187,116);
  }
  ctx.restore();
  function wall(left){
    const length=left?490:w;
    ctx.save();
    if(left)ctx.transform(-.86,.52,0,1,0,0);
    else ctx.transform(1,.39,0,1,0,0);
    const [x,y,sw,sh]=wallSamples[art];
    const start=0;
    const panels=art===5&&!left?3:Math.ceil(length/158);
    for(let i=0;i<panels;i++){
      const span=(length-start)/panels;
      const u=start+i*span;
      const sample=art===4?3:art;
      ctx.drawImage(roomArt,sample%3*512+x,Math.floor(sample/3)*512+y,sw,sh,u,-wallHeight,span+1,wallHeight+1);
      box(u, -wallHeight,span,wallHeight,left?"#2d12063a":"#39160023");
      if(art!==1)box(u,-14,span,15,"#42200bba");
    }
    if(art===5&&!left)texture(159,11,188,96,161,-154,188,111);
    const beam=ctx.createLinearGradient(0,-wallHeight-3,0,-wallHeight+10);
    beam.addColorStop(0,"#e6a959");beam.addColorStop(.45,"#995327");beam.addColorStop(1,"#411c0d");
    box(0,-wallHeight-3,length,13,beam);
    const posts=[0,length-8];
    for(let i=0;i<panels;i++){
      const u=start+i*(length-start)/panels;
      if(u>0)posts.push(u);
    }
    for(const u of posts){
      const post=ctx.createLinearGradient(u-6,0,u+7,0);
      ["#34150c","#ad6332","#d68c46","#733515","#311307"].forEach((color,i)=>post.addColorStop(i/4,color));
      box(u-6,-wallHeight-3,13,wallHeight+6,post);
      for(const y of [-wallHeight+9,-23]){
        box(u-7,y,15,7,"#482817");box(u-7,y+1,15,2,"#c39250");box(u-7,y+4,15,1,"#ebbb71");
      }
    }
    ctx.restore();
  }
  wall(true);wall(false);
  return {canvas,id,w};
}
function barnShell(){
  const w=roomWidth();
  if(sheetLoaded(roomArt)){
    if(roomBackdrop?.id!==room||roomBackdrop.w!==w)roomBackdrop=paintRoom(room,w);
    const {canvas}=roomBackdrop;
    g.drawImage(canvas,-432,-190,canvas.width/2,canvas.height/2);
  }else onFloor(()=>box(0,0,w,490,"#94562f"));
  if(room===5){
    for(let n=0;n<bayCount();n++){
      const x=537+n*160;
      timber(x,46,110,66,52);
      atFloor(x+55,82,()=>{
        if(n===0){
          ball(0,-75,29,28,"#e18a50","#71311e");
          oval(0,-98,23,10,"#ffbc7e");oval(0,-98,18,7,"#508d9e");
        }else{
          g.save();g.translate(-17,-76);g.scale(1.7,1.7);icon(g,10);g.translate(25,0);icon(g,11);g.restore();
        }
        labelBarn(bayName(n),-20,-13,83,"#5c3624");
      });
    }
  }
  for(let j=0;j<3;j++)timber(193,453+j*15,126,14,4,"#77402c");
  onFloor(()=>poly("#ffdc99",241,465,256,478,271,465,271,473,256,486,241,473));
}
function labelBarn(text,x,y,w,color){
  g.fillStyle=color;g.beginPath();g.roundRect(x-w/2,y-21,w,28,7);g.fill();
  g.fillStyle="#fffbce";g.font="bold 18px system-ui";g.textAlign="center";g.fillText(text,x,y,w-6);
}
function trough({x,w,p}){
  const r=troughRadius(w),fed=p?.fed===s.day;
  const front=troughFront,depth=troughDepth,center=front-depth/2;
  onFloor(()=>{
    const shadow=g.createRadialGradient(x,center,8,x,center,r+22);
    shadow.addColorStop(0,"#2d1001bb");shadow.addColorStop(1,"#2d100100");
    oval(x,center+6,r+22,32,shadow);
  });
  const board=(u,y,width,height,left=false)=>{
    atFloor(u,y,()=>{
      if(left)g.transform(-.86,.52,0,1,0,0);
      else g.transform(1,.39,0,1,0,0);
      box(0,-height,width,height,"#653218");
      if(sheetLoaded(roomArt))g.drawImage(roomArt,1080,515,84,58,0,-height,width,height);
      box(0,-height,width,height,left?"#30120266":"#bd6d2733");
      box(0,-height,width,2,"#ffc681bb");
      box(0,-2,width,2,"#2e1408a6");
      for(const a of [5,width-5])oval(a,-height+6,1.8,1.8,"#281811");
    });
  };
  timber(x-r,front-depth,2*r,depth,9,"#421f0b");
  board(x-r,front-depth,2*r,32);
  if(fed){
    g.save();g.translate(0,-14);
    onFloor(()=>{
      oval(x,center,r-5,21,room===1||room===2?"#87a033":"#b46d19");
      for(let j=0;j<72;j++){
        const a=j*2.4,k=Math.sqrt((j+.5)/72);
        oval(x+Math.cos(a)*k*(r-9),center+Math.sin(a)*k*18,3.7,2.5,
          room===1||room===2?["#a2b641","#cadc66","#637b29"][j%3]:["#ec9a28","#ffe99e","#ffc045"][j%3]);
      }
    });
    g.restore();
  }
  board(x+r,front-depth,depth,30,true);
  board(x-r,front-depth,depth,30,true);
  board(x-r,front,2*r,22);
  g.save();g.translate(0,-30);
  onFloor(()=>{
    for(const t of [x-r,x+r-5])box(t,front-depth,5,depth,"#ce8945");
    box(x-r,front-depth,2*r,4,"#f7c17a");
  });
  g.restore();
}
function indoor(){
  const w=c.clientWidth,h=c.clientHeight,width=roomWidth(),top=h<520?42:78;
  const bottom=Math.min(168,document.querySelector("#roomUI section").offsetHeight+18);
  const height=190+.39*width+.52*490+32;
  unit=Math.max(.1,Math.min((w-12)/(width+456),(h-top-bottom)/height));
  unit*=roomView.zoom;
  const limitX=Math.max(0,(unit*(width+456)-w)/2+10);
  const limitY=Math.max(0,(unit*height-h+top+bottom)/2+10);
  roomView.x=Math.max(-limitX,Math.min(limitX,roomView.x));
  roomView.y=Math.max(-limitY,Math.min(limitY,roomView.y));
  ox=(w-unit*(width-421))/2+roomView.x;
  oy=top+(h-top-bottom-unit*height)/2+190*unit+roomView.y;
  g.resetTransform();
  const bg=g.createRadialGradient(c.width*.5,c.height*.45,0,c.width*.5,c.height*.45,c.width*.68);
  bg.addColorStop(0,"#553c34");bg.addColorStop(1,"#16191e");
  box(0,0,c.width,c.height,bg);
  const a=c.width/w,b=c.height/h;
  g.setTransform(a*unit,0,0,b*unit,ox*a,oy*b);
  barnShell();
  const actors=[];
  addFurniture(actors);
  if(room===5&&s.homeJar)actors.push({x:homeJar[0],y:homeJar[1],draw(){g.scale(2.5,2.5);drawJar(...homeJar)}});
  if(room!==5)pen(actors);
  const [displayX,displayY]=roomPosition();
  actors.push({x:displayX,y:displayY,depth:sip?Infinity:undefined,draw:()=>{g.scale(roomFarmerScale,roomFarmerScale);farmer()}});
  const depth=o=>o.depth??floorPoint(o.x,o.y)[1];
  actors.sort((a,b)=>depth(a)-depth(b));
  for(const actor of actors)atFloor(actor.x,actor.y,actor.draw);
  leashes();
  place(0,0);
}

const roomView={zoom:1,x:0,y:0,points:new Map()};
function zoomRoom(value){
  roomView.zoom=Math.max(1,Math.min(3,value));
  if(roomView.zoom===1)roomView.x=roomView.y=0;
  $("zoomLevel").textContent=Math.round(roomView.zoom*100)+"%";
}
function resetRoomView(){
  zoomRoom(1);roomView.points.clear();roomView.tap=null;
}
function roomPointer(e){
  c.setPointerCapture(e.pointerId);
  const points=roomView.points;
  points.set(e.pointerId,e);
  roomView.tap=points.size===1?e:null;
  if(points.size===2){
    const [a,b]=points.values();
    roomView.ratio=roomView.zoom/Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  }
}
c.addEventListener("pointermove",e=>{
  const points=roomView.points,prev=points.get(e.pointerId);
  if(!prev)return;
  e.stopImmediatePropagation();
  points.set(e.pointerId,e);
  if(points.size===2){
    const [a,b]=points.values();
    zoomRoom(roomView.ratio*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
  }else if(points.size===1){
    const tap=roomView.tap;
    if(tap&&Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<7)return;
    roomView.tap=null;
    roomView.x+=e.clientX-prev.clientX;
    roomView.y+=e.clientY-prev.clientY;
  }
},true);
for(const type of ["pointerup","pointercancel","lostpointercapture"]){
 c.addEventListener(type,e=>{
   if(!roomView.points.delete(e.pointerId))return;
   const tap=roomView.tap;roomView.tap=null;
   if(type==="pointerup"&&tap&&room>=0)indoorTap(e);
 },true);
}
