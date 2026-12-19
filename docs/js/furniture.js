// Floor coordinates describe the occupied space. Heights are measured up from it.
function furnishings(id){
  function item(kind,x,y,w,d,h){return {kind,x,y,w,d,h}}
  function side(kind,y,w,d,h){return item(kind,9,y,w,d,h)}
  switch(id){
    case 0:return [side("nests",75,72,153,126),side("roost",248,62,112,83),side("grain",389,65,65,55)];
    case 1:return [side("grass",89,76,76,72),side("hay",198,74,94,85),side("stone",335,89,99,51)];
    case 2:return [side("water",84,78,78,57),side("rack",194,74,116,84),side("hay",347,80,103,98)];
    case 3:return [side("kennel",84,96,127,136),side("mat",233,84,108,27),side("dish",365,57,59,22),side("plant",433,46,46,81)];
    case 4:return [side("books",84,63,87,143),side("tower",200,90,129,144),side("basket",372,77,79,41)];
    case 5:return [item("bed",24,14,146,189,85),item("lamp",189,30,67,64,103),item("wardrobe",375,9,113,71,165),item("desk",266,9,100,58,104),side("plant",365,65,65,105)];
    case 6:return [side("grain",85,72,72,57),side("hay",187,76,101,94),side("bath",331,92,127,36)];
    default:return [];
  }
}
const roomLayouts=Array.from({length:7},(_,id)=>furnishings(id));
function roomLimitX(y,radius){
  let min=radius;
  for(const o of roomLayouts[room]){
    if(o.x<20 && y>=o.y-radius && y<=o.y+o.d+radius)min=Math.max(min,o.x+o.w+radius);
  }
  return min;
}
function furnitureHit(o,u,v){
  // A ray through the screen pixel intersects the projected box if the
  // ranges of height allowed by both floor axes overlap.
  const [x,y]=floorPick(u,v);
  return Math.max(0,(o.x-x)*.8554/.86,(o.y-y)*.8554)<=
    Math.min(o.h,(o.x+o.w-x)*.8554/.86,(o.y+o.d-y)*.8554);
}
function makeFurniture(o){
  const {w,d,h,kind}=o;
  const pad=34,ox=Math.ceil(.86*d)+pad,oy=h+pad;
  const canvas=layer(2*(ox+w+pad),2*Math.ceil(oy+.39*w+.52*d+pad));
  const ctx=canvas.getContext("2d");
  ctx.scale(2,2);ctx.translate(ox,oy);ctx.lineJoin="round";
  const {box,oval,ball,poly}=drawingTools(ctx);
  const point=(x,y,z)=>[x-.86*y,.39*x+.52*y-z];
  function plane(x,y,z,axis,paint){
    ctx.save();ctx.translate(...point(x,y,z));
    if(axis==="top")ctx.transform(1,.39,-.86,.52,0,0);
    if(axis==="front")ctx.transform(1,.39,0,1,0,0);
    if(axis==="end")ctx.transform(.86,-.52,0,1,0,0);
    paint();ctx.restore();
  }
  function line(a,b,color,t=1){
    ctx.strokeStyle=color;ctx.lineWidth=t;ctx.beginPath();ctx.moveTo(...point(...a));ctx.lineTo(...point(...b));ctx.stroke();
  }
  function face(vertices,color){
    poly(color,...vertices.flatMap(v=>point(...v)));
  }
  const wood=[1080,517,83,56],boards=[52,796,260,128],straw=[1399,105,82,46];
  const cloth=kind==="mat"?[192,634,147,65]:[1136,646,76,40],weave=[185,546,128,67];
  function cover(tex,a,b,tint){
    ctx.drawImage(roomArt,...tex,0,0,a,b);
    if(tint)box(0,0,a,b,tint);
    ctx.strokeStyle="#411b0c99";ctx.lineWidth=1;ctx.strokeRect(0,0,a,b);
  }
  function block(x,y,z,a,b,c,tex=wood,tint=""){
    plane(x+a,y+b,z+c,"end",()=>cover(tex,b,c,tint||"#52200544"));
    plane(x,y+b,z+c,"front",()=>cover(tex,a,c,tint||"#220a0066"));
    plane(x,y,z+c,"top",()=>cover(tex===wood?boards:tex,a,b,tint||"#ffd7972b"));
    line([x,y+b,z+c],[x+a,y+b,z+c],"#ffcf84aa",1.8);
    line([x+a,y,z+c],[x+a,y+b,z+c],"#ffd59599",1.5);
  }
  function shadeAt(x,y,a,b){
    plane(x,y,0,"top",()=>{
      ctx.scale(a,b);
      const gradient=ctx.createRadialGradient(0,0,.15,0,0,1);
      gradient.addColorStop(0,"#210901cd");gradient.addColorStop(.65,"#2d0c0280");gradient.addColorStop(1,"#2d0c0200");
      oval(0,0,1,1,gradient);
    });
  }
  shadeAt(w*.57,d*.56,w*.78,d*.74);
  function post(x,y,z,r,height,colors,rope=false){
    const [u,v]=point(x,y,z),ry=r*.46;
    const sheen=ctx.createLinearGradient(u-r,0,u+r,0);
    colors.forEach((c,i)=>sheen.addColorStop(i/(colors.length-1),c));
    oval(u,v,r,ry,sheen);box(u-r,v-height,2*r,height,sheen);
    if(rope)for(let i=4;i<height;i+=4){
      ctx.beginPath();ctx.ellipse(u,v-i,r,ry,0,0,Math.PI);
      ctx.strokeStyle=i%8?"#fbd381aa":"#58230099";ctx.lineWidth=1.4;ctx.stroke();
    }
    oval(u,v-height,r,ry,colors[1]);
    oval(u,v-height,r*.92,ry*.9,colors[2]);
  }
  const wicker=["#693414","#ffe29a","#d69242","#9a511f","#592609"];
  function tub(x,y,z,r,height,fill){
    const stone=kind==="stone";
    const palette=stone?["#423631","#bba17c","#937b62","#77604d","#382923"]:wicker;
    const [u,v]=point(x,y,z+height);
    post(x,y,z,r,height,palette,["grain","grass","basket","bath"].includes(fill));
    if(!stone&&fill==="water"){
      for(let i=-4;i<=4;i++){
        const f=i/5;
        box(u+r*f,v+Math.sqrt(1-f*f)*r*.46,1.4,height,"#50220699");
      }
      for(const dist of [5,height-7]){
        ctx.beginPath();ctx.ellipse(u,v+dist,r,r*.46,0,0,Math.PI);
        ctx.lineWidth=4;ctx.strokeStyle="#413b34";ctx.stroke();
      }
    }
    if(stone){
      for(let i=-2;i<=2;i++){
        const t=i/3;
        const top=v+Math.sqrt(1-t*t)*r*.46;
        box(u+r*t,top,1.6,height,"#31251c7a");
      }
      for(let i=0;i<96;i++){
        const f=hash(i,95)*1.95;
        oval(u+r*f,v+Math.sqrt(1-f*f)*r*.46+(hash(5,i)+.5)*height,1.3,.9,i%2?"#3b221c42":"#ffe1b442");
      }
    }
    oval(u,v,r*.88,r*.39,"#4b220f");
    const inside=r*.8;
    if(fill==="water"||fill==="bath"){
      oval(u,v+2,inside,inside*.4,fill==="water"?"#538995":"#633723");
      oval(u-4,v+1,inside*.61,inside*.26,fill==="water"?"#74b6bd":"#93532c");
      oval(u-r*.32,v-2,r*.28,1.6,"#fff1c4bb");
      oval(u+r*.3,v+4,r*.17,1,"#ffebc199");
    }else if(fill==="basket"||fill==="perch"){
      oval(u,v+1,inside,inside*.37,"#ae3829");
      if(fill==="basket")for(let i=-1;i<=1;i++)ball(u+i*r*.4,v-5+i*3,r*.26,r*.24,"#ffeea2",["#a73722","#35786a","#9b5934"][i+1]);
    }else{
      for(let i=0;i<110;i++){
        const t=i*2.4,k=Math.sqrt(i/110);
        const a=u+Math.cos(t)*k*(inside-2),b=v+Math.sin(t)*k*inside*.37;
        if(fill==="grass"){
          poly(["#446826","#9cbb42","#d5cf5d"][i%3],a-2,b,a+hash(i,3)*24,b-18-hash(i,4)*25,a+3,b);
        }else oval(a,b,2.3,1.7,["#f8d17c","#bb661e","#ffac39"][i%3]);
      }
    }
  }
  function plant(x,y,z,r){
    const [u,v]=point(x,y,z);
    post(x,y,z,r,r*1.2,["#64351b","#fca768","#c56034","#804123"]);
    for(let i=0;i<16;i++){
      ctx.save();ctx.translate(u,v-r);ctx.rotate(Math.sin(i*2.45)*1.25);
      const l=r*(1.6+hash(i,17));
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-r*.66,-l*.7,0,-l);
      ctx.quadraticCurveTo(r*.59,-l*.5,0,0);ctx.fillStyle=["#41642a","#82a82f","#6d9529","#a6c63d"][i%4];ctx.fill();
      box(-.6,-l*.83,1.2,l*.8,"#d5db6688");ctx.restore();
    }
  }
  function legs(height){
    for(const a of [3,w-11])for(const b of [4,d-12])block(a,b,0,8,8,height);
  }
  if(["water","stone","grain","dish","grass"].includes(kind)){
    tub(w/2,d/2,0,w*.51,h-(kind==="grass"?28:0),kind==="stone"?"water":kind);
  }else if(kind==="plant")plant(w/2,d/2,0,w*.41);
  else if(kind==="hay"){
    function bale(x,y,z,a,b,c){
      block(x,y,z,a,b,c,straw);
      for(const f of [.22,.78]){
        const u=x+f*a;
        for(const [start,end] of [[[u,y,z+c],[u,y+b,z+c]],[[u,y+b,z+c],[u,y+b,z]]]){
          line(start,end,"#572d12",4);line(start,end,"#eac073",1.5);
        }
      }
      for(let i=0;i<100;i++){
        const t=y+b*(hash(i,23)+.5),l=x+a*(hash(i,99)+.5);
        const height=z+c*(hash(i,9)+.5);
        const col=i%3?"#ffda715c":"#8a490c88";
        line([l,y+b,height],[l+hash(i,11)*8,y+b+2,height-6],col,1);
        line([x+a,t,height],[x+a+1,t+hash(i,1)*9,height-6],col,1);
      }
      for(let i=0;i<45;i++){
        const t=y+b*(hash(i,5)+.5),l=x+a*(hash(i,26)+.5);
        line([l,t,z+c+.5],[l+hash(i,12)*15,t+5,z+c+1],i%2?"#ffdf71":"#ae6322",1.3);
      }
    }
    bale(0,0,0,w,d*.49,h*.47);bale(0,d*.51,0,w,d*.49,h*.47);
    bale(4,d*.21,h*.47,w-7,d*.55,h*.53);
  }else if(kind==="rack"||kind==="roost"){
    legs(26);
    block(0,0,22,w,d,8);
    block(3,3,30,w-6,d-6,17,straw);
    for(const a of [3,w-11])for(const b of [4,d-12])block(a,b,28,8,8,h-29);
    if(kind==="rack"){
      for(let j=0;j<110;j++){
        const t=9+hash(j,5)*.9*d+d*.42;
        line([w*.6,t,44],[w*.6+hash(j,4)*40,t+hash(j,43)*25,63+hash(j,122)*25],["#577323","#9aaf39","#d4ca5a"][j%3],2);
      }
      block(w-8,0,32,8,d,17);
      for(let i=0;i<9;i++)block(w-9,i*(d-6)/8,48,6,6,29);
    }
    for(const x of [2,w-10])block(x,0,h-9,8,d,9);
  }else if(kind==="nests"||kind==="books"){
    const shelves=kind==="nests"?2:3;
    const step=(h-9)/shelves;
    block(0,0,0,6,d,h);
    for(let i=0;i<shelves;i++){
      const z=i*step;
      block(0,0,z,w,d,6);
      for(const y of [0,d-6])block(0,y,z+6,w,6,step-6);
      if(kind==="nests"){
        block(0,d/2-3,z+6,w,6,step-6);
        for(const y of [d*.25,d*.75]){
          block(7,y-d*.2,z+6,w-9,d*.4,10,straw);
          const [u,v]=point(w*.7,y,z+18);
          for(const k of [-1,1,0])ball(u+k*10,v+3*k,7,10,"#ffffde","#b97a38");
        }
        block(0,d-6,z+6,w,6,step-6);
        for(const y of [0,d/2-3,d-7])block(w-7,y,z+5,8,7,step-2);
        block(w-5,0,z+7,6,d,10);
      }else{
        for(let n=0;n<6;n++)block(9,8+n*12,z+6,42,10,22+n%3*5,wood,["#84292899","#1b584cd9","#d58d30aa"][n%3]);
      }
    }
    block(-3,-3,h-9,w+7,d+6,9);
    if(kind==="books")plant(w*.5,d*.6,h,13);
  }else if(kind==="kennel"){
    block(0,0,0,w,d,82,boards);
    plane(w,d,0,"end",()=>{
      ctx.fillStyle="#2c1006";ctx.beginPath();ctx.roundRect(d*.25,-68,d*.5,68,[35,35,0,0]);ctx.fill();
      ctx.strokeStyle="#d98e4b";ctx.lineWidth=5;ctx.stroke();
    });
    face([[w,0,82],[w,d,82],[w,d/2,h]],"#a65a2a");
    for(const y of [-8,d+8]){
      face([[-6,y,77],[w+10,y,77],[w+10,d/2,h],[-6,d/2,h]],y<0?"#78361d":"#ad4a28");
      for(let j=1;j<=5;j++){
        const t=j/6,sy=y+(d/2-y)*t,sz=77+(h-77)*t;
        line([-6,sy,sz],[w+10,sy,sz],"#f498534f",3);
      }
      for(let i=0;i<=8;i++){
        const x=-6+i*(w+16)/8;
        line([x,y,77],[x,d/2,h],"#592611",2);
      }
      line([w+10,y,77],[w+10,d/2,h],"#e6a057",6);
    }
    for(const z of [17,38,59])line([0,d,z],[w,d,z],"#3c170b77",1.6);
    line([-6,d/2,h],[w+10,d/2,h],"#763117",7);
  }else if(kind==="tower"){
    block(0,0,0,w,d,10,weave);
    for(const [x,y,z] of [[35,32,127],[57,91,74]]){
      post(x,y,10,12,z-10,wicker,true);tub(x,y,z,34,16,"perch");
    }
  }else if(kind==="basket")tub(w*.5,d*.5,0,39,37,"basket");
  else if(kind==="bath"){
    block(0,0,0,w,d,12);block(6,6,12,w-12,d-12,4,wood,"#5f321cba");
    block(0,0,10,8,d,25);block(0,0,10,w,8,25);
    plane(0,0,20,"top",()=>{
      box(8,8,w-16,d-16,"#673621");
      for(let i=0;i<14;i++){
        const x=25+hash(i,7)*21+i*3,y=18+i*6;
        oval(x,y,9,4,"#814929");oval(x-3,y-2,4,1,"#d29a6377");
      }
    });
    block(w-8,0,10,8,d,25);block(0,d-8,10,w,8,25);
  }else if(kind==="mat"||kind==="bed"){
    const bed=kind==="bed",z=bed?26:8;
    if(bed){legs(18);block(0,0,10,w,10,73);post(5,6,0,6,83,wicker);ball(...point(5,6,83),8,8,"#f7bb62","#62220b")}
    block(0,0,z-8,w,d,8);
    block(3,5,z,w-6,d-9,17,cloth);
    plane(3,5,z+17,"top",()=>{
      if(bed)for(const y of [7,d-23])box(0,y,w-6,4,"#ffc865");
      if(bed){
        const pillow=ctx.createLinearGradient(0,7,0,43);
        pillow.addColorStop(0,"#bc8753");pillow.addColorStop(.4,"#fff4cf");pillow.addColorStop(1,"#bf8754");
        ctx.fillStyle=pillow;ctx.beginPath();ctx.roundRect(15,7,w-36,36,10);ctx.fill();
        ctx.strokeStyle="#b57952";ctx.lineWidth=3;ctx.stroke();
      }
    });
    if(bed)for(const x of [5,w-5])for(const y of [6,d-6]){
      if(x===5&&y===6)continue;
      const height=y===6?83:52;
      post(x,y,0,6,height,["#53260e","#e19a4b","#993d19","#491d0d"]);
      ball(...point(x,y,height),8,8,"#f7bb62","#62220b");
    }
  }else if(kind==="desk"){
    // Placeholder computer desk until final art arrives (see art/ART_TODO.md).
    const top=58,mx=w/2-30;
    for(const [x,y] of [[3,3],[w-9,3],[3,d-9],[w-9,d-9]])block(x,y,0,6,6,top-6);
    block(0,0,top-6,w,d,6);
    block(w/2-6,10,top,12,8,6,boards,"#2c2018aa");
    block(mx,8,top+6,60,8,40,boards,"#1d1a1fe6");
    plane(mx,16,top+46,"front",()=>{
      box(3,3,54,30,"#1b3b40");
      const screen=ctx.createLinearGradient(0,4,0,32);
      screen.addColorStop(0,"#9fe6d5");screen.addColorStop(1,"#3d9c95");
      ctx.fillStyle=screen;ctx.fillRect(5,5,50,26);
      box(9,9,20,3,"#f1d2b5");box(9,15,32,2,"#e9f8f0aa");box(9,20,26,2,"#e9f8f0aa");
    });
    block(w/2-22,d-22,top,44,12,2,boards,"#efe3c8b0");
  }else if(kind==="wardrobe"){
    block(0,0,0,w,d,h-9);
    plane(0,d,h-9,"front",()=>cover([1399,560,105,166],w,h-10));
    block(-4,-4,h-9,w+8,d+8,9);
  }else if(kind==="lamp"){
    legs(47);block(0,0,40,w,d,17);
    post(33,32,57,11,8,wicker);post(33,32,65,3,24,wicker);
    const [u,v]=point(33,32,89);
    const glow=ctx.createRadialGradient(u,v,3,u,v,48);
    glow.addColorStop(0,"#ffda6acf");glow.addColorStop(1,"#ffb00300");oval(u,v,48,48,glow);
    ball(u,v,10,15,"#fffddd","#f79419");
    oval(u,v+2,4,8,"#fffed5");oval(u,v-12,6,2,"#995629");
  }
  return {canvas,ox,oy};
}
let furnitureCache=null;
function addFurniture(actors){
  if(!sheetLoaded(roomArt))return;
  if(furnitureCache?.id!==room){
    furnitureCache={id:room,items:roomLayouts[room].map(o=>({...o,...makeFurniture(o)}))};
  }
  for(const o of furnitureCache.items){
    actors.push({x:o.x,y:o.y,depth:floorPoint(o.x+o.w*.5,o.y+o.d*.5)[1],draw(){
      g.drawImage(o.canvas,-o.ox,-o.oy,o.canvas.width/2,o.canvas.height/2);
    }});
  }
}
