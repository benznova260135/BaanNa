s.hits??={};
deferRegrowth();
function wildLevel(x,y,type){
  const node=s.nodes?.[K(x,y)];
  return node&&node.t===type?nodeLevel(node):legacyWildLevel(x,y,type);
}
function legacyWildLevel(x,y,type){
  if(type===4)return 1;
  if(type===1||type===3)return 3;
  const roll=hash(x+75,y-47)+.5;
  return type===-1?1+Math.floor(roll*3):2+Math.floor(roll*2);
}
let lastNodeGrade="C";
function strikeNode(key,type,name){
  const [x,y]=key.split(",").map(Number);
  // Axe or hammer at level 5 needs one hit fewer on stumps and big rocks.
  const total=Math.max(1,wildLevel(x,y,type)-((type===1&&skillLevel(10)>=5)||(type===3&&skillLevel(11)>=5)?1:0));
  const count=(s.hits[key]||0)+1;
  s.energy--;
  if(count===1)s.hitDay[key]=s.day;
  if(count>=total){
    // Material grade: finished within one day (+1), last hit charged with skill 3 (+1).
    lastNodeGrade=grades[(total>1&&s.hitDay[key]===s.day?1:0)+(chargeHit&&skillLevel(tool)>=3?1:0)];
    delete s.hits[key];
    delete s.hitDay[key];
    return true;
  }
  s.hits[key]=count;
  say(name+" ระดับ "+total+" • อีก "+(total-count)+" ครั้ง");
  return false;
}
// A small, fixed set of transparent sprites shared by all map tiles.
// Preserve world scale and hit feedback independently of the cached art.
const wildSprites=new Map();
function wildSprite(type,variant,dense){
  const key=type+":"+variant+":"+dense;
  if(wildSprites.has(key))return wildSprites.get(key);
  const r=type===6?42:type===0?34:26;
  const h=type===6?84:type===0?76:44;
  const canvas=layer(r*6,(h+11)*3);
  const ctx=canvas.getContext("2d");
  ctx.scale(3,3);ctx.translate(r,h);
  if(type===-1){
    if(dense)for(const side of [-1,1]){
      ctx.save();ctx.translate(side*6,1);ctx.rotate(side*.37);ctx.scale(.72,.86);
      grass(ctx,variant+side,17);ctx.restore();
    }
    grass(ctx,variant,17,variant===2||variant===5);
  }else if(type===6)banana(ctx);
  else drawResource(ctx,type,variant);
  const sprite={canvas,r,h};
  wildSprites.set(key,sprite);
  return sprite;
}
function drawWild(x,y,type){
  const level=wildLevel(x,y,type),done=s.hits[K(x,y)]||0;
  const factor=.63+level*.2-done*.1;
  const kind=type;
  if(drawSeasonNode(x,y,type,level,done))return;
  const variant=Math.floor((hash(x-43,y+53)+.5)*(kind===-1?8:kind===0?3:kind===2||kind===3?2:1));
  const {canvas,r,h}=wildSprite(kind,variant,kind===-1&&level>1);
  if(nodeTools(type).includes(tool))toolHits.push({tool,x,y,u:W/2+(x-y-camX+camY)*24,v:H/2+(x+y-camX-camY)*12,r:r*factor*.8,h:h*factor});
  g.drawImage(canvas,-r*factor,-h*factor,2*r*factor,(h+11)*factor);
  if(done){
    const yOffset=-[25,70,16,21,34,18,38,80][kind+1]*factor-4;
    for(let i=0;i<level;i++){
      const u=(i-(level-1)/2)*7;
      oval(u,yOffset,3.4,3.4,"#412918");
      oval(u,yOffset,2.4,2.4,i<done?"#896145":"#ffe184");
    }
  }
}


const fieldAtlas=new Image(),nodeAtlas=new Image();
fieldAtlas.src="assets/meadow30.webp";
nodeAtlas.src="assets/wild30.webp";
// Stump hit stages 0–2: intact, axe notch, split. Same cell size and anchor as wild30 column 4.
const stumpAtlas=new Image();
stumpAtlas.src="assets/stump30.webp";
// Fixed banana clumps (tree()) get their own approved Studio art instead of the mango cell.
const bananaArt=new Image();
bananaArt.src="assets/banana31.webp";
const fieldWind={next:0,start:0,duration:1,strength:0};
function seasonGround(){
  const now=performance.now();
  if(now>=fieldWind.next){
    const duration=2400+Math.random()*2000;
    Object.assign(fieldWind,{start:now,duration,next:now+duration+2600+Math.random()*5400,
      strength:(Math.random()<.5?-1:1)*(.65+Math.random()*.55)*[.85,1.12,.72][season()]});
  }
  if(!fieldAtlas.naturalWidth)return false;
  // Mirror adjacent patches around their shared edges, anchored to world coordinates.
  const u=W/2-(camX-camY)*24,v=H/2-(camX+camY)*12;
  for(let i=Math.floor(-u/760);u+i*760<W;i++){
    for(let j=Math.floor(-v/380);v+j*380<H;j++){
      g.save();
      g.translate(u+i*760+380,v+j*380+190);
      g.scale(i%2?-1:1,j%2?-1:1);
      g.drawImage(fieldAtlas,0,season()*390+2,780,386,-380.5,-190.5,761,381);
      g.restore();
    }
  }
  return true;
}
function fieldBreeze(x,y){
  if(stillCrops?.matches)return 0;
  const w=fieldWind,dt=performance.now()-w.start;
  const p=(dt-((x-y)*Math.sign(w.strength)+10)*18)/w.duration;
  return .06*Math.sin(dt*.002+x+y)+(p>0&&p<1?w.strength*Math.sin(Math.PI*p)**2:0);
}
// Tools that target a node: its gathering tool, plus the shovel for trees that can be moved.
function nodeTools(type){
  if(type===-1)return [8];
  if(type===6)return [3,10,4];
  const t=resources[type]?.[2];
  return transplantable(type)?[t,4]:[t];
}
function drawSeasonNode(x,y,type,level,done,broken=false){
  if(!nodeAtlas.naturalWidth||![-1,0,1,2,3,6].includes(type))return false;
  const banana=type===6,art=banana?0:type;
  const row=art===-1?2:art<2?0:1;
  const col=broken||art===1?3:Math.min(2,Math.round(3*done/level));
  const width=([69,42,36][row])*(art===2?.67:art===1?.64:1)*(.70+.10*level);
  const height=width*[312,268,284][row]/314*(art===0&&col!==3?1.50:1);
  const u=(x-y-camX+camY)*24,v=(x+y-camX-camY)*12;
  const h=art===1?height*.32:height;
  if(!broken&&nodeTools(type).includes(tool))
    toolHits.push({tool,x,y,u:W/2+u,v:H/2+v,r:width*.44,h});
  g.save();
  shade(width*.34);
  if(art===0&&v>0&&v<height&&Math.abs(u)<width*.48)g.globalAlpha=.48;
  const wind=fieldBreeze(x,y);
  if(col!==3&&row!==1)g.transform(1,0,-wind*(row===0?.055:.26),1,0,0);
  const edges=[0,314,630,942,1254],scale=628/1254;
  if(banana&&col<3&&bananaArt.naturalWidth){
    const bh=height*.77,bw=bh*bananaArt.naturalWidth/bananaArt.naturalHeight;
    g.drawImage(bananaArt,-bw/2,2-bh,bw,bh);
  }else if(type===1&&!broken&&stumpAtlas.naturalWidth){
    const cell=stumpAtlas.naturalWidth/3;
    g.drawImage(stumpAtlas,Math.min(2,done)*cell,0,cell,stumpAtlas.naturalHeight,-width/2,4-height,width,height);
  }else g.drawImage(nodeAtlas,edges[col]*scale,[0,334,626][row]*scale,
    (edges[col+1]-edges[col])*scale,[312,268,284][row]*scale,-width/2,4-height,width,height);
  if(type===0&&col<3&&Math.abs(wind)>.28){
    const f=(performance.now()/1450+hash(x,y)+1)%1;
    oval(wind*(24+f*35),-height*(.7-.68*f),2.6,1.2,"#ebc64f");
  }
  g.restore();
  if(banana&&!broken&&s.nodes?.[K(x,y)]?.r<=s.day){
    // Ripe bunch marker until final art shows ripeness.
    oval(0,-h*.8-12,9,9,"#5a3410");oval(0,-h*.8-12,7.5,7.5,"#ffe184");
    g.font="10px system-ui";g.textAlign="center";g.fillText("🍌",0,-h*.8-8);
  }
  if(done&&!broken)for(let i=0;i<level;i++){
    const dx=(i-(level-1)/2)*7;
    oval(dx,-h-3,3.4,3.4,"#412918");
    oval(dx,-h-3,2.4,2.4,i<done?"#896145":"#ffe184");
  }
  return true;
}
function seasonAir(){
  if(season()!==2)return;
  for(let i=0;i<3;i++){
    g.save();
    g.translate(((stillCrops?.matches?0:last*.014)+i*(W+560)/3)%(W+560)-280,H*(.2+.3*i));
    g.scale(1,.26);
    const mist=g.createRadialGradient(0,0,0,0,0,280);
    mist.addColorStop(0,"#e3f6ff48");mist.addColorStop(1,"#ffffff00");
    g.fillStyle=mist;g.fillRect(-280,-280,560,560);g.restore();
  }
}
